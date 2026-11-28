const test = require('node:test');
const assert = require('node:assert/strict');
const { QwenRealtimeVoiceAgent, qwenAgentSessionFields } = require('../server/pi-realtime-voice-qwen-agent');

function harness(t, { manual = false, dispatch } = {}) {
    const requests = [], notices = [], starts = [], sent = [];
    const agent = new QwenRealtimeVoiceAgent({
        bridge: {
            beginTurn(id) { starts.push(id); }, subscribe() { return () => {}; },
            notice(message) { notices.push(message); },
            async dispatch(command) { requests.push(command); return dispatch?.(command) || { status: 'accepted', message: '已接收' }; }
        },
        turnDetection: manual ? 'push_to_talk' : 'smart_turn_v2', send: msg => sent.push(msg)
    });
    agent.start(); t.after(() => agent.dispose());
    const event = (type, id, body = {}) => agent.onEvent({ type, item_id: id, ...body });
    const start = id => event('input_audio_buffer.speech_started', id);
    const stop = id => event('input_audio_buffer.speech_stopped', id);
    const commit = id => event('input_audio_buffer.committed', id);
    const final = (id, transcript) => event('conversation.item.input_audio_transcription.completed', id, { transcript });
    return { agent, event, start, stop, commit, final, sent, requests, notices, starts };
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('a long spoken math question reaches Pi verbatim once without a tool call or assistant response', async t => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
    const f = harness(t), id = 'minute-plus', text = ' 请算一下 37 × 19 等于多少？ ';
    assert.deepEqual(qwenAgentSessionFields().modalities, ['text']);
    assert.equal(qwenAgentSessionFields().tools, undefined);
    f.start(id);
    t.mock.timers.tick(125_000);
    f.event('conversation.item.input_audio_transcription.delta', id, { text: '错误的片段' });
    f.event('response.done', undefined, { response: { id: 'r1', status: 'completed', output: [] } });
    f.final(id, text); assert.equal(f.requests.length, 0);
    f.stop(id); f.commit(id); f.final(id, text); f.start(id); f.stop(id);
    assert.deepEqual(f.requests, [{ action: 'submit', text, turnId: id }]);
    await flush();
});

test('status, follow-up and an ordinary substantive question use distinct routes in arrival order', async t => {
    const f = harness(t);
    for (const id of ['a','b','c']) { f.start(id); f.stop(id); }
    f.final('b', '做完再跑测试'); f.final('c', '解释一下这个状态机');
    assert.equal(f.requests.length, 0);
    f.final('a', '你帮我查一下现在的任务状态。'); await flush();
    assert.deepEqual(f.requests.map(row => row.action), ['status', 'follow_up', 'submit']);
    assert.deepEqual(f.requests.map(row => row.turnId), ['a','b','c']);
});

test('invalidated, ambient, partial, failed and late transcripts never become requests; missing finals give feedback', async t => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
    const f = harness(t);
    f.start('invalid'); f.final('invalid', '被撤回的文字');
    f.event('input_audio_buffer.speech_stopped', 'invalid', { reason: 'turn_invalid' });
    f.commit('invalid');
    f.event('conversation.item.ambient_audio_transcription.completed', 'ambient', { transcript: '背景声' });
    f.start('missing'); f.stop('missing'); t.mock.timers.tick(15_001); f.final('missing', '来迟的文字');
    f.start('failed'); f.event('conversation.item.input_audio_transcription.failed', 'failed'); f.final('failed', '迟到');
    f.final('never-observed', '没有语音边界');
    assert.equal(f.requests.length, 0);
    assert.match(f.notices.join('\n'), /未收到完整转录/);
    f.start('next'); f.stop('next'); f.commit('next'); f.final('next', '下一题'); await flush();
    assert.equal(f.requests.length, 1);
});

test('manual commits bind target early; pausing damaged audio or closing prevents later execution', async t => {
    const f = harness(t, { manual: true });
    f.agent.commitAudio(); assert.equal(f.starts.length, 1); const target = f.starts[0];
    f.commit('manual-1'); f.final('manual-1', '测试手动语音'); await flush();
    assert.deepEqual(f.requests, [{ turnId: target, text: '测试手动语音', action: 'submit' }]);
    f.agent.commitAudio(); f.commit('manual-2'); f.agent.pauseInput(); f.final('manual-2', '破损音频');
    assert.equal(f.requests.length, 1); assert.throws(() => f.agent.commitAudio(), /等待|暂停/);
    f.agent.dispose(); f.final('manual-2', '已经关闭'); assert.equal(f.requests.length, 1);
});

test('a status inquiry returns while an earlier prompt is still waiting for Pi admission', async t => {
    let resolve;
    const f = harness(t, { dispatch: command => command.action === 'submit'
        ? new Promise(r => { resolve = r; }) : { status: 'status', message: '正在接收任务' } });
    f.start('slow'); f.stop('slow'); f.final('slow', '帮我问 Agent 一道题');
    f.start('status'); f.stop('status'); f.final('status', '现在进度怎么样了？');
    assert.deepEqual(f.requests.map(c => c.action), ['submit', 'status']);
    resolve({ status: 'accepted', message: '已接收' }); await flush();
});

test('an explicit speech interruption does not abandon a completed user utterance awaiting ASR', async t => {
    const f = harness(t);
    f.start('a'); f.stop('a'); f.agent.interrupt(); f.final('a', '这句话应送到线程'); await flush();
    assert.deepEqual(f.requests.map(c => c.text), ['这句话应送到线程']);
});
