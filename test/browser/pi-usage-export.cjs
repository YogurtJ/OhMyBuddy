// Reconcile one native transcript through the managed RPC, rendered HTML and OMB ledger.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function run() {
    const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-usage-export-')));
    const agentDir = path.join(root, 'agent');
    Object.assign(process.env, { PI_CODING_AGENT_DIR: agentDir, PI_PROJECT_ROOTS: root, PI_OFFLINE: '1', PI_WEB_DEFERRED_FILE: path.join(root, 'deferred.json') });
    const gateway = require('../../server/pi-agent-routes').createPiAgentGateway();
    let browser;
    try {
        const session = await gateway.store.createSession(root, 'Accounting fixture');
        const { SessionManager } = await import('@earendil-works/pi-coding-agent');
        const manager = SessionManager.open(session.path);
        const usage = { input: 10, output: 2, cacheRead: 3, cacheWrite: 1, totalTokens: 16, cost: { input: .125, output: 0, cacheRead: 0, cacheWrite: 0, total: .125 } };
        const assistant = { role: 'assistant', api: 'openai-completions', model: 'fixture', provider: 'fixture', timestamp: Date.now(), stopReason: 'stop', content: [{ type: 'text', text: 'Fixture' }], usage };
        const first = manager.appendMessage(assistant);
        manager.appendMessage({ role: 'toolResult', toolName: 'fixture', toolCallId: '1', isError: false, timestamp: Date.now(), content: [{ type: 'text', text: 'Fixture' }], usage });
        manager.appendUsage('cache_warm', 'fixture', 'fixture', usage);
        manager.appendCompaction('Summary', first, 16, undefined, undefined, usage);
        manager.branchWithSummary(first, 'Branch', undefined, undefined, usage);
        // The child of an extension without its own stored transcript reports its cost once here.
        manager.appendUsage('subagent', 'fixture', 'fixture', usage);
        const worker = await gateway.supervisor.getWorker({ cwd: root, sessionPath: session.path, sessionId: session.id });
        const stats = await worker.request('get_session_stats');
        assert.deepEqual(stats.tokens, { input: 60, output: 12, cacheRead: 18, cacheWrite: 6, total: 96 });
        assert.equal(stats.cost, .75);
        const date = new Date().toISOString().slice(0, 10);
        const query = { root: path.join(agentDir, 'sessions'), roots: [root], ledgerPath: path.join(root, 'ledger.sqlite'), filter: { from: date, to: date, timeZone: 'UTC' } };
        const { runLedger } = require('../../server/pi-usage-ledger');
        const totals = (await runLedger(query)).total;
        for (const key of Object.keys(stats.tokens)) assert.equal(totals[key], stats.tokens[key], key);
        assert.equal(totals.cost, stats.cost);
        assert.equal(totals.records, 6);
        const html = path.join(root, 'export.html');
        const { PiSessionTransfer } = require('../../server/pi-session-transfer');
        fs.writeFileSync(html, (await new PiSessionTransfer(gateway).export(root, session.id, 'html')).data);
        browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true });
        const page = await browser.newPage();
        const errors = []; page.on('pageerror', error => errors.push(error.message));
        await page.goto(pathToFileURL(html).href);
        const value = label => page.locator('.info-item').filter({ has: page.getByText(label, { exact: true }) }).locator('.info-value').textContent();
        assert.equal(await value('Cost:'), '$0.750');
        assert.equal(await value('Tokens:'), '↑60 ↓12 R18 W6');
        assert.deepEqual(errors, []);
        const child = await gateway.store.createSession(root, 'Persistent child');
        SessionManager.open(child.path).appendMessage(assistant);
        const combined = (await runLedger(query)).total;
        assert.equal(combined.cost, .875);
        assert.equal(combined.records, 7);
        assert.equal((await runLedger(query)).total.cost, combined.cost);
    } finally {
        await browser?.close(); await gateway.dispose();
        fs.rmSync(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
    }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
