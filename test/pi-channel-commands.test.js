const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pivane-channel-commands-'));
process.env.PI_CODING_AGENT_DIR = path.join(root, 'agent');
process.env.PI_PROJECT_ROOTS = root; process.env.PI_OFFLINE = '1';
const { ChannelsService, parseSlash } = require('../server/channels/service');
const { ChannelStore } = require('../server/channels/store');
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const until = async fn => { for (let i = 0; i < 100; i++) { if (fn()) return; await delay(5); } throw Error('Fixture timed out'); };
function fixture(t, text) {
    const cwd = path.join(root, String(Math.random())); fs.mkdirSync(cwd);
    const db = new ChannelStore(path.join(cwd, 'channel')); db.claim(); t.after(() => db.close());
    const sessions = new Map(['a', 'b', 'c'].map(id => [id, { id, cwd, path: path.join(cwd, id + '.jsonl'), name: id.toUpperCase() }]));
    const job = { id: 'job', accountId: 'bot', peerId: 'owner', bindingId: 'binding', target: { cwd, sessionId: 'a' }, status: 'queued', text };
    db.change(v => Object.assign(v, { accounts: [{ id: 'bot', userId: 'owner', allowedUsers: ['owner'], enabled: true, token: 'fixture', baseUrl: 'https://ilinkai.weixin.qq.com', cursor: '' }],
        bindings: [{ id: 'binding', accountId: 'bot', peerId: 'owner', cwd, sessionId: 'a' }],
        peers: [{ accountId: 'bot', peerId: 'owner', contextToken: 'fixture' }], jobs: [job] }));
    const s = Object.create(ChannelsService.prototype), calls = [], sends = [];
    const state = { model: { provider: 'first', id: 'common' }, thinkingLevel: 'off' };
    const worker = { operation: false, channelCommandId: null, isIdle() { return !this.operation; },
        async request(type, payload, timeout, beforeSend) {
            await s.beforeRpc?.(type);
            beforeSend?.(); calls.push({ type, payload, timeout, commandStatus: s.job('job').status });
            if (type === 'get_state') return structuredClone(state);
            if (type === 'get_available_models') return { models: [{ provider: 'first', id: 'common' }, { provider: 'second', id: 'common' }] };
            if (type === 'get_available_thinking_levels') return { levels: ['off', 'high'] };
            if (type === 'compact') { await s.compact?.(); state.webCompaction = s.compactionResult; }
            if (type === 'set_model') state.model = { provider: payload.provider, id: payload.modelId };
            if (type === 'set_thinking_level') state.thinkingLevel = payload.level;
            return {};
        },
        async exclusive(callback) {
            if (this.operation) throw Object.assign(Error('busy'), { code: 'SESSION_BUSY' });
            this.operation = true;
            try { return await callback(this.request.bind(this), state); }
            finally { this.operation = false; }
        },
        async channelTurn(input, hooks) { calls.push({ type: 'channel', input }); if (!hooks.admit()) return { cancelled: true }; hooks.accepted(); return { status: 'completed' }; }
    };
    Object.assign(s, { ready: Promise.resolve(), db, runs: new Map(), operations: new Set(), pollers: new Map(), connections: new Map(), stopping: false, mutating: false, error: null, isSuspended: () => false,
        stopController: new AbortController(), sent: sends, adapter: { send: async (_a, _p, body) => { sends.push(body); return {}; } },
        store: { sessionLists: new Map(),
            getSession: async (_cwd, id) => { if (!sessions.has(id)) throw Error('missing'); return sessions.get(id); },
            listSessions: async () => [...sessions.values()],
            withSessionRead: async (dir, id, fn) => fn(await s.store.getSession(dir, id), { manager: () => ({ getEntries: () => sessions.get(id).entries || [], getBranch: () => sessions.get(id).entries || [] }), validate() {} }),
            createSession: async () => { const created = { id: 'new', cwd, path: path.join(cwd, 'new.jsonl'), name: 'New' }; sessions.set('new', created); return created; }
        }, supervisor: { getActiveWorker: () => worker, getWorker: async () => worker },
        collectDeliverables: async () => [], collectMediaAssets: async () => [], readOutcome: async () => ({ status: 'completed', body: 'reply', deliverables: [] }) });
    return { s, db, job, worker, calls, sends, state, sessions, cwd };
}

test('read-only target conflicts keep stop queued until verification succeeds, without submitting twice', async t => {
    const { s, worker, job, calls, sends } = fixture(t, '/stop');
    const read = s.store.withSessionRead; let conflict = true;
    s.store.withSessionRead = (...args) => { if (conflict) throw Error('Session file changed'); return read(...args); };
    const request = worker.request.bind(worker);
    worker.request = (type, payload, timeout, token, beforeSend) => request(type, payload, timeout, beforeSend || token);
    s.runs.set('active-turn', { target: job.target, worker });
    s.pump(); await until(() => !s.runs.has('job'));
    assert.equal(s.job('job').status, 'queued'); assert.equal(s.job('job').text, '/stop');
    assert.notEqual(s.job('job').commandSubmitted, true); assert.equal(calls.length, 0); assert.equal(sends.length, 0);
    conflict = false; s.pump(); await until(() => !s.runs.has('job'));
    assert.equal(s.job('job').status, 'reviewed'); assert.equal(s.job('job').commandSubmitted, true);
    assert.equal(calls.filter(call => call.type === 'abort').length, 1);
    s.pump(); await delay(10); assert.equal(calls.filter(call => call.type === 'abort').length, 1);
});

test('read-only target conflicts retain a ready direct reply without marking delivery uncertain', async t => {
    const { s, calls, sends } = fixture(t, 'unused'); const read = s.store.withSessionRead;
    s.updateJob('job', { status: 'ready', directReply: 'already prepared response', text: undefined });
    s.store.withSessionRead = () => { throw Error('Session file changed'); };
    s.pump(); await until(() => !s.runs.has('job'));
    assert.equal(s.job('job').status, 'ready'); assert.equal(s.job('job').directReply, 'already prepared response');
    assert.notEqual(s.job('job').sendStarted, true); assert.equal(sends.length, 0); assert.equal(calls.length, 0);
    s.store.withSessionRead = read; s.pump(); await until(() => !s.runs.has('job'));
    assert.equal(s.job('job').status, 'delivered'); assert.deepEqual(sends, ['already prepared response']);
});

for (const status of ['queued', 'ready']) test(`revocation during ${status} target verification is not overwritten by a read conflict`, async t => {
    const { s, db, calls, sends } = fixture(t, '/stop'); const started = deferred(), release = deferred();
    if (status === 'ready') s.updateJob('job', { status, directReply: 'do not send', text: undefined });
    s.store.withSessionRead = async () => { started.resolve(); await release.promise; throw Error('Session file changed'); };
    s.pump(); await started.promise;
    db.change(value => { value.accounts[0].enabled = false; value.jobs[0].status = 'cancelled'; });
    release.resolve(); await until(() => !s.runs.has('job'));
    assert.equal(s.job('job').status, 'cancelled'); assert.equal(calls.length, 0); assert.equal(sends.length, 0);
    s.pump(); assert.equal(s.runs.size, 0);
});

test('mutating command is durably dispatching before native submission and restart cannot requeue it', async t => {
    const { s, db, calls, cwd } = fixture(t, '/compact'); const started = deferred(), release = deferred();
    s.compactionResult = { status: 'success', tokensBefore: 1000, estimatedTokensAfter: 100 };
    s.compact = async () => { started.resolve(); await release.promise; };
    const work = s.run('job', {}); await started.promise;
    const saved = JSON.parse(fs.readFileSync(db.file));
    assert.equal(saved.jobs[0].status, 'dispatching'); assert.equal(saved.jobs[0].commandSubmitted, true);
    const directory = path.join(cwd, 'restart'); fs.mkdirSync(directory); fs.writeFileSync(path.join(directory, 'state.json'), JSON.stringify(saved), { mode: 0o600 });
    const reopened = new ChannelStore(directory); reopened.claim();
    assert.equal(reopened.value.jobs[0].status, 'uncertain'); reopened.close();
    release.resolve(); await work;
    assert.equal(calls.filter(c => c.type === 'compact').length, 1); assert.equal(s.job('job').status, 'delivered');
});

test('revocation during worker startup cancels a command without changing the model', async t => {
    const { s, db, worker, state, calls } = fixture(t, '/model second/common'); const started = deferred(), release = deferred();
    s.supervisor.getWorker = async () => { started.resolve(); await release.promise; return worker; };
    const work = s.run('job', {}); await started.promise;
    db.change(v => { v.accounts[0].enabled = false; v.jobs[0].status = 'cancelled'; }); release.resolve(); await work;
    assert.equal(state.model.provider, 'first'); assert.equal(s.job('job').status, 'cancelled');
    assert.equal(calls.some(c => c.type === 'set_model'), false);
});

test('permission is rechecked immediately before RPC submission, after readiness waits', async t => {
    const { s, db, calls } = fixture(t, '/thinking high');
    s.beforeRpc = async type => { if (type === 'set_thinking_level') db.change(v => { v.accounts[0].allowedUsers = []; }); };
    await s.run('job', {});
    assert.equal(calls.some(c => c.type === 'set_thinking_level'), false); assert.equal(s.job('job').status, 'cancelled');
});

test('model reads and mutation reserve the worker against an overlapping web turn', async t => {
    const { s, worker, calls } = fixture(t, '/model second/common'); let blocked = false;
    s.beforeRpc = async type => {
        if (type === 'get_available_models') { await assert.rejects(worker.exclusive(() => {}), /busy/); blocked = true; }
    };
    await s.run('job', {}); assert.ok(blocked);
    assert.equal(calls.find(c => c.type === 'set_model').timeout, null, 'mutating RPC retains operation until response/process exit');
    assert.equal(worker.channelCommandId, null);
});

test('ambiguous bare model ID requests disambiguation; full provider ID is exact', async t => {
    const { s, calls, sends } = fixture(t, '/model common'); await s.run('job', {});
    assert.equal(calls.some(c => c.type === 'set_model'), false); assert.match(sends[0], /多个匹配/);
});

for (const command of ['/confirm', '/confirm shared', '/media', '/media plan-1111', '/result', '/result plan-1111', '/confirm plan-2222', '/confirm plan-1111']) {
    test(`media query / unique selection: ${command}`, async t => {
        const { s, sessions, sends } = fixture(t, command), submitted = [];
        const plans = ['1', '2'].map(n => ({ id: 'plan-' + [8, 4, 4, 4, 12].map(length => n.repeat(length)).join('-'), kind: 'video', summary: 'shared ' + n, modelId: 'fixture', parameters: {} }));
        sessions.get('a').entries = plans.map(plan => ({ type: 'message', message: { role: 'toolResult', toolName: 'media_generate', details: { plan } } }));
        s.mediaLabService = { chatRequests: {
            publicState: key => ({ attempts: key === plans[1].id ? [{ status: 'running' }] : [] }),
            run: async input => { submitted.push(input.key); return { status: 'changed' }; }
        } };
        await s.run('job', {});
        assert.deepEqual(submitted, command === '/confirm plan-1111' ? [plans[0].id] : []);
        assert.match(sends[0], /媒体卡片|待确认|规范化/);
        if (command === '/confirm' || command === '/confirm shared') assert.match(sends[0], /未提交生成/);
    });
}
test('a media number uses the delivered menu, not a newer plan, title, or unconfirmed delivery', async t => {
    const { s, db, sessions, sends } = fixture(t, '/media');
    const submitted = [];
    const entry = n => ({ type: 'message', message: { role: 'toolResult', toolName: 'media_generate', details: { plan: {
        id: `plan-${n.repeat(8)}-1111-4111-8111-111111111111`, summary: `clip ${n}`, kind: 'video', modelId: 'fixture', parameters: {}
    } } } });
    sessions.get('a').entries = [entry('1'), entry('2')];
    s.mediaLabService = { chatRequests: { publicState: () => ({ attempts: [] }), run: async input => { submitted.push(input.key); return { status: 'changed' }; } } };
    s.adapter.message = raw => raw;
    const run = async (messageId, text) => {
        s.receive('bot', { msgs: [{ messageId, peerId: 'owner', text }] });
        await s.run(db.value.jobs.at(-1).id, {});
    };
    await s.run('job', {}); assert.match(sends[0], /\[1\] clip 2/);
    db.close(); db.load(); db.claim();
    sessions.get('a').entries.push(entry('3'));
    await run('query', '/media 1'); assert.match(sends.at(-1), /待确认：clip 2/); assert.deepEqual(submitted, []);
    await run('pick', '/confirm 1'); assert.deepEqual(submitted, [entry('2').message.details.plan.id]);
    s.updateJob('job', { mediaPresentedAt: Date.now() - 31 * 60000 });
    await run('expired', '/confirm 1'); assert.match(sends.at(-1), /失效|过期/);
    s.updateJob('job', { mediaPresentedAt: Date.now(), status: 'uncertain', sendStarted: true });
    await run('unknown', '/confirm 1'); assert.match(sends.at(-1), /失效|过期/);
    assert.equal(submitted.length, 1);
});
test('a native-only media preparation cannot authorize a new generation', async t => {
    const { s, sessions, sends } = fixture(t, '/confirm');
    const plan = { id: 'plan-11111111-1111-4111-8111-111111111111', modelId: 'fixture', kind: 'image', parameters: {} };
    sessions.get('a').entries = [{ type: 'custom', customType: 'pivane-media-plan', data: { version: 1, toolCallId: 'call', plan } }];
    let starts = 0;
    s.mediaLabService = { chatRequests: { publicState: () => ({ attempts: [] }), run() { starts++; } } };
    await s.run('job', {});
    assert.equal(starts, 0); assert.match(sends[0], /需核对/);
});
test('a quote, voice or attachment cannot issue controls or approve a step, including after restart', async t => {
    const { s, db, calls } = fixture(t, 'ordinary');
    s.adapter.message = require('../server/channels/weixin-inbound').message;
    let answered = 0;
    s.approvals = { answer() { answered++; }, forgetJob() {} };
    const media = { aes_key: 'private', encrypt_query_param: 'secret' };
    const msgs = [[{ type: 3, voice_item: { text: '同意 A1' } }],
        [{ type: 1, text_item: { text: '/confirm' }, ref_msg: { svr_id: '123' } }],
        [{ type: 4, file_item: { file_name: 'x', media } }, { type: 1, text_item: { text: '/new' } }],
        [{ type: 3, voice_item: {} }, { type: 1, text_item: { text: '/stop' } }]]
        .map((item_list, i) => ({ message_id: String(i), message_type: 1, from_user_id: 'owner', item_list }));
    s.receive('bot', { msgs });
    db.close(); db.load(); db.claim();
    assert.deepEqual(db.value.jobs.slice(1).map(j => j.status), ['ready', 'ignored', 'ignored', 'ignored']);
    await s.run(db.value.jobs[1].id, {});
    assert.equal(calls.length, 0); assert.equal(answered, 0);
    assert.doesNotMatch(JSON.stringify(db.value.jobs), /secret|同意 A1/);
});
test('opted-in scanner transcription reserves once before the upload, then only dispatches text', async t => {
    const { s, db, calls } = fixture(t, 'ordinary');
    const revision = 'a'.repeat(64);
    let uploads = 0;
    s.transcription = { catalog: async () => ({ revision, defaultModelId: 'model' }), transcribe: async (input, admit) => {
        assert.ok(admit()); assert.equal(input.modelId, 'model'); assert.ok(db.value.jobs.at(-1).transcribing);
        uploads++; return { text: 'hello voice' };
    } };
    s.adapter.message = require('../server/channels/weixin-inbound').message;
    s.adapter.downloadFile = async () => Buffer.from('RIFFxxxxWAVE');
    const voice = message_id => ({ message_id, message_type: 1, from_user_id: 'owner', item_list: [{ type: 3, voice_item: { media: { aes_key: 'private', encrypt_query_param: 'secret' } } }] });
    s.receive('bot', { msgs: [voice('off')] }); assert.equal(db.value.jobs.at(-1).inputIssue, 'voice-unavailable');
    await s.action({ action: 'voice-asr', accountId: 'bot', confirmed: true, modelId: 'model', catalogRevision: revision, expectedRevision: db.value.revision });
    s.receive('bot', { msgs: [voice('on'), voice('on')] });
    const id = db.value.jobs.at(-1).id;
    db.close(); db.load(); db.claim();
    await s.run(id, {});
    assert.equal(uploads, 1); assert.equal(calls[0].input.text, 'hello voice'); assert.equal(calls[0].input.voice, true);
    assert.equal(s.job(id).audio, undefined);
    s.receive('bot', { msgs: [voice('lost')] }); const lost = db.value.jobs.at(-1).id;
    s.updateJob(lost, { status: 'dispatching', transcribing: true }); db.close(); db.load(); db.claim();
    assert.equal(s.job(lost).reason, 'asr-interrupted'); assert.equal(s.job(lost).audio, undefined);
});
test('large image groups are rejected before submission; provider details never reach the chat', async t => {
    for (const fail of [true, false]) {
        const { s, calls, sends } = fixture(t, 'test');
        s.updateJob('job', { images: [{}, {}] });
        s.adapter.downloadImage = async () => { if (fail) throw Error('secret download response'); return { data: 'A'.repeat(13 * 1024 * 1024) }; };
        await s.run('job', {});
        assert.equal(calls.length, 0); assert.equal(s.job('job').status, 'delivered'); assert.equal(s.job('job').images, undefined);
        assert.match(sends[0], fail ? /无法读取微信图片/ : /总体积/); assert.doesNotMatch(sends[0], /secret/);
    }
});
test('revoked file download may not commit a private upload or revive the cancelled job', async t => {
    const { s, db, calls } = fixture(t, 'test');
    s.updateJob('job', { files: [{ name: 'private.pdf', fullUrl: '', encryptQueryParam: 'opaque', aesKey: 'private' }] });
    let uploaded = false;
    s.documents = { upload: async () => { uploaded = true; } };
    s.adapter.downloadFile = async () => {
        await s.action({ action: 'account', confirmed: true, accountId: 'bot', enabled: false, allowedUsers: [], expectedRevision: db.value.revision });
        return Buffer.from('private');
    };
    await s.run('job', {});
    assert.equal(s.job('job').status, 'cancelled'); assert.equal(s.job('job').files, undefined);
    assert.equal(calls.length, 0); assert.equal(uploaded, false);
});
test('resume keeps original indices after an earlier candidate is deleted', async t => {
    const { s, db, sessions, cwd } = fixture(t, '/resume 2');
    db.change(v => Object.assign(v.peers[0], { resumeCandidates: ['deleted', 'b', 'c'], resumeCwd: cwd, resumeListedAt: Date.now() }));
    sessions.delete('deleted'); await s.run('job', {}); assert.equal(db.value.bindings[0].sessionId, 'b');
});

test('resume deleted candidate refuses to shift its number', async t => {
    const { s, db, sends, cwd } = fixture(t, '/resume 1');
    db.change(v => Object.assign(v.peers[0], { resumeCandidates: ['deleted', 'b'], resumeCwd: cwd, resumeListedAt: Date.now() }));
    await s.run('job', {}); assert.equal(db.value.bindings[0].sessionId, 'a'); assert.match(sends[0], /已不存在/);
});

for (const kind of ['missing', 'stale', 'other-project']) test(`resume ${kind} numbered list requires a fresh list`, async t => {
    const { s, db, cwd, sends } = fixture(t, '/resume 2');
    if (kind !== 'missing') db.change(v => Object.assign(v.peers[0], { resumeCandidates: ['a', 'b'], resumeCwd: kind === 'other-project' ? '/elsewhere' : cwd, resumeListedAt: kind === 'stale' ? 1 : Date.now() }));
    await s.run('job', {}); assert.equal(db.value.bindings[0].sessionId, 'a'); assert.match(sends[0], /列表已失效/);
});

for (const marker of ['pivane-extension-assistant', 'pivane-profile-authoring']) test(`resume rejects ${marker} management target`, async t => {
    const { s, db, sessions, sends } = fixture(t, '/resume b');
    sessions.get('b').entries = [{ type: 'custom', customType: marker }];
    await s.run('job', {}); assert.equal(db.value.bindings[0].sessionId, 'a'); assert.match(sends[0], /管理助手/);
});

test('new then an already queued message preserves peer order and targets the new thread', async t => {
    const { s, db, job, calls } = fixture(t, '/new');
    db.change(v => v.jobs.push({ ...job, id: 'follow', text: 'Continue in the new thread' }));
    await s.run('job', {}); assert.equal(s.job('follow').target.sessionId, 'new');
    await s.run('follow', {}); assert.equal(s.job('follow').status, 'delivered');
    assert.equal(calls.filter(c => c.type === 'channel').length, 1);
});

test('a changed binding returns an explicit cancellation notice without running the input', async t => {
    const { s, db, calls, sends } = fixture(t, 'Do not execute in a different thread');
    db.change(v => { v.bindings[0].id = 'replacement'; v.bindings[0].sessionId = 'b'; });
    await s.run('job', {}); assert.equal(calls.length, 0); assert.match(sends[0], /尚未执行/);
});

for (const [status, text] of [['success', /压缩完成.*1\.0k.*100/], ['unchanged', /无需压缩/], ['cancelled', /已取消/], ['error', /未完成/]]) {
    test(`compact reports proven ${status}`, async t => {
        const { s, sends } = fixture(t, '/compact'); s.compactionResult = { status, tokensBefore: 1000, estimatedTokensAfter: 100 };
        await s.run('job', {}); assert.match(sends[0], text);
    });
}
test('compact without completion proof becomes uncertain rather than claiming success', async t => {
    const { s, sends } = fixture(t, '/compact'); s.compactionResult = null;
    s.pump(); await until(() => s.runs.size === 0);
    assert.equal(s.job('job').status, 'uncertain'); assert.equal(sends.length, 0);
});

test('a settled turn whose reply cannot be proved yet is recovered from native history, never left running', async t => {
    const { s, worker, calls, sends } = fixture(t, 'Hello');
    worker.channelTurn = async (input, hooks) => { calls.push({ type: 'channel', input }); hooks.accepted(); return null; };
    s.pump(); await until(() => s.runs.size === 0);
    assert.equal(s.job('job').status, 'uncertain'); assert.ok(s.job('job').uncertainAt);
    s.pump(); await until(() => s.runs.size === 0); assert.equal(s.job('job').status, 'ready');
    s.pump(); await until(() => s.runs.size === 0);
    assert.equal(s.job('job').status, 'delivered'); assert.deepEqual(sends, ['reply']);
    assert.equal(calls.filter(c => c.type === 'channel').length, 1, 'the task is never run again');
});
