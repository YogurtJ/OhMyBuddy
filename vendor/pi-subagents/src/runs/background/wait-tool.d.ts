import type { AgentToolResult } from "@earendil-works/pi-agent-core";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { Details, SubagentState } from "../../shared/types.ts";
import { type SubagentWaitParams } from "./subagent-wait.ts";
import type { WaitSubscriptionManager } from "./wait-subscriptions.ts";
export type WaitExecute = (params: SubagentWaitParams, signal: AbortSignal | undefined, onUpdate: ((result: AgentToolResult<Details>) => void) | undefined, ctx: ExtensionContext | undefined) => Promise<AgentToolResult<Details>>;
export declare function createWaitExecute(pi: ExtensionAPI, state: SubagentState, subscriptions?: Pick<WaitSubscriptionManager, "arm">, child?: {
    nestedRootRunId?: string;
}, hasPendingSupervisorRequest?: () => boolean): WaitExecute;
