const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { fixture } = require('./pi-startup-loading.cjs');
const base = process.env.PI_REALTIME_VOICE_URL || 'http://127.0.0.1:5199';
const provider = { id: 'qwen', name: 'Synthetic Qwen', baseUrl: 'https://token-plan.maas.qianwenaiapi.com', auth: { mode: 'bearer' }, models: [], keyConfigured: true };
const definition = { id: 'rt', providerId: 'qwen', name: 'Qwen Audio 3.0 Realtime', remoteModel: 'qwen-audio-3.0-realtime-plus', protocol: 'qwen-realtime', voice: 'longanqian', turnDetection: 'push_to_talk' };
const model = { id: 'realtime:qwen:rt', provider: 'qwen', name: definition.name, modelId: definition.remoteModel, voice: definition.voice, turnDetection: definition.turnDetection };
const catalog = { revision: 'rt-1', models: [model], maximumSeconds: 600 };
const settings = { revision: 'settings-1', providers: [provider], realtimeModels: [definition], availableModels: [model], realtimeProtocols: [{ id: 'qwen-realtime', name: '千问实时语音对话（WebSocket）' }] };
const pcm = Buffer.alloc(4800).toString('base64');
async function run(browser, width, language) {
    const calls = []; let upstream;
    const f = await fixture(browser, width, '#/chat', { base, onSocket(ws, cmd) {
        if (cmd.type === 'open_realtime_voice') {
            calls.push(cmd); upstream = ws;
            ws.send(JSON.stringify({ type: 'response', id: cmd.id, command: cmd.type, success: true, data: { outputSampleRate: 24000 } }));
            return true;
        }
        if (!cmd.type.startsWith('realtime_voice_') && cmd.type !== 'close_realtime_voice') return false;
        if (cmd.type !== 'realtime_voice_audio') calls.push(cmd);
        if (cmd.type === 'realtime_voice_audio') {
            assert.ok(Buffer.from(cmd.audio, 'base64').length > 0); return true;
        }
        ws.send(JSON.stringify({ type: 'response', id: cmd.id, command: cmd.type, success: true, data: {} }));
        return true;
    } });
    const { page, context } = f;
    await context.grantPermissions(['microphone'], { origin: base });
    await page.addInitScript(language => localStorage.setItem('pi.workspace.language', language), language);
    await page.route('**/api/pi/status', route => route.fulfill({ json: { ok: true, transcription: true, realtimeVoice: true, composerTools: true, defaultProject: '/synthetic/startup', projectRoots: ['/synthetic'] } }));
    const openaiModel = { ...model, id: 'realtime:openai:rt', name: 'GPT-Realtime-2.1', protocol: 'openai-realtime', voice: 'marin', turnDetection: 'semantic_vad', agentCompatible: true, turnModes: ['semantic_vad', 'server_vad', 'push_to_talk', 'hold_to_talk'] };
    await page.route('**/api/pi/composer/realtime-voice', route => route.fulfill({ json: { ...catalog, controlsVersion: 2, models: [model, openaiModel] } }));
    await page.route('**/api/pi/composer/realtime-voice/settings', route => route.fulfill({ json: { ...settings, realtimeProtocols: [...settings.realtimeProtocols, { id: 'openai-realtime', name: 'OpenAI Realtime（WebSocket）' }] } }));
    await page.route('**/api/pi/composer/transcription', route => route.fulfill({ json: { revision: 'a', models: [] } }));
    await page.route('**/api/pi/composer/transcription/settings', route => route.fulfill({ json: { revision: 'asr', providers: [provider], availableModels: [], transcriptionModels: [], transcriptionProtocols: [{ id: 'openai', name: '音频转录接口' }, { id: 'qwen-asr', name: '千问原生语音识别' }] } }));
    await f.go();
    await page.waitForFunction(() => !document.querySelector('#pi-input').disabled && !document.querySelector('#pi-realtime-voice-button').disabled);
    await page.locator('#pi-input').fill('original draft');
    await page.locator('#pi-file-input').setInputFiles({ name: 'fixture.txt', mimeType: 'text/plain', buffer: Buffer.from('keep this attachment') });
    await page.locator('#pi-attachments .pi-attachment-chip').waitFor();
    await page.locator('#pi-realtime-voice-button').click();
    const dialog = page.locator('#pi-realtime-voice-dialog');
    await dialog.waitFor({ state: 'visible' });
    assert.equal(await dialog.locator('.pi-rtv-call-mode').isVisible(), false, 'old gateway has only independent calls');
    const start = language === 'en' ? 'Start call' : '开始通话';
    await dialog.getByRole('button', { name: start, exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.pi-rtv-status-banner').dataset.phase === 'listening');
    assert.equal(calls[0].session.turnDetection, 'push_to_talk');
    assert.equal(calls[0].session.voice, 'longanqian');
    const push = event => upstream.send(JSON.stringify({ type: 'gateway_realtime_voice', event }));
    push({ type: 'conversation.item.input_audio_transcription.completed', itemId: 'u1', transcript: '<img src=x onerror="window.rtvXss=true">中文' });
    push({ type: 'response.created', responseId: 'r1' });
    push({ type: 'response.audio_transcript.delta', itemId: 'a1', responseId: 'r1', delta: 'Hello, ' });
    push({ type: 'response.audio_transcript.done', itemId: 'a1', responseId: 'r1', transcript: 'Hello, world.' });
    push({ type: 'response.audio.delta', itemId: 'a1', responseId: 'r1', delta: pcm });
    await dialog.locator('.pi-rtv-turn').nth(1).waitFor();
    assert.equal(await page.evaluate(() => Boolean(window.rtvXss)), false);
    assert.equal(await dialog.locator('.pi-rtv-transcript img').count(), 0);
    for (const theme of ['mint', 'dark']) {
        await page.evaluate(value => document.documentElement.dataset.theme = value, theme);
        assert.deepEqual(await dialog.evaluate(el => [...el.querySelectorAll('*')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.className)), []);
    }
    if (process.env.PIVANE_TEST_SCREENSHOT_DIR) {
        const fs = require('node:fs'), path = require('node:path');
        fs.mkdirSync(process.env.PIVANE_TEST_SCREENSHOT_DIR, { recursive: true });
        await page.screenshot({ path: path.join(process.env.PIVANE_TEST_SCREENSHOT_DIR, `voice-${width}-${language}.png`) });
    }
    await dialog.getByRole('button', { name: language === 'en' ? 'Interrupt' : '打断播报', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.pi-rtv-status-banner').dataset.phase === 'listening');
    push({ type: 'response.done', responseId: 'r1', status: 'cancelled' });
    await dialog.getByRole('button', { name: language === 'en' ? 'Mute' : '静音', exact: true }).click();
    assert.equal(await dialog.getByRole('button', { name: language === 'en' ? 'Unmute' : '取消静音', exact: true }).count(), 1);
    await dialog.getByRole('button', { name: language === 'en' ? 'Send audio' : '说完发送', exact: true }).click();
    assert.ok(calls.some(c => c.type === 'realtime_voice_commit'));
    await dialog.getByRole('button', { name: language === 'en' ? 'End call' : '结束通话', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.pi-rtv-status-banner').dataset.phase === 'idle');
    if (width === 1440 && language === 'en') {
        await page.evaluate(async () => {
            window.originalGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
            window.lateMicrophoneStream = await window.originalGetUserMedia({ audio: true });
            navigator.mediaDevices.getUserMedia = () => new Promise(resolve => { window.resolveLateMicrophone = () => resolve(window.lateMicrophoneStream); });
        });
        const opens = calls.filter(c => c.type === 'open_realtime_voice').length;
        await dialog.getByRole('button', { name: 'Start call', exact: true }).click();
        await page.waitForFunction(() => Boolean(window.resolveLateMicrophone));
        await dialog.getByRole('button', { name: 'End call', exact: true }).click();
        await page.evaluate(() => window.resolveLateMicrophone());
        await page.waitForFunction(() => window.lateMicrophoneStream.getTracks().every(t => t.readyState === 'ended'));
        assert.equal(calls.filter(c => c.type === 'open_realtime_voice').length, opens, 'cancelled permission never opens a remote call');
        await page.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError'); }; });
        await dialog.getByRole('button', { name: 'Start call', exact: true }).click();
        await dialog.getByText(/Microphone access was denied/).waitFor();
        await dialog.getByRole('button', { name: 'Use text instead' }).click();
        assert.equal(await page.locator('#pi-input').inputValue(), 'original draft');
        assert.equal(calls.filter(c => c.type === 'open_realtime_voice').length, opens);
        await page.evaluate(() => { navigator.mediaDevices.getUserMedia = window.originalGetUserMedia; });
        await page.locator('#pi-realtime-voice-button').click();
    }
    await dialog.getByRole('button', { name: language === 'en' ? 'Add transcript to main draft' : '将记录加入主草稿' }).click();
    assert.match(await page.locator('#pi-input').inputValue(), /original draft\n\n/);
    assert.match(await page.locator('#pi-input').inputValue(), /Hello, world\./);
    await dialog.locator('#pi-rtv-model-select').evaluate(select => { if (!select.closest('details').open) select.closest('details').querySelector('summary').click(); });
    await dialog.locator('#pi-rtv-model-select').selectOption('realtime:openai:rt');
    const turn = dialog.getByRole('combobox', { name: language === 'en' ? 'Conversation mode' : '对话模式' });
    assert.equal(await turn.inputValue(), 'semantic_vad');
    assert.equal(await turn.locator('option[value="smart_turn_v2"]').evaluate(option => option.disabled && option.hidden), true);
    await dialog.getByRole('button', { name: start, exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.pi-rtv-status-banner').dataset.phase === 'listening');
    assert.equal(calls.filter(c => c.type === 'open_realtime_voice').at(-1).session.voice, 'marin');
    assert.equal(calls.filter(c => c.type === 'open_realtime_voice').at(-1).agentTicket, undefined);
    await dialog.getByRole('button', { name: language === 'en' ? 'End call' : '结束通话', exact: true }).click();
    await dialog.getByRole('button', { name: language === 'en' ? 'Close window' : '关闭窗口', exact: true }).click();
    assert.equal(await page.locator('#pi-attachments .pi-attachment-chip').count(), 1);
    assert.ok(!f.commands.includes('prompt'), 'transcript never submits a main message');
    await page.evaluate(() => window.PiMediaConnections.open({ kind: 'tts', section: 'realtime', origin: 'settings' }));
    await page.locator('#settings-realtime-voice-model').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: language === 'en' ? 'Add realtime voice model' : '添加实时语音模型', exact: true }).click();
    const section = page.locator('#settings-realtime-voice');
    await section.getByLabel(language === 'en' ? 'Speech service' : '语音服务', { exact: true }).selectOption('qwen');
    assert.equal(await section.locator('input[type="password"]').isVisible(), false);
    await section.getByLabel(language === 'en' ? 'Speech service' : '语音服务', { exact: true }).selectOption('');
    await section.locator('select').first().selectOption('openai-realtime');
    assert.equal(await section.locator('input[type="url"]').inputValue(), 'https://api.openai.com/v1');
    assert.equal(await section.locator('input').nth(0).inputValue(), 'gpt-realtime-2.1');
    const tabs = page.locator('#mc-speech-tabs');
    await page.locator('#mc-realtime-tab').focus(); await page.keyboard.press('Home');
    assert.equal(await page.locator('#mc-tts-tab').getAttribute('aria-selected'), 'true');
    await page.keyboard.press('ArrowRight');
    await page.locator('#settings-transcription-model').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: language === 'en' ? 'Add transcription model' : '添加转录模型', exact: true }).click();
    const asr = page.locator('#settings-speech');
    await asr.getByLabel(language === 'en' ? 'Speech service' : '语音服务', { exact: true }).selectOption('qwen');
    assert.equal(await asr.getByLabel(language === 'en' ? 'Transcription model ID' : '转录模型 ID', { exact: true }).inputValue(), 'qwen-audio-3.0-asr-flash');
    assert.equal(await asr.getByLabel(language === 'en' ? 'Transcription protocol' : '转录协议', { exact: true }).inputValue(), 'qwen-asr');
    assert.equal(await tabs.getByRole('tab').count(), 3);
    assert.deepEqual(await page.evaluate(() => ['body', '#lab-connections-dialog', '#settings-speech', '#pi-realtime-voice-dialog', '.pi-composer'].filter(selector => { const e = document.querySelector(selector); return e.clientWidth && e.scrollWidth > e.clientWidth + 1; })), []);
    assert.deepEqual(f.errors, []);
    if (width < 700) assert.ok(await asr.locator('input').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 16));
    await context.close();
    console.log(`PASS realtime ${width} ${language}: duplex PCM, transcripts, interrupt, hangup, draft/attachment preservation, settings, ASR native protocol, no pageerror/overflow`);
}
async function runAgent(browser, width, language) {
    const cwd = '/synthetic/startup';
    const first = { cwd, id: 'startup-thread', name: 'Agent voice thread', messageCount: 1, agentProfile: { id: 'fixture-profile', name: 'Voice Buddy' } };
    const second = { cwd, id: 'second-thread', name: 'Second thread', messageCount: 1 };
    const confirmation = { id: 'fixture-confirm', type: 'extension_ui_request', method: 'confirm', title: 'Confirm on this thread', message: 'Review this in the original thread.' };
    const prepares = [], opens = [], closes = [], voiceCommands = [];
    const reply = (ws, cmd, data) => ws.send(JSON.stringify({ type: 'response', id: cmd.id, command: cmd.type, success: true, data }));
    const send = (ws, type, event) => ws.send(JSON.stringify({ type, event }));
    const runtime = sessionId => `controls-${sessionId}`;
    const issueTicket = (entry, runtimeId = runtime(entry.sessionId)) => reply(entry.ws, entry.cmd, { ticket: entry.ticket, sessionId: entry.sessionId, runtimeId });
    let main, sessionId, holdTicket = false, wrongRuntime = false, rejectOpen = false;
    const f = await fixture(browser, width, '#/chat', { base, onSocket(ws, cmd) {
        if (cmd.type === 'open_session') {
            main = ws;
            sessionId = cmd.sessionId;
            reply(ws, cmd, {
                session: sessionId === first.id ? first : second,
                state: { isStreaming: false }, messages: { messages: [] },
                controls: { runtimeId: runtime(sessionId), revision: 1, queue: { steering: [], followUp: [] }, recoveries: [], extension: { statuses: [], widgets: [] } },
                pendingUi: sessionId === second.id ? [confirmation] : []
            });
            return true;
        }
        if (cmd.type === 'prepare_realtime_agent_voice') {
            assert.equal(ws, main);
            assert.deepEqual(Object.keys(cmd).sort(), ['id', 'type']);
            const entry = { ws, cmd, sessionId, ticket: `voice-ticket-${prepares.length + 1}` };
            prepares.push(entry);
            if (!holdTicket) issueTicket(entry, wrongRuntime ? 'different-runtime' : undefined);
            return true;
        }
        if (cmd.type === 'open_realtime_voice') {
            assert.notEqual(ws, main);
            opens.push({ ws, cmd });
            ws.onClose(() => closes.push(ws));
            if (rejectOpen) ws.send(JSON.stringify({ type: 'response', id: cmd.id, command: cmd.type, success: false, error: 'Synthetic open failure' }));
            else reply(ws, cmd, { outputSampleRate: 24000, ...(cmd.agentTicket && sessionId === first.id ? { agentInputPreview: true, agentEchoGuard: true } : {}) });
            return true;
        }
        if (cmd.type === 'close_realtime_voice' || (cmd.type.startsWith('realtime_voice_') && cmd.type !== 'realtime_voice_audio')) {
            voiceCommands.push(cmd.type);
            if (cmd.type === 'realtime_voice_review') {
                assert.equal(cmd.decision, 'discard');
                send(ws, 'gateway_realtime_voice', { type: 'agent.review', stage: 'closed', reviewId: cmd.reviewId, turnId: cmd.turnId, reason: 'discarded' });
            }
            reply(ws, cmd, {});
            return true;
        }
        return cmd.type === 'realtime_voice_audio';
    } });
    const { page, context } = f;
    await context.grantPermissions(['microphone'], { origin: base });
    await page.addInitScript(language => {
        localStorage.setItem('pi.workspace.language', language);
        window.callStreams = [];
        window.callAudioContexts = [];
        const getUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getUserMedia = async (...args) => {
            const stream = await getUserMedia(...args);
            window.callStreams.push(stream);
            return stream;
        };
        window.AudioContext = class extends AudioContext {
            constructor() { super(); window.callAudioContexts.push(this); }
        };
    }, language);
    await page.route('**/api/pi/status', route => route.fulfill({ json: { ok: true, realtimeVoice: true, realtimeVoiceAgent: true, sideChat: true, sideChatModels: true, sideChatLifecycle: true, defaultProject: cwd, projectRoots: ['/synthetic'] } }));
    await page.route('**/api/pi/sessions?**', route => route.fulfill({ json: { sessions: [first, second] } }));
    await page.route('**/api/pi/composer/realtime-voice', route => route.fulfill({ json: { ...catalog, models: [{ ...model, instructions: 'Independent model instructions', enableSearch: true }, { ...model, id: 'realtime:openai:rt', name: 'GPT-Realtime-2.1', protocol: 'openai-realtime', voice: 'marin', turnDetection: 'semantic_vad', agentCompatible: true, turnModes: ['semantic_vad', 'server_vad', 'push_to_talk', 'hold_to_talk'] }] } }));
    await f.go();
    await page.waitForFunction(() => !document.querySelector('#pi-input').disabled && !document.querySelector('#pi-realtime-voice-button').disabled);
    if (width < 700) {
        await page.locator('#pi-toggle-sessions').click();
        await page.waitForFunction(() => document.querySelector('#pi-session-pane').classList.contains('open'));
        await page.locator('#pi-toggle-sessions').click();
    }
    const text = (en, zh) => language === 'en' ? en : zh;
    const dialog = page.locator('#pi-realtime-voice-dialog');
    const mode = dialog.getByLabel(text('Call with', '通话对象'), { exact: true });
    const start = dialog.getByRole('button', { name: text('Start call', '开始通话'), exact: true });
    const end = dialog.getByRole('button', { name: text('End call', '结束通话'), exact: true });
    const phase = value => dialog.locator(`.pi-rtv-status-banner[data-phase="${value}"]`).waitFor({ state: 'attached' });
    const bar = page.locator('.pi-rtv-call-bar');
    const openDialog = () => page.locator('#pi-realtime-voice-button').click();
    const waitForMediaCleanup = count => page.waitForFunction(count => window.callStreams.length === count
        && window.callStreams.every(stream => stream.getTracks().every(track => track.readyState === 'ended'))
        && window.callAudioContexts.every(audio => audio.state === 'closed'), count);
    const expectAgentOpen = entry => {
        const { cmd } = opens.at(-1);
        assert.equal(cmd.agentTicket, entry.ticket);
        assert.deepEqual(Object.keys(cmd).sort(), ['agentTicket', 'confirmed', 'cwd', 'id', 'modelId', 'revision', 'session', 'type']);
        assert.deepEqual(Object.keys(cmd.session).sort(), ['speechRate', 'turnDetection', 'voice']);
    };
    await openDialog();
    assert.equal(await mode.inputValue(), 'agent');
    assert.equal(await mode.locator('option[value="agent"]').textContent(), text('Call current Agent', '和当前 Agent 通话'));
    assert.match(await dialog.locator('.pi-rtv-agent-title').textContent(), /Voice Buddy · Agent voice thread/);
    assert.equal(await dialog.locator('.pi-rtv-agent-status').textContent(), text('Thread status: Idle', '线程状态：空闲'));
    assert.match(await dialog.locator('.pi-rtv-agent-info p').textContent(), language === 'en' ? /leaves Agent tasks running/ : /不会停止任务/);
    assert.equal(await dialog.locator('.pi-rtv-heading small').textContent(), text(
        'By default, complete, valid speech addressed to the current Agent is submitted to this thread exactly as transcribed. The voice service receives excerpts of Pi’s replies for playback.',
        '对当前 Agent 说的完整有效发言默认按转写原话提交到此线程。语音服务会收到 Pi 回复的节选用于播报。'
    ));
    await dialog.locator('#pi-rtv-model-select').evaluate(select => { if (!select.closest('details').open) select.closest('details').querySelector('summary').click(); });
    await dialog.locator('#pi-rtv-model-select').selectOption('realtime:openai:rt');
    assert.equal(await mode.inputValue(), 'agent');
    await start.click();
    await phase('listening');
    expectAgentOpen(prepares[0]);
    assert.equal(opens[0].cmd.modelId, 'realtime:openai:rt');
    assert.equal(opens[0].cmd.session.voice, 'marin');
    await bar.waitFor();
    await dialog.waitFor({ state: 'hidden' });
    await page.locator('#pi-input').fill('typed while talking');
    const { openInspector } = require('./pi-mobile-view-helper.cjs');
    await openInspector(page, 'side');
    await page.locator('#pi-side-chat').waitFor();
    await openInspector(page, 'changes');
    await page.locator('#pi-changes').waitFor();
    await page.locator('#pi-close-inspector').click();
    assert.equal(await page.locator('#pi-input').inputValue(), 'typed while talking');
    await bar.getByRole('button', { name: text('Mute', '静音'), exact: true }).click();
    await bar.getByRole('button', { name: text('Unmute', '取消静音'), exact: true }).click();
    send(opens[0].ws, 'gateway_realtime_voice', { type: 'agent.input', turnId: 'operation-1', stage: 'waiting' });
    send(opens[0].ws, 'gateway_realtime_voice', { type: 'input_audio_buffer.speech_stopped', itemId: 'operation-1' });
    await page.waitForFunction(expected => document.querySelector('.pi-rtv-status-text').textContent === expected,
        text('Waiting for the speech transcript…', '正在等待语音转录…'));
    const inputEvent = event => send(opens[0].ws, 'gateway_realtime_voice', event);
    inputEvent({ type: 'conversation.item.input_audio_transcription.delta', itemId: 'unpaired', text: 'unpaired input' });
    inputEvent({ type: 'conversation.item.ambient_audio_transcription.completed', transcript: 'ambient input' });
    inputEvent({ type: 'agent.input', turnId: 'operation-1', stage: 'partial', text: '只看 Windows' });
    await bar.getByText(text('Transcribing　只看 Windows', '正在转写　只看 Windows'), { exact: true }).waitFor();
    assert.equal(await dialog.locator('.pi-rtv-agent-log article').count(), 1);
    assert.doesNotMatch(await dialog.locator('.pi-rtv-agent-log').textContent(), /unpaired input|ambient input/);
    inputEvent({ type: 'agent.input', turnId: 'operation-1', stage: 'pending', text: '只看 Windows，别修改文件' });
    await bar.getByText(text('Awaiting thread receipt　只看 Windows，别修改文件', '等待线程回执　只看 Windows，别修改文件'), { exact: true }).waitFor();
    if (process.env.PIVANE_TEST_SCREENSHOT_DIR) {
        const directory = process.env.PIVANE_TEST_SCREENSHOT_DIR;
        const path = require('node:path');
        await bar.screenshot({ path: path.join(directory, `agent-call-bar-${width}.png`) });
        await bar.getByRole('button', { name: text('Open call details', '展开通话详情') }).click();
        await dialog.screenshot({ path: path.join(directory, `agent-call-details-${width}.png`) });
        await page.keyboard.press('Escape');
    }
    const rawInstruction = '只看 Windows，别修改文件\n<img src=x onerror="window.receiptXss=true">' + '限定条件 '.repeat(915);
    send(opens[0].ws, 'gateway_realtime_agent_voice', { type: 'receipt', text: '引导已入队', operation: { turnId: 'operation-1', route: 'steer', action: 'submit', status: 'queued', inputText: rawInstruction } });
    inputEvent({ type: 'agent.input', turnId: 'operation-1', stage: 'clear' });
    await bar.getByText(language === 'en' ? /Update queued for the current task/ : /当前任务补充已排队/).waitFor();
    assert.equal(await dialog.locator('.pi-rtv-agent-log article').count(), 1);
    assert.notEqual(await dialog.locator('.pi-rtv-status-text').textContent(), text('Waiting for the speech transcript…', '正在等待语音转录…'));
    assert.ok(await bar.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    const activity = bar.getByTitle(text('View call activity', '查看通话动态'));
    await activity.click();
    const position = await dialog.evaluate(el => {
        const rect = el.getBoundingClientRect();
        return { right: innerWidth - rect.right, bottom: innerHeight - rect.bottom, left: rect.left, modal: el.matches(':modal') };
    });
    assert.equal(position.modal, width < 700);
    if (width < 700) assert.ok(Math.abs(position.bottom) <= 1 && Math.abs(position.left) <= 1);
    else assert.ok(position.left > width / 2 && position.right <= 16);
    assert.equal(await dialog.locator('.pi-rtv-turn-body').last().textContent(), rawInstruction);
    assert.equal(await dialog.locator('.pi-rtv-turn-head').last().textContent(), text('Steer current task · Queued', '引导当前任务 · 已排队'));
    assert.equal(await dialog.locator('img').count(), 0);
    await page.keyboard.press('Escape');
    await bar.waitFor();
    assert.equal(opens.length, 1);
    assert.equal(closes.length, 0);
    assert.equal(await page.evaluate(() => window.callStreams[0].getTracks()[0].readyState), 'live');
    await bar.getByRole('button', { name: text('Open call details', '展开通话详情') }).click();
    assert.equal(await mode.isDisabled(), true);
    assert.equal(await dialog.locator('.pi-rtv-text-row').isVisible(), false);
    main.send(JSON.stringify({ type: 'agent_start' }));
    await dialog.getByText(text('Thread status: Running', '线程状态：执行中'), { exact: true }).waitFor();
    const { ws } = opens[0];
    const literal = '<img src=x onerror="window.agentVoiceXss=true">';
    for (const [type, text] of [['progress', literal], ['result', 'result'], ['attention', 'attention'], ['receipt', 'receipt'], ['unknown', 'unexpected']]) {
        send(ws, 'gateway_realtime_agent_voice', { type, text, ...(type === 'result' ? { answerRevision: 3 } : {}) });
    }
    const log = dialog.getByRole('log');
    await log.getByText('receipt', { exact: true }).waitFor();
    send(ws, 'gateway_realtime_agent_voice', { type: 'result', text: 'stale result', answerRevision: 2 });
    await log.getByRole('button', { name: text('Replay result', '重听结果') }).click();
    await page.waitForTimeout(40);
    assert.ok(voiceCommands.includes('realtime_voice_replay'));
    assert.deepEqual(await log.locator('.pi-rtv-turn-body').allTextContents(), [rawInstruction, literal, 'result', 'attention', 'receipt']);
    send(ws, 'gateway_realtime_voice', { type: 'agent.playout', stage: 'queued', answerRevision: 3, passageId: 7 });
    const playbackLabel = log.locator('.pi-rtv-playback');
    await playbackLabel.getByText(text('Queued for playback', '等待播报'), { exact: true }).waitFor();
    send(ws, 'gateway_realtime_voice', { type: 'response.created', responseId: 'audio-7', answerRevision: 3, passageId: 7 });
    send(ws, 'gateway_realtime_voice', { type: 'response.audio.delta', responseId: 'audio-7', delta: pcm });
    send(ws, 'gateway_realtime_voice', { type: 'response.done', responseId: 'audio-7', status: 'completed' });
    await playbackLabel.getByText(text('Passage playback finished', '本段已播完'), { exact: true }).waitFor();
    send(ws, 'gateway_realtime_voice', { type: 'agent.echo', outcome: 'ignored', turnId: 'silent' });
    assert.equal(opens[0].cmd.session.reviewTranscript, undefined);
    send(ws, 'gateway_realtime_voice', { type: 'agent.echo', outcome: 'unclear', turnId: 'mixed' });
    await dialog.getByText(/echo_unclear/).waitFor({ state: 'attached' });
    const reviewPanel = dialog.locator('.pi-rtv-review-panel');
    assert.equal(await reviewPanel.isVisible(), false);
    assert.ok(!voiceCommands.includes('realtime_voice_review'));
    const legacyReview = { type: 'agent.review', stage: 'ready', reason: 'overlap', turnId: 'legacy-mixed', reviewId: 'r-mixed', text: '合成候选原文' };
    send(ws, 'gateway_realtime_voice', legacyReview); send(ws, 'gateway_realtime_voice', legacyReview);
    await log.getByText(text('I missed that. Could you say it again?', '刚才没听清，能再说一遍吗？'), { exact: true }).waitFor();
    assert.equal(await reviewPanel.isVisible(), false);
    assert.equal(voiceCommands.filter(c => c === 'realtime_voice_review').length, 1, 'legacy offer released once without clicking');
    assert.equal(await log.getByText('合成候选原文').count(), 0);
    send(ws, 'gateway_realtime_voice', { type: 'agent.playout', stage: 'ended', reason: 'interrupted', answerRevision: 2, passageId: 7 });
    assert.equal(await log.locator('img').count(), 0);
    assert.equal(await page.evaluate(() => Boolean(window.agentVoiceXss)), false);
    assert.deepEqual(await dialog.evaluate(el => [el, ...el.querySelectorAll('*')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.className)), []);
    if (width < 700) assert.ok(await mode.evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 16));
    // Replay temporarily disables its button; the desktop dialog only handles Escape inside it.
    await log.getByRole('button', { name: text('Replay result', '重听结果') }).press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await bar.waitFor();
    for (const [type, heading, detail] of [
        ['progress', text('Task progress', '任务进度'), 'Reviewing the first file'],
        ['result', text('Task result', '任务结果'), 'Review finished'],
        ['attention', text('Needs attention', '需要关注'), 'Please check the result']
    ]) {
        send(ws, 'gateway_realtime_agent_voice', { type, text: detail });
        await activity.getByText(`${heading}　${detail}`).waitFor();
    }
    await page.evaluate(() => {
        const original = Element.prototype.scrollIntoView;
        Element.prototype.scrollIntoView = function (...args) {
            if (this.matches('.pi-rtv-agent-log article')) window.lastScrolledActivity = this.querySelector('.pi-rtv-turn-body').textContent;
            return original.apply(this, args);
        };
    });
    await activity.click();
    await page.waitForFunction(() => window.lastScrolledActivity === 'Please check the result');
    await page.keyboard.press('Escape');
    send(ws, 'gateway_realtime_agent_voice', { type: 'receipt', text: 'Check the thread', operation: { turnId: 'timeout', route: 'steer', status: 'uncertain', inputText: 'Keep the files intact' } });
    await activity.getByText(/Check the thread/).waitFor();
    await activity.click();
    await log.getByRole('button', { name: text('View original thread', '查看原线程') }).click();
    await bar.waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'pi-transcript-content');
    assert.equal(opens.length, 1);
    ws.send(JSON.stringify({ type: 'gateway_realtime_voice_error', fatal: false, message: 'Synthetic voice warning' }));
    await activity.getByText(/Synthetic voice warning/).waitFor();
    await activity.click();
    await log.getByText('Synthetic voice warning', { exact: true }).waitFor();
    send(ws, 'gateway_realtime_voice', { type: 'response.created', responseId: 'voice-answer' });
    await dialog.getByRole('button', { name: text('Interrupt', '打断播报'), exact: true }).click();
    await phase('listening');
    assert.ok(voiceCommands.includes('realtime_voice_interrupt'));
    await end.click();
    await waitForMediaCleanup(1);
    assert.ok(closes.includes(ws));
    assert.equal(await dialog.locator('.pi-rtv-agent-status').textContent(), text('Thread status: Running', '线程状态：执行中'));

    await mode.selectOption('independent');
    const modelSelect = dialog.locator('#pi-rtv-model-select');
    await modelSelect.evaluate(select => { if (!select.closest('details').open) select.closest('details').querySelector('summary').click(); });
    await modelSelect.selectOption(model.id);
    await start.click();
    await phase('listening');
    assert.equal(prepares.length, 1);
    assert.equal(Object.hasOwn(opens[1].cmd, 'agentTicket'), false);
    assert.equal(opens[1].cmd.session.instructions, 'Independent model instructions');
    assert.equal(opens[1].cmd.session.enableSearch, true);
    assert.equal(await log.isVisible(), false);
    await end.click();
    await waitForMediaCleanup(2);

    await mode.selectOption('agent');
    holdTicket = true;
    await start.click();
    await phase('connecting');
    await page.waitForFunction(() => window.callStreams.length === 3);
    await page.evaluate(() => PiWorkspaceRoute.navigate('media'));
    await dialog.waitFor({ state: 'hidden' });
    await waitForMediaCleanup(3);
    assert.equal(prepares.length, 2);
    issueTicket(prepares[1]);
    holdTicket = false;
    await page.evaluate(() => PiWorkspaceRoute.returnToConversation());
    await openDialog();
    assert.equal(await mode.inputValue(), 'agent');
    assert.equal(await log.locator('article').count(), 0);
    assert.equal(opens.length, 2, 'leaving the page discards the delayed ticket');

    if (width === 1440) {
        wrongRuntime = true;
        await start.click();
        await phase('error');
        await waitForMediaCleanup(4);
        assert.match(await dialog.locator('.pi-rtv-status-text').textContent(), /does not match the current thread/);
        assert.equal(opens.length, 2);
        wrongRuntime = false;
        rejectOpen = true;
        await start.click();
        await phase('error');
        await waitForMediaCleanup(5);
        assert.match(await dialog.locator('.pi-rtv-status-text').textContent(), /Synthetic open failure/);
        expectAgentOpen(prepares.at(-1));
        assert.ok(closes.includes(opens.at(-1).ws));
        rejectOpen = false;
        await start.click();
        await phase('listening');
        const openCount = opens.length;
        await main.close({ code: 1012, reason: 'Synthetic reconnect' });
        await waitForMediaCleanup(6);
        assert.ok(closes.includes(opens.at(-1).ws));
        if (!await dialog.isVisible()) await openDialog();
        await mode.waitFor();
        assert.equal(opens.length, openCount, 'the main connection can reconnect without redialing voice');
        assert.equal(await mode.inputValue(), 'agent');
    }

    await start.click();
    await phase('listening');
    expectAgentOpen(prepares.at(-1));
    await page.evaluate(({ cwd, sessionId }) => PiChatNavigation.openSession({ cwd, sessionId }), { cwd, sessionId: second.id });
    await dialog.waitFor({ state: 'hidden' });
    await waitForMediaCleanup(width === 1440 ? 7 : 4);
    assert.ok(closes.includes(opens.at(-1).ws));
    await openDialog();
    assert.match(await dialog.locator('.pi-rtv-agent-title').textContent(), /Second thread/);
    assert.equal(await dialog.locator('.pi-rtv-agent-status').textContent(), text('Thread status: Awaiting confirmation', '线程状态：等待确认'));
    await start.click();
    await bar.waitFor();
    const confirmationSocket = opens.at(-1).ws;
    send(confirmationSocket, 'gateway_realtime_voice', { type: 'input_audio_buffer.speech_stopped', itemId: 'legacy' });
    await bar.getByText(text('Waiting for the speech transcript…', '正在等待语音转录…'), { exact: true }).waitFor();
    send(confirmationSocket, 'gateway_realtime_agent_voice', { type: 'receipt', text: 'Legacy receipt', operation: { turnId: 'legacy', route: 'prompt', action: 'submit', status: 'accepted', inputText: '检查构建日志' } });
    await bar.getByText(/检查构建日志/).waitFor();
    // A later ordinary progress update cannot replace the bound thread's review shortcut.
    send(confirmationSocket, 'gateway_realtime_agent_voice', { type: 'progress', text: 'Progress while waiting' });
    await bar.getByRole('button', { name: text('Review in original thread', '返回线程处理确认'), exact: true }).click();
    await page.locator('#pi-request-dialog').waitFor({ state: 'visible' });
    assert.equal(closes.includes(confirmationSocket), false);
    assert.equal(await page.evaluate(() => window.callStreams.at(-1).getTracks()[0].readyState), 'live');
    assert.equal(await page.locator('#pi-request-title').textContent(), confirmation.title);
    assert.ok(!f.commands.some(command => ['stop_and_recover', 'abort', 'prompt', 'realtime_voice_text', 'extension_ui_response'].includes(command)));
    assert.deepEqual(f.errors, []);
    await context.close();
    console.log(`PASS Agent voice ${width} ${language}: thread ticket fences, activity, original confirmation, mode switch, media cleanup, no pageerror/overflow`);
}

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
    try {
        for (const width of [1440, 393, 320]) for (const language of ['zh-CN', 'en']) await run(browser, width, language);
        await runAgent(browser, 1440, 'en');
        await runAgent(browser, 320, 'zh-CN');
    }
    finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
