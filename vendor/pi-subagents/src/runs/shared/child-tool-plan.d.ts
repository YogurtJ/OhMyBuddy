import { type McpRuntimeSnapshotHost, type ResolvedMcpDirectToolSelection } from "./mcp-direct-tool-allowlist.ts";
import { type FastServiceTier, type JsonSchemaObject, type LaunchResolvedChildExtensions } from "../../shared/types.ts";
import { type ModelInfo } from "../../shared/model-info.ts";
import type { PermissionRules } from "./permissions.ts";
import { type RequiredChildExtensionSnapshot } from "../../shared/required-child-extensions.ts";
import { type ResolvedSubagentCapabilityCeiling, type SubagentCapabilityAudit } from "./capability-ceiling.ts";
/** True for the extension files pi-subagents itself installs in child sessions. */
export declare function isSubagentRuntimeExtensionPath(extensionPath: string): boolean;
export declare function deriveForkPromptCacheKey(parentSessionId: string | undefined): string | undefined;
export declare function supervisorChannelDir(runId: string, agent: string, childIndex: number): string;
export declare function applyThinkingSuffix(model: string | undefined, thinking: string | false | undefined, replaceExisting?: boolean): string | undefined;
export declare function fastModeUnsupportedError(reason: string, serviceTier?: FastServiceTier): Error;
export declare function isFastModeAdapter(api: string): boolean;
export interface ResolvePiLaunchToolPlanInput {
    tools?: string[];
    excludeTools?: string[];
    allowNestedSubagents?: boolean;
    extensions?: string[];
    subagentOnlyExtensions?: string[];
    requiredExtensions?: RequiredChildExtensionSnapshot;
    mcpDirectTools?: string[];
    cwd?: string;
    requireReadTool?: boolean;
    structuredOutput?: boolean | {
        schema: JsonSchemaObject;
        schemaPath: string;
        outputPath: string;
    };
    fast?: boolean;
    modelInfo?: Pick<ModelInfo, "fullId" | "api">;
    capabilityCeiling?: ResolvedSubagentCapabilityCeiling;
    inheritedCapabilityCeiling?: ResolvedSubagentCapabilityCeiling;
    agentName?: string;
    permissionRules?: PermissionRules;
    runtimeSnapshotHost?: McpRuntimeSnapshotHost;
    /** The parent's built-in MCP selections; the background runner has no host to resolve selectors against. */
    builtinMcpTools?: ResolvedMcpDirectToolSelection[];
}
export interface PiLaunchToolPlan {
    capabilityCeiling?: ResolvedSubagentCapabilityCeiling;
    requestedBuiltinTools: string[];
    declaredBuiltinTools: string[];
    excludeTools: string[];
    toolExtensionPaths: string[];
    resolvedMcpSelections: ResolvedMcpDirectToolSelection[];
    effectiveMcpSelections: ResolvedMcpDirectToolSelection[];
    effectiveMcpTools: string[];
    /** Effective selections granted from Pi's built-in MCP; undefined when the selectors did not resolve against it. */
    builtinMcpTools?: ResolvedMcpDirectToolSelection[];
    explicitToolAllowlist: boolean;
    internalTools: string[];
    effectiveToolAllowlist: string[];
    requiredChildTools: string[];
    fanoutAuthorized: boolean;
    runtimeExtensions: string[];
    configuredExtensions: string[];
    requiredExtensions: RequiredChildExtensionSnapshot;
    extensionArgs: string[];
    disableAmbientExtensions: boolean;
    capabilityAudit?: SubagentCapabilityAudit;
}
/**
 * Children are pi sessions inside the parent or the runner process; a spawned
 * `pi` received extra MCP server definitions as a CLI argument, but a session
 * has no such input. Selecting a server that exists only in pi-mcp-adapter's
 * runtime snapshot therefore cannot work and fails the launch.
 */
export declare function formatRuntimeSnapshotMcpServersError(agentName: string | undefined, serverNames: readonly string[]): string;
/**
 * A child's `tools` list is a complete allowlist. Read as names, Pi's modifier
 * entries would become required tools no child has, or mix with the names the
 * plan adds into a list Pi rejects. The modifier rule is Pi's `isToolModifier`:
 * a `+name` or `-name` entry edits Pi's default tool selection.
 */
export declare function assertNoToolModifierEntries(agentName: string | undefined, tools: readonly string[]): void;
export declare function projectLaunchResolvedChildExtensions(toolPlan: Pick<PiLaunchToolPlan, "runtimeExtensions" | "configuredExtensions" | "requiredExtensions" | "extensionArgs" | "disableAmbientExtensions">): LaunchResolvedChildExtensions;
/**
 * Returns the absolute path to the extension's main module, or undefined
 * when the package is not installed. Callers can check `autoInject` config
 * to decide whether to include it in child sessions.
 */
export declare function resolvePermissionSystemExtension(): string | undefined;
export declare function resolvePiLaunchToolPlan(input: ResolvePiLaunchToolPlanInput): PiLaunchToolPlan;
