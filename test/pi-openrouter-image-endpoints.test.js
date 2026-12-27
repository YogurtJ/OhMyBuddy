const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { once } = require('node:events');

test('OpenRouter image API hint follows custom declarations and both Pi APIs use their distinct endpoints', async t => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'omb-image-api-'));
    process.env.PI_CODING_AGENT_DIR = cwd;
    process.env.PI_OFFLINE = '1';
    t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
    const calls = [];
    const server = http.createServer(async (req, res) => {
        let raw = ''; for await (const chunk of req) raw += chunk;
        calls.push({ url: req.url, body: JSON.parse(raw) });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        const data = 'data:image/png;base64,AA==';
        res.end(JSON.stringify(req.url === '/v1/images' ? { data: [{ b64_json: data }] } : { choices: [{ message: { images: [{ image_url: { url: data } }] } }] }));
    });
    server.listen(0, '127.0.0.1'); await once(server, 'listening');
    t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
    const baseUrl = `http://127.0.0.1:${server.address().port}/v1`;
    const file = path.join(cwd, 'models.json');
    const providers = { old: { api: 'openrouter-images', baseUrl, models: [{ id: 'fixture' }] },
        chat: { api: 'openrouter-images', baseUrl, models: [{ id: 'fixture', api: 'openrouter-chat-images' }] } };
    const bytes = JSON.stringify({ providers }); fs.writeFileSync(file, bytes);
    const settings = new (require('../server/pi-settings-service').PiSettingsService)({ cwd });
    const configs = await settings.listCustomProviders();
    assert.ok(configs.every(p => p.legacyImageDeclaration));
    const oldSnapshot = await settings.getModelSnapshot();
    assert.equal(oldSnapshot.customProviders.filter(p => p.legacyImageDeclaration).length, 2);
    assert.equal(configs.find(p => p.id === 'old').checkOpenRouterImageEndpoint, true);
    assert.equal(configs.find(p => p.id === 'chat').checkOpenRouterImageEndpoint, undefined);
    assert.equal(fs.readFileSync(file, 'utf8'), bytes);
    for (const provider of Object.values(providers)) {
        const entry = provider.models[0]; entry.type = 'image'; entry.api ||= provider.api;
        delete provider.api;
    }
    fs.writeFileSync(file, JSON.stringify({ providers }));
    assert.ok((await settings.listCustomProviders()).every(p => !p.legacyImageDeclaration));
    assert.equal((await settings.getTypedModels('image')).models.filter(m => m.id === 'fixture').length, 2);
    await settings.dispose();
    const { ModelRuntime } = await import('@earendil-works/pi-coding-agent');
    const runtime = await ModelRuntime.create({ modelsPath: null, refreshOnCreate: false, allowModelNetwork: false });
    try {
        for (const api of ['openrouter-images', 'openrouter-chat-images']) {
            const result = await runtime.generateImages({ provider: 'openrouter', id: 'fixture', api, type: 'image', input: ['text'], output: ['image'], baseUrl },
                { input: [{ type: 'text', text: 'Fixture' }] }, { apiKey: 'fixture' });
            assert.equal(result.stopReason, 'stop', result.errorMessage);
            assert.equal(result.output[0].data, 'AA==');
        }
        assert.deepEqual(calls.map(call => call.url), ['/v1/images', '/v1/chat/completions']);
        assert.equal(calls[0].body.prompt, 'Fixture'); assert.equal(calls[1].body.messages[0].content[0].text, 'Fixture');
    } finally { await runtime.settleCredentialWrites(); }
});
