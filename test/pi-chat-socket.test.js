'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { create } = require('../public/pi-chat-socket');

function fixture(onEvent) {
    const sent = [], events = [], overflows = [];
    const socket = { readyState: 1, send(raw) { sent.push(JSON.parse(raw)); } };
    const channel = create({ socket, translate: (message, arg) => message.replace('{0}', arg),
        onEvent: onEvent || (event => events.push(event)), onOverflow: reason => overflows.push(reason) });
    return { ...channel, socket, sent, events, overflows, emit: record => channel.receive(JSON.stringify(record)) };
}
const live = { runtimeId: 'current', sequence: 8 };
const event = (webSequence, type = 'message_update', webRuntimeId = 'current') => ({ type, webRuntimeId, webSequence });

test('only the owning connection resolves a request, including during bootstrap', async () => {
    const a = fixture(), b = fixture();
    const first = a.request('open_session'), second = b.request('open_session');
    const reply = id => ({ type: 'response', id, success: true, data: 'ready' });
    assert.notEqual(a.sent[0].id, b.sent[0].id);
    b.emit(reply(a.sent[0].id));
    a.close('session changed'); a.close('duplicate close');
    a.emit(reply(a.sent[0].id));
    await assert.rejects(first, { message: 'session changed', deliveryUnknown: true });
    b.emit(reply(b.sent[0].id));
    assert.equal(await second, 'ready');
    b.activate(live); b.emit(reply(b.sent[0].id));
    assert.deepEqual(b.events, []);
    await assert.rejects(a.request('prompt'), /尚未连接/);
    assert.equal(a.sent.length, 1);
});

test('timeout and transport failures retain uncertainty without replaying the request', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const f = fixture(); f.activate(live);
    const expired = f.request('prompt', {}, 100);
    t.mock.timers.tick(101);
    await assert.rejects(expired, { deliveryUnknown: true });
    f.emit({ type: 'response', id: f.sent[0].id, success: true });
    assert.deepEqual(f.events, []);
    assert.equal(f.sent.length, 1);
    for (const [errorCode, deliveryUnknown] of [['RPC_TIMEOUT', true], ['ECONNRESET', true], ['EPIPE', true], ['SESSION_BUSY', false]]) {
        const pending = f.request('steer');
        f.emit({ type: 'response', id: f.sent.at(-1).id, success: false, error: '操作中断', errorCode });
        await assert.rejects(pending, { errorCode, deliveryUnknown });
    }
    f.socket.send = () => { throw Error('send failed'); };
    await assert.rejects(f.request('prompt'), /send failed/);
    f.close('closed');
});

test('snapshot filters buffered and live frames, preserving lifecycle signals and one-off notices', () => {
    const f = fixture();
    f.receive('invalid'); f.receive('null');
    const deleted = { type: 'gateway_session_removed' }, moving = { type: 'gateway_session_moving' };
    const notice = { ...event(6, 'extension_ui_request'), method: 'notify' };
    f.emit(moving); f.emit(event(5)); f.emit(notice); f.emit(event(7, 'extension_error'));
    f.emit(event(8)); f.emit(event(20, 'agent_settled', 'old')); f.emit(event(9));
    assert.deepEqual(f.events, [moving]);
    f.activate(live); f.activate({ runtimeId: 'other', sequence: 1 });
    f.emit(event(9)); f.emit(event(12, 'agent_settled', 'other')); f.emit(event(10.5)); f.emit(event(10)); f.emit(deleted);
    assert.deepEqual(f.events, [moving, notice, event(7, 'extension_error'), event(9), event(10), deleted]);
});

test('a thread switch during buffer replay invalidates all remaining events', () => {
    const seen = [];
    const f = fixture(frame => { seen.push(frame); f.close('switch'); });
    f.emit(event(10)); f.emit(event(11)); f.activate(live); f.emit(event(12));
    assert.deepEqual(seen, [event(10)]);
});

test('bootstrap record and size limits release pending requests and stop delivery exactly once', async () => {
    for (const large of [false, true]) {
        const f = fixture();
        const pending = f.request('open_session');
        if (large) f.emit({ type: 'message_update', delta: 'a'.repeat(8 * 1024 * 1024) });
        else for (let i = 0; i <= 10000; i++) f.emit(event(i));
        f.emit(event(12345)); f.activate(live);
        await assert.rejects(pending, { deliveryUnknown: true });
        assert.equal(f.overflows.length, 1);
        assert.deepEqual(f.events, []);
    }
});
