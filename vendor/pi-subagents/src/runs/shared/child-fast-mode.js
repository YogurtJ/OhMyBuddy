import { loadConfig } from "../../extension/config.js";
import { fastModeUnsupportedError, isFastModeAdapter } from "./child-tool-plan.js";
export function installChildFastMode(session, modelRuntime) {
    const { agent } = session;
    const serviceTier = loadConfig({ strict: true }).fastServiceTier ?? "priority";
    const unsupported = (reason) => fastModeUnsupportedError(reason, serviceTier);
    function assertAdapter(model) {
        if (!model)
            throw unsupported("no resolved model adapter");
        const { api, provider, id } = model;
        if (!isFastModeAdapter(api))
            throw unsupported(`'${provider}/${id}' uses '${api}'`);
        const config = modelRuntime.getRegisteredProviderConfig(provider);
        if (modelRuntime.getRegisteredNativeProvider(provider) || (config?.streamSimple && config.api === api)) {
            throw unsupported(`'${provider}/${id}' uses an unverified custom stream for '${api}'`);
        }
    }
    assertAdapter(session.model);
    const prepareRequest = agent.prepareRequest;
    agent.prepareRequest = async (request, signal) => {
        const prepared = await prepareRequest?.call(agent, request, signal);
        assertAdapter(prepared?.model ?? request.model);
        return prepared ?? undefined;
    };
    const onPayload = agent.onPayload;
    agent.onPayload = async (payload, model) => {
        assertAdapter(model);
        const next = await onPayload?.call(agent, payload, model);
        const body = next === undefined ? payload : next;
        if (!body || typeof body !== "object" || Array.isArray(body))
            throw unsupported("the adapter did not produce an object payload");
        if (Object.hasOwn(body, "service_tier") && body.service_tier !== undefined)
            return body;
        return { ...body, service_tier: serviceTier };
    };
}
const FAST_SERVICE_TIERS = new Set(["priority", "ultrafast"]);
/**
 * Explicit `fast: false`: drop a Fast `service_tier` that another payload hook (such as a global
 * Fast extension's `before_provider_request` handler) added. Only Fast-capable adapters are touched,
 * and any other tier is left as is.
 */
export function installChildFastOptOut(session) {
    const { agent } = session;
    const onPayload = agent.onPayload;
    agent.onPayload = async (payload, model) => {
        const next = await onPayload?.call(agent, payload, model);
        const body = next === undefined ? payload : next;
        if (!model || !isFastModeAdapter(model.api) || !body || typeof body !== "object" || Array.isArray(body))
            return next;
        if (!FAST_SERVICE_TIERS.has(body.service_tier))
            return next;
        const { service_tier: _fastTier, ...rest } = body;
        return rest;
    };
}
