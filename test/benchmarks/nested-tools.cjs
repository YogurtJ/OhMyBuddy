'use strict';
// Synthetic model only. Measure changes to the live projection separately from DOM paint.
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { live } = require('../../public/pi-nested-tools');
let frames = 0;
globalThis.requestAnimationFrame = () => ++frames;
const rows = new Map();
const row = toolId => ({ isConnected: true, dataset: { toolId } });
for (let i = 0; i < 4000; i++) rows.set(`history-${i}`, row(`history-${i}`));
const parent = row('script');
rows.set('script', parent);
const event = (type, index) => ({ type, toolCallId: `script/${index}`, parentToolCallId: 'script', toolName: 'read' });
for (let i = 1; i <= 256; i++) assert.equal(live(rows, { ...event('tool_execution_start', i), args: { path: 'file-' + i } }), parent);
const update = event('tool_execution_update', 1);
const times = [];
for (let pass = 0; pass < 10; pass++) {
    const start = performance.now();
    for (let i = 0; i < 100; i++) {
        const partialResult = { content: [{ type: 'text', text: `update-${pass}-${i}` }] };
        assert.equal(live(rows, { ...update, partialResult }), parent);
    }
    if (pass >= 3) times.push(performance.now() - start);
}
assert.equal(frames, 1);
assert.equal(parent._piNested.calls.size, 256);
assert.equal(parent._piNested.calls.get('script/1').output, 'update-9-99');
console.log(`${process.version} ${process.platform}, 4000 prior tools, 256 nested calls, 100 updates: median ${times.sort((a, b) => a - b)[3].toFixed(3)} ms (3 warmups + 7 samples, no DOM paint)`);
