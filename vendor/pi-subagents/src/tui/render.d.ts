import type { AgentToolResult } from "@earendil-works/pi-agent-core";
import { type ExtensionContext } from "@earendil-works/pi-coding-agent";
import { type Component } from "@earendil-works/pi-tui";
import { type AsyncJobState, type AsyncJobStep, type AsyncWidgetLayout, type Details, type MainWindowRendererConfig } from "../shared/types.ts";
type Theme = ExtensionContext["ui"]["theme"];
/** What a subagent tool's call row shows after its name: the op of a rare tool, then the field that tells calls apart. */
export declare function subagentToolCallFields(tool: string, args: Record<string, unknown>): string[];
export declare function liveDetailHintText(): string;
/**
 * Truncate a line to maxWidth, preserving ANSI styling through the ellipsis.
 *
 * pi-tui's truncateToWidth adds \x1b[0m before ellipsis which resets all styling,
 * causing background color bleed in the TUI. This implementation tracks active
 * ANSI styles and re-applies them before the ellipsis.
 *
 * Uses Intl.Segmenter for proper Unicode/emoji handling (not char-by-char).
 */
export declare function truncLine(text: string, maxWidth: number): string;
interface LegacyResultAnimationContext {
    state: {
        subagentResultAnimationTimer?: ReturnType<typeof setInterval>;
    };
}
export declare function clearLegacyResultAnimationTimer(context: LegacyResultAnimationContext): void;
export declare function compactTaskText(task: string | undefined, label?: string): string | undefined;
export interface AsyncLaneProjection {
    label?: string;
    role: string;
    phase?: string;
    state: AsyncJobState["status"] | AsyncJobStep["status"];
    gate?: string;
    next?: string;
    output?: string;
    workspace?: string;
    /** The run's cwd is the session's directory, so the row leaves `workspace:` out; set from the full paths, before any display bounding. */
    workspaceIsSessionDir?: true;
    ref: string;
    chips: string[];
}
/** Project already-loaded async status facts into one bounded, render-only lane row. */
export declare function projectAsyncLane(job: AsyncJobState, ...args: [selectedStep?: AsyncJobStep, sessionCwd?: string]): AsyncLaneProjection | undefined;
export declare function widgetRenderKey(job: AsyncJobState, expanded?: boolean): string;
/** A child's task in one line: its label and task, else its session name without the repeated agent name. */
export declare function stepTaskSummary(step: {
    description?: string;
    label?: string;
    sessionName?: string;
}, agentName: string | undefined): string | undefined;
/** Structural identity of the workflow rows that Fleet can cover. */
export declare function inlineWorkflowRenderKey(job: AsyncJobState, children: AsyncJobState[]): string;
/** Presentation-only coverage from the mounted inline Fleet roster, never configuration. */
export declare function setInlineWorkflowCoverage(ui: ExtensionContext["ui"], coverage: ReadonlyMap<string, string>): void;
export declare function buildWidgetLines(jobs: AsyncJobState[], theme: Theme, width?: number, expanded?: boolean, frame?: number, sessionCwd?: string): string[];
/** `fleetCommand`: `/subagents-fleet` is registered (slash commands are enabled). */
export declare function renderWidget(ctx: ExtensionContext, jobs: AsyncJobState[], initiallyCollapsed?: boolean, layout?: AsyncWidgetLayout, fleetCommand?: boolean): void;
export declare function renderSubagentSummary(result: AgentToolResult<Details>, options: {
    isPartial?: boolean;
}, theme: Theme, 
/** Names a management reply after the tool that asked for it. */
tool?: string): Component;
/** Shows the user the facts a launch reply carries after its first text block: one row each folded, in full expanded. */
export declare function withLaunchFacts(base: Component, result: Pick<AgentToolResult<Details>, "content">, expanded: boolean, theme: Theme): Component;
export declare function renderSubagentResult(result: AgentToolResult<Details>, options: {
    expanded: boolean;
}, theme: Theme, frame?: number, rendererConfig?: MainWindowRendererConfig, foregroundDetachShortcut?: string): Component;
export {};
