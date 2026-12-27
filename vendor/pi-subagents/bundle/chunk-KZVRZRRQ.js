import {
  PI_CODING_AGENT_PACKAGE_ROOT_ENV
} from "./chunk-DSAIDTY3.js";

// src/runs/shared/pi-spawn.ts
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
var PI_CODING_AGENT_PACKAGE = "@earendil-works/pi-coding-agent";
var PI_SUBAGENT_PI_BINARY_ENV = "PI_SUBAGENT_PI_BINARY";
function findPiPackageRootFromEntry(entryPoint) {
  let dir = path.dirname(entryPoint);
  while (dir !== path.dirname(dir)) {
    const packageJsonPath = path.join(dir, "package.json");
    if (fs.existsSync(packageJsonPath)) {
      const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));
      if (pkg.name === PI_CODING_AGENT_PACKAGE) return dir;
    }
    dir = path.dirname(dir);
  }
  return void 0;
}
function resolveInstalledPiPackageRoot() {
  try {
    return findPiPackageRootFromEntry(
      fileURLToPath(import.meta.resolve(PI_CODING_AGENT_PACKAGE))
    );
  } catch {
    return void 0;
  }
}
function resolvePiPackageRoot(entry = process.argv[1]) {
  try {
    return entry ? findPiPackageRootFromEntry(fs.realpathSync(entry)) : void 0;
  } catch {
    return void 0;
  }
}
function resolveHostDependencyPiPackageRoot(entry = process.argv[1]) {
  let canonicalEntry;
  try {
    if (!entry) return void 0;
    canonicalEntry = fs.realpathSync(entry);
  } catch {
    return void 0;
  }
  let dir = path.dirname(canonicalEntry);
  for (; ; ) {
    const root = path.join(dir, "node_modules", PI_CODING_AGENT_PACKAGE);
    try {
      fs.lstatSync(root);
    } catch (error) {
      const code = error.code;
      if (code !== "ENOENT" && code !== "ENOTDIR") throw error;
      const parent = path.dirname(dir);
      if (parent === dir) return void 0;
      dir = parent;
      continue;
    }
    const canonicalRoot = fs.realpathSync(root);
    readPiPackageJson(path.join(canonicalRoot, "package.json"));
    return canonicalRoot;
  }
}
function resolveHostPiPackageRoot(deps = {}) {
  return selectPiPackage(deps)?.root;
}
function isExecutableFile(filePath) {
  if (!fs.statSync(filePath).isFile()) return false;
  if (process.platform !== "win32") fs.accessSync(filePath, fs.constants.X_OK);
  return true;
}
function resolveStandalonePiExecutable(deps = {}) {
  const bunVersion = deps.bunVersion ?? process.versions.bun;
  const entry = deps.argv1 ?? process.argv[1];
  const override = (deps.env ?? process.env)[PI_SUBAGENT_PI_BINARY_ENV]?.trim();
  if (bunVersion && entry && /^(?:\/\$bunfs\/|B:[\\/]~BUN[\\/])/.test(entry)) {
    return override || (deps.execPath ?? process.execPath);
  }
  try {
    const sdk = deps.hostSdk;
    if (typeof sdk?.PI_RUST_VERSION !== "string" || !sdk.PI_RUST_VERSION.trim()) return void 0;
    const dir = sdk.getPackageDir?.();
    const windows = (deps.platform ?? process.platform) === "win32";
    const paths = windows ? path.win32 : path.posix;
    if (typeof dir !== "string" || !paths.isAbsolute(dir)) return void 0;
    const binary = paths.join(dir, windows ? "pi.exe" : "pi");
    if ((deps.isExecutable ?? isExecutableFile)(binary)) return override || binary;
  } catch {
  }
  return void 0;
}
function isNodeScriptPath(filePath) {
  return /\.(?:mjs|cjs|js)$/i.test(filePath);
}
function isRunnableNodeScript(filePath, existsSync2) {
  if (!existsSync2(filePath)) return false;
  return isNodeScriptPath(filePath);
}
function normalizePath(filePath) {
  return path.isAbsolute(filePath) ? filePath : path.resolve(filePath);
}
function isStandalonePiExecutable(execPath) {
  const executableName = execPath.split(/[\\/]/).pop();
  return /^pi(?:\.exe)?$/i.test(executableName ?? "");
}
function readPiPackageJson(packageJsonPath, readFileSync2 = (filePath, encoding) => fs.readFileSync(filePath, encoding)) {
  const source = readFileSync2(packageJsonPath, "utf-8");
  let pkg;
  try {
    pkg = JSON.parse(source);
  } catch (error) {
    throw new Error(`invalid host SDK manifest at ${packageJsonPath}: malformed JSON`, { cause: error });
  }
  if (!pkg || typeof pkg !== "object" || Array.isArray(pkg)) {
    throw new Error(`invalid host SDK manifest at ${packageJsonPath}: expected a JSON object`);
  }
  if (pkg.name !== PI_CODING_AGENT_PACKAGE) {
    throw new Error(`invalid host SDK manifest at ${packageJsonPath}: expected "${PI_CODING_AGENT_PACKAGE}"`);
  }
  return pkg;
}
function selectPiPackage(deps) {
  const existsSync2 = deps.existsSync ?? fs.existsSync;
  const realpathSync2 = deps.realpathSync ?? fs.realpathSync;
  const argv1 = deps.argv1 ?? process.argv[1];
  const env = deps.env ?? process.env;
  if (argv1) {
    const argvPath = normalizePath(argv1);
    if (isRunnableNodeScript(argvPath, existsSync2)) {
      try {
        const canonicalArgvPath = realpathSync2(argvPath);
        const root2 = isRunnableNodeScript(canonicalArgvPath, existsSync2) ? findPiPackageRootFromEntry(canonicalArgvPath) : void 0;
        if (root2) return { root: root2, cliScript: canonicalArgvPath };
      } catch {
      }
    }
  }
  const root = (deps.piPackageRoot?.trim() || void 0) ?? (env[PI_CODING_AGENT_PACKAGE_ROOT_ENV]?.trim() || void 0) ?? resolvePiPackageRoot(argv1) ?? resolveHostDependencyPiPackageRoot(argv1);
  if (root) return { root, packageJson: readPiPackageJson(path.join(root, "package.json"), deps.readFileSync), authoritative: true };
  const packageJsonCandidates = [];
  if (deps.resolvePackageJson) packageJsonCandidates.push(deps.resolvePackageJson);
  packageJsonCandidates.push(() => {
    const packageRoot = deps.resolvePackageEntry ? findPiPackageRootFromEntry(deps.resolvePackageEntry()) : resolveInstalledPiPackageRoot();
    return packageRoot ? path.join(packageRoot, "package.json") : void 0;
  });
  for (const candidatePackageJson of packageJsonCandidates) {
    try {
      const packageJsonPath = candidatePackageJson();
      if (!packageJsonPath) continue;
      return { root: path.dirname(packageJsonPath), packageJson: readPiPackageJson(packageJsonPath, deps.readFileSync), authoritative: false };
    } catch {
    }
  }
  return void 0;
}
function resolvePiCliScript(deps = {}) {
  const selection = selectPiPackage(deps);
  if (!selection) return void 0;
  if ("cliScript" in selection) return selection.cliScript;
  const binField = selection.packageJson.bin;
  const binPath = typeof binField === "string" ? binField : binField?.pi ?? Object.values(binField ?? {})[0];
  const cli = binPath ? path.resolve(selection.root, binPath) : void 0;
  if (cli && isRunnableNodeScript(cli, deps.existsSync ?? fs.existsSync)) return cli;
  if (selection.authoritative) throw new Error(`Selected Pi package at ${selection.root} has no runnable CLI script`);
  return void 0;
}
function getPiSpawnCommand(args, deps = {}) {
  const platform = deps.platform ?? process.platform;
  const env = deps.env ?? process.env;
  const piBinary = env[PI_SUBAGENT_PI_BINARY_ENV]?.trim();
  if (piBinary) {
    if (platform === "win32" && isNodeScriptPath(piBinary)) {
      return {
        command: deps.execPath ?? process.execPath,
        args: [piBinary, ...args]
      };
    }
    return { command: piBinary, args };
  }
  const execPath = deps.execPath ?? process.execPath;
  if (isStandalonePiExecutable(execPath)) {
    return { command: execPath, args };
  }
  const piCliPath = resolvePiCliScript(deps);
  if (piCliPath) {
    return {
      command: execPath,
      args: [piCliPath, ...args]
    };
  }
  if (platform === "win32") {
    throw new Error(
      `Could not resolve the Pi CLI on Windows. Set ${PI_SUBAGENT_PI_BINARY_ENV} or ensure ${PI_CODING_AGENT_PACKAGE} is installed.`
    );
  }
  return { command: "pi", args };
}

export {
  PI_CODING_AGENT_PACKAGE,
  resolveHostPiPackageRoot,
  resolveStandalonePiExecutable,
  getPiSpawnCommand
};
