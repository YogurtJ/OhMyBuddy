'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { VoiceNarration } = require('../server/pi-realtime-voice-narration');
const { QwenRealtimeVoiceAgent } = require('../server/pi-realtime-voice-qwen-agent');

const pcm = 'BQA=';
const task = '请参考我前面说的预算和时间，把上午、午饭和下雨后的具体安排逐项列出来。'.repeat(18);
function harness(t) {
    let notify;
    const wire = [], audio = [], local = [], notices = [], writes = [], indices = [];
    const bridge = { continuousReading: true, answerRevision: 1, current: () => true,
        lastAnswer: { cursor: () => ({ index: indices.length, total: 3 }) },
        nextFromCard: ({ expectedIndex }) => { assert.equal(expectedIndex, indices.length); indices.push(expectedIndex); return { text: '下一段的正文。' }; },
        beginTurn() {}, dispatch(cmd) { writes.push(cmd); return { status: 'accepted' }; },
        notice: msg => notices.push(msg), subscribe(fn) { notify = fn; return () => {}; } };
    const agent = new QwenRealtimeVoiceAgent({ bridge, turnDetection: 'smart_turn_v2', send: cmd => wire.push(cmd),
        onNarration: (d, frames) => audio.push([d.text, ...frames]), localNarration: d => local.push(d.text) });
    agent.start(); t.after(() => agent.dispose());
    const event = (type, props) => agent.onEvent({ type, ...props });
    function reply(transcript, { text = '我已经核对完出行安排。', type = 'result', parent, partialOnly = false, prepared = false, beforeAudio } = {}) {
        if (!prepared && type === 'result') notify({ type, text, answerRevision: bridge.answerRevision });
        else if (!prepared) agent.playout.enqueue({ type, text });
        const passageId = agent.playout.current.passageId;
        const marker = wire.at(-1).item, id = 'output-' + marker.id, item = { type: 'message', role: 'assistant', id: 'spoken-' + id };
        event('conversation.item.created', { item: marker });
        event('response.created', { response: { id, modalities: ['audio', 'text'] } });
        event('response.output_item.added', { response_id: id, output_index: 0, item });
        event('conversation.item.created', { item, previous_item_id: parent || marker.id });
        const fields = { response_id: id, item_id: item.id, output_index: 0, content_index: 0 };
        const before = audio.length;
        beforeAudio?.();
        for (let i = 0; i < 2; i++) event('response.audio.delta', { ...fields, event_id: 'frame', delta: pcm });
        if (transcript !== undefined) event(partialOnly ? 'response.text.done' : 'response.audio_transcript.done', { ...fields, transcript, text: transcript });
        assert.equal(audio.length, before, 'even attributed audio awaits the completed narration');
        event('response.done', { response: { id, status: 'completed', output: [item] } });
        return { answerRevision: bridge.answerRevision, passageId };
    }
    return { reply, event, agent, wire, audio, local, notices, bridge, indices, writes };
}

test('an automatic answer, echoed user instructions, repeated or shortened scripts and a text-only claim cannot speak for the worker', t => {
    const f = harness(t), script = '我已经核对完出行安排。';
    f.reply(task, { type: 'receipt', text: '好，我来看看。' });
    assert.deepEqual(f.audio, []); assert.deepEqual(f.local, []);
    for (const wrong of [task, '我来直接回答你的问题。', script + script, '我已经核对完。']) f.reply(wrong);
    f.reply(script, { partialOnly: true }); f.reply(undefined);
    assert.deepEqual(f.audio, []); assert.deepEqual(f.local, Array(6).fill(script));
    f.reply('我已经核对完出行安排！'); assert.deepEqual(f.audio, [[script, pcm]]);
    f.reply(script, { parent: 'microphone-turn' }); assert.equal(f.audio.length, 1);
    assert.deepEqual(f.writes, []);
});

test('playout receipts wait for a backchannel and expire on pause, real barge-in, new revision or hangup', async t => {
    const f = harness(t), script = '我已经核对完出行安排。', done = f.reply(script);
    f.event('input_audio_buffer.speech_started', { item_id: 'ack' });
    assert.equal(f.agent.played(done).accepted, true); assert.deepEqual(f.indices, []);
    f.event('input_audio_buffer.speech_stopped', { item_id: 'ack' });
    f.event('conversation.item.input_audio_transcription.completed', { item_id: 'ack', transcript: '嗯嗯' });
    await new Promise(resolve => setImmediate(resolve)); assert.deepEqual(f.indices, [0]);
    assert.equal(f.agent.played(done).accepted, false);
    f.agent.interrupt();
    const paused = f.reply(script); f.agent.sendText('暂停播报', true);
    assert.equal(f.agent.played(paused).accepted, false);
    const beforeBarge = f.reply(script); f.agent.sendText('顺便查一下明天的天气', true);
    assert.equal(f.agent.played(beforeBarge).accepted, false);
    const old = f.reply(script); f.bridge.answerRevision++;
    const fresh = f.reply(script); assert.equal(f.agent.played(old).accepted, false);
    f.agent.dispose(); assert.equal(f.agent.played(fresh).accepted, false); assert.deepEqual(f.indices, [0]);
});

test('a greeting synthesized during new speech stays off both speakers, and a backchannel releases it once', async t => {
    const greeting = '能听到，你说吧。';
    for (const mismatch of [false, true]) for (const backchannel of [false, true]) {
        const f = harness(t), item_id = 'while-synthesizing';
        f.reply(mismatch ? 'wrong words' : greeting, { text: greeting,
            beforeAudio: () => f.event('input_audio_buffer.speech_started', { item_id }) });
        assert.deepEqual(f.audio, []); assert.deepEqual(f.local, []);
        const transcript = backchannel ? '嗯嗯' : task;
        f.event('input_audio_buffer.speech_stopped', { item_id });
        for (let i = 0; i < 2; i++) f.event('conversation.item.input_audio_transcription.completed', { item_id, transcript });
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(f.audio.map(a => a[0]), backchannel && !mismatch ? [greeting] : []);
        assert.deepEqual(f.local, backchannel && mismatch ? [greeting] : []);
        assert.deepEqual(f.writes.map(cmd => cmd.text), backchannel ? [] : [task]);
    }
});

test('one prepared successor stays silent until playout, even when its synthesis wins the race with pause or is still in flight', t => {
    const f = harness(t), script = '我已经核对完出行安排。', next = '下一段的正文。';
    f.bridge.lastAnswer.peekNext = () => next;
    const prior = f.reply(script);
    f.reply(next, { prepared: true });
    assert.deepEqual(f.audio.map(a => a[0]), [script]); assert.deepEqual(f.indices, []);
    f.agent.interrupt(); assert.equal(f.agent.played(prior).accepted, false);
    const fresh = f.reply(script);
    assert.equal(f.agent.played(fresh).accepted, true);
    assert.deepEqual(f.indices, []);
    f.reply(next, { prepared: true });
    assert.deepEqual(f.indices, [0]); assert.deepEqual(f.audio.map(a => a[0]), [script, script, next]);
    f.agent.takeFloor(); assert.deepEqual(f.writes, []);
});

test('the final owned audio part can prove a script, conflicting evidence and multi-part audio cannot', () => {
    const result = new VoiceNarration('37 × 19 = 703');
    result.observe({ type: 'response.audio.delta', delta: pcm });
    const item = { id: 'i', type: 'message', role: 'assistant', content: [{ type: 'audio', transcript: '37 乘以 19 等于 703。' }] };
    assert.equal(result.finish({ output: [item] }, 'i'), null);
    assert.equal(result.finish({ output: [item] }, 'other'), 'unexpected_output');
    const extra = { ...item, content: [...item.content, ...item.content] };
    assert.equal(result.finish({ output: [extra] }, 'i'), 'unexpected_output');
    result.observe({ type: 'response.audio_transcript.done', transcript: '37 加 19。' });
    assert.equal(result.finish({ output: [item] }, 'i'), 'wrong_narration');
});
