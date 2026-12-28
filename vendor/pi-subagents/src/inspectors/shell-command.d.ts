export type ShellFlavor = "auto" | "posix";
export declare function shellFlavorFor(platform: NodeJS.Platform, shell: string | undefined): ShellFlavor;
export declare function formatShellCommand(exe: string, args: readonly string[], platform?: NodeJS.Platform, flavor?: ShellFlavor): string;
