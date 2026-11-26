const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const base = process.env.PI_VOICE_UX_URL;
const cwd = '/srv/voice-ux-fixture';
const sessions = [{ id: 's1', cwd, name: '语音测试线程', messageCount: 2 }];
const chatModel = { provider: 'fixture', id: 'chat-1', name: 'Chat 1', input: ['text'], contextWindow: 128000 };

async function run(browser, viewport, theme, language = 'zh-CN') {
    const context = await browser.newContext({
        locale: language,
        viewport,
        isMobile: viewport.width < 900,
        hasTouch: viewport.width < 900,
        permissions: ['microphone']
    });
    const page = await context.newPage();
    await page.addInitScript(({ cwd, theme, language }) => {
        localStorage.setItem('pi.web.cwd', cwd);
        localStorage.setItem(`pi.web.session:${cwd}`, 's1');
        localStorage.setItem('pi.workspace.theme', theme);
        localStorage.setItem('pi.workspace.language', language);
        sessionStorage.setItem('pi.web.token', 'fixture-token');
        Object.defineProperty(window, 'PiComposerVoice', {
            configurable: true,
            set(Class) {
                Object.defineProperty(window, 'PiComposerVoice', {
                    value: class extends Class {
                        constructor(...args) { super(...args); window.voiceUxFixture = this; }
                    }
                });
            }
        });
        const NativeAudioContext = window.AudioContext;
        if (NativeAudioContext && 'setSinkId' in NativeAudioContext.prototype) {
            window.AudioContext = class extends NativeAudioContext {
                constructor(options = {}) { super({ ...options, sinkId: { type: 'none' } }); }
            };
        }
    }, { cwd, theme, language });

    const errors = [], prefWrites = [], uploads = [];
    const qwenId = 'asr:qwen-cn:qwen-asr-1';
    const whisperId = 'asr:openai-speech:whisper-1';
    const mimoId = JSON.stringify(['xiaomi-token-plan-cn', 'mimo-v2.5-asr']);
    const nativeMimo = { id: mimoId, provider: 'xiaomi-token-plan-cn', modelId: 'mimo-v2.5-asr', name: 'xiaomi-token-plan-cn / mimo-v2.5-asr', protocol: 'mimo', baseUrl: 'https://token-plan-cn.xiaomimimo.com/v1', source: 'native' };
    const managedModels = [
        { id: 'qwen-asr-1', providerId: 'qwen-cn', name: 'Qwen Audio 3.0 ASR Flash', remoteModel: 'qwen-audio-3.0-asr-flash', protocol: 'qwen-asr' },
        { id: 'whisper-1', providerId: 'openai-speech', name: 'OpenAI Whisper', remoteModel: 'whisper-1', protocol: 'openai' }
    ];
    const providers = [
        { id: 'qwen-cn', name: '千问语音 · Token Plan', baseUrl: 'https://token-plan.maas.qianwenaiapi.com', auth: { mode: 'bearer' }, probePath: '/models', modelsPath: '/models', downloadOrigins: [], keyConfigured: true, models: [
            { id: 'qwen-tts-plus', name: 'Qwen Audio 3.0 TTS Plus', remoteModel: 'qwen-audio-3.0-tts-plus', kind: 'tts', parameters: {}, http: { path: '/tts', body: {}, response: { type: 'url', mimeType: 'audio/mpeg', path: ['url'] } } }
        ] },
        { id: 'openai-speech', name: 'OpenAI Speech', baseUrl: 'https://api.openai.com/v1', auth: { mode: 'bearer' }, probePath: '/models', modelsPath: '/models', downloadOrigins: [], keyConfigured: true, models: [] }
    ];
    let pref = { defaultModelId: qwenId, disabledNativeModels: [], revision: 1 };
    let catalogVersion = 1;
    let nextUploadError = null;

    const currentModels = () => {
        const disabled = new Set(pref.disabledNativeModels);
        const list = [];
        if (!disabled.has(mimoId)) list.push(nativeMimo);
        for (const def of managedModels) {
            const p = providers.find(item => item.id === def.providerId);
            list.push({ id: `asr:${p.id}:${def.id}`, provider: p.id, modelId: def.remoteModel, name: `${p.name} / ${def.name}`, protocol: def.protocol, baseUrl: p.baseUrl, managedModelId: def.id, source: 'managed' });
        }
        return list;
    };
    const currentCatalog = () => {
        const models = currentModels();
        const savedDefaultModelId = pref.defaultModelId && models.some(m => m.id === pref.defaultModelId) ? pref.defaultModelId : '';
        return {
            revision: `rev-${catalogVersion}`,
            models,
            defaultModelId: savedDefaultModelId || models[0]?.id || '',
            savedDefaultModelId,
            preferenceRevision: pref.revision,
            preferencesSupported: true,
            maximumBytes: 7500000,
            maximumSeconds: 120
        };
    };
    const replyTtsSnapshot = () => ({
        models: [{ id: 'media:qwen-cn:qwen-tts-plus', name: '千问语音 · Token Plan / Qwen Audio 3.0 TTS Plus', kind: 'tts', preferred: true, executable: true, textFields: ['input'], parameters: { input: { type: 'textarea', required: true }, voice: { type: 'select', choices: ['longanlingxin'], default: 'longanlingxin' } } }],
        defaults: { modelId: 'media:qwen-cn:qwen-tts-plus', textParameter: 'input', parameters: { voice: 'longanlingxin' } },
        hasSavedDefaults: true,
        warning: '',
        revision: 'tts-rev-1'
    });

    page.on('pageerror', err => errors.push(err.message));
    await page.route(/https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\//, route => route.abort());
    await page.route('**/api/**', route => {
        const req = route.request(), pathname = new URL(req.url()).pathname;
        if (pathname === '/api/pi/composer/transcription') {
            if (req.method() === 'GET') return route.fulfill({ json: currentCatalog() });
            const body = req.postDataJSON();
            uploads.push(body);
            if (nextUploadError) {
                const err = nextUploadError; nextUploadError = null;
                if (err.status === 409) catalogVersion++;
                return route.fulfill({ status: err.status, json: { error: err.message } });
            }
            assert.equal(body.revision, `rev-${catalogVersion}`);
            return route.fulfill({ json: { text: `转录成功:${body.modelId}`, model: { provider: 'qwen-cn', id: 'qwen-audio-3.0-asr-flash' } } });
        }
        if (pathname === '/api/pi/composer/transcription/preferences') {
            assert.equal(req.method(), 'PUT');
            const body = req.postDataJSON();
            prefWrites.push(body);
            if (body.expectedRevision !== pref.revision) return route.fulfill({ status: 409, json: { error: '语音转录偏好已变化，请刷新后再保存' } });
            if (Object.hasOwn(body, 'disabledNativeModels')) {
                pref.disabledNativeModels = body.disabledNativeModels;
                catalogVersion++;
                if (pref.defaultModelId && pref.disabledNativeModels.includes(pref.defaultModelId) && !Object.hasOwn(body, 'defaultModelId')) pref.defaultModelId = '';
            }
            if (Object.hasOwn(body, 'defaultModelId')) pref.defaultModelId = body.defaultModelId;
            pref.revision++;
            const catalog = currentCatalog();
            return route.fulfill({ json: { preferences: { ...pref }, defaultModelId: catalog.defaultModelId, catalog } });
        }
        if (pathname === '/api/pi/composer/transcription/settings') {
            const catalog = currentCatalog();
            const disabled = new Set(pref.disabledNativeModels);
            return route.fulfill({ json: {
                revision: 'conn-rev-1',
                transcriptionProtocols: [{ id: 'openai', name: '音频转录接口' }, { id: 'mimo', name: '音频消息接口' }, { id: 'qwen-asr', name: '千问原生语音识别' }],
                transcriptionModels: managedModels,
                providers,
                availableModels: catalog.models,
                nativeModels: [{ ...nativeMimo, disabled: disabled.has(mimoId) }],
                defaultModelId: catalog.defaultModelId,
                preferences: { ...pref },
                preferencesSupported: true
            } });
        }
        if (pathname === '/api/pi/media/lab/connections') {
            return route.fulfill({ json: {
                revision: 'conn-rev-1', providers, transcriptionModels: managedModels,
                transcriptionProtocols: [{ id: 'openai', name: '音频转录接口' }, { id: 'mimo', name: '音频消息接口' }, { id: 'qwen-asr', name: '千问原生语音识别' }],
                providerTemplates: [], templates: []
            } });
        }
        if (pathname === '/api/pi/settings/reply-tts') return route.fulfill({ json: replyTtsSnapshot() });
        if (pathname === '/api/pi/settings/models') {
            return route.fulfill({ json: { providers: [{ id: 'fixture', name: 'Fixture', configured: true }], models: [{ ...chatModel, available: true }], customProviders: [], preferences: { sessionTitles: { enabled: true, provider: '', modelId: '', revision: 0 }, mediaAgent: { provider: '', modelId: '' } } } });
        }
        if (pathname === '/api/pi/status') return route.fulfill({ json: { ok: true, projectRoots: ['/srv'], transcription: true, replyTts: true, runtimeControls: true, mediaConnections: true } });
        if (pathname === '/api/pi/projects') return route.fulfill({ json: { projects: [{ cwd, name: 'Voice', sessionCount: 1 }], roots: ['/srv'] } });
        if (pathname === '/api/pi/sessions') return route.fulfill({ json: { sessions } });
        if (pathname === '/api/pi/activity') return route.fulfill({ json: { runtimes: [], pinnedProjects: [], hiddenProjects: [], replyNotices: [] } });
        return route.fulfill({ json: {} });
    });
    await page.routeWebSocket('**/api/pi/ws', ws => ws.onMessage(raw => {
        const cmd = JSON.parse(raw);
        const reply = data => ws.send(JSON.stringify({ type: 'response', id: cmd.id, command: cmd.type, success: true, data }));
        if (cmd.type === 'open_session') {
            return reply({
                session: sessions[0],
                state: { model: chatModel, thinkingLevel: 'off', isStreaming: false },
                messages: { messages: [] },
                controls: { runtimeId: 's1', revision: 1, stopping: false, queue: { steering: [], followUp: [] }, recoveries: [], extension: { title: '', statuses: [], widgets: [] } },
                models: { models: [chatModel] },
                thinkingLevels: { levels: ['off'] },
                commands: { commands: [] }
            });
        }
        return reply({});
    }));

    const checkOverflow = async label => {
        const bad = await page.evaluate(() => ['body', '.pi-composer', '#pi-voice-bar', '#pi-voice-menu', '#lab-connections-dialog', '#settings-speech', '[data-settings-panel="models"].active']
            .filter(selector => {
                const el = document.querySelector(selector);
                return el && el.getClientRects().length && el.scrollWidth > el.clientWidth + 1;
            }));
        assert.deepEqual(bad, [], `horizontal overflow at ${viewport.width} ${theme} ${language} (${label})`);
    };

    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.querySelector('#pi-transcribe-button').disabled && !document.querySelector('#pi-transcribe-menu-button').disabled);

    // 1. Composer quick popover shows ASR models, current TTS summary, and persists switch to server.
    await page.locator('#pi-transcribe-menu-button').click();
    await page.locator('#pi-voice-menu').waitFor({ state: 'visible' });
    await page.locator('.pi-voice-menu-option').first().waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('#pi-voice-menu')?.textContent.includes('longanlingxin'));
    assert.equal(await page.locator('.pi-voice-menu-option').count(), 3);
    assert.match(await page.locator('#pi-voice-menu').textContent(), /Qwen Audio 3\.0 TTS Plus.*longanlingxin/);
    if (language === 'en') {
        assert.match(await page.locator('#pi-voice-menu').textContent(), /Manage speech models & services/);
        assert.doesNotMatch(await page.locator('.pi-voice-menu-head').textContent(), /[\u4e00-\u9fff]/);
    }
    await checkOverflow('voice-menu');
    if (process.env.PIVANE_TEST_SCREENSHOT_DIR && language === 'zh-CN') {
        fs.mkdirSync(process.env.PIVANE_TEST_SCREENSHOT_DIR, { recursive: true });
        await page.screenshot({ path: path.join(process.env.PIVANE_TEST_SCREENSHOT_DIR, `voice-menu-${viewport.width}-${theme}.png`) });
    }
    await page.locator('.pi-voice-menu-option').filter({ hasText: 'OpenAI Whisper' }).click();
    await page.locator('#pi-voice-menu').waitFor({ state: 'hidden' });
    assert.equal(pref.defaultModelId, whisperId);
    assert.match(await page.locator('#pi-transcribe-button').getAttribute('title'), /OpenAI Whisper/);

    // 2. Recording shows active model pill; 409 preserves audio, refreshes catalog, and allows explicit 1-click retry.
    nextUploadError = { status: 409, message: '语音模型配置已变化，请重新选择模型' };
    await page.locator('#pi-transcribe-button').click();
    await page.waitForFunction(() => document.querySelector('#pi-transcribe-button').dataset.recording === 'true' && window.voiceUxFixture.samples >= window.voiceUxFixture.rate / 4);
    assert.match(await page.locator('.pi-voice-model-pill').textContent(), /OpenAI Whisper/);
    await page.locator('#pi-transcribe-button').click();
    await page.locator('.pi-voice-recovery-select').waitFor({ state: 'visible' });
    assert.equal(uploads.length, 1, '409 never auto-replays');
    assert.equal(await page.locator('.pi-voice-configure').isVisible(), true, '409 always exposes voice settings');
    await checkOverflow('voice-409-recovery');
    if (process.env.PIVANE_TEST_SCREENSHOT_DIR && language === 'zh-CN') {
        await page.screenshot({ path: path.join(process.env.PIVANE_TEST_SCREENSHOT_DIR, `voice-409-${viewport.width}-${theme}.png`) });
    }
    await page.locator('.pi-voice-recovery-select').selectOption(qwenId);
    await page.locator('.pi-voice-retry').click();
    await page.waitForFunction(expected => document.querySelector('#pi-input').value.includes(expected), `转录成功:${qwenId}`);
    assert.equal(uploads.length, 2);
    assert.equal(await page.locator('#pi-voice-bar').isVisible(), false);

    // 3. Non-409 error (502) exposes Voice settings button (no dead-end) and clears retained audio (no blind replay).
    nextUploadError = { status: 502, message: '语音服务返回 HTTP 404；未自动重试' };
    await page.locator('#pi-transcribe-button').click();
    await page.waitForFunction(() => document.querySelector('#pi-transcribe-button').dataset.recording === 'true' && window.voiceUxFixture.samples >= window.voiceUxFixture.rate / 4);
    await page.locator('#pi-transcribe-button').click();
    await page.locator('.pi-voice-configure').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#pi-voice-bar select').count(), 0, '502 must not offer silent replay');
    await checkOverflow('voice-502');

    // 4. Clicking Voice settings opens ASR tab directly; hide & restore auto-discovered MiMo; TTS tab shows default.
    await page.locator('.pi-voice-configure').click();
    await page.locator('#settings-speech').waitFor({ state: 'visible' });
    await page.locator('.transcription-native-group').waitFor({ state: 'visible' });
    const mimoRow = page.locator('.transcription-native-group .transcription-model-row').first();
    await mimoRow.getByRole('button', { name: language === 'en' ? 'Hide' : '隐藏', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('#settings-transcription-model').textContent.includes('mimo'));
    assert.deepEqual(pref.disabledNativeModels, [mimoId]);
    await checkOverflow('asr-settings-hidden');
    if (process.env.PIVANE_TEST_SCREENSHOT_DIR && language === 'zh-CN') {
        await page.screenshot({ path: path.join(process.env.PIVANE_TEST_SCREENSHOT_DIR, `asr-settings-${viewport.width}-${theme}.png`) });
    }
    await page.locator('.transcription-native-group .transcription-model-row').first().getByRole('button', { name: language === 'en' ? 'Show again' : '恢复显示', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#settings-transcription-model').textContent.includes('mimo'));
    assert.deepEqual(pref.disabledNativeModels, []);

    await page.locator('#mc-tts-tab').click();
    await page.locator('.mc-tts-current').waitFor({ state: 'visible' });
    assert.match(await page.locator('.mc-tts-current').textContent(), /Qwen Audio 3\.0 TTS Plus.*longanlingxin/);
    assert.equal(await page.locator('.mc-badge-default').count(), 1);
    await page.locator('#mc-close').click();

    // 5. Settings -> Preferences shows live TTS summary + inline ASR switcher.
    await page.locator('[data-settings-tab="models"]').click();
    await page.locator('#settings-pref-asr-model').waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('#settings-reply-tts-current').textContent.includes('Qwen Audio 3.0 TTS Plus'));
    assert.equal(await page.locator('#settings-pref-asr-model').inputValue(), qwenId);
    await page.locator('#settings-pref-asr-model').selectOption(whisperId);
    await page.waitForFunction(() => document.querySelector('#settings-pref-asr-status').textContent.length > 0);
    assert.equal(pref.defaultModelId, whisperId);
    await checkOverflow('settings-preferences');
    if (process.env.PIVANE_TEST_SCREENSHOT_DIR && language === 'zh-CN') {
        await page.locator('#settings-asr-card').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(process.env.PIVANE_TEST_SCREENSHOT_DIR, `prefs-speech-${viewport.width}-${theme}.png`) });
    }

    assert.deepEqual(errors, []);
    console.log(`PASS voice-ux ${viewport.width} ${theme} ${language}: popover, server prefs, 409 recovery, 502 actionable, hide/restore native ASR, TTS default summary, preferences panel`);
    await context.close();
}

(async () => {
    const browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
        args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
        headless: true
    });
    try {
        await run(browser, { width: 1440, height: 1000 }, 'daylight', 'zh-CN');
        await run(browser, { width: 393, height: 852 }, 'dark', 'zh-CN');
        await run(browser, { width: 320, height: 740 }, 'mint', 'en');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
