import type { TokenUsage } from "./types.ts";
type RunTokens = number | Pick<TokenUsage, "total"> & Partial<Pick<TokenUsage, "window" | "windowPeak">>;
/**
 * The facts a run surface states, in the one order every surface states them. A surface may know fewer
 * facts; it never reorders or renames the ones it knows.
 */
interface RunFacts {
    turns?: number;
    tools?: number;
    tokens?: RunTokens;
    /** Set when the run's context limit is known, so tokens state as `ctx 84k/200k (42%)`. */
    contextLimit?: number;
    durationMs?: number;
}
/** `5 turns` — for activity lines, which never repeat a header's `⟳` count. */
export declare function formatTurnWords(turns: number): string;
/** `6 tool uses`. */
export declare function formatToolUseStat(count: number): string;
/**
 * `18k token`; `18k window · 1.1k spent` when the window is known; `ctx 84k/200k (42%)` when the
 * context limit is known.
 */
export declare function formatTokenStat(tokens: RunTokens, contextLimit?: number): string | undefined;
/** The canonical segments for a set of facts, in canonical order, with the unset ones left out. */
export declare function runFactParts(facts: RunFacts): string[];
export {};
