const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { once } = require('node:events');
const { registerRepeatToolReminder } = require('../server/pi-repeat-tool-reminder');

function fixture({ mode = 'rpc', source = 'builtin', messageType = 'user' } = {}) {
    const hooks = new Map();
    registerRepeatToolReminder({ on: (name, fn) => hooks.set(name, fn),
        getAllTools: () => ['read', 'ls', 'grep', 'find'].map(name => ({ name, sourceInfo: { source } })) });
    const emit = (name, data = {}) => hooks.get(name)?.(data, { mode });
    emit('before_agent_start', { messageType });
    let index = 0;
    const step = ({ name = 'read', args = { path: 'private-file', offset: 1 }, text = 'private-error', success = false,
        parallel = false, mismatch = false, stopReason = 'toolUse' } = {}) => {
        const id = `call-${++index}`;
        const call = { id, type: 'toolCall', name, arguments: args };
        const result = { role: 'toolResult', toolCallId: mismatch ? 'other' : id, toolName: name,
            isError: !success, content: [{ type: 'text', text }] };
        const event = { messageEntryId: `entry-${index}`, message: { role: 'assistant', stopReason,
            content: parallel ? [call, { ...call, id: 'parallel' }] : [call] }, toolResults: [result] };
        assert.equal(emit('turn_end', event), undefined);
        return { event, result };
    };
    function next(options) {
        const { result } = step(options);
        return emit('context_with_system', { messages: [result] })?.messages.at(-1);
    }
    return { emit, step, next };
}

test('one advisory on the next request, insensitive to key order, no raw data or history mutation', () => {
    const { next, step, emit } = fixture();
    assert.equal(next(), undefined);
    assert.equal(next({ args: { offset: 1, path: 'private-file' } }), undefined);
    const { result } = step();
    const messages = [{ role: 'system', content: 'initial' }, result, { role: 'system', content: 'update' }];
    const original = structuredClone(messages);
    const projected = emit('context_with_system', { messages }).messages;
    assert.deepEqual(messages, original);
    const note = projected[1].content.at(-1);
    assert.deepEqual(projected, [messages[0], { ...result, content: [...result.content, note] }, messages[2]]);
    assert.equal(note.type, 'text');
    assert.match(note.text, /not a user message or permission/);
    assert.doesNotMatch(JSON.stringify(note), /private-file|private-error/);
    assert.equal(emit('context_with_system', { messages }), undefined);
    for (let i = 0; i < 6; i++) assert.equal(next(), undefined);
    emit('before_agent_start', { messageType: 'user' });
    next(); next(); assert.ok(next());
});

test('only consecutive individual failures of built-in file queries count', () => {
    for (const name of ['read', 'ls', 'find', 'grep']) {
        const { next } = fixture();
        assert.equal(next({ name }), undefined); assert.equal(next({ name }), undefined);
        assert.ok(next({ name }), name);
    }
    for (const middle of [{ success: true }, { name: 'ls' }, { text: 'changed' }, { parallel: true },
        { mismatch: true }, { stopReason: 'aborted' }, { args: { path: 'private-file', offset: 2 } },
        { args: { path: 'other', offset: 1 } }, { name: 'wait_for' }, { name: 'codemode' }]) {
        const { next } = fixture();
        next(); next(); assert.equal(next(middle), undefined); assert.equal(next(), undefined);
    }
    for (const excluded of [{ name: 'bash' }, { name: 'edit' }, { name: 'subagent' }, { name: 'wait_for' },
        { name: 'agent_thread' }, { name: 'codemode' }, { name: 'mcp__foo__read' }, { parallel: true },
        { text: 'x'.repeat(16385) }, { args: { path: 'x'.repeat(8193) } }, { args: { path: ['file'] } }]) {
        const { next } = fixture();
        for (let i = 0; i < 4; i++) assert.equal(next(excluded), undefined);
    }
    for (const scope of [{ source: 'extension' }, { mode: 'tui' }, { messageType: 'custom' }]) {
        const { next } = fixture(scope);
        for (let i = 0; i < 4; i++) assert.equal(next(), undefined);
    }
});

test('steering, lifecycle and uncertain context invalidate pending advice; duplicates are not new steps', () => {
    for (const boundary of ['message_start', 'agent_settled', 'session_before_compact', 'session_tree', 'session_switch', 'session_shutdown']) {
        const { next, step, emit } = fixture();
        const { event } = step(); emit('turn_end', event);
        assert.equal(next(), undefined);
        const { result } = step();
        emit(boundary, { message: { role: 'user' } });
        assert.equal(emit('context_with_system', { messages: [result] }), undefined, boundary);
        assert.equal(next(), undefined);
    }
    const { next, step, emit } = fixture();
    next(); next(); emit('turn_end', {});
    assert.equal(next(), undefined, 'missing step identity breaks the chain');
    next(); emit('message_start', { message: { role: 'custom' } });
    assert.equal(next(), undefined, 'intervening context breaks the chain');
    next(); assert.ok(next());
    emit('message_start', { message: { role: 'user' } });
    next(); next(); const { result } = step();
    assert.equal(emit('context_with_system', { messages: [result, { role: 'user' }] }), undefined);
    assert.equal(emit('context_with_system', { messages: [result] }), undefined);
});

test('managed Pi: identical missing-file queries, opt-in vs default, transient request only', { timeout: 90000 }, async t => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-reminder-')));
    const cwd = path.join(root, 'project'), agent = path.join(root, 'agent');
    fs.mkdirSync(cwd); fs.mkdirSync(agent);
    Object.assign(process.env, { PI_CODING_AGENT_DIR: agent, PI_PROJECT_ROOTS: root, PI_OFFLINE: '1' });
    const requests = [];
    const provider = http.createServer(async (req, res) => {
        let body = ''; for await (const chunk of req) body += chunk;
        requests.push(JSON.parse(body).messages);
        const useTool = requests.length <= 5;
        const delta = useTool ? { role: 'assistant', tool_calls: [{ index: 0, id: `read-${requests.length}`, type: 'function',
            function: { name: 'read', arguments: JSON.stringify({ path: 'missing.txt' }) } }] } : { role: 'assistant', content: 'Done' };
        res.writeHead(200, { 'Content-Type': 'text/event-stream' });
        const send = (delta, finish_reason) => res.write(`data: ${JSON.stringify({ id: 'test', object: 'chat.completion.chunk', model: 'fixture', choices: [{ index: 0, delta, finish_reason }] })}\n\n`);
        send(delta, null); send({}, useTool ? 'tool_calls' : 'stop');
        res.end('data: [DONE]\n\n');
    });
    provider.listen(0, '127.0.0.1'); await once(provider, 'listening');
    const { PiSessionStore } = require('../server/pi-session-store');
    const { PiAgentSupervisor } = require('../server/pi-agent-supervisor');
    const store = new PiSessionStore(), supervisor = new PiAgentSupervisor();
    t.after(async () => {
        await supervisor.dispose();
        await new Promise(resolve => provider.close(resolve));
        fs.rmSync(root, { recursive: true, force: true });
    });
    fs.writeFileSync(path.join(agent, 'settings.json'), JSON.stringify({ defaultProvider: 'fixture', defaultModel: 'fixture', enableInstallTelemetry: false, defaultProjectTrust: 'never' }));
    fs.writeFileSync(path.join(agent, 'models.json'), JSON.stringify({ providers: { fixture: { baseUrl: `http://127.0.0.1:${provider.address().port}/v1`, api: 'openai-completions', apiKey: 'synthetic', models: [{ id: 'fixture', input: ['text'], contextWindow: 32000, maxTokens: 1000 }] } } }));
    for (const on of [false, true]) {
        requests.length = 0;
        if (on) process.env.OHMYBUDDY_REPEAT_TOOL_REMINDER = '1';
        const session = await store.createSession(cwd, 'Reminder fixture');
        const worker = await supervisor.getWorker({ cwd, sessionPath: session.path, sessionId: session.id });
        let unsubscribe;
        const settled = new Promise(resolve => { unsubscribe = worker.subscribe(event => { if (event.type === 'agent_settled') resolve(); }); });
        try { await worker.request('prompt', { message: 'Inspect the fixture' }); await settled; } finally { unsubscribe(); }
        const entries = (await worker.request('get_entries')).entries;
        assert.equal(entries.filter(e => e.message?.role === 'toolResult' && e.message.isError).length, 5);
        assert.doesNotMatch(JSON.stringify(entries), /OhMyBuddy automatic diagnostic|ohmybuddy-repeat-tool-reminder/);
        assert.deepEqual(requests.map(messages => JSON.stringify(messages).includes('OhMyBuddy automatic diagnostic')), [false, false, false, on, false, false]);
        assert.equal(requests[3].at(-1).role, 'tool');
        assert.equal(requests[3].at(-1).tool_call_id, 'read-3');
        await supervisor.stopSession(session.path);
    }
});
