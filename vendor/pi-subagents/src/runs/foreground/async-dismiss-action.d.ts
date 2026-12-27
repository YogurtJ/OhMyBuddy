import type { AgentToolResult } from "@earendil-works/pi-agent-core";
import { type AsyncStatus, type Details, type SubagentState } from "../../shared/types.ts";
export declare function dismissRecoveredWorkflow(state: SubagentState, location: {
    asyncDir: string | null;
    resolvedId?: string;
}): AgentToolResult<Details>;
/** A stopped run, or one whose every child was stopped, cannot be resumed (resolveAsyncResumeTarget), so dismiss offers no resume. */
export declare function stoppedRun(status: AsyncStatus | null | undefined): boolean;
/**
 * `dismiss` on a finished pane-placed child: close the pane it left open. The run and its session are kept, so
 * `resume` continues the child later with its context, in a new pane when the resume names a machine.
 * Undefined when the run has no open placed pane, so other dismiss handling applies.
 */
export declare function dismissPlacedRunPane(state: SubagentState, runId: string, asyncDir: string | null, running?: boolean): Promise<AgentToolResult<Details> | undefined>;
