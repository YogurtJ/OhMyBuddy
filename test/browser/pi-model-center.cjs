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
    const screenshot = async label => {
        if (!process.env.PIVANE_TEST_SCREENSHOT_DIR) return;
        fs.mkdirSync(process.env.PIVANE_TEST_SCREENSHOT_DIR, { recursive: true });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: path.join(process.env.PIVANE_TEST_SCREENSHOT_DIR, `${label}-${width}-${locale}.png`) });
    };
    let failMedia = false, failChat = false;
    const chatServices = [
        { id: 'studio', name: 'Studio', configured: true }, { id: 'vision', name: 'Vision', configured: true },
        { id: 'gateway', name: 'Gateway' }, { id: 'local', name: 'Local' }, { id: 'research', name: 'Research' }
    ];
    const catalog = [
        ['image', 'Studio', 'Canvas Pro'], ['image', 'Studio', 'Canvas Edit'], ['image', 'Vision', 'Landscape XL'],
        ['image', 'Vision', 'Illustrator'], ['video', 'Studio', 'Motion 2.0'], ['video', 'Vision', 'Frame to Video'],
        ['tts', 'Studio', 'Voice HD']
    ].map(([kind, providerName, name], i) => ({ id: 'media:fixture:' + i, managed: true, kind, providerName, name: providerName + ' / ' + name, executable: i !== 5 }));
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
        if (p === '/api/access/status') return route.fulfill({ json: { accessControl: true, enabled: false, authenticated: true } });
        if (p === '/api/pi/settings/models' && failChat) return route.fulfill({ status: 503, json: { error: 'Catalog offline' } });
        if (p === '/api/pi/settings/models') return route.fulfill({ json: { typedModels: true,
            providers: [...chatServices, ...Object.keys(JSON.parse(fs.readFileSync(file)).providers).map(id => ({ id, name: id === 'fixture' ? 'Sandbox' : id, configured: false, authMethods: { apiKeyLogin: true } }))],
            customProviders: await service.listCustomProviders(),
            models: [{ id: shared, provider: 'fixture', available: true, input: ['text'], name: 'Chat' },
                ...chatServices.flatMap(({ id, configured }, i) => Array.from({ length: i + 2 }, (_, n) => ({
                    id: 'chat-' + n, provider: id, available: Boolean(configured), input: ['text'], name: 'Chat ' + n
                })))],
            preferences: { defaultProvider: 'fixture', defaultModel: shared }, auxiliaryModels: prefs } });
        if (p === '/api/pi/settings/auxiliary-models') return route.fulfill({ json: prefs });
        if (p === '/api/pi/media/lab') {
            if (lag) { lag = false; await new Promise(resolve => { release = resolve; blocked(); }); }
            if (failMedia) return route.fulfill({ status: 503, json: { error: 'offline' } });
            return route.fulfill({ json: { models: catalog, mediaConnections: true } });
        }
        if (p === '/api/pi/media/lab/connections') return route.fulfill({ json: { providers: [], presets: [] } });
        if (p === '/api/pi/status') return route.fulfill({ json: { ok: true, projectRoots: ['/fixture'], nativeSettings: true, systemPrompts: true } });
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
        const sizes = await page.evaluate(() => ({ width: innerWidth, overflow: [...document.querySelectorAll('.workspace-settings-panel.active, .mc-panel, .mc-toolbar, .mc-nav, .mc-choice, .mc-media-card, .mc-preview, .mc-preview-row, .mc-media-card footer, .mc-form, .mc-filters, .mc-row, .settings-editor-body')]
            .filter(n => n.offsetWidth && n.scrollWidth > n.clientWidth + 1).map(n => n.className) }));
        assert.equal(sizes.width, width); assert.deepEqual(sizes.overflow, []);
    };
    try {
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        await page.locator('#workspace-settings-toggle').click();
        await page.locator('#workspace-settings-dialog:not(.hidden)').waitFor({ state: 'visible' });
        await section('media').waitFor();
        assert.equal(requests.includes('/api/pi/settings/models/typed'), false);
        assert.equal(await section('media').innerText(), locale === 'en' ? 'Media models' : '媒体模型');
        assert.equal(await section('classifier').count(), 0, 'decision models are not a user-facing entry');
        const tabs = page.locator('.mc-nav button');
        assert.deepEqual(await tabs.evaluateAll(els => els.map(el => el.dataset.modelSection)), ['chat', 'media', 'purposes']);
        assert.equal(await tabs.evaluateAll(els => new Set(els.map(el => el.offsetTop)).size), 1, 'one navigation row');
        await page.locator('#settings-model-list summary').first().waitFor();
        await layout(); await screenshot('chat');
        await section('media').click(); await panel.locator('.mc-media-card').first().waitFor();
        assert.equal(await page.locator('#settings-provider-header-actions').isVisible(), false);
        const cards = panel.locator('.mc-media-card'), image = cards.nth(0), video = cards.nth(1), speech = cards.nth(2);
        assert.equal(await cards.count(), 3);
        assert.equal(await cards.evaluateAll(els => new Set(els.map(el => el.offsetTop)).size), width > 900 ? 1 : 3);
        if (width > 900) assert.equal(await cards.locator('.mc-preview').evaluateAll(els => new Set(els.map(el => el.offsetTop)).size), 1, 'card dividers align');
        assert.equal(await image.locator('.mc-preview-row').count(), 4);
        assert.equal(await image.getByText('Canvas Pro', { exact: true }).count(), 1);
        assert.equal(await image.getByText('Motion 2.0').count(), 0);
        assert.match(await video.locator('.mc-ready').innerText(), /1 \/ 2/);
        assert.equal(await speech.locator('.mc-speech-action').count(), 2);
        assert.equal(await page.locator('#network-model-link i').count(), 1);
        assert.equal(await page.locator('#network-model-link').getAttribute('href'), '#/settings?tab=access&section=proxy');
        assert.equal(requests.includes('/api/pi/settings/models/typed'), false, 'native catalog is lazy');
        if (locale === 'en') assert.doesNotMatch(await panel.innerText(), /[\u4e00-\u9fff]/);
        await layout(); await screenshot('media');
        await page.evaluate(() => document.documentElement.dataset.theme = 'dark');
        await layout(); await screenshot('night');
        await page.evaluate(() => document.documentElement.dataset.theme = 'daylight');
        await image.locator('.mc-add').click();
        await page.locator('#mc-back:visible').waitFor();
        assert.equal(await page.locator('#lab-connections-dialog').getAttribute('data-media-kind'), 'image');
        await page.locator('#mc-close').click();
        await panel.locator('.mc-native-advanced > summary').click(); await local.waitFor(); await layout();
        assert.equal(await local.locator('img').count(), 0);
        await panel.locator('.mc-filters input[type=checkbox]').check();
        assert.equal(await panel.locator('.mc-row').count(), 1);
        await local.locator('button.settings-secondary-button').nth(1).click(); await layout();
        await form.locator('[name=name]').fill('Photo'); await form.locator('[name=api]').selectOption('openrouter-chat-images');
        await form.locator('[type=submit]').click(); assert.equal(mutations.length, 0, 'mixed-version warning requires explicit acceptance');
        await form.locator('[name=compatible]').check(); await form.locator('[type=submit]').click();
        await local.getByText('Photo', { exact: true }).waitFor();
        assert.equal(models()[1].api, 'openrouter-chat-images');
        if (width < 900) {
            await local.locator('button.settings-secondary-button').nth(1).click();
            assert.equal(await form.locator('[name=name]').evaluate(el => getComputedStyle(el).fontSize), '16px');
            await form.locator('button[type="button"]').first().click();
        }
        // A second image declaration exercises conflicts without a classifier UI.
        await panel.locator('.mc-heading .settings-primary-button').click();
        await form.locator('[name=modelId]').fill('second'); await form.locator('[name=name]').fill('Second');
        await form.locator('[name=api]').selectOption('openrouter-images');
        await form.locator('[name=compatible]').check(); await form.locator('[type=submit]').click();
        const added = panel.locator('.mc-row').filter({ hasText: 'fixture/second' });
        await added.locator('button.danger').click(); fs.appendFileSync(file, '\n');
        await form.locator('[type=submit]').click(); await form.locator('[role=alert]').waitFor();
        assert.equal(models().length, 3); assert.equal(await form.locator('[type=submit]').isDisabled(), true);
        await form.locator('button').last().click(); await added.locator('button.danger').click(); await form.locator('[type=submit]').click();
        await form.waitFor({ state: 'detached' });
        await local.waitFor();
        assert.equal(await panel.locator('.mc-filters input[type=search]').inputValue(), '');
        assert.deepEqual(models().map(m => m.type), [undefined, 'image']);
        await panel.locator('.mc-heading .settings-primary-button').click();
        await form.locator('select[name=provider]').selectOption({ value: '' });
        await form.locator('[name=providerId]').fill('dedicated');
        await form.locator('[name=newProviderUrl]').fill('https://fixture.invalid/v1');
        await form.locator('[name=modelId]').fill('tiny'); await form.locator('[name=name]').fill('Tiny');
        await form.locator('[name=api]').selectOption('openrouter-images');
        await form.locator('[name=compatible]').check(); await layout(); await form.locator('[type=submit]').click();
        await panel.locator('.mc-row').filter({ hasText: 'dedicated/tiny' }).locator('button').first().click();
        const connection = page.locator('.provider-row[data-provider-id="dedicated"]');
        await connection.locator('[data-action="key"]').waitFor();
        await connection.locator('[data-action="edit"]').click();
        assert.equal(await page.locator('#settings-provider-form [name=api]').inputValue(), '');
        await page.locator('#settings-provider-form [data-editor-cancel]').click();
        failMedia = true;
        await page.evaluate(() => window.PiWorkspaceRoute.navigate('settings', { tab: 'providers', section: 'video' }));
        await panel.locator('.mc-media-loading button').waitFor();
        assert.equal(await section('media').getAttribute('aria-pressed'), 'true');
        failMedia = false; await panel.locator('.mc-media-loading button').click();
        await video.waitFor();
        catalog.push({ id: 'long', kind: 'image', providerName: 'service'.repeat(40), name: 'reference'.repeat(40), managed: true });
        await page.evaluate(() => window.dispatchEvent(new CustomEvent('media-lab:configured')));
        await image.locator('.mc-more').click();
        assert.equal(await image.locator('.mc-preview-row:visible').count(), 5);
        await layout();
        await image.locator('.mc-more').click();
        assert.equal(await image.locator('.mc-preview-row:visible').count(), 4);
        const delayed = new Promise(resolve => { blocked = resolve; });
        lag = true; await section('media').click(); await delayed;
        await section('purposes').click(); await panel.locator('[data-purpose="session-title"]').waitFor(); release();
        const selector = page.locator('[data-purpose="media-planner"] select').first();
        await selector.selectOption('fixture');
        await page.locator('[data-settings-tab="models"]').click();
        await page.locator('[data-settings-panel="models"] #settings-auxiliary-models').waitFor();
        assert.equal(await selector.inputValue(), 'fixture', 'same auxiliary form retains unsaved changes');
        await page.locator('[data-settings-tab="providers"]').click(); await section('chat').waitFor();
        assert.equal(await panel.isVisible(), false);
        failChat = true;
        await page.locator('[data-settings-tab="providers"]').click();
        await page.getByText('Catalog offline', { exact: true }).waitFor();
        await section('media').click();
        await image.waitFor(); await layout();
        failChat = false;
        await page.evaluate(() => window.PiWorkspaceRoute.navigate('settings', { tab: 'providers', section: 'classifier' }));
        await page.locator('#settings-model-list summary').first().waitFor();
        assert.equal(await section('chat').getAttribute('aria-pressed'), 'true');
        assert.deepEqual(mutations.map(m => m.operation), ['edit', 'create', 'remove', 'remove', 'create']);
        assert.deepEqual(errors, []);
    } catch (error) {
        console.error(width, errors, await panel.innerText().catch(() => '').then(text => text.slice(0, 240)), await form.allTextContents()); throw error;
    } finally { release?.(); await ctx.close(); }
}
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true });
    try { for (const [width, locale] of [[1440, 'zh-CN'], [960, 'en'], [393, 'zh-CN'], [320, 'en']]) await run(browser, width, locale); }
    finally { await browser.close(); await service.dispose(); fs.rmSync(root, { recursive: true, force: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
