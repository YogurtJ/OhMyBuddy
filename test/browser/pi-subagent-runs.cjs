const assert = require('node:assert/strict');
const { selectMessageView } = require('./pi-mobile-view-helper.cjs');
const http = require('node:http');
const path = require('node:path');
const { once } = require('node:events');
const express = require('express');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const cwd = '/synthetic/subagent-project';
const sessions = [{ cwd, id: 'main', name: 'Subagent fixture' }, { cwd, id: 'empty', name: 'Empty fixture' }];
const model = { provider: 'fixture', id: 'fixture', input: ['text'], contextWindow: 32000 };
const now = Date.now();
let revision = 0;
const running = { version: 1, generatedAt: now, omitted: { runs: 0, children: 0 }, runs: [{
    id: 'run-1', kind: 'workflow', label: 'Review <img src=x onerror=alert(1)> ' + 'long-workflow-label-'.repeat(6), state: 'running', startedAt: now - 65000,
    activity: { currentTool: 'read', turnCount: 3, toolCount: 7 },
    children: [{ id: 'run-1:0', kind: 'step', label: 'scout', state: 'complete', agent: 'scout', model: 'fixture/fast-model' },
        { id: 'run-1:1', kind: 'step', label: 'reviewer ' + 'x'.repeat(80), state: 'running', agent: 'reviewer', model: 'anthropic/claude-opus-4-5', thinking: 'high', activity: { currentTool: 'bash' } }]
}] };
const finished = { ...running, runs: [{ ...running.runs[0], state: 'paused', endedAt: now - 1000, children: [] }] };
const controls = (snapshot, active) => ({ runtimeId: 'main', revision: ++revision, queue: { steering: [], followUp: [] }, recoveries: [], stopping: false, drafts: [], draftOverflow: false,
    extension: { title: '', statuses: [], widgets: [] }, subagents: { snapshot, background: active === null ? null : { supported: true, active, sources: active ? ['pi-subagents'] : [] } } });
const longReport = '## Review result\n\n' + Array.from({ length: 30 }, (_, index) => `- finding ${index} <img src=x onerror="window.__xss=1">`).join('\n');
const extraNotices = [
    ['subagent-supervisor-unanswered', '子 Agent 请求尚未答复', 'Subagent request unanswered'],
    ['subagent-supervisor-blocked', '子 Agent 请求受阻', 'Subagent request blocked'],
    ['subagent-completion-unanswered', '子 Agent 结果尚未答复', 'Subagent result unanswered'],
    ['subagent-completion-unhandled', '子 Agent 结果尚未处理', 'Subagent result unhandled'],
    ['subagent_watchdog_clarification', '子 Agent 监督待澄清', 'Subagent watchdog needs clarification'],
    ['subagent-auto-resume', '工作流自动续跑未启动', 'Workflow auto-resume did not start'],
    ['subagents-admin', '子 Agent 管理', 'Subagent administration']
];
const messages = [
    { role: 'user', timestamp: 1, content: 'Delegate a review' },
    { role: 'assistant', timestamp: 2, content: [{ type: 'toolCall', name: 'subagents_enable', id: 'enable', arguments: {} }] },
    { role: 'toolResult', toolName: 'subagents_enable', toolCallId: 'enable', timestamp: 3, content: [{ type: 'text', text: 'enabled' }], isError: false },
    { role: 'assistant', timestamp: 4, content: [{ type: 'toolCall', name: 'subagent', id: 'launch', arguments: { agent: 'reviewer', task: 'Review', async: true } }] },
    { role: 'toolResult', toolName: 'subagent', toolCallId: 'launch', timestamp: 5, content: [{ type: 'text', text: 'Started run-1' }], isError: false },
    { role: 'assistant', timestamp: 6, content: [{ type: 'toolCall', name: 'subagent_supervisor', id: 'reply', arguments: { action: 'reply', message: 'ok' } }] },
    { role: 'toolResult', toolName: 'subagent_supervisor', toolCallId: 'reply', timestamp: 7, content: [{ type: 'text', text: 'sent' }], isError: false },
    ...[
        ['subagent_status', {}], ['subagent_wait', {}], ['subagent_stop', { interrupt: true }],
        ['subagent_workflow', { validate: true }], ['subagent_reply', { replyTo: 'ask', message: 'ok' }]
    ].flatMap(([name, args], index) => [
        { role: 'assistant', timestamp: 7.1 + index / 10, content: [{ type: 'toolCall', name, id: name, arguments: args }] },
        { role: 'toolResult', toolName: name, toolCallId: name, timestamp: 7.15 + index / 10, content: [{ type: 'text', text: 'ok' }], isError: false }
    ]),
    { role: 'custom', customType: 'subagent_supervisor_request', display: true, timestamp: 8, content: 'reviewer asks: **may I edit tests?**' },
    { role: 'custom', customType: 'subagent-notify', display: true, timestamp: 9, content: longReport },
    ...extraNotices.map(([customType], index) => ({ role: 'custom', customType, display: true, timestamp: 9.1 + index / 10, content: `${customType}\n\n${longReport}` })),
    { role: 'custom', customType: 'unrelated-extension', display: true, timestamp: 10, content: 'Other extension note' }
];
const innerWidthOf = width => width;
async function check(browser, base, width, language) {
    const fixtureNow = Date.now();
    running.generatedAt = fixtureNow; running.runs[0].startedAt = fixtureNow - 65000;
    finished.runs[0].startedAt = fixtureNow - 65000; finished.runs[0].endedAt = fixtureNow - 1000;
    const flagged = structuredClone(running);
    flagged.runs[0].children[1].activity = { state: 'needs_attention', currentTool: 'bash', lastActivityAt: fixtureNow - 185000 };
    const en = language === 'en';
    const context = await browser.newContext({ viewport: { width, height: 900 }, locale: language });
    const page = await context.newPage(), errors = [], commands = [];
    page.on('pageerror', error => errors.push(error.message));
    let socket, sequence = 0, active = sessions[0], stopFails = false;
    const emit = event => socket.send(JSON.stringify({ ...event, webRuntimeId: active.id, webSequence: ++sequence }));
    await page.addInitScript(({ cwd, language }) => { localStorage.setItem('pi.web.cwd', cwd); localStorage.setItem(`pi.web.session:${cwd}`, 'main'); localStorage.setItem('pi.workspace.language', language); }, { cwd, language });
    await page.route('https://**', route => route.abort());
    await page.route('**/api/**', route => {
        const url = new URL(route.request().url()), send = json => route.fulfill({ json });
        if (url.pathname === '/api/pi/status') return send({ ok: true, projectRoots: ['/synthetic'] });
        if (url.pathname === '/api/pi/projects') return send({ projects: [{ cwd, name: 'Fixture', sessionCount: 2 }], roots: ['/synthetic'] });
        if (url.pathname === '/api/pi/sessions') return send({ sessions });
        if (url.pathname === '/api/pi/activity') return send({ runtimes: [], pinnedProjects: [], hiddenProjects: [], replyNotices: [] });
        if (url.pathname.includes('history') || url.pathname === '/api/prompts') return send([]);
        return send({ configured: false });
    });
    await page.routeWebSocket('**/api/pi/ws', ws => ws.onMessage(raw => {
        socket = ws;
        const cmd = JSON.parse(raw);
        const reply = data => ws.send(JSON.stringify({ type: 'response', id: cmd.id, command: cmd.type, success: true, data }));
        const fail = error => ws.send(JSON.stringify({ type: 'response', id: cmd.id, command: cmd.type, success: false, error }));
        const state = { model, thinkingLevel: 'off', isStreaming: false, isCompacting: false };
        const data = () => ({ messages: active.id === 'main' ? messages : [], webLive: { runtimeId: active.id, sequence, tools: [], running: false } });
        if (cmd.type === 'open_session') {
            active = sessions.find(s => s.id === cmd.sessionId);
            return reply({ session: active, state, messages: data(), models: { models: [model] }, thinkingLevels: { levels: ['off'] }, commands: { commands: [] }, stats: {},
                controls: active.id === 'main' ? controls(running, true) : controls(null, null) });
        }
        if (cmd.type === 'get_state') return reply(state);
        if (cmd.type === 'get_session_stats') return reply({});
        if (cmd.type === 'get_messages') return reply(data());
        if (cmd.type === 'subagent_control') {
            commands.push({ method: cmd.method, params: cmd.params });
            if (cmd.method === 'status') return reply({ text: 'ok', snapshot: running });
            if (cmd.method === 'cost') return reply({ cost: { parent: { input: 1200, output: 300, cost: 0.012 }, childTotal: { input: 45000, output: 2000, cost: 0.31 },
                total: { input: 46200, output: 2300, cost: 0.322 }, unresolvedAsyncChildren: 1, children: [{ label: 'reviewer: check auth', agent: 'reviewer', usage: { input: 45000, output: 2000, cost: 0.31 } }] } });
            if (cmd.method === 'stop' && stopFails) return fail('Async run run-1 is complete; stop only supports running async runs.');
            if (cmd.method === 'steer') return reply({ text: 'Steering queued', delivery: 'queued', state: 'pending' });
            if (cmd.method === 'resume') return reply({ text: 'Resumed', runId: 'run-2' });
            return reply(cmd.method === 'stop' ? { state: 'stopping', text: 'Stop requested' } : { text: 'ok' });
        }
        throw new Error(`Unexpected command: ${cmd.type}`);
    }));
    await page.goto(base);
    await page.locator('#pi-input').fill('Keep my draft');
    const panel = page.locator('#pi-subagent-runs');
    // The panel also holds the “finished” fold, which has its own summary.
    const panelSummary = page.locator('#pi-subagent-runs > summary');
    await panel.waitFor({ state: 'visible' });
    assert.equal(await page.locator('#pi-agent-state').textContent(), en ? 'Subagents running · 1' : '子 Agent 运行中 · 1');
    emit({ type: 'agent_settled' });
    await page.waitForTimeout(100);
    assert.equal(await page.locator('#pi-agent-state').textContent(), en ? 'Subagents running · 1' : '子 Agent 运行中 · 1', 'main settlement must not hide child work');
    emit({ type: 'auto_retry_start', attempt: 1, delayMs: 1000 });
    await page.waitForFunction(label => document.querySelector('#pi-agent-state').textContent === label, en ? 'Retrying' : '重试中');
    emit({ type: 'auto_retry_end', success: true });
    assert.equal(await panel.evaluate(node => node.open), false, 'running work stays collapsed');
    assert.ok(await panel.evaluate(node => node.getBoundingClientRect().height) <= 42, 'collapsed chip is one line');
    // With a plan too, both chips share one row; only one popover is open at a time.
    emit({ type: 'gateway_progress', progress: { version: 1, id: 'plan', explanation: '', plan: [{ step: 'Review the auth flow '.repeat(4), status: 'in_progress' }, { step: 'Ship', status: 'pending' }] } });
    const progress = page.locator('#pi-task-progress');
    await progress.waitFor({ state: 'visible' });
    const rows = await page.locator('#pi-composer-chips > details:not([hidden])').evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return { top: Math.round(r.top), right: r.right }; }));
    assert.equal(rows.length, 2); assert.equal(rows[0].top, rows[1].top, 'chips share one row');
    assert.ok(rows.every(row => row.right <= innerWidthOf(width) + 1), 'chips fit the width');
    assert.equal(await panel.locator('.sa-runs-count').evaluate(node => node.scrollWidth <= node.clientWidth + 1), true, 'subagent count is not truncated');
    await progress.locator('summary').click();
    const overview = page.locator('#pi-execution-dialog');
    await page.locator('#pi-execution-summary button').click();
    assert.match(await overview.locator('[data-exec="children"]').textContent(), en ? /1 background/ : /后台 1/);
    assert.equal(await overview.locator('img').count(), 0);
    assert.equal(await overview.locator('time').isVisible(), false, 'background runs do not own the main timer');
    assert.ok(await overview.evaluate(node => node.scrollWidth <= node.clientWidth + 1 && node.getBoundingClientRect().right <= innerWidth));
    await overview.locator('[data-exec="children"]').click();
    await page.waitForFunction(() => document.querySelector('#pi-subagent-runs').open && !document.querySelector('#pi-task-progress').open);
    assert.deepEqual([await panel.evaluate(node => node.open), await progress.evaluate(node => node.open)], [true, false], 'opening one closes the other');
    await page.screenshot({ path: `/tmp/pivane-composer-status-open-${width}-${language}.png` });
    assert.equal(await panel.locator('.sa-runs-count').textContent(), en ? '1 running' : '1 个运行中');
    assert.equal(await panel.locator('.sa-runs-progress').textContent(), '1/2', 'workflow progress is on the chip');
    assert.equal(await panel.locator('.sa-runs-keep').isVisible(), false, 'reported runs replace the retention badge');
    assert.match(await panelSummary.getAttribute('title'), en ? /keeps this session open/ : /保留此会话/);
    assert.equal(await panel.locator('.sa-run').count(), 1);
    assert.equal(await panel.locator('.sa-run-children > li').count(), 2);
    assert.equal(await panel.locator('img').count(), 0, 'labels are text');
    const runTime = await panel.locator('.sa-run-time').textContent();
    const runTimeMatch = /^(\d+):(\d{2})$/.exec(runTime);
    assert.ok(runTimeMatch, `expected m:ss run time, got ${runTime}`);
    const shownSeconds = Number(runTimeMatch[1]) * 60 + Number(runTimeMatch[2]);
    const expectedSeconds = Math.floor((Date.now() - running.runs[0].startedAt) / 1000);
    assert.ok(Math.abs(shownSeconds - expectedSeconds) <= 2, `run time ${runTime} should match elapsed ${expectedSeconds}s`);
    assert.match(await panel.locator('.sa-run-time').getAttribute('title'), en ? /\d+m \d+s/ : /\d+ 分 \d+ 秒/);
    assert.match(await panel.locator('.sa-run-meta').textContent(), en ? /Workflow · Using read · 3 turns · 7 tool calls/ : /工作流 · 正在使用 read · 3 轮 · 7 次工具/);

    // A running lane must keep its actual CSS animation, not just a similar-looking replacement icon.
    const laneRing = panel.locator('.sa-run-children > li > .fa-circle-notch');
    const spin = await laneRing.evaluateHandle(icon => icon.getAnimations({ subtree: true }).find(a => a.animationName === 'sa-spin'));
    const checkSpin = async () => {
        const continuous = await laneRing.evaluate((icon, animation) =>
            animation?.playState === 'running' && icon.getAnimations({ subtree: true }).includes(animation), spin);
        assert.equal(continuous, true, 'activity updates must not restart the running lane animation');
    };

    // Role, model, thinking and the stall warning are on each lane row; there is no separate model dialog.
    emit({ type: 'gateway_controls', controls: controls(flagged, true) });
    await page.waitForFunction(() => document.querySelector('#pi-subagent-runs').dataset.state === 'attention');
    assert.match(await panel.locator('.sa-runs-count').textContent(), en ? /1 running.*1 need attention/ : /1 个运行中.*1 个需处理/);
    assert.match(await page.locator('#pi-agent-state').textContent(), en ? /Subagents need attention · 1/ : /子 Agent 需处理 · 1/);
    await page.locator('#pi-execution-summary[data-tone="attention"]').waitFor();
    const lanes = panel.locator('.sa-run-children > li');
    assert.equal(await panel.getByRole('button', { name: en ? 'View models' : '查看模型' }).count(), 0);
    assert.equal(await lanes.nth(0).locator('.sa-child-meta').textContent(), en ? 'Code explorer · fast-model' : '代码探索 · fast-model');
    assert.equal(await lanes.nth(0).locator('.sa-child-time').textContent(), en ? 'Completed' : '已完成');
    assert.equal(await lanes.nth(1).locator('.sa-meta-model').textContent(), 'claude-opus-4-5');
    assert.equal(await lanes.nth(1).locator('.sa-meta-model').getAttribute('title'), 'anthropic/claude-opus-4-5');
    assert.equal(await lanes.nth(1).locator('.sa-meta-thinking').textContent(), en ? 'Thinking High' : '思考 高');
    assert.equal(await lanes.nth(1).locator('.sa-meta-stall').textContent(), en ? 'No activity for 3 min' : '3 分钟无活动');
    assert.equal(await lanes.nth(1).getAttribute('data-stalled'), 'true');
    await checkSpin();
    assert.match(await lanes.nth(1).locator('.sa-child-meta').textContent(), en ? /Using bash/ : /正在使用 bash/);
    const laneOverflow = await lanes.nth(1).evaluate(node => [node, ...node.querySelectorAll('*')].filter(item => item.getBoundingClientRect().right > innerWidth + 1)
        .map(item => `${item.tagName}.${item.className} right=${Math.round(item.getBoundingClientRect().right)} w=${Math.round(item.getBoundingClientRect().width)} grid=${getComputedStyle(node).gridTemplateColumns} popover=${Math.round(node.closest('.sa-runs-body').getBoundingClientRect().right)} ${item.textContent.slice(0, 40)}`));
    assert.deepEqual(laneOverflow, [], 'lane rows fit the width');

    // Actions live in the ⋯ menu. Snapshot updates patch the card in place and keep focus.
    const card = panel.locator('.sa-run[data-run-id="run-1"]');
    const menu = card.locator('.sa-run-menu');
    const dialog = page.locator('dialog.sa-runs-dialog[open]');
    assert.equal(await card.locator('.sa-run-actions').isVisible(), false);
    assert.equal(await menu.getAttribute('aria-label'), en ? 'More actions' : '更多操作');
    await menu.click();
    assert.equal(await menu.getAttribute('aria-expanded'), 'true');
    await card.getByRole('button', { name: en ? 'Steer' : '引导' }).focus();
    await card.evaluate(node => { node.__fixtureMarker = true; });
    const updated = structuredClone(running); updated.generatedAt += 5000;
    updated.runs[0].activity = { ...updated.runs[0].activity, currentTool: 'grep', toolCount: 8 };
    emit({ type: 'gateway_controls', controls: controls(updated, true) });
    await page.waitForFunction(() => /grep/.test(document.querySelector('#pi-subagent-runs .sa-run-meta').textContent));
    assert.equal(await panel.getAttribute('data-state'), 'active', 'a new snapshot clears the child alert');
    assert.equal(await lanes.nth(1).getAttribute('data-stalled'), null);
    await checkSpin();
    await spin.dispose();
    assert.equal(await card.evaluate(node => node.__fixtureMarker === true), true, 'the same card node is patched');
    assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('.sa-run-actions'))), true, 'focus survives the update');
    await page.keyboard.press('Escape');
    assert.equal(await card.locator('.sa-run-actions').isVisible(), false, 'Esc closes the menu first');
    assert.equal(await panel.evaluate(node => node.open), true);
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('sa-run-menu')), true, 'focus returns to the menu button');
    await page.keyboard.press('Escape');
    assert.equal(await panel.evaluate(node => node.open), false, 'a second Esc closes the panel');
    await panelSummary.click();
    await card.waitFor();

    // Steer: the plugin said “queued”, so the toast must not claim delivery.
    await menu.click();
    await card.getByRole('button', { name: en ? 'Steer' : '引导' }).click();
    await dialog.waitFor();
    const textarea = dialog.locator('textarea');
    if (width < 700) assert.ok(await textarea.evaluate(node => parseFloat(getComputedStyle(node).fontSize) >= 16));
    const before = commands.length;
    await dialog.locator('button.primary').click();
    assert.equal(commands.length, before, 'empty guidance is not sent');
    await textarea.fill('Focus on sign-in');
    await dialog.locator('select').selectOption('follow_up');
    await dialog.locator('button.primary').click();
    await page.locator('dialog.sa-runs-dialog[open]').waitFor({ state: 'detached' });
    assert.deepEqual(commands.at(-1), { method: 'steer', params: { id: 'run-1', message: 'Focus on sign-in', mode: 'follow_up' } });
    await page.locator('.pi-toast.info', { hasText: en ? 'queued' : '已排队' }).waitFor();
    assert.equal(await page.locator('.pi-toast', { hasText: en ? 'Message delivered' : '引导已送达' }).count(), 0);

    // Stop uses the in-app confirmation: cancel sends nothing; an accepted failure is reported without retry.
    const confirmDialog = page.locator('dialog.pi-profile-confirm[open]');
    const beforeStop = commands.length;
    await menu.click();
    await card.getByRole('button', { name: en ? 'Stop' : '停止' }).click();
    await confirmDialog.waitFor();
    assert.match(await confirmDialog.locator('h2').textContent(), en ? /^Stop “Review/ : /^停止“Review/);
    await confirmDialog.locator('.settings-secondary-button').click();
    await confirmDialog.waitFor({ state: 'detached' });
    assert.equal(commands.length, beforeStop);
    stopFails = true;
    await menu.click();
    await card.getByRole('button', { name: en ? 'Stop' : '停止' }).click();
    await confirmDialog.locator('.pi-profile-confirm-discard').click();
    await page.locator('.pi-toast.error', { hasText: 'stop only supports running' }).waitFor();
    assert.equal(commands.filter(item => item.method === 'stop').length, 1);

    // Cost: the footer shows the child total read once on opening; the dialog keeps the breakdown.
    await panel.locator('.sa-cost-total', { hasText: '$0.31' }).waitFor();
    assert.equal(await panel.locator('.sa-cost-total').textContent(), en ? 'Subagents at least $0.31' : '子 Agent 至少 $0.31');
    assert.equal(commands.filter(item => item.method === 'cost').length, 1, 'reopening within the cache window does not reread');
    assert.equal(await panel.getByRole('button', { name: en ? 'Refresh status' : '刷新状态' }).count(), 1);
    await panel.getByRole('button', { name: en ? 'Usage and cost' : '用量与费用' }).click();
    await dialog.waitFor();
    assert.equal(await dialog.locator('tr').count(), 5);
    assert.match(await dialog.locator('tr.sum').last().textContent(), /46\.2k.*2300.*\$0\.32/);
    assert.equal(await dialog.locator('.pi-native-help.warning').count(), 1);
    assert.ok(await dialog.evaluate(node => node.getBoundingClientRect().right <= innerWidth + 1));
    await dialog.locator('.pi-native-heading button').click();

    // Finished runs fold under one row; a single-agent run shows its role and model on the card itself.
    const done = { id: 'done-run', kind: 'subagent', label: 'worker', state: 'complete', startedAt: fixtureNow - 90000, endedAt: fixtureNow - 30000,
        activity: { turnCount: 4, toolCount: 9 }, children: [{ id: 'step:0', kind: 'step', label: 'Review <login>', state: 'complete', agent: 'worker', model: 'bit-gpt/gpt-6.1-sol', thinking: 'xhigh' }] };
    emit({ type: 'gateway_controls', controls: controls({ ...running, runs: [...running.runs, done] }, true) });
    const ended = panel.locator('.sa-runs-ended');
    await ended.waitFor({ state: 'visible' });
    assert.equal(await ended.evaluate(node => node.open), false);
    assert.equal(await ended.locator('summary').textContent(), en ? 'Finished 1' : '已结束 1');
    assert.equal(await panel.locator('.sa-runs-count').textContent(), en ? '1 running' : '1 个运行中');
    await ended.locator('summary').click();
    const doneCard = ended.locator('.sa-run[data-run-id="done-run"]');
    await doneCard.waitFor();
    assert.equal(await doneCard.locator('.sa-run-title').textContent(), 'Review <login>');
    assert.equal(await doneCard.locator('.sa-run-children').count(), 0, 'a single step is not repeated under its run');
    assert.equal(await doneCard.locator('.sa-run-meta').textContent(), en ? 'Task worker · gpt-6.1-sol · Thinking Very high · 4 turns · 9 tool calls' : '任务执行 · gpt-6.1-sol · 思考 极高 · 4 轮 · 9 次工具');
    assert.equal(await doneCard.locator('.sa-run-time').textContent(), '1:00');
    assert.equal(await doneCard.locator('.sa-run-menu').isVisible(), true, 'completed runs can be continued');

    // Layout
    const overflow = await panel.locator('summary, .sa-run, .sa-run-head, .sa-run-children li, .sa-meta, .sa-runs-footer').evaluateAll(nodes => nodes.filter(n => n.getClientRects().length && n.getBoundingClientRect().right > innerWidth + 1).map(n => n.className));
    assert.deepEqual(overflow, []);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await page.locator('#pi-input').evaluate(node => node.getBoundingClientRect().bottom <= innerHeight));
    await page.screenshot({ path: `/tmp/pivane-subagent-runs-${width}-${language}.png` });

    // Attention must remain visible alongside active work, including narrow layouts.
    emit({ type: 'gateway_controls', controls: controls({ ...running, runs: [...running.runs, { ...finished.runs[0], id: 'attention-run' }] }, true) });
    await page.waitForFunction(() => document.querySelector('#pi-subagent-runs').dataset.state === 'attention');
    assert.match(await panel.locator('.sa-runs-count').textContent(), en ? /1 running.*1 need attention/ : /1 个运行中.*1 个需处理/);
    assert.ok(await panel.locator('.sa-runs-count').evaluate(node => node.scrollWidth <= node.clientWidth + 1));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    // Paused run: continue offered, retention badge gone, manual collapse respected.
    emit({ type: 'gateway_controls', controls: controls(finished, false) });
    await page.waitForFunction(label => document.querySelector('#pi-subagent-runs .sa-runs-count').textContent === label, en ? '1 need attention' : '1 个需处理');
    assert.equal(await panel.locator('.sa-runs-keep').isVisible(), false);
    assert.equal(await page.locator('#pi-agent-state').textContent(), en ? 'Subagents need attention · 1' : '子 Agent 需处理 · 1');
    await page.locator('#pi-execution-summary[data-tone="attention"]').waitFor();
    const paused = panel.locator('.sa-run[data-run-id="run-1"]');
    await paused.locator('.sa-run-menu').click();
    await paused.getByRole('button', { name: en ? 'Continue' : '继续' }).click();
    await dialog.waitFor();
    await dialog.locator('textarea').fill('Finish the rest');
    await dialog.locator('button.primary').click();
    await page.locator('dialog.sa-runs-dialog[open]').waitFor({ state: 'detached' });
    assert.deepEqual(commands.at(-1), { method: 'resume', params: { id: 'run-1', message: 'Finish the rest' } });
    await page.locator('.pi-toast.success', { hasText: 'run-2' }).waitFor();
    // The continuation is marked once the plugin reports the new run.
    emit({ type: 'gateway_controls', controls: controls({ ...finished, runs: [...finished.runs, { ...done, id: 'run-2', state: 'running', endedAt: undefined }] }, true) });
    await panel.locator('.sa-run[data-run-id="run-2"] .sa-run-meta', { hasText: en ? 'Continued from Review' : '继续自 Review' }).waitFor();
    await panelSummary.click();
    emit({ type: 'gateway_controls', controls: controls(running, true) });
    await page.waitForFunction(label => document.querySelector('#pi-subagent-runs .sa-runs-count').textContent === label, en ? '1 running' : '1 个运行中');
    assert.equal(await panel.evaluate(node => node.open), false, 'updates respect manual collapse');
    emit({ type: 'gateway_controls', controls: controls(null, false) });
    await page.waitForFunction(() => document.querySelector('#pi-subagent-runs').hidden);

    assert.equal(await page.locator('#pi-agent-state').textContent(), en ? 'Idle' : '空闲');
    emit({ type: 'gateway_controls', controls: controls(null, true) });
    await page.waitForFunction(label => document.querySelector('#pi-agent-state').textContent === label, en ? 'Background work in progress' : '后台工作进行中');
    assert.equal(await panel.locator('.sa-runs-keep').isVisible(), true, 'the badge stands in while no run is reported');
    emit({ type: 'gateway_controls', controls: controls(null, false) });

    const queuedControls = controls(null, false);
    queuedControls.queue.followUp = ['next'];
    emit({ type: 'gateway_controls', controls: queuedControls });
    await page.waitForFunction(label => document.querySelector('#pi-agent-state').textContent === label, en ? '1 messages queued' : '待执行 1 条');
    const stoppingControls = { ...controls(null, false), stopping: true };
    emit({ type: 'gateway_controls', controls: stoppingControls });
    await page.waitForFunction(label => document.querySelector('#pi-agent-state').textContent === label, en ? 'Stopping / recovering' : '正在停止 / 取回');
    emit({ type: 'gateway_controls', controls: queuedControls }); // older revision must not resurrect queue state
    await page.waitForTimeout(50);
    assert.equal(await page.locator('#pi-agent-state').textContent(), en ? 'Stopping / recovering' : '正在停止 / 取回');
    emit({ type: 'gateway_controls', controls: controls(null, false) });

    // Transcript notices and tool titles
    await selectMessageView(page, 'full');
    const request = page.locator('.pi-message.pi-subagent-notice[data-subagent-tone="attention"]').first();
    assert.equal(await request.locator('summary strong').textContent(), en ? 'Subagent needs guidance' : '子 Agent 请求指示');
    assert.equal(await request.locator('.pi-subagent-notice-preview').textContent(), 'reviewer asks: may I edit tests?');
    assert.equal(await request.locator('details').evaluate(node => node.open), false, 'notices start collapsed');
    assert.equal(await request.locator('.pi-markdown strong').count(), 0, 'Markdown renders on expansion');
    const rowHeight = await request.evaluate(node => node.getBoundingClientRect().height);
    assert.ok(rowHeight <= 44, 'collapsed notice is one row: ' + rowHeight);
    await request.scrollIntoViewIfNeeded(); await page.screenshot({ path: `/tmp/pivane-subagent-notices-collapsed-${width}-${language}.png` });
    await request.locator('summary').click();
    await request.locator('.pi-markdown strong').waitFor();
    assert.equal(await request.locator('.pi-markdown strong').textContent(), 'may I edit tests?');
    const result = page.locator('.pi-message.pi-subagent-notice[data-subagent-tone="result"]');
    assert.equal(await result.locator('summary strong').textContent(), en ? 'Subagent result' : '子 Agent 结果');
    assert.equal(await result.locator('.pi-subagent-notice-preview').textContent(), 'Review result');
    assert.ok(await result.evaluate(node => node.getBoundingClientRect().height) <= 44, 'long reports collapse to one row');
    await result.locator('summary').click();
    await result.locator('.pi-markdown li').first().waitFor();
    assert.equal(await result.locator('.pi-markdown li').count(), 30);
    assert.equal(await page.evaluate(() => window.__xss), undefined);
    assert.equal(await page.locator('.pi-message-body [onerror]').count(), 0);
    const { SUBAGENT_MESSAGE_TYPES } = await import('../../vendor/pi-subagents/src/tui/subagent-messages.js');
    const supported = await page.evaluate(() => window.PiSubagentNotices.types);
    assert.deepEqual(SUBAGENT_MESSAGE_TYPES.filter(type => !supported.includes(type)), [], 'every bundled subagents message type has a web card');
    for (const [index, [, zh, english]] of extraNotices.entries()) {
        const card = page.locator('.pi-message.pi-subagent-notice').nth(index + 2);
        assert.equal(await card.locator('summary strong').textContent(), en ? english : zh);
        assert.equal(await card.locator('details').evaluate(node => node.open), false, 'new notice types also start collapsed');
        assert.ok(await card.evaluate(node => node.getBoundingClientRect().height) <= 44);
        assert.ok(await card.evaluate(node => node.querySelector('.pi-subagent-notice-chevron').getBoundingClientRect().right <= node.querySelector('details').getBoundingClientRect().right - 4), 'the disclosure chevron stays inside the card even with long labels');
    }
    const liveMessage = { role: 'custom', customType: 'subagent_supervisor_request', display: true, timestamp: now, content: 'Live supervisor request.\n\n' + longReport };
    emit({ type: 'message_end', message: liveMessage });
    await page.waitForFunction(count => document.querySelectorAll('.pi-message.pi-subagent-notice').length === count, extraNotices.length + 3);
    const liveCard = page.locator('.pi-message.pi-subagent-notice').last();
    assert.equal(await liveCard.locator('details').evaluate(node => node.open), false, 'live requests start collapsed');
    emit({ type: 'message_end', message: liveMessage });
    await page.waitForTimeout(50);
    assert.equal(await page.locator('.pi-message.pi-subagent-notice').count(), extraNotices.length + 3, 'duplicate live deliveries do not add a second card');
    assert.equal(await page.locator('.pi-message.custom:not(.pi-subagent-notice) header strong').first().textContent(), en ? 'System' : '系统');
    const title = id => page.locator(`[data-tool-id="${id}"] summary > strong`).textContent();
    assert.equal(await title('launch'), en ? 'Start background subagent · Code reviewer' : '后台启动子 Agent · 代码审查');
    assert.equal(await title('subagent_status'), en ? 'Check subagent status' : '查看子 Agent 状态');
    assert.equal(await title('subagent_wait'), en ? 'Wait for background work' : '等待后台任务');
    assert.equal(await title('subagent_stop'), en ? 'Interrupt subagent' : '中断子 Agent');
    assert.equal(await title('subagent_workflow'), en ? 'Validate subagent workflow' : '检查子 Agent 工作流');
    assert.equal(await title('subagent_reply'), en ? 'Reply to subagent' : '回复子 Agent 请示');
    assert.equal(await title('enable'), en ? 'Enable subagent tools' : '启用子 Agent 工具');
    assert.equal(await title('reply'), en ? 'Reply to subagent' : '回复子 Agent 请示');
    await page.screenshot({ path: `/tmp/pivane-subagent-notices-${width}-${language}.png` });

    const fg = controls(null, false);
    fg.subagents.foreground = [{ id: 'fg-1', kind: 'subagent', label: 'Check <login>', state: 'running', startedAt: fixtureNow }];
    emit({ type: 'gateway_controls', controls: fg });
    await panel.waitFor({ state: 'visible' });
    if (!await panel.evaluate(node => node.open)) await panelSummary.click();
    const fgCard = panel.locator('[data-run-id="fg-1"]');
    await fgCard.waitFor();
    assert.equal(await fgCard.locator('.sa-run-title').textContent(), 'Check <login>');
    assert.equal(await fgCard.locator('.sa-run-menu').isVisible(), false);
    await page.locator('#pi-execution-summary button').click();
    await overview.locator('[data-exec="children"]').filter({ hasText: en ? '1 foreground' : '前台 1' }).waitFor();
    const combined = controls(running, true);
    combined.subagents.foreground = [...fg.subagents.foreground, running.runs[0]];
    emit({ type: 'gateway_controls', controls: combined });
    await overview.locator('[data-exec="children"]').filter({ hasText: en ? '1 foreground · 1 background' : '前台 1 · 后台 1' }).waitFor();
    await page.keyboard.press('Escape');
    // Switching sessions resets the panel; returning restores it from the snapshot.
    emit({ type: 'gateway_controls', controls: controls(running, true) });
    await panel.waitFor({ state: 'visible' });
    if (width < 900) { await page.locator('#pi-toggle-sessions').click(); await page.locator('#pi-session-pane.open').waitFor(); }
    await page.locator('[data-session-id="empty"] .pi-session-main').click();
    await page.waitForFunction(() => document.querySelector('#pi-subagent-runs').hidden && document.querySelector('#pi-execution-summary').hidden);
    assert.doesNotMatch(await overview.textContent(), /Check <login>|Review <img/);
    await page.waitForFunction(label => document.querySelector('#pi-agent-state').textContent === label, en ? 'Idle' : '空闲');
    if (width < 900) await page.locator('#pi-toggle-sessions').click();
    await page.locator('[data-session-id="main"] .pi-session-main').click();
    await panel.waitFor({ state: 'visible' });
    assert.equal(await panel.evaluate(node => node.open), false, 'restored panel stays collapsed');
    await panelSummary.click();
    await panel.locator('.sa-run').first().waitFor();
    assert.equal(await panel.locator('.sa-run').count(), 1, 'open_session snapshot restores the panel');
    assert.equal(await page.locator('#pi-input').inputValue(), 'Keep my draft');
    for (const theme of ['daylight', 'dark']) await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
    socket.close({ code: 1000, reason: 'fixture disconnect' });
    await page.waitForFunction(label => document.querySelector('#pi-agent-state').textContent === label, en ? 'Disconnected' : '连接已断开');
    assert.deepEqual(errors, []);
    await context.close();
}
(async () => {
    const root = path.resolve(__dirname, '../..'), app = express();
    for (const [url, folder] of [['marked', 'marked/lib'], ['dompurify', 'dompurify/dist'], ['highlight', '@highlightjs/cdn-assets']]) app.use(`/vendor/${url}`, express.static(path.join(root, 'node_modules', folder)));
    app.use(express.static(path.join(root, 'public')));
    const server = http.createServer(app); server.listen(0, '127.0.0.1'); await once(server, 'listening');
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
    try {
        for (const width of [1440, 393, 320]) for (const language of ['zh-CN', 'en']) {
            await check(browser, `http://127.0.0.1:${server.address().port}`, width, language);
            console.log(`Subagent runs passed: ${width} ${language}`);
        }
    } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
