const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'pivane-thread-results-')));
process.env.PI_CODING_AGENT_DIR = path.join(root, 'agent');
process.env.PI_PROJECT_ROOTS = root;
process.env.PI_OFFLINE = '1';
process.env.PI_WEB_NAVIGATION_TOKEN = 'synthetic-thread-token';
fs.mkdirSync(process.env.PI_CODING_AGENT_DIR);
const { THREAD_STATE, registerThreadResults, threadOutcome, bindingBoundary } = require('../server/channels/thread-results');
const { ChannelsService, digest } = require('../server/channels/service');
const { ChannelDeliveryError } = require('../server/channels/delivery-errors');
const refuse = async () => { throw new ChannelDeliveryError('reply-context-expired', false, -2); };
let SessionManager;
test.before(async () => { ({ SessionManager } = await import('@earendil-works/pi-coding-agent')); });
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
function turn(source = 'thread') {
    const manager = SessionManager.create(root, path.join(root, 'sessions'));
    const handlers = {}, notifications = [];
    const ctx = { mode: 'rpc', sessionManager: manager, ui: { notify: value => notifications.push(JSON.parse(value)) } };
    registerThreadResults({ on: (name, handler) => { handlers[name] = handler; }, appendEntry: (type, data) => manager.appendCustomEntry(type, data) });
    handlers.agent_start({}, ctx);
    if (source === 'thread') manager.appendMessage({ role: 'user', content: 'Synthetic question', timestamp: Date.now() });
    else manager.appendCustomMessageEntry(source === 'channel' ? 'pivane-channel-message' : 'pivane-cron-message', 'Synthetic input', true,
        source === 'channel' ? { messageId: 'a'.repeat(64) } : { runId: 'scheduled-run' });
    return { manager, notifications, finish: event => { handlers.agent_settled(event || {}, ctx); return notifications.at(-1).pivaneThreadResult; } };
}
const reply = (manager, text = 'Own final reply', stopReason = 'stop') => manager.appendMessage({ role: 'assistant',
    content: [{ type: 'text', text }], stopReason, timestamp: Date.now() });
test('native settlement identifies web/channel/cron sources and closes files before later turns', () => {
    for (const source of ['thread', 'channel', 'cron']) {
        const f = turn(source), m = f.manager;
        m.appendCustomEntry('pivane-deliverable', { id: 'own-file', manifestRevision: 1 });
        reply(m); const state = f.finish();
        assert.equal(state.source.kind, source);
        assert.equal(f.notifications[0].token, 'synthetic-thread-token');
        m.appendMessage({ role: 'user', content: 'Later input', timestamp: Date.now() });
        m.appendCustomEntry('pivane-deliverable', { id: 'later-file', manifestRevision: 2 }); reply(m, 'Later reply');
        const result = threadOutcome(SessionManager.open(m.getSessionFile()), state.id);
        assert.equal(result.body, 'Own final reply');
        assert.deepEqual(result.deliverables, [{ id: 'own-file', manifestRevision: 1 }]);
        f.finish(); assert.equal(f.notifications.length, 1, 'duplicate settlement cannot emit another result');
        const boundary = bindingBoundary(m);
        assert.equal(boundary.excludedTurnId, state.id, 'a binding after completion excludes that finished turn');
    }
});
test('stopped/error results have explicit terminal evidence, and other branches cannot read the result', () => {
    for (const status of ['stopped', 'error']) {
        const f = turn(), m = f.manager;
        const branchPoint = m.getLeafId();
        reply(m, 'Partial output', status === 'stopped' ? 'aborted' : 'error');
        const state = f.finish({ aborted: status === 'stopped' });
        assert.equal(state.status, status);
        assert.equal(threadOutcome(m, state.id).status, status);
        m.branch(branchPoint); reply(m, 'Different branch');
        assert.equal(threadOutcome(m, state.id), null);
    }
    const f = turn(); const state = f.finish({ aborted: true });
    assert.equal(threadOutcome(f.manager, state.id).status, 'stopped');
});
async function serviceFixture(t) {
    const supervisor = new EventEmitter();
    const service = new ChannelsService({ store: {}, supervisor, directory: path.join(root, 'channels-' + Math.random()),
        componentFactory: () => ({ status: () => ({ installed: false }) }) });
    await service.ready; service.claim();
    service.db.change(v => {
        v.accounts.push({ id: 'account', userId: 'one', token: 'synthetic', baseUrl: 'https://ilinkai.weixin.qq.com',
            enabled: true, allowedUsers: ['one', 'two', 'three'], cursor: '' });
        for (const peerId of ['one', 'two', 'three']) {
            v.peers.push({ accountId: 'account', peerId, contextToken: 'synthetic' });
            v.bindings.push({ id: 'binding-' + peerId, accountId: 'account', peerId, cwd: root, sessionId: 'session', replyMode: peerId === 'three' ? 'wechat' : 'all' });
        }
    });
    t.after(() => service.dispose());
    const event = { id: 'b'.repeat(64), target: { cwd: root, sessionId: 'session' }, source: { kind: 'thread' },
        status: 'completed', completedAt: Date.now() };
    return { service, supervisor, event };
}
async function busyFixture(t, mode = 'full') {
    const { service: s, supervisor } = await serviceFixture(t);
    const m = SessionManager.inMemory(root), sessionId = m.getSessionId(), target = { cwd: root, sessionId };
    s.db.change(v => {
        v.bindings = [{ ...v.bindings[0], ...target, deliveryMode: mode }];
        v.peers[0].sentSinceInbound = 10;
    });
    const texts = [], media = [];
    let workerCalls = 0, alerts = 0;
    const worker = { isIdle: () => false, exclusive: () => { workerCalls++; throw Error('no worker operation'); } };
    supervisor.getActiveWorker = () => worker;
    supervisor.getWorker = () => { workerCalls++; throw Error('must never start a worker'); };
    s.store.withSessionRead = async (cwd, id, action) => action({ cwd, id, path: 'fixture' }, { manager: () => m, validate() {} });
    s.adapter = { message: raw => raw, send: async (_a, p, text) => { texts.push(text); return {}; },
        sendMedia: async (_a, _p, file) => { media.push(file.name); return {}; } };
    s.collectDeliverables = async refs => refs.map(r => ({ name: r.id }));
    s.onRestricted = async () => { alerts++; };
    const add = (name, body, attachment = false) => {
        const id = digest(name), start = { id, sessionId, status: 'running' };
        m.appendCustomEntry(THREAD_STATE, start);
        m.appendMessage({ role: 'user', content: 'task', timestamp: Date.now() });
        if (attachment) m.appendCustomEntry('pivane-deliverable', { id: name, manifestRevision: 1 });
        const state = { ...start, replyEntryId: reply(m, body), completedAt: Date.now(), source: { kind: 'thread' }, status: 'completed' };
        m.appendCustomEntry(THREAD_STATE, state); s.admitThreadResult({ ...state, target });
        return s.db.value.jobs.at(-1).id;
    };
    let serial = 0;
    const incoming = (text, token = 'new') => s.receive('account', { msgs: [{ messageId: String(++serial), peerId: 'one', text, contextToken: token }] });
    const pump = async () => { s.pump(); await Promise.all([...s.runs.values()].map(r => r.promise)); };
    return { s, m, texts, media, add, incoming, pump, workerCalls: () => workerCalls, alerts: () => alerts };
}
test('a -2 refusal followed by /ping drains two results and their own files during an unrelated busy turn', async t => {
    const { s, m, add, incoming, pump, texts, media, workerCalls, alerts } = await busyFixture(t);
    const first = add('first', 'a'.repeat(1785), true), normal = s.adapter.send;
    s.adapter.send = refuse;
    await pump(); assert.ok(s.db.value.peers[0].contextExpiredAt); assert.equal(alerts(), 1);
    const second = add('second', 'b'.repeat(4011));
    m.appendCustomEntry(THREAD_STATE, { id: digest('busy'), sessionId: m.getSessionId(), status: 'running' });
    m.appendCustomEntry('pivane-deliverable', { id: 'not-yours', manifestRevision: 1 });
    await pump(); assert.equal((await s.snapshot()).peers[0].waitingCount, 2);
    s.adapter.send = normal; incoming('/ping');
    assert.equal(s.job(second).reason, 'reply-resuming'); assert.equal(s.db.value.jobs.at(-1).status, 'refreshed');
    await pump(); await pump(); await pump();
    assert.equal(workerCalls(), 0); assert.deepEqual(texts.map(v => v.length), [1785, 1800, 1800, 411]); assert.deepEqual(media, ['first']);
    assert.equal(s.job(first).status, 'delivered'); assert.equal(s.job(second).status, 'delivered');
    assert.equal(s.db.value.peers[0].sentSinceInbound, 5);
});
test('smart catch-up is one durable digest and /full retrieves only the selected native result', async t => {
    const { s, add, incoming, pump, texts, media, workerCalls } = await busyFixture(t, 'smart');
    s.db.change(v => { v.peers[0].contextExpiredAt = Date.now(); });
    const a = add('one', 'first report', true), b = add('two', 'second report');
    incoming('/ping'); await pump(); await pump();
    assert.equal(texts.length, 1); assert.match(texts[0], /first report/); assert.match(texts[0], /second report/);
    assert.equal(s.job(a).groupId, a); assert.equal(s.job(b).groupId, a); assert.equal(s.job(b).summaryOnly, true);
    assert.equal(s.db.value.peers[0].sentSinceInbound, 1); assert.deepEqual(media, []);
    assert.doesNotMatch(fs.readFileSync(s.db.file, 'utf8'), /first report|second report/);
    s.db.close(); s.db.load(); s.db.claim();
    incoming(`/full ${a.slice(0, 12)}`); await pump(); assert.equal(texts.at(-1), 'first report'); assert.deepEqual(media, ['one']);
    incoming('/full'); await pump(); assert.equal(texts.at(-1), 'second report'); assert.equal(workerCalls(), 0);
    s.db.change(v => { v.bindings[0].id = 'replacement'; });
    incoming(`/full ${a.slice(0, 12)}`); await pump(); assert.match(texts.at(-1), /没有找到/); assert.deepEqual(media, ['one']);
});
test('uncertain digest never replays a member and unknown partial receipts cannot authorize retrieval', async t => {
    const { s, add, incoming, pump } = await busyFixture(t, 'brief');
    s.db.change(v => { v.peers[0].contextExpiredAt = Date.now(); });
    const ids = [add('one', 'first'), add('two', 'second')]; let attempts = 0;
    s.adapter.send = async () => { attempts++; throw Error('ambiguous'); };
    incoming('/ping'); await pump(); await pump();
    assert.equal(attempts, 1); assert.ok(ids.every(id => s.job(id).status === 'uncertain' && s.job(id).sendStarted));
    incoming('/full'); assert.equal(s.db.value.jobs.at(-1).fullSource, undefined);
});
test('brief excerpts never repeat files; warnings use existing bubbles and a late receipt cannot charge the next context', async t => {
    const { s, add, incoming, pump, texts, media } = await busyFixture(t, 'brief');
    const text = '😀'.repeat(400);
    const id = add('long', text, true); await pump();
    assert.equal(s.job(id).summaryOnly, true); assert.match(texts[0], /\/ping/); assert.match(texts[0], /\/full/);
    assert.equal(s.db.value.peers[0].sentSinceInbound, 12); assert.deepEqual(media, ['long']);
    add('more', 'short'); await pump(); assert.equal(texts.at(-1), 'short');
    incoming('/full'); await pump(); assert.equal(texts.at(-1), text); assert.deepEqual(media, ['long']);
    const send = s.adapter.send;
    s.adapter.send = async (...args) => { incoming('/ping'); return send(...args); };
    add('late', 'late receipt'); await pump(); assert.equal(s.db.value.peers[0].sentSinceInbound, 0);
});
test('the first confirmed chunk is not duplicated after a mid-text -2, even after restart', async t => {
    const { s, add, incoming, pump, texts, media } = await busyFixture(t);
    const id = add('long', 'a'.repeat(1800) + 'tail', true), send = s.adapter.send;
    s.adapter.send = async (...args) => {
        if (texts.length) return refuse();
        return send(...args);
    };
    await pump(); assert.equal(s.job(id).status, 'ready'); assert.equal(s.job(id).sentChunks, 1);
    assert.ok(s.job(id).resumeHash); assert.equal(s.job(id).sendStarted, true);
    s.db.close(); s.db.load(); s.db.claim(); s.adapter.send = send;
    incoming('/ping'); await pump(); await pump();
    assert.deepEqual(texts, ['a'.repeat(1800), 'tail']); assert.deepEqual(media, ['long']);
    assert.equal(s.job(id).status, 'delivered'); assert.equal(s.db.value.peers[0].sentSinceInbound, 2);
});
test('waiting ping refresh is not guessed on missing context; smart mode is isolated per binding', async t => {
    const { s, incoming, pump, texts, workerCalls } = await busyFixture(t);
    await s.action({ action: 'delivery-mode', expectedRevision: s.db.value.revision, confirmed: true, bindingId: 'binding-one', deliveryMode: 'smart' });
    assert.equal(s.db.value.bindings[0].deliveryMode, 'smart');
    await assert.rejects(s.action({ action: 'delivery-mode', expectedRevision: s.db.value.revision, confirmed: true, bindingId: 'binding-one', deliveryMode: 'other' }));
    incoming('/ping', ''); await pump(); assert.equal(texts.length, 0);
    incoming('/ping'); await pump(); assert.equal(texts.length, 1); assert.equal(workerCalls(), 0);
    assert.equal(s.db.value.peers[0].sentSinceInbound, 1);
});
test('late refusal cannot invalidate a newer inbound epoch even with identical platform token bytes', async t => {
    const { s, add, incoming, pump, alerts } = await busyFixture(t);
    const id = add('late', 'later');
    const send = s.adapter.send;
    s.adapter.send = async () => {
        incoming('/ping', 'synthetic');
        return refuse();
    };
    await pump(); assert.equal(s.db.value.peers[0].contextExpiredAt, undefined); assert.equal(alerts(), 0);
    s.adapter.send = send; await pump(); assert.equal(s.job(id).status, 'delivered');
});
test('nine accepted texts plus one file warn once, then only actual refusals pause delivery and rate-limit alerts', async t => {
    const { s, add, incoming, pump, texts, media, alerts } = await busyFixture(t);
    s.db.change(v => { delete v.peers[0].sentSinceInbound; });
    for (let i = 1; i <= 9; i++) { add('item' + i, String(i), i === 9); await pump(); }
    assert.equal(texts.length, 9); assert.deepEqual(media, ['item9']);
    assert.match(texts[7], /\/ping/); assert.equal(texts.filter(v => v.includes('/ping')).length, 1);
    const { peers } = await s.snapshot();
    assert.equal(peers[0].sentSinceInbound, 10); assert.equal(peers[0].highUsage, true); assert.ok(peers[0].lastSentAt);
    assert.equal(peers[0].restricted, false); assert.equal(peers[1].sentSinceInbound, 0);
    assert.doesNotMatch(JSON.stringify(peers), /synthetic|contextToken|replyEpoch/);
    const refused = add('eleven', 'eleventh'); let sends = 0;
    s.adapter.send = async () => { sends++; return refuse(); };
    await pump(); await pump(); assert.equal(sends, 1); assert.equal(alerts(), 1);
    incoming('/ping'); await pump(); await pump(); assert.equal(sends, 2); assert.equal(alerts(), 1);
    assert.equal(s.job(refused).contextAttempts, 2); assert.equal(s.db.value.peers[0].sentSinceInbound, 0);
});
test('changing the reply layout cannot turn a rejected continuation into a replay or digest', async t => {
    const { s, add, incoming, pump, texts } = await busyFixture(t);
    const id = add('long', 'a'.repeat(1801)), send = s.adapter.send;
    s.adapter.send = async (...args) => texts.length ? refuse() : send(...args);
    await pump(); s.adapter.send = send; assert.ok(s.job(id).resumeHash);
    s.db.change(v => { v.bindings[0].deliveryMode = 'brief'; });
    add('another', 'next'); incoming('/ping'); await pump(); await pump();
    assert.equal(s.job(id).status, 'partial'); assert.equal(s.job(id).reason, 'reply-changed');
    assert.deepEqual(texts, ['a'.repeat(1800), 'next']);
});
test('smart threshold uses code points, and a captured /full cannot follow a different branch', async t => {
    const { s, m, add, incoming, pump, texts, workerCalls } = await busyFixture(t, 'smart');
    const exact = '😀'.repeat(1800); add('exact', exact); await pump();
    assert.equal(texts[0], exact);
    const leaf = m.getLeafId(), id = add('over', exact + 'x'); await pump();
    assert.equal(s.job(id).summaryOnly, true); assert.match(texts[1], /1801 字/);
    incoming('/full'); assert.equal(s.db.value.jobs.at(-1).fullSource, id);
    m.branch(leaf); reply(m, 'different branch'); await pump();
    assert.match(texts[2], /没有找到/); assert.doesNotMatch(texts[2], /😀|different branch/); assert.equal(workerCalls(), 0);
});
test('settlement snapshots all eligible bindings exactly once and never replays a source WeChat reply', async t => {
    const { service, supervisor, event } = await serviceFixture(t);
    supervisor.emit('thread-result', event); supervisor.emit('thread-result', event);
    assert.equal(service.db.value.jobs.length, 2);
    assert.ok(service.db.value.jobs.every(j => j.status === 'ready' && j.turnId === event.id && j.directReply === undefined));
    service.db.change(v => v.jobs.push({ id: 'c'.repeat(64), accountId: 'account', peerId: 'one', status: 'running' }));
    supervisor.emit('thread-result', { ...event, id: 'd'.repeat(64), source: { kind: 'channel', id: 'c'.repeat(64) } });
    const forwarded = service.db.value.jobs.filter(j => j.turnId === 'd'.repeat(64));
    assert.deepEqual(forwarded.map(j => j.peerId), ['two']);
    supervisor.emit('thread-result', { ...event, id: 'e'.repeat(64), source: { kind: 'cron', id: 'cron' } });
    assert.equal(service.db.value.jobs.some(j => j.turnId === 'e'.repeat(64)), false, 'cron uses its durable scheduler admission');
});
test('scheduled subscriptions follow all-results bindings unless the task explicitly enables delivery', async t => {
    const { service, event } = await serviceFixture(t);
    assert.deepEqual(service.captureScheduledRecipients({ ...event, notificationMode: 'inherit' }).map(r => r.peerId), ['one', 'two']);
    const refs = service.captureScheduledRecipients({ ...event, notificationMode: 'on' });
    assert.deepEqual(refs.map(r => r.peerId), ['one', 'two', 'three']);
    assert.equal(service.scheduledRecipient(refs[2], { ...event, notificationMode: 'inherit' }), null);
    service.db.change(v => { v.bindings[0].replyMode = 'wechat'; });
    assert.equal(service.scheduledRecipient(refs[0], { ...event, notificationMode: 'inherit' }), null);
});
test('late completion notices, revoked permissions and missing reply context do not acquire extra recipients', async t => {
    const { service, event } = await serviceFixture(t);
    service.db.change(v => {
        v.bindings[0].excludedTurnId = event.id;
        v.bindings[1].boundAt = event.completedAt + 1;
    });
    service.admitThreadResult(event); assert.equal(service.db.value.jobs.length, 0);
    service.db.change(v => { delete v.bindings[0].excludedTurnId; v.bindings[1].boundAt = 0; v.peers = []; v.accounts[0].allowedUsers = ['one']; });
    service.admitThreadResult(event);
    assert.equal(service.db.value.jobs.length, 1);
    const job = service.job(digest(['weixin-thread', event.id, 'account', 'one']));
    assert.equal(job.status, 'ready'); assert.equal(job.reason, 'reply-context-missing');
    service.db.change(v => { v.bindings[0].id = 'replacement'; });
    assert.equal(service.bindingFor(job), null, 'fixed binding identity cannot be transferred to a replacement');
});
