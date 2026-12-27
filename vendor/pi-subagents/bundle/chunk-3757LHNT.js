import {
  herdrPaneAllocationKey,
  localMachineAccess,
  withHerdrPaneAllocationLock
} from "./chunk-S657OKDZ.js";
import {
  PlacedRunOwner,
  SocketRpcClient,
  connectHerdrMachine,
  createPlacedRuntimeDir,
  hashedRuntimeDirName,
  herdrLocalEnv,
  parseHerdrEndpoint,
  removePlacedRuntimeDir,
  runBoundedCommand,
  sshMachineAccess
} from "./chunk-NXGHIBR4.js";
import {
  HERDR_PI_MODE_ENV,
  HERDR_PI_RUNTIME_DIR_ENV,
  HERDR_PI_RUN_ENV
} from "./chunk-4AL6LDBY.js";

// src/runs/shared/herdr-pane-host.ts
import { createHash } from "node:crypto";
function herdrRunState(status, fallback = "unknown") {
  return status === "working" ? "working" : status === "blocked" ? "blocked" : status === "idle" || status === "done" ? "settled" : status === "unknown" ? "unknown" : fallback;
}
function herdrStatusSubscriptions(paneId) {
  return [{ type: "pane.agent_status_changed", pane_id: paneId }, { type: "pane.closed" }, { type: "pane.moved" }];
}
function reconcileHerdrPlacedRun(identity, candidate, proveEvidence) {
  if (candidate.endpoint.session !== identity.session) return { ok: false, reason: "Herdr session changed during reconnect." };
  const matches = candidate.agents.filter((agent) => agent.terminal_id === identity.terminalId);
  if (matches.length !== 1 || typeof matches[0].pane_id !== "string") return { ok: false, reason: matches.length ? "Terminal identity is ambiguous." : "Owned terminal is missing." };
  const proof = proveEvidence();
  if (!proof.ok) return proof;
  return { ok: true, state: herdrRunState(matches[0].agent_status), paneId: matches[0].pane_id, cursor: proof.cursor };
}
function idOf(value, key) {
  const found = value && typeof value === "object" ? value[key] : void 0;
  if (typeof found !== "string" || !found) throw new Error(`Herdr did not return ${key}.`);
  return found;
}
function list(value, key) {
  if (Array.isArray(value)) return value;
  const found = value && typeof value === "object" ? value[key] : void 0;
  return Array.isArray(found) ? found : [];
}
function tagged(value, type, key) {
  if (!value || typeof value !== "object" || value.type !== type || !(key in value) || typeof value[key] !== "object") throw new Error(`Herdr returned an invalid ${type} envelope.`);
  return value[key];
}
function parseHerdrCreated(value, type) {
  const envelope = value;
  if (envelope?.type !== type) throw new Error(`Herdr returned an invalid ${type} envelope.`);
  const tab = envelope.tab;
  const pane = envelope.root_pane;
  return { ...type === "workspace_created" ? { workspaceId: idOf(envelope.workspace, "workspace_id") } : {}, tabId: idOf(tab, "tab_id"), paneId: idOf(pane, "pane_id") };
}
function parseHerdrAgent(value, type) {
  return tagged(value, type, "agent");
}
function parseHerdrSessionSnapshot(value) {
  return tagged(value, "session_snapshot", "snapshot");
}
function ownsHerdrPane(agent, terminalId, paneId) {
  return agent.terminal_id === terminalId && agent.pane_id === paneId;
}
function snapshotAgents(snapshot) {
  return list(snapshot, "agents").filter((agent) => Boolean(agent && typeof agent === "object")).map((agent) => ({ terminal_id: typeof agent.terminal_id === "string" ? agent.terminal_id : void 0, pane_id: typeof agent.pane_id === "string" ? agent.pane_id : void 0, agent_status: typeof agent.agent_status === "string" ? agent.agent_status : void 0 }));
}
var HERDR_MAX_OWNED_PANES = 20;
async function provisionHerdrPane(client, cwd, runId, runtimeDir, environment, allocationKey = cwd) {
  return withHerdrPaneAllocationLock(allocationKey, async () => {
    const snapshot = parseHerdrSessionSnapshot(await client.call("session.snapshot"));
    const panes = list(snapshot, "panes").filter((item) => Boolean(item && typeof item === "object")), workspaces = list(snapshot, "workspaces").filter((item) => Boolean(item && typeof item === "object"));
    const ownedLabel = `pi-subagents-${createHash("sha256").update(cwd).digest("hex").slice(0, 10)}`, owned = workspaces.filter((item) => item.label === ownedLabel);
    if (owned.length > 1) throw new Error("Herdr deterministic owned workspace identity is ambiguous.");
    const cwdWorkspaceIds = new Set(panes.filter((item) => item.cwd === cwd || item.foreground_cwd === cwd).map((item) => item.workspace_id).filter((id) => typeof id === "string")), cwdWorkspaces = workspaces.filter((item) => typeof item.workspace_id === "string" && cwdWorkspaceIds.has(item.workspace_id));
    const selected = owned[0] ?? (cwdWorkspaces.length === 1 ? cwdWorkspaces[0] : void 0), selectedId = selected ? idOf(selected, "workspace_id") : void 0, actual = selectedId ? panes.filter((pane) => pane.workspace_id === selectedId).length : 0;
    if (actual >= HERDR_MAX_OWNED_PANES) throw new Error(`Herdr workspace pane limit of ${HERDR_MAX_OWNED_PANES} is reached; close an existing pane before launching another placed run.`);
    const env = environment ?? { [HERDR_PI_MODE_ENV]: "1", [HERDR_PI_RUN_ENV]: runId, [HERDR_PI_RUNTIME_DIR_ENV]: runtimeDir };
    if (selectedId) {
      const tab = parseHerdrCreated(await client.call("tab.create", { workspace_id: selectedId, cwd, label: `subagent-${runId.slice(-8)}`, env, focus: false }), "tab_created");
      return { workspaceId: selectedId, tabId: tab.tabId, paneId: tab.paneId };
    }
    const workspace = parseHerdrCreated(await client.call("workspace.create", { cwd, label: ownedLabel, env, focus: false }), "workspace_created");
    return { workspaceId: workspace.workspaceId, tabId: workspace.tabId, paneId: workspace.paneId };
  });
}
function provisionHerdrOwnedPane(connection, machine, runId, runtimeDir, environment) {
  return provisionHerdrPane(connection.client, machine.cwd, runId, runtimeDir, environment, "target" in machine ? herdrPaneAllocationKey(machine.target, connection.endpoint.session, machine.cwd) : JSON.stringify(["local", machine.socket, connection.endpoint.session, machine.cwd]));
}
function asHerdrMachine(machine) {
  if (machine.provider !== "herdr") throw new Error("The Herdr pane host only places runs on Herdr machines.");
  return machine;
}
async function connectLocalHerdrMachine(machine) {
  const result = await runBoundedCommand(process.env.HERDR_BIN ?? "herdr", ["status", "server", "--json"], { env: herdrLocalEnv(machine.socket, machine.session, process.env), timeout: 15e3 });
  if (result.error) throw new Error(`Local Herdr discovery failed: ${result.error.message}`, { cause: result.error });
  if (result.status !== 0) throw new Error(`Local Herdr discovery failed with code ${result.status}: ${(result.stderr || result.stdout).trim().slice(0, 512)}`);
  const endpoint = parseHerdrEndpoint(result.stdout, machine.session);
  if (endpoint.socket !== machine.socket) throw new Error(`Local Herdr server identity mismatch: expected socket ${machine.socket}, received ${endpoint.socket}.`);
  return { endpoint, socketPath: machine.socket, client: new SocketRpcClient(machine.socket), ...localMachineAccess().openSockets() };
}
function herdrAccess(machine) {
  return "target" in machine ? sshMachineAccess(machine) : localMachineAccess({ env: { ...process.env, TMPDIR: "/tmp" } });
}
async function startHerdrAgent(connection, owned, kind, name, args, options = {}) {
  const clock = options.clock ?? { now: () => Date.now(), wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) }, deadline = clock.now() + (options.timeoutMs ?? 5e3), pollMs = options.pollMs ?? 50;
  let response;
  for (; ; ) {
    try {
      response = await connection.client.call("agent.start", { name, kind, pane_id: owned.paneId, args, timeout_ms: 45e3 }, 6e4);
      break;
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes("is not an available shell")) throw error;
      const pane = tagged(await connection.client.call("pane.get", { pane_id: owned.paneId }), "pane_info", "pane");
      if (pane.pane_id !== owned.paneId || pane.workspace_id !== owned.workspaceId || pane.tab_id !== owned.tabId) throw new Error("Herdr startup pane identity changed after a transient start rejection.", { cause: error });
      if (pane.agent != null || pane.agent_session != null) throw new Error("Herdr startup pane became occupied after a transient start rejection.", { cause: error });
      if (clock.now() >= deadline) throw new Error("Herdr owned pane remained unavailable until the startup deadline.", { cause: error });
      await clock.wait(Math.min(pollMs, deadline - clock.now()));
    }
  }
  const started = parseHerdrAgent(response, "agent_started"), terminalId = idOf(started, "terminal_id"), paneId = idOf(started, "pane_id");
  if (paneId !== owned.paneId) throw new Error("Herdr started the native agent in an unexpected pane.");
  return { terminalId, paneId };
}
async function closeOwnedHerdrPane(connection, owned, run) {
  let closed = false;
  if (run.terminalId && run.agentName) {
    const current = parseHerdrAgent(await connection.client.call("agent.get", { target: run.agentName }), "agent_info");
    if (ownsHerdrPane(current, run.terminalId, owned.paneId)) {
      await connection.client.call("pane.close", { pane_id: owned.paneId });
      closed = true;
    }
  }
  if (!closed) {
    const snapshot = parseHerdrSessionSnapshot(await connection.client.call("session.snapshot"));
    const occupants = snapshotAgents(snapshot).filter((agent) => agent.pane_id === owned.paneId);
    if (occupants.length !== 0) throw new Error("Refusing cleanup because startup pane ownership is uncertain.");
    await connection.client.call("pane.close", { pane_id: owned.paneId });
  }
}
var herdrPaneHost = {
  connect(machine) {
    const herdr = asHerdrMachine(machine);
    return "target" in herdr ? connectHerdrMachine(herdr) : connectLocalHerdrMachine(herdr);
  },
  sessionOf(connection) {
    return connection.endpoint.session;
  },
  async launch(connection, machine, runId, runtimeDir, request, onPane, options) {
    const owned = await provisionHerdrOwnedPane(connection, asHerdrMachine(machine), runId, runtimeDir, request.environment);
    await onPane(owned);
    const { terminalId } = await startHerdrAgent(connection, owned, request.kind, request.name, request.args, options);
    return { owned, terminalId };
  },
  async prompt(connection, identity, text, options = {}) {
    const clock = options.clock ?? { now: () => Date.now(), wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) }, deadline = clock.now() + (options.timeoutMs ?? 2e4), pollMs = options.pollMs ?? 100;
    for (; ; ) {
      try {
        await connection.client.call("agent.prompt", { target: identity.agentName, text });
        return;
      } catch (error) {
        if (!(error instanceof Error) || !error.message.includes("is not an active named agent") || clock.now() >= deadline) throw error;
        const remainingMs = deadline - clock.now();
        try {
          await connection.client.call("agent.wait", { target: identity.agentName, until: ["idle", "done"], timeout_ms: remainingMs }, remainingMs + 5e3);
        } catch {
        }
        await clock.wait(Math.min(pollMs, Math.max(0, deadline - clock.now())));
        if (options.stopped?.()) throw new Error("Remote Pi prompt was not sent because the run was stopped.", { cause: error });
      }
    }
  },
  subscribe(connection, paneId, listener, onDisconnect) {
    return connection.client.subscribe(herdrStatusSubscriptions(paneId), listener, onDisconnect);
  },
  paneEvent(event, fallback) {
    const data = event && typeof event === "object" ? event.data : void 0;
    return data ? { terminalId: data.terminal_id, paneId: data.pane_id, state: herdrRunState(data.agent_status, fallback) } : void 0;
  },
  async panes(connection) {
    return { endpoint: connection.endpoint, agents: snapshotAgents(parseHerdrSessionSnapshot(await connection.client.call("session.snapshot"))) };
  },
  reconcile: reconcileHerdrPlacedRun,
  closeOwnedPane: closeOwnedHerdrPane
};
var HerdrPlacedRunOwner = class _HerdrPlacedRunOwner extends PlacedRunOwner {
  constructor(machine, runId, runtimeDir, connection, access) {
    super(machine, runId, runtimeDir, connection, herdrPaneHost, access);
  }
  static async create(machine, runId, beforePane) {
    const access = herdrAccess(machine), runtimeDir = await createPlacedRuntimeDir(access, "target" in machine ? runId : hashedRuntimeDirName(runId));
    let connection;
    try {
      connection = await herdrPaneHost.connect(machine);
      const owner = new _HerdrPlacedRunOwner(machine, runId, runtimeDir, connection, access);
      await beforePane?.(owner);
      return owner;
    } catch (error) {
      const cleanupErrors = [];
      try {
        await connection?.close();
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError);
      }
      try {
        removePlacedRuntimeDir(access, runtimeDir);
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError);
      }
      if (cleanupErrors.length) throw new AggregateError([error, ...cleanupErrors], "Herdr owner creation failed and cleanup also failed.", { cause: error });
      throw error;
    }
  }
  async provision(environment) {
    this.owned = await provisionHerdrOwnedPane(this.connection, this.machine, this.runId, this.runtimeDir, environment);
    return this.owned;
  }
  async start(kind, name, args, options = {}) {
    if (!this.owned) throw new Error("Herdr placement owner has not provisioned its pane.");
    const { terminalId, paneId } = await startHerdrAgent(this.connection, this.owned, kind, name, args, options), argv = [kind, ...args];
    this.agentName = name;
    this.terminalId = terminalId;
    this.startedArgv = argv;
    return { terminalId, paneId, argv };
  }
};

export {
  herdrStatusSubscriptions,
  reconcileHerdrPlacedRun,
  parseHerdrCreated,
  parseHerdrAgent,
  parseHerdrSessionSnapshot,
  ownsHerdrPane,
  HERDR_MAX_OWNED_PANES,
  provisionHerdrPane,
  herdrPaneHost,
  HerdrPlacedRunOwner
};
