import type { AgentToolResult } from "@earendil-works/pi-agent-core";
import { type BackgroundWorkSnapshot } from "../../api/background-work.ts";
import { type Details, type SubagentState, type Usage } from "../../shared/types.ts";
import { type ChildUsageRecorder } from "../../shared/utils.ts";
export interface SubagentWaitParams {
    /** Optional run id/prefix to wait for. When omitted, waits across every active run in this session. */
    id?: string;
    /** Arm a durable exact-run wake subscription and return immediately. Requires id. */
    nonBlocking?: boolean;
    /**
     * When true, block until EVERY active run in this session (or matching `id`)
     * is terminal. Default false: return when the first tracked run or provider
     * item finishes or needs attention. Ignored when `id` targets a single run.
     */
    all?: boolean;
    timeoutMs?: number;
    /** False keeps a blocking wait open through all attention except supervisor/contact requests, such as idle time, a tool held open, or repeated tool failures. */
    stopOnAttention?: boolean;
}
/** Minimal event-bus surface wait subscribes to (matches pi.events). */
export interface WaitEventBus {
    on(channel: string, handler: (data: unknown) => void): () => void;
}
export interface SubagentWaitDeps {
    state: SubagentState;
    /** Stream live wait status into Pi's pending tool row. */
    onUpdate?: (result: AgentToolResult<Details>) => void;
    asyncDirRoot?: string;
    resultsDir?: string;
    /** Root from the child's validated inherited route, not a tool argument. */
    nestedRootRunId?: string;
    kill?: (pid: number, signal?: NodeJS.Signals | 0) => boolean;
    now?: () => number;
    pollIntervalMs?: number;
    /** Injectable sleep for tests. */
    sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
    /** Internal auto-drain mode waits through needs-attention states. */
    stopOnAttention?: boolean;
    /** Internal auto-drain mode surfaces failed terminal subagent runs as errors. */
    failOnFailedRuns?: boolean;
    /** Internal auto-drain mode surfaces actionable attention as an error. */
    failOnAttention?: boolean;
    /** Records collected children's usage per model in the parent session; auto-drain discards its results and omits it. */
    usageRecorder?: ChildUsageRecorder;
    /** Durable owned supervisor-request barrier used by headless auto-drain. */
    hasPendingSupervisorRequest?: () => boolean;
    /**
     * Child usage earlier wait results already carried, per run id and child position (`<runId>#<index>`), so per-model records can carry each child's own remainder. Pi adds every tool
     * result's usage to the session totals, so a later wait on the same run carries only
     * what its result adds, such as a final result after an interrupt's paused one.
     * Auto-drain omits it: its results never reach the session.
     */
    usageDelivered?: Map<string, Usage>;
    /** Aborted when the user sends a message; the wait then yields without an error. */
    userInputSignal?: AbortSignal;
    /** Arm a durable exact-target wait subscription in a long-lived interactive runtime. */
    subscribe?: (input: {
        targetKind: "async" | "foreground";
        runId: string;
        requestedId: string;
        timeoutMs: number;
    }) => {
        token: string;
        expiresAt: number;
    };
    /** Injectable provider protocol surfaces for deterministic tests. */
    backgroundWork?: {
        snapshot(sessionIds: readonly string[], nowMs: number): BackgroundWorkSnapshot;
        wakeChannels(): readonly string[];
    };
    /**
     * Optional event bus (pi.events). When provided, wait wakes immediately on a
     * subagent completion/control event instead of waiting out the poll interval;
     * the poll then remains as a reconciliation fallback (crashed runners, missed
     * events). Omit in tests that want pure poll behavior.
     */
    events?: WaitEventBus;
}
export declare function backgroundWorkForSession(deps: Pick<SubagentWaitDeps, "state" | "backgroundWork">, nowMs: number): BackgroundWorkSnapshot;
export declare function waitRunScopes(deps: Pick<SubagentWaitDeps, "asyncDirRoot" | "resultsDir" | "nestedRootRunId">): Array<{
    asyncDirRoot: string;
    resultsDir: string;
}>;
/**
 * Block until the targeted async or remembered detached foreground run finishes,
 * the timeout elapses, or the turn is aborted. Resolves with a short
 * human-readable summary either way.
 */
export declare function waitForSubagents(params: SubagentWaitParams, signal: AbortSignal | undefined, deps: SubagentWaitDeps): Promise<AgentToolResult<Details>>;
