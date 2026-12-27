// Synthetic shell and real, offline Pi model catalog. No workstation identity or worker.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PI_SETTINGS_TEST_URL || 'http://127.0.0.1:3001';
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-center-')));
process.env.PI_CODING_AGENT_DIR = root;
process.env.PI_OFFLINE = '1';
const { PiSettingsService } = require('../../server/pi-settings-service');
const { AUXILIARY_PURPOSES } = require('../../server/pi-auxiliary-models-service');
const service = new PiSettingsService({ cwd: root });
const file = path.join(root, 'models.json');
const models = () => JSON.parse(fs.readFileSync(file)).providers.fixture.models;
const shared = 'family/shared';
async function run(browser, width, locale) {
    fs.writeFileSync(file, JSON.stringify({ providers: { fixture: { api: 'openai-completions', baseUrl: 'https://fixture.invalid',
        models: [{ id: shared }, { type: 'image', id: shared, api: 'openrouter-images', name: '<img src=x> ' + 'model-'.repeat(25) }] } } }));
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, locale, isMobile: width < 900, hasTouch: width < 900 });
    const page = await ctx.newPage(); page.setDefaultTimeout(8500);
    const errors = [], mutations = [], requests = [];
    let blocked, release, lag = false;
    page.on('pageerror', err => errors.push(err.message));
    const prefs = { version: 1, revision: '1'.repeat(64), purposes: AUXILIARY_PURPOSES.map(({ storage, ...d }) => ({ ...d, settings: { provider: '', modelId: '' } })) };
    await page.route('**/api/**', async route => {
        const req = route.request(), url = new URL(req.url()), p = url.pathname;
        requests.push(p);
        if (p === '/api/pi/settings/models/typed') {
            try {
                if (req.method() === 'PUT') {
                    const body = req.postDataJSON(); mutations.push(body);
                    return route.fulfill({ json: await service.saveTypedModel(body) });
                }
                const data = await service.getTypedModels(url.searchParams.get('type'));
                if (lag) { lag = false; await new Promise(resolve => { release = resolve; blocked(); }); }
                return route.fulfill({ json: data });
            } catch (error) { return route.fulfill({ status: error.statusCode || 400, json: { error: error.message } }); }
        }
        if (req.method() !== 'GET') mutations.push(p);
        if (p === '/api/pi/settings/models') return route.fulfill({ json: { typedModels: true,
            providers: Object.keys(JSON.parse(fs.readFileSync(file)).providers).map(id => ({ id, name: id, configured: false, authMethods: { apiKeyLogin: true } })),
            customProviders: await service.listCustomProviders(),
            models: [{ id: shared, provider: 'fixture', available: true, input: ['text'], name: 'Chat' }],
            preferences: { defaultProvider: 'fixture', defaultModel: shared }, auxiliaryModels: prefs } });
        if (p === '/api/pi/settings/auxiliary-models') return route.fulfill({ json: prefs });
        if (p === '/api/pi/media/lab') {
            if (lag) { lag = false; await new Promise(resolve => { release = resolve; blocked(); }); }
            return route.fulfill({ json: { models: [{ kind: 'image', name: 'OMB-Image', executable: true }, { kind: 'video', name: 'Video-Only' }] } });
        }
        if (p === '/api/pi/media/lab/connections') return route.fulfill({ json: { providers: [], presets: [] } });
        if (p === '/api/pi/status') return route.fulfill({ json: { ok: true, projectRoots: ['/fixture'] } });
        if (p === '/api/pi/projects') return route.fulfill({ json: { projects: [{ cwd: '/fixture', sessionCount: 0 }], roots: ['/fixture'] } });
        if (p === '/api/pi/sessions') return route.fulfill({ json: { sessions: [] } });
        if (p === '/api/pi/activity') return route.fulfill({ json: { runtimes: [], pinnedProjects: [], hiddenProjects: [], replyNotices: [] } });
        return route.fulfill({ json: p.includes('history') || p === '/api/prompts' ? [] : {} });
    });
    await page.routeWebSocket('**/api/pi/ws', () => errors.push('unexpected worker'));
    const section = key => page.locator(`[data-model-section="${key}"]`);
    const form = page.locator('.mc-form'), panel = page.locator('.mc-panel');
    const local = panel.locator('.mc-row').filter({ hasText: `fixture/${shared}` });
    const layout = async () => {
        const sizes = await page.evaluate(() => ({ width: innerWidth, overflow: [...document.querySelectorAll('.mc-panel, .mc-nav, .mc-form, .mc-filters, .mc-row, .settings-editor-body')]
            .filter(n => n.offsetWidth && n.scrollWidth > n.clientWidth + 1).map(n => n.className) }));
        assert.equal(sizes.width, width); assert.deepEqual(sizes.overflow, []);
    };
    try {
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        await page.locator('#workspace-settings-toggle').click(); await page.locator('[data-settings-tab="providers"]').click();
        await section('image').waitFor();
        assert.equal(requests.includes('/api/pi/settings/models/typed'), false);
        assert.equal(await section('image').innerText(), locale === 'en' ? 'Image models' : '图片模型');
        await section('image').click(); await panel.locator('.mc-native-advanced > summary').click(); await local.waitFor(); await layout();
        assert.equal(await local.locator('img').count(), 0);
        await panel.locator('.mc-media > .mc-media-list > details > summary').click(); await panel.getByText('OMB-Image').waitFor();
        assert.equal(await panel.getByText('Video-Only').count(), 0);
        await panel.locator('.mc-media .mc-summary button').click(); await page.locator('#mc-close').click();
        await panel.locator('.mc-filters input[type=checkbox]').check();
        assert.equal(await panel.locator('.mc-row').count(), 1);
        await local.locator('button.settings-secondary-button').nth(1).click(); await layout();
        await form.locator('[name=name]').fill('Photo'); await form.locator('[name=api]').selectOption('openrouter-chat-images');
        await form.locator('[type=submit]').click(); assert.equal(mutations.length, 0, 'mixed-version warning requires explicit acceptance');
        await form.locator('[name=compatible]').check(); await form.locator('[type=submit]').click();
        await local.getByText('Photo', { exact: true }).waitFor();
        assert.equal(models()[1].api, 'openrouter-chat-images');
        await section('classifier').click(); await panel.locator('.mc-heading .settings-primary-button').click();
        await form.locator('[name=modelId]').fill(shared); await form.locator('[name=name]').fill('Judge');
        await form.locator('[name=api]').selectOption('typesafe-system-one'); await form.locator('[name=contextWindow]').fill('4096');
        await form.locator('[name=compatible]').check(); await layout();
        if (width < 900) assert.equal(await form.locator('[name=name]').evaluate(el => getComputedStyle(el).fontSize), '16px');
        await form.locator('[type=submit]').click(); await local.getByText('Judge', { exact: true }).waitFor();
        assert.equal(models()[2].contextWindow, 4096);
        await local.locator('button.danger').click(); fs.appendFileSync(file, '\n');
        await form.locator('[type=submit]').click(); await form.locator('[role=alert]').waitFor();
        assert.equal(models().length, 3); assert.equal(await form.locator('[type=submit]').isDisabled(), true);
        await form.locator('button').last().click(); await local.locator('button.danger').click(); await form.locator('[type=submit]').click();
        await form.waitFor({ state: 'detached' });
        await panel.locator('.mc-row').first().waitFor();
        assert.equal(await panel.locator('.mc-filters input[type=search]').inputValue(), '');
        assert.deepEqual(models().map(m => m.type), [undefined, 'image']);
        await panel.locator('.mc-heading .settings-primary-button').click();
        await form.locator('select[name=provider]').selectOption({ value: '' });
        await form.locator('[name=providerId]').fill('dedicated');
        await form.locator('[name=newProviderUrl]').fill('https://classify.invalid/v1');
        await form.locator('[name=modelId]').fill('tiny'); await form.locator('[name=name]').fill('Tiny');
        await form.locator('[name=api]').selectOption('openai-decisions'); await form.locator('[name=contextWindow]').fill('4096');
        await form.locator('[name=compatible]').check(); await layout(); await form.locator('[type=submit]').click();
        await panel.locator('.mc-row').filter({ hasText: 'dedicated/tiny' }).locator('button').first().click();
        const connection = page.locator('.provider-row[data-provider-id="dedicated"]');
        await connection.locator('[data-action="key"]').waitFor();
        await connection.locator('[data-action="edit"]').click();
        assert.equal(await page.locator('#settings-provider-form [name=api]').inputValue(), '');
        await page.locator('#settings-provider-form [data-editor-cancel]').click();
        const delayed = new Promise(resolve => { blocked = resolve; });
        lag = true; await section('image').click(); await delayed;
        await section('purposes').click(); await panel.locator('[data-purpose="session-title"]').waitFor(); release();
        const selector = page.locator('[data-purpose="media-planner"] select').first();
        await selector.selectOption('fixture');
        await page.locator('[data-settings-tab="models"]').click();
        await page.locator('[data-settings-panel="models"] #settings-auxiliary-models').waitFor();
        assert.equal(await selector.inputValue(), 'fixture', 'same auxiliary form retains unsaved changes');
        await page.locator('[data-settings-tab="providers"]').click(); await section('chat').waitFor();
        assert.equal(await panel.isVisible(), false);
        assert.deepEqual(mutations.map(m => m.operation), ['edit', 'create', 'remove', 'remove', 'create']);
        assert.deepEqual(errors, []);
    } catch (error) {
        console.error(width, errors, await panel.innerText().catch(() => '').then(text => text.slice(0, 240)), await form.allTextContents()); throw error;
    } finally { release?.(); await ctx.close(); }
}
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true });
    try { for (const [width, locale] of [[1440, 'zh-CN'], [393, 'zh-CN'], [320, 'en']]) await run(browser, width, locale); }
    finally { await browser.close(); await service.dispose(); fs.rmSync(root, { recursive: true, force: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
