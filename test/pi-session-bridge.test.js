'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const bridge = require('../server/pi-session-bridge');
const { AgentWorker } = require('../server/pi-agent-supervisor');

const managed = { source: 'extension', path: path.resolve(__dirname, '../server/pi-web-session-extension.ts'),
    name: 'pivane-web-navigate', description: 'managed-v1; speed-v1; model-catalog-v1' };
const side = { ...managed, sourceInfo: { path: `<inline:${bridge.sideSpeedName}>` } };

test('main and side commands require their own origin, name and capability', () => {
    const other = { ...managed, sourceInfo: { path: '/other/extension.ts' } };
    const ordinary = { ...managed, name: 'public' };
    const rejected = { commands: [other, ordinary, { ...managed, source: 'prompt' }, { ...managed, path: undefined }, side] };
    for (const capability of ['managed-v1', 'speed-v1', 'model-catalog-v1']) assert.equal(bridge.findCommand(rejected, capability), undefined);
    assert.equal(bridge.findCommand(rejected, 'speed-v1', { side: true }), side);
    assert.equal(bridge.findCommand(rejected, 'model-catalog-v1', { side: true }), undefined);
    assert.equal(bridge.findCommand({ commands: [managed] }, 'speed-v1', { side: true }), undefined);
    const legacy = { ...managed, name: 'pi5-web-navigate:2' };
    const data = { commands: [...rejected.commands, legacy, managed], extra: true };
    assert.equal(bridge.findCommand(data, 'speed-v1'), legacy);
    assert.equal(bridge.findCommand(data, 'mcp-v1'), undefined);
    assert.deepEqual(bridge.publicCommands(data), { commands: [ordinary], extra: true });
});

test('worker consumes malformed, legacy and late private replies but forwards ordinary notices', () => {
    const worker = new AgentWorker({ cwd: os.tmpdir(), sessionId: 'synthetic', sessionPath: path.join(os.tmpdir(), 'synthetic.jsonl') });
    const seen = [];
    const unsubscribe = worker.subscribe(event => seen.push(event.message));
    const notify = message => worker._handleEvent({ type: 'extension_ui_request', method: 'notify', message });
    for (const key of ['pivaneModels', 'pivaneMcp', 'pivaneSpeedReply', 'pivaneSubagents', 'pivaneTitle', 'pivaneResources',
        'pivaneContext', 'pivaneHistory', 'pivaneNavigation', 'pi5History', 'pi5Models', 'pi5Context']) {
        for (const value of ['late', null, 0]) notify(JSON.stringify({ [key]: value, data: 'private' }));
    }
    assert.deepEqual(seen, []);
    worker.contextResults.set('active', null);
    notify(JSON.stringify({ pi5Context: 'active', success: true, snapshot: 'private' }));
    assert.equal(worker.contextResults.get('active').snapshot, 'private');
    const visible = ['ordinary text', '{"status":"ready"}', 'null'];
    for (const text of visible) notify(text);
    assert.deepEqual(seen, visible);
    unsubscribe();
});
