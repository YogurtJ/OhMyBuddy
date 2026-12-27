'use strict';
// Run with node test/benchmarks/workspace.cjs. Time local methods on synthetic
// data, excluding HTTP, browser rendering, model calls and fixture creation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

async function measure(label, read, verify) {
    const times = [];
    for (let i = 0; i < 11; i++) {
        const start = performance.now();
        const value = await read();
        if (i >= 2) times.push(performance.now() - start);
        verify(value);
    }
    console.log(label, times.sort((a, b) => a - b)[4].toFixed(2), 'ms');
}

async function scheduler(root) {
    const { CronStore } = require('../../server/pi-cron-store');
    const { CronService } = require('../../server/pi-cron-service');
    const db = new CronStore(path.join(root, 'cron', 'fixture.sqlite'));
    try {
        const now = Date.parse('2026-12-25T00:00:00Z');
        db.transaction(() => {
            for (let j = 0; j < 100; j++) {
                const jobId = 'job-' + j;
                db.saveJob({ id: jobId, enabled: true });
                for (let i = 0; i < 100; i++) {
                    const scheduledAt = now - 100000000 + i * 1000;
                    db.saveRun({ id: jobId + '-' + i, jobId, scheduledAt, startedAt: scheduledAt, status: 'completed',
                        result: 't'.repeat(230), usage: { tokens: 3000, cost: 0.004 }, budgetDay: '2026-12-23' });
                }
            }
        });
        // Exercise the four reads of a quiet tick without starting a timer or dispatching.
        await measure('idle queue queries, 10000 completed runs', () =>
            [db.activeRuns(), db.activeRuns(), db.activeRuns(), db.pendingChannelNotifications()],
        rows => assert.ok(rows.every(list => !list.length)));
        const service = Object.assign(Object.create(CronService.prototype), { db, now: () => now });
        await measure('snapshot, 100 jobs x 100 runs', () => service.snapshot(), result => {
            assert.equal(result.jobs.length, 100);
            assert.ok(result.jobs.every(job => job.lastRun.id === job.id + '-99' && job.activeRun === null));
        });
    } finally { db.close(); }
}

async function sessions(root) {
    const { PiSessionStore, getSdk } = require('../../server/pi-session-store');
    const { scanUsage } = require('../../server/pi-usage-worker');
    const cwd = path.join(root, 'project');
    fs.mkdirSync(cwd);
    const store = new PiSessionStore(), sdk = await getSdk();
    const directory = sdk.SessionManager.create(cwd).getSessionDir();
    fs.mkdirSync(directory, { recursive: true });
    const timestamp = '2026-12-01T00:00:00.000Z';
    const filename = i => path.join(directory, i + '.jsonl');
    for (let i = 0; i < 160; i++) {
        const header = { type: 'session', version: 3, cwd, id: 'session-' + i, timestamp };
        const entry = { type: 'message', id: 'q', parentId: null, timestamp,
            message: { role: 'user', content: 'fixture', timestamp: Date.parse(timestamp) } };
        fs.writeFileSync(filename(i), [header, entry].map(JSON.stringify).join('\n') + '\n');
    }
    await store.listSessions(cwd);
    await measure('warm project list, 160 sessions', () => store.listProjects(), rows => {
        assert.equal(rows.length, 1);
        assert.equal(rows[0].sessionCount, 160);
    });
    await measure('warm session lookup, 160 sessions', () => store.getSession(cwd, 'session-0'),
        row => assert.equal(row.id, 'session-0'));
    const tool = { type: 'message', message: { role: 'toolResult', content: 'x'.repeat(4 * 1024 * 1024) } };
    const answer = { type: 'message', timestamp, id: 'reply', message: { role: 'assistant',
        usage: { input: 10, output: 20, cacheRead: 0, cacheWrite: 0, cost: { total: 0.01 } } } };
    fs.appendFileSync(filename(0), [tool, answer].map(JSON.stringify).join('\n'));
    const input = { root: path.dirname(directory), roots: [root], onlyFile: filename(0),
        filter: { from: '2026-12-01', to: '2026-12-02', timeZone: 'UTC' } };
    await measure('usage, one 4 MiB tool result', () => scanUsage(input), result => {
        assert.equal(result.total.total, 30);
        assert.equal(result.coverage.scannedFiles, 1);
    });
}

// Measure the cost of fetching workflow history separately on the same warm
// managed worker. Both paths include the current transcript projection.
async function transcript(root) {
    const { testEnvironment } = require('../../scripts/run-tests.cjs');
    const clean = testEnvironment(process.env);
    for (const key of Object.keys(process.env)) if (!(key in clean)) delete process.env[key];
    const { PiSessionStore, getSdk } = require('../../server/pi-session-store');
    const { PiAgentSupervisor } = require('../../server/pi-agent-supervisor');
    const { workflowSnapshot } = require('../../server/pi-session-workflows');
    const { SessionManager } = await getSdk();
    const cwd = path.join(root, 'project');
    fs.mkdirSync(cwd);
    const session = await new PiSessionStore().createSession(cwd, 'Synthetic long session');
    const manager = SessionManager.open(session.path);
    const text = 'x'.repeat(1024 * 1024);
    for (let i = 0; i < 48; i++) manager.appendMessage({ role: 'toolResult', toolCallId: 'call-' + i,
        toolName: 'read', content: [{ type: 'text', text }], isError: false, timestamp: i });
    const last = manager.appendMessage({ role: 'user', content: 'Current question', timestamp: 49 });
    manager.appendCompaction('Synthetic summary', last, 100000);
    const supervisor = new PiAgentSupervisor();
    try {
        const worker = await supervisor.getWorker({ cwd, sessionId: session.id, sessionPath: session.path });
        let bytes = 0;
        worker.client.child.stdout.on('data', chunk => { bytes += chunk.length; });
        const samples = [[], []];
        for (let i = 0; i < 11; i++) {
            for (const extra of i % 2 ? [1, 0] : [0, 1]) {
                const before = bytes, start = performance.now();
                const data = await worker.request('get_messages');
                if (extra) assert.equal(workflowSnapshot(await worker.request('get_entries')).lastUserId, last);
                const ms = performance.now() - start;
                assert.deepEqual(data.webWorkflow.indices, [1]);
                if (i >= 2) samples[extra].push({ ms, bytes: bytes - before });
            }
        }
        for (const extra of [1, 0]) {
            const median = samples[extra].sort((a, b) => a.ms - b.ms)[4];
            console.log(extra ? 'transcript + separate workflow' : 'transcript with actions', median.ms.toFixed(2), 'ms,', median.bytes, 'stdout bytes');
        }
    } finally { await supervisor.dispose(); }
}

// Run separately with --task-pump. The largest gap between callbacks measures
// responsiveness during a scan, independently of the total time spent scanning.
async function taskPump(root) {
    const { TaskCatalog } = require('../../server/pi-task-catalog');
    const { TaskReturns } = require('../../server/pi-task-returns');
    const cwd = path.join(root, 'project'), directory = path.join(root, 'sessions');
    fs.mkdirSync(cwd); fs.mkdirSync(directory);
    for (let i = 0; i < 500; i++) {
        const id = 's' + i;
        fs.writeFileSync(path.join(directory, id + '.jsonl'), JSON.stringify({ type: 'session', version: 3, id, cwd }) + '\n');
    }
    const catalog = new TaskCatalog({ store: { resolveProject: value => fs.realpathSync.native(value) }, directory: () => directory });
    const worker = { cwd, sessionId: 's0', isIdle: () => true, taskReturn: () => assert.fail('unexpected result') };
    const service = new TaskReturns({ catalog, supervisor: { workers: new Map([['s0', worker]]) }, isSuspended: () => false });
    clearInterval(service.timer);
    try {
        await catalog.project(cwd);
        let verifications = 0;
        const read = catalog.readBatch.bind(catalog);
        catalog.readBatch = (...args) => { if (args[2] === 0) verifications++; return read(...args); };
        const begin = performance.now();
        for (let i = 0; ; i++) {
            if ((await catalog.refresh(cwd)).complete) break;
            assert.ok(i < 30, 'catalog did not finish');
        }
        console.log('cold inventory ms', Math.round(performance.now() - begin), 'repeated checks', verifications);
        const bytes = catalog.bytesRead, gaps = [], elapsed = [];
        for (let i = 0; i < 5; i++) {
            verifications = 0;
            const start = performance.now();
            let last = start, max = 0;
            const pulse = () => { const now = performance.now(); max = Math.max(max, now - last); last = now; };
            const timer = setInterval(pulse, 5);
            try { await service.pump(); } finally { clearInterval(timer); pulse(); }
            assert.equal(verifications, 500);
            assert.equal(catalog.bytesRead, bytes);
            gaps.push(max); elapsed.push(last - start);
        }
        const median = values => Math.round(values.sort((a, b) => a - b)[2]);
        console.log('500 verified files, median of 5 warm pumps, ms', { largestTimerGap: median(gaps), total: median(elapsed) });
    } finally { await service.dispose(); await catalog.dispose(); }
}

async function main() {
    const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-workspace-bench-')));
    try {
        process.env.PI_PROJECT_ROOTS = root;
        process.env.PI_CODING_AGENT_DIR = path.join(root, 'agent');
        process.env.PI_OFFLINE = '1';
        if (process.argv.includes('--task-pump')) {
            console.log(process.version, process.platform, process.arch);
            return await taskPump(root);
        }
        console.log(process.version, process.platform, process.arch, '2 warmups + median of 9');
        if (process.argv.includes('--transcript')) return await transcript(root);
        await scheduler(root);
        await sessions(root);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
