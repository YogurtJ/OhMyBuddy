import type { SubagentParamsLike } from "../runs/foreground/subagent-executor.ts";
import type { DisabledFeatureSurface } from "../shared/disabled-features.ts";
/**
 * Lowers a typed tool's call into the flat params the executor reads: checks its fields against the
 * flat API's schemas and moves the keys of `options` to the top level.
 */
export declare function flattenSubagentToolOptions(params: Record<string, unknown>, disabled?: DisabledFeatureSurface): SubagentParamsLike;
