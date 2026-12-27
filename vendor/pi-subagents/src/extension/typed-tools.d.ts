import { Type, type TSchema } from "typebox";
import type { AgentToolResult } from "@earendil-works/pi-agent-core";
import type { ExtensionAPI, ExtensionContext, ToolAnnotations, ToolDefinition, ToolExposure, ToolNamespace } from "@earendil-works/pi-coding-agent";
import type { Component } from "@earendil-works/pi-tui";
import { type AuthorityPolicyConfig } from "../policy/authority.ts";
import type { SubagentParamsLike } from "../runs/foreground/subagent-executor.ts";
import type { Details } from "../shared/types.ts";
/**
 * One typed tool in front of the executor. It only builds the flat, action-based request that
 * RPC, slash commands and schedules send too; the executor does the work.
 */
export interface Front {
    name: string;
    description: string;
    parameters: TSchema;
    exposure: ToolExposure;
    namespace?: ToolNamespace;
    annotations?: ToolAnnotations;
    /** Refuses a call in an old shape before Pi validates it, so the model reads what replaced it. */
    prepare?(params: Record<string, unknown>): void;
    /** The flat request; `workflowScript` carries script source past the flattening. */
    call(params: Record<string, unknown>): Record<string, unknown>;
    /** Why a codemode script may not make this call, beyond the refusals every front shares. */
    scriptRefusal?(params: Record<string, unknown>): string | undefined;
    /** Schema of the result scripts receive (`structuredContent`); not part of the model's declaration. */
    outputSchema?: TSchema;
    /** Changes what requests declare while this tool is active; see Pi's `ToolDefinition.prepareLoadout`. */
    prepareLoadout?: ToolDefinition<TSchema, Details>["prepareLoadout"];
    structured?(result: AgentToolResult<Details>): Record<string, unknown>;
    /** Lines an error reply ends with, such as what to do when a launch could not start. */
    errorFacts?(result: AgentToolResult<Details>): string[];
}
type Run = (id: string, request: SubagentParamsLike, nested: boolean, signal: AbortSignal | undefined, onUpdate: ((result: AgentToolResult<Details>) => void) | undefined, ctx: ExtensionContext) => Promise<AgentToolResult<Details>>;
export interface FrontDeps {
    flatten(params: Record<string, unknown>): SubagentParamsLike;
    run: Run;
    authorityPolicy?: AuthorityPolicyConfig;
    /** The result rendering of each tool, by tool name. */
    renderResult?(tool: string, ...args: Parameters<NonNullable<ToolDefinition<TSchema, Details>["renderResult"]>>): Component;
    /** The call row of each tool, by tool name. */
    renderCall?(tool: string, args: Record<string, unknown>, theme: Parameters<NonNullable<ToolDefinition<TSchema, Details>["renderCall"]>>[1]): Component;
    /** Fact lines a successful reply ends with, such as how to continue a finished foreground run. */
    facts?(tool: string, request: SubagentParamsLike, result: AgentToolResult<Details>, ctx: ExtensionContext): string[];
}
export declare const str: (description?: string) => Type.TOptional<Type.TString>;
export declare const strict: (properties: Record<string, TSchema>) => Type.TObject<Record<string, Type.TSchema>>;
export declare const errorResult: (text: string) => AgentToolResult<Details>;
/** `./` before a script path without a directory, so the executor reads it as a file, not a named workflow. */
export declare const scriptPath: (file: string) => string;
/** Registers the fronts; returns their names. */
export declare function registerFronts(pi: ExtensionAPI, fronts: readonly Front[], deps: FrontDeps): string[];
export {};
