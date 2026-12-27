import { SocketRpcClient } from "./herdr-connection.js";
import { localMachineAccess } from "./local-machine-access.js";
import { getPiSpawnCommand } from "./pi-spawn.js";
import { createPlacedRuntimeDir, hashedRuntimeDirName, PlacedRunOwner, removePlacedRuntimeDir } from "./placed-run-owner.js";
import { resolveRemoteCwd, resolveRemotePi, rexSshAccess } from "./rex-pane-host.js";
function asCoreMachine(machine) {
    if (machine.provider !== "herdr-core")
        throw new Error("The Herdr Core host only places runs in Herdr Core terminals.");
    return machine;
}
function isRemoteCore(machine) { return "target" in machine; }
function coreRunState(terminal) {
    if (terminal.state === "finished")
        return "settled";
    const status = terminal.status?.state;
    return status === "working" ? "working" : status === "blocked" ? "blocked" : status === "idle" || status === "done" ? "settled" : "unknown";
}
function ownedBy(terminal, parent, runId, agentName) {
    return terminal.parent === parent && terminal.labels?.["pi-subagents.run"] === runId && terminal.labels?.["pi-subagents.agent"] === agentName;
}
export function reconcileHerdrCoreRun(identity, candidate, proveEvidence) {
    const matches = candidate.terminals.filter((terminal) => terminal.address === identity.terminalId);
    if (matches.length !== 1)
        return { ok: false, reason: matches.length ? "Terminal identity is ambiguous." : "Owned terminal is missing." };
    const terminal = matches[0];
    if (!ownedBy(terminal, identity.target, identity.runId, identity.agentName))
        return { ok: false, reason: "Herdr Core terminal ownership changed." };
    const proof = proveEvidence();
    if (!proof.ok)
        return proof;
    return { ok: true, state: coreRunState(terminal), paneId: identity.terminalId, cursor: proof.cursor };
}
/** RPC always goes to this Pi's own core, which routes `on` to the remote one; a remote child's bridge socket is reached over SSH. */
function connectHerdrCore(machine, access = coreAccess(machine)) {
    const sockets = access.openSockets();
    return { client: new SocketRpcClient(machine.socket), parentTerminal: machine.parentTerminal, ...(isRemoteCore(machine) ? { access } : {}), ...sockets };
}
/** Runtime directories go under /tmp on either side: a macOS TMPDIR makes the bridge socket path too long. A remote machine is reached as a Rex SSH host is. */
function coreAccess(machine, ssh) {
    return isRemoteCore(machine) ? rexSshAccess(machine, ssh) : localMachineAccess({ env: { ...process.env, TMPDIR: "/tmp" } });
}
const EVENT_STATES = new Map([["finished", "settled"], ["lost", "unknown"], ["removed", "unknown"], ["restarted", "ready"], ["created", "ready"]]);
function eventTerminal(event) {
    const { method, params: value } = (event ?? {});
    if (method !== "event" || !value || typeof value !== "object")
        return undefined;
    const state = value.type === "status" ? coreRunState({ state: "live", status: value.data?.status }) : EVENT_STATES.get(value.type);
    return state ? { terminalId: value.terminal, paneId: value.terminal, state } : undefined;
}
async function closeOwnedCoreTerminal(connection, owned, run) {
    const terminal = owned.paneId;
    if (!run.agentName || (run.terminalId !== undefined && run.terminalId !== terminal))
        throw new Error("Refusing Herdr Core cleanup because terminal ownership is incomplete.");
    const current = await connection.client.call("terminal.get", { terminal });
    if (current.address !== terminal || !ownedBy(current, connection.parentTerminal, run.runId, run.agentName))
        throw new Error("Refusing Herdr Core cleanup because terminal ownership changed.");
    if (current.state === "live") {
        await connection.client.call("terminal.kill", { terminal });
        return "killed";
    }
    return current.state;
}
/**
 * A terminal.run whose result was refused may still have started a child the owner never recorded, so cleanup would not
 * stop it. It is closed only when a fresh terminal.get proves this run owns it (parent and both labels); otherwise it is
 * named and left alone.
 */
async function closeRejectedCoreTerminal(connection, terminal, runId, agentName, reason) {
    const address = terminal.address;
    if (typeof address !== "string" || !address)
        return new Error(reason);
    try {
        const outcome = await closeOwnedCoreTerminal(connection, { workspaceId: address, tabId: address, paneId: address }, { runId, terminalId: address, agentName });
        return new Error(`${reason} ${outcome === "killed" ? `Its terminal ${address} was killed.` : outcome === "finished" ? `Its terminal ${address} had already finished.` : `Its terminal ${address} is in state ${outcome ?? "unknown"} and was not killed.`}`);
    }
    catch (error) {
        return new Error(`${reason} Terminal ${address} was not closed: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
}
export const herdrCoreHost = {
    connect(machine) { return Promise.resolve(connectHerdrCore(asCoreMachine(machine))); },
    sessionOf() { return null; },
    async launch(connection, machine, runId, _runtimeDir, request, onTerminal) {
        const core = asCoreMachine(machine);
        if (request.kind !== "pi")
            throw new Error("Herdr Core placement supports native Pi children only.");
        const remote = isRemoteCore(core);
        let pi;
        if (remote) {
            // The local node binary cannot run on another machine, so a remote child starts the remote Pi, found as on a Rex SSH host.
            if (!connection.access)
                throw new Error(`Herdr Core machine '${core.on}' has no SSH access to look up Pi.`);
            pi = { command: await resolveRemotePi(connection.access, { id: core.on }), args: request.args };
        }
        else
            pi = getPiSpawnCommand(request.args);
        // Local terminals start in the Core server's environment, not the parent Pi's profile.
        const agentDir = remote ? undefined : process.env.PI_CODING_AGENT_DIR;
        // A remote core cannot resolve a local terminal as `parent`; `caller` alone parents the child to this Pi's terminal.
        const terminal = await connection.client.call("terminal.run", {
            argv: [pi.command, ...pi.args],
            cwd: core.cwd,
            env: { ...request.environment, ...(agentDir ? { PI_CODING_AGENT_DIR: agentDir } : {}) },
            name: request.name,
            ...(remote ? { on: core.on } : { parent: core.parentTerminal }),
            caller: core.parentTerminal,
            no_notify: true,
            labels: { "pi-subagents.run": runId, "pi-subagents.agent": request.name },
        });
        const invalid = typeof terminal.address !== "string" || terminal.parent !== core.parentTerminal || terminal.state !== "live" ? "Herdr Core returned an invalid child terminal identity." : remote && !terminal.address.startsWith(`${core.on}/`) ? `Herdr Core started the child at ${terminal.address}, not on machine '${core.on}'.` : undefined;
        if (invalid)
            throw await closeRejectedCoreTerminal(connection, terminal, runId, request.name, invalid);
        const address = terminal.address;
        const owned = { workspaceId: address, tabId: address, paneId: address };
        await onTerminal(owned);
        return { owned, terminalId: address };
    },
    async prompt(connection, identity, text, options = {}) {
        if (options.stopped?.())
            throw new Error("Herdr Core prompt was not sent because the run was stopped.");
        await connection.client.call("terminal.send", { terminal: identity.terminalId, text, force: true }, options.timeoutMs ?? 20_000);
    },
    subscribe(connection, terminalId, listener, onDisconnect) {
        return connection.client.subscribeParams({ terminal: terminalId }, listener, onDisconnect, (result) => Boolean(result && typeof result === "object" && Array.isArray(result.terminals)));
    },
    paneEvent: eventTerminal,
    async panes(connection, identity) { return { terminals: [await connection.client.call("terminal.get", { terminal: identity.terminalId })] }; },
    reconcile: reconcileHerdrCoreRun,
    async closeOwnedPane(connection, owned, run) { await closeOwnedCoreTerminal(connection, owned, run); },
};
export class HerdrCorePlacedRunOwner extends PlacedRunOwner {
    constructor(machine, runId, runtimeDir, connection, access) {
        super(machine, runId, runtimeDir, connection, herdrCoreHost, access);
    }
    cleanup() { return super.cleanup(true); }
    /** A remote owner's machine carries the physical cwd found over SSH, as for a Rex SSH host; `sshAccess` is a test seam. */
    static async create(machine, runId, options = {}) {
        const access = coreAccess(machine, options.sshAccess);
        const placed = isRemoteCore(machine) ? { ...machine, cwd: await resolveRemoteCwd(access, { id: machine.on, cwd: machine.cwd }) } : machine;
        const runtimeDir = await createPlacedRuntimeDir(access, hashedRuntimeDirName(runId));
        try {
            return new HerdrCorePlacedRunOwner(placed, runId, runtimeDir, connectHerdrCore(placed, access), access);
        }
        catch (error) {
            try {
                removePlacedRuntimeDir(access, runtimeDir);
            }
            catch (cleanupError) {
                throw new AggregateError([error, cleanupError], "Herdr Core owner creation failed and runtime cleanup also failed.", { cause: error });
            }
            throw error;
        }
    }
}
