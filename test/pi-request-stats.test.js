const test = require('node:test');
const assert = require('node:assert/strict');

async function fixture() {
    const { registerRequestStats } = await import('../server/pi-request-stats-extension.mjs');
    const handlers = new Map(); let time = 0, reads = 0;
    registerRequestStats({ on(name, handler) { handlers.set(name, handler); } }, { now: () => { reads++; return time; } });
    const emit = (name, event = {}) => handlers.get(name)?.(event);
    const end = (output = 100, stopReason = 'stop', extra = {}) => emit('message_end', { message: {
        role: 'assistant', content: [], stopReason, usage: { output, reasoning: 40, totalTokens: output + 10 }, ...extra
    } })?.message;
    return { emit, end, handlers, advance: ms => { time += ms; }, reads: () => reads };
}

test('reply usage preserves reported zero, counts priced requests once and never sums earlier snapshots', async () => {
    const f = await fixture(); f.emit('agent_start');
    const request = (cost, extra = {}, reason = 'toolUse') => {
        f.emit('before_provider_request'); f.advance(100);
        return f.end(5, reason, { usage: { input: 60, cacheRead: 30, cacheWrite: 10, output: 5, cost }, ...extra }).pivaneRequestStats;
    };
    const first = request({ total: 0, totalFromProvider: true });
    assert.deepEqual(first.usage, { input: 60, cacheRead: 30, cacheWrite: 10, reportedUsd: 0, estimatedUsd: 0,
        reportedRequests: 1, estimatedRequests: 0, unpricedRequests: 0 });
    f.emit('session_before_compact'); f.emit('session_compact'); f.emit('agent_start');
    request({ total: 0.2, totalFromProvider: true }, { pivaneSpeed: { costMultiplier: 6 } });
    request({ total: 0.3 }, { pivaneSpeed: { costMultiplier: 2 } });
    request({ total: 0.7 }, { pivaneSpeed: { costMultiplier: null } });
    request({ total: 1 }, {}, 'error');
    request({ total: 0 });
    const final = request(undefined, {}, 'stop');
    assert.equal(final.requests, 6); assert.equal(final.excludedRequests, 1); assert.equal(final.outputTokens, 30);
    assert.deepEqual(final.usage, { input: 360, cacheRead: 180, cacheWrite: 60, reportedUsd: 0.2, estimatedUsd: 0.3,
        reportedRequests: 2, estimatedRequests: 1, unpricedRequests: 3 });
    assert.equal(first.usage.input, 60);
    f.emit('message_start', { message: { role: 'user' } });
    assert.deepEqual(request({ total: 0, totalFromProvider: true }).usage, first.usage);
    f.emit('agent_settled'); f.emit('agent_start');
    assert.equal(request({ total: 1 }).usage.reportedRequests, 0);
});

test('invalid usage hides the breakdown for the segment without losing valid timing or growing the snapshot', async () => {
    const f = await fixture(); f.emit('agent_start');
    function request(cacheRead) {
        f.emit('before_provider_request'); f.advance(50);
        return f.end(1, 'toolUse', { usage: { input: 5, cacheRead, cacheWrite: 0, output: 1, cost: { total: 0.01 } } }).pivaneRequestStats;
    }
    for (const bad of [null, undefined, -1, NaN, Infinity, 1.1, '4']) {
        f.emit('message_start', { message: { role: 'user' } });
        request(10); request(bad);
        const stats = request(20);
        assert.equal(stats.usage, undefined); assert.equal(stats.requests, 3);
    }
    f.emit('message_start', { message: { role: 'user' } });
    let stats;
    for (let i = 0; i < 10000; i++) stats = request(50);
    assert.equal(stats.usage.cacheRead, 500000);
    assert.ok(JSON.stringify(stats).length < 400);
});

test('boundary-only request sums exclude slow tools, retain reasoning once and survive overflow compaction', async () => {
    const f = await fixture();
    f.emit('agent_start'); f.emit('message_start', { message: { role: 'user' } });
    f.emit('before_provider_request'); f.advance(1000);
    const first = f.end(100, 'toolUse');
    assert.equal(first.pivaneRequestStats.outputTokens, 100, 'reasoning is already part of output');
    f.emit('tool_execution_start', { toolCallId: 'slow' });
    f.advance(60000);
    f.emit('tool_execution_end', { toolCallId: 'slow' });
    f.emit('message_end', { message: { role: 'toolResult', usage: { output: 900 } } });
    f.emit('before_provider_request'); f.advance(2000); f.end(0, 'error');
    f.emit('agent_end'); f.emit('session_before_compact');
    f.emit('before_provider_request'); f.advance(120000);
    assert.equal(f.end(999), undefined, 'summary output must not enter the meter');
    f.emit('session_compact'); f.emit('agent_start');
    f.emit('before_provider_request'); f.advance(3000);
    const final = f.end(300);
    assert.deepEqual(final.pivaneRequestStats, { version: 1, outputTokens: 400, requestMs: 4000, requests: 2, excludedRequests: 1,
        timing: { elapsedMs: 186000, toolMs: 60000, tools: 1 } });
    assert.equal(first.pivaneRequestStats.requests, 1, 'previous snapshots stay immutable');
    assert.equal(f.reads(), 8, 'two clock reads per request plus tool group boundaries');
    for (const name of ['message_update', 'provider_stream_event', 'after_provider_response', 'tool_execution_update']) assert.equal(f.handlers.has(name), false);
});

test('settlement, steering, reload and navigation never leak previous reply totals', async () => {
    const f = await fixture();
    for (const boundary of ['agent_settled', 'session_start', 'session_switch', 'session_tree', 'session_shutdown']) {
        f.emit('agent_start'); f.emit('before_provider_request'); f.advance(10); f.end(1000);
        f.emit(boundary); f.advance(60000); f.emit('agent_start');
        f.emit('before_provider_request'); f.advance(20);
        assert.equal(f.end(2).pivaneRequestStats.outputTokens, 2);
    }
    f.emit('message_start', { message: { role: 'user' } });
    f.emit('before_provider_request'); f.advance(30);
    assert.deepEqual(f.end(3).pivaneRequestStats, { version: 1, outputTokens: 3, requestMs: 30, requests: 1, excludedRequests: 0,
        timing: { elapsedMs: 30, toolMs: 0, tools: 0 } });
});

test('failed or cancelled compaction releases the guard and idle compaction never starts a run', async () => {
    const f = await fixture();
    f.emit('session_before_compact'); f.emit('before_provider_request'); f.advance(200);
    assert.equal(f.end(), undefined);
    f.emit('session_compact_failed'); f.emit('agent_start');
    f.emit('before_provider_request'); f.advance(100); f.end(20);
    f.emit('session_before_compact'); f.advance(9000); f.emit('session_compact_failed');
    f.emit('before_provider_request'); f.advance(200);
    assert.deepEqual(f.end(40).pivaneRequestStats, { version: 1, outputTokens: 60, requestMs: 300, requests: 2, excludedRequests: 0,
        timing: { elapsedMs: 9300, toolMs: 0, tools: 0 } });
});

test('missing usage, unavailable hooks, invalid clocks and interrupted messages are explicitly excluded', async () => {
    const f = await fixture(); f.emit('agent_start');
    f.end(); // no provider hook
    for (const extra of [{ usage: undefined }, { usage: { output: 0, totalTokens: 0 } }, { usage: { output: -1 } },
        { usage: { output: Infinity } }, { stopReason: 'aborted' }, { stopReason: 'deferred' }]) {
        f.emit('before_provider_request'); f.advance(100); f.end(10, 'stop', extra);
    }
    f.emit('before_provider_request'); f.advance(-1); f.end();
    f.emit('before_provider_request'); f.advance(100);
    assert.deepEqual(f.end(50).pivaneRequestStats, { version: 1, outputTokens: 50, requestMs: 100, requests: 1, excludedRequests: 8 });
});

test('transport retries keep the original request start; metadata size is constant over long runs', async () => {
    const f = await fixture(); f.emit('agent_start');
    f.emit('before_provider_request'); f.advance(1000); f.emit('before_provider_request'); f.advance(2000);
    assert.equal(f.end().pivaneRequestStats.requestMs, 3000);
    let message;
    for (let i = 0; i < 10000; i++) {
        f.emit('before_provider_request'); f.advance(10); message = f.end(1);
    }
    assert.equal(message.pivaneRequestStats.requests, 10001);
    assert.equal(f.reads(), 20002);
    const { timing, ...original } = message.pivaneRequestStats;
    assert.ok(JSON.stringify(original).length < 150);
    assert.deepEqual(timing, { elapsedMs: 103000, toolMs: 0, tools: 0 });
});

test('overlapping root tools count once, nested calls add no time, unmatched boundaries omit timing', async () => {
    const f = await fixture();
    const start = (toolCallId, parentToolCallId) => f.emit('tool_execution_start', { toolCallId, parentToolCallId });
    const end = (toolCallId, parentToolCallId) => f.emit('tool_execution_end', { toolCallId, parentToolCallId });
    f.emit('agent_start'); f.emit('before_provider_request'); f.advance(10);
    assert.equal(f.end(1, 'toolUse').pivaneRequestStats.timing, undefined);
    start('a'); f.advance(20); start('b'); start('a/1', 'a'); f.advance(25); end('a/1', 'a'); end('a');
    f.advance(15); end('b'); f.advance(10); start('c'); f.advance(30); end('c');
    f.emit('before_provider_request'); f.advance(40);
    const stats = f.end().pivaneRequestStats;
    assert.deepEqual(stats.timing, { elapsedMs: 150, toolMs: 90, tools: 3 });
    assert.equal(stats.requestMs, 50);
    for (const fault of [() => end('unknown'), () => start('open'), () => { start('dup'); start('dup'); end('dup'); }]) {
        f.emit('message_start', { message: { role: 'user' } }); f.emit('before_provider_request'); f.advance(2); fault();
        assert.equal(f.end().pivaneRequestStats.timing, undefined);
    }
    f.emit('agent_settled'); f.emit('agent_start'); f.emit('before_provider_request'); f.advance(3);
    assert.deepEqual(f.end().pivaneRequestStats.timing, { elapsedMs: 3, toolMs: 0, tools: 0 });
});
