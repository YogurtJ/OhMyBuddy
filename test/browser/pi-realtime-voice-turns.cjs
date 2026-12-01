const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { fixture } = require('./pi-startup-loading.cjs');
const base = process.env.PI_REALTIME_VOICE_URL || 'http://127.0.0.1:5199';
const cwd = '/synthetic/startup';
const model = { id: 'realtime:test:voice', name: 'Fixture voice', modelId: 'test', provider: 'fixture', turnDetection: 'smart_turn_v2' };
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function run(browser, width) {
    const commands = [], frames = [], opens = [], reviews = [], next = [], played = [];
    let socket, sessionId, delayedBegin, released;
    const reply = (ws, cmd, data) => ws.send(JSON.stringify({ type: 'response', command: cmd.type, id: cmd.id, success: true, data }));
    const push = event => socket.send(JSON.stringify({ type: 'gateway_realtime_voice', event }));
    const agent = event => socket.send(JSON.stringify({ type: 'gateway_realtime_agent_voice', event }));
    const f = await fixture(browser, width, '#/chat', { base, onSocket(ws, cmd) {
        if (cmd.type === 'open_session') {
            sessionId = cmd.sessionId;
            reply(ws, cmd, { session: { cwd, id: sessionId, name: '语音实测', messageCount: 1 }, state: { isStreaming: false }, messages: { messages: [] }, controls: { runtimeId: 'bound-voice', revision: 1, queue: { steering: [], followUp: [] }, extension: { statuses: [], widgets: [] }, recoveries: [] } }); return true;
        }
        if (cmd.type === 'prepare_realtime_agent_voice') { reply(ws, cmd, { ticket: 'fixture-ticket', sessionId, runtimeId: 'bound-voice' }); return true; }
        if (cmd.type === 'open_realtime_voice') {
            socket = ws; opens.push(cmd);
            reply(ws, cmd, { controlsVersion: 2, agentInputPreview: true, agentContinuousReading: cmd.continuousReading, outputSampleRate: 24000, config: cmd.session }); return true;
        }
        if (!cmd.type.startsWith('realtime_voice_') && cmd.type !== 'close_realtime_voice') return false;
        commands.push(cmd.type);
        if (cmd.type === 'realtime_voice_audio') { frames.push(cmd.sequence); return true; }
        if (cmd.type === 'realtime_voice_hold_begin' && cmd.sequence === 2 && width === 1440) {
            delayedBegin = () => reply(ws, cmd, { targetId: 'hold_2' });
            return true;
        }
        if (cmd.type === 'realtime_voice_hold_release') {
            released = cmd;
            const turnId = `hold_${cmd.sequence}`;
            push({ type: 'agent.boundary', turnId });
            push({ type: 'agent.input', stage: 'final', turnId, text: '查看 voice 点 js' });
            push({ type: 'agent.review', stage: 'ready', reviewId: 'immutable-review', turnId, text: '查看 voice 点 js' });
        }
        if (cmd.type === 'realtime_voice_review') {
            reviews.push(cmd);
            push({ type: 'agent.review', stage: 'closed', turnId: cmd.turnId, reviewId: cmd.reviewId, reason: 'confirmed' });
            push({ type: 'agent.input', stage: 'pending', turnId: cmd.turnId, text: cmd.text });
            agent({ type: 'receipt', operation: { turnId: cmd.turnId, inputText: cmd.text, action: 'submit', route: 'prompt', status: 'accepted' }, text: '已接收' });
        }
        if (cmd.type === 'realtime_voice_played') {
            played.push(cmd.passageId);
            if (cmd.passageId === 5) {
                agent({ type: 'reading', answerRevision: 1, cursor: { index: 1, total: 2 }, text: '第一处调用。' });
                push({ type: 'agent.playout', stage: 'queued', answerRevision: 1, passageId: 6 });
                push({ type: 'response.created', responseId: 'second', passageId: 6, answerRevision: 1 });
                push({ type: 'response.audio.delta', responseId: 'second', delta: Buffer.alloc(4800).toString('base64') });
                push({ type: 'response.done', responseId: 'second', status: 'completed' });
            }
        }
        if (cmd.type === 'realtime_voice_next') { next.push(cmd); agent({ type: 'reading', answerRevision: 1, cursor: { index: 2, total: 2 }, text: '第二处调用。' }); }
        reply(ws, cmd, {}); return true;
    } });
    const { context, page } = f;
    try {
        await context.grantPermissions(['microphone'], { origin: base });
        await page.addInitScript(() => {
            localStorage.setItem('pi.workspace.language', 'zh-CN'); window.voiceStreams = [];
            const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
            navigator.mediaDevices.getUserMedia = async constraints => { const stream = await original(constraints); window.voiceStreams.push(stream); return stream; };
        });
        await page.route('**/api/pi/status', route => route.fulfill({ json: { ok: true, realtimeVoice: true, realtimeVoiceAgent: true, defaultProject: cwd, projectRoots: ['/synthetic'] } }));
        await page.route('**/api/pi/composer/realtime-voice', route => route.fulfill({ json: { models: [model], revision: 'v2', controlsVersion: 2, agentContinuousReading: true } }));
        await f.go();
        await page.locator('#pi-realtime-voice-button').click();
        const dialog = page.locator('#pi-realtime-voice-dialog'), bar = page.locator('.pi-rtv-call-bar');
        await dialog.locator('.pi-rtv-options summary').click();
        if (width === 320) {
            await dialog.getByRole('button', { name: '试麦三秒' }).click();
            await dialog.getByText('说句话，看看电平').waitFor();
            await page.waitForFunction(() => window.voiceStreams.length && window.voiceStreams[0].getTracks().every(t => t.readyState === 'ended'));
            assert.equal(opens.length, 0); assert.equal(frames.length, 0);
        }
        await dialog.getByLabel('对话模式', { exact: true }).selectOption('hold_to_talk');
        await dialog.getByLabel('先校对文字再发给伙伴').check();
        await dialog.getByRole('button', { name: '开始通话', exact: true }).click();
        const hold = bar.locator('.pi-rtv-hold'); await hold.waitFor();
        assert.equal(opens[0].session.turnDetection, 'hold_to_talk'); assert.equal(opens[0].session.reviewTranscript, true);
        await delay(110); assert.deepEqual(frames, []);
        const box = await hold.boundingBox(); const x = box.x + box.width / 2, y = box.y + box.height / 2;
        await page.mouse.move(x, y); await page.mouse.down(); await delay(350);
        await page.mouse.move(x, box.y - 12); await page.mouse.up();
        await page.waitForFunction(() => !document.querySelector('.pi-rtv-call-bar .pi-rtv-hold').disabled);
        assert.ok(frames.includes(1)); assert.equal(commands.filter(c => c.endsWith('hold_cancel')).length, 1);
        assert.ok(!commands.includes('realtime_voice_hold_release'));
        await hold.focus(); await page.keyboard.down('Space'); await delay(350); await page.keyboard.up('Space');
        if (width === 1440) {
            assert.ok(delayedBegin); assert.ok(!frames.includes(2)); delayedBegin();
        }
        await bar.getByRole('button', { name: '校对这句话' }).waitFor();
        const captured = frames.length; await delay(120);
        assert.equal(frames.length, captured);
        if (width === 1440) { assert.ok(!frames.includes(2)); assert.ok(released.tail?.length); }
        else assert.ok(frames.includes(2));
        assert.equal(await page.evaluate(() => window.voiceStreams.at(-1).getAudioTracks()[0].enabled), false);
        await bar.getByRole('button', { name: '校对这句话' }).click();
        const editor = dialog.getByLabel('校对这句话', { exact: true });
        assert.equal(await editor.inputValue(), '查看 voice 点 js'); await editor.fill('查看 voice.js');
        assert.equal(reviews.length, 0);
        await dialog.getByRole('button', { name: '确认并发送' }).evaluate(el => { el.click(); el.click(); });
        await dialog.getByRole('log').getByText('查看 voice.js', { exact: true }).waitFor();
        assert.deepEqual(reviews.map(r => [r.turnId, r.text]), [['hold_2', '查看 voice.js']]);
        agent({ type: 'result', answerRevision: 1, text: '找到两处调用。', cursor: { index: 0, total: 2 } });
        push({ type: 'agent.playout', stage: 'queued', answerRevision: 1, passageId: 5 });
        push({ type: 'response.created', responseId: 'r', answerRevision: 1, passageId: 5 });
        push({ type: 'response.audio.delta', responseId: 'r', delta: Buffer.alloc(4800).toString('base64') });
        push({ type: 'response.done', responseId: 'r', status: 'completed' });
        await dialog.getByText('第 2/3 段', { exact: true }).waitFor();
        await dialog.getByText('本段已播完', { exact: true }).waitFor();
        assert.equal(opens[0].continuousReading, true); assert.deepEqual(played, [5, 6]); assert.deepEqual(next, []);
        const nextButton = dialog.getByRole('button', { name: '跳到下一段', exact: true });
        await nextButton.evaluate(el => { el.click(); el.click(); });
        await dialog.getByText('第 3/3 段', { exact: true }).waitFor();
        assert.equal(next.length, 1); assert.equal(next[0].expectedIndex, 1); assert.ok(next[0].operationId);
        await dialog.locator('.pi-rtv-measure summary').click();
        const stats = dialog.locator('.pi-rtv-measure pre');
        assert.match(await stats.textContent(), /收句到转写.*n=1/); assert.match(await stats.textContent(), /提交到回执.*n=1/);
        assert.match(await stats.textContent(), /结果到首次排播.*n=1/);
        await dialog.getByRole('button', { name: '误打断', exact: true }).click(); assert.match(await stats.textContent(), /误打断 1/);
        await dialog.getByLabel('收听方式').selectOption('speaker'); assert.match(await stats.textContent(), /误打断 0/);
        assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
        await page.keyboard.press('Escape'); await bar.waitFor();
        await page.evaluate(() => window.voiceStreams.at(-1).getAudioTracks()[0].dispatchEvent(new Event('ended')));
        await dialog.getByText('麦克风已断开。选择输入设备，再开始通话。', { exact: true }).waitFor();
        await page.waitForFunction(() => window.voiceStreams.every(s => s.getTracks().every(t => t.readyState === 'ended')));
        assert.equal(opens.length, 1); assert.deepEqual(f.errors, []);
    } finally { await context.close(); }
}
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
    try { for (const width of [1440, 320]) await run(browser, width); }
    finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
