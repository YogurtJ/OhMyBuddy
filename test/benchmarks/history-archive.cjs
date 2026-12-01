'use strict';
// Run with node test/benchmarks/history-archive.cjs. Measures only the synchronous
// archive projection on a deterministic in-memory branch, including response packing.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { performance } = require('node:perf_hooks');
const { historyArchive } = require('../../server/pi-history-archive');

const turnCount = 1000, longTurn = 500, longTurnTools = 4000;
function fixture(onArguments) {
    const entries = [];
    const append = data => entries.push({ id: `e${entries.length}`, parentId: entries.at(-1)?.id ?? null, timestamp: entries.length, ...data });
    const message = (role, content, extra) => append({ type: 'message', message: { role, content, ...extra } });
    for (let i = 0; i < turnCount; i++) {
        message('user', `Question ${i}`);
        const count = i === longTurn ? longTurnTools : 2;
        for (let j = 0; j < count; j++) {
            const id = `call-${i}-${j}`, args = { path: `src/${'sample/'.repeat(20)}item-${j}.js` };
            const block = { type: 'toolCall', id, name: 'read', arguments: args };
            if (onArguments) Object.defineProperty(block, 'arguments', { get() { onArguments(); return args; } });
            message('assistant', [block], { stopReason: 'toolUse' });
            message('toolResult', [], { toolCallId: id, isError: j % 11 === 0 });
        }
        message('assistant', [{ type: 'text', text: `Answer ${i} ${'synthetic text '.repeat(40)}` }], { stopReason: 'stop' });
    }
    append({ type: 'compaction', summary: 'Synthetic summary', firstKeptEntryId: `e${entries.length}` });
    return { getEntries: () => entries, getBranch: () => entries, getSessionId: () => 'archive-benchmark' };
}

const manager = fixture();
const { revision } = historyArchive(manager, {});
const cases = [
    ['index', { offset: 700, revision }, 'turns', 100, turnCount],
    ['turns', { view: 'turns', start: 900, end: 912, revision }, 'turns', 12, turnCount],
    ['process', { view: 'process', index: longTurn, offset: 3000, revision }, 'steps', 100, longTurnTools],
];
console.log(`Node ${process.version}, ${process.platform}/${process.arch}, ${turnCount} turns, ${manager.getEntries().length} entries, 5 warmups + 15 samples per view`);
for (const [name, input, key, length, total] of cases) {
    const times = []; let result;
    for (let i = 0; i < 20; i++) {
        const start = performance.now();
        result = historyArchive(manager, input);
        const ms = performance.now() - start;
        if (i >= 5) times.push(ms);
        assert.equal(result[key].length, length);
        assert.equal(result.total, total);
    }
    times.sort((a, b) => a - b);
    const sha256 = createHash('sha256').update(JSON.stringify(result)).digest('hex');
    console.log(`${name}: median ${times[7].toFixed(2)} ms, response SHA256 ${sha256}`);
}
let argumentReads = 0;
historyArchive(fixture(() => argumentReads++), cases[2][1]);
console.log(`process: ${argumentReads} tool argument reads for ${cases[2][3]} returned steps (separate probe)`);
