// Built-in catalog retirements reviewed for Pi 1.6.1 and 1.7.0. The caller
// verifies the replacement exists in its own catalog. These are hints only.
const replacements = new Map([
    ['qwen-token-plan-individual/qwen4-max-preview', 'qwen4-max'],
    ['qwen-token-plan-individual-cn/qwen4-max-preview', 'qwen4-max'],
    ['mistral/devstral-medium-latest', 'mistral-medium-latest'],
    ['mistral/mistral-medium-3.5', 'mistral-medium-latest'],
    ['ant-ling/Ring-2.6-1T', 'Ling-3.1-flash'],
    ['cloudflare-workers-ai/@cf/moonshotai/kimi-k2.6', '@cf/zai-org/glm-5.3'],
    ['cloudflare-workers-ai/@cf/moonshotai/kimi-k2.7-code', '@cf/zai-org/glm-5.3'],
    ['cloudflare-ai-gateway/workers-ai/@cf/moonshotai/kimi-k2.6', 'workers-ai/@cf/zai-org/glm-5.3'],
    ['cloudflare-ai-gateway/workers-ai/@cf/moonshotai/kimi-k2.7-code', 'workers-ai/@cf/zai-org/glm-5.3'],
]);

function retiredModelHint(provider, modelId, hasModel) {
    const replacement = replacements.get(`${provider}/${modelId}`);
    return replacement && hasModel(provider, replacement) ? ` Suggested replacement: ${provider}/${replacement}.` : '';
}

module.exports = { retiredModelHint };
