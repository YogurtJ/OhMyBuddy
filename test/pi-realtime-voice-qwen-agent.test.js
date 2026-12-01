const test = require('node:test');
const assert = require('node:assert/strict');
const { QwenRealtimeVoiceAgent, qwenAgentSessionFields } = require('../server/pi-realtime-voice-qwen-agent');

function harness(t, { manual = false, dispatch, onFloor, onInput, reviewTranscript, onReview } = {}) {
    let observer;
    const requests = [], notices = [], starts = [], sent = [];
    const agent = new QwenRealtimeVoiceAgent({
        bridge: {
            beginTurn(id) { starts.push(id); }, subscribe(fn) { observer = fn; return () => {}; },
            notice(message) { notices.push(message); },
            async dispatch(command) { requests.push(command); return dispatch?.(command) || { status: 'accepted', message: '已接收' }; }
        },
        onFloor, onInput, reviewTranscript, onReview,
        turnDetection: manual ? 'push_to_talk' : 'smart_turn_v2', send: msg => sent.push(msg)
    });
    agent.start(); t.after(() => agent.dispose());
    const event = (type, id, body = {}) => agent.onEvent({ type, item_id: id, ...body });
    const start = id => event('input_audio_buffer.speech_started', id);
    const stop = id => event('input_audio_buffer.speech_stopped', id);
    const commit = id => event('input_audio_buffer.committed', id);
    const final = (id, transcript) => event('conversation.item.input_audio_transcription.completed', id, { transcript });
    return { agent, event, start, stop, commit, final, sent, requests, notices, starts, update: value => observer(value) };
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

test('long speech keeps its final ASR window open and sends only the full user wording once', async t => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
    const f = harness(t), text = '说一下旅行预算、午餐安排和降雨时的备选路线。'.repeat(40);
    f.start('long'); t.mock.timers.tick(120000); f.stop('long');
    t.mock.timers.tick(42000); assert.deepEqual(f.requests, []);
    f.final('long', text); f.final('long', text); await flush();
    assert.deepEqual(f.requests, [{ action: 'submit', turnId: 'long', text }]);
});

test('agent captions are bounded snapshots of the paired turn and use the original manual receipt id', async t => {
    const previews = [];
    let finish;
    const f = harness(t, { manual: true, onInput: event => previews.push(event), dispatch: () => new Promise(resolve => { finish = resolve; }) });
    const delta = (id, fields) => f.event('conversation.item.input_audio_transcription.delta', id, fields);
    f.agent.commitAudio();
    delta('upstream', { text: 'orphan' });
    f.commit('upstream');
    const id = f.starts[0];
    assert.notEqual(id, 'upstream');
    f.event('conversation.item.ambient_audio_transcription.delta', 'upstream', { transcript: 'ambient' });
    delta('upstream', { text: 'different content', content_index: 1 });
    assert.deepEqual(previews, [{ turnId: id, stage: 'waiting' }]);
    delta('upstream', { text: 'Check ', stash: 'Windows' });
    delta('upstream', { text: 'Check ', stash: 'Windows' });
    const text = 'Read the entire instruction. '.repeat(100);
    f.final('upstream', text);
    assert.deepEqual(previews.map(row => [row.turnId, row.stage]), [[id, 'waiting'], [id, 'waiting'], [id, 'final'], [id, 'pending']]);
    assert.equal(previews[1].text, 'Check Windows');
    assert.ok(previews[2].text.length <= 480 && previews[2].text.endsWith('…'));
    assert.equal(f.requests.length, 1);
    assert.equal(f.requests[0].text, text);
    finish({ status: 'accepted', message: 'OK' }); await flush();
    delta('upstream', { text: 'late' }); f.final('upstream', 'duplicate');
    assert.deepEqual(previews.at(-1), { turnId: id, stage: 'clear' });
    assert.equal(f.requests.length, 1);
});

test('withdraws interim captions on invalidation, timeout and paused input', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const previews = [], f = harness(t, { onInput: event => previews.push(event) });
    for (const id of ['invalid', 'timeout', 'paused']) {
        f.start(id);
        f.event('conversation.item.input_audio_transcription.delta', id, { text: id });
        if (id === 'invalid') f.event('input_audio_buffer.speech_stopped', id, { reason: 'turn_invalid' });
        if (id === 'timeout') { f.stop(id); t.mock.timers.tick(15001); }
        if (id === 'paused') f.agent.pauseInput();
        f.final(id, 'late final');
        assert.deepEqual(previews.filter(row => row.turnId === id).map(row => row.stage), id === 'timeout' ? ['partial', 'waiting', 'clear'] : ['partial', 'clear']);
    }
    assert.deepEqual(f.requests, []);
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

test('settled result waits through a long follow-up but not an outstanding Pi admission', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let accept;
    const f = harness(t, { dispatch: () => new Promise(resolve => { accept = resolve; }) });
    f.start('first'); f.stop('first'); f.final('first', '诊断一下这个错误');
    f.update({ type: 'progress', text: '正在执行工具' });
    assert.deepEqual(f.sent, []);
    f.start('more');
    f.update({ type: 'result', text: '端口被占用。' });
    t.mock.timers.tick(60000);
    assert.deepEqual(f.sent, []);
    f.stop('more'); f.final('more', '嗯');
    await flush();
    assert.equal(f.sent.length, 1);
    assert.equal(f.sent[0].item.content[0].text, '端口被占用。');
    assert.ok(!f.notices.some(text => text.includes('播报未完成')));
    accept({ status: 'accepted', message: '已接收' }); await flush();
    assert.equal(f.agent.playout.queue.length, 0);
});

test('an explicit reading replaces only the same pending result; quiet withdraws queued speech', async t => {
    const f = harness(t, { dispatch: () => ({ status: 'status', message: '重听的段落', answerRevision: 7 }) });
    f.start('read'); f.update({ type: 'result', text: '原结果', answerRevision: 7 });
    f.final('read', '请重听结果'); f.stop('read'); await flush();
    assert.equal(f.requests[0].action, 'repeat');
    assert.equal(f.sent.length, 1);
    assert.match(f.sent[0].item.content[0].text, /重听的段落/);
    f.start('quiet'); f.update({ type: 'result', text: '等待播报的结果', answerRevision: 8 });
    f.stop('quiet'); f.final('quiet', '暂停播报'); await flush();
    assert.equal(f.sent.length, 1);
    f.start('ask'); f.stop('ask'); f.final('ask', '读下一段之前先验证网络'); await flush();
    assert.equal(f.requests.at(-1).action, 'submit');
});

test('backchannel releases ducking; sustained speech takes the floor and a fast result beats the admission ack', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const floor = [];
    const f = harness(t, { onFloor: action => floor.push(action) });
    f.start('short'); t.mock.timers.tick(240); f.stop('short'); f.final('short', '嗯'); await flush();
    assert.ok(floor.includes('duck') && floor.includes('resume') && !floor.includes('interrupt'));
    f.start('long'); t.mock.timers.tick(1401); assert.equal(floor.at(-1), 'interrupt');
    f.stop('long'); f.final('long', '是什么原因？'); await flush();
    assert.equal(f.sent.length, 0);
    f.update({ type: 'result', text: '已完成。', answerRevision: 1 }); t.mock.timers.tick(651);
    assert.equal(f.sent.length, 1);
    assert.equal(f.agent.playout.queue.length, 0);
});

test('settlement before the dispatch promise resolves can speak immediately', async t => {
    let accept;
    const f = harness(t, { dispatch: () => new Promise(resolve => { accept = resolve; }) });
    f.start('first'); f.stop('first'); f.final('first', '查一下');
    f.update({ type: 'result', text: '诊断完成' });
    assert.equal(f.sent[0].item.content[0].text, '诊断完成');
    accept({ status: 'accepted', message: '已接收' }); await flush();
});

test('review requires complete audio, consumes the nonce before dispatch and cancels or expires without admission', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const cards = [];
    const f = harness(t, { reviewTranscript: true, onReview: e => cards.push(e) });
    f.start('a'); f.final('a', '文件叫 abc'); assert.deepEqual(cards, []);
    f.stop('a'); f.final('a', '文件叫 abc');
    assert.equal(cards.length, 1); assert.equal(f.requests.length, 0);
    const confirm = { ...cards[0], decision: 'confirm', text: '文件叫 abc.ts' };
    assert.throws(() => f.agent.decideReview({ ...confirm, reviewId: 'old' }));
    f.agent.decideReview(confirm);
    assert.throws(() => f.agent.decideReview(confirm)); await flush();
    assert.deepEqual(f.requests, [{ turnId: 'a', action: 'submit', text: '文件叫 abc.ts' }]);
    for (const id of ['discard', 'expire', 'deleted']) {
        f.start(id); f.stop(id); f.final(id, '请检查文件');
        const card = cards.at(-1); assert.equal(card.stage, 'ready');
        if (id === 'discard') f.agent.decideReview({ ...card, decision: 'discard' });
        if (id === 'expire') t.mock.timers.tick(180001);
        if (id === 'deleted') f.event('conversation.item.deleted', id);
        assert.throws(() => f.agent.decideReview({ ...card, decision: 'confirm', text: '迟到' }));
    }
    assert.equal(f.requests.length, 1);
});

test('an explicit speech interruption does not abandon a completed user utterance awaiting ASR', async t => {
    const f = harness(t);
    f.start('a'); f.stop('a'); f.agent.interrupt(); f.final('a', '这句话应送到线程'); await flush();
    assert.deepEqual(f.requests.map(c => c.text), ['这句话应送到线程']);
});
