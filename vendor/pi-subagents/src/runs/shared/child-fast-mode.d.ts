import type { AgentSession, ModelRuntime } from "@earendil-works/pi-coding-agent";
export declare function installChildFastMode(session: Pick<AgentSession, "agent" | "model">, modelRuntime: Pick<ModelRuntime, "getRegisteredNativeProvider" | "getRegisteredProviderConfig">): void;
/**
 * Explicit `fast: false`: drop a Fast `service_tier` that another payload hook (such as a global
 * Fast extension's `before_provider_request` handler) added. Only Fast-capable adapters are touched,
 * and any other tier is left as is.
 */
export declare function installChildFastOptOut(session: Pick<AgentSession, "agent">): void;
