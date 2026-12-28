import {
  checkPidLiveness,
  checkRecordedPidLiveness,
  currentBootId,
  currentPidNamespaceScope,
  isTerminalAsyncState,
  normalizeWorktreeBranchPrefix,
  readProcessTerminal,
  readWorkflowChildEvidence,
  readWorkflowChildProcessEvidence,
  validateAuthorityPolicy,
  validateMissionStoreConfig,
  validateModelResponseAliases
} from "./chunk-33FWTT2Z.js";
import {
  snapshotRequiredChildExtensions
} from "./chunk-YARY7JWU.js";
import {
  DEFAULT_FILE_SYSTEM_RETRY_DELAYS_MS,
  THINKING_LEVELS,
  findConfiguredProjectRoot,
  getAgentDir,
  getConfigDirName,
  getProjectConfigDir,
  readStatus,
  validatePermissionConfig,
  waitForFileSystemRetry,
  writePrivateAtomicJson
} from "./chunk-DSAIDTY3.js";
import {
  FLEET_KEYBINDING_ACTIONS,
  RUNNER_LAUNCHER_NAME_PATTERN,
  RUNNER_LAUNCHER_NAME_RULE,
  SESSION_SWITCH_ANSWERS,
  TEMP_ROOT_DIR
} from "./chunk-HKXOT7CK.js";
import {
  SUBAGENT_TOOL_NAMES,
  capabilityCeilingAgentRestrictionSources,
  intersectSubagentCapabilityCeilings,
  isAgentAllowedByCapabilityCeiling,
  isSubagentToolName
} from "./chunk-N7WTKJ33.js";

// src/runs/background/active-async-capacity.ts
import { createHash, randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
var ACTIVE_ASYNC_CAPACITY_DIR = path.join(TEMP_ROOT_DIR, "session-active-async-capacity");
var DEFAULT_ABANDONED_SLOT_RELEASE_AFTER_MS = 20 * 60 * 1e3;
var MIN_ABANDONED_SLOT_RELEASE_AFTER_MS = 5 * 60 * 1e3;
var MAX_ABANDONED_SLOT_RELEASE_AFTER_MS = 24 * 60 * 60 * 1e3;
var ActiveAsyncCapacityError = class extends Error {
  snapshot;
  constructor(snapshot) {
    super(`Active async run capacity exhausted: ${snapshot.used}/${snapshot.limit} used.`);
    this.name = "ActiveAsyncCapacityError";
    this.snapshot = snapshot;
  }
};
function resolveMaxActiveAsyncRunsPerSession(value) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) return void 0;
  return value === 0 ? void 0 : value;
}
function resolveAbandonedSlotReleaseAfterMs(value) {
  if (value === false) return false;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) return DEFAULT_ABANDONED_SLOT_RELEASE_AFTER_MS;
  return value;
}
function activeAsyncCapacitySessionKey(sessionId) {
  return createHash("sha256").update(sessionId).digest("hex");
}
function sessionDir(sessionId, rootDir) {
  return path.join(rootDir, activeAsyncCapacitySessionKey(sessionId));
}
function slotDir(poolDir, slot) {
  return path.join(poolDir, `slot-${slot}`);
}
function parseOwner(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
  const owner = value;
  if (owner.version !== 1 || typeof owner.reservationToken !== "string" || !owner.reservationToken || typeof owner.ownerSessionId !== "string" || !owner.ownerSessionId || typeof owner.ownerSessionKey !== "string" || !owner.ownerSessionKey || typeof owner.slot !== "number" || !Number.isInteger(owner.slot) || owner.slot < 0 || typeof owner.runId !== "string" || !owner.runId || typeof owner.generation !== "number" || !Number.isInteger(owner.generation) || owner.generation < 0 || owner.kind !== "runner" && owner.kind !== "workflow" || typeof owner.asyncDir !== "string" || !owner.asyncDir || typeof owner.reservedAt !== "number" || !Number.isFinite(owner.reservedAt)) return void 0;
  if (owner.sourceRunId !== void 0 && typeof owner.sourceRunId !== "string") return void 0;
  if (owner.runnerProcessInstanceId !== void 0 && (typeof owner.runnerProcessInstanceId !== "string" || !owner.runnerProcessInstanceId)) return void 0;
  if (owner.runnerStartedAt !== void 0 && (typeof owner.runnerStartedAt !== "number" || !Number.isFinite(owner.runnerStartedAt))) return void 0;
  return owner;
}
function readOwner(dir) {
  try {
    return parseOwner(JSON.parse(fs.readFileSync(path.join(dir, "owner.json"), "utf-8")));
  } catch {
    return void 0;
  }
}
function occupiedSlots(poolDir) {
  try {
    return fs.readdirSync(poolDir, { withFileTypes: true }).filter((entry) => entry.isDirectory() && /^slot-\d+$/.test(entry.name)).map((entry) => path.join(poolDir, entry.name));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}
function snapshotFor(sessionId, limit, rootDir) {
  return { used: occupiedSlots(sessionDir(sessionId, rootDir)).length, limit: limit ?? 0 };
}
function matchingOwner(dir, expected) {
  const owner = readOwner(dir);
  return owner?.reservationToken === expected.reservationToken && owner.runId === expected.runId && owner.generation === expected.generation ? owner : void 0;
}
function withSlotClaim(dir, operation, retryDelaysMs = []) {
  const claimPath = path.join(dir, "capacity.claim");
  const claimToken = randomUUID();
  for (let attempt = 0; ; attempt++) {
    let claim;
    try {
      claim = fs.openSync(claimPath, "wx", 384);
      fs.writeFileSync(claim, claimToken, "utf-8");
      fs.closeSync(claim);
      claim = void 0;
      break;
    } catch (error) {
      if (claim !== void 0) fs.closeSync(claim);
      const code = error.code;
      const delayMs = code === "EEXIST" ? retryDelaysMs[attempt] : void 0;
      if (delayMs === void 0) {
        if (code === "EEXIST" || code === "ENOENT") return { acquired: false };
        throw error;
      }
      waitForFileSystemRetry(delayMs);
    }
  }
  try {
    return { acquired: true, value: operation() };
  } finally {
    try {
      if (fs.readFileSync(claimPath, "utf-8") === claimToken) fs.rmSync(claimPath, { force: true });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
function removeOwnedSlot(dir, expected, options, requireUnstarted = false, release) {
  if (requireUnstarted && (expected.runnerProcessInstanceId || expected.runnerStartedAt)) return false;
  const claimed = withSlotClaim(dir, () => {
    const current = matchingOwner(dir, expected);
    if (!current || requireUnstarted && (current.runnerProcessInstanceId || current.runnerStartedAt)) return false;
    const releasedDir = path.join(path.dirname(dir), `.${path.basename(dir)}.released-${randomUUID()}`);
    fs.renameSync(dir, releasedDir);
    options.afterSlotRename?.(releasedDir);
    if (release?.state === "releasable" && release.evidence) {
      appendAbandonedReleaseEvent(expected.asyncDir, expected, release.evidence, options.now?.() ?? Date.now());
    }
    fs.rmSync(releasedDir, { recursive: true, force: true });
    return true;
  }, requireUnstarted ? DEFAULT_FILE_SYSTEM_RETRY_DELAYS_MS : []);
  return claimed.acquired && claimed.value;
}
function appendAbandonedReleaseEvent(asyncDir, owner, evidence, now) {
  try {
    const eventsPath = path.join(asyncDir, "events.jsonl");
    fs.mkdirSync(path.dirname(eventsPath), { recursive: true });
    fs.appendFileSync(eventsPath, `${JSON.stringify({
      type: "subagent.capacity.released",
      ts: now,
      runId: owner.runId,
      sessionId: owner.ownerSessionId,
      ...evidence
    })}
`, "utf-8");
  } catch {
  }
}
function runnerReleaseVerdict(owner, status, options) {
  if (!status) return { state: "retained", reason: "status file is missing or unreadable" };
  if (!owner.runnerProcessInstanceId) return { state: "retained", reason: "runner process identity has not been recorded" };
  if (status.sessionId !== owner.ownerSessionId) return { state: "retained", reason: `status session ${status.sessionId ?? "unknown"} does not match owner session ${owner.ownerSessionId}` };
  if (status.runId !== owner.runId) return { state: "retained", reason: `status run ${status.runId} does not match owner run ${owner.runId}` };
  if (!isTerminalAsyncState(status.state)) return { state: "retained", reason: `run is still ${status.state}` };
  if (status.processTerminal?.state === "not-started" && status.processTerminal.runId === owner.runId && status.processTerminal.runnerProcessInstanceId === owner.runnerProcessInstanceId && typeof status.error === "string" && status.error) return { state: "releasable", reason: "run failed before child startup completed" };
  const proof = readProcessTerminal(owner.asyncDir, {
    runId: owner.runId,
    runnerProcessInstanceId: owner.runnerProcessInstanceId
  });
  return proof?.state === "observed" && proof.runId === owner.runId && proof.runnerProcessInstanceId === owner.runnerProcessInstanceId ? { state: "releasable", reason: "matching observed process-terminal proof is present" } : abandonedRunnerReleaseVerdict(status, proof?.state ?? "missing", options);
}
function abandonedRunnerReleaseVerdict(status, proofState, options, anyTerminalState = false) {
  const proofReason = `process-terminal proof is ${proofState}`;
  const thresholdMs = resolveAbandonedSlotReleaseAfterMs(options.abandonedSlotReleaseAfterMs);
  if (thresholdMs === false) return { state: "retained", reason: `${proofReason}; abandoned-timeout policy is disabled` };
  if (anyTerminalState ? !isTerminalAsyncState(status.state) : status.state !== "failed") return { state: "retained", reason: `${proofReason}; abandoned-timeout policy requires a ${anyTerminalState ? "terminal" : "failed"} run, not ${status.state}` };
  if (typeof status.pid !== "number" || !Number.isInteger(status.pid) || status.pid < 1) return { state: "retained", reason: `${proofReason}; runner PID is missing or invalid` };
  const observedScope = (options.pidNamespaceScope ?? currentPidNamespaceScope)();
  if (status.pidNamespaceScope !== void 0 && status.pidNamespaceScope !== observedScope) return { state: "retained", reason: `${proofReason}; runner PID namespace differs from this process, so liveness is unknown` };
  const liveness = checkRecordedPidLiveness({ pid: status.pid, pidNamespaceScope: status.pidNamespaceScope, bootId: status.bootId }, {
    observedScope,
    observedBootId: (options.bootId ?? currentBootId)(),
    probe: options.pidLiveness ?? ((pid) => checkPidLiveness(pid))
  });
  if (liveness !== "dead") return { state: "retained", reason: `${proofReason}; runner PID liveness is ${liveness}` };
  const lastActivityAt = status.lastActivityAt ?? status.lastUpdate ?? status.endedAt;
  if (typeof lastActivityAt !== "number" || !Number.isFinite(lastActivityAt)) return { state: "retained", reason: `${proofReason}; last activity timestamp is missing or invalid` };
  const now = options.now?.() ?? Date.now();
  const lastActivityAgeMs = Math.max(0, now - lastActivityAt);
  if (lastActivityAgeMs <= thresholdMs) return { state: "retained", reason: `${proofReason}; last activity age ${lastActivityAgeMs}ms has not exceeded abandoned-timeout ${thresholdMs}ms` };
  const evidence = {
    releasedBy: "abandoned-timeout",
    processProof: "unknown",
    runnerPid: "gone",
    lastActivityAgeMs,
    abandonedSlotReleaseAfterMs: thresholdMs
  };
  return {
    state: "releasable",
    reason: `${evidence.releasedBy}: ${proofReason}; runner PID is gone; process proof unknown; last activity age ${lastActivityAgeMs}ms exceeds ${thresholdMs}ms`,
    evidence
  };
}
function workflowReleaseVerdict(owner, status, liveWorkflowRunIds, options) {
  if (!status) return { state: "retained", reason: "status file is missing or unreadable" };
  if (status.sessionId !== owner.ownerSessionId) return { state: "retained", reason: `status session ${status.sessionId ?? "unknown"} does not match owner session ${owner.ownerSessionId}` };
  if (status.runId !== owner.runId) return { state: "retained", reason: `status run ${status.runId} does not match owner run ${owner.runId}` };
  if (status.mode !== "workflow") return { state: "retained", reason: `status mode is ${status.mode}, not workflow` };
  if (!isTerminalAsyncState(status.state)) return { state: "retained", reason: `workflow is still ${status.state}` };
  if (liveWorkflowRunIds.has(owner.runId)) return { state: "retained", reason: "workflow controller is still live" };
  const evidence = readWorkflowChildProcessEvidence(owner.asyncDir, status.steps);
  if (evidence.state === "observed") return { state: "releasable", reason: "workflow is terminal, controller is gone, and async children have observed proof" };
  return abandonedWorkflowReleaseVerdict(owner, status, evidence.reason, options);
}
function abandonedWorkflowReleaseVerdict(owner, status, proofReason, options) {
  const thresholdMs = resolveAbandonedSlotReleaseAfterMs(options.abandonedSlotReleaseAfterMs);
  if (thresholdMs === false) return { state: "retained", reason: `${proofReason}; abandoned-timeout policy is disabled` };
  if (!status.steps) return { state: "retained", reason: proofReason };
  if (typeof status.endedAt !== "number" || !Number.isFinite(status.endedAt)) return { state: "retained", reason: `${proofReason}; workflow end timestamp is missing or invalid` };
  const workflowEndedAgeMs = (options.now?.() ?? Date.now()) - status.endedAt;
  if (workflowEndedAgeMs <= thresholdMs) return { state: "retained", reason: `${proofReason}; workflow ended ${workflowEndedAgeMs}ms ago, within abandoned-timeout ${thresholdMs}ms` };
  const abandonedChildren = [];
  for (const step of status.steps) {
    const child = readWorkflowChildEvidence(owner.asyncDir, step);
    if (!child || child.state === "resolved") continue;
    const unresolved = child.unresolvedProof;
    if (!unresolved) return { state: "retained", reason: child.reason };
    if (unresolved.status.sessionId !== owner.ownerSessionId) return { state: "retained", reason: `${child.reason}; child session ${unresolved.status.sessionId ?? "unknown"} does not match owner session ${owner.ownerSessionId}` };
    const verdict = abandonedRunnerReleaseVerdict(unresolved.status, unresolved.proofState, options, true);
    if (verdict.state !== "releasable") return { state: "retained", reason: `async workflow child ${unresolved.status.runId}: ${verdict.reason}` };
    abandonedChildren.push({ runId: unresolved.status.runId, state: unresolved.status.state, lastActivityAgeMs: verdict.evidence.lastActivityAgeMs });
  }
  const evidence = {
    releasedBy: "abandoned-timeout",
    processProof: "unknown",
    controller: "unregistered",
    workflowEndedAgeMs,
    abandonedChildren,
    abandonedSlotReleaseAfterMs: thresholdMs
  };
  return {
    state: "releasable",
    reason: `${evidence.releasedBy}: ${proofReason}; workflow controller is unregistered; terminal async children ${abandonedChildren.map((child) => child.runId).join(", ")} have dead runner PIDs; process proof unknown; workflow ended ${workflowEndedAgeMs}ms ago, over ${thresholdMs}ms`,
    evidence
  };
}
function ownerReleaseVerdict(owner, liveWorkflowRunIds, options) {
  const status = readStatus(owner.asyncDir);
  return owner.kind === "runner" ? runnerReleaseVerdict(owner, status, options) : workflowReleaseVerdict(owner, status, liveWorkflowRunIds, options);
}
function capacitySessionDirs(rootDir, sessionId) {
  if (sessionId) return [sessionDir(sessionId, rootDir)];
  try {
    return fs.readdirSync(rootDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => path.join(rootDir, entry.name));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}
function inspectActiveAsyncCapacityOwner(input, options = {}) {
  const rootDir = options.rootDir ?? ACTIVE_ASYNC_CAPACITY_DIR;
  const liveWorkflowRunIds = options.liveWorkflowRunIds ?? /* @__PURE__ */ new Set();
  for (const poolDir of capacitySessionDirs(rootDir, input.sessionId)) {
    for (const dir of occupiedSlots(poolDir)) {
      const owner = readOwner(dir);
      if (!owner) continue;
      const sameRun = owner.runId === input.runId || input.asyncDir !== void 0 && path.resolve(owner.asyncDir) === path.resolve(input.asyncDir);
      const sourceRun = owner.sourceRunId === input.runId;
      if (!sameRun && !sourceRun) continue;
      if (sourceRun && !sameRun) {
        return {
          owner,
          relation: "source",
          slotDir: dir,
          release: { state: "not-owned", reason: `slot was transferred to ${owner.runId}` }
        };
      }
      return { owner, relation: "current", slotDir: dir, release: ownerReleaseVerdict(owner, liveWorkflowRunIds, options) };
    }
  }
  return { relation: "none", release: { state: "not-owned", reason: "no active-capacity slot records this run" } };
}
function reconcileActiveAsyncCapacity(sessionId, limit, options = {}) {
  const rootDir = options.rootDir ?? ACTIVE_ASYNC_CAPACITY_DIR;
  const poolDir = sessionDir(sessionId, rootDir);
  const liveWorkflowRunIds = options.liveWorkflowRunIds ?? /* @__PURE__ */ new Set();
  for (const dir of occupiedSlots(poolDir)) {
    const owner = readOwner(dir);
    if (!owner || owner.ownerSessionId !== sessionId || owner.ownerSessionKey !== activeAsyncCapacitySessionKey(sessionId) || path.basename(dir) !== `slot-${owner.slot}`) continue;
    const release = ownerReleaseVerdict(owner, liveWorkflowRunIds, options);
    if (release.state !== "releasable") continue;
    removeOwnedSlot(dir, owner, options, false, release);
  }
  return snapshotFor(sessionId, limit, rootDir);
}
function getActiveAsyncCapacitySnapshot(sessionId, limit, options = {}) {
  return reconcileActiveAsyncCapacity(sessionId, limit, options);
}
function createSlot(poolDir, owner) {
  const destination = slotDir(poolDir, owner.slot);
  fs.mkdirSync(poolDir, { recursive: true, mode: 448 });
  try {
    fs.mkdirSync(destination, { mode: 448 });
  } catch (error) {
    if (error.code === "EEXIST") return false;
    throw error;
  }
  fs.writeFileSync(path.join(destination, "owner.json"), `${JSON.stringify(owner, null, 2)}
`, { encoding: "utf-8", mode: 384 });
  return true;
}
function handleFor(owner, limit, options, rollbackOwner) {
  const rootDir = options.rootDir ?? ACTIVE_ASYNC_CAPACITY_DIR;
  const writeOwner = options.writeOwner ?? writePrivateAtomicJson;
  const dir = slotDir(sessionDir(owner.ownerSessionId, rootDir), owner.slot);
  return {
    owner,
    markStarted(runnerProcessInstanceId) {
      const claimed = withSlotClaim(dir, () => {
        const current = matchingOwner(dir, owner);
        if (!current) return false;
        const next = { ...current, runnerProcessInstanceId, runnerStartedAt: options.now?.() ?? Date.now() };
        Object.assign(owner, next);
        writeOwner(path.join(dir, "owner.json"), next);
        return true;
      }, DEFAULT_FILE_SYSTEM_RETRY_DELAYS_MS);
      if (!claimed.acquired || !claimed.value) throw new Error(`Active async capacity ownership changed for run '${owner.runId}'.`);
    },
    markWorkflowStarted() {
      const claimed = withSlotClaim(dir, () => {
        const current = matchingOwner(dir, owner);
        if (!current || current.kind !== "workflow") return false;
        const next = { ...current, runnerStartedAt: options.now?.() ?? Date.now() };
        Object.assign(owner, next);
        try {
          writePrivateAtomicJson(path.join(dir, "owner.json"), next);
        } catch (error) {
          console.error(`Failed to mark async workflow '${owner.runId}' started; capacity will remain occupied:`, error);
        }
        return true;
      }, DEFAULT_FILE_SYSTEM_RETRY_DELAYS_MS);
      if (!claimed.acquired || !claimed.value) throw new Error(`Active async capacity ownership changed for workflow '${owner.runId}'.`);
    },
    rollback() {
      if (!rollbackOwner) return removeOwnedSlot(dir, owner, options, true);
      if (owner.runnerProcessInstanceId || owner.runnerStartedAt) return false;
      const claimed = withSlotClaim(dir, () => {
        const current = matchingOwner(dir, owner);
        if (!current || current.runnerProcessInstanceId || current.runnerStartedAt) return false;
        writePrivateAtomicJson(path.join(dir, "owner.json"), rollbackOwner);
        Object.assign(owner, rollbackOwner);
        return true;
      }, DEFAULT_FILE_SYSTEM_RETRY_DELAYS_MS);
      return claimed.acquired && claimed.value;
    },
    rollbackBeforeRunnerProceed(runnerProcessInstanceId) {
      const claimed = withSlotClaim(dir, () => {
        const current = matchingOwner(dir, owner);
        if (!current) return false;
        const boundToRunner = current.runnerProcessInstanceId === runnerProcessInstanceId;
        const bindingFailedBeforeProceed = current.runnerProcessInstanceId === void 0 && current.runnerStartedAt === void 0 && owner.runnerProcessInstanceId === runnerProcessInstanceId;
        if (!boundToRunner && !bindingFailedBeforeProceed) return false;
        if (rollbackOwner) {
          writePrivateAtomicJson(path.join(dir, "owner.json"), rollbackOwner);
          Object.assign(owner, rollbackOwner);
          return true;
        }
        const releasedDir = path.join(path.dirname(dir), `.${path.basename(dir)}.released-${randomUUID()}`);
        fs.renameSync(dir, releasedDir);
        options.afterSlotRename?.(releasedDir);
        fs.rmSync(releasedDir, { recursive: true, force: true });
        return true;
      }, DEFAULT_FILE_SYSTEM_RETRY_DELAYS_MS);
      return claimed.acquired && claimed.value;
    },
    reconcile(liveWorkflowRunIds) {
      return reconcileActiveAsyncCapacity(owner.ownerSessionId, limit, { ...options, rootDir, liveWorkflowRunIds });
    }
  };
}
function acquireActiveAsyncCapacity(input, options = {}) {
  if (input.limit === void 0) return void 0;
  const rootDir = options.rootDir ?? ACTIVE_ASYNC_CAPACITY_DIR;
  const reconciled = reconcileActiveAsyncCapacity(input.sessionId, input.limit, options);
  if (reconciled.used >= input.limit) throw new ActiveAsyncCapacityError(reconciled);
  const poolDir = sessionDir(input.sessionId, rootDir);
  const token = options.token?.() ?? randomUUID();
  for (let slot = 0; slot < input.limit; slot++) {
    const owner = {
      version: 1,
      reservationToken: token,
      ownerSessionId: input.sessionId,
      ownerSessionKey: activeAsyncCapacitySessionKey(input.sessionId),
      slot,
      runId: input.runId,
      generation: 0,
      kind: input.kind,
      asyncDir: input.asyncDir,
      reservedAt: options.now?.() ?? Date.now()
    };
    if (createSlot(poolDir, owner)) return handleFor(owner, input.limit, { ...options, rootDir });
  }
  throw new ActiveAsyncCapacityError(snapshotFor(input.sessionId, input.limit, rootDir));
}
function transferActiveAsyncCapacity(input, options = {}) {
  const limit = input.limit ?? 0;
  const rootDir = options.rootDir ?? ACTIVE_ASYNC_CAPACITY_DIR;
  const poolDir = sessionDir(input.sessionId, rootDir);
  for (const dir of occupiedSlots(poolDir)) {
    const source = readOwner(dir);
    if (!source || source.ownerSessionId !== input.sessionId || source.runId !== input.sourceRunId) continue;
    const claimed = withSlotClaim(dir, () => {
      const current = matchingOwner(dir, source);
      const status = readStatus(source.asyncDir);
      if (!current || !status || status.runId !== input.sourceRunId || status.state === "queued" || status.state === "running") {
        throw new Error(`Active async capacity source '${input.sourceRunId}' is not transferable.`);
      }
      const next = {
        ...current,
        runId: input.runId,
        sourceRunId: input.sourceRunId,
        generation: current.generation + 1,
        kind: "runner",
        asyncDir: input.asyncDir,
        reservedAt: options.now?.() ?? Date.now()
      };
      delete next.runnerProcessInstanceId;
      delete next.runnerStartedAt;
      writePrivateAtomicJson(path.join(dir, "owner.json"), next);
      return handleFor(next, limit, { ...options, rootDir }, current);
    });
    if (!claimed.acquired) throw new Error(`Active async capacity transfer is already in progress for run '${input.sourceRunId}'.`);
    return claimed.value;
  }
  return acquireActiveAsyncCapacity({ sessionId: input.sessionId, limit: input.limit, runId: input.runId, kind: "runner", asyncDir: input.asyncDir }, options);
}

// src/shared/disabled-features.ts
var SUBAGENT_FEATURES = {
  "agent-management": {
    actions: ["create", "update", "delete", "eject", "disable", "enable", "reset", "refine", "refine.show", "refine.rollback"],
    params: ["config"]
  },
  watchdog: {
    actions: ["watchdog.status", "watchdog.check", "watchdog.configure", "watchdog.recommend-model"],
    params: ["scope", "target", "thinking"]
  },
  panes: {
    actions: ["inspector.open", "inspector.command", "inspector.status", "inspector.close", "project.open", "project.status", "project.close"],
    params: ["focus"]
  },
  missions: {
    actions: ["mission.create", "mission.list", "mission.show", "mission.update", "mission.resolve-decision", "mission.attach-run", "mission.close"],
    params: ["mission", "missionUpdate", "missionStatus", "missionScope", "missionId", "runMode", "runStatus", "summary"]
  },
  "lane-management": {
    actions: ["lane.status", "lane.recordMerge", "lane.recordSupersession", "worktree.discard", "worktree.cleanup"],
    params: ["handoffPath", "laneId", "merge", "supersession", "repo", "planId"]
  },
  "spawn-budget-grants": { actions: ["grant-spawn-budget"], params: ["additional"] },
  preflight: { actions: [], params: ["preflight"] },
  "lane-metadata": { actions: [], params: ["lane"] },
  gates: { actions: [], params: ["gate"] },
  "usage-budgets": { actions: [], params: ["usageBudget"] },
  "tool-budgets": { actions: [], params: ["toolBudget"] },
  "control-overrides": { actions: [], params: ["control"] },
  "extension-bindings": { actions: [], params: ["extensionBindings"] },
  "external-machines": { actions: [], params: ["machine"] },
  "session-sharing": { actions: [], params: ["share"] },
  "workflow-scripts": { actions: ["validate"], params: ["workflow", "args", "preflight", "globalConcurrencyLimit", "maxSubagentSpawnsPerRun"] }
};
var SCHEDULE_SURFACE = {
  actions: ["schedule.create", "schedule.list", "schedule.show", "schedule.history", "schedule.pause", "schedule.resume", "schedule.run", "schedule.run-due", "schedule.delete"],
  params: ["name", "at", "every", "sessionOnly", "quiet", "on", "timezone", "overlap", "catchUp"]
};
function validateDisabledFeatures(value) {
  if (value === void 0) return;
  if (!Array.isArray(value)) throw new Error("config.disabledFeatures must be an array of feature names");
  const seen = /* @__PURE__ */ new Set();
  for (const entry of value) {
    if (entry === "schedules") throw new Error(`config.disabledFeatures does not accept "schedules"; set config.scheduledRuns.enabled to false instead`);
    if (typeof entry !== "string" || !Object.hasOwn(SUBAGENT_FEATURES, entry)) {
      throw new Error(`config.disabledFeatures entry ${JSON.stringify(entry)} is not one of: ${Object.keys(SUBAGENT_FEATURES).join(", ")}`);
    }
    if (seen.has(entry)) throw new Error(`config.disabledFeatures lists "${entry}" more than once`);
    seen.add(entry);
  }
}
function featureSurface(feature) {
  if (feature === "schedules") return { ...SCHEDULE_SURFACE, disabledBy: "scheduledRuns.enabled=false" };
  return { ...SUBAGENT_FEATURES[feature], disabledBy: `disabledFeatures "${feature}"` };
}
function resolveDisabledFeatureSurface(config) {
  const features = new Set(config.disabledFeatures);
  if (config.scheduledRuns?.enabled === false) features.add("schedules");
  const params = /* @__PURE__ */ new Map();
  const actions = /* @__PURE__ */ new Map();
  for (const feature of features) {
    const surface = featureSurface(feature);
    for (const param of surface.params) if (feature === "workflow-scripts" || !params.has(param)) params.set(param, surface.disabledBy);
    for (const action of surface.actions) actions.set(action, surface.disabledBy);
  }
  return { features, params, actions };
}
function disabledFeatureUseError(request, surface, label = "subagent", scriptsReplacement = "") {
  const params = request;
  const action = typeof params.action === "string" ? params.action.trim() : void 0;
  const disabledAction = action === void 0 ? void 0 : surface.actions.get(action);
  if (disabledAction) return `${label} action '${action}' is disabled by config ${disabledAction}.`;
  const scriptsDisabledBy = featureSurface("workflow-scripts").disabledBy;
  for (const [param, disabledBy] of surface.params) {
    if (params[param] !== void 0) return `${label} option '${param}' is disabled by config ${disabledBy}.${disabledBy === scriptsDisabledBy ? scriptsReplacement : ""}`;
  }
  if (params.workflowScript !== void 0 && surface.features.has("workflow-scripts")) {
    return `${label} workflow scripts are disabled by config ${scriptsDisabledBy}.${scriptsReplacement}`;
  }
  return void 0;
}
var WORKFLOW_SCRIPTS_REPLACEMENT = "Instead, use tasks, or chain for steps in order (on subagent: options.chain).";
function disabledFeatureNotice(surface) {
  if (surface.features.size === 0) return void 0;
  const lines = [...surface.features].map((feature) => {
    const { actions, params, disabledBy } = featureSurface(feature);
    const parts = [`options ${params.join(", ")}`, ...actions.length > 0 ? [`actions ${actions.join(", ")}`] : []];
    return `- ${disabledBy}: ${parts.join("; ")}${feature === "workflow-scripts" ? `. ${WORKFLOW_SCRIPTS_REPLACEMENT}` : ""}`;
  });
  return `Disabled by config in this session. The guide below may still describe these, but calls that use them are rejected:
${lines.join("\n")}`;
}
function disabledFeatureSectionNotice(surface) {
  if (surface.features.size === 0) return void 0;
  const replacement = surface.features.has("workflow-scripts") ? ` ${WORKFLOW_SCRIPTS_REPLACEMENT}` : "";
  return `Some tools and options are disabled by config in this session; guide topic tool-reference lists them.${replacement}`;
}

// src/extension/config.ts
import * as fs2 from "node:fs";
import * as os from "node:os";
import * as path2 from "node:path";
import { Key } from "@earendil-works/pi-tui";
var FAIL_CLOSED_CONFIG_KEYS = ["worktreeProvider", "worktreeBranchPrefix", "modelResponseAliases", "modelExclusions", "checkpointBeforeDeadlineMs", "disabledFeatures", "scheduledRuns", "authorityPolicy", "permissions", "toolBudget", "runnerLaunchers", "globalConcurrencyLimit"];
var REMOVED_CONFIG_KEYS = {
  toolActivation: "the core subagent tools are always declared and the rare ones load through tool search",
  toolDescriptionMode: "tool descriptions are fixed",
  waitTool: "use subagent_wait"
};
var ARTIFACT_DIR_PREFERENCES = /* @__PURE__ */ new Set(["project", "session", "temp"]);
var FLEET_KEYBINDING_ACTION_SET = new Set(FLEET_KEYBINDING_ACTIONS);
var KEY_MODIFIERS = /* @__PURE__ */ new Set(["ctrl", "shift", "alt", "super"]);
var BASE_KEY_IDS = /* @__PURE__ */ new Set([
  ..."abcdefghijklmnopqrstuvwxyz0123456789",
  ...Object.values(Key).flatMap((value) => typeof value === "string" ? [value.toLowerCase()] : [])
]);
var PrunedForkConfigError = class extends Error {
};
function validateForkContextConfig(value) {
  if (value === void 0) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("config.forkContext must be a JSON object");
  const config = value;
  if (config.mode !== void 0 && config.mode !== "full" && config.mode !== "pruned") {
    throw new Error('config.forkContext.mode must be "full" or "pruned"');
  }
  if (config.model !== void 0 && (typeof config.model !== "string" || !config.model.trim())) {
    throw new PrunedForkConfigError("config.forkContext.model must be a non-empty string");
  }
  if (config.mode === "pruned" && config.model === void 0) {
    throw new PrunedForkConfigError('config.forkContext.model is required when config.forkContext.mode is "pruned"');
  }
}
function isValidKeyId(value) {
  if (value !== value.trim()) return false;
  const parts = value.toLowerCase().split("+");
  const base = parts.pop();
  if (!base || !BASE_KEY_IDS.has(base)) return false;
  return parts.length <= KEY_MODIFIERS.size && new Set(parts).size === parts.length && parts.every((modifier) => KEY_MODIFIERS.has(modifier));
}
function resolveScheduledStoreRoot(value) {
  const expanded = value.startsWith("~/") ? path2.join(os.homedir(), value.slice(2)) : value;
  if (!path2.isAbsolute(expanded)) throw new Error(`config.scheduledRuns.storeRoot must be an absolute path or "~/...", got ${JSON.stringify(value)}`);
  return path2.normalize(expanded);
}
function validateScheduledRunsConfig(value) {
  if (value === void 0) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("config.scheduledRuns must be a JSON object");
  const enabled = value.enabled;
  if (enabled !== void 0 && typeof enabled !== "boolean") throw new Error("config.scheduledRuns.enabled must be a boolean");
  const storeRoot = value.storeRoot;
  if (storeRoot === void 0) return;
  if (typeof storeRoot !== "string" || !storeRoot.trim()) throw new Error("config.scheduledRuns.storeRoot must be a non-empty string");
  resolveScheduledStoreRoot(storeRoot);
}
function validateFleetKeybindingsConfig(value) {
  if (value === void 0) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("config.fleetKeybindings must be a JSON object");
  for (const [action, bindings] of Object.entries(value)) {
    if (!FLEET_KEYBINDING_ACTION_SET.has(action)) throw new Error(`config.fleetKeybindings.${action} is not a supported Fleet action`);
    if (!Array.isArray(bindings) || bindings.length === 0) throw new Error(`config.fleetKeybindings.${action} must be a non-empty array of strings`);
    for (const binding of bindings) {
      if (typeof binding !== "string" || !binding.trim()) throw new Error(`config.fleetKeybindings.${action} entries must be non-empty strings`);
    }
  }
}
function validateArtifactConfig(value) {
  if (value === void 0) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("config.artifactConfig must be a JSON object");
  const cleanupDays = value.cleanupDays;
  if (cleanupDays !== void 0 && (typeof cleanupDays !== "number" || !Number.isInteger(cleanupDays) || cleanupDays < 0)) {
    throw new Error("config.artifactConfig.cleanupDays must be a non-negative integer");
  }
}
function validateCapacityConfig(value) {
  if (value === void 0) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("config.capacity must be a JSON object");
  const abandonedSlotReleaseAfterMs = value.abandonedSlotReleaseAfterMs;
  if (abandonedSlotReleaseAfterMs !== void 0 && abandonedSlotReleaseAfterMs !== false && (typeof abandonedSlotReleaseAfterMs !== "number" || !Number.isInteger(abandonedSlotReleaseAfterMs) || abandonedSlotReleaseAfterMs < MIN_ABANDONED_SLOT_RELEASE_AFTER_MS || abandonedSlotReleaseAfterMs > MAX_ABANDONED_SLOT_RELEASE_AFTER_MS)) {
    throw new Error(`config.capacity.abandonedSlotReleaseAfterMs must be false or an integer from ${MIN_ABANDONED_SLOT_RELEASE_AFTER_MS} to ${MAX_ABANDONED_SLOT_RELEASE_AFTER_MS}`);
  }
}
function validateRunnerLaunchersConfig(value) {
  if (value === void 0) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("config.runnerLaunchers must be a JSON object mapping launcher names to argv arrays");
  for (const [name, argv] of Object.entries(value)) {
    const label = `config.runnerLaunchers[${JSON.stringify(name)}]`;
    if (!RUNNER_LAUNCHER_NAME_PATTERN.test(name)) throw new Error(`${label} has an invalid name; launcher names ${RUNNER_LAUNCHER_NAME_RULE}`);
    if (!Array.isArray(argv) || argv.length === 0 || argv.some((arg) => typeof arg !== "string" || !arg.trim() || arg.includes("\0"))) {
      throw new Error(`${label} must be a non-empty argv array of non-blank strings without NUL characters`);
    }
  }
}
function validateSessionSwitchConfig(value) {
  if (value === void 0) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("config.sessionSwitch must be a JSON object");
  const config = value;
  for (const key of Object.keys(config)) {
    if (key !== "promptTimeoutMs" && key !== "timeoutAnswer") throw new Error(`config.sessionSwitch.${key} is not supported`);
  }
  if (config.timeoutAnswer !== void 0 && !SESSION_SWITCH_ANSWERS.some((answer) => answer === config.timeoutAnswer)) {
    throw new Error('config.sessionSwitch.timeoutAnswer must be "take", "leave", or "stay"');
  }
  if (config.promptTimeoutMs !== void 0 && (typeof config.promptTimeoutMs !== "number" || !Number.isInteger(config.promptTimeoutMs) || config.promptTimeoutMs < 0 || config.promptTimeoutMs > 2147483647)) {
    throw new Error("config.sessionSwitch.promptTimeoutMs must be a non-negative integer no larger than 2147483647");
  }
}
function validateOrcaProgressTabsConfig(value) {
  if (value === void 0) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("config.orcaProgressTabs must be a JSON object");
  const config = value;
  for (const key of Object.keys(config)) {
    if (key !== "enabled") throw new Error(`config.orcaProgressTabs.${key} is not supported`);
  }
  if (config.enabled !== void 0 && typeof config.enabled !== "boolean") {
    throw new Error("config.orcaProgressTabs.enabled must be a boolean");
  }
}
function validateMainWindowRendererConfig(value) {
  if (value === void 0) return;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("config.mainWindowRenderer must be a JSON object");
  const rendererConfig = value;
  if (rendererConfig.horizontalSpacing !== void 0 && (typeof rendererConfig.horizontalSpacing !== "number" || !Number.isInteger(rendererConfig.horizontalSpacing) || rendererConfig.horizontalSpacing < 0 || rendererConfig.horizontalSpacing > 4)) {
    throw new Error("config.mainWindowRenderer.horizontalSpacing must be an integer from 0 to 4");
  }
  if (rendererConfig.compactResultMaxLines !== void 0 && (typeof rendererConfig.compactResultMaxLines !== "number" || !Number.isInteger(rendererConfig.compactResultMaxLines) || rendererConfig.compactResultMaxLines < 1)) {
    throw new Error("config.mainWindowRenderer.compactResultMaxLines must be a positive integer");
  }
}
function validateConfig(config) {
  for (const [key, replacement] of Object.entries(REMOVED_CONFIG_KEYS)) {
    if (Object.hasOwn(config, key)) throw new Error(`config.${key} was removed: ${replacement}. Delete the key.`);
  }
  if (config.worktree !== void 0 && typeof config.worktree !== "boolean") {
    throw new Error("config.worktree must be a boolean");
  }
  if (config.worktreeProvider !== void 0 && config.worktreeProvider !== "auto" && config.worktreeProvider !== "native" && config.worktreeProvider !== "worktrunk") {
    throw new Error('config.worktreeProvider must be "auto", "native", or "worktrunk"');
  }
  if (config.worktreeBranchPrefix !== void 0) {
    if (typeof config.worktreeBranchPrefix !== "string") throw new Error("config.worktreeBranchPrefix must be a string");
    normalizeWorktreeBranchPrefix(config.worktreeBranchPrefix);
  }
  if (config.defaultSubagentContext !== void 0 && config.defaultSubagentContext !== "fresh" && config.defaultSubagentContext !== "fork") {
    throw new Error('config.defaultSubagentContext must be "fresh" or "fork"');
  }
  validateForkContextConfig(config.forkContext);
  if (config.checkpointBeforeDeadlineMs !== void 0 && (typeof config.checkpointBeforeDeadlineMs !== "number" || !Number.isInteger(config.checkpointBeforeDeadlineMs) || config.checkpointBeforeDeadlineMs <= 0 || config.checkpointBeforeDeadlineMs > 2147483647)) {
    throw new Error("config.checkpointBeforeDeadlineMs must be a positive integer no larger than 2147483647");
  }
  if (config.foregroundDetachShortcut !== void 0 && (typeof config.foregroundDetachShortcut !== "string" || !isValidKeyId(config.foregroundDetachShortcut))) {
    throw new Error('config.foregroundDetachShortcut must be a valid keybinding string such as "ctrl+b"');
  }
  if (config.artifactDir !== void 0 && !ARTIFACT_DIR_PREFERENCES.has(config.artifactDir)) {
    throw new Error(`config.artifactDir must be "project", "session", or "temp"`);
  }
  if (config.maxActiveAsyncRunsPerSession !== void 0 && (typeof config.maxActiveAsyncRunsPerSession !== "number" || !Number.isInteger(config.maxActiveAsyncRunsPerSession) || config.maxActiveAsyncRunsPerSession < 0)) {
    throw new Error("config.maxActiveAsyncRunsPerSession must be a non-negative integer");
  }
  if (config.globalConcurrencyLimit !== void 0 && (typeof config.globalConcurrencyLimit !== "number" || !Number.isInteger(config.globalConcurrencyLimit) || config.globalConcurrencyLimit < 1)) {
    throw new Error("config.globalConcurrencyLimit must be a positive integer");
  }
  if (config.resultScanLogging !== void 0 && config.resultScanLogging !== "all" && config.resultScanLogging !== "activity" && config.resultScanLogging !== "off") {
    throw new Error('config.resultScanLogging must be "all", "activity", or "off"');
  }
  if (config.asyncWidgetCollapsed !== void 0 && typeof config.asyncWidgetCollapsed !== "boolean") {
    throw new Error("config.asyncWidgetCollapsed must be a boolean");
  }
  if (config.asyncWidgetLayout !== void 0 && config.asyncWidgetLayout !== "adaptive" && config.asyncWidgetLayout !== "rows") {
    throw new Error('config.asyncWidgetLayout must be "adaptive" or "rows"');
  }
  if (config.fastServiceTier !== void 0 && config.fastServiceTier !== "priority" && config.fastServiceTier !== "ultrafast") {
    throw new Error('config.fastServiceTier must be "priority" or "ultrafast"');
  }
  if (config.programStatus !== void 0 && typeof config.programStatus !== "boolean") {
    throw new Error("config.programStatus must be a boolean");
  }
  if (config.activeRunsPrompt !== void 0 && typeof config.activeRunsPrompt !== "boolean") {
    throw new Error("config.activeRunsPrompt must be a boolean");
  }
  if (config.pinToolDeclarations !== void 0 && typeof config.pinToolDeclarations !== "boolean") {
    throw new Error("config.pinToolDeclarations must be a boolean");
  }
  if (config.enableSlashCommands !== void 0 && typeof config.enableSlashCommands !== "boolean") {
    throw new Error("config.enableSlashCommands must be a boolean");
  }
  if (config.autoResume !== void 0 && typeof config.autoResume !== "boolean") {
    throw new Error("config.autoResume must be a boolean");
  }
  validateMissionStoreConfig(config.missions);
  validateAuthorityPolicy(config.authorityPolicy);
  validatePermissionConfig(config.permissions);
  validateScheduledRunsConfig(config.scheduledRuns);
  validateDisabledFeatures(config.disabledFeatures);
  validateFleetKeybindingsConfig(config.fleetKeybindings);
  validateArtifactConfig(config.artifactConfig);
  validateCapacityConfig(config.capacity);
  validateSessionSwitchConfig(config.sessionSwitch);
  if (config.modelExclusions !== void 0) throw new Error("config.modelExclusions was removed; model failures are no longer persisted or used for automatic switching");
  validateModelResponseAliases(config.modelResponseAliases);
  validateMainWindowRendererConfig(config.mainWindowRenderer);
  validateOrcaProgressTabsConfig(config.orcaProgressTabs);
  validateRunnerLaunchersConfig(config.runnerLaunchers);
}
function resolveConfigDefaultTimeoutMs(raw) {
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw <= 0 || raw > 2147483647) return void 0;
  return raw;
}
function getConfigPath() {
  return path2.join(getAgentDir(), "extensions", "subagent", "config.json");
}
function readConfigForUpdate(configPath = getConfigPath()) {
  if (!fs2.existsSync(configPath)) return {};
  const parsed = JSON.parse(fs2.readFileSync(configPath, "utf-8"));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Subagent config at '${configPath}' must be a JSON object`);
  }
  validateConfig(parsed);
  return parsed;
}
function resolveAsyncByDefault(config) {
  return config.asyncByDefault !== false;
}
function loadConfig({ strict = false } = {}) {
  const configPath = getConfigPath();
  try {
    return readConfigForUpdate(configPath);
  } catch (error) {
    if (strict) throw new Error(`Failed to load subagent config from '${configPath}': ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    if (error instanceof PrunedForkConfigError) throw error;
    try {
      const raw = JSON.parse(fs2.readFileSync(configPath, "utf-8"));
      if (raw && typeof raw === "object" && !Array.isArray(raw) && [...FAIL_CLOSED_CONFIG_KEYS, ...Object.keys(REMOVED_CONFIG_KEYS)].some((key) => Object.hasOwn(raw, key))) throw error;
    } catch (readError) {
      if (readError === error) throw error;
    }
    console.error(`Failed to load subagent config from '${configPath}':`, error);
  }
  return {};
}

// src/runs/shared/child-tool-plan.ts
import { createHash as createHash3 } from "node:crypto";
import * as fs6 from "node:fs";
import * as path6 from "node:path";
import { fileURLToPath } from "node:url";

// src/runs/shared/mcp-direct-tool-allowlist.ts
import { createHash as createHash2 } from "node:crypto";
import * as fs4 from "node:fs";
import * as os3 from "node:os";
import * as path4 from "node:path";

// src/runs/shared/mcp-config-sources.ts
import * as fs3 from "node:fs";
import * as os2 from "node:os";
import * as path3 from "node:path";
var PACKAGE_CONFIG_ROOT = "npm";
var PACKAGE_GIT_ROOT = "git";
var PLUGIN_SCHEMA = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
var PLUGIN_MCP_SCHEMA = "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json";
var PLUGIN_NAME_PATTERN = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;
var PLUGIN_STDIO_FIELDS = /* @__PURE__ */ new Set(["type", "command", "args", "env", "cwd"]);
var PLUGIN_HTTP_FIELDS = /* @__PURE__ */ new Set(["type", "url", "headers"]);
function isMcpServerDefinition(value) {
  if (!isRecord(value)) return false;
  for (const field of ["command", "socket", "cwd", "url", "bearerToken", "bearerTokenEnv", "protocolVersion", "httpTransport", "pluginDataDir"]) {
    if (value[field] !== void 0 && typeof value[field] !== "string") return false;
  }
  for (const field of ["args", "includeTools", "excludeTools"]) {
    if (value[field] !== void 0 && !isStringArray(value[field])) return false;
  }
  for (const field of ["env", "headers"]) {
    if (value[field] !== void 0 && !isStringRecord(value[field])) return false;
  }
  for (const field of ["exposeResources", "literalEnv", "inheritEnv", "openUi"]) {
    if (value[field] !== void 0 && typeof value[field] !== "boolean") return false;
  }
  if (value.requestHeadersCommand !== void 0 && !isRequestHeadersCommand(value.requestHeadersCommand)) return false;
  if (value.auth !== void 0 && value.auth !== "oauth" && value.auth !== "bearer" && value.auth !== false) return false;
  return value.directTools === void 0 || typeof value.directTools === "boolean" || value.directTools === "search" || isStringArray(value.directTools);
}
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isStringArray(value) {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}
function isStringRecord(value) {
  return isRecord(value) && Object.values(value).every((entry) => typeof entry === "string");
}
function isRequestHeadersCommand(value) {
  if (!isRecord(value) || typeof value.command !== "string") return false;
  if (value.args !== void 0 && !isStringArray(value.args)) return false;
  if (value.env !== void 0 && !isStringRecord(value.env)) return false;
  return value.timeoutMs === void 0 || typeof value.timeoutMs === "number" && Number.isFinite(value.timeoutMs);
}
function loadPackageMcpServers(cwd) {
  const servers = {};
  const seen = /* @__PURE__ */ new Set();
  for (const packageRoot of getConfiguredPackageRoots(cwd)) {
    const manifest = readJson(path3.join(packageRoot, "package.json"));
    if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) continue;
    const packageName = manifest.name;
    if (typeof packageName !== "string" || !packageName) continue;
    const mcpValue = manifest.pi?.mcp;
    const configPaths = typeof mcpValue === "string" ? [mcpValue] : Array.isArray(mcpValue) && mcpValue.every((value) => typeof value === "string") ? mcpValue : [];
    const packagePrefix = formatName(packageName, "package");
    for (const configPath of configPaths) {
      const resolvedPath = resolvePackageConfigPath(packageRoot, configPath);
      if (!resolvedPath) continue;
      const config = readJson(resolvedPath);
      if (!config || typeof config !== "object" || Array.isArray(config)) continue;
      const rawServers = config.mcpServers;
      if (!rawServers || typeof rawServers !== "object" || Array.isArray(rawServers)) continue;
      for (const [serverName, definition] of Object.entries(rawServers)) {
        if (!isMcpServerDefinition(definition)) continue;
        const normalizedName = `${packagePrefix}__${formatName(serverName, "server")}`;
        if (seen.has(normalizedName)) continue;
        seen.add(normalizedName);
        servers[normalizedName] = definition;
      }
    }
  }
  return servers;
}
function loadAgentPluginMcpServers(paths, cwd) {
  const servers = {};
  if (!Array.isArray(paths)) return servers;
  for (const configuredPath of paths) {
    if (typeof configuredPath !== "string") continue;
    const pluginRoot = resolvePluginPath(configuredPath, cwd);
    const manifest = readJson(path3.join(pluginRoot, "plugin.json"));
    if (!isValidPluginManifest(manifest)) continue;
    const config = readJson(path3.join(pluginRoot, "mcp.json"));
    if (!isValidPluginConfig(config)) continue;
    const rawServers = config.mcpServers;
    for (const [serverName, rawDefinition] of Object.entries(rawServers)) {
      const definition = translatePluginServer(manifest.name, pluginRoot, rawDefinition);
      if (!definition) continue;
      const normalizedName = `${formatName(manifest.name, "plugin")}__${formatName(serverName, "server")}`;
      if (Object.hasOwn(servers, normalizedName)) continue;
      servers[normalizedName] = definition;
    }
  }
  return servers;
}
function getConfiguredPackageRoots(cwd) {
  const roots = [];
  const projectConfigDir = findProjectConfigDir(cwd);
  const sources = [
    { path: path3.join(projectConfigDir, "settings.json"), baseDir: projectConfigDir },
    { path: path3.join(getAgentDir(), "settings.json"), baseDir: getAgentDir() }
  ];
  for (const source of sources) {
    const settings = readJson(source.path);
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) continue;
    const packages = settings.packages;
    if (!Array.isArray(packages)) continue;
    for (const entry of packages) {
      const packageSource = typeof entry === "string" ? entry : entry && typeof entry === "object" && !Array.isArray(entry) && typeof entry.source === "string" ? entry.source : void 0;
      if (!packageSource) continue;
      const root = resolvePackageRoot(packageSource, source.baseDir);
      if (root && !roots.includes(root)) roots.push(root);
    }
  }
  return roots;
}
function findProjectConfigDir(cwd) {
  const projectRoot = findConfiguredProjectRoot(path3.resolve(cwd));
  return projectRoot ? getProjectConfigDir(projectRoot) : path3.join(path3.resolve(cwd), getConfigDirName());
}
function resolvePackageRoot(source, baseDir) {
  const trimmed = source.trim();
  if (!trimmed) return void 0;
  if (trimmed.startsWith("npm:")) {
    const packageName = parseNpmPackageName(trimmed);
    return packageName ? resolveContainedPath(path3.join(baseDir, PACKAGE_CONFIG_ROOT, "node_modules"), packageName) ?? void 0 : void 0;
  }
  if (trimmed.startsWith("git:") || /^(?:https?:\/\/|ssh:\/\/|git@[^:]+:)/.test(trimmed)) {
    const parsed = parseGitPackagePath(trimmed.startsWith("git:") ? trimmed : `git:${trimmed}`);
    return parsed ? path3.join(baseDir, PACKAGE_GIT_ROOT, parsed.host, parsed.repoPath) : void 0;
  }
  const localPath = trimmed.startsWith("file:") ? trimmed.slice(5) : trimmed;
  if (localPath === "~") return os2.homedir();
  if (localPath.startsWith("~/")) return path3.join(os2.homedir(), localPath.slice(2));
  return path3.isAbsolute(localPath) ? path3.resolve(localPath) : path3.resolve(baseDir, localPath);
}
function parseNpmPackageName(source) {
  const spec = source.slice(4).trim();
  if (!spec) return void 0;
  const match = spec.match(/^(@?[^@]+(?:\/[^@]+)?)(?:@(.+))?$/);
  const packageName = match?.[1] ?? spec;
  return resolveContainedPath("/", packageName) ? packageName : void 0;
}
function parseGitPackagePath(source) {
  const spec = source.slice(4).trim();
  if (!spec) return void 0;
  let host = "";
  let repoPath = "";
  const scpLike = spec.match(/^git@([^:]+):(.+)$/);
  if (scpLike) {
    host = scpLike[1] ?? "";
    repoPath = scpLike[2] ?? "";
  } else if (/^[a-z][a-z0-9+.-]*:\/\//i.test(spec)) {
    try {
      const url = new URL(spec);
      host = url.hostname;
      repoPath = url.pathname.replace(/^\/+/, "");
    } catch {
      return void 0;
    }
  } else {
    const slashIndex = spec.indexOf("/");
    if (slashIndex < 0) return void 0;
    host = spec.slice(0, slashIndex);
    repoPath = spec.slice(slashIndex + 1);
  }
  const normalizedPath = stripGitRef(repoPath).replace(/\.git$/, "").replace(/^\/+/, "");
  if (!host || !isSafePackagePath(host) || !isSafePackagePath(normalizedPath) || normalizedPath.split(/[\\/]/).length < 2) {
    return void 0;
  }
  return { host, repoPath: normalizedPath };
}
function stripGitRef(repoPath) {
  const atIndex = repoPath.indexOf("@");
  const hashIndex = repoPath.indexOf("#");
  const refIndex = [atIndex, hashIndex].filter((index) => index >= 0).sort((a, b) => a - b)[0];
  return refIndex === void 0 ? repoPath : repoPath.slice(0, refIndex);
}
function isSafePackagePath(value) {
  return value.length > 0 && !path3.isAbsolute(value) && value.split(/[\\/]/).every((part) => part.length > 0 && part !== "." && part !== "..");
}
function resolvePackageConfigPath(packageRoot, configuredPath) {
  const lexicalPath = resolveContainedPath(packageRoot, configuredPath);
  if (!lexicalPath || !fs3.existsSync(lexicalPath)) return void 0;
  try {
    if (!fs3.statSync(lexicalPath).isFile()) return void 0;
    const packageRealPath = fs3.realpathSync(packageRoot);
    const configRealPath = fs3.realpathSync(lexicalPath);
    return resolveContainedPath(packageRealPath, configRealPath) ?? void 0;
  } catch {
    return void 0;
  }
}
function resolveContainedPath(root, value) {
  const resolved = path3.resolve(root, value);
  const relative2 = path3.relative(root, resolved);
  return relative2 === "" || !relative2.startsWith("..") && !relative2.startsWith(path3.sep) && !path3.isAbsolute(relative2) ? resolved : void 0;
}
function resolvePluginPath(configuredPath, cwd) {
  if (configuredPath === "~") return path3.resolve(process.env.HOME ?? "", ".");
  if (configuredPath.startsWith("~/")) return path3.resolve(process.env.HOME ?? "", configuredPath.slice(2));
  return path3.isAbsolute(configuredPath) ? path3.resolve(configuredPath) : path3.resolve(cwd, configuredPath);
}
function isValidPluginManifest(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const manifest = value;
  return manifest.$schema === PLUGIN_SCHEMA && typeof manifest.name === "string" && manifest.name.length >= 1 && manifest.name.length <= 64 && PLUGIN_NAME_PATTERN.test(manifest.name);
}
function isValidPluginConfig(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const config = value;
  return config.$schema === PLUGIN_MCP_SCHEMA && Object.keys(config).every((key) => key === "$schema" || key === "mcpServers") && !!config.mcpServers && typeof config.mcpServers === "object" && !Array.isArray(config.mcpServers);
}
function translatePluginServer(pluginName, pluginRoot, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
  const raw = value;
  if (raw.type === "stdio") return translatePluginStdioServer(pluginName, pluginRoot, raw);
  if (raw.type === "streamable-http" || raw.type === "sse") return translatePluginHttpServer(raw);
  return void 0;
}
function translatePluginStdioServer(pluginName, pluginRoot, raw) {
  if (Object.keys(raw).some((key) => !PLUGIN_STDIO_FIELDS.has(key))) return void 0;
  if (typeof raw.command !== "string" || !raw.command) return void 0;
  if (!isBareCommand(raw.command) && !raw.command.startsWith("./")) return void 0;
  const args = stringArray(raw.args);
  if (raw.args !== void 0 && !args) return void 0;
  const env = stringRecord(raw.env);
  if (raw.env !== void 0 && !env) return void 0;
  if (env && (Object.hasOwn(env, "PLUGIN_ROOT") || Object.hasOwn(env, "PLUGIN_DATA"))) return void 0;
  const pluginDataDir = path3.join(getAgentDir(), "agent-plugin-data", pluginName);
  const command = raw.command.startsWith("./") ? resolveContainedPath(pluginRoot, raw.command) : raw.command;
  if (!command) return void 0;
  const cwd = resolvePluginCwd(raw.cwd, pluginRoot, pluginDataDir);
  if (!cwd) return void 0;
  return {
    command,
    args: (args ?? []).map((value) => expandPluginPlaceholders(value, pluginRoot, pluginDataDir)),
    env: {
      ...Object.fromEntries(Object.entries(env ?? {}).map(([key, value]) => [key, expandPluginPlaceholders(value, pluginRoot, pluginDataDir)])),
      PLUGIN_ROOT: pluginRoot,
      PLUGIN_DATA: pluginDataDir
    },
    cwd,
    pluginDataDir,
    literalEnv: true
  };
}
function translatePluginHttpServer(raw) {
  if (Object.keys(raw).some((key) => !PLUGIN_HTTP_FIELDS.has(key))) return void 0;
  if (typeof raw.url !== "string" || !isValidPluginUrl(raw.url)) return void 0;
  const headers = stringRecord(raw.headers);
  if (raw.headers !== void 0 && !headers) return void 0;
  if (headers) {
    const normalized = /* @__PURE__ */ new Set();
    for (const key of Object.keys(headers)) {
      const lower = key.toLowerCase();
      if (normalized.has(lower)) return void 0;
      normalized.add(lower);
    }
    try {
      new Headers(headers);
    } catch {
      return void 0;
    }
  }
  return { url: raw.url, ...headers ? { headers } : {}, httpTransport: raw.type };
}
function resolvePluginCwd(value, pluginRoot, pluginDataDir) {
  if (value === void 0) return pluginRoot;
  if (typeof value !== "string") return void 0;
  if (value.startsWith("./")) return resolveContainedPath(pluginRoot, value);
  if (value === "${PLUGIN_ROOT}" || value.startsWith("${PLUGIN_ROOT}/")) return resolveContainedPath(pluginRoot, value.replace("${PLUGIN_ROOT}", "."));
  if (value === "${PLUGIN_DATA}" || value.startsWith("${PLUGIN_DATA}/")) return resolveContainedPath(pluginDataDir, value.replace("${PLUGIN_DATA}", "."));
  return void 0;
}
function expandPluginPlaceholders(value, pluginRoot, pluginDataDir) {
  return value.replaceAll("${PLUGIN_ROOT}", pluginRoot).replaceAll("${PLUGIN_DATA}", pluginDataDir);
}
function isBareCommand(command) {
  return !command.includes("/") && !command.includes("\\") && !command.includes("${PLUGIN_ROOT}") && !command.includes("${PLUGIN_DATA}");
}
function isValidPluginUrl(value) {
  if (value.includes("${") || value.includes("$env:") || value.includes("{env:")) return false;
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username || url.password || url.hash) return false;
  if (url.protocol === "https:") return true;
  const host = url.hostname.toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]" || /^127(?:\.\d{1,3}){3}$/.test(host);
}
function stringArray(value) {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string") ? value : void 0;
}
function stringRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
  const entries = Object.entries(value);
  if (entries.some(([, entry]) => typeof entry !== "string")) return void 0;
  return Object.fromEntries(entries);
}
function formatName(value, fallback) {
  return value.replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^[_-]+|[_-]+$/g, "") || fallback;
}
function readJson(filePath) {
  let content;
  try {
    content = fs3.readFileSync(filePath, "utf-8");
  } catch (error) {
    if (error.code === "ENOENT") return void 0;
    throw new Error(`Failed to read JSON file '${filePath}': ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`Invalid JSON in '${filePath}': ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

// src/runs/shared/mcp-direct-tool-grant.ts
var BUILTIN_TOOL_NAMES = /* @__PURE__ */ new Set(["read", "bash", "edit", "write", "grep", "find", "ls", "mcp"]);
function normalizeMcpDirectToolSelectors(selectors) {
  return [...new Set((selectors ?? []).map(trimTrailingSlashes).filter(Boolean))];
}
function trimTrailingSlashes(selector) {
  let end = selector.length;
  while (end > 0 && selector[end - 1] === "/") end -= 1;
  return selector.slice(0, end);
}
function parseMcpDirectToolSelectors(selectors) {
  const servers = /* @__PURE__ */ new Set();
  const tools = /* @__PURE__ */ new Map();
  for (const item of selectors) {
    if (item.includes("/")) {
      const [server, tool] = item.split("/", 2);
      if (server && tool) {
        if (!tools.has(server)) tools.set(server, /* @__PURE__ */ new Set());
        tools.get(server).add(tool);
      } else if (server) {
        servers.add(server);
      }
    } else if (item) {
      servers.add(item);
    }
  }
  return { servers, tools };
}
function planMcpDirectToolGrant(input) {
  const selectors = normalizeMcpDirectToolSelectors(input.selectors);
  if (selectors.length === 0) return { selections: [], unresolvedSelectors: [] };
  const { servers: selectedServers, tools: selectedTools } = parseMcpDirectToolSelectors(selectors);
  const selections = [];
  const seenNames = /* @__PURE__ */ new Set();
  for (const [serverName, server] of Object.entries(input.servers)) {
    const metadata = input.metadata[serverName];
    if (!metadata) continue;
    const toolFilter = selectedServers.has(serverName) ? true : selectedTools.get(serverName);
    if (!toolFilter) continue;
    const prefix = normalizeMcpToolPrefix(server.toolPrefix ?? input.toolPrefix);
    for (const tool of Array.isArray(metadata.tools) ? metadata.tools : []) {
      if (typeof tool?.name !== "string" || !tool.name) continue;
      if (toolFilter !== true && !toolFilter.has(tool.name)) continue;
      if (!isToolAllowed(tool.name, serverName, prefix, server.includeTools, server.excludeTools)) continue;
      const name = formatToolName(tool.name, serverName, prefix);
      if (BUILTIN_TOOL_NAMES.has(name) || seenNames.has(name)) continue;
      seenNames.add(name);
      selections.push({ name, selector: `${serverName}/${tool.name}` });
    }
    if (server.exposeResources === false) continue;
    for (const resource of Array.isArray(metadata.resources) ? metadata.resources : []) {
      if (typeof resource?.name !== "string" || !resource.name || typeof resource.uri !== "string" || !resource.uri) continue;
      const baseName = `get_${resourceNameToToolName(resource.name)}`;
      if (toolFilter !== true && !toolFilter.has(baseName)) continue;
      if (!isToolAllowed(baseName, serverName, prefix, server.includeTools, server.excludeTools)) continue;
      const name = formatToolName(baseName, serverName, prefix);
      if (BUILTIN_TOOL_NAMES.has(name) || seenNames.has(name)) continue;
      seenNames.add(name);
      selections.push({ name, selector: `${serverName}/${baseName}` });
    }
  }
  const unresolvedSelectors = selectors.filter(
    (selector) => selector.includes("/") ? !selections.some((selection) => selection.selector === selector) : !selections.some((selection) => selection.selector.startsWith(`${selector}/`))
  );
  return { selections, unresolvedSelectors };
}
function normalizeMcpToolPrefix(value) {
  return value === "none" || value === "short" || value === "mcp" || value === "server" ? value : "server";
}
function formatUnresolvedMcpDirectToolSelectors(selectors) {
  return `Unresolved MCP direct-tool selectors: ${selectors.join(", ")}. Direct MCP tools require a matching configured server and fresh metadata cache; runtime-registered servers require a host/pi-mcp-adapter handoff before child launch.`;
}
function getServerPrefix(serverName, mode) {
  if (mode === "none") return "";
  if (mode === "short") return sanitizeServerPrefix(serverName.replace(/-?mcp$/i, "")) || "mcp";
  if (mode === "mcp") return `mcp__${sanitizeServerPrefix(serverName)}`;
  return sanitizeServerPrefix(serverName);
}
function sanitizeServerPrefix(serverName) {
  return Array.from(serverName, (char) => /^[A-Za-z0-9_-]$/.test(char) ? char : `_${char.codePointAt(0).toString(16)}_`).join("");
}
function formatToolName(toolName, serverName, prefix) {
  const serverPrefix = getServerPrefix(serverName, prefix);
  const sanitized = toolName.replace(/\./g, "_");
  if (serverPrefix && sanitized.startsWith(`${serverPrefix}_`) && sanitized.length > serverPrefix.length + 1) {
    return sanitized;
  }
  return serverPrefix ? `${serverPrefix}_${sanitized}` : sanitized;
}
function isToolAllowed(toolName, serverName, prefix, includeTools, excludeTools) {
  const candidates = toolNameCandidates(toolName, serverName, prefix);
  return (!Array.isArray(includeTools) || includeTools.length === 0 || matchesToolPatterns(candidates, includeTools)) && !matchesToolPatterns(candidates, excludeTools);
}
function toolNameCandidates(toolName, serverName, prefix) {
  return /* @__PURE__ */ new Set([
    toolName,
    `mcp_${toolName}`,
    formatToolName(toolName, serverName, prefix),
    formatToolName(toolName, serverName, "server"),
    formatToolName(toolName, serverName, "short"),
    formatToolName(toolName, serverName, "mcp"),
    formatToolName(toolName, serverName, "none")
  ]);
}
function matchesToolPatterns(candidates, patterns) {
  if (!Array.isArray(patterns) || patterns.length === 0) return false;
  for (const pattern of patterns) {
    if (typeof pattern !== "string") continue;
    const normalizedPattern = normalizeToolName(pattern);
    const matcher = normalizedPattern.includes("*") || normalizedPattern.includes("?") ? globToRegExp(normalizedPattern) : void 0;
    for (const candidate of candidates) {
      const normalizedCandidate = normalizeToolName(candidate);
      if (matcher ? matcher.test(normalizedCandidate) : normalizedCandidate === normalizedPattern) return true;
    }
  }
  return false;
}
function globToRegExp(pattern) {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
  return new RegExp(`^${escaped}$`);
}
function normalizeToolName(value) {
  return value.replace(/-/g, "_");
}
function resourceNameToToolName(name) {
  let result = name.replace(/[^a-zA-Z0-9]/g, "_").replace(/_+/g, "_").replace(/^_+/, "").replace(/_+$/, "").toLowerCase();
  if (!result || /^\d/.test(result)) result = `resource${result ? `_${result}` : ""}`;
  return result;
}

// src/runs/shared/mcp-direct-tool-allowlist.ts
var CACHE_VERSION = 1;
var GENERIC_GLOBAL_CONFIG_PATH = path4.join(os3.homedir(), ".config", "mcp", "mcp.json");
var IMPORT_PATHS = {
  cursor: [path4.join(os3.homedir(), ".cursor", "mcp.json")],
  "claude-code": [
    path4.join(os3.homedir(), ".claude", "mcp.json"),
    path4.join(os3.homedir(), ".claude.json"),
    path4.join(os3.homedir(), ".claude", "claude_desktop_config.json")
  ],
  "claude-desktop": [path4.join(os3.homedir(), "Library", "Application Support", "Claude", "claude_desktop_config.json")],
  codex: [path4.join(os3.homedir(), ".codex", "config.json")],
  windsurf: [path4.join(os3.homedir(), ".windsurf", "mcp.json")],
  vscode: [".vscode/mcp.json"]
};
var MCP_RUNTIME_SNAPSHOT_EVENT = "pi-mcp-adapter:runtime-snapshot:v1";
var MCP_RUNTIME_SNAPSHOT_VERSION = 1;
function resolveMcpDirectToolResolution(mcpDirectTools, cwd = process.cwd(), runtimeSnapshotHost, configOverride) {
  const selectors = normalizeMcpDirectToolSelectors(mcpDirectTools);
  if (selectors.length === 0) return { selections: [], unresolvedSelectors: [] };
  if (usesBuiltinMcp(runtimeSnapshotHost)) {
    return resolveBuiltinMcpSelections(selectors, runtimeSnapshotHost.getAllTools?.() ?? []);
  }
  const config = configOverride ?? loadMcpConfig(cwd);
  const { servers: selectedServers, tools: selectedTools } = parseMcpDirectToolSelectors(selectors);
  const runtimeSelectionServers = /* @__PURE__ */ new Set([...selectedServers, ...selectedTools.keys()]);
  const runtimeServers = resolveRuntimeMcpServers(config, runtimeSelectionServers, runtimeSnapshotHost);
  const resolvedConfig = Object.keys(runtimeServers).length > 0 ? mergeConfigs(config, { mcpServers: runtimeServers }) : config;
  const enabledSelectors = selectors.filter((selector) => resolvedConfig.mcpServers[selector.split("/", 1)[0]]?.disabled !== true);
  validateSelectedServerDefinitions(resolvedConfig, enabledSelectors);
  const runtime = Object.keys(runtimeServers).length > 0 ? { mcpConfig: resolvedConfig, runtimeServerNames: Object.keys(runtimeServers) } : {};
  if (enabledSelectors.length === 0) return { selections: [], unresolvedSelectors: [], ...runtime };
  const cache = loadMetadataCache();
  if (!cache) return { selections: [], unresolvedSelectors: enabledSelectors, ...runtime };
  const validMetadata = {};
  for (const [serverName, definition] of Object.entries(resolvedConfig.mcpServers)) {
    if (definition.disabled === true) continue;
    const serverCache = cache.servers[serverName];
    if (isServerCacheValid(serverCache, definition)) validMetadata[serverName] = serverCache;
  }
  const grant = planMcpDirectToolGrant({
    selectors: enabledSelectors,
    servers: resolvedConfig.mcpServers,
    metadata: validMetadata,
    toolPrefix: resolvedConfig.settings?.toolPrefix
  });
  return {
    selections: grant.selections,
    unresolvedSelectors: grant.unresolvedSelectors,
    ...runtime
  };
}
function usesBuiltinMcp(host) {
  const commands = host?.getCommands?.() ?? [];
  return commands.find((command) => command.name === "mcp")?.sourceInfo.path === "builtin:mcp" && !commands.some((command) => /^mcp-adapter(?::\d+)?$/.test(command.name));
}
function resolveBuiltinMcpSelections(selectors, tools) {
  const selections = [];
  const unresolvedSelectors = [];
  for (const selector of selectors) {
    const slash = selector.indexOf("/");
    const server = slash === -1 ? selector : selector.slice(0, slash);
    const inServer = tools.filter((tool) => tool.namespace?.name === `mcp__${server.replace(/-/g, "_")}`);
    const toolName = slash === -1 ? void 0 : builtinMcpToolNames(server, selector.slice(slash + 1)).find((name) => inServer.some((tool) => tool.name === name));
    const matches = inServer.filter((tool) => tool.exposure !== "hidden" && (slash === -1 || tool.name === toolName));
    if (matches.length === 0) unresolvedSelectors.push(selector);
    for (const tool of matches) {
      if (!selections.some((selection) => selection.name === tool.name)) selections.push({ name: tool.name, selector });
    }
  }
  return { selections, unresolvedSelectors, builtin: true };
}
function builtinMcpToolNames(server, tool) {
  const name = `mcp__${server}__${tool}`.replace(/[^A-Za-z0-9_]/g, "_");
  const hash = createHash2("sha256").update(`${server}\0${tool}`).digest("hex").slice(0, 8);
  const suffixed = `${name.slice(0, 64 - hash.length - 1)}_${hash}`;
  return name.length <= 64 ? [suffixed, name] : [suffixed];
}
function formatUnresolvedBuiltinMcpSelectors(agentName, selectors) {
  const subject = agentName ? `Agent '${agentName}'` : "Subagent";
  return `${subject} selects MCP tools that Pi's built-in MCP does not offer: ${selectors.map((selector) => `mcp:${selector}`).join(", ")}. The server may be missing, disconnected, still connecting, or its tools hidden; check /mcp.`;
}
function extensionOnlyMcpServers(selections, host, cwd, projectTrusted, loadedByChild) {
  const registered = new Set(host.getMcpServers?.().filter(({ extensionPath }) => !loadedByChild(extensionPath)).map(({ name }) => name));
  const servers = [...new Set(selections.map(({ selector }) => selector.split("/")[0]))].filter((server) => registered.has(server));
  if (servers.length === 0) return [];
  const files = [path4.join(getAgentDir(), "mcp.json"), ...projectTrusted ? [path4.join(cwd, ".pi", "mcp.json")] : []];
  const configured = new Set(files.flatMap((file) => {
    let parsed;
    try {
      parsed = JSON.parse(fs4.readFileSync(file, "utf-8"));
    } catch {
      return [];
    }
    return isRecord2(parsed) && isRecord2(parsed.mcpServers) ? Object.keys(parsed.mcpServers) : [];
  }));
  return servers.filter((server) => !configured.has(server));
}
function loadMetadataCache() {
  const cachePath = path4.join(getAgentDir(), "mcp-cache.json");
  let parsed;
  try {
    parsed = JSON.parse(fs4.readFileSync(cachePath, "utf-8"));
  } catch {
    return null;
  }
  if (!isRecord2(parsed) || parsed.version !== CACHE_VERSION || !isRecord2(parsed.servers)) return null;
  const servers = {};
  for (const [name, value] of Object.entries(parsed.servers)) {
    const entry = parseServerCacheEntry(value);
    if (entry) servers[name] = entry;
  }
  return { version: CACHE_VERSION, servers };
}
function parseServerCacheEntry(value) {
  if (!isRecord2(value)) return void 0;
  if (value.configHash !== void 0 && typeof value.configHash !== "string") return void 0;
  if (value.cachedAt !== void 0 && (typeof value.cachedAt !== "number" || !Number.isFinite(value.cachedAt))) return void 0;
  if (value.tools !== void 0 && !Array.isArray(value.tools)) return void 0;
  if (value.resources !== void 0 && !Array.isArray(value.resources)) return void 0;
  const tools = value.tools?.map(parseCachedTool);
  const resources = value.resources?.map(parseCachedResource);
  if (tools && !tools.every((entry) => entry !== void 0)) return void 0;
  if (resources && !resources.every((entry) => entry !== void 0)) return void 0;
  return {
    ...value.configHash !== void 0 ? { configHash: value.configHash } : {},
    ...value.cachedAt !== void 0 ? { cachedAt: value.cachedAt } : {},
    ...tools ? { tools } : {},
    ...resources ? { resources } : {}
  };
}
function parseCachedTool(value) {
  if (!isRecord2(value) || value.name !== void 0 && typeof value.name !== "string") return void 0;
  return value.name === void 0 ? {} : { name: value.name };
}
function parseCachedResource(value) {
  if (!isRecord2(value)) return void 0;
  if (value.uri !== void 0 && typeof value.uri !== "string") return void 0;
  if (value.name !== void 0 && typeof value.name !== "string") return void 0;
  return {
    ...value.uri !== void 0 ? { uri: value.uri } : {},
    ...value.name !== void 0 ? { name: value.name } : {}
  };
}
function resolveRuntimeMcpServers(config, selectedServers, runtimeSnapshotHost) {
  if (!runtimeSnapshotHost) return {};
  const runtimeServers = {};
  for (const serverName of selectedServers) {
    if (Object.hasOwn(config.mcpServers, serverName)) continue;
    try {
      const snapshot = getRuntimeMcpServerSnapshot(runtimeSnapshotHost, serverName);
      runtimeServers[serverName] = snapshot.definition;
    } catch {
    }
  }
  return runtimeServers;
}
function getRuntimeMcpServerSnapshot(host, name) {
  const request = {
    version: MCP_RUNTIME_SNAPSHOT_VERSION,
    name
  };
  host.events.emit(MCP_RUNTIME_SNAPSHOT_EVENT, request);
  if (!request.result) throw new Error("pi-mcp-adapter is not installed for this Pi instance");
  if (!request.result.ok) throw request.result.error;
  const snapshot = request.result.snapshot;
  if (!snapshot || snapshot.name !== name || snapshot.runtime !== true || snapshot.persisted !== false || !isMcpServerDefinition(snapshot.definition)) {
    throw new Error(`Invalid MCP runtime snapshot for server "${name}"`);
  }
  return snapshot;
}
function loadMcpConfig(cwd) {
  const resolvedCwd = path4.resolve(cwd);
  const projectRoot = findConfiguredProjectRoot(resolvedCwd) ?? resolvedCwd;
  let config = { mcpServers: {} };
  for (const sourcePath of getConfigPaths(projectRoot)) {
    const loaded = readConfig(sourcePath);
    if (!loaded) continue;
    config = mergeConfigs(config, expandImports(loaded, projectRoot));
  }
  const packageServers = loadPackageMcpServers(projectRoot);
  const pluginServers = loadAgentPluginMcpServers(config.settings?.agentPluginPaths, projectRoot);
  const packageOnlyServers = Object.fromEntries(
    Object.entries(packageServers).filter(([name]) => !Object.hasOwn(pluginServers, name))
  );
  return mergeConfigs(
    { mcpServers: packageOnlyServers },
    mergeConfigs({ mcpServers: pluginServers }, config)
  );
}
function getConfigPaths(projectRoot) {
  const agentDir = getAgentDir();
  const projectDir = getProjectConfigDir(projectRoot);
  const candidates = [
    GENERIC_GLOBAL_CONFIG_PATH,
    path4.join(agentDir, "mcp-adapter.json"),
    path4.resolve(projectRoot, ".mcp.json"),
    path4.join(projectDir, "mcp-adapter.json")
  ];
  return [...new Set(candidates)];
}
function readConfig(configPath) {
  let parsed;
  try {
    parsed = JSON.parse(fs4.readFileSync(configPath, "utf-8"));
  } catch {
    return null;
  }
  return validateConfig2(parsed);
}
function validateConfig2(raw) {
  if (!isRecord2(raw)) return { mcpServers: {} };
  const obj = raw;
  const servers = obj.mcpServers ?? obj["mcp-servers"] ?? {};
  return {
    mcpServers: parseServerEntries(servers),
    imports: Array.isArray(obj.imports) ? obj.imports.filter((value) => isImportKind(value)) : void 0,
    settings: parseSettings(obj.settings)
  };
}
function parseServerEntries(value) {
  if (!isRecord2(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry) => isMcpServerDefinition(entry[1])));
}
function parseSettings(value) {
  if (!isRecord2(value)) return void 0;
  const toolPrefix = value.toolPrefix === "server" || value.toolPrefix === "short" || value.toolPrefix === "none" || value.toolPrefix === "mcp" ? value.toolPrefix : void 0;
  const settings = {
    ...toolPrefix ? { toolPrefix } : {},
    ...value.agentPluginPaths !== void 0 ? { agentPluginPaths: value.agentPluginPaths } : {}
  };
  return Object.keys(settings).length ? settings : void 0;
}
function mergeConfigs(base, next) {
  const imports = [...base.imports ?? [], ...next.imports ?? []];
  return {
    mcpServers: mergeServerDefinitions(base.mcpServers, next.mcpServers),
    imports: imports.length ? [...new Set(imports)] : void 0,
    settings: next.settings ? { ...base.settings, ...next.settings } : base.settings
  };
}
function mergeServerDefinitions(base, next) {
  const servers = { ...base };
  for (const [name, definition] of Object.entries(next)) {
    const previous = base[name];
    if (previous && Object.keys(definition).every((key) => key === "disabled")) servers[name] = { ...previous, ...definition };
    else servers[name] = previous?.disabled === void 0 ? definition : { disabled: previous.disabled, ...definition };
  }
  return servers;
}
function expandImports(config, cwd) {
  if (!config.imports?.length) return config;
  const importedServers = {};
  for (const importKind of config.imports) {
    const importPath = resolveImportPath(importKind, cwd);
    if (!importPath) continue;
    let imported;
    try {
      imported = JSON.parse(fs4.readFileSync(importPath, "utf-8"));
    } catch {
      continue;
    }
    for (const [name, definition] of Object.entries(extractServers(imported, importKind))) {
      if (!importedServers[name]) importedServers[name] = definition;
    }
  }
  return {
    imports: config.imports,
    settings: config.settings,
    mcpServers: mergeServerDefinitions(importedServers, config.mcpServers)
  };
}
function resolveImportPath(importKind, cwd) {
  for (const candidate of IMPORT_PATHS[importKind]) {
    const fullPath = candidate.startsWith(".") ? path4.resolve(cwd, candidate) : candidate;
    if (fs4.existsSync(fullPath)) return fullPath;
  }
  return null;
}
function extractServers(config, kind) {
  if (!isRecord2(config)) return {};
  const obj = config;
  const servers = kind === "cursor" || kind === "windsurf" || kind === "vscode" ? obj.mcpServers ?? obj["mcp-servers"] : obj.mcpServers;
  return parseServerEntries(servers);
}
function validateSelectedServerDefinitions(config, selectors) {
  const { servers, tools } = parseMcpDirectToolSelectors(selectors);
  for (const serverName of /* @__PURE__ */ new Set([...servers, ...tools.keys()])) {
    const definition = config.mcpServers[serverName];
    if (definition) computeMcpServerHash(definition);
  }
}
function isServerCacheValid(entry, definition) {
  if (!entry || entry.configHash !== computeMcpServerHash(definition)) return false;
  return !!entry.cachedAt && typeof entry.cachedAt === "number";
}
function computeMcpServerHash(definition) {
  const isStdio = definition.command !== void 0;
  const literalEnv = isStdio && definition.literalEnv === true;
  const identity = {
    command: resolveConfigPath(definition.command),
    args: definition.args,
    socket: resolveConfigPath(definition.socket),
    env: literalEnv ? definition.env : interpolateEnvRecord(definition.env),
    ...isStdio ? { inheritEnv: definition.inheritEnv !== false, literalEnv } : {},
    cwd: resolveConfigPath(definition.cwd),
    url: resolveServerUrl(definition),
    headers: interpolateEnvRecord(definition.headers),
    requestHeadersCommand: definition.requestHeadersCommand ? {
      command: interpolateEnvVars(definition.requestHeadersCommand.command),
      args: definition.requestHeadersCommand.args?.map(interpolateEnvVars),
      env: interpolateEnvRecord(definition.requestHeadersCommand.env),
      timeoutMs: definition.requestHeadersCommand.timeoutMs
    } : void 0,
    auth: definition.auth,
    bearerToken: resolveBearerToken(definition),
    bearerTokenEnv: definition.bearerTokenEnv,
    exposeResources: definition.exposeResources,
    includeTools: definition.includeTools,
    excludeTools: definition.excludeTools,
    protocolVersion: definition.protocolVersion,
    ...definition.openUi === false ? { openUi: false } : {}
  };
  return createHash2("sha256").update(stableStringify(identity)).digest("hex");
}
function isImportKind(value) {
  return typeof value === "string" && Object.hasOwn(IMPORT_PATHS, value);
}
function isRecord2(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function interpolateEnvRecord(values) {
  if (!values) return void 0;
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, interpolateSecretExpression(value)]));
}
function interpolateEnvVars(value) {
  return value.replace(/\$\{(\w+)(?::-([^}]*))?\}/g, (_, name, fallback) => process.env[name] ?? fallback ?? "").replace(/\$env:(\w+)/g, (_, name) => process.env[name] ?? "").replace(/\{env:(\w+)\}/g, (_, name) => process.env[name] ?? "");
}
function interpolateSecretExpression(value) {
  if (value.startsWith("!!")) return interpolateEnvVars(value.slice(1));
  return value.startsWith("!") ? value : interpolateEnvVars(value);
}
function getMissingEnvVars(value) {
  const missing = /* @__PURE__ */ new Set();
  for (const match of value.matchAll(/\$\{(\w+)(:-[^}]*)?\}|\$env:(\w+)|\{env:(\w+)\}/g)) {
    const name = match[1] ?? match[3] ?? match[4];
    if (name && match[2] === void 0 && process.env[name] === void 0) missing.add(name);
  }
  return [...missing];
}
function resolveServerUrl(definition) {
  if (definition.url == null) return void 0;
  if (typeof definition.url !== "string") throw new Error("MCP server URL must be a string");
  const missing = getMissingEnvVars(definition.url);
  if (missing.length > 0) {
    throw new Error(`Missing environment variable${missing.length === 1 ? "" : "s"} in MCP server URL: ${missing.join(", ")}`);
  }
  const resolved = interpolateEnvVars(definition.url);
  try {
    new URL(resolved);
  } catch (error) {
    throw new Error(`Invalid MCP server URL after environment interpolation: ${resolved}`, { cause: error });
  }
  return resolved;
}
function resolveConfigPath(value) {
  if (value === void 0) return void 0;
  const resolved = interpolateEnvVars(value);
  if (resolved === "~") return os3.homedir();
  if (resolved.startsWith("~/") || resolved.startsWith("~\\")) return path4.join(os3.homedir(), resolved.slice(2));
  return resolved;
}
function resolveBearerToken(definition) {
  if (definition.bearerToken !== void 0) return interpolateSecretExpression(definition.bearerToken);
  return definition.bearerTokenEnv ? process.env[definition.bearerTokenEnv] : void 0;
}
function stableStringify(value) {
  if (value === null || value === void 0 || typeof value !== "object") {
    const serialized = JSON.stringify(value);
    return serialized === void 0 ? "undefined" : serialized;
  }
  if (Array.isArray(value)) return `[${value.map((entry) => stableStringify(entry)).join(",")}]`;
  const obj = value;
  return `{${Object.keys(obj).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(obj[key])}`).join(",")}}`;
}

// src/shared/runtime-module-path.ts
import * as fs5 from "node:fs";
import * as path5 from "node:path";
var RUNTIME_MODULE_EXTENSIONS = [".js", ".ts"];
function resolveRuntimeModuleExtension(dir, basename2) {
  return RUNTIME_MODULE_EXTENSIONS.find((extension) => fs5.existsSync(path5.join(dir, `${basename2}${extension}`))) ?? ".js";
}
function resolveRuntimeModulePath(dir, basename2) {
  return path5.normalize(path5.join(dir, `${basename2}${resolveRuntimeModuleExtension(dir, basename2)}`));
}

// src/runs/shared/child-tool-plan.ts
var MAX_LAUNCH_RESOLVED_EXTENSION_IDS = 32;
var RUNTIME_EXTENSION_DIR = path6.dirname(fileURLToPath(new URL("../src/runs/shared/child-tool-plan.js", import.meta.url).href));
var FANOUT_CHILD_EXTENSION_DIR = path6.join(RUNTIME_EXTENSION_DIR, "..", "..", "extension");
var SUBAGENT_RUNTIME_EXTENSION_PATHS = new Set([
  path6.join(RUNTIME_EXTENSION_DIR, "subagent-prompt-runtime"),
  path6.join(FANOUT_CHILD_EXTENSION_DIR, "fanout-child")
].flatMap((base) => RUNTIME_MODULE_EXTENSIONS.map((extension) => path6.normalize(`${base}${extension}`))));
function isSubagentRuntimeExtensionPath(extensionPath) {
  return SUBAGENT_RUNTIME_EXTENSION_PATHS.has(path6.normalize(extensionPath));
}
var OPENAI_PROMPT_CACHE_KEY_MAX_LENGTH = 64;
function deriveForkPromptCacheKey(parentSessionId) {
  const parent = parentSessionId?.trim();
  if (!parent) return void 0;
  const digest = createHash3("sha256").update(parent).digest("hex").slice(0, OPENAI_PROMPT_CACHE_KEY_MAX_LENGTH - "pi-fork:".length);
  return `pi-fork:${digest}`;
}
function sanitizeSupervisorChannelSegment(value) {
  return value.trim().replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "unknown";
}
function supervisorChannelDir(runId, agent, childIndex) {
  return path6.join(
    TEMP_ROOT_DIR,
    "supervisor-channels",
    `${sanitizeSupervisorChannelSegment(runId)}-${sanitizeSupervisorChannelSegment(agent)}-${childIndex}`
  );
}
function applyThinkingSuffix(model, thinking, replaceExisting = false) {
  if (!model || !thinking) return model;
  const colonIdx = model.lastIndexOf(":");
  if (colonIdx !== -1 && THINKING_LEVELS.some((level) => level === model.substring(colonIdx + 1))) {
    return replaceExisting ? `${model.slice(0, colonIdx)}:${thinking}` : model;
  }
  return `${model}:${thinking}`;
}
function fastModeUnsupportedError(reason, serviceTier) {
  return new Error(
    `Cannot forward fast mode${serviceTier ? ` service_tier '${serviceTier}'` : ""}: ${reason}. Select a model using Pi's OpenAI Responses or Codex Responses adapter, or set fast: false.`
  );
}
function isFastModeAdapter(api) {
  return api === "openai-responses" || api === "openai-codex-responses";
}
function extensionIdentifier(value) {
  return `sha256:${createHash3("sha256").update(path6.normalize(value.trim())).digest("hex").slice(0, 16)}`;
}
function boundedExtensionIdentifiers(values) {
  const ids = [...new Set(values.map(extensionIdentifier))];
  return {
    ids: ids.slice(0, MAX_LAUNCH_RESOLVED_EXTENSION_IDS),
    omitted: Math.max(0, ids.length - MAX_LAUNCH_RESOLVED_EXTENSION_IDS)
  };
}
function hasPermissionRules(rules) {
  return rules !== void 0 && Object.keys(rules).length > 0;
}
function formatRuntimeSnapshotMcpServersError(agentName, serverNames) {
  const subject = agentName ? `Agent '${agentName}'` : "Subagent";
  return `${subject} selects MCP tools from servers that exist only in pi-mcp-adapter's runtime snapshot (${serverNames.join(", ")}). MCP servers from the runtime snapshot cannot be provided to in-process children; MCP tools must come from an ambient adapter extension in a background child (\`async: true\`), so add the server to the adapter's configuration file instead.`;
}
function isToolExtensionPath(entry) {
  return entry.includes("/") || entry.endsWith(".ts") || entry.endsWith(".js");
}
function assertNoToolModifierEntries(agentName, tools) {
  const entries = tools.filter((entry) => /^[+-]/u.test(entry) && !isToolExtensionPath(entry));
  if (entries.length === 0) return;
  const subject = agentName ? `Agent '${agentName}'` : "Subagent";
  throw new Error(`${subject} lists Pi tool modifier ${entries.length === 1 ? "entry" : "entries"} in \`tools\`: ${entries.join(", ")}. A child's \`tools\` list is the complete set of tools it gets, so +name and -name entries are not supported; name every tool the child needs, or omit \`tools\` and use \`excludeTools\` to drop one.`);
}
function projectLaunchResolvedChildExtensions(toolPlan) {
  const runtime = boundedExtensionIdentifiers(toolPlan.runtimeExtensions);
  const configured = boundedExtensionIdentifiers(toolPlan.configuredExtensions);
  const effective = boundedExtensionIdentifiers(toolPlan.extensionArgs);
  return {
    version: 1,
    source: "launch-resolved",
    disableAmbientExtensions: toolPlan.disableAmbientExtensions,
    runtime: runtime.ids,
    configured: configured.ids,
    required: toolPlan.requiredExtensions.map(({ id }) => id),
    effective: effective.ids,
    omitted: {
      runtime: runtime.omitted,
      configured: configured.omitted,
      required: 0,
      effective: effective.omitted
    }
  };
}
function resolvePermissionSystemExtension() {
  const agentDir = getAgentDir();
  const candidates = [
    // npm-scoped package (most common)
    path6.join(
      agentDir,
      "npm",
      "node_modules",
      "@gotgenes",
      "pi-permission-system"
    ),
    // direct extension directory (some layouts)
    path6.join(agentDir, "extensions", "pi-permission-system")
  ];
  const errors = [];
  for (const extDir of candidates) {
    if (!fs6.existsSync(extDir)) continue;
    const pkgPath = path6.join(extDir, "package.json");
    if (!fs6.existsSync(pkgPath)) {
      errors.push(new Error(`Permission-system package manifest is missing at ${pkgPath}.`));
      continue;
    }
    try {
      let pkg;
      const parsed = JSON.parse(fs6.readFileSync(pkgPath, "utf-8"));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("manifest root must be an object");
      }
      pkg = parsed;
      const extensions = pkg.pi?.extensions;
      const entry = Array.isArray(extensions) ? extensions[0] : void 0;
      if (typeof entry !== "string" || !entry.trim()) {
        throw new Error(
          `Permission-system package manifest at ${pkgPath} must declare pi.extensions[0] as a non-empty string.`
        );
      }
      const resolved = path6.resolve(extDir, entry);
      if (fs6.existsSync(resolved)) return resolved;
      throw new Error(
        `Permission-system extension entry ${JSON.stringify(entry)} in ${pkgPath} does not exist at ${resolved}.`
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(message.startsWith("Permission-system") ? new Error(message) : new Error(`Cannot read permission-system package manifest at ${pkgPath}: ${message}`));
    }
  }
  if (errors.length > 0) throw errors[0];
  return void 0;
}
function expandSubagentTools(tools) {
  if (!tools.includes("subagent")) return [...tools];
  const scripts = !loadConfig().disabledFeatures?.includes("workflow-scripts");
  const names = [...SUBAGENT_TOOL_NAMES].filter((name) => scripts || name !== "subagent_workflow");
  return [...new Set(tools.flatMap((tool) => tool === "subagent" ? names : [tool]))];
}
function resolvePiLaunchToolPlan(input) {
  const capabilityCeiling = intersectSubagentCapabilityCeilings(
    input.capabilityCeiling,
    input.inheritedCapabilityCeiling
  );
  const requiredExtensions = snapshotRequiredChildExtensions(input.requiredExtensions ?? []);
  if (requiredExtensions.length > 0 && capabilityCeiling?.denyExtensions) {
    throw new Error(`Capability ceiling from ${capabilityCeiling.sources.join(", ") || "unknown source"} denies extensions but this host requires: ${requiredExtensions.map(({ id }) => id).join(", ")}.`);
  }
  const allowedToolSet = capabilityCeiling?.allowedTools === void 0 ? void 0 : new Set(expandSubagentTools(capabilityCeiling.allowedTools));
  const requestedBuiltinTools = input.tools?.filter((tool) => !isToolExtensionPath(tool)) ?? [];
  assertNoToolModifierEntries(input.agentName, input.tools ?? []);
  if (input.requireReadTool && allowedToolSet && !allowedToolSet.has("read")) {
    throw new Error(
      `Capability ceiling from ${capabilityCeiling?.sources.join(", ") || "unknown source"} excludes required tool 'read' for lazy skill loading.`
    );
  }
  const ceilingAllows = (tool) => !allowedToolSet || allowedToolSet.has(tool) || tool === "subagent" && [...allowedToolSet].some(isSubagentToolName);
  const ceilingFilteredBuiltinTools = input.tools === void 0 ? capabilityCeiling?.allowedTools ? capabilityCeiling.allowedTools.filter((tool) => tool !== "subagent_command") : [] : (input.requireReadTool && requestedBuiltinTools.length > 0 && !requestedBuiltinTools.includes("read") && !allowedToolSet ? ["read", ...requestedBuiltinTools] : requestedBuiltinTools).filter(ceilingAllows);
  const declaredBuiltinTools = ceilingFilteredBuiltinTools;
  const excludeTools = expandSubagentTools([...new Set((input.excludeTools ?? []).map((tool) => tool.trim()).filter(Boolean))]);
  const excludedToolSet = new Set(excludeTools);
  const effectiveDeclaredBuiltinTools = expandSubagentTools(declaredBuiltinTools).filter((tool) => (!allowedToolSet || allowedToolSet.has(tool)) && !excludedToolSet.has(tool));
  const fanoutAuthorized = effectiveDeclaredBuiltinTools.includes("subagent") || input.allowNestedSubagents === true && !excludedToolSet.has("subagent") && (!allowedToolSet || allowedToolSet.has("subagent"));
  const toolExtensionPaths = capabilityCeiling?.denyExtensions ? [] : (input.tools ?? []).filter(isToolExtensionPath);
  const mcpResolution = capabilityCeiling?.denyExtensions ? { selections: [], unresolvedSelectors: [] } : input.builtinMcpTools ? { selections: input.builtinMcpTools, unresolvedSelectors: [], builtin: true } : resolveMcpDirectToolResolution(input.mcpDirectTools, input.cwd, input.runtimeSnapshotHost);
  if (mcpResolution.runtimeServerNames?.length) {
    throw new Error(formatRuntimeSnapshotMcpServersError(input.agentName, mcpResolution.runtimeServerNames));
  }
  if (mcpResolution.unresolvedSelectors.length > 0) {
    throw new Error(mcpResolution.builtin ? formatUnresolvedBuiltinMcpSelectors(input.agentName, mcpResolution.unresolvedSelectors) : formatUnresolvedMcpDirectToolSelectors(mcpResolution.unresolvedSelectors));
  }
  const resolvedMcpSelections = mcpResolution.selections;
  const resolvedMcpNames = new Set(resolvedMcpSelections.map((selection) => selection.name));
  const legacyMcpNameCounts = mcpResolution.builtin ? /* @__PURE__ */ new Map() : countLegacyUnderscoreMcpToolNames(resolvedMcpSelections);
  const effectiveMcpSelections = resolvedMcpSelections.filter(
    (selection) => !allowedToolSet || allowedToolSet.has(selection.name) || isLegacyUnderscoreMcpToolAllowed(selection, allowedToolSet, resolvedMcpNames, legacyMcpNameCounts)
  ).filter((selection) => !excludedToolSet.has(selection.name));
  const effectiveMcpTools = effectiveMcpSelections.map(
    (selection) => selection.name
  );
  const builtinMcpTools = mcpResolution.builtin ? effectiveMcpSelections : void 0;
  const explicitToolAllowlist = input.tools !== void 0 || (input.mcpDirectTools?.length ?? 0) > 0 || allowedToolSet !== void 0;
  const internalTools = (input.structuredOutput ? ["structured_output"] : []).filter((tool) => !excludedToolSet.has(tool));
  const effectiveToolAllowlist = [
    .../* @__PURE__ */ new Set([
      ...effectiveDeclaredBuiltinTools,
      ...effectiveMcpTools,
      ...internalTools
    ])
  ];
  const legacySupervisorPairing = effectiveDeclaredBuiltinTools.includes("contact_supervisor");
  const requiredChildTools = explicitToolAllowlist ? [
    ...new Set([
      ...input.tools !== void 0 ? effectiveDeclaredBuiltinTools : [],
      ...input.mcpDirectTools?.length ? effectiveMcpTools : [],
      ...internalTools
    ].filter((tool) => tool !== "contact_supervisor" && (!legacySupervisorPairing || tool !== "intercom")))
  ] : [];
  const permSystemExt = capabilityCeiling?.denyExtensions ? void 0 : hasPermissionRules(input.permissionRules) ? resolvePermissionSystemExtension() : void 0;
  if (input.fast && capabilityCeiling?.denyExtensions) throw new Error("fast mode is not allowed when the launch denies extensions; set fast: false.");
  if (input.fast && input.modelInfo?.api !== void 0 && !isFastModeAdapter(input.modelInfo.api)) {
    throw fastModeUnsupportedError(`'${input.modelInfo.fullId}' uses '${input.modelInfo.api}'`);
  }
  const runtimeExtensions = [
    resolveRuntimeModulePath(RUNTIME_EXTENSION_DIR, "subagent-prompt-runtime"),
    ...fanoutAuthorized ? [resolveRuntimeModulePath(FANOUT_CHILD_EXTENSION_DIR, "fanout-child")] : [],
    ...permSystemExt ? [permSystemExt] : []
  ];
  const disableAmbientExtensions = capabilityCeiling?.denyExtensions === true || input.extensions !== void 0;
  const configuredExtensions = capabilityCeiling?.denyExtensions ? [] : [
    ...toolExtensionPaths,
    ...input.extensions ?? [],
    ...input.subagentOnlyExtensions ?? []
  ];
  const ordinaryExtensionArgs = disableAmbientExtensions ? [.../* @__PURE__ */ new Set([...runtimeExtensions, ...configuredExtensions])] : [
    .../* @__PURE__ */ new Set([
      ...runtimeExtensions,
      ...toolExtensionPaths,
      ...input.subagentOnlyExtensions ?? []
    ])
  ];
  const extensionArgs = [.../* @__PURE__ */ new Set([...ordinaryExtensionArgs, ...requiredExtensions.map(({ path: path7 }) => path7)])];
  const requestedToolNames = input.tools !== void 0 ? [
    .../* @__PURE__ */ new Set([
      ...requestedBuiltinTools,
      ...resolvedMcpSelections.map((selection) => selection.name)
    ])
  ] : void 0;
  const capabilityAudit = capabilityCeiling ? {
    ceiling: capabilityCeiling,
    ...requestedToolNames ? { requestedTools: requestedToolNames } : {},
    effectiveTools: effectiveToolAllowlist,
    ...excludeTools.length > 0 ? { excludeTools } : {},
    removedTools: requestedToolNames?.filter(
      (tool) => !effectiveToolAllowlist.includes(tool)
    ) ?? [],
    internalTools,
    extensionsDenied: capabilityCeiling.denyExtensions,
    removedExtensionCount: capabilityCeiling.denyExtensions ? (input.extensions?.length ?? 0) + (input.subagentOnlyExtensions?.length ?? 0) + (input.tools ?? []).filter(isToolExtensionPath).length : 0,
    requestedMcpToolCount: input.mcpDirectTools?.length ?? 0,
    effectiveMcpTools,
    agentAllowed: input.agentName === void 0 ? true : isAgentAllowedByCapabilityCeiling(
      input.agentName,
      capabilityCeiling
    ),
    ...capabilityCeilingAgentRestrictionSources(capabilityCeiling) ? {
      agentRestrictionSources: capabilityCeilingAgentRestrictionSources(capabilityCeiling)
    } : {}
  } : void 0;
  return {
    ...capabilityCeiling ? { capabilityCeiling } : {},
    requestedBuiltinTools,
    declaredBuiltinTools,
    excludeTools,
    toolExtensionPaths,
    resolvedMcpSelections,
    effectiveMcpSelections,
    effectiveMcpTools,
    builtinMcpTools,
    explicitToolAllowlist,
    internalTools,
    effectiveToolAllowlist,
    requiredChildTools,
    fanoutAuthorized,
    runtimeExtensions,
    configuredExtensions,
    requiredExtensions,
    extensionArgs,
    disableAmbientExtensions,
    ...capabilityAudit ? { capabilityAudit } : {}
  };
}
function countLegacyUnderscoreMcpToolNames(selections) {
  const counts = /* @__PURE__ */ new Map();
  for (const selection of selections) {
    const legacyName = legacyUnderscoreMcpToolName(selection);
    if (legacyName !== selection.name) counts.set(legacyName, (counts.get(legacyName) ?? 0) + 1);
  }
  return counts;
}
function isLegacyUnderscoreMcpToolAllowed(selection, allowedToolSet, resolvedMcpNames, legacyMcpNameCounts) {
  const legacyName = legacyUnderscoreMcpToolName(selection);
  return legacyMcpNameCounts.get(legacyName) === 1 && !resolvedMcpNames.has(legacyName) && allowedToolSet.has(legacyName);
}
function legacyUnderscoreMcpToolName(selection) {
  const slash = selection.selector.indexOf("/");
  if (slash < 1) return selection.name;
  const toolName = selection.selector.slice(slash + 1);
  const suffix = `_${toolName}`;
  if (!selection.name.endsWith(suffix)) return selection.name;
  const prefix = selection.name.slice(0, -suffix.length);
  return `${prefix.replace(/-/g, "_")}${suffix}`;
}

export {
  extensionOnlyMcpServers,
  ActiveAsyncCapacityError,
  resolveMaxActiveAsyncRunsPerSession,
  resolveAbandonedSlotReleaseAfterMs,
  inspectActiveAsyncCapacityOwner,
  getActiveAsyncCapacitySnapshot,
  acquireActiveAsyncCapacity,
  transferActiveAsyncCapacity,
  resolveDisabledFeatureSurface,
  disabledFeatureUseError,
  WORKFLOW_SCRIPTS_REPLACEMENT,
  disabledFeatureNotice,
  disabledFeatureSectionNotice,
  resolveScheduledStoreRoot,
  resolveConfigDefaultTimeoutMs,
  resolveAsyncByDefault,
  loadConfig,
  resolveRuntimeModulePath,
  isSubagentRuntimeExtensionPath,
  deriveForkPromptCacheKey,
  supervisorChannelDir,
  applyThinkingSuffix,
  fastModeUnsupportedError,
  isFastModeAdapter,
  assertNoToolModifierEntries,
  projectLaunchResolvedChildExtensions,
  resolvePiLaunchToolPlan
};
