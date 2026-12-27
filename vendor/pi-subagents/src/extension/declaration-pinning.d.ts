import type { ExtensionAPI, ToolDefinition } from "@earendil-works/pi-coding-agent";
import type { TSchema } from "typebox";
/**
 * Register a pi-subagents tool so a session keeps the definition its transcript already declared.
 * Only a session that never declared the tool gets this definition.
 */
export declare function registerPinnedTool<TParams extends TSchema, TDetails>(pi: ExtensionAPI, tool: ToolDefinition<TParams, TDetails>): void;
/**
 * Choose whether this session keeps the pi-subagents definitions its transcript declared (the
 * default) or gets the current ones. Call before registering any pinned tool.
 */
export declare function setDeclarationPinning(pi: ExtensionAPI, pinned: boolean): void;
