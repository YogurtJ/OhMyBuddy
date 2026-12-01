'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { once } = require('node:events');
const { WebSocket, WebSocketServer } = require('ws');
const express = require('express');
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-voice-agent-')));
const agent = path.join(root, 'agent');
process.env.PI_CODING_AGENT_DIR = agent;
process.env.PI_PROJECT_ROOTS = root;
process.env.PI_OFFLINE = '1';
process.env.PI_WEB_TOKEN = 'voice-test-fixture';
const { createPiAgentGateway } = require('../server/pi-agent-routes');

async function until(fn) {
    const end = Date.now() + 20000;
    while (Date.now() < end) { const result = fn(); if (result) return result; await new Promise(r => setTimeout(r, 25)); }
    throw new Error('timed out waiting for synthetic voice agent');
}

test('agent call controls the original native worker and hangup permits queued work to finish', { timeout: 60000 }, async t => {
    const requests = [], held = [];
    const hello = 'Hello，能听到吗？', greeting = '能听到，你说吧。';
    const longTask = '请按天整理三个城市的行程。'.repeat(18) + '最后一天我要坐早班火车，请留出换乘时间。';
    const itinerary = '已把换乘时间留在最后一天。';
    let scriptedInput;
    const menu = Array.from({ length: 54 }, (_, i) => `第${i + 1}步，午饭先找能预约素食套餐的餐厅。`).join('\n\n');
    function complete(res, content = '37 × 19 = 703') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream' });
        res.end(`data: ${JSON.stringify({ id: 'fixture', model: 'reasoner', object: 'chat.completion.chunk', choices: [{ index: 0, delta: { role: 'assistant', content }, finish_reason: 'stop' }] })}\n\ndata: [DONE]\n\n`);
    }
    const provider = http.createServer(async (req, res) => {
        let body = ''; for await (const chunk of req) body += chunk;
        const request = JSON.parse(body); requests.push(request);
        const last = JSON.stringify(request.messages.at(-1)?.content);
        if (requests.length === 1 || last.includes(hello)) held.push(res);
        else complete(res, last.includes(longTask) ? itinerary : last.includes('午饭改成素食') ? menu : undefined);
    });
    provider.listen(0, '127.0.0.1'); await once(provider, 'listening');
    fs.mkdirSync(agent, { recursive: true });
    fs.writeFileSync(path.join(agent, 'settings.json'), JSON.stringify({ defaultProvider: 'fixture', defaultModel: 'reasoner', compaction: { enabled: false } }));
    fs.writeFileSync(path.join(agent, 'models.json'), JSON.stringify({ providers: { fixture: { api: 'openai-completions', baseUrl: `http://127.0.0.1:${provider.address().port}/v1`, apiKey: 'fixture', models: [{ id: 'reasoner', input: ['text'], contextWindow: 32000, maxTokens: 256 }] } } }));
    const upstream = new WebSocketServer({ port: 0, host: '127.0.0.1' }); await once(upstream, 'listening');
    const upstreamItems = [];
    const mathAudio = Buffer.from([2, 0, 3, 0]).toString('base64');
    const statusAudio = Buffer.from([4, 0, 5, 0]).toString('base64');
    upstream.on('connection', ws => {
        const emit = (type, fields = {}) => ws.send(JSON.stringify({ type, ...fields }));
        emit('session.created', { session: { id: 'test' } });
        let utterances = 0;
        ws.on('message', raw => {
            const cmd = JSON.parse(raw);
            if (cmd.type === 'session.update') emit('session.updated', { session: { id: 'test' } });
            if (cmd.type === 'conversation.item.create') { upstreamItems.push(cmd.item); emit('conversation.item.created', { item: cmd.item }); }
            if (cmd.type === 'response.create') {
                const parent = upstreamItems.at(-1), id = `resp-${parent.id}`, item = { id: `msg-${parent.id}`, type: 'message', role: 'assistant' };
                emit('response.created', { response: { id } }); emit('conversation.item.created', { item, previous_item_id: parent.id });
                emit('response.output_item.added', { response_id: id, output_index: 0, item });
                const text = parent.content?.[0]?.text || '';
                const delta = text.includes('刚做完。') ? statusAudio : text.includes('703') ? mathAudio : Buffer.alloc(2).toString('base64');
                const frame = { event_id: 'frame-' + id, response_id: id, item_id: item.id, output_index: 0, delta };
                emit('response.audio.delta', frame); emit('response.audio.delta', frame);
                emit('response.audio_transcript.done', { response_id: id, item_id: item.id, transcript: text });
                emit('response.done', { response: { id, status: 'completed', output: [item] } });
            }
            if (cmd.type !== 'input_audio_buffer.append') return;
            if (scriptedInput) {
                for (const { type, ...fields } of scriptedInput) emit(type, fields);
                scriptedInput = null;
                return;
            }
            const index = ++utterances, item_id = `original-audio-${index}`, response_id = `server-response-${index}`;
            emit('input_audio_buffer.speech_started', { item_id }); emit('input_audio_buffer.speech_stopped', { item_id });
            emit('input_audio_buffer.committed', { item_id });
            emit('conversation.item.created', { item: { id: item_id, role: 'user', type: 'message', content: [{ type: 'input_audio' }] } });
            emit('conversation.item.input_audio_transcription.completed', { item_id, content_index: 0, transcript: ['请计算 37 × 19。', '帮我查一下状态。', '重新播报', '读下一段。', '暂停播报。', '703。', '37 × 19 = 703，再看另一份报告。', '等一下，午饭改成素食。'][index - 1] });
            emit('response.created', { response: { id: response_id, modalities: ['text'] } });
            // A voice model can answer without requesting any tool. This must still enter the selected Pi worker.
            emit('response.text.delta', { response_id, delta: '我去查一下' });
            emit('response.audio.delta', { response_id, item_id: 'unowned', delta: Buffer.from('unowned-provider-audio').toString('base64') });
            emit('response.done', { response: { id: response_id, status: 'completed', output: [] } });
        });
    });
    let bridge;
    const { PiRealtimeVoiceService } = require('../server/pi-realtime-voice-service');
    const voice = new PiRealtimeVoiceService({ createModelRuntime: async () => ({ getAuth: async () => ({ auth: { apiKey: 'voice-fixture' } }) }) });
    const modelId = 'fixture-voice', revision = 'fixture-1';
    voice.catalog = async () => ({ revision, models: [{ id: modelId, modelId: 'qwen-audio-3.0-realtime-plus', provider: 'fixture', baseUrl: `http://127.0.0.1:${upstream.address().port}`, name: 'Fixture voice' }] });
    const open = voice.openSession.bind(voice);
    voice.openSession = (input, emit, signal, bound) => { bridge = bound; return open(input, emit, signal, bound); };
    const gateway = createPiAgentGateway({ realtimeVoiceService: voice });
    const app = express(); app.use(express.json()); gateway.mount(app);
    const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
    const wss = gateway.attachWebSocket(server);
    t.after(async () => {
        for (const res of held) if (!res.writableEnded) res.destroy();
        for (const s of wss.clients) s.terminate();
        await gateway.dispose(); await new Promise(r => upstream.close(r)); provider.closeAllConnections(); server.closeAllConnections();
        await Promise.all([new Promise(r => server.close(r)), new Promise(r => provider.close(r))]);
        fs.rmSync(root, { recursive: true, force: true });
    });
    async function connect() {
        const socket = new WebSocket(`ws://127.0.0.1:${server.address().port}/api/pi/ws`), messages = [];
        socket.on('message', raw => messages.push(JSON.parse(raw)));
        await once(socket, 'open');
        let seq = 0;
        return { socket, messages, async command(type, fields = {}) {
            const id = String(++seq); socket.send(JSON.stringify({ type, id, token: 'voice-test-fixture', ...fields }));
            return until(() => messages.find(m => m.id === id && m.type === 'response'));
        } };
    }
    const session = await gateway.store.createSession(root, '语音原线程');
    const main = await connect(), call = await connect();
    const opened = await main.command('open_session', { cwd: root, sessionId: session.id });
    assert.equal(opened.success, true, opened.error);
    const ticket = await main.command('prepare_realtime_agent_voice');
    assert.equal(ticket.data.runtimeId, opened.data.controls.runtimeId);
    assert.equal((await call.command('open_realtime_voice', { agentTicket: ticket.data.ticket, cwd: root, modelId, revision, confirmed: true })).success, true);
    assert.equal((await call.command('prompt', { message: 'unbound' })).success, false);
    assert.equal(gateway.supervisor.workers.size, 1);
    bridge.beginTurn('first');
    const command = { action: 'submit', text: '只查看，不修改', turnId: 'first' };
    assert.equal((await bridge.dispatch(command)).status, 'accepted');
    assert.equal((await bridge.dispatch(command)).status, 'duplicate');
    await until(() => held.length && main.messages.some(m => m.type === 'agent_start'));
    bridge.beginTurn('during');
    assert.equal((await bridge.dispatch({ action: 'follow_up', text: '做完再总结', turnId: 'during' })).status, 'queued');
    await until(() => call.messages.some(m => m.type === 'gateway_realtime_agent_voice' && m.event.type === 'receipt'));
    call.socket.close(); await once(call.socket, 'close');
    complete(held[0]);
    await until(() => requests.length >= 2 && main.messages.some(m => m.type === 'agent_settled'));
    const history = await main.command('get_messages'); assert.equal(history.success, true);
    const userRows = history.data.messages.filter(m => m.role === 'user').map(m => m.content.map(b => b.text || '').join(''));
    assert.deepEqual(userRows, ['只查看，不修改', '做完再总结']);
    assert.ok(requests.every(r => r.model === 'reasoner'));
    assert.equal(gateway.supervisor.workers.size, 1);
    await assert.rejects(bridge.dispatch({ action: 'submit', text: 'late', turnId: 'late' }));
    const next = await connect();
    const nextTicket = await main.command('prepare_realtime_agent_voice');
    const ready = await next.command('open_realtime_voice', { agentTicket: nextTicket.data.ticket, cwd: root, modelId, revision, confirmed: true, continuousReading: true });
    assert.equal(ready.data.agentContinuousReading, true);
    const spoken = []; bridge.subscribe(e => spoken.push(e));
    assert.equal((await next.command('realtime_voice_audio', { audio: Buffer.alloc(640).toString('base64') })).success, true);
    await until(() => next.messages.some(m => m.event?.type === 'response.audio.delta' && m.event.delta === mathAudio));
    await until(() => next.messages.some(m => m.type === 'gateway_realtime_agent_voice' && m.event.type === 'result'));
    assert.deepEqual(spoken.filter(e => e.type === 'result'), [{ type: 'result', text: '37 × 19 = 703', answerRevision: 1 }]);
    const mathReceipt = next.messages.find(m => m.event?.operation?.inputText === '请计算 37 × 19。');
    const previewStages = next.messages.filter(m => m.event?.type === 'agent.input' && m.event.turnId === mathReceipt.event.operation.turnId);
    assert.deepEqual(previewStages.slice(0, 3).map(m => m.event.stage), ['waiting', 'final', 'pending']);
    assert.ok(!next.messages.some(m => m.event?.type === 'conversation.item.input_audio_transcription.completed'));
    assert.ok(!next.messages.some(m => m.event?.delta === '我去查一下'));
    assert.ok(requests.some(r => r.messages.some(m => m.role === 'system' && JSON.stringify(m.content).includes('口播摘要'))), 'the native reasoner received the speech brief');
    assert.ok(!JSON.stringify(requests).includes('OMB_VOICE_PROMPT'));
    const requestCount = requests.length;
    await next.command('realtime_voice_audio', { audio: Buffer.alloc(640).toString('base64') });
    await until(() => next.messages.some(m => m.event?.type === 'response.audio.delta' && m.event.delta === statusAudio));
    await until(() => next.messages.some(m => m.event?.operation?.route === 'status' && m.event.text.includes('703')));
    await next.command('realtime_voice_audio', { audio: Buffer.alloc(640).toString('base64') });
    await until(() => next.messages.filter(m => m.event?.type === 'response.audio.delta' && m.event.delta === mathAudio).length === 2);
    const returnedAudio = next.messages.filter(m => m.event?.type === 'response.audio.delta');
    assert.ok(returnedAudio.length >= 2);
    for (const frame of returnedAudio) {
        const previous = next.messages.slice(0, next.messages.indexOf(frame));
        assert.ok(previous.some(m => m.event?.type === 'response.created' && m.event.responseId === frame.event.responseId), 'browser PCM queue is open before verified audio');
    }
    assert.equal(requests.length, requestCount);
    assert.equal((await next.command('realtime_voice_replay', { answerRevision: 2 })).success, false);
    assert.equal((await next.command('realtime_voice_replay', { answerRevision: 1 })).success, true);
    await until(() => next.messages.filter(m => m.event?.type === 'response.audio.delta' && m.event.delta === mathAudio).length === 3);
    const traces = next.messages.map(m => m.event).filter(e => e?.type === 'agent.playout' && e.answerRevision === 1);
    assert.deepEqual(traces.filter(e => e.passageId === traces[0].passageId).map(e => e.stage), ['queued', 'first_frame', 'stream_done']);
    assert.ok(next.messages.some(m => m.event?.type === 'response.created' && m.event.answerRevision === 1 && m.event.passageId === traces[0].passageId));
    assert.equal(requests.length, requestCount);
    const beforeControls = requests.length;
    for (const index of [4, 5]) {
        await next.command('realtime_voice_audio', { audio: Buffer.alloc(640).toString('base64') });
        await until(() => next.messages.some(m => m.event?.type === 'agent.input' && m.event.turnId === `original-audio-${index}` && m.event.stage === 'clear'));
    }
    assert.equal(requests.length, beforeControls);
    assert.ok(!next.messages.some(m => m.event?.delta === Buffer.from('unowned-provider-audio').toString('base64')));
    const audible = traces[0].passageId;
    const micFrame = { playoutId: audible, audio: Buffer.alloc(6400, 9).toString('base64') };
    await next.command('realtime_voice_audio', micFrame);
    await until(() => next.messages.some(m => m.event?.type === 'agent.echo' && m.event.turnId === 'original-audio-6' && m.event.outcome === 'ignored'));
    await next.command('realtime_voice_audio', micFrame);
    await until(() => next.messages.some(m => m.event?.type === 'agent.echo' && m.event.outcome === 'unclear'));
    assert.equal(requests.length, beforeControls, 'the strong model received zero new requests from the echo or unclear overlap');
    assert.equal((await next.command('realtime_voice_review', { turnId: 'original-audio-7', reviewId: 'stale', decision: 'confirm', text: 'late' })).success, false);
    const controlHistory = await main.command('get_messages');
    assert.deepEqual(controlHistory.data.messages.filter(m => m.role === 'user').map(m => m.content.map(b => b.text || '').join('')), [...userRows, '请计算 37 × 19。']);
    await next.command('realtime_voice_audio', { ...micFrame, nearVoice: true });
    await until(() => next.messages.some(m => m.event?.operation?.inputText === '等一下，午饭改成素食。'));
    await until(() => requests.length === beforeControls + 1 && next.messages.some(m => m.event?.type === 'result' && m.event.answerRevision === 2));
    const menuResult = next.messages.find(m => m.event?.type === 'result' && m.event.answerRevision === 2).event;
    assert.ok(menuResult.cursor.total >= 3);
    const pages = [];
    for (let index = 0; index <= menuResult.cursor.total; index++) {
        const audio = (await until(() => next.messages.filter(m => m.event?.type === 'response.created' && m.event.answerRevision === 2)[index])).event;
        await until(() => next.messages.some(m => m.event?.type === 'response.done' && m.event.responseId === audio.responseId));
        assert.equal(next.messages.filter(m => m.event?.responseId === audio.responseId && m.event.type === 'response.audio.delta').length, 1);
        pages.push(upstreamItems.find(item => 'resp-' + item.id === audio.responseId).content[0].text);
        const upcoming = bridge.lastAnswer.peekNext();
        if (upcoming) {
            await until(() => upstreamItems.some(item => item.content?.[0]?.text === upcoming));
            assert.equal(bridge.lastAnswer.cursor().index, index, 'lookahead cannot move the reading cursor');
            assert.equal(next.messages.filter(m => m.event?.type === 'response.created' && m.event.answerRevision === 2).length, index + 1, 'prepared speech is still private');
        }
        const end = { answerRevision: 2, passageId: audio.passageId };
        assert.equal(bridge.lastAnswer.cursor().index, index, 'model completion alone cannot advance reading');
        assert.equal((await next.command('realtime_voice_played', end)).data.accepted, index < menuResult.cursor.total);
        assert.equal((await next.command('realtime_voice_played', end)).data.accepted, false);
    }
    assert.equal(pages.join('').replace(/\s+/gu, ''), menu.replace(/\s+/gu, ''));
    assert.equal(requests.length, beforeControls + 1);
    const initialCount = requests.length;
    async function microphone(events) {
        assert.equal(scriptedInput, null);
        scriptedInput = events;
        await next.command('realtime_voice_audio', { audio: Buffer.alloc(6400, 8).toString('base64'), playoutId: 0 });
        await until(() => !scriptedInput);
    }
    const start = item_id => ({ type: 'input_audio_buffer.speech_started', item_id });
    const finish = (item_id, transcript) => {
        const final = { type: 'conversation.item.input_audio_transcription.completed', item_id, transcript };
        return [{ type: 'input_audio_buffer.speech_stopped', item_id }, { type: 'input_audio_buffer.committed', item_id }, final, final];
    };
    scriptedInput = null;
    await microphone([start('hello'), ...finish('hello', hello)]);
    await until(() => held.length === 2);
    await microphone([start('long-task')]);
    await until(() => next.messages.some(m => m.event?.type === 'input_audio_buffer.speech_started' && m.event.itemId === 'long-task'));
    complete(held[1], greeting);
    const greetingEvent = (await until(() => next.messages.find(m => m.event?.type === 'result' && m.event.text === greeting))).event;
    await microphone(finish('long-task', longTask));
    const accepted = (await until(() => next.messages.find(m => m.event?.operation?.turnId === 'long-task'))).event.operation;
    assert.deepEqual([accepted.status, accepted.route, accepted.inputText], ['accepted', 'prompt', longTask]);
    await until(() => next.messages.some(m => m.event?.type === 'response.created' && m.event.answerRevision === greetingEvent.answerRevision + 1));
    assert.equal(upstreamItems.filter(item => item.content[0].text === greeting).length, 0);
    assert.equal(next.messages.filter(m => m.event?.type === 'agent.review').length, 0);
    assert.equal(next.messages.filter(m => m.event?.operation?.turnId === 'long-task').length, 1);
    assert.equal(requests.length, initialCount + 2);
    assert.ok(upstreamItems.some(item => item.content[0].text === itinerary));
    const closed = once(next.socket, 'close'); main.socket.close(); await closed;
    await assert.rejects(bridge.dispatch({ action: 'submit', text: 'late', turnId: 'after-close' }));
    const reopened = await connect();
    const reloaded = await reopened.command('open_session', { cwd: root, sessionId: session.id });
    const mathRows = reloaded.data.messages.messages.filter(m => m.role === 'user' && m.content.some(b => b.text === '请计算 37 × 19。'));
    assert.equal(mathRows.length, 1);
    assert.deepEqual(reloaded.data.messages.messages.filter(m => m.role === 'user').slice(-2).map(m => m.content[0].text), [hello, longTask]);
    assert.equal(reloaded.data.messages.messages.filter(m => m.role === 'user' && m.content.some(b => b.text === longTask)).length, 1);
    assert.equal(reloaded.data.messages.messages.filter(m => m.role === 'user' && m.content.some(b => b.text === '等一下，午饭改成素食。')).length, 1);
    assert.equal(requests.filter(r => r.messages.at(-1)?.role === 'user' && JSON.stringify(r.messages.at(-1).content).includes('37 × 19')).length, 1);
});
