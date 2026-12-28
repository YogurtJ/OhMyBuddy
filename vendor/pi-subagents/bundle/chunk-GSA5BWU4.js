import {
  herdrLocalEnv,
  parseHerdrEndpoint
} from "./chunk-NXGHIBR4.js";
import {
  CODE_OWNED_EXTERNAL_CLI_ADAPTER_IDS,
  REX_LOCAL_MACHINE,
  getAgentDir,
  getProjectConfigDir,
  resolveLocalLaunchCwd,
  resolveRexLocalPlacement
} from "./chunk-DSAIDTY3.js";

// src/runs/shared/herdr-machine.ts
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
var MAX_MACHINE_NAME_LENGTH = 128;
var HERDR_MACHINE_LIST_TIMEOUT_MS = 7500;
var MAX_HERDR_MACHINE_LIST_BYTES = 1024 * 1024;
var CONTROL_CHARS = /[\u0000-\u001f\u007f]/u;
var SUPPORTED_MACHINE_ADAPTERS = new Set(CODE_OWNED_EXTERNAL_CLI_ADAPTER_IDS);
function nativePiOnlyUnsupported(runner, machine, runs) {
  if (runner.runnerType !== void 0 && runner.runnerType !== "pi") return `Agent '${runner.agentName}' requested machine '${machine}', but ${runs} native Pi children only. Remove the machine or use a native Pi agent.`;
  if (runner.worktree === true) return `Agent '${runner.agentName}' requested machine '${machine}', but managed worktrees cannot be combined with machine placement.`;
  return void 0;
}
function validateMachineName(value) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("Herdr machine id or label is required.");
  if (trimmed.length > MAX_MACHINE_NAME_LENGTH) throw new Error(`Herdr machine '${trimmed.slice(0, 24)}\u2026' exceeds ${MAX_MACHINE_NAME_LENGTH} characters.`);
  if (CONTROL_CHARS.test(trimmed)) throw new Error("Herdr machine id or label contains control characters.");
  return trimmed;
}
function validateTarget(value, requested) {
  const target = value.trim();
  if (!target || target.startsWith("-") || /[\s\u0000-\u001f\u007f]/u.test(target)) {
    throw new Error(`Herdr machine '${requested}' has an ssh target that cannot be passed safely: ${JSON.stringify(target)}.`);
  }
  return target;
}
function isRemoteAbsolute(value) {
  return value.startsWith("/") || value === "~" || value.startsWith("~/");
}
function validateRemoteCwd(value, requested) {
  const cwd = value.trim();
  if (!isRemoteAbsolute(cwd)) throw new Error(`Herdr machine '${requested}' cwd must be an absolute POSIX path or start with '~': ${JSON.stringify(cwd)}.`);
  if (CONTROL_CHARS.test(cwd)) throw new Error(`Herdr machine '${requested}' cwd contains control characters.`);
  return cwd.length > 1 ? cwd.replace(/\/+$/u, "") : cwd;
}
function parseMachineCatalog(json) {
  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    throw new Error(`Failed to parse herdr machine list --json: ${error instanceof Error ? error.message : String(error)}`);
  }
  const entries = Array.isArray(parsed) ? parsed : parsed && typeof parsed === "object" && Array.isArray(parsed.machines) ? parsed.machines : void 0;
  if (!entries) throw new Error("herdr machine list --json returned no machine list.");
  return entries.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const record = entry;
    if (typeof record.id !== "string" || !record.id.trim() || typeof record.target !== "string") return [];
    return [{
      id: record.id.trim(),
      ...typeof record.label === "string" && record.label.trim() ? { label: record.label.trim() } : {},
      target: record.target,
      ...typeof record.session === "string" && record.session.trim() ? { session: record.session.trim() } : {},
      enabled: record.enabled !== false
    }];
  });
}
function readHerdrMachineCatalog(env, herdrBin) {
  return parseMachineCatalog(runLocalHerdr(herdrBin, ["machine", "list", "--json"], env, `Herdr CLI '${herdrBin}' was not found on PATH. Saved-machine placement needs Herdr installed locally.`));
}
function runLocalHerdr(bin, args, env, notFound) {
  const result = spawnSync(bin, args, { env, encoding: "utf-8", maxBuffer: MAX_HERDR_MACHINE_LIST_BYTES, timeout: HERDR_MACHINE_LIST_TIMEOUT_MS, windowsHide: true });
  if (result.error) throw new Error(result.error.code === "ENOENT" ? notFound : `Failed to run herdr ${args.join(" ")}: ${result.error.message}`, { cause: result.error });
  if (result.status !== 0) throw new Error(`herdr ${args.join(" ")} exited with code ${result.status}: ${(result.stderr || result.stdout).trim().slice(0, 512)}`);
  return result.stdout;
}
function selectMachine(catalog, requested) {
  const byId = catalog.find((entry) => entry.id === requested);
  const matches = byId ? [byId] : catalog.filter((entry) => entry.label === requested);
  if (matches.length > 1) throw new Error(`Machine label '${requested}' is ambiguous; use its profile ID.`);
  const machine = matches[0];
  if (!machine) {
    const saved = catalog.filter((entry) => entry.enabled).map((entry) => entry.label ?? entry.id);
    throw new Error(`Herdr machine '${requested}' was not found. Saved machines: ${saved.length ? saved.join(", ") : "none"}. Add one with herdr machine add <target> --label <name>.`);
  }
  if (!machine.enabled) throw new Error(`Machine '${requested}' is disabled. Run herdr machine enable ${machine.id}.`);
  return machine;
}
function readJsonObject(filePath) {
  if (!fs.existsSync(filePath)) return {};
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  } catch (error) {
    throw new Error(`Failed to read settings file '${filePath}': ${error instanceof Error ? error.message : String(error)}`);
  }
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
}
function machineSettingsFrom(settings, keys, filePath) {
  const subagents = settings.subagents;
  if (!subagents || typeof subagents !== "object" || Array.isArray(subagents)) return void 0;
  const machines = subagents.machines;
  if (machines === void 0) return void 0;
  if (!machines || typeof machines !== "object" || Array.isArray(machines)) throw new Error(`Subagent settings in '${filePath}' have invalid 'machines'; expected an object keyed by machine label or id.`);
  const key = keys.find((candidate) => candidate in machines);
  if (key === void 0) return void 0;
  const value = machines[key];
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Subagent settings in '${filePath}' have invalid 'machines.${key}'; expected an object with 'cwd' and optional 'env'.`);
  const record = value;
  const entry = {};
  if (record.cwd !== void 0) {
    if (typeof record.cwd !== "string" || !record.cwd.trim()) throw new Error(`Subagent settings in '${filePath}' have invalid 'machines.${key}.cwd'; expected a non-empty string.`);
    entry.cwd = validateRemoteCwd(record.cwd, key);
  }
  if (record.env !== void 0) {
    if (!record.env || typeof record.env !== "object" || Array.isArray(record.env) || Object.entries(record.env).some(([name, item]) => !/^[A-Za-z_][A-Za-z0-9_]*$/u.test(name) || typeof item !== "string")) {
      throw new Error(`Subagent settings in '${filePath}' have invalid 'machines.${key}.env'; expected an object of string values keyed by variable name.`);
    }
    entry.env = { ...record.env };
    if (Object.keys(entry.env).length > 0) {
      throw new Error(`Subagent settings in '${filePath}' set 'machines.${key}.env'. Saved-machine runs use the remote Herdr/Pi environment; configure credentials and environment on '${key}' and remove the local env map.`);
    }
  }
  if (record.rex !== void 0) {
    const rex = record.rex, ssh = rex && typeof rex === "object" && !Array.isArray(rex) && Object.keys(rex).every((field) => field === "ssh") ? rex.ssh : void 0;
    if (typeof ssh !== "string") throw new Error(`Subagent settings in '${filePath}' have invalid 'machines.${key}.rex'; expected { "ssh": "<ssh target>" }.`);
    entry.rex = { ssh: validateTarget(ssh, key) };
  }
  return entry;
}
function readMachineSettings(cwd, keys) {
  const userPath = path.join(getAgentDir(), "settings.json");
  const projectPath = path.join(getProjectConfigDir(findProjectRootForSettings(cwd)), "settings.json");
  const user = machineSettingsFrom(readJsonObject(userPath), keys, userPath);
  const project = projectPath === userPath ? void 0 : machineSettingsFrom(readJsonObject(projectPath), keys, projectPath);
  if (project?.rex) throw new Error(`Project settings '${projectPath}' set a Rex SSH host in 'machines'. Move the rex entry to your user settings '${userPath}'; only user settings choose which host a task runs on.`);
  if (!user && !project) return void 0;
  return { ...user, ...project };
}
function userRexMachine(machine) {
  const userPath = path.join(getAgentDir(), "settings.json");
  return machineSettingsFrom(readJsonObject(userPath), [machine], userPath)?.rex !== void 0;
}
function findProjectRootForSettings(cwd) {
  let current = path.resolve(cwd);
  while (true) {
    if (fs.existsSync(path.join(getProjectConfigDir(current), "settings.json"))) return current;
    const parent = path.dirname(current);
    if (parent === current) return path.resolve(cwd);
    current = parent;
  }
}
function remoteMachineCwd(stepCwd, root, name) {
  const step = stepCwd?.trim();
  if (step && isRemoteAbsolute(step)) return step;
  if (!root) throw new Error(`No root for ${name} in this repo. Set subagents.machines.${name}.cwd in .pi/settings.json or pass an absolute cwd on that machine.`);
  return step ? path.posix.join(root, step) : root;
}
function resolveHerdrMachinePlacement(input) {
  const catalog = input.catalogJson !== void 0 ? parseMachineCatalog(input.catalogJson) : readHerdrMachineCatalog(input.env ?? process.env, herdrBinFor(input));
  return herdrSavedPlacement(input, catalog);
}
function herdrBinFor(input) {
  return input.herdrBin ?? process.env.HERDR_BIN ?? "herdr";
}
function herdrSavedPlacement(input, catalog) {
  const requested = validateMachineName(input.machine);
  const selected = selectMachine(catalog, requested);
  const name = selected.label ?? selected.id;
  const keys = [.../* @__PURE__ */ new Set([requested, ...selected.label ? [selected.label] : [], selected.id])];
  const settings = input.settings ?? readMachineSettings(input.cwd, keys);
  if (settings?.env && Object.keys(settings.env).length > 0) {
    throw new Error(`Saved-machine environment for '${name}' must be configured remotely. Remove machines.${name}.env and configure the remote Herdr/Pi session instead.`);
  }
  const cwd = remoteMachineCwd(input.stepCwd, settings?.cwd, name);
  return {
    machine: {
      provider: "herdr",
      id: selected.id,
      ...selected.label ? { label: selected.label } : {},
      target: validateTarget(selected.target, requested),
      ...selected.session && selected.session !== "default" ? { session: selected.session } : {},
      cwd: validateRemoteCwd(cwd, requested)
    },
    ...settings?.env ? { env: settings.env } : {}
  };
}
function resolveHerdrLocalPlacement(input) {
  if (process.platform === "win32") throw new Error("Machine 'local' runs the child in a Herdr pane, which is not supported on Windows.");
  const env = input.env, paneId = env.HERDR_PANE_ID.trim(), bin = input.herdrBin ?? env.HERDR_BIN ?? "herdr", notFound = `Machine 'local' needs the Herdr CLI, but '${bin}' was not found on PATH.`;
  let endpoint;
  try {
    endpoint = parseHerdrEndpoint(runLocalHerdr(bin, ["status", "server", "--json"], env, notFound), env.HERDR_SESSION);
  } catch (error) {
    throw new Error(`Machine 'local' could not confirm this pane's Herdr server: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
  let pane;
  try {
    pane = JSON.parse(runLocalHerdr(bin, ["pane", "get", paneId], herdrLocalEnv(endpoint.socket, endpoint.session, env), notFound));
  } catch (error) {
    throw new Error(`Machine 'local' needs this Pi's Herdr pane ${paneId}, but the Herdr server at ${endpoint.socket} did not return it: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
  const result = pane?.result;
  if (result?.type !== "pane_info" || result.pane?.pane_id !== paneId) throw new Error(`The Herdr server at ${endpoint.socket} did not confirm pane ${paneId}.`);
  return { provider: "herdr", id: REX_LOCAL_MACHINE, socket: endpoint.socket, ...endpoint.session ? { session: endpoint.session } : {}, cwd: resolveLocalLaunchCwd(input.cwd, input.stepCwd) };
}
function confirmHerdrCoreParent(env, hcBin, what) {
  const terminal = env.HC_TERMINAL_ID?.trim();
  const socket = env.HC_TERMINAL_SOCKET?.trim();
  if (!terminal || !socket || !path.isAbsolute(socket)) throw new Error(`${what} needs HC_TERMINAL_ID and an absolute HC_TERMINAL_SOCKET from Herdr Core.`);
  const bin = hcBin ?? "hc";
  const result = spawnSync(bin, ["--json", "get", terminal], { env, encoding: "utf-8", maxBuffer: MAX_HERDR_MACHINE_LIST_BYTES, timeout: HERDR_MACHINE_LIST_TIMEOUT_MS, windowsHide: true });
  if (result.error) throw new Error(result.error.code === "ENOENT" ? `${what} needs the Herdr Core CLI, but '${bin}' was not found on PATH.` : `Failed to run hc get ${terminal}: ${result.error.message}`, { cause: result.error });
  if (result.status !== 0) throw new Error(`${what} could not confirm this Pi's Herdr Core terminal ${terminal}: ${(result.stderr || result.stdout).trim().slice(0, 512)}`);
  let found;
  try {
    found = JSON.parse(result.stdout);
  } catch (error) {
    throw new Error(`${what} received malformed terminal data from Herdr Core for ${terminal}.`, { cause: error });
  }
  if (found?.address !== terminal || found?.state !== "live") throw new Error(`Herdr Core did not confirm live parent terminal ${terminal}.`);
  return { socket, parentTerminal: terminal };
}
function resolveHerdrCoreLocalPlacement(input) {
  if (process.platform === "win32") throw new Error("Machine 'local' runs the child in a Herdr Core terminal, which is not supported on Windows.");
  const parent = confirmHerdrCoreParent(input.env, input.hcBin, "Machine 'local'");
  return { provider: "herdr-core", id: REX_LOCAL_MACHINE, ...parent, cwd: resolveLocalLaunchCwd(input.cwd, input.stepCwd) };
}
function parseHerdrCoreMachineCatalog(json) {
  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    throw new Error(`Failed to parse hc machine ls --json: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
  const machines = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed.machines : void 0;
  if (!Array.isArray(machines)) throw new Error("hc machine ls --json returned no machine list.");
  return machines.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const record = entry;
    if (typeof record.id !== "string" || !record.id.trim() || typeof record.name !== "string" || !record.name.trim() || typeof record.target !== "string") return [];
    return [{ id: record.id.trim(), name: record.name.trim(), target: record.target, state: typeof record.state === "string" ? record.state : "unknown", via: record.via === true, temporary: record.temporary === true }];
  });
}
function inHerdrCoreTerminal(env) {
  return Boolean(env.HC_TERMINAL_ID?.trim()) && !(env.HERDR_ENV === "1" && env.HERDR_PANE_ID?.trim());
}
function findHerdrCoreMachine(requested, catalog) {
  const byId = catalog.find((entry) => entry.id === requested);
  if (byId) return byId;
  const named = catalog.filter((entry) => entry.name === requested);
  if (named.length > 1) throw new Error(`Herdr Core machine name '${requested}' is ambiguous; use its machine id.`);
  return named[0];
}
function readHerdrCoreMachineCatalog(requested, env, hcBin) {
  const bin = hcBin ?? "hc", failed = `Machine '${requested}' is not a Herdr saved machine, and pi-subagents could not check whether it is a Herdr Core machine`;
  const result = spawnSync(bin, ["machine", "ls", "--json"], { env, encoding: "utf-8", maxBuffer: MAX_HERDR_MACHINE_LIST_BYTES, timeout: HERDR_MACHINE_LIST_TIMEOUT_MS, windowsHide: true });
  if (result.error) throw new Error(`${failed}: ${result.error.code === "ENOENT" ? `the Herdr Core CLI '${bin}' was not found on PATH` : `hc machine ls failed: ${result.error.message}`}.`, { cause: result.error });
  if (result.status !== 0) throw new Error(`${failed}: hc machine ls exited with code ${result.status}: ${(result.stderr || result.stdout).trim().slice(0, 512)}`);
  try {
    return parseHerdrCoreMachineCatalog(result.stdout);
  } catch (error) {
    throw new Error(`${failed}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}
function readInstalledHerdrCatalog(input, env) {
  if (input.catalogJson !== void 0) return parseMachineCatalog(input.catalogJson);
  try {
    return readHerdrMachineCatalog(env, herdrBinFor(input));
  } catch (error) {
    if (error.cause?.code === "ENOENT") return void 0;
    throw error;
  }
}
function resolveInHerdrCore(input, requested, env) {
  const saved = readInstalledHerdrCatalog(input, env);
  if (saved?.some((entry) => entry.id === requested || entry.label === requested)) return herdrSavedPlacement(input, saved);
  const catalog = readHerdrCoreMachineCatalog(requested, env, input.hcBin);
  const core = findHerdrCoreMachine(requested, catalog);
  if (core) return resolveHerdrCoreRemotePlacement(input, requested, core, env);
  const list = (names) => names.length ? names.join(", ") : "none";
  throw new Error(`Machine '${requested}' was not found. Herdr Core machines (hc machine ls): ${list(catalog.map((entry) => entry.name))}. Herdr saved machines: ${saved ? list(saved.filter((entry) => entry.enabled).map((entry) => entry.label ?? entry.id)) : "none, Herdr is not installed"}.`);
}
function resolveHerdrCoreRemotePlacement(input, requested, selected, env) {
  if (process.platform === "win32") throw new Error(`Machine '${requested}' runs the child in a Herdr Core terminal, which is not supported on Windows.`);
  if (selected.state !== "connected") throw new Error(`Herdr Core machine '${selected.name}' is ${selected.state}, not connected. Run hc machine ls to check it.`);
  if (selected.via) throw new Error(`Herdr Core machine '${selected.name}' is reached through another machine; pi-subagents places children only on machines this core reaches directly.`);
  if (selected.temporary) throw new Error(`Herdr Core machine '${selected.name}' is temporary; add it as a saved machine to place children on it.`);
  const runnerError = input.runner && nativePiOnlyUnsupported(input.runner, requested, "Herdr Core machines run");
  if (runnerError) throw new Error(runnerError);
  const parent = confirmHerdrCoreParent(env, input.hcBin, `Machine '${requested}'`);
  const keys = [.../* @__PURE__ */ new Set([requested, selected.name, selected.id])];
  const settings = input.settings ?? readMachineSettings(input.cwd, keys);
  const cwd = validateRemoteCwd(remoteMachineCwd(input.stepCwd, settings?.cwd, selected.name), requested);
  const machine = { provider: "herdr-core", id: selected.id, on: selected.name, target: validateTarget(selected.target, requested), ...parent, cwd };
  return { machine };
}
function resolveMachinePlacement(input) {
  const requested = validateMachineName(input.machine);
  const settings = input.settings ?? readMachineSettings(input.cwd, [requested]);
  const env = input.env ?? process.env;
  if (requested === REX_LOCAL_MACHINE) {
    if (settings?.rex) throw new Error("Machine 'local' is reserved for this machine; give the Rex SSH host in subagents.machines.local.rex another name.");
    if (env.HERDR_ENV === "1" && env.HERDR_PANE_ID?.trim()) return { machine: resolveHerdrLocalPlacement({ cwd: input.cwd, stepCwd: input.stepCwd, env, herdrBin: input.herdrBin }) };
    if (env.HC_TERMINAL_ID?.trim()) return { machine: resolveHerdrCoreLocalPlacement({ cwd: input.cwd, stepCwd: input.stepCwd, env, hcBin: input.hcBin }) };
    if (env.REX_SESSION?.trim() || env.REX_BLOCK?.trim()) return { machine: resolveRexLocalPlacement({ cwd: input.cwd, stepCwd: input.stepCwd, env }) };
    throw new Error("Machine 'local' opens the child in the terminal this Pi runs in, but this Pi is running in neither Herdr (HERDR_ENV=1 with HERDR_PANE_ID), Herdr Core (HC_TERMINAL_ID), nor Rex (REX_SESSION or REX_BLOCK).");
  }
  if (settings?.rex) return { machine: { provider: "rex", id: requested, target: settings.rex.ssh, cwd: validateRemoteCwd(remoteMachineCwd(input.stepCwd, settings.cwd, requested), requested) } };
  if (inHerdrCoreTerminal(env)) return resolveInHerdrCore(input, requested, env);
  return resolveHerdrMachinePlacement(input);
}
var PLACED_RESTORE_UNSUPPORTED = "Pane-native remote Pi does not support fork, resume, or revival; use fresh context.";
var PLACED_FORK_UNSUPPORTED = "A placed Pi child does not support forked context; use fresh context.";
function formatHerdrMachineRunnerUnsupported(input) {
  if (input.machine === void 0) return void 0;
  const name = input.machine.trim();
  const local = name === REX_LOCAL_MACHINE;
  let rex;
  try {
    rex = local || userRexMachine(name);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  if (rex) {
    const unsupported = nativePiOnlyUnsupported(input, name, local ? "machine 'local' runs" : "Rex supports");
    if (unsupported) return unsupported;
    if (process.platform === "win32") return `Machine '${name}' runs the child in ${local ? "a Herdr, Herdr Core or Rex terminal" : "a Rex pane"}, which is not supported on Windows.`;
    return void 0;
  }
  if (input.runnerType !== void 0 && input.runnerType !== "pi" && input.runnerType !== "external-cli") {
    return `Agent '${input.agentName}' requested machine '${input.machine}', but this runner cannot use pane-native Herdr placement. Use native Pi or a built-in Claude, Codex, or Cursor profile.`;
  }
  if (input.runnerType === "external-cli" && (input.adapter === void 0 || !SUPPORTED_MACHINE_ADAPTERS.has(input.adapter))) {
    return `Agent '${input.agentName}' requested machine '${input.machine}', but generic external-cli commands cannot be remote-wrapped safely. Use claude-code, claude-code-writer, codex-exec, codex-exec-writer, cursor-agent, or cursor-agent-writer.`;
  }
  if (input.worktree === true) return `Agent '${input.agentName}' requested machine '${input.machine}', but managed worktrees are local git operations and cannot be combined with a Herdr saved machine.`;
  if (process.platform === "win32") return "Herdr saved-machine pane transport requires hardened OpenSSH StreamLocal forwarding, which is not supported from a Windows host yet.";
  return void 0;
}

export {
  resolveMachinePlacement,
  PLACED_RESTORE_UNSUPPORTED,
  PLACED_FORK_UNSUPPORTED,
  formatHerdrMachineRunnerUnsupported
};
