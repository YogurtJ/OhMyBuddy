'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-typed-')));
process.env.PI_CODING_AGENT_DIR = root;
process.env.PI_OFFLINE = '1';
const { PiSettingsService } = require('../server/pi-settings-service');
const { mountSettingsRoutes } = require('../server/routes/settings');
const file = path.join(root, 'models.json');
const read = () => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = data => fs.writeFileSync(file, JSON.stringify(data));
const modelId = 'same/id';
const sample = () => ({ extra: { retain: true }, providers: { fixture: {
    api: 'openai-completions', baseUrl: 'http://127.0.0.1:65530/v1', apiKey: 'never-show-key', headers: { test: 'never-show-header' },
    models: [{ id: modelId, name: 'Chat' }], modelOverrides: { [modelId]: { name: 'Chat override' } }
} } });
const image = { operation: 'create', provider: 'fixture', type: 'image', modelId, name: 'Photo', api: 'openrouter-images', imageInput: true, textOutput: false };
const classifier = { operation: 'create', provider: 'fixture', type: 'classifier', modelId, name: 'Judge', api: 'typesafe-system-one', imageInput: false, contextWindow: 32768 };
const service = new PiSettingsService({ cwd: root });
const list = type => service.getTypedModels(type);
const save = async input => service.saveTypedModel({ expectedRevision: (await list(input.type)).revision, ...input });
const row = data => data.models.find(m => m.provider === 'fixture' && m.id === modelId);
test.beforeEach(() => write(sample()));
test.after(async () => { await service.dispose(); fs.rmSync(root, { recursive: true, force: true }); });

test('Pi typed REST catalog is local, redacted and revision-bound; same ID can coexist across types', async t => {
    const app = express(); app.use(express.json());
    mountSettingsRoutes(app, { settingsService: service });
    const server = app.listen(0, '127.0.0.1');
    await require('node:events').once(server, 'listening');
    t.after(() => server.close());
    const url = `http://127.0.0.1:${server.address().port}/settings/models/typed`;
    const get = async type => {
        const res = await fetch(url + '?type=' + type);
        assert.equal(res.status, 200); assert.equal(res.headers.get('cache-control'), 'no-store');
        const text = await res.text(); assert.doesNotMatch(text, /never-show|127\.0\.0\.1|baseUrl|headers|apiKey/);
        return JSON.parse(text);
    };
    const put = body => fetch(url, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal((await fetch(url + '?type=chat')).status, 400);
    const initial = await get('image');
    assert.deepEqual(initial.addProviders, ['fixture']);
    assert.ok(initial.apis.includes('openrouter-chat-images'));
    assert.equal((await put({ ...image, expectedRevision: initial.revision })).status, 200);
    assert.equal((await put({ ...classifier, expectedRevision: initial.revision })).status, 409);
    assert.equal((await put({ ...classifier, expectedRevision: (await get('classifier')).revision })).status, 200);
    assert.equal(row(await get('classifier')).contextWindow, 32768);
    assert.deepEqual(row(await get('image')).output, ['image']);
    assert.deepEqual((await service.listCustomProviders())[0].models.map(m => m.name), ['Chat override']);
    assert.equal((await put({ ...image, expectedRevision: (await get('image')).revision })).status, 409);
});

test('edits win over typed overrides without dropping private or future fields, and removal targets one definition', async () => {
    const data = sample(), p = data.providers.fixture;
    p.models.push({ type: 'image', id: modelId, api: image.api, headers: { hidden: 'never-show' }, future: 42 });
    p.imageModelOverrides = { [modelId]: { name: 'Override', input: ['text'], extra: 1 } };
    p.classifierModelOverrides = { other: { name: 'Other' } };
    write(data);
    await save(classifier);
    await save({ ...image, operation: 'edit', name: 'Edited', api: 'openrouter-chat-images', textOutput: true });
    await save({ ...classifier, operation: 'edit', contextWindow: 2048, imageInput: true });
    const result = row(await list('image'));
    assert.equal(result.name, 'Edited'); assert.equal(result.api, 'openrouter-chat-images');
    assert.ok(result.input.includes('image')); assert.ok(result.output.includes('text'));
    assert.equal(row(await list('classifier')).contextWindow, 2048);
    const saved = read().providers.fixture;
    assert.equal(saved.models[1].future, 42); assert.deepEqual(saved.models[1].headers, p.models[1].headers);
    assert.equal(saved.imageModelOverrides[modelId].extra, 1);
    await save({ type: 'image', provider: 'fixture', modelId, operation: 'remove' });
    saved.models.splice(1, 1);
    assert.deepEqual(read(), { ...data, providers: { fixture: saved } });
    assert.equal(row(await list('image')), undefined);
    assert.equal(row(await list('classifier')).name, 'Judge');
});

test('a dedicated provider needs no chat model, cannot take over a known endpoint or reuse a stored credential', async () => {
    const newProviderUrl = 'https://images.invalid/v1';
    for (const provider of ['fixture', 'openrouter']) {
        await assert.rejects(save({ ...image, provider, newProviderUrl }), { statusCode: 409 });
    }
    await assert.rejects(save({ ...image, provider: 'photo', newProviderUrl: 'https://example.invalid/?key=bad' }));
    assert.deepEqual(read(), sample());
    await save({ ...image, provider: 'photo', newProviderUrl });
    const entry = read().providers.photo;
    assert.equal(entry.api, undefined); assert.equal(entry.baseUrl, newProviderUrl);
    await assert.rejects(service.addCustomModels('photo', { models: [{ id: 'invalid' }] }), /聊天协议/);
    await assert.rejects(service.upsertCustomModel('photo', { id: 'invalid' }), /聊天协议/);
    await assert.rejects(service.upsertCustomModel('fixture', { id: 'invalid', type: 'classifier' }), /非聊天模型/);
    const snapshot = await service.getModelSnapshot();
    assert.equal(snapshot.typedModels, true);
    assert.equal(snapshot.models.some(m => m.provider === 'photo'), false);
    assert.equal(snapshot.providers.find(p => p.id === 'photo').authMethods.apiKeyLogin, true);
    await service.upsertCustomProvider({ id: 'photo', name: 'Only photos', api: '', baseUrl: newProviderUrl });
    assert.deepEqual(read().providers.photo.models, entry.models);
    assert.equal(read().providers.photo.api, undefined);
    await service.saveApiKey('photo', 'synthetic-for-local-test');
    write(sample()); // The external config was removed, not its stored credential.
    try { await assert.rejects(save({ ...image, provider: 'photo', newProviderUrl }), { statusCode: 409 }); }
    finally { write({ ...sample(), providers: { photo: entry } }); await service.logout('photo'); }
});

test('built-in display names use the correct override map, never change a built-in endpoint or create a chat row', async () => {
    for (const type of ['image', 'classifier']) {
        const builtin = (await list(type)).models.find(m => !m.custom);
        const ref = { type, provider: builtin.provider, modelId: builtin.id };
        await save({ ...ref, operation: 'rename', name: 'Renamed' });
        assert.deepEqual(read().providers[ref.provider], { [`${type}ModelOverrides`]: { [ref.modelId]: { name: 'Renamed' } } });
        assert.equal((await list(type)).models.find(m => m.id === builtin.id && m.provider === ref.provider).name, 'Renamed');
        await assert.rejects(save({ ...ref, operation: 'remove' }));
        await save({ ...ref, operation: 'resetName' });
        assert.deepEqual(read(), sample());
    }
});

test('rejects invalid protocols, unsupported fields, unsafe keys and conflicting edits; no backups on failure', async () => {
    const expectedRevision = (await list('image')).revision;
    const before = fs.readdirSync(root);
    for (const bad of [{ ...image, api: classifier.api }, { ...classifier, contextWindow: 0 }, { ...image, provider: '__proto__' },
        { ...image, modelId: 'constructor' }, { ...image, type: 'chat' }, { ...image, headers: {} }, { ...image, baseUrl: 'https://elsewhere.invalid' },
        { ...image, imageInput: 'true' }, { ...image, textOutput: null }, { ...image, provider: 'missing' }]) {
        await assert.rejects(service.saveTypedModel({ ...bad, expectedRevision }));
    }
    await assert.rejects(service.saveTypedModel(image), { statusCode: 409 });
    assert.deepEqual(fs.readdirSync(root), before);
    const pending = service.saveTypedModel({ ...image, expectedRevision });
    await assert.rejects(service.saveTypedModel({ ...classifier, expectedRevision }), { statusCode: 409 });
    await pending;
    const later = await list('image');
    const next = read(); next.providers.fixture.extra = 'external'; write(next);
    await assert.rejects(service.saveTypedModel({ ...image, operation: 'edit', expectedRevision: later.revision }), { statusCode: 409 });
    assert.deepEqual(read(), next);
});
