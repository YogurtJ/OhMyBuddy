import {
  localMachineAccess,
  withHerdrPaneAllocationLock
} from "./chunk-S657OKDZ.js";
import {
  PLACED_MANIFEST_READ_SCRIPT,
  PlacedRunOwner,
  createPlacedRuntimeDir,
  hashedRuntimeDirName,
  removePlacedRuntimeDir,
  sshMachineAccess
} from "./chunk-NXGHIBR4.js";
import {
  getPiSpawnCommand
} from "./chunk-KZVRZRRQ.js";
import {
  REX_BUNDLE_BIN,
  REX_CALL_TIMEOUT_MS,
  REX_EXIT_GONE,
  REX_EXIT_UNREACHABLE,
  REX_MAX_OUTPUT,
  isRexLocalMachine,
  resolveRexBinary,
  rexCommandEnv,
  rexGlobalArgs
} from "./chunk-DSAIDTY3.js";

// src/runs/shared/rex-pane-host.ts
import * as path from "node:path";
import { Type } from "typebox";
import { Compile } from "typebox/compile";
var REX_CLOSE_POLLS = 20;
var REX_CLOSE_POLL_MS = 50;
var REX_SSH_SESSION_LABEL = "subagents";
var sessionInspection = Compile(Type.Object({ session_id: Type.String() }));
var sessionList = Compile(Type.Object({ sessions: Type.Array(Type.Object({ session_id: Type.String(), label: Type.Optional(Type.String()) })) }));
var createdWindow = Compile(Type.Object({ window_id: Type.String(), block_ids: Type.Tuple([Type.String()]) }));
var sessionWindows = Compile(Type.Object({ windows: Type.Array(Type.Object({ window_id: Type.String(), label: Type.Optional(Type.String()), layers: Type.Array(Type.Object({ blocks: Type.Array(Type.Object({ block_id: Type.String() })) })) })) }));
var blockProcess = Compile(Type.Object({ foreground: Type.Object({ pid: Type.Integer() }) }));
var bridgeManifestPid = Compile(Type.Object({ pid: Type.Integer() }));
function rexAccess() {
  return localMachineAccess({ env: { ...rexCommandEnv(), TMPDIR: "/tmp" } });
}
function rexSshAccess(machine, access = sshMachineAccess(machine)) {
  return { ...access, shellCommand: (script, args) => access.shellCommand(`TMPDIR=/tmp; export TMPDIR; ${script}`, args) };
}
function asRexMachine(machine) {
  if (machine.provider !== "rex") throw new Error("The Rex pane host only places runs on Rex machines.");
  return machine;
}
async function runRex(endpoint, args, what) {
  const result = await endpoint.access.runAsync(endpoint.access.shellCommand('exec /usr/bin/env -u REX_SESSION -u REX_BLOCK -u REX_SERVER "$@"', [endpoint.bin, ...rexGlobalArgs(endpoint.server), ...args]), { timeout: REX_CALL_TIMEOUT_MS, maxBuffer: REX_MAX_OUTPUT });
  if (result.error) throw new Error(`Rex ${what} failed: ${result.error.message}`, { cause: result.error });
  if (result.status === REX_EXIT_UNREACHABLE) throw new Error(`The Rex server is unreachable (rex ${what} exited 4); the placed pane's state is unknown.`);
  if (result.status === null) throw new Error(`Rex ${what} did not finish; the placed pane's state is unknown.`);
  return { ...result, status: result.status };
}
function requireRexSuccess(result, what) {
  if (result.status === REX_EXIT_GONE) throw new Error(`Rex ${what} failed because its target no longer exists (exit 3): ${result.stderr.trim().slice(0, 512)}`);
  if (result.status !== 0) throw new Error(`Rex ${what} exited with code ${result.status}: ${result.stderr.trim().slice(0, 512)}`);
}
function parseRexJson(text, validator, what) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error(`Rex ${what} returned malformed JSON.`);
  }
  return validator.Check(value) ? value : void 0;
}
async function resolveRemoteRexBinary(access, machine) {
  const script = `for c in "\${REX_BIN_DIR:+$REX_BIN_DIR/rex}" "$(command -v rex 2>/dev/null)" "$HOME/${REX_BUNDLE_BIN}"; do if [ -n "$c" ] && [ -f "$c" ] && [ -x "$c" ]; then printf '%s\\n' "$c"; exit 0; fi; done; exit 1`;
  const found = await access.runAsync(access.shellCommand(script), { timeout: REX_CALL_TIMEOUT_MS, maxBuffer: 64 * 1024 });
  if (found.error) throw new Error(`Could not look for the Rex CLI on ${machine.id}: ${found.error.message}`, { cause: found.error });
  const bin = found.stdout.trim();
  if (found.status !== 0 || !path.posix.isAbsolute(bin) || bin.includes("\n")) throw new Error(`The Rex CLI was not found on ${machine.id}. Install Rex there or put rex on its PATH.`);
  return bin;
}
async function resolveRemoteCwd(access, machine) {
  const script = `case "$1" in "~") d=$HOME;; "~/"*) d=$HOME/\${1#"~/"};; *) d=$1;; esac; cd -P -- "$d" 2>/dev/null && pwd -P`;
  const resolved = await access.runAsync(access.shellCommand(script, [machine.cwd]), { timeout: REX_CALL_TIMEOUT_MS, maxBuffer: 64 * 1024 });
  if (resolved.error) throw new Error(`Could not check ${machine.cwd} on ${machine.id}: ${resolved.error.message}`, { cause: resolved.error });
  const cwd = resolved.stdout.trim();
  if (resolved.status !== 0 || !path.posix.isAbsolute(cwd) || cwd.includes("\n")) throw new Error(`Nothing at ${machine.cwd} on ${machine.id}. Clone the repo there first; pi-subagents never clones, pulls, or checks out on a machine.`);
  return cwd;
}
async function resolveRemotePi(access, machine) {
  const found = await access.runAsync(access.shellCommand(`exec "\${SHELL:-/bin/sh}" -lc 'command -v pi'`), { timeout: REX_CALL_TIMEOUT_MS, maxBuffer: 64 * 1024 });
  if (found.error) throw new Error(`Could not look for Pi on ${machine.id}: ${found.error.message}`, { cause: found.error });
  const pi = found.stdout.trim().split("\n").at(-1)?.trim() ?? "";
  if (found.status !== 0 || !path.posix.isAbsolute(pi)) throw new Error(`Pi was not found on ${machine.id}: its login shell has no pi on PATH. Install Pi there.`);
  return pi;
}
async function labeledSessions(endpoint) {
  const listed = await runRex(endpoint, ["ls", "--json"], "ls");
  requireRexSuccess(listed, "ls");
  const parsed = parseRexJson(listed.stdout, sessionList, "ls");
  if (!parsed) throw new Error("Rex ls did not list the server's sessions.");
  return parsed.sessions.filter((session) => session.label === REX_SSH_SESSION_LABEL).map((session) => session.session_id);
}
async function subagentsSession(endpoint, machine) {
  return withHerdrPaneAllocationLock(JSON.stringify(["rex-session", machine.target, REX_SSH_SESSION_LABEL]), async () => {
    let sessions = await labeledSessions(endpoint);
    if (sessions.length === 0) {
      requireRexSuccess(await runRex(endpoint, ["new", REX_SSH_SESSION_LABEL, "--json"], "new"), "new");
      sessions = await labeledSessions(endpoint);
    }
    const [session] = sessions;
    if (sessions.length > 1) throw new Error(`Rex on ${machine.id} has ${sessions.length} sessions labeled ${REX_SSH_SESSION_LABEL}; close or rename the extras so placed runs have one session to open in.`);
    if (!session) throw new Error(`Rex on ${machine.id} did not list the ${REX_SSH_SESSION_LABEL} session it just created.`);
    return session;
  });
}
async function connectRex(machine, options = {}) {
  const rex = asRexMachine(machine);
  let endpoint;
  if (isRexLocalMachine(rex)) {
    endpoint = { access: options.access ?? rexAccess(), bin: options.bin ?? resolveRexBinary(), session: rex.session };
    if (rex.server) endpoint.server = rex.server;
  } else {
    if (!options.session) throw new Error(`Rex machine '${rex.id}' has no recorded session; a placed run never picks one by label after launch.`);
    const access = options.access ?? rexSshAccess(rex);
    endpoint = { access, bin: options.bin ?? await resolveRemoteRexBinary(access, rex), session: options.session };
  }
  const inspected = await runRex(endpoint, ["session", "inspect", endpoint.session, "--json"], "session inspect");
  if (inspected.status === REX_EXIT_GONE) throw new Error(`Rex session ${endpoint.session} no longer exists on the Rex server.`);
  requireRexSuccess(inspected, "session inspect");
  if (parseRexJson(inspected.stdout, sessionInspection, "session inspect")?.session_id !== endpoint.session) throw new Error("Rex session identity changed: the server reported a different session id.");
  return { ...endpoint, ...endpoint.access.openSockets() };
}
async function inspectBlock(connection, blockId) {
  const inspected = await runRex(connection, ["block", "inspect", "-s", connection.session, blockId], "block inspect");
  if (inspected.status === REX_EXIT_GONE) return "gone";
  requireRexSuccess(inspected, "block inspect");
  return "present";
}
async function closeOwnedRexPane(connection, owned) {
  if (owned.workspaceId !== connection.session) throw new Error("Refusing Rex cleanup: the owned pane belongs to a different Rex session.");
  if (await inspectBlock(connection, owned.paneId) === "gone") return;
  const closed = await runRex(connection, ["block", "close", "-s", connection.session, owned.paneId], "block close");
  if (closed.status !== REX_EXIT_GONE) requireRexSuccess(closed, "block close");
  for (let poll = 0; poll < REX_CLOSE_POLLS; poll++) {
    if (await inspectBlock(connection, owned.paneId) === "gone") return;
    await new Promise((resolve) => setTimeout(resolve, REX_CLOSE_POLL_MS));
  }
  throw new Error(`Rex block ${owned.paneId} still exists after close; refusing to report the placed pane closed.`);
}
function reconcileRexPlacedRun(identity, candidate, proveEvidence) {
  if (!candidate.present) return { ok: false, reason: "Owned Rex block is gone." };
  if (candidate.foregroundPid === void 0 || candidate.foregroundPid !== candidate.bridgePid) return { ok: false, reason: "The owned Rex block's foreground process is not the placed Pi." };
  const proof = proveEvidence();
  if (!proof.ok) return proof;
  return { ok: true, state: "unknown", paneId: identity.paneId, cursor: proof.cursor };
}
async function readBridgePid(connection, runtimeDir) {
  const manifest = await connection.access.runAsync(connection.access.shellCommand(PLACED_MANIFEST_READ_SCRIPT, [runtimeDir]), { timeout: 5e3, maxBuffer: 64 * 1024 });
  if (manifest.status !== 0) return void 0;
  return parseRexJson(manifest.stdout, bridgeManifestPid, "bridge manifest")?.pid;
}
async function closeUntrackedRexWindow(connection, label, failure) {
  try {
    const inspected = await runRex(connection, ["session", "inspect", connection.session, "--json"], "session inspect");
    if (inspected.status === REX_EXIT_GONE) throw failure;
    requireRexSuccess(inspected, "session inspect");
    const windows = parseRexJson(inspected.stdout, sessionWindows, "session inspect")?.windows.filter((window) => window.label === label);
    if (!windows) throw new Error("Rex session inspect did not list the session's windows.");
    if (windows.length > 1) throw new Error(`The Rex session has ${windows.length} windows labeled ${label}; refusing to guess which one this run opened.`);
    for (const window of windows) for (const layer of window.layers) for (const block of layer.blocks) await closeOwnedRexPane(connection, { workspaceId: connection.session, tabId: window.window_id, paneId: block.block_id });
  } catch (cleanupError) {
    if (cleanupError === failure) throw failure;
    throw new AggregateError([failure, cleanupError], `Rex window new failed, and the window labeled ${label} that it may have opened could not be closed.`, { cause: failure });
  }
  throw failure;
}
async function openRexWindow(connection, label, cwd, argv) {
  try {
    const created = await runRex(connection, ["window", "new", "-s", connection.session, label, "-c", cwd, "--focus=false", "--json", "--", ...argv], "window new");
    requireRexSuccess(created, "window new");
    const window = parseRexJson(created.stdout, createdWindow, "window new");
    if (!window) throw new Error(`Rex window new did not return exactly one block: ${created.stdout.trim().slice(0, 512)}`);
    return window;
  } catch (error) {
    return closeUntrackedRexWindow(connection, label, error instanceof Error ? error : new Error(String(error)));
  }
}
var REX_TAB_TITLE_NAME_MAX_CHARS = 40;
function rexTabTitle(title, runId) {
  const suffix = runId.slice(-8), line = (title ?? "").replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").trim();
  if (!line) return `subagent-${suffix}`;
  const chars = Array.from(line);
  const name = chars.length <= REX_TAB_TITLE_NAME_MAX_CHARS ? line : `${chars.slice(0, REX_TAB_TITLE_NAME_MAX_CHARS - 1).join("").trimEnd()}\u2026`;
  return `${name} \xB7 ${suffix}`;
}
var rexPaneHost = {
  connect: connectRex,
  sessionOf(connection) {
    return connection.session;
  },
  async launch(connection, machine, runId, _runtimeDir, request, onPane) {
    if (request.kind !== "pi") throw new Error("Rex supports native Pi children only.");
    const environment = Object.entries(request.environment ?? {});
    if (environment.some(([name]) => !/^[A-Za-z_][A-Za-z0-9_]*$/u.test(name))) throw new Error("Rex launch environment names must be shell variable names.");
    const rex = asRexMachine(machine);
    let pi;
    if (isRexLocalMachine(rex)) {
      pi = getPiSpawnCommand(request.args);
      if (!path.isAbsolute(pi.command)) throw new Error("Rex placement needs an absolute Pi executable; set PI_SUBAGENT_PI_BINARY to the Pi binary path.");
    } else pi = { command: await resolveRemotePi(connection.access, rex), args: request.args };
    const window = await openRexWindow(connection, rexTabTitle(request.title, runId), rex.cwd, ["/usr/bin/env", ...environment.map(([name, value]) => `${name}=${value}`), pi.command, ...pi.args]);
    const owned = { workspaceId: connection.session, tabId: window.window_id, paneId: window.block_ids[0] };
    await onPane(owned);
    return { owned, terminalId: owned.paneId };
  },
  async prompt(connection, identity, text) {
    requireRexSuccess(await runRex(connection, ["send", "-s", connection.session, "-b", identity.paneId, "--", text], "send"), "send");
    requireRexSuccess(await runRex(connection, ["send-key", "-s", connection.session, "-b", identity.paneId, "enter"], "send-key"), "send-key");
  },
  async subscribe() {
    return () => {
    };
  },
  paneEvent() {
    return void 0;
  },
  async panes(connection, identity) {
    const processInfo = await runRex(connection, ["block", "call", "-s", connection.session, "-b", identity.paneId, "process"], "block process");
    if (processInfo.status === REX_EXIT_GONE) return { present: false };
    requireRexSuccess(processInfo, "block process");
    const candidate = { present: true };
    const foregroundPid = parseRexJson(processInfo.stdout, blockProcess, "block process")?.foreground.pid;
    if (foregroundPid !== void 0) candidate.foregroundPid = foregroundPid;
    const bridgePid = await readBridgePid(connection, identity.runtimeDir);
    if (bridgePid !== void 0) candidate.bridgePid = bridgePid;
    return candidate;
  },
  reconcile: reconcileRexPlacedRun,
  closeOwnedPane: closeOwnedRexPane
};
function recordedRexPaneHost(session, options = {}) {
  return { ...rexPaneHost, connect: (target) => {
    const rex = asRexMachine(target);
    return isRexLocalMachine(rex) ? connectRex(rex) : connectRex(rex, { access: rexSshAccess(rex, options.sshAccess), ...session ? { session } : {} });
  } };
}
var RexPlacedRunOwner = class _RexPlacedRunOwner extends PlacedRunOwner {
  constructor(machine, runId, runtimeDir, connection, access, host) {
    super(machine, runId, runtimeDir, connection, host, access);
  }
  /** A Rex SSH owner's machine carries the resolved remote cwd, and its host reconnects only to the session recorded here. */
  static async create(machine, runId, options = {}) {
    const hash = hashedRuntimeDirName(runId);
    if (isRexLocalMachine(machine)) {
      const access2 = rexAccess(), runtimeDir2 = await createPlacedRuntimeDir(access2, hash);
      try {
        return new _RexPlacedRunOwner(machine, runId, runtimeDir2, await connectRex(machine, { access: access2 }), access2, rexPaneHost);
      } catch (error) {
        try {
          removePlacedRuntimeDir(access2, runtimeDir2);
        } catch (cleanupError) {
          throw new AggregateError([error, cleanupError], "Rex owner creation failed and runtime cleanup also failed.", { cause: error });
        }
        throw error;
      }
    }
    const access = rexSshAccess(machine, options.sshAccess), bin = await resolveRemoteRexBinary(access, machine);
    const placed = { ...machine, cwd: await resolveRemoteCwd(access, machine) };
    const session = await subagentsSession({ access, bin }, placed);
    const host = { ...rexPaneHost, connect: (target) => connectRex(target, { access, bin, session }) };
    const runtimeDir = await createPlacedRuntimeDir(access, hash);
    try {
      return new _RexPlacedRunOwner(placed, runId, runtimeDir, await host.connect(placed), access, host);
    } catch (error) {
      try {
        removePlacedRuntimeDir(access, runtimeDir);
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], "Rex owner creation failed and runtime cleanup also failed.", { cause: error });
      }
      throw error;
    }
  }
};

export {
  REX_SSH_SESSION_LABEL,
  rexSshAccess,
  resolveRemoteCwd,
  resolveRemotePi,
  connectRex,
  closeOwnedRexPane,
  rexTabTitle,
  rexPaneHost,
  recordedRexPaneHost,
  RexPlacedRunOwner
};
