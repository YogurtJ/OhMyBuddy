const test = require('node:test');
const assert = require('node:assert/strict');
const { PiLiveState } = require('../server/pi-live-state');

test('live elapsed time is only reported for observed runs, preserving retries and clearing on settlement', () => {
    const live = new PiLiveState();
    live.state({ isStreaming: true });
    assert.equal(live.snapshot().elapsedMs, undefined);
    live.handle({ type: 'agent_start' });
    const start = live.started;
    live.handle({ type: 'agent_end' });
    live.handle({ type: 'agent_start' });
    assert.equal(live.started, start);
    assert.ok(live.snapshot().elapsedMs >= 0);
    live.handle({ type: 'agent_settled' });
    assert.equal(live.snapshot().elapsedMs, undefined);
    assert.equal(live.started, null);
});

test('retry restoration uses remaining time, discards provider errors and resets at native boundaries', () => {
    const live = new PiLiveState();
    const retry = { type: 'auto_retry_start', attempt: 2, delayMs: 12000, errorMessage: 'private preview' };
    live.handle(retry);
    assert.equal(live.snapshot().retry, undefined);
    live.handle({ type: 'agent_start' });
    live.handle({ type: 'agent_end' });
    live.handle(retry);
    const snapshot = live.snapshot();
    assert.equal(snapshot.retry.attempt, 2);
    assert.ok(snapshot.retry.remainingMs > 0 && snapshot.retry.remainingMs <= retry.delayMs);
    assert.doesNotMatch(JSON.stringify(snapshot), /private preview/);
    live.retry.until -= 20000;
    assert.deepEqual(live.snapshot().retry, { attempt: 2, remainingMs: 0 });
    for (const type of ['auto_retry_end', 'agent_start', 'agent_settled']) {
        live.handle(retry); live.handle({ type });
        assert.equal(live.snapshot().retry, undefined);
    }
    live.handle({ type: 'agent_start' });
    for (const invalid of [{ attempt: 0 }, { delayMs: -1 }, { delayMs: Infinity }]) {
        live.handle({ ...retry, ...invalid });
        assert.equal(live.snapshot().retry, undefined);
    }
});

test('only the last native failed root result ID survives in the live run', () => {
    const live = new PiLiveState();
    const finish = (toolCallId, extra) => live.handle({ type: 'message_end', message: { role: 'toolResult', toolCallId, isError: true, content: 'private result', ...extra } });
    live.handle({ type: 'agent_start' });
    finish('a'); finish('b'); finish('c', { isError: false }); finish('c/1', { parentToolCallId: 'c' }); finish('x'.repeat(1025));
    assert.equal(live.snapshot().failedToolId, 'b');
    assert.doesNotMatch(JSON.stringify(live.snapshot()), /private result/);
    live.handle({ type: 'agent_settled' });
    live.handle({ type: 'agent_start' });
    assert.equal(live.snapshot().failedToolId, undefined);
});

test('bounded live recovery retains the native parent association even when output is truncated', () => {
    const live = new PiLiveState();
    live.handle({ type: 'tool_execution_start', toolCallId: 'parent', toolName: 'codemode', args: {} });
    live.handle({ type: 'tool_execution_end', parentToolCallId: 'parent', toolCallId: 'nested', toolName: 'read',
        args: { path: 'fixture.txt' }, result: { content: [{ type: 'text', text: 'x'.repeat(100000) }] } });
    const snapshot = live.snapshot();
    assert.equal(snapshot.tools.find(row => row.toolCallId === 'nested').parentToolCallId, 'parent');
    assert.equal(snapshot.truncated, true);
    assert.ok(JSON.stringify(snapshot.tools.find(row => row.toolCallId === 'nested')).length < 65536);
});

test('authoritative parent result releases only that live nested tree, including deeper descendants', () => {
    const live = new PiLiveState();
    for (const [id, parent] of [['a', undefined], ['a1', 'a'], ['a2', 'a1'], ['b', undefined], ['b1', 'b']]) {
        live.handle({ type: 'tool_execution_start', toolCallId: id, parentToolCallId: parent, toolName: 'fixture', args: {} });
    }
    live.handle({ type: 'message_end', message: { role: 'toolResult', toolCallId: 'a', nestedCalls: { calls: [], complete: false } } });
    assert.deepEqual(live.snapshot().tools.map(row => row.toolCallId), ['b', 'b1']);
    live.handle({ type: 'agent_settled' });
    assert.deepEqual(live.snapshot().tools, []);
});

test('reconnect preview retains bounded final argument errors without converting them into executable arguments', () => {
    const live = new PiLiveState();
    live.handle({ type: 'message_start', message: { role: 'assistant', timestamp: 1 } });
    const call = { id: 'invalid', name: 'write', arguments: {}, argumentsError: 'Invalid arguments: ' + 'x'.repeat(20000) };
    live.handle({ type: 'message_update', assistantMessageEvent: { type: 'toolcall_end', contentIndex: 0, toolCall: call } });
    const snapshot = live.snapshot();
    assert.deepEqual(snapshot.message.content[0].arguments, {});
    assert.equal(snapshot.message.content[0].argumentsError, call.argumentsError.slice(0, 8192));
    assert.equal(snapshot.truncated, true);
    snapshot.message.content[0].argumentsError = 'changed preview';
    assert.equal(live.snapshot().message.content[0].argumentsError.length, 8192);
    assert.equal(call.argumentsError.length, 20019);
});
