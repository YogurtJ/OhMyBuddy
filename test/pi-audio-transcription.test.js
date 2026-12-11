const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const express = require('express');
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-audio-transcription-')));
const cwd = path.join(root, 'project');
const agent = path.join(root, 'agent');
fs.mkdirSync(cwd);
fs.mkdirSync(agent);
process.env.PI_CODING_AGENT_DIR = agent;
process.env.PI_PROJECT_ROOTS = root;
process.env.PI_OFFLINE = '1';
const { PiSessionStore, getSdk } = require('../server/pi-session-store');
const { DocumentUploads } = require('../server/pi-document-uploads');
const { AudioTranscription } = require('../server/pi-audio-transcription');
const { mountAudioTranscription, requestedRange } = require('../server/pi-audio-transcription-routes');
const { WorkspaceAccessService } = require('../server/workspace-access-service');
const store = new PiSessionStore();
const supervisor = { removing: new Set(), moving: new Set(), getActiveWorker: () => null };
const documents = new DocumentUploads({ store, supervisor });
const directory = path.join(agent, 'transcripts');
const backend = { id: 'assembly', name: 'Test transcription', baseUrl: 'https://api.assemblyai.com', auth: { mode: 'header', header: 'Authorization' } };
const model = { id: 'model', providerId: 'assembly', name: 'Meeting audio', remoteModel: 'universal-2', protocol: 'assemblyai-file' };
const providers = {
    read: () => ({ revision: 'rev', document: { providers: [backend], transcriptionModels: [model] } }),
    withTranscription: async (_model, fn) => fn({ provider: backend, key: 'fixture-provider-key' })
};
const bytes = Buffer.alloc(17 * 1024 * 1024, 12);
bytes.write('ftypM4A ', 4);
let clock = 0;
test.after(async () => { await documents.dispose(); fs.rmSync(root, { recursive: true, force: true }); });

async function upload(name, data, requestId) {
    const session = await store.createSession(cwd, requestId);
    const uploaded = await documents.upload({ cwd, sessionId: session.id, requestId, name }, data);
    const { SessionManager } = await getSdk();
    const manager = SessionManager.open(session.path);
    manager.appendMessage({ role: 'user', content: uploaded.marker, timestamp: 1 });
    return { cwd, sessionId: session.id, id: uploaded.reference.id };
}

function mockVendor({ uncertain = false } = {}) {
    const calls = [];
    const fetch = async (url, options) => {
        calls.push([url, options.method]);
        assert.equal(options.headers.Authorization, 'fixture-provider-key');
        assert.equal(options.redirect, 'manual');
        if (url.endsWith('/upload')) {
            assert.deepEqual(options.body, bytes);
            return Response.json({ upload_url: 'https://cdn.assemblyai.com/upload/test' });
        }
        if (options.method === 'POST') {
            assert.equal(JSON.parse(options.body).language_code, 'zh');
            if (uncertain) throw new Error('Uncertain submission');
            return Response.json({ id: 'vendor-id' });
        }
        return Response.json({ id: 'vendor-id', status: 'completed', text: '确定交付。 待确认日期。', utterances: [
            { start: 1000, end: 2100, speaker: 'A', text: '确定交付。' }, { start: 2600, end: 4000, speaker: 'B', text: '待确认日期。' }
        ] });
    };
    const newService = () => new AudioTranscription({ documents, providers, directory, fetch, now: () => clock });
    return { calls, newService };
}

test('verified audio submits once, persists the remote ID and reads the same result after restart', async t => {
    const { calls, newService } = mockVendor();
    const service = newService();
    const input = await upload('客户.m4a', bytes, 'resume');
    const config = await service.operation(input, 'prepare');
    const options = { ...config, confirmed: true, language: 'zh' };
    await assert.rejects(service.operation(input, 'start', { ...options, configurationRevision: 'old' }), { status: 409 });
    await Promise.all([service.operation(input, 'start', options), service.operation(input, 'start', options)]);
    await service.dispose();
    assert.equal(calls.length, 2);
    const resumed = newService();
    t.after(() => resumed.dispose());
    clock += 6000;
    const result = await resumed.operation(input, 'read');
    assert.equal(result.state, 'done');
    assert.equal(result.segments[1].start, 2600);
    assert.equal(calls.length, 3);
    assert.equal((await resumed.operation(input, 'start', options)).state, 'done');
    assert.equal(calls.length, 3);
    const other = await store.createSession(cwd, 'Other');
    await assert.rejects(resumed.operation({ ...input, sessionId: other.id }, 'read'), { code: 'DOCUMENT_SCOPE' });

    const app = express();
    app.use(express.json());
    const access = new WorkspaceAccessService({ filePath: path.join(agent, 'audio-access.json'), envToken: () => 'fixture-audio-access' });
    const router = express.Router();
    router.use(access.middleware());
    mountAudioTranscription(router, resumed);
    app.use('/api/pi', router);
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(async () => { access.dispose(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
    const base = `http://127.0.0.1:${server.address().port}/api/pi/uploads/transcription`;
    const audio = `${base}/audio?${new URLSearchParams(input)}`;
    assert.equal((await fetch(audio)).status, 401);
    const headers = { Authorization: 'Bearer fixture-audio-access', Range: 'bytes=5-12' };
    const streamed = await fetch(audio, { headers });
    assert.equal(streamed.status, 206);
    assert.equal(streamed.headers.get('content-type'), 'audio/mp4');
    assert.equal(streamed.headers.get('content-range'), `bytes 5-12/${bytes.length}`);
    assert.deepEqual(Buffer.from(await streamed.arrayBuffer()), bytes.subarray(5, 13));
    const denied = await fetch(`${base}/audio?${new URLSearchParams({ ...input, sessionId: other.id })}`, { headers });
    assert.equal(denied.status, 403);
    const tryAgentFromBrowser = await fetch(`${base}/agent`, { method: 'POST', headers: { Authorization: headers.Authorization, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'read', id: input.id }) });
    assert.equal(tryAgentFromBrowser.status, 403);
    const worker = { cwd, sessionId: input.sessionId, path: (await store.getSession(cwd, input.sessionId)).path };
    const snapshot = await documents.branch(input);
    const realBranch = documents.branch;
    const active = supervisor.getActiveWorker;
    // The normal worker identity is resolved separately from the native attachment branch.
    access.agentThreadIdentity = req => req.headers.authorization === 'Bearer fixture-worker' && { kind: 'agent-thread', worker };
    supervisor.getActiveWorker = () => worker;
    documents.branch = async () => ({ ...snapshot, worker });
    try {
        const agentRead = await fetch(`${base}/agent`, { method: 'POST', headers: { Authorization: 'Bearer fixture-worker', 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'read', id: input.id, start: 2 }) });
        assert.equal(agentRead.status, 200);
        const result = await agentRead.json();
        assert.equal(result.unit, 'segments');
        assert.equal(result.segments.length, 1);
        assert.equal(result.segments[0].speaker, 'B');
    } finally {
        documents.branch = realBranch;
        supervisor.getActiveWorker = active;
    }
});

test('uncertain submission and unsupported audio cannot be silently replayed', async t => {
    const { calls, newService } = mockVendor({ uncertain: true });
    const service = newService();
    const input = await upload('uncertain.m4a', bytes, 'uncertain');
    const options = { ...await service.operation(input, 'prepare'), language: 'zh', confirmed: true };
    await service.operation(input, 'start', options);
    await service.dispose();
    const resumed = newService();
    t.after(() => resumed.dispose());
    assert.equal((await resumed.operation(input, 'start', options)).state, 'uncertain');
    assert.equal(calls.length, 2);
    const fake = await upload('fake.m4a', Buffer.from('Not an audio file'), 'invalid-audio');
    await resumed.operation(fake, 'start', { ...await resumed.operation(fake, 'prepare'), confirmed: true });
    await resumed.dispose();
    assert.equal((await resumed.operation(fake, 'status')).state, 'failed');
    assert.equal(calls.length, 2);
});

test('single byte ranges and suffixes are bounded to the verified original', () => {
    assert.deepEqual(requestedRange('bytes=-4', 10), { start: 6, end: 9 });
    assert.deepEqual(requestedRange('bytes=8-', 10), { start: 8, end: 9 });
    assert.equal(requestedRange('bytes=10-', 10), null);
    assert.equal(requestedRange('bytes=0-2,5-', 10), null);
});
