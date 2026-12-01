'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { QwenRealtimeVoiceAgent } = require('../server/pi-realtime-voice-qwen-agent');
const { VoiceEchoGuard } = require('../server/pi-realtime-voice-echo');

const passage = '查到结果以后，Agent 才能决定下一步该用哪份清单。最后可以说暂停播报。';
const pcm = Buffer.alloc(3200);
for (let i = 0; i < pcm.length; i += 2) pcm.writeInt16LE(Math.round(4200 * Math.sin(i / 13)), i);
const flush = () => new Promise(resolve => setImmediate(resolve));
function call(t, reviewTranscript = false) {
    let notify;
    const writes = [], wire = [], reviews = [], floor = [], diagnostics = [], input = [], notices = [];
    const agent = new QwenRealtimeVoiceAgent({ turnDetection: 'smart_turn_v2', reviewTranscript, send: cmd => wire.push(cmd),
        onFloor: action => floor.push(action), onEcho: action => diagnostics.push(action), onReview: e => reviews.push(e), onInput: e => input.push(e),
        bridge: { beginTurn() {}, notice: text => notices.push(text), subscribe: fn => { notify = fn; return () => {}; },
            dispatch: async command => { writes.push(command); return { status: 'status', message: 'OK' }; } } });
    agent.start(); t.after(() => agent.dispose());
    const event = (type, body = {}) => agent.onEvent({ type, ...body });
    const play = (text = passage, type = 'result', transcript) => {
        if (type === 'result') notify({ type, text, answerRevision: 3 });
        else agent.playout.enqueue({ type, text });
        const parent = wire.at(-1).item;
        assert.equal(parent.content[0].text, text);
        event('conversation.item.created', { item: parent });
        const id = 'output-' + agent.playout.sequence, item = { id: `item-${id}`, type: 'message', role: 'assistant' };
        event('response.created', { response: { id, modalities: ['audio'] } });
        event('response.output_item.added', { response_id: id, output_index: 0, item });
        event('conversation.item.created', { item, previous_item_id: parent.id });
        event('response.audio_transcript.done', { response_id: id, item_id: item.id, transcript: transcript || text });
        event('response.audio.delta', { response_id: id, item_id: item.id, delta: pcm.toString('base64') });
        event('response.done', { response: { id, status: 'completed', output: [item] } });
        return agent.playout.sequence;
    };
    const utter = (id, text, tag, nearVoice = false) => {
        const start = agent.echo.inputMs;
        for (let i = 0; i < 4; i++) agent.echo.mic(pcm, tag, nearVoice);
        event('input_audio_buffer.speech_started', { item_id: id, audio_start_ms: start });
        event('conversation.item.input_audio_transcription.delta', { item_id: id, text });
        event('input_audio_buffer.speech_stopped', { item_id: id, audio_end_ms: start + 400 });
        event('conversation.item.input_audio_transcription.completed', { item_id: id, transcript: text });
        event('conversation.item.input_audio_transcription.completed', { item_id: id, transcript: text });
    };
    return { agent, event, play, utter, writes, reviews, floor, diagnostics, input, notices, wire };
}

test('own answer fragments, misheard model names, quoted controls and short acknowledgements create zero tasks', async t => {
    const f = call(t);
    const p = f.play();
    f.utter('part', '下一步该用哪份清单', p);
    f.utter('asr', '查到结果以后，A 站才能决定下一步该', p);
    f.utter('quoted-command', '暂停播报', p);
    const ack = f.play('好，这条我记住了。', 'receipt');
    f.utter('echo-ack', '这条我记住了', ack);
    await flush();
    assert.deepEqual(f.writes, []); assert.deepEqual(f.reviews, []);
    assert.deepEqual(f.diagnostics, Array(4).fill('ignored'));
    assert.ok(!f.floor.includes('interrupt'));
    assert.ok(!f.input.some(e => e.stage === 'pending'));
    f.utter('my-quoted-command', '暂停播报', p, true);
    await flush(); assert.ok(f.floor.includes('interrupt')); assert.deepEqual(f.writes, []);
});

test('hands-free overlap distinguishes clear new words from mixed speech without opening a review', async t => {
    const f = call(t), p = f.play();
    f.utter('mixed', '下一步该用哪份清单，先把晚饭改成素食', p, true);
    assert.equal(f.writes.length, 0); assert.deepEqual(f.diagnostics, ['unclear']); assert.deepEqual(f.reviews, []);
    assert.match(f.notices.at(-1), /再说一遍/);
    f.utter('mixed-again', '下一步该用哪份清单，先把晚饭改成素食', p, true);
    assert.equal(f.wire.filter(cmd => cmd.item?.content[0].text.includes('再说一遍')).length, 1);
    f.utter('mine', '查一下周五的天气', p, true); await flush();
    f.utter('button-free', '读下一段', p); await flush();
    f.utter('later', '下一步该用哪份清单', 0); await flush();
    assert.deepEqual(f.writes.map(e => [e.turnId, e.action, e.text]), [
        ['mine', 'submit', '查一下周五的天气'], ['button-free', 'next_passage', '读下一段'], ['later', 'submit', '下一步该用哪份清单']
    ]);
});

test('opt-in review still lets the speaker correct mixed words and confirm once', async t => {
    const f = call(t, true), p = f.play();
    f.utter('mixed', '下一步该用哪份清单，先把晚饭改成素食', p, true);
    const review = f.reviews.at(-1); assert.equal(review.reason, 'overlap'); assert.deepEqual(f.writes, []);
    const decision = { ...review, decision: 'confirm', text: '先把晚饭改成素食' };
    f.agent.decideReview(decision); assert.throws(() => f.agent.decideReview(decision)); await flush();
    assert.deepEqual(f.writes, [{ action: 'submit', turnId: 'mixed', text: decision.text }]);
});

test('recognition can finish after the output window and still uses the originally audible passage and actual output transcript', async t => {
    const f = call(t);
    const p = f.play('先看看，还有没有其他办法。', 'result', '先看看还有没有其他办法。');
    f.agent.echo.mic(pcm, p);
    f.event('input_audio_buffer.speech_started', { item_id: 'late', audio_start_ms: 0 });
    f.event('input_audio_buffer.speech_stopped', { item_id: 'late', audio_end_ms: 100 });
    for (let i = 0; i < 40; i++) f.agent.echo.mic(pcm, 0);
    f.event('conversation.item.input_audio_transcription.completed', { item_id: 'late', transcript: '还有没有其他办法' });
    await flush(); assert.deepEqual(f.diagnostics, ['ignored']); assert.equal(f.writes.length, 0);
    f.agent.sendText('还有没有其他办法', true); await flush(); assert.equal(f.writes.length, 1);
});

test('legacy timing covers actual PCM duration plus tail, expires, and does not carry into a new call', () => {
    let now = 10000;
    const guard = new VoiceEchoGuard(() => now);
    const frame = { type: 'response.audio.delta', delta: Buffer.alloc(48000).toString('base64') };
    guard.output({ passageId: 1, text: passage }, frame);
    now += 2200; guard.mic(pcm); // Old client without tags, still inside the estimated tail.
    assert.equal(guard.classify(guard.begin(0), '下一步该用哪份清单'), 'echo');
    now += 500; guard.mic(pcm);
    assert.equal(guard.classify(guard.begin(100), '下一步该用哪份清单'), 'distinct');
    assert.equal(guard.classify(guard.begin(0), '下一步该用哪份清单'), 'echo', 'late ASR keeps the capture-time reference');
    guard.mic(pcm, 1); assert.equal(guard.classify(guard.begin(200), '下一步该用哪份清单'), 'echo');
    guard.clear(); assert.equal(guard.classify(guard.begin(), '下一步该用哪份清单'), 'distinct');
});

test('a timed speech boundary covering multiple passages considers both and a queued result alone has no echo authority', async t => {
    const f = call(t), a = f.play('先把今天的事项排好。');
    f.agent.echo.mic(pcm, a);
    const b = f.play('明天再讨论余下安排。');
    f.agent.echo.mic(pcm, b);
    f.event('input_audio_buffer.speech_started', { item_id: 'cross', audio_start_ms: 0 });
    f.event('input_audio_buffer.committed', { item_id: 'cross' });
    f.event('conversation.item.input_audio_transcription.completed', { item_id: 'cross', transcript: '讨论余下安排' });
    await flush(); assert.equal(f.writes.length, 0); assert.deepEqual(f.diagnostics, ['ignored']);
    f.utter('previous-tail', '今天的事项排好', b, true); await flush();
    assert.equal(f.writes.length, 0); assert.deepEqual(f.diagnostics, ['ignored', 'ignored']);
    const clean = call(t);
    clean.agent.playout.enqueue({ type: 'result', text: '请回复明天的安排' });
    clean.utter('user', '请回复明天的安排', 0); await flush(); assert.equal(clean.writes.length, 1);
});

test('a silent tagged microphone cannot create an utterance even if ASR invents unrelated text and only reports a late end', async t => {
    const f = call(t), p = f.play();
    f.agent.echo.mic(Buffer.alloc(12800), p);
    for (let i = 0; i < 30; i++) f.agent.echo.mic(pcm, 0);
    f.event('input_audio_buffer.speech_stopped', { item_id: 'without-start', audio_end_ms: 400 });
    f.event('conversation.item.input_audio_transcription.completed', { item_id: 'without-start', transcript: '这是一句完全不同的话。' });
    await flush(); assert.deepEqual(f.diagnostics, ['ignored']); assert.equal(f.writes.length, 0);
});
