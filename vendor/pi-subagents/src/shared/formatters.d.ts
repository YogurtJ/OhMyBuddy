import type { Usage, SingleResult, TokenUsage } from "./types.ts";
import type { ChainStep } from "./settings.ts";
export declare function formatTokens(n: number): string;
export declare function formatTokenUsage(usage: Pick<TokenUsage, "total" | "window">, legacyLabel?: string): string;
/**
 * How full a child's context is now, for the parent deciding whether to compact or resume it:
 * `ctx 84k/200k (42%)`, plus the peak when it was noticeably larger (a compaction since).
 * Unlike formatContextUsage, which shows the larger of the two, this reports the current window.
 */
export declare function formatCurrentContextUsage(usage: Pick<TokenUsage, "window" | "windowPeak">, contextLimit: number | undefined): string | undefined;
export declare function formatContextUsage(usage: Pick<TokenUsage, "window" | "windowPeak">, contextLimit: number): string | undefined;
export declare function formatModelThinking(model?: string, thinking?: string): string;
export declare function formatUsage(u: Usage, model?: string): string;
export declare function formatDuration(ms: number): string;
export declare function buildChainSummary(steps: ChainStep[], results: SingleResult[], chainDir: string, status: "completed" | "failed", failedStep?: {
    index: number;
    error: string;
}): string;
export declare function formatToolCall(name: string, args: Record<string, unknown>, expanded?: boolean): string;
/**
 * Shorten a path by replacing home directory with ~
 */
export declare function shortenPath(p: string): string;
