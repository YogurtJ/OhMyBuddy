import { loadConfig } from "../../extension/config.js";
export function rewriteFastModeProviderRequest(event, serviceTier) {
    if (!event.payload || typeof event.payload !== "object" || Array.isArray(event.payload))
        return event.payload;
    return { ...event.payload, service_tier: serviceTier };
}
export default function registerSubagentFastModeExtension(pi) {
    const serviceTier = loadConfig().fastServiceTier ?? "priority";
    pi.on("before_provider_request", (event) => rewriteFastModeProviderRequest(event, serviceTier));
}
