'use strict';

// Pi 1.11 KnownImageApi / KnownClassifierApi. Keep the editor narrower than
// extension-defined protocols; an unrecognized protocol can still be listed.
const PROTOCOLS = Object.freeze({
    image: ['openrouter-images', 'openrouter-chat-images', 'pi-image'],
    classifier: ['typesafe-system-one', 'cloudflare-workers-ai-system-one', 'llama-cpp-classify', 'openai-decisions', 'pi-decision']
});
const overridesKey = type => `${type}ModelOverrides`;
const conflict = () => Object.assign(new Error('模型配置已变化，请刷新后再保存'), { statusCode: 409 });
const invalid = () => new Error('图片或决策模型参数无效');
const own = (object, key) => object && Object.hasOwn(object, key) ? object[key] : undefined;
const matching = (provider, type, id) => (provider?.models || []).filter(m => m.type === type && m.id === id);
const modalities = values => (values || []).filter(value => ['text', 'image', 'audio'].includes(value));

function checkType(type) {
    if (typeof type !== 'string' || !Object.hasOwn(PROTOCOLS, type)) throw invalid();
}

// Do not serialize SDK objects, base URLs, request headers, credentials, or
// extensions' fields. This is a declaration catalog, not a connection test.
function catalog(runtime, providers, type, revision, canAdd) {
    const local = new Map();
    for (const [provider, config] of Object.entries(providers)) {
        const counts = new Map();
        for (const m of config.models || []) if (m.type === type) counts.set(m.id, (counts.get(m.id) || 0) + 1);
        local.set(provider, counts);
    }
    const models = runtime.getModelsOfType(type).map(model => {
        const provider = own(providers, model.provider);
        const count = local.get(model.provider)?.get(model.id) ?? 0;
        const override = own(provider?.[overridesKey(type)], model.id);
        return {
            provider: model.provider, id: model.id, name: model.name || model.id, api: model.api,
            input: modalities(model.input),
            ...(type === 'image' ? { output: modalities(model.output) } : { contextWindow: model.contextWindow }),
            custom: count > 0, duplicate: count > 1,
            nameOverride: Boolean(override?.name),
            editable: count === 1 && PROTOCOLS[type].includes(model.api)
        };
    });
    return { type, revision, models, apis: PROTOCOLS[type],
        addProviders: Object.keys(providers).filter(id => canAdd(id, providers[id])) };
}

function validateFields(input, type, operation) {
    const fields = ['type', 'provider', 'modelId', 'expectedRevision', 'operation'];
    if (operation === 'create') fields.push('newProviderUrl');
    if (operation === 'rename') fields.push('name');
    if (operation === 'create' || operation === 'edit') {
        fields.push('name', 'api', 'imageInput', type === 'image' ? 'textOutput' : 'contextWindow');
        if (!PROTOCOLS[type].includes(input.api) || typeof input.imageInput !== 'boolean') throw invalid();
        if (type === 'image' ? typeof input.textOutput !== 'boolean'
            : !Number.isSafeInteger(input.contextWindow) || input.contextWindow < 1) throw invalid();
    }
    if (fields.includes('name') && (typeof input.name !== 'string' || !input.name.trim()
        || input.name.length > 200 || /[\u0000-\u001f\u007f]/.test(input.name))) throw invalid();
    if (Object.keys(input).some(key => !fields.includes(key))) throw invalid();
}

// Deleting the last model or override must not leave a provider rejected by
// Pi's composer. Never discard unrelated metadata to achieve that.
function prune(providers, id) {
    const provider = providers[id];
    if (provider.models?.length || provider.apiKey || provider.baseUrl || provider.headers || provider.compat
        || provider.oauth || provider.authHeader !== undefined || ['modelOverrides', 'imageModelOverrides', 'classifierModelOverrides']
            .some(key => Object.keys(provider[key] || {}).length)) return;
    if (Object.keys(provider).some(key => key !== 'models')) throw new Error('请先在 models.json 中核对服务商的其余配置');
    delete providers[id];
}

function toggle(values, option, enabled) {
    if (values.includes(option) === enabled) return values;
    return enabled ? [...values, option] : values.filter(v => v !== option);
}

async function change(runtime, providers, input, canAdd, cleanUrl) {
    const { type, provider: id, modelId, operation } = input;
    validateFields(input, type, operation);
    let provider = own(providers, id);
    if (Object.hasOwn(input, 'newProviderUrl')) {
        if (typeof input.newProviderUrl !== 'string') throw invalid();
        const baseUrl = cleanUrl(input.newProviderUrl);
        // Never redirect existing credentials, even when a provider is absent
        // from models.json but retained in Pi's credential store.
        if (provider || runtime.getProvider(id) || Object.hasOwn(Object.prototype, id)
            || (await runtime.listCredentials({ signal: AbortSignal.timeout(10000) })).some(item => item.providerId === id)) {
            throw Object.assign(new Error('服务商 ID 已被使用，请换一个'), { statusCode: 409 });
        }
        provider = providers[id] = { baseUrl, models: [] };
    }
    const matches = matching(provider, type, modelId);
    if (matches.length > 1) throw conflict();
    const local = matches[0];
    const model = runtime.getModelOfType(type, id, modelId);
    const key = overridesKey(type);
    const override = own(provider?.[key], modelId);
    if (operation === 'create') {
        if (local || model || override) throw Object.assign(new Error('该类型和 ID 已有模型或覆盖项，请核对 models.json'), { statusCode: 409 });
        if (!canAdd(id, provider)) throw new Error('请先配置服务商的 API 地址');
        (provider.models ||= []).push({ type, id: modelId, name: input.name.trim(), api: input.api,
            input: input.imageInput ? ['text', 'image'] : ['text'],
            ...(type === 'image' ? { output: input.textOutput ? ['image', 'text'] : ['image'] } : { contextWindow: input.contextWindow }) });
        return;
    }
    if (!model) throw conflict();
    if (operation === 'remove' && local) {
        provider.models.splice(provider.models.indexOf(local), 1);
        prune(providers, id);
        return;
    }
    if (operation === 'edit' && local && PROTOCOLS[type].includes(model.api)) {
        // Keep an inherited API inherited. An explicit override wins in Pi;
        // update just the winning field and preserve all unrelated settings.
        if (model.api !== input.api) local.api = input.api;
        const assign = (field, value) => {
            if (value !== model[field]) (override && Object.hasOwn(override, field) ? override : local)[field] = value;
        };
        assign('name', input.name.trim());
        const nextInput = toggle(model.input, 'image', input.imageInput);
        if (!nextInput.length) throw invalid();
        assign('input', nextInput);
        if (type === 'image') assign('output', toggle(model.output, 'text', input.textOutput));
        else assign('contextWindow', input.contextWindow);
        return;
    }
    if (operation === 'rename' && !local) {
        const config = provider || (providers[id] = {});
        (config[key] ||= {})[modelId] = { ...override, name: input.name.trim() };
        return;
    }
    if (operation === 'resetName' && !local && override?.name) {
        delete override.name;
        if (!Object.keys(override).length) delete provider[key][modelId];
        if (!Object.keys(provider[key]).length) delete provider[key];
        prune(providers, id);
        return;
    }
    throw invalid();
}

module.exports = { checkType, catalog, change };
