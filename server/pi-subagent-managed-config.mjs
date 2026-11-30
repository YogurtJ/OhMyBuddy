// Exact managed-loader redirect. The query identifies the original implementation
// and keeps reads, validation and persistence in the reviewed upstream module.
export * from '../vendor/pi-subagents/src/extension/config.js?upstream';
import { loadConfig as upstreamConfig } from '../vendor/pi-subagents/src/extension/config.js?upstream';

export function loadConfig() {
    const config = upstreamConfig();
    return { ...config, disabledFeatures: [...new Set([...(config.disabledFeatures ?? []), 'session-sharing'])] };
}
