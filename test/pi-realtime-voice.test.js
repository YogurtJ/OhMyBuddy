const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const express = require('express');
const { WebSocket, WebSocketServer } = require('ws');
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-realtime-test-')));
process.env.PI_CODING_AGENT_DIR = path.join(root, 'agent');
process.env.PI_PROJECT_ROOTS = root;
process.env.PI_WEB_TOKEN = 'synthetic-realtime-access';
const { MediaProviderService } = require('../server/media-provider-service');
const { PiRealtimeVoiceService, realtimeModels, realtimeWsUrl } = require('../server/pi-realtime-voice-service');
const pcm = Buffer.alloc(640).toString('base64');
test.after(() => fs.rmSync(root, { recursive: true, force: true }));

async function fixture(t, options = {}) {
    const wss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
    await once(wss, 'listening');
    const received = [], peers = [], events = [], values = new Map();
    wss.on('connection', (ws, req) => {
        peers.push(ws);
        assert.equal(req.headers.authorization, 'Bearer synthetic-private-key');
        const remote = options.openai ? 'gpt-realtime-2.1' : 'qwen-audio-3.0-realtime-plus';
        assert.equal(req.url, `${options.openai ? '/v1' : '/api-ws/v1'}/realtime?model=${remote}`);
        const defaults = { id: 'synthetic', input_audio_transcription: { model: 'fun-asr' } };
        ws.send(JSON.stringify({ type: 'session.created', session: defaults }));
        ws.on('message', raw => {
            const message = JSON.parse(raw); received.push(message);
            if (message.type === 'session.update' && !options.noReady) {
                const session = { ...defaults, ...message.session };
                if (options.disableAsr || !session.input_audio_transcription?.model) delete session.input_audio_transcription;
                if (options.openai && options.disableAsr) session.audio.input.transcription = null;
                ws.send(JSON.stringify({ type: 'session.updated', session }));
            }
        });
    });
    const credentials = { list: async () => new Set(values.keys()), save: async (id, key) => values.set(id, key), get: async id => values.get(id), remove: async id => values.delete(id) };
    const providers = new MediaProviderService({ directory: fs.mkdtempSync(path.join(root, 'media-')), credentials, clean: false });
    const runtime = { getAvailable: async () => [], getModels: () => [] };
    const service = new PiRealtimeVoiceService({ createModelRuntime: async () => runtime, providerService: providers, handshakeTimeoutMs: 200, ...options });
    const stamp = () => ({ confirmed: true, expectedRevision: providers.read().revision });
    const model = options.openai
        ? { id: 'openai-rt', name: 'GPT-Realtime-2.1', remoteModel: 'gpt-realtime-2.1', providerId: 'qwen', protocol: 'openai-realtime', turnDetection: 'push_to_talk' }
        : { id: 'qwen-rt', name: 'Qwen realtime', remoteModel: 'qwen-audio-3.0-realtime-plus', providerId: 'qwen', protocol: 'qwen-realtime', voice: 'longanqian', turnDetection: 'push_to_talk' };
    await service.saveModel({ ...stamp(), model, provider: { id: 'qwen', name: 'Qwen', baseUrl: `http://127.0.0.1:${wss.address().port}`, auth: { mode: 'bearer' } }, apiKey: 'synthetic-private-key' });
    const input = async () => { const c = await service.catalog(); return { confirmed: true, modelId: c.models[0].id, revision: c.revision }; };
    t.after(async () => { await service.dispose(); for (const ws of peers) ws.terminate(); await new Promise(resolve => wss.close(resolve)); });
    return { service, providers, stamp, model, input, peers, received, events, wss };
}

const until = async predicate => {
    const end = Date.now() + 2000;
    while (!predicate()) { if (Date.now() > end) throw Error('Timed out waiting for fixture event'); await new Promise(resolve => setTimeout(resolve, 5)); }
};

test('Qwen native catalog and URLs use exact provider domains and native WS paths', () => {
    const m = { provider: 'qwen', id: 'qwen3.8-max', baseUrl: 'https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1' };
    assert.equal(realtimeModels([m, { ...m, provider: 'evil', baseUrl: 'https://dashscope.aliyuncs.com.evil' }], [m, { provider: 'evil' }]).length, 1);
    const { wsUrl } = realtimeWsUrl(m.baseUrl, 'qwen-audio-3.0-realtime-plus');
    assert.equal(wsUrl.href, 'wss://token-plan.cn-beijing.maas.aliyuncs.com/api-ws/v1/realtime?model=qwen-audio-3.0-realtime-plus');
});

test('duplex connection holds shared credentials until socket close, uses PCM and projects speech/transcripts', async t => {
    const f = await fixture(t), input = await f.input();
    const session = await f.service.openSession(input, event => f.events.push(event));
    const ready = await session.ready;
    assert.equal(ready.inputSampleRate, 16000); assert.equal(ready.outputSampleRate, 24000);
    assert.equal(f.providers.active, 1); assert.equal(f.service.sessions.size, 1);
    await assert.rejects(f.service.saveModel({ ...f.stamp(), model: f.model }), /finish the current operation/);
    assert.equal(JSON.stringify(await f.service.configuration()).includes('synthetic-private-key'), false);
    assert.deepEqual(await f.providers.catalogModels(), []);
    assert.equal(f.received[0].session.turn_detection, null);
    assert.equal(f.received[0].session.input_audio_format, 'pcm');
    assert.equal(f.received[0].session.tools, undefined);
    await session.handle({ type: 'realtime_voice_audio', audio: pcm });
    await session.handle({ type: 'realtime_voice_commit' });
    await until(() => f.received.length === 4);
    assert.deepEqual(f.received.slice(1).map(e => e.type), ['input_audio_buffer.append', 'input_audio_buffer.commit', 'response.create']);
    for (const event of [{ type: 'input_audio_buffer.speech_started', item_id: 'u' }, { type: 'conversation.item.input_audio_transcription.completed', item_id: 'u', transcript: '<user>' }, { type: 'response.audio.delta', response_id: 'r', delta: pcm }]) f.peers[0].send(JSON.stringify(event));
    await until(() => f.events.length === 3);
    assert.equal(f.events[1].event.transcript, '<user>');
    assert.equal(f.events[2].event.delta, pcm);
    await assert.rejects(session.handle({ type: 'realtime_voice_audio', audio: 'invalid' }), /格式无效/);
    await session.dispose(); assert.equal(f.providers.active, 0); assert.equal(f.service.sessions.size, 0);
    await f.service.saveModel({ ...f.stamp(), model: f.model });
    await assert.rejects(f.service.openSession(input, () => {}), /配置已变化/);
    assert.equal(f.peers.length, 1);
});

test('OpenAI Realtime uses the GA protocol, resamples microphone frames, and projects audio and captions', async t => {
    const f = await fixture(t, { openai: true });
    const input = await f.input();
    const session = await f.service.openSession(input, event => f.events.push(event));
    const ready = await session.ready;
    assert.equal(ready.inputSampleRate, 16000);
    assert.equal(ready.outputSampleRate, 24000);
    const update = f.received[0].session;
    assert.deepEqual(update.audio.input, { format: { type: 'audio/pcm', rate: 24000 }, transcription: { model: 'gpt-4o-mini-transcribe' }, turn_detection: null });
    assert.equal(update.audio.output.voice, 'marin');
    assert.deepEqual(update.output_modalities, ['audio']);
    await session.handle({ type: 'realtime_voice_audio', audio: pcm });
    await session.handle({ type: 'realtime_voice_commit' });
    await until(() => f.received.length === 4);
    assert.equal(Buffer.from(f.received[1].audio, 'base64').length, 960);
    assert.deepEqual(f.received.slice(1).map(event => event.type), ['input_audio_buffer.append', 'input_audio_buffer.commit', 'response.create']);
    for (const event of [
        { type: 'conversation.item.input_audio_transcription.completed', item_id: 'u', transcript: '你好' },
        { type: 'response.output_audio.delta', response_id: 'r', delta: pcm },
        { type: 'response.output_audio_transcript.done', response_id: 'r', transcript: '你好！' }
    ]) f.peers[0].send(JSON.stringify(event));
    await until(() => f.events.length === 3);
    assert.deepEqual(f.events.map(packet => packet.event.type), ['conversation.item.input_audio_transcription.completed', 'response.audio.delta', 'response.audio_transcript.done']);
    assert.equal(f.events[1].event.delta, pcm);
    await session.dispose();
    assert.equal(f.providers.active, 0);
});

for (const turnDetection of ['semantic_vad', 'hold_to_talk']) {
    test(`OpenAI Agent call uses ${turnDetection}, dispatches once and plays only the verified Agent reply`, async t => {
        const f = await fixture(t, { openai: true });
        const dispatches = [];
        let publish;
        const bridge = {
            beginTurn() {},
            subscribe(listener) { publish = listener; return () => {}; },
            dispatch: async command => { dispatches.push(command); return { status: 'accepted', message: 'accepted' }; }
        };
        const session = await f.service.openSession({ ...await f.input(), session: { turnDetection } }, event => f.events.push(event), undefined, bridge);
        assert.equal((await session.ready).agentInputPreview, true);
        assert.equal((await f.service.catalog()).models[0].agentCompatible, true);
        const config = f.received[0].session;
        assert.deepEqual(config.output_modalities, ['text']);
        assert.deepEqual(config.tools, []);
        assert.equal(config.tool_choice, 'none');
        const manual = turnDetection === 'hold_to_talk';
        assert.deepEqual(config.audio.input.turn_detection, manual ? null : {
            type: 'semantic_vad', eagerness: 'auto', create_response: false, interrupt_response: false
        });
        const send = event => f.peers[0].send(JSON.stringify(event));
        const input = (type, fields = {}) => send({ type, item_id: 'spoken', ...fields });
        if (manual) {
            await session.handle({ type: 'realtime_voice_hold_begin', sequence: 1 });
            await session.handle({ type: 'realtime_voice_audio', sequence: 1, audio: pcm });
            await session.handle({ type: 'realtime_voice_hold_release', sequence: 1 });
            await until(() => f.received.some(e => e.type === 'input_audio_buffer.commit'));
            input('input_audio_buffer.committed');
        } else {
            input('input_audio_buffer.speech_started');
        }
        input('conversation.item.input_audio_transcription.delta', { delta: '检查' });
        input('conversation.item.input_audio_transcription.delta', { delta: '状态的记录' });
        await until(() => f.events.some(e => e.event?.text === '检查状态的记录'));
        assert.equal(dispatches.length, 0);
        if (!manual) input('input_audio_buffer.speech_stopped');
        input('conversation.item.input_audio_transcription.completed', { transcript: '检查状态的记录。' });
        input('input_audio_buffer.committed');
        input('conversation.item.input_audio_transcription.completed', { transcript: '检查状态的记录。' });
        await until(() => dispatches.length === 1);
        assert.deepEqual(dispatches, [{ turnId: manual ? 'hold_1' : 'spoken', action: 'submit', text: '检查状态的记录。' }]);
        assert.equal(f.received.filter(e => e.type === 'response.create').length, 0);

        const script = '检查已完成。';
        publish({ type: 'result', text: script, answerRevision: 1 });
        await until(() => f.received.some(e => e.type === 'response.create'));
        const request = f.received.find(e => e.type === 'response.create');
        assert.equal(request.response.conversation, 'none');
        assert.deepEqual(request.response.output_modalities, ['audio']);
        assert.deepEqual(request.response.input[0].content, [{ type: 'input_text', text: script }]);
        assert.equal(request.response.metadata.narration_id, request.event_id);
        const play = (id, metadata, transcript, finish = true) => {
            const item = { id: `item_${id}`, type: 'message', role: 'assistant' };
            send({ type: 'response.created', response: { id, metadata, output_modalities: ['audio'] } });
            send({ type: 'response.output_item.added', response_id: id, output_index: 0, item });
            send({ type: 'response.output_audio.delta', response_id: id, item_id: item.id, output_index: 0, content_index: 0, delta: pcm });
            send({ type: 'response.output_audio_transcript.done', response_id: id, item_id: item.id, transcript });
            if (finish) send({ type: 'response.done', response: { id, status: 'completed', output: [{ ...item, content: [{ type: 'output_audio', transcript }] }] } });
        };
        play('unsolicited', { narration_id: 'stale' }, script);
        play('verified', request.response.metadata, script);
        await until(() => f.events.some(e => e.event?.type === 'response.audio.delta'));
        assert.deepEqual(f.events.filter(e => e.event?.type === 'response.audio.delta').map(e => e.event.responseId), ['verified']);
        assert.equal(dispatches.length, 1);
        assert.equal(f.received.filter(e => e.type === 'response.create').length, 1);

        publish({ type: 'result', text: '下一项已完成。', answerRevision: 2 });
        await until(() => f.received.filter(e => e.type === 'response.create').length === 2);
        const second = f.received.filter(e => e.type === 'response.create').at(-1);
        play('wrong_words', second.response.metadata, '这不是 Agent 的回复。');
        await until(() => f.events.some(e => e.event?.stage === 'ended' && e.event.reason === 'wrong_narration'));
        assert.equal(f.events.filter(e => e.event?.type === 'response.audio.delta').length, 1);
    });
}

test('OpenAI Agent session fails closed when the upstream omits input transcription', async t => {
    const f = await fixture(t, { openai: true, disableAsr: true });
    const session = await f.service.openSession(await f.input(), () => {}, undefined, { dispatch() {}, subscribe() { assert.fail('Unverified session bound to Agent'); } });
    await assert.rejects(session.ready, /无法确认 Agent 协议状态/);
});

test('OpenAI PCM conversion preserves phase and samples across odd frame boundaries', () => {
    const { PcmUpsampler, connectionUrl } = require('../server/pi-realtime-voice-openai');
    const samples = Buffer.alloc(8);
    [0, 300, 600, -300].forEach((value, i) => samples.writeInt16LE(value, i * 2));
    const chunked = new PcmUpsampler();
    const result = Buffer.concat([chunked.push(samples.subarray(0, 2)), chunked.push(samples.subarray(2))]);
    assert.deepEqual(result, new PcmUpsampler().push(samples));
    assert.equal(result.length, 12);
    assert.equal(connectionUrl('https://api.openai.com/v1', 'gpt-realtime-2.1').wsUrl.href, 'wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1');
});

test('Agent mode wires Qwen typed items to the bridge and detaches on upstream hangup', async t => {
    const f = await fixture(t);
    let update, finish, unsubscribed = 0;
    const turns = [], dispatches = [];
    const bridge = {
        beginTurn: id => turns.push(id),
        dispatch: command => { dispatches.push(command); return new Promise(resolve => { finish = resolve; }); },
        subscribe: listener => { update = listener; return () => { unsubscribed++; }; }
    };
    const session = await f.service.openSession(await f.input(), event => f.events.push(event), undefined, bridge);
    await session.ready;
    assert.deepEqual(f.received[0].session.modalities, ['text']);
    assert.equal(Object.hasOwn(f.received[0].session, 'input_audio_transcription'), false);
    assert.equal(typeof update, 'function');
    await session.handle({ type: 'realtime_voice_text', text: '请继续检查测试。' });
    await until(() => dispatches.length === 1);
    assert.deepEqual(dispatches[0], { action: 'submit', text: '请继续检查测试。', turnId: turns[0] });
    const beforeClose = f.events.length;
    f.peers[0].close();
    await until(() => f.providers.active === 0);
    assert.equal(unsubscribed, 1);
    finish({ status: 'accepted', message: '旧回执' });
    update({ type: 'result', text: '旧更新' });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(f.received.length, 1, 'late receipts never start new output or work');
    assert.deepEqual(f.events.slice(beforeClose).map(event => event.type), ['gateway_realtime_voice_closed']);
});

test('hold-to-talk binds at press, cancellation sends zero upstream frames, review admits only the edited utterance once', async t => {
    const f = await fixture(t), requests = [], targets = [];
    const bridge = { beginTurn: id => targets.push(id), subscribe: () => () => {}, dispatch: async cmd => { requests.push(cmd); return { status: 'accepted', message: 'OK' }; } };
    const session = await f.service.openSession({ ...await f.input(), session: { turnDetection: 'hold_to_talk', reviewTranscript: true } }, e => f.events.push(e), undefined, bridge);
    const ready = await session.ready;
    assert.equal(ready.controlsVersion, 2); assert.equal(f.received[0].session.turn_detection, null);
    assert.ok(!Object.hasOwn(f.received[0].session, 'reviewTranscript'));
    const cmd = (type, fields = {}) => session.handle({ type: 'realtime_voice_' + type, ...fields });
    const audio = sequence => cmd('audio', { sequence, audio: pcm });
    await assert.rejects(audio(1));
    await cmd('hold_begin', { sequence: 1 }); await audio(1); await cmd('hold_cancel', { sequence: 1 });
    await assert.rejects(cmd('hold_release', { sequence: 1 })); await assert.rejects(cmd('hold_begin', { sequence: 1 }));
    assert.equal(f.received.length, 1);
    await cmd('hold_begin', { sequence: 2 }); assert.deepEqual(targets, ['hold_1', 'hold_2']);
    await audio(2); await assert.rejects(cmd('commit')); await cmd('hold_release', { sequence: 2 });
    await assert.rejects(audio(2)); await assert.rejects(cmd('hold_release', { sequence: 2 }));
    await until(() => f.received.some(e => e.type === 'input_audio_buffer.commit'));
    assert.deepEqual(f.received.map(e => e.type), ['session.update', 'input_audio_buffer.append', 'input_audio_buffer.commit']);
    const emit = (type, extra) => f.peers[0].send(JSON.stringify({ type, item_id: 'qwen', ...extra }));
    emit('input_audio_buffer.committed'); emit('conversation.item.input_audio_transcription.completed', { transcript: '改 abc' });
    await until(() => f.events.some(m => m.event?.type === 'agent.review'));
    const card = f.events.find(m => m.event?.type === 'agent.review').event;
    assert.equal(card.turnId, 'hold_2'); assert.equal(requests.length, 0);
    const action = { reviewId: card.reviewId, turnId: card.turnId, decision: 'confirm', text: '改 abc.ts' };
    await cmd('review', action); await assert.rejects(cmd('review', action));
    assert.deepEqual(requests, [{ turnId: 'hold_2', action: 'submit', text: '改 abc.ts' }]);
});

test('standalone quick release sends its exact held tail once and a cancelled successor adds no provider input', async t => {
    const f = await fixture(t);
    const session = await f.service.openSession({ ...await f.input(), session: { turnDetection: 'hold_to_talk' } }, () => {});
    await session.ready;
    const cmd = (type, sequence, extra = {}) => session.handle({ type: 'realtime_voice_hold_' + type, sequence, ...extra });
    await cmd('begin', 1); await cmd('release', 1, { tail: [pcm, pcm] });
    await until(() => f.received.some(e => e.type === 'response.create'));
    assert.equal(f.received.find(e => e.type === 'input_audio_buffer.append').audio, Buffer.alloc(1280).toString('base64'));
    await assert.rejects(cmd('release', 1, { tail: [pcm] }));
    await assert.rejects(cmd('begin', 2), /生成/);
    f.peers[0].send(JSON.stringify({ type: 'response.done', response: { id: 'solo-reply' } }));
    await until(() => !session.soloResponse);
    await cmd('begin', 2); await cmd('cancel', 2);
    assert.deepEqual(f.received.map(e => e.type), ['session.update', 'input_audio_buffer.append', 'input_audio_buffer.commit', 'response.create']);
});

test('Agent call rejects loss of advertised Qwen ASR at handshake before accepting mic frames', async t => {
    const f = await fixture(t, { disableAsr: true });
    const session = await f.service.openSession(await f.input(), () => {}, undefined, { subscribe() { throw Error('unexpected dispatch subscription'); }, dispatch() {} });
    await assert.rejects(session.ready, /未启用输入转录/);
    await until(() => f.providers.active === 0);
    assert.deepEqual(f.received.map(e => e.type), ['session.update']);
});

test('failed upstream setup sanitizes errors and releases the provider without replay', async t => {
    const f = await fixture(t, { noReady: true });
    const s = await f.service.openSession(await f.input(), () => {});
    await until(() => f.peers.length > 0);
    f.peers[0].send(JSON.stringify({ type: 'error', error: { message: 'synthetic-private-key', type: 'server_error' } }));
    await assert.rejects(s.ready, error => !error.message.includes('synthetic-private-key'));
    await s.dispose(); assert.equal(f.providers.active, 0); assert.equal(f.peers.length, 1);
});

test('cancel during credential lookup and shutdown do not dial a late upstream', async t => {
    const f = await fixture(t); const input = await f.input();
    let release;
    f.providers.credentials.get = () => new Promise(resolve => { release = () => resolve('synthetic-private-key'); });
    const signal = new AbortController();
    const opening = f.service.openSession(input, () => {}, signal.signal);
    await until(() => release); signal.abort();
    const stopping = f.service.dispose();
    assert.ok(f.service.active > 0); release();
    await assert.rejects(opening, /未发起连接/); await stopping;
    assert.equal(f.providers.active, 0); assert.equal(f.peers.length, 0);
});

test('capacity is reserved before catalog await; disconnect cancels handshake; source rebinding disables catalog', async t => {
    const f = await fixture(t, { maxSessions: 1, noReady: true }), input = await f.input();
    const first = f.service.openSession(input, () => {});
    await assert.rejects(f.service.openSession(input, () => {}), /数量已达上限/);
    const s = await first;
    const rejection = assert.rejects(s.ready, /取消/);
    await s.dispose(); await rejection; assert.equal(f.providers.active, 0);
    const p = f.providers.read().document.providers[0];
    const { models, credentialOrigin, ...fields } = p;
    await f.providers.saveProvider({ ...f.stamp(), provider: { ...fields, baseUrl: 'https://other.invalid' } });
    assert.equal((await f.service.catalog()).models.length, 0);
});

test('assembled gateway checks auth, origin, project and separate socket; tracks activity without workers', async t => {
    const f = await fixture(t);
    const { createPiAgentGateway } = require('../server/pi-agent-routes');
    const gateway = createPiAgentGateway({ realtimeVoiceService: f.service, mediaLabService: { providerService: f.providers } });
    const app = express(); app.use(express.json()); gateway.mount(app);
    const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
    const wss = gateway.attachWebSocket(server);
    t.after(async () => { for (const s of wss.clients) s.terminate(); await gateway.dispose(); await new Promise(resolve => server.close(resolve)); });
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(base + '/api/pi/composer/realtime-voice')).status, 401);
    const headers = { Authorization: 'Bearer synthetic-realtime-access' };
    assert.equal((await fetch(base + '/api/pi/composer/realtime-voice', { headers: { ...headers, Origin: 'http://evil.invalid' } })).status, 403);
    const ws = new WebSocket(base.replace('http:', 'ws:') + '/api/pi/ws'); await once(ws, 'open');
    const reply = once(ws, 'message');
    ws.send(JSON.stringify({ type: 'open_realtime_voice', id: 'start', token: 'synthetic-realtime-access', cwd: root, ...await f.input() }));
    const result = JSON.parse((await reply)[0]); assert.equal(result.success, true, JSON.stringify(result));
    assert.equal(gateway.supervisor.workers.size, 0);
    const activity = await (await fetch(base + '/api/pi/activity', { headers })).json(); assert.equal(activity.realtimeVoiceActive, 1);
    const disallowed = once(ws, 'message'); ws.send(JSON.stringify({ type: 'open_ephemeral', id: 'other', cwd: root }));
    assert.equal(JSON.parse((await disallowed)[0]).success, false);
    ws.close(); await once(ws, 'close'); await until(() => f.providers.active === 0);
    assert.equal(gateway.supervisor.workers.size, 0);
});

test('setup timeout releases the lease and a duration limit ends a ready connection', async t => {
    const f = await fixture(t, { noReady: true, handshakeTimeoutMs: 40 });
    const session = await f.service.openSession(await f.input(), () => {});
    await assert.rejects(session.ready, /超时/); await session.dispose();
    assert.equal(f.providers.active, 0); assert.equal(f.peers.length, 1);
    const g = await fixture(t, { maxDurationMs: 70 });
    const live = await g.service.openSession(await g.input(), event => g.events.push(event)); await live.ready;
    await until(() => g.events.some(e => e.type === 'gateway_realtime_voice_closed'));
    await live.dispose(); assert.equal(g.providers.active, 0);
});

test('realtime model validation rejects malformed settings and deletion preserves shared credentials', async t => {
    const f = await fixture(t);
    for (const patch of [{ instructions: {} }, { speechRate: 9 }, { turnDetection: 'arbitrary' }, { enableSearch: 'true' }]) {
        assert.throws(() => f.service.saveModel({ ...f.stamp(), model: { ...f.model, ...patch } }));
    }
    await assert.rejects(f.providers.removeProvider('qwen', f.stamp()), /Remove the provider models/);
    await f.service.removeModel('qwen-rt', f.stamp());
    assert.equal((await f.service.catalog()).models.length, 0);
    assert.equal(await f.providers.credentials.get('qwen'), 'synthetic-private-key');
});

test('streaming resampler preserves time over nonintegral chunk boundaries and PCM sign', () => {
    const vm = require('node:vm'), scope = { window: {}, globalThis: {}, Uint8Array, Float32Array, DataView, ArrayBuffer };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/pi-realtime-voice.js'), 'utf8'), scope);
    for (const rate of [44100, 48000]) {
        const r = new scope.window.PiRealtimeVoice.PcmResampler(rate);
        let count = 0, total = 0;
        for (let i = 0; i < 100; i++) { const chunk = new Float32Array(2048).fill(-1); total += chunk.length; const pcm = r.push(chunk); count += pcm.length / 2; assert.equal(new DataView(pcm.buffer).getInt16(0, true), -32768); }
        assert.ok(Math.abs(count - Math.floor(total * 16000 / rate)) <= 1);
    }
});
