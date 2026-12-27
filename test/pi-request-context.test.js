'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { marker } = require('../public/pi-document-references');
const { PROGRESS_ENTRY } = require('../server/pi-task-progress');
const { sideToolGate } = require('../server/pi-side-tools');

const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-context-')));
Object.assign(process.env, { PI_CODING_AGENT_DIR: root, PI_PROJECT_ROOTS: root, PI_OFFLINE: '1', PI_SIDE_UPLOADS: '1',
    PI_WEB_NAVIGATION_TOKEN: 'fixture', PI_WORKSPACE_INTERNAL_ORIGIN: 'http://127.0.0.1:1' });
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
const load = require(process.env.PIVANE_TEST_PI_JITI).createJiti(__filename);
const { registerDocuments } = load('../server/pi-document-extension.ts');
const { registerTaskProgress } = load('../server/pi-task-progress-extension.ts');
const file = (n, format = 'image') => ({ id: n.toString(16).padStart(64, '0'), revision: 'b'.repeat(64),
    name: `file-${n}<&.${format}`, format, size: 100 });
const user = text => ({ role: 'user', content: [{ type: 'text', text }], timestamp: 1 });
const system = { role: 'system', content: 'Initial instructions', timestamp: 0 };
const model = { id: 'fixture', api: 'openai-responses', provider: 'fixture', baseUrl: 'http://127.0.0.1:1/v1',
    input: ['text', 'image'], reasoning: false, contextWindow: 32000, maxTokens: 1000 };
const assistant = content => ({ role: 'assistant', model: model.id, api: model.api, provider: model.provider,
    content, stopReason: content[0].type === 'toolCall' ? 'toolUse' : 'stop', timestamp: 2,
    usage: { input: 10, output: 2, cacheRead: 0, cacheWrite: 0, totalTokens: 12 } });
function batch(n, text = 'result') {
    const calls = [0, 1].map(i => ({ type: 'toolCall', id: `call_${n}_${i}`, name: 'read', arguments: { path: `file-${i}` } }));
    return [assistant(calls), ...calls.map(c => ({ role: 'toolResult', toolCallId: c.id, toolName: c.name,
        content: [{ type: 'text', text }], isError: false, timestamp: 3 }))];
}

// Exercise Pi's real hook ordering, system replay and request encoding without an HTTP request.
async function fixture(side = false) {
    const { SessionManager, createExtensionRuntime, ExtensionRunner } = await import('@earendil-works/pi-coding-agent');
    const sm = SessionManager.inMemory(root), handlers = new Map(), errors = [];
    const tools = ['get_attachment', 'read_document', 'update_plan'];
    const pi = { getActiveTools: () => tools, registerTool() {}, on(type, fn) { handlers.set(type, [...(handlers.get(type) || []), fn]); } };
    if (side) sideToolGate(pi);
    else { registerTaskProgress(pi); registerDocuments(pi); }
    const runner = new ExtensionRunner([{ path: 'fixture', handlers }], createExtensionRuntime(), root,
        { getBranch: () => sm.getBranch(), getSessionId: () => sm.getSessionId(), getSessionFile: () => 'fixture.jsonl' }, {});
    runner.setUIContext(undefined, 'rpc');
    runner.onError(e => errors.push(e.error));
    return { sm, tools, async project(messages) {
        const projected = await runner.emitContext(messages);
        assert.deepEqual(errors, []);
        return projected;
    } };
}
async function payload(messages, api = model.api) {
    const { convertToLlm } = await import('@earendil-works/pi-coding-agent');
    const { streamSimple } = await import(`@earendil-works/pi-ai/api/${api}`);
    let input;
    await streamSimple({ ...model, api }, { messages: convertToLlm(messages) }, { apiKey: 'synthetic',
        onPayload(body) { input = body.input ?? body.messages; throw new Error('Stop before dispatch'); } }).result();
    assert.ok(input);
    return input;
}

test('Responses: two old images never follow the latest user or tool batch, even after ten turns', async () => {
    const { sm, project } = await fixture();
    const messages = [system];
    const append = m => { sm.appendMessage(m); messages.push(m); };
    let previous = [];
    append(user(`image question\n${marker(file(1))}\n${marker(file(2))}`));
    for (let n = 0; n < 10; n++) {
        const input = await payload(await project(messages));
        assert.deepEqual(input.slice(0, previous.length), previous);
        previous = input;
        assert.equal(input.at(-1).role, 'user');
        assert.match(input.at(-1).content[0].text, n ? new RegExp(`task ${n}$`) : /^image question/);
        assert.equal(input.filter(item => item.role === 'user').length, n + 1);
        append(assistant([{ type: 'text', text: 'Done' }]));
        append(user(`task ${n + 1}`));
    }
    previous = await payload(await project(messages));
    for (let n = 0; n < 16; n++) {
        batch(n).forEach(append);
        const next = await payload(await project(messages));
        assert.deepEqual(next.slice(0, previous.length), previous);
        assert.deepEqual(next.slice(-2).map(item => item.type), ['function_call_output', 'function_call_output']);
        assert.equal(next.findLast(item => item.role === 'user').content[0].text, 'task 10');
        previous = next;
    }
});

test('compaction restores only missing branch references and progress before conversation, preserving system deltas', async () => {
    const { sm, project, tools } = await fixture();
    const old = file(1), recent = file(2, 'pdf'), foreign = file(3, 'file');
    const fork = sm.appendMessage(user(marker(old)));
    sm.appendMessage(user(marker(foreign)));
    sm.branch(fork);
    sm.appendCustomEntry(PROGRESS_ENTRY, { version: 1, id: 'saved', plan: [{ step: 'Task', status: 'pending' }] });
    const kept = sm.appendMessage({ role: 'user', content: marker(recent), timestamp: 2 });
    sm.appendCompaction('Fixture summary', kept, 20000);
    const messages = [system, ...sm.buildSessionContext().messages, { ...system, content: 'Later instruction' }, user('New task')];
    const original = structuredClone(messages);
    const projected = await project(messages);
    assert.deepEqual(projected.filter(m => m.role !== 'custom'), original);
    const index = projected.find(m => m.customType === 'pivane-document-index');
    assert.ok(index && !index.display);
    assert.deepEqual(JSON.parse(index.content.split('\n').at(-1)), [old]);
    assert.match(projected.find(m => m.customType === PROGRESS_ENTRY).content, /saved/);
    assert.equal(projected.at(-1).content[0].text, 'New task');
    const results = batch(1, marker(old));
    assert.deepEqual(await project([...messages, ...results]), [...projected, ...results]);
    assert.deepEqual(messages, original);
    assert.equal(sm.getBranch().some(e => e.customType === 'pivane-document-index'), false);
    tools.length = 0;
    assert.deepEqual(await project(messages), messages);
});

test('Anthropic: restored metadata stays out of the user-role tool results after compaction', async () => {
    const { sm, project } = await fixture();
    sm.appendMessage(user(marker(file(1))));
    const kept = sm.appendMessage(user('Continue current work'));
    sm.appendCompaction('Older task', kept, 20000);
    const messages = [system, ...sm.buildSessionContext().messages, ...batch(1)];
    const input = await payload(await project(messages), 'anthropic-messages');
    assert.ok(JSON.stringify(input.slice(0, -1)).includes(file(1).id));
    assert.equal(input.at(-1).role, 'user');
    assert.deepEqual(input.at(-1).content.map(c => c.type), ['tool_result', 'tool_result']);
});

test('restoration respects the existing 100-reference window, canonical markers and an empty conversation', async () => {
    const { sm, project } = await fixture();
    const files = Array.from({ length: 102 }, (_, n) => file(n));
    for (let i = 0; i < files.length; i += 6) sm.appendMessage(user(files.slice(i, i + 6).map(marker).join('\n')));
    assert.deepEqual(await project([system]), [system]);
    const edited = marker({ ...files[3], revision: 'c'.repeat(64) });
    const prompt = user(`${marker(files[2])}\n${edited}`);
    const [index, latest] = await project([prompt]);
    assert.equal(index.customType, 'pivane-document-index');
    assert.deepEqual(JSON.parse(index.content.split('\n').at(-1)), files.slice(3));
    assert.deepEqual(latest, prompt);
});

test('side chat restores only its own missing references, not fooled by an ID in tool output', async () => {
    const { sm, project } = await fixture(true);
    sm.appendMessage(user(marker(file(1))));
    sm.appendCustomMessageEntry('pivane-side-context-boundary', 'Start side chat', false);
    const side = file(2, 'file');
    sm.appendMessage(user(marker(side)));
    const messages = [system, user('Current task'), ...batch(1, side.id)];
    const projected = await project(messages);
    assert.equal(projected[0].role, 'system');
    assert.equal(projected[1].customType, 'pivane-document-index');
    assert.deepEqual(JSON.parse(projected[1].content.split('\n').at(-1)), [side]);
    assert.deepEqual(projected.slice(2), messages.slice(1));
});
