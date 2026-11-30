// src/inspectors/shell-command.ts
function shellQuote(value, platform) {
  if (platform === "win32") return `"${value.replaceAll('"', '\\"')}"`;
  return `'${value.replaceAll("'", "'\\''")}'`;
}
function isBareExecutable(value) {
  return /^[\w./@:-]+$/.test(value);
}
function formatShellCommand(exe, args, platform = process.platform, flavor = "auto") {
  const posix = flavor === "posix" || flavor === "auto" && platform !== "win32";
  const quotePlatform = posix ? "linux" : platform;
  const quotedArgs = args.map((arg) => shellQuote(arg, quotePlatform));
  if (!posix) return `& ${[shellQuote(exe, quotePlatform), ...quotedArgs].join(" ")}`;
  const invocation = isBareExecutable(exe) ? exe : `sh -c 'exec "$0" "$@"' ${shellQuote(exe, quotePlatform)}`;
  return [invocation, ...quotedArgs].join(" ");
}

export {
  formatShellCommand
};
