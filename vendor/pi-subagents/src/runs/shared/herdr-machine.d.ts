import type { ExternalProcessStatus, HerdrMachineReference, PlacementMachineReference } from "../../shared/types.ts";
import type { runExternalCli } from "./external-cli-runner.ts";
export { shellQuoteRemote as shellQuote } from "./herdr-connection.ts";
type RunExternalCliInput = Parameters<typeof runExternalCli>[0];
interface MachineSettingsEntry {
    cwd?: string;
    env?: Record<string, string>;
    /** User settings only: run this machine's children in Rex panes reached over SSH at `ssh`. */
    rex?: {
        ssh: string;
    };
}
export interface ResolveHerdrMachinePlacementInput {
    /** Profile id or label as typed by the operator. */
    machine: string;
    /** Local directory whose project settings hold `subagents.machines`. */
    cwd: string;
    /** Launch cwd: absolute or `~` paths are remote paths as given; relative paths join the configured machine root. */
    stepCwd?: string;
    env?: NodeJS.ProcessEnv;
    /** Test seam: catalog JSON instead of spawning `herdr machine list --json`. */
    catalogJson?: string;
    /** Test seam: settings entry instead of reading settings files. */
    settings?: MachineSettingsEntry;
    herdrBin?: string;
    hcBin?: string;
    /** The launching agent's runner, checked against a Herdr Core machine once resolution has found one. */
    runner?: HerdrCoreRunnerCheck;
}
interface HerdrCoreRunnerCheck {
    agentName: string;
    runnerType?: string;
    worktree?: boolean;
}
export interface HerdrMachinePlacement extends MachinePlacement {
    machine: HerdrMachineReference;
}
/** A resolved `machine` value: a Herdr saved machine, a Rex SSH host, or the reserved `local` (a child of the Herdr, Herdr Core or Rex terminal this Pi runs in). */
export interface MachinePlacement {
    machine: PlacementMachineReference;
    /** Opt-in `subagents.machines.<name>.env`, exported in front of the remote command. */
    env?: Record<string, string>;
}
export interface PreparedHerdrMachineExternalCliRun {
    input: RunExternalCliInput;
    decorateProcess(process: ExternalProcessStatus): ExternalProcessStatus;
}
export declare function resolveHerdrMachinePlacement(input: ResolveHerdrMachinePlacementInput): HerdrMachinePlacement;
interface HerdrCoreMachineCatalogEntry {
    id: string;
    name: string;
    target: string;
    state: string;
    via: boolean;
    temporary: boolean;
}
/** `hc machine ls --json`: `{ machines: [...] }`. Entries without an id, name and target are dropped. */
export declare function parseHerdrCoreMachineCatalog(json: string): HerdrCoreMachineCatalogEntry[];
/** `local` resolves to a child of the terminal this Pi runs in (a new tab in Herdr or Rex, a headless terminal in Herdr Core); a name with a `rex` entry in user settings to a Rex pane on that SSH host; any other value to a Herdr saved machine, or, inside Herdr Core, to a Herdr Core machine when Herdr does not list it. */
export declare function resolveMachinePlacement(input: ResolveHerdrMachinePlacementInput): MachinePlacement;
/** A placed Pi keeps its transcript on the pane's machine, so it can't start from a local one. */
export declare const PLACED_RESTORE_UNSUPPORTED = "Pane-native remote Pi does not support fork, resume, or revival; use fresh context.";
/** A pane on this machine reopens only its own saved session (a resume), never a fork's branched transcript. */
export declare const PLACED_FORK_UNSUPPORTED = "A placed Pi child does not support forked context; use fresh context.";
export declare function formatHerdrMachineRunnerUnsupported(input: {
    machine?: string;
    agentName: string;
    runnerType?: string;
    adapter?: string;
    worktree?: boolean;
}): string | undefined;
/** Legacy local-child SSH wrapping is intentionally unavailable after the pane-native cut-over. */
export declare function prepareHerdrMachineExternalCliRun(input: RunExternalCliInput, placement: HerdrMachinePlacement | undefined, _options: {
    localCwd: string;
}): PreparedHerdrMachineExternalCliRun;
/** One-line operator hint for a predictable remote failure, matched against error text and the stderr tail. */
export declare function formatHerdrMachineHint(machine: HerdrMachineReference, text: string): string | undefined;
