import type { AgentToolResult } from "@earendil-works/pi-agent-core";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { AgentConfig } from "../agents/agents.ts";
import type { SubagentParamsLike } from "../runs/foreground/subagent-executor.ts";
import type { DisabledFeatureSurface } from "../shared/disabled-features.ts";
import type { Details } from "../shared/types.ts";
import { type Front } from "./typed-tools.ts";
/**
 * The subagent tools a codemode script calls in place of the model: the declared ones of the nine but
 * `subagent` and `subagent_wait`, which scripts cannot call. None unless codemode and `subagent` are
 * declared. The rarely used tools are not among them: scripts refuse `subagent_refine` and the actions
 * the user has to confirm, so the model keeps tool_search and its direct calls to reach those.
 */
export declare function scriptOnlyTools(declared: readonly string[]): string[];
/** How every version of the hint ends; a declared `subagent_wait` ending with it shows the session left the other tools out. */
export declare const SCRIPT_ONLY_HINT_END = "describeTool(name) shows a tool's fields, searchTools finds one by task (\"schedule\").";
/**
 * Leaves the `scriptOnlyTools` declarations out of a session's requests when codemode is active at
 * its first request, and ends `subagent_wait`'s description with the hint meanwhile. The choice holds
 * for the session: codemode turning on later keeps every tool declared, since leaving them out then
 * would re-send the conversation without its prompt cache. A reloaded or resumed session keeps the
 * choice its transcript shows. Without codemode declared, nothing is left out, since nothing else
 * could reach them.
 */
export declare function scriptOnlyLoadout(pi: ExtensionAPI): NonNullable<Front["prepareLoadout"]>;
export interface CoreToolOptions {
    disabled?: DisabledFeatureSurface;
    /** Whether this session has the rare tools (subagent_schedule and the rest); children have none. */
    rareTools?: boolean;
    /** Changes what requests declare while `subagent` is active (`scriptOnlyLoadout`). */
    prepareLoadout?: Front["prepareLoadout"];
}
/** The one tool a child that cannot launch runs gets: waiting for its own background work. */
export declare const WAIT_FRONT: Front;
/** The nine tools, without subagent_workflow when workflow scripts are disabled. */
export declare function coreFronts(options?: CoreToolOptions): Front[];
/** What the session knows about a launch that its reply should say. */
export interface LaunchFacts {
    liveRunsInCwd?: {
        cwd: string;
        runs: Array<{
            label: string;
            id: string;
        }>;
    };
    cappedWriter?: string;
    /** A reviewer launched with this chat; see `forkedReviewer`. */
    forkedReviewer?: string;
    child?: boolean;
    fork?: {
        sessionBytes: number;
        folder: string;
        freeBytes?: number;
    };
}
export declare const CHILD_LAUNCH_FACT = "Its result does not wake you: collect it with subagent_wait before you finish.";
type AgentRole = Pick<AgentConfig, "name" | "acceptanceRole" | "defaultContext">;
/** An agent a launch starts, with the `cwd` and `agentScope` of a `tasks` item that has its own. */
export interface LaunchedAgent {
    name: string;
    cwd?: string;
    agentScope?: unknown;
}
/**
 * The first launched agent that reviews, when the call itself asked for `context: "fork"`. A config that
 * forks every child is the user's choice and gets no warning. A reviewer declares `acceptanceRole: read-only`
 * and does not ask for a fork itself (`defaultContext: fork`, as `oracle` does). `find` returns the agent the
 * launch ran.
 */
export declare function forkedReviewer(request: SubagentParamsLike, find: (launched: LaunchedAgent) => AgentRole | undefined): string | undefined;
/** The fact lines a `subagent` launch reply ends with. */
export declare function launchFacts(result: AgentToolResult<Details>, facts: LaunchFacts): string[];
export {};
