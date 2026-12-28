import {
  getAgentDir
} from "./chunk-DSAIDTY3.js";

// src/runs/shared/herdr-connection.ts
import { spawn, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
var MAX_DISCOVERY_BYTES = 256 * 1024;
var MAX_RPC_BYTES = 4 * 1024 * 1024;
var SUBSCRIPTION_ACK_TIMEOUT_MS = 15e3;
var HERDR_REMOTE_PATH = "$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin";
var HERDR_SSH_BASE = ["-T", "-o", "BatchMode=yes", "-o", "NumberOfPasswordPrompts=0", "-o", "StrictHostKeyChecking=yes", "-o", "ConnectTimeout=10", "-o", "ConnectionAttempts=1", "-o", "ForwardAgent=no", "-o", "ExitOnForwardFailure=yes", "-o", "ServerAliveInterval=15", "-o", "ServerAliveCountMax=4", "-o", "SendEnv=-*", "-o", "SetEnv=PI_SUBAGENTS_SSH_GUARD="];
function hardenedSshEnv(source = process.env) {
  return { PATH: process.platform === "win32" ? source.PATH : "/usr/bin:/bin:/usr/sbin:/sbin", ...source.SystemRoot ? { SystemRoot: source.SystemRoot } : {}, ...source.WINDIR ? { WINDIR: source.WINDIR } : {} };
}
function herdrSshArgs(source = process.env) {
  return [...HERDR_SSH_BASE, ...source.SSH_AUTH_SOCK ? ["-o", `IdentityAgent=${source.SSH_AUTH_SOCK}`] : []];
}
var HerdrRpcError = class extends Error {
  code;
  requestId;
  constructor(message, requestId, code) {
    super(message);
    this.name = "HerdrRpcError";
    this.requestId = requestId;
    this.code = code;
  }
};
var HerdrTransportError = class extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "HerdrTransportError";
  }
};
function decodeHerdrJsonLine(line) {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(line));
  } catch {
    throw new Error("Herdr emitted malformed JSON or UTF-8.");
  }
}
function shellQuoteRemote(value) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}
function shellScriptCommand(script, args = []) {
  return `sh -c ${shellQuoteRemote(script)} sh${args.map((arg) => ` ${shellQuoteRemote(arg)}`).join("")}`;
}
function remoteShellCommand(script, args = []) {
  return shellScriptCommand(`PATH="${HERDR_REMOTE_PATH}"; export PATH; ${script}`, args);
}
function canonicalHerdrSession(session) {
  return session && session !== "default" ? session : null;
}
function herdrLocalEnv(socket, session, source) {
  const { HERDR_SESSION: _session, HERDR_CLIENT_SOCKET_PATH: _client, HERDR_PANE_ID: _pane, HERDR_ENV: _env, HERDR_SOCKET_PATH: _socket, ...env } = source;
  const selected = canonicalHerdrSession(session);
  return { ...env, HERDR_SOCKET_PATH: socket, ...selected ? { HERDR_SESSION: selected } : {} };
}
function sshEnvCommand(session, command) {
  const selected = canonicalHerdrSession(session), assignment = selected ? ` HERDR_SESSION=${shellQuoteRemote(selected)}` : "";
  return `/usr/bin/env -u HERDR_SOCKET_PATH -u HERDR_SESSION${assignment} ${remoteShellCommand(command)}`;
}
function runHerdrRemoteCommand(machine, command, options = {}) {
  return spawnSync(options.sshBin ?? "ssh", [...herdrSshArgs(options.env), machine.target, command], { encoding: "utf8", env: hardenedSshEnv(options.env), timeout: options.timeout ?? 15e3, maxBuffer: options.maxBuffer ?? MAX_DISCOVERY_BYTES, windowsHide: true });
}
function runHerdrRemoteCommandAsync(machine, command, options = {}) {
  return runBoundedCommand(options.sshBin ?? "ssh", [...herdrSshArgs(options.env), machine.target, command], { env: hardenedSshEnv(options.env), timeout: options.timeout, maxBuffer: options.maxBuffer });
}
function runBoundedCommand(file, args, options) {
  return new Promise((resolve) => {
    const child = spawn(file, args, { env: options.env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    const stdout = [], stderr = [], maxBuffer = options.maxBuffer ?? MAX_DISCOVERY_BYTES;
    let stdoutBytes = 0, stderrBytes = 0, error, settled = false, escalation;
    const finish = (status, spawnError = error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (escalation) clearTimeout(escalation);
      resolve({ status, stdout: Buffer.concat(stdout).toString("utf8"), stderr: Buffer.concat(stderr).toString("utf8"), ...spawnError ? { error: spawnError } : {} });
    };
    const terminate = () => {
      child.kill("SIGTERM");
      escalation ??= setTimeout(() => {
        if (!settled) {
          child.kill("SIGKILL");
          finish(child.exitCode ?? null);
        }
      }, 1e3);
      escalation.unref?.();
    };
    const collect = (target, stream) => (chunk) => {
      const bytes = stream === "stdout" ? stdoutBytes += chunk.byteLength : stderrBytes += chunk.byteLength;
      if (bytes > maxBuffer) {
        error ??= new Error(`${stream} maxBuffer length exceeded`);
        terminate();
      } else target.push(chunk);
    };
    child.stdout.on("data", collect(stdout, "stdout"));
    child.stderr.on("data", collect(stderr, "stderr"));
    child.once("error", (spawnError) => finish(null, spawnError));
    child.once("close", (status) => finish(status));
    const timer = setTimeout(terminate, options.timeout ?? 15e3);
    timer.unref?.();
  });
}
function parseHerdrEndpoint(value, expectedSession) {
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("Remote Herdr endpoint discovery returned malformed JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Remote Herdr endpoint discovery returned no endpoint.");
  const p = parsed;
  if (typeof p.socket !== "string" || !path.posix.isAbsolute(p.socket) || typeof p.version !== "string" || typeof p.protocol !== "number") throw new Error("Remote Herdr endpoint discovery returned incomplete identity.");
  const session = canonicalHerdrSession(typeof p.session === "string" ? p.session : null), expected = canonicalHerdrSession(expectedSession);
  if (expected !== session) throw new Error(`Remote Herdr session identity mismatch: expected ${expected ?? "default"}, received ${session ?? "default"}.`);
  if (p.running !== true || p.compatible !== true || p.endpoint_compatible === false) throw new Error("The selected remote Herdr session is stopped or incompatible.");
  return { socket: p.socket, session, version: p.version, protocol: p.protocol, compatible: true, running: true };
}
async function discoverHerdrEndpoint(machine, options = {}) {
  const discovery = 'herdr_path=$(command -v herdr) || exit 127; case "$herdr_path" in /*/herdr) ;; *) exit 126;; esac; exec "$herdr_path" status server --json';
  const result = await runHerdrRemoteCommandAsync(machine, sshEnvCommand(machine.session, discovery), { ...options, timeout: 15e3, maxBuffer: MAX_DISCOVERY_BYTES });
  if (result.error) throw new Error(`Remote Herdr discovery failed: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`Remote Herdr discovery failed with code ${result.status}: ${(result.stderr || result.stdout).trim()}`);
  return parseHerdrEndpoint(result.stdout, machine.session);
}
var SocketRpcClient = class {
  #socketPath;
  #subscriptionAckTimeoutMs;
  #next = 0;
  constructor(socketPath, subscriptionAckTimeoutMs = SUBSCRIPTION_ACK_TIMEOUT_MS) {
    this.#socketPath = socketPath;
    this.#subscriptionAckTimeoutMs = subscriptionAckTimeoutMs;
  }
  call(method, params = {}, timeoutMs = 15e3) {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection(this.#socketPath);
      let bytes = 0;
      let data = Buffer.alloc(0);
      let finished = false;
      const id = String(++this.#next);
      const timer = setTimeout(() => finish(new HerdrTransportError(`Herdr RPC '${method}' timed out.`)), timeoutMs);
      timer.unref?.();
      const finish = (error, value) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        socket.destroy();
        if (error) reject(error);
        else resolve(value);
      };
      socket.on("connect", () => socket.write(`${JSON.stringify({ id, method, params })}
`));
      socket.on("data", (chunk) => {
        bytes += chunk.byteLength;
        if (bytes > MAX_RPC_BYTES) {
          finish(new Error("Herdr RPC response exceeded its byte bound."));
          return;
        }
        data = Buffer.concat([data, chunk]);
        const newline = data.indexOf(10);
        if (newline < 0) return;
        let frame;
        try {
          frame = decodeHerdrJsonLine(data.subarray(0, newline));
        } catch {
          finish(new Error("Herdr RPC returned malformed JSON or UTF-8."));
          return;
        }
        const record = frame;
        if (record.id !== id) {
          finish(new Error("Herdr RPC response identity mismatch."));
          return;
        }
        if (record.error) finish(new HerdrRpcError(String(record.error.message ?? "Herdr RPC failed."), id, typeof record.error.code === "string" ? record.error.code : void 0));
        else finish(void 0, record.result);
      });
      socket.on("error", (error) => finish(new HerdrTransportError(error.message, { cause: error })));
      socket.on("close", () => finish(new HerdrTransportError(`Herdr RPC '${method}' ended before a response.`)));
    });
  }
  subscribe(subscriptions, listener, onDisconnect) {
    return this.subscribeParams({ subscriptions }, listener, onDisconnect);
  }
  async subscribeParams(params, listener, onDisconnect, acceptsResult = (result) => Boolean(result && typeof result === "object" && result.type === "subscription_started")) {
    const socket = net.createConnection(this.#socketPath);
    const id = String(++this.#next);
    let buffer = Buffer.alloc(0), bytes = 0, acknowledged = false, intentional = false, notified = false, settled = false;
    let resolveAck, rejectAck;
    const acknowledgement = new Promise((resolve, reject) => {
      resolveAck = resolve;
      rejectAck = reject;
    });
    const failHandshake = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      rejectAck(error);
    };
    const disconnect = (error) => {
      if (intentional || notified) return;
      notified = true;
      if (!acknowledged) failHandshake(error);
      else onDisconnect?.(error);
    };
    const timer = setTimeout(() => failHandshake(new Error("Herdr subscription acknowledgement timed out.")), this.#subscriptionAckTimeoutMs);
    timer.unref?.();
    socket.on("data", (chunk) => {
      bytes += chunk.byteLength;
      if (bytes > (acknowledged ? MAX_RPC_BYTES * 32 : MAX_RPC_BYTES)) {
        disconnect(new Error("Herdr subscription exceeded its byte bound."));
        socket.destroy();
        return;
      }
      buffer = Buffer.concat([buffer, chunk]);
      for (; ; ) {
        const i = buffer.indexOf(10);
        if (i < 0) break;
        const line = buffer.subarray(0, i);
        buffer = buffer.subarray(i + 1);
        let value;
        try {
          value = decodeHerdrJsonLine(line);
        } catch {
          disconnect(new Error("Herdr subscription emitted malformed JSON or UTF-8."));
          socket.destroy();
          return;
        }
        const record = value;
        if (!acknowledged) {
          if (record.id === id) {
            if (record.error) {
              failHandshake(new HerdrRpcError(String(record.error.message ?? "Herdr subscription failed."), id, typeof record.error.code === "string" ? record.error.code : void 0));
              return;
            }
            if (!acceptsResult(record.result)) {
              failHandshake(new Error("Herdr subscription returned an invalid acknowledgement."));
              return;
            }
            acknowledged = true;
            settled = true;
            clearTimeout(timer);
            resolveAck();
            continue;
          }
          if (record.id === "" && record.error && record.error.code === "invalid_request") {
            failHandshake(new HerdrRpcError(String(record.error.message ?? "Herdr subscription request was invalid."), "", "invalid_request"));
            return;
          }
          failHandshake(new Error("Herdr subscription emitted an event before acknowledgement."));
          return;
        }
        if (record.error) {
          disconnect(new HerdrRpcError(String(record.error.message ?? "Herdr subscription failed."), typeof record.id === "string" ? record.id : "", typeof record.error.code === "string" ? record.error.code : void 0));
          socket.destroy();
          return;
        }
        listener(value);
      }
    });
    socket.on("error", (error) => disconnect(error));
    socket.on("close", () => disconnect(new Error("Herdr subscription connection was lost.")));
    socket.on("connect", () => socket.write(`${JSON.stringify({ id, method: "events.subscribe", params })}
`));
    await acknowledgement;
    return () => {
      intentional = true;
      clearTimeout(timer);
      socket.destroy();
    };
  }
};
async function waitForSocket(socketPath, child) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error(`SSH StreamLocal forwarding exited with code ${child.exitCode}.`);
    try {
      const stat = fs.lstatSync(socketPath);
      if (stat.isSocket()) {
        fs.chmodSync(socketPath, 384);
        return;
      }
    } catch {
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("SSH StreamLocal forwarding did not create its local socket.");
}
async function terminateChild(child) {
  const wait = (ms) => child.exitCode !== null || child.signalCode !== null ? Promise.resolve() : Promise.race([new Promise((resolve) => child.once("exit", () => resolve())), new Promise((resolve) => setTimeout(resolve, ms))]);
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
  await wait(1e3);
  if (child.exitCode === null && child.signalCode === null) {
    child.kill("SIGKILL");
    await wait(1e3);
  }
}
function openSshSockets(machine, options) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-subagents-herdr-"));
  fs.chmodSync(dir, 448);
  const children = /* @__PURE__ */ new Set();
  const forward = async (remotePath, name) => {
    if (!path.posix.isAbsolute(remotePath)) throw new Error("Remote socket path must be absolute.");
    const local = path.join(dir, `${name}.sock`);
    const child = spawn(options.sshBin ?? "ssh", [...herdrSshArgs(options.env), "-o", "StreamLocalBindUnlink=yes", "-L", `${local}:${remotePath}`, machine.target, remoteShellCommand("exec cat >/dev/null")], { env: hardenedSshEnv(options.env), stdio: ["pipe", "ignore", "ignore"], windowsHide: true });
    children.add(child);
    const stop = async () => {
      await terminateChild(child);
      children.delete(child);
      try {
        fs.rmSync(local, { force: true });
      } catch {
      }
    };
    try {
      await waitForSocket(local, child);
    } catch (error) {
      await stop();
      throw error;
    }
    return { socketPath: local, close: stop };
  };
  return { forwardRemoteSocket: forward, close: async () => {
    await Promise.all([...children].map(terminateChild));
    children.clear();
    fs.rmSync(dir, { recursive: true, force: true });
  } };
}
function sshMachineAccess(machine, options = {}) {
  return { shellCommand: remoteShellCommand, run: (command, limits = {}) => runHerdrRemoteCommand(machine, command, { ...options, ...limits }), runAsync: (command, limits = {}) => runHerdrRemoteCommandAsync(machine, command, { ...options, ...limits }), openSockets: () => openSshSockets(machine, options) };
}
async function connectHerdrMachine(machine, options = {}) {
  if (process.platform === "win32") throw new Error("Pane-native Herdr placement requires OpenSSH StreamLocal forwarding and is not supported on Windows.");
  const endpoint = await discoverHerdrEndpoint(machine, options);
  const sockets = sshMachineAccess(machine, options).openSockets();
  const primary = await sockets.forwardRemoteSocket(endpoint.socket, "herdr").catch(async (error) => {
    await sockets.close();
    throw error;
  });
  return { endpoint, socketPath: primary.socketPath, client: new SocketRpcClient(primary.socketPath), forwardRemoteSocket: sockets.forwardRemoteSocket, close: sockets.close };
}

// src/runs/shared/placed-run-owner.ts
import { createHash } from "node:crypto";
import * as fs2 from "node:fs";
import * as path2 from "node:path";
function placedRunJournalDir() {
  return path2.join(getAgentDir(), "pi-subagents", "herdr-run-journal");
}
var PLACED_MANIFEST_READ_SCRIPT = 'p="$1/manifest.json"; test -f "$p" && test ! -L "$p" && cat "$p"';
var PLACED_MANIFEST_DEADLINE_MS = 3e4;
async function discoverPlacedBridgeManifest(access, runId, runtimeDir, missing = "The placed Pi's pi-subagents bridge manifest is not in its runtime directory; the Pi may have exited.", deadlineMs = PLACED_MANIFEST_DEADLINE_MS) {
  const deadline = Date.now() + deadlineMs;
  for (; ; ) {
    const result = await access.runAsync(access.shellCommand(PLACED_MANIFEST_READ_SCRIPT, [runtimeDir]), { timeout: 5e3, maxBuffer: 64 * 1024 });
    if (result.error) throw new Error(`Remote bridge manifest discovery failed: ${result.error.message}`, { cause: result.error });
    if (result.status === 0 && result.stdout.trim()) {
      let value;
      try {
        value = JSON.parse(result.stdout);
      } catch {
        throw new Error("Remote bridge manifest is malformed.");
      }
      const p = value;
      if (p.runId !== runId || typeof p.socketPath !== "string" || path2.posix.dirname(p.socketPath) !== runtimeDir || typeof p.nativeSessionId !== "string" || typeof p.packageVersion !== "string" || typeof p.protocol !== "number") throw new Error("Remote bridge manifest identity is incomplete or outside its owned runtime directory.");
      return { socketPath: p.socketPath, nativeSessionId: p.nativeSessionId, packageVersion: p.packageVersion, protocol: p.protocol };
    }
    if (Date.now() >= deadline) throw new Error(missing);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}
function hashedRuntimeDirName(runId) {
  return createHash("sha256").update(runId).digest("hex").slice(0, 12);
}
async function createPlacedRuntimeDir(access, runId) {
  const result = await access.runAsync(access.shellCommand('umask 077; mktemp -d "${TMPDIR:-/tmp}/pi-subagents-herdr-$1-XXXXXXXX"', [runId]), { timeout: 1e4, maxBuffer: 4096 });
  if (result.error) throw new Error(`Could not provision a run-private remote bridge runtime directory: ${result.error.message}`, { cause: result.error });
  const value = result.stdout.trim();
  if (result.status !== 0 || !path2.posix.isAbsolute(value) || value.includes("\n")) throw new Error("Could not provision a run-private remote bridge runtime directory.");
  return value;
}
function removePlacedRuntimeDir(access, runtimeDir) {
  const result = access.run(access.shellCommand('p=$1; case "${p##*/}" in pi-subagents-herdr-*) if test -d "$p" && test ! -L "$p"; then rm -rf -- "$p"; fi; test ! -e "$p" && test ! -L "$p";; *) exit 64;; esac', [runtimeDir]), { timeout: 1e4, maxBuffer: 4096 });
  if (result.status !== 0 || result.stdout) throw new Error(`Could not remove the exact owned remote runtime directory: ${String(result.stderr).slice(0, 512)}`);
}
var PlacedRunOwner = class {
  machine;
  runId;
  runtimeDir;
  connection;
  host;
  access;
  owned;
  terminalId;
  agentName;
  startedArgv;
  identity;
  #unsubscribe = () => {
  };
  #snapshot = { connection: "connected", state: "ready", revision: 0 };
  #cleanupPromise;
  constructor(machine, runId, runtimeDir, connection, host, access) {
    this.machine = machine;
    this.runId = runId;
    this.runtimeDir = runtimeDir;
    this.connection = connection;
    this.host = host;
    this.access = access;
  }
  observeEvent(event) {
    const data = this.host.paneEvent(event, this.#snapshot.state);
    if (data && (!this.terminalId || data.terminalId === this.terminalId || data.paneId === this.owned?.paneId)) this.#snapshot = { ...this.#snapshot, revision: this.#snapshot.revision + 1, state: data.state };
  }
  markConnectionUnknown(observed) {
    if (this.connection !== observed) return false;
    this.#snapshot = { ...this.#snapshot, connection: "unknown", state: "unknown", revision: this.#snapshot.revision + 1 };
    return true;
  }
  async subscribe(listener, disconnected) {
    const observed = this.connection, paneId = this.owned?.paneId;
    let adopted = false, candidateLost;
    if (!paneId) throw new Error("Herdr status subscription requires a provisioned pane.");
    const unsubscribe = await this.host.subscribe(observed, paneId, (event) => {
      this.observeEvent(event);
      listener(event);
    }, (error) => {
      if (!adopted) {
        candidateLost ??= error;
        return;
      }
      if (!this.markConnectionUnknown(observed)) return;
      disconnected(error);
    });
    if (candidateLost) {
      unsubscribe();
      throw candidateLost;
    }
    this.#unsubscribe = unsubscribe;
    adopted = true;
  }
  /** Create the owned pane and start the agent in one host step; onPane runs once the pane exists and before the agent starts. */
  async launch(request, onPane, options = {}) {
    const argv = [request.kind, ...request.args];
    this.agentName = request.name;
    this.startedArgv = argv;
    const { owned, terminalId } = await this.host.launch(this.connection, this.machine, this.runId, this.runtimeDir, request, async (pane) => {
      this.owned = pane;
      await onPane(pane);
    }, options);
    this.terminalId = terminalId;
    return { owned, terminalId, argv };
  }
  /** Records the pane, the machine and the subagent run it belongs to, so a finished run's pane can be found and closed later (placed-run-panes.ts). */
  journal(identity, sourceRunId, sessionFile) {
    this.identity = identity;
    this.#snapshot = { ...this.#snapshot, identity };
    const journalDir = placedRunJournalDir();
    fs2.mkdirSync(journalDir, { recursive: true, mode: 448 });
    fs2.writeFileSync(path2.join(journalDir, `${this.runId}.json`), JSON.stringify({ version: 1, identity, machine: this.machine, ...sourceRunId ? { sourceRunId } : {}, ...sessionFile ? { sessionFile } : {}, state: "ready", updatedAt: Date.now() }), { mode: 384, flag: "wx" });
  }
  get snapshot() {
    return this.#snapshot;
  }
  runRemote(command, options = {}) {
    return this.access.run(command, options);
  }
  async replaceConnection(input) {
    const oldConnection = this.connection, oldUnsubscribe = this.#unsubscribe;
    this.connection = input.connection;
    this.#unsubscribe = input.unsubscribe;
    if (this.identity) this.identity = { ...this.identity, paneId: input.paneId };
    this.#snapshot = { connection: "connected", state: input.state, identity: this.identity, revision: this.#snapshot.revision + 1 };
    oldUnsubscribe();
    await oldConnection.close();
  }
  cleanup(closeStartedPane = true) {
    return this.#cleanupPromise ??= this.#performCleanup(closeStartedPane);
  }
  async #performCleanup(closeStartedPane) {
    let failure;
    try {
      if (closeStartedPane && this.owned) await this.host.closeOwnedPane(this.connection, this.owned, { runId: this.runId, terminalId: this.terminalId, agentName: this.agentName });
    } catch (error) {
      failure = error;
    }
    try {
      this.#unsubscribe();
      await this.connection.close();
      removePlacedRuntimeDir(this.access, this.runtimeDir);
    } catch (error) {
      failure ??= error;
    }
    this.#snapshot = { ...this.#snapshot, connection: "closed", revision: this.#snapshot.revision + 1 };
    if (failure) throw failure;
  }
};

export {
  shellScriptCommand,
  herdrLocalEnv,
  runBoundedCommand,
  parseHerdrEndpoint,
  SocketRpcClient,
  sshMachineAccess,
  connectHerdrMachine,
  placedRunJournalDir,
  PLACED_MANIFEST_READ_SCRIPT,
  discoverPlacedBridgeManifest,
  hashedRuntimeDirName,
  createPlacedRuntimeDir,
  removePlacedRuntimeDir,
  PlacedRunOwner
};
