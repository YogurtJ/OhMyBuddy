import {
  runBoundedCommand,
  shellScriptCommand
} from "./chunk-NXGHIBR4.js";
import {
  getAgentDir
} from "./chunk-DSAIDTY3.js";

// src/runs/shared/local-machine-access.ts
import { spawnSync } from "node:child_process";
import * as path from "node:path";
var DEFAULT_TIMEOUT_MS = 15e3;
var DEFAULT_MAX_BUFFER = 256 * 1024;
function localSockets() {
  return {
    async forwardRemoteSocket(socketPath) {
      if (!path.isAbsolute(socketPath)) throw new Error("Local socket path must be absolute.");
      return { socketPath, async close() {
      } };
    },
    async close() {
    }
  };
}
function localMachineAccess(options = {}) {
  const env = options.env ?? process.env;
  return {
    shellCommand: shellScriptCommand,
    run(command, limits = {}) {
      const spawned = spawnSync("/bin/sh", ["-c", command], { encoding: "utf8", env, timeout: limits.timeout ?? DEFAULT_TIMEOUT_MS, maxBuffer: limits.maxBuffer ?? DEFAULT_MAX_BUFFER, windowsHide: true });
      const result = { status: spawned.status, stdout: spawned.stdout ?? "", stderr: spawned.stderr ?? "" };
      if (spawned.error) result.error = spawned.error;
      return result;
    },
    runAsync: (command, limits = {}) => runBoundedCommand("/bin/sh", ["-c", command], { env, ...limits }),
    openSockets: localSockets
  };
}

// src/runs/shared/placement-host.ts
import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as path2 from "node:path";
var HERDR_ALLOCATION_LOCK_TIMEOUT_MS = 1e4;
var HERDR_ALLOCATION_LOCK_POLL_MS = 25;
function herdrPaneAllocationKey(target, session, cwd) {
  return JSON.stringify([target, session, cwd]);
}
function assertPrivateDir(directory) {
  const stat = fs.lstatSync(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink() || (stat.mode & 511) !== 448 || typeof process.getuid === "function" && stat.uid !== process.getuid()) throw new Error("Herdr allocation path is not a mode-0700 agent-private owned directory.");
}
function ensurePrivateChild(parent, name) {
  const directory = path2.join(parent, name);
  try {
    fs.mkdirSync(directory, { mode: 448 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  assertPrivateDir(directory);
  return directory;
}
function allocationLockRoot() {
  const agentDir = getAgentDir();
  fs.mkdirSync(agentDir, { recursive: true, mode: 448 });
  assertPrivateDir(agentDir);
  const packageDir = ensurePrivateChild(agentDir, "pi-subagents");
  return ensurePrivateChild(packageDir, "herdr-allocation-locks");
}
function livePid(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}
function readAllocationOwner(ownerPath) {
  const descriptor = fs.openSync(ownerPath, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0));
  try {
    const stat = fs.fstatSync(descriptor);
    if (!stat.isFile() || (stat.mode & 511) !== 384 || typeof process.getuid === "function" && stat.uid !== process.getuid()) throw new Error("Herdr allocation lock owner record is unsafe.");
    const value = JSON.parse(fs.readFileSync(descriptor, "utf8"));
    if (typeof value.pid !== "number" || !Number.isSafeInteger(value.pid) || value.pid <= 0 || typeof value.token !== "string" || !/^[a-f0-9]{32}$/u.test(value.token)) throw new Error("Herdr allocation lock owner record is malformed.");
    return { pid: value.pid, token: value.token, dev: stat.dev, ino: stat.ino };
  } finally {
    fs.closeSync(descriptor);
  }
}
function sameOwner(left, right) {
  return left.token === right.token && left.dev === right.dev && left.ino === right.ino;
}
async function withHerdrPaneAllocationLock(key, action, options = {}) {
  const root = allocationLockRoot(), digest = createHash("sha256").update(key).digest("hex"), lockPath = path2.join(root, `${digest}.lock`), recoveryPath = path2.join(root, `${digest}.recovery`), token = randomBytes(16).toString("hex"), tempPath = path2.join(root, `.${digest}.${token}.tmp`), deadline = Date.now() + (options.timeoutMs ?? HERDR_ALLOCATION_LOCK_TIMEOUT_MS);
  let published;
  try {
    fs.writeFileSync(tempPath, JSON.stringify({ pid: process.pid, token, createdAt: Date.now() }), { mode: 384, flag: "wx" });
    const tempOwner = readAllocationOwner(tempPath);
    for (; ; ) {
      let recovering = false;
      try {
        readAllocationOwner(recoveryPath);
        recovering = true;
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      if (!recovering) {
        let linked = false;
        try {
          fs.linkSync(tempPath, lockPath);
          linked = true;
          try {
            readAllocationOwner(recoveryPath);
            const current = readAllocationOwner(lockPath);
            if (!sameOwner(current, tempOwner)) throw new Error("Herdr allocation lock changed during publication.");
            fs.unlinkSync(lockPath);
          } catch (recoveryError) {
            if (recoveryError.code !== "ENOENT") throw recoveryError;
            published = readAllocationOwner(lockPath);
            if (!sameOwner(published, tempOwner)) throw new Error("Herdr allocation lock publication identity changed.");
            break;
          }
        } catch (publishError) {
          if (linked) {
            try {
              const current = readAllocationOwner(lockPath);
              if (sameOwner(current, tempOwner)) fs.unlinkSync(lockPath);
            } catch {
            }
          }
          if (publishError.code !== "EEXIST" && publishError.code !== "ENOENT") throw publishError;
        }
      }
      if (published) break;
      try {
        const current = readAllocationOwner(lockPath);
        if (!livePid(current.pid)) {
          let claimed = false;
          try {
            fs.linkSync(lockPath, recoveryPath);
            claimed = true;
            const recovery = readAllocationOwner(recoveryPath), latest = readAllocationOwner(lockPath);
            if (!sameOwner(recovery, current) || !sameOwner(latest, current)) throw new Error("Herdr stale lock identity changed during recovery.");
            fs.unlinkSync(lockPath);
          } catch (error) {
            if (error.code !== "EEXIST" && error.code !== "ENOENT") throw error;
          } finally {
            if (claimed) fs.unlinkSync(recoveryPath);
          }
          if (claimed) continue;
        }
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      if (Date.now() >= deadline) throw new Error("Timed out waiting for the Herdr pane allocation lock.");
      await new Promise((resolve) => setTimeout(resolve, options.pollMs ?? HERDR_ALLOCATION_LOCK_POLL_MS));
    }
    fs.unlinkSync(tempPath);
    let value, actionError, releaseError, actionFailed = false, releaseFailed = false;
    try {
      value = await action();
    } catch (error) {
      actionFailed = true;
      actionError = error;
    }
    try {
      const current = readAllocationOwner(lockPath);
      if (!published || !sameOwner(current, published)) throw new Error("Herdr pane allocation lock ownership changed before release.");
      fs.unlinkSync(lockPath);
    } catch (error) {
      releaseFailed = true;
      releaseError = error;
    }
    if (actionFailed && releaseFailed) throw new AggregateError([actionError, releaseError], "Herdr pane allocation action and release both failed.", { cause: actionError });
    if (actionFailed) throw actionError;
    if (releaseFailed) throw releaseError;
    return value;
  } finally {
    try {
      fs.unlinkSync(tempPath);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}

export {
  localMachineAccess,
  herdrPaneAllocationKey,
  withHerdrPaneAllocationLock
};
