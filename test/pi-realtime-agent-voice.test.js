'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { AgentVoiceBindings } = require('../server/pi-realtime-agent-voice');

function harness() {
    const events = [], writes = [], observers = new Set();
    const parent = { workspaceIdentity: { kind: 'cookie', tag: 'tag', idHash: 'owner' } };
    const socket = { ...parent, readyState: 1, workspaceAccess: { validIdentity: () => true } };
    const worker = { sessionPath: '/native/session', cwd: '/project', sessionId: 's', controls: { runtimeId: 'r' }, navigation: { revision: 0 },
        shell: {}, runStartupCalls: new Set(), pendingUi: new Map(), retainsBackgroundWork: () => false,
        activity: { running: false, snapshot() { return { phase: this.running ? 'running' : 'idle' }; } },
        subscribe(fn) { observers.add(fn); return () => observers.delete(fn); },
        request(type, { message }, timeout, token, guard) { guard(); writes.push({ type, message }); return Promise.resolve({ disposition: 'started' }); },
        recoverQueue(stop, guard) { guard(); writes.push({ stop }); return Promise.resolve({}); } };
    const registry = new AgentVoiceBindings();
    const options = { notify: e => events.push(e), enter: () => () => {}, revoke: () => events.push('revoked') };
    const prepare = () => registry.prepare(parent, worker, () => true).ticket;
    const claim = (id = prepare()) => registry.claim(id, socket, worker.cwd, options);
    const emit = event => { if (event.type === 'agent_start') worker.activity.running = true;
        if (event.type === 'agent_settled') worker.activity.running = false;
        for (const fn of observers) fn(event); };
    return { events, writes, worker, parent, socket, registry, options, prepare, claim, emit, observers };
}

test('one-shot ticket binds parent identity, project, worker and native branch before and after claim', async () => {
    const f = harness(), a = f.prepare();
    assert.throws(() => f.registry.claim(a, { ...f.socket, workspaceIdentity: { ...f.parent.workspaceIdentity, idHash: 'other' } }, '/project', f.options));
    assert.throws(() => f.registry.claim(a, f.socket, '/other', f.options));
    f.emit({ type: 'gateway_context_changed' }); assert.throws(() => f.claim(a));
    const b = f.prepare(), { bridge } = f.claim(b);
    assert.throws(() => f.claim(b)); assert.throws(() => f.prepare());
    f.emit({ type: 'gateway_navigation' });
    assert.deepEqual(f.events, ['revoked']); assert.equal(f.observers.size, 0);
    await assert.rejects(bridge.dispatch({ action: 'status', text: '进度', turnId: '1' }));
    const c = f.claim(); c.close(); assert.equal(f.events.length, 1);
});

test('original text enters existing prompts and queues once; progress and approvals have no command path', async () => {
    const f = harness(), { bridge } = f.claim(), spoken = []; bridge.subscribe(e => spoken.push(e));
    const send = (turnId, text, action) => { bridge.beginTurn(turnId); return bridge.dispatch({ turnId, text, action }); };
    assert.equal((await send('a', '只看 Windows，别改文件', 'submit')).status, 'accepted');
    assert.equal((await send('a', '只看 Windows，别改文件', 'submit')).status, 'duplicate');
    f.emit({ type: 'agent_start' });
    assert.equal((await send('b', '只读，不要改', 'submit')).status, 'queued');
    assert.equal((await send('c', '接着再总结', 'follow_up')).status, 'queued');
    f.worker.progress = { plan: [{ step: '核对测试', status: 'in_progress' }] };
    assert.match((await send('d', '到哪了', 'status')).message, /核对测试/);
    assert.equal((await send('e', '停一下播报', 'stop')).status, 'rejected');
    assert.equal((await send('f', '请停止当前任务。', 'stop')).status, 'stopped');
    f.worker.pendingUi.set('q', {});
    f.emit({ type: 'extension_ui_request', method: 'confirm', message: 'private arguments' });
    assert.match((await send('g', '好的', 'submit')).message, /原聊天/);
    f.emit({ type: 'message_end', message: { role: 'assistant', stopReason: 'stop', content: [{ type: 'thinking', thinking: 'private' }, { type: 'text', text: '请看[记录](https://private.invalid/?secret)' }] } });
    f.emit({ type: 'agent_settled' });
    const operations = f.events.filter(e => e.type === 'receipt').map(e => e.operation);
    assert.deepEqual(operations.map(op => [op.turnId, op.route, op.status]), [
        ['a', 'prompt', 'accepted'], ['b', 'steer', 'queued'], ['c', 'follow_up', 'queued'], ['d', 'status', 'status'],
        ['e', null, 'rejected'], ['f', 'stop', 'stopped'], ['g', null, 'attention']
    ]);
    assert.equal(operations[1].action, 'submit');
    assert.deepEqual(operations.slice(0, 3).map(op => op.inputText), f.writes.slice(0, 3).map(row => row.message));
    assert.deepEqual(spoken.map(e => e.type), ['attention', 'result']); assert.doesNotMatch(JSON.stringify(spoken), /private|secret/);
    assert.deepEqual(f.writes, [{ type: 'prompt', message: '只看 Windows，别改文件' }, { type: 'steer', message: '只读，不要改' }, { type: 'follow_up', message: '接着再总结' }, { stop: true }]);
});

test('a slow tool turn publishes only the settled, speakable diagnostic result', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const f = harness(), { bridge } = f.claim();
    t.after(() => bridge.close());
    const reply = (content, stopReason = 'stop') => f.emit({ type: 'message_end', message: { role: 'assistant', stopReason, content } });
    const results = () => f.events.filter(e => e.type === 'result').map(e => e.text);
    f.emit({ type: 'agent_start' });
    reply('我来检查日志。', 'toolUse');
    f.emit({ type: 'tool_execution_start', toolCallId: 'diag' });
    t.mock.timers.tick(30000);
    assert.deepEqual(results(), []);
    f.emit({ type: 'tool_execution_end', toolCallId: 'diag' });
    reply('日志记录。'.repeat(100) + '\n\n**结论：**可能是配置冲突，尚未验证。');
    assert.deepEqual(results(), []);
    f.emit({ type: 'agent_settled' });
    assert.deepEqual(results(), ['可能是配置冲突，尚未验证。']);
    for (const [content, reason, pattern] of [
        ['诊断说明'.repeat(100), 'stop', /^诊断说明/],
        ['尚未完成', 'length', /长度上限/],
        ['结论：示例\n\n' + '背景'.repeat(200) + ' Bearer abcdefghijklmnop', 'stop', /敏感/]
    ]) {
        f.emit({ type: 'agent_start' }); reply(content, reason); f.emit({ type: 'agent_settled' });
        assert.match(results().at(-1), pattern);
    }
});

test('reading follows a settled answer across interruptions, but not a result that changed mid-utterance', async t => {
    const f = harness(), { bridge } = f.claim();
    t.after(() => bridge.close());
    function settle(content) {
        f.emit({ type: 'agent_start' });
        f.emit({ type: 'message_end', message: { role: 'assistant', stopReason: 'stop', content } });
        f.emit({ type: 'agent_settled' });
    }
    async function read(id, action) {
        bridge.beginTurn(id);
        return bridge.dispatch({ action, turnId: id, text: action === 'repeat' ? '重听结果' : '读下一段' });
    }
    assert.match((await read('none', 'repeat')).message, /还没有/);
    settle('诊断依据是超时日志。'.repeat(12) + '\n\n结论：可能是网络问题。');
    const next = await read('page', 'next_passage');
    assert.match(next.message, /^诊断依据/);
    f.emit({ type: 'agent_start' });
    assert.equal((await read('again', 'repeat')).message, next.message);
    bridge.beginTurn('crossed');
    settle([{ type: 'text', text: '正在查原因', textSignature: '{"v":1,"phase":"commentary"}' },
        { type: 'text', text: '已验证网络正常。', textSignature: '{"v":1,"phase":"final_answer"}' }]);
    assert.match((await bridge.dispatch({ action: 'next_passage', turnId: 'crossed', text: '读下一段' })).message, /新的结果/);
    assert.equal((await read('new', 'repeat')).message, '已验证网络正常。');
    assert.equal((await read('end', 'next_passage')).message, '这是最后一段了。');
    assert.deepEqual(f.writes, []);
});

test('button and spoken reading share a cursor and repeated operations cannot advance a new result', async t => {
    const f = harness(), { bridge } = f.claim(); t.after(() => bridge.close());
    const settle = () => {
        f.emit({ type: 'agent_start' }); f.emit({ type: 'message_end', message: { role: 'assistant', stopReason: 'stop', content: '口播摘要：先听这句。\n\n依据一。\n\n依据二。\n\n依据三。' } });
        f.emit({ type: 'agent_settled' });
    };
    settle();
    const first = { answerRevision: 1, expectedIndex: 0, operationId: 'click-1' };
    bridge.beginTurn('simultaneous');
    assert.deepEqual(bridge.nextFromCard(first), { text: '依据一。', cursor: { index: 1, total: 3 } });
    assert.match((await bridge.dispatch({ action: 'submit', turnId: 'simultaneous', text: '读下一段' })).message, /刚换了一段/);
    assert.equal(bridge.nextFromCard(first).duplicate, true);
    assert.throws(() => bridge.nextFromCard({ ...first, operationId: 'click-2' }));
    bridge.beginTurn('say-next');
    const next = await bridge.dispatch({ action: 'submit', turnId: 'say-next', text: '请读下一段' });
    assert.equal(next.message, '依据二。');
    assert.throws(() => bridge.nextFromCard({ ...first, expectedIndex: 1, operationId: 'click-3' }));
    settle(); assert.throws(() => bridge.nextFromCard(first)); assert.equal(f.writes.length, 0);
});

test('a reviewed hold cannot send a correction to a replacement task', async t => {
    const { QwenRealtimeVoiceAgent } = require('../server/pi-realtime-voice-qwen-agent');
    const f = harness(), { bridge } = f.claim(), reviews = [];
    const adapter = new QwenRealtimeVoiceAgent({ bridge, turnDetection: 'hold_to_talk', reviewTranscript: true, send() {}, onReview: e => reviews.push(e) });
    adapter.start(); t.after(() => { adapter.dispose(); bridge.close(); });
    f.emit({ type: 'agent_start' });
    adapter.beginHold('hold_1');
    adapter.commitAudio('hold_1');
    adapter.onEvent({ type: 'input_audio_buffer.committed', item_id: 'audio' });
    adapter.onEvent({ type: 'conversation.item.input_audio_transcription.completed', item_id: 'audio', transcript: '整理构建数据' });
    assert.equal(reviews[0].stage, 'ready'); assert.equal(f.writes.length, 0);
    f.emit({ type: 'agent_settled' }); f.emit({ type: 'agent_start' });
    adapter.decideReview({ ...reviews[0], decision: 'confirm', text: '只整理 Windows 日志' });
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(f.writes, []);
    assert.ok(f.events.some(e => e.operation?.turnId === 'hold_1' && e.operation.status === 'rejected'));
});

test('stale targets and unknown writes cannot steer or stop a later run', async () => {
    const f = harness(), { bridge } = f.claim();
    f.emit({ type: 'agent_start' }); bridge.beginTurn('old');
    f.emit({ type: 'agent_settled' }); f.emit({ type: 'agent_start' });
    assert.equal((await bridge.dispatch({ turnId: 'old', action: 'stop', text: '停止任务' })).status, 'rejected');
    assert.equal((await bridge.dispatch({ turnId: 'unbound', action: 'steer', text: '只看第一项' })).status, 'rejected');
    bridge.beginTurn('slow'); let release;
    f.worker.request = async (_t, _p, _timeout, _token, check) => { await new Promise(resolve => { release = resolve; }); check(); f.writes.push(1); };
    const pending = bridge.dispatch({ turnId: 'slow', action: 'steer', text: '换个方向' });
    f.registry.release(f.parent); release(); assert.equal((await pending).status, 'rejected'); assert.equal(f.writes.length, 0);
    const { bridge: next } = f.claim(); next.beginTurn('timeout');
    f.worker.request = async (_t, _p, _timeout, _token, check) => { check(); f.writes.push(1); throw Object.assign(new Error(), { code: 'RPC_TIMEOUT' }); };
    const cmd = { turnId: 'timeout', action: 'steer', text: '只看中文' };
    assert.equal((await next.dispatch(cmd)).status, 'uncertain'); assert.equal((await next.dispatch(cmd)).status, 'duplicate'); assert.equal(f.writes.length, 1);
});
