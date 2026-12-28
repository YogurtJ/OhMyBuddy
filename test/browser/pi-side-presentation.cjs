const assert = require('node:assert/strict');
const { openInspector } = require('./pi-mobile-view-helper.cjs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const base = process.env.PI_SIDE_TEST_URL || 'http://127.0.0.1:3126';

async function run(browser, { width, height = 900, language = 'zh-CN', theme = 'daylight' }) {
    const english = language.startsWith('en');
    const context = await browser.newContext({
        viewport: { width, height },
        locale: language,
        isMobile: width < 900,
        hasTouch: width < 900
    });
    const page = await context.newPage();
    const errors = [];
    const cwd = '/fixture/side-presentation';
    const model = { provider: 'fixture', id: 'fixture-model', name: 'Fixture Pro', contextWindow: 64000 };
    const session = { id: 'main', cwd, name: 'Main', messageCount: 0 };
    const reference = { mode: 'context', toolMode: 'assist', capturedAt: new Date().toISOString(), messageCount: 2, toolCalls: 1, toolResults: 1, summaryCount: 0, systemIncluded: true, estimatedTokens: 1200, preview: [], source: { cwd, sessionId: 'main', name: 'Main' } };
    let side, messages = [], busy = false, ticks = 1762000000000;
    const send = event => side.send(JSON.stringify(event));

    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(({ cwd, theme }) => {
        localStorage.setItem('pi.web.cwd', cwd);
        localStorage.setItem('pi.web.session:' + cwd, 'main');
        localStorage.setItem('pi.workspace.theme', theme);
        window.__sideCopied = [];
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: async text => { window.__sideCopied.push(text); } }
        });
    }, { cwd, theme });

    await page.route('**/api/**', route => {
        const pathname = new URL(route.request().url()).pathname;
        return route.fulfill({
            json: pathname.endsWith('/status')
                ? { ok: true, sideChat: true, sideChatContext: true, sideChatRetention: true, sideChatTools: true, sideChatModels: true, sideChatLifecycle: true, projectRoots: ['/fixture'] }
                : pathname.endsWith('/projects') ? { roots: ['/fixture'], projects: [{ cwd, name: 'Fixture', sessionCount: 1 }] }
                : pathname.endsWith('/sessions') ? { sessions: [session] }
                : pathname.endsWith('/activity') ? { runtimes: [], pinnedProjects: [], hiddenProjects: [], replyNotices: [] }
                : { configured: false }
        });
    });

    await page.routeWebSocket('**/api/pi/ws', ws => ws.onMessage(raw => {
        const cmd = JSON.parse(raw);
        let data = {};
        if (cmd.type === 'open_session') {
            data = { session, state: { model, isStreaming: false }, messages: { messages: [] }, stats: {}, models: { models: [model] }, thinkingLevels: { levels: ['off', 'medium', 'high'] }, commands: { commands: [] } };
        } else if (cmd.type === 'get_side_model_options') {
            data = { model, models: [{ ...model, levels: ['off', 'medium', 'high'] }], thinkingLevel: 'high' };
        } else if (cmd.type === 'prepare_side_chat') {
            data = { ticket: 'presentation-ticket', reference, limits: { messageCharacters: 8000 } };
        } else if (cmd.type === 'open_side_chat') {
            side = ws;
            data = { state: { sessionId: 'side-pres-1', model, thinkingLevel: 'high', toolMode: 'assist', toolAccess: 'read', isStreaming: busy, pendingUi: [] }, reference, messages, stats: { contextUsage: { tokens: 420, contextWindow: 64000 }, cost: 0.0012 }, limits: { messageCharacters: 8000 } };
        } else if (cmd.type === 'get_side_models') {
            data = { models: [model], levels: ['off', 'medium', 'high'] };
        } else if (cmd.type === 'get_state') {
            data = { sessionId: 'side-pres-1', model, thinkingLevel: 'high', toolMode: 'assist', toolAccess: 'read', isStreaming: busy, pendingUi: [] };
        } else if (cmd.type === 'get_messages') {
            data = { messages };
        } else if (cmd.type === 'get_session_stats') {
            data = { contextUsage: { tokens: 1280, contextWindow: 64000 }, cost: 0.0042 };
        } else if (cmd.type === 'prompt') {
            busy = true;
            const userMessage = { role: 'user', content: cmd.message, timestamp: ++ticks };
            messages.push(userMessage);
            ws.send(JSON.stringify({ type: 'response', id: cmd.id, command: cmd.type, success: true, data: { accepted: true } }));
            send({ type: 'agent_start' });
            send({ type: 'message_end', message: userMessage });
            return;
        }
        ws.send(JSON.stringify({ type: 'response', id: cmd.id, command: cmd.type, success: true, data }));
    }));

    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.querySelector('#pi-input').disabled);
    await openInspector(page, 'side');
    await page.waitForFunction(() => !document.querySelector('#pi-side-input').disabled);

    // 1. Send a short user message first -> should NOT fold.
    await page.locator('#pi-side-input').fill('简短提问');
    await page.locator('#pi-side-send').click();
    await page.waitForFunction(() => document.querySelectorAll('#pi-side-messages article.user').length === 1 && document.querySelector('#pi-side-input').value === '');
    assert.equal(await page.locator('#pi-side-messages article.user .pi-user-text-toggle').count(), 0, 'short user message stays unfolded');
    const shortAnswer = { role: 'assistant', content: [{ type: 'text', text: '简短回答。' }], timestamp: ++ticks, stopReason: 'stop' };
    messages.push(shortAnswer); busy = false;
    send({ type: 'message_end', message: shortAnswer });
    send({ type: 'agent_settled' });
    await page.waitForFunction(() => document.querySelector('#pi-side-stop').hidden);

    // 2. Send a long multi-line user prompt -> MUST fold cleanly with toggle button.
    const longLines = Array.from({ length: 16 }, (_, i) => `Line ${i + 1}: 侧聊长消息折叠测试内容 <script>window.xssSide=true</script> ${'detail '.repeat(6)}`);
    const longPrompt = longLines.join('\n');
    await page.locator('#pi-side-input').fill(longPrompt);
    await page.locator('#pi-side-send').click();
    await page.waitForFunction(() => document.querySelectorAll('#pi-side-messages article.user').length === 2 && document.querySelector('#pi-side-input').value === '');

    const longUser = page.locator('#pi-side-messages article.user').nth(1);
    const toggle = longUser.locator('.pi-user-text-toggle');
    await toggle.waitFor();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await toggle.textContent(), english ? 'Show full message' : '展开全文');
    const collapsedHeight = await longUser.locator('.pi-user-long-text').evaluate(node => node.getBoundingClientRect().height);

    // Expand long user bubble and confirm height increases.
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await toggle.textContent(), english ? 'Collapse message' : '收起全文');
    const expandedHeight = await longUser.locator('.pi-user-long-text').evaluate(node => node.getBoundingClientRect().height);
    assert.ok(expandedHeight > collapsedHeight + 40, `expected expanded (${expandedHeight}) > collapsed (${collapsedHeight})`);

    // 3. Fine-grained live activity: waiting -> thinking -> toolcall -> tool execution -> afterTool -> retry -> compacting -> streaming markdown.
    await page.waitForFunction(() => document.querySelector('.pi-side-pending-reply')?.dataset.phase === 'waiting');
    assert.equal(await page.locator('.pi-side-pending-reply .pi-side-activity-label').textContent(), english ? 'Waiting for the model' : '正在等待模型响应');

    // Live thinking_start + thinking_delta
    send({ type: 'message_start', message: { role: 'assistant', timestamp: ++ticks, content: [] } });
    send({ type: 'message_update', assistantMessageEvent: { type: 'thinking_start', contentIndex: 0 } });
    send({ type: 'message_update', assistantMessageEvent: { type: 'thinking_delta', contentIndex: 0, delta: '先检查目标文件结构，确认需要修改的范围。<script>window.xssSide=true</script>' } });
    await page.waitForFunction(() => document.querySelector('.pi-side-thinking')?.dataset.streaming === 'true');
    assert.equal(await page.locator('.pi-side-pending-reply').getAttribute('data-phase'), 'thinking');
    assert.equal(await page.locator('.pi-side-pending-reply .pi-side-activity-label').textContent(), english ? 'Thinking' : '正在思考');

    // Open live thinking block and verify more thinking deltas keep it open in-place.
    await page.locator('.pi-side-thinking > summary').click();
    send({ type: 'message_update', assistantMessageEvent: { type: 'thinking_delta', contentIndex: 0, delta: '\n再核对边界条件与样式主题。' } });
    await page.waitForFunction(() => document.querySelector('.pi-side-thinking .pi-thinking-content')?.textContent.includes('再核对边界条件'));
    assert.equal(await page.locator('.pi-side-thinking').evaluate(node => node.open), true, 'live thinking stays open during deltas');
    send({ type: 'message_update', assistantMessageEvent: { type: 'thinking_end', contentIndex: 0 } });
    await page.waitForFunction(() => document.querySelector('.pi-side-thinking')?.dataset.streaming === 'false');

    // Live toolcall_start / delta / end
    send({ type: 'message_update', assistantMessageEvent: { type: 'toolcall_start', contentIndex: 1, id: 'call-read', toolName: 'read' } });
    send({ type: 'message_update', assistantMessageEvent: { type: 'toolcall_delta', contentIndex: 1, delta: '{"path":"src/side/sample.js"}' } });
    await page.waitForFunction(() => document.querySelector('.pi-side-tool[data-tool-id="call-read"]')?.dataset.state === 'preparing');
    assert.equal(await page.locator('.pi-side-pending-reply').getAttribute('data-phase'), 'toolcall');

    const readCall = { type: 'toolCall', id: 'call-read', name: 'read', arguments: { path: 'src/deep/path/sample.js', offset: 10, limit: 25 } };
    const editCall = { type: 'toolCall', id: 'call-edit', name: 'edit', arguments: { path: 'src/deep/path/sample.js', oldText: 'const oldVal = 1;', newText: 'const newVal = 2;' } };
    const bashCall = { type: 'toolCall', id: 'call-bash', name: 'bash', arguments: { command: 'npm test -- test/side.test.js' } };
    send({ type: 'message_update', assistantMessageEvent: { type: 'toolcall_end', contentIndex: 1, toolCall: readCall } });

    // Settle first assistant message with thinking + 3 tools
    const stepMsg = {
        role: 'assistant',
        timestamp: ++ticks,
        stopReason: 'toolUse',
        content: [
            { type: 'thinking', thinking: '先检查目标文件结构，确认需要修改的范围。\n再核对边界条件与样式主题。' },
            readCall,
            editCall,
            bashCall
        ]
    };
    messages.push(stepMsg);
    send({ type: 'message_end', message: stepMsg });

    // Start executing read tool -> running state & live activity label
    send({ type: 'tool_execution_start', toolCallId: 'call-read', toolName: 'read', args: readCall.arguments });
    await page.waitForFunction(() => document.querySelector('.pi-side-tool[data-tool-id="call-read"]')?.dataset.state === 'running');
    assert.equal(await page.locator('.pi-side-pending-reply').getAttribute('data-phase'), 'tool');
    assert.match(await page.locator('.pi-side-pending-reply .pi-side-activity-label').textContent(), /sample\.js/);
    // User long-text expansion MUST survive tool execution re-renders!
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true', 'expanded long user bubble survives tool updates');
    // Opened thinking block MUST survive message_end and tool execution updates!
    assert.equal(await page.locator('.pi-side-thinking').evaluate(node => node.open), true, 'thinking disclosure survives message_end');

    // Screenshot mid-execution (running tool + live activity + open thinking + expanded long user bubble)
    await page.screenshot({ path: `/tmp/pi-side-presentation-${width}-${theme}-${language}-live.png` });

    // Complete read tool -> afterTool waiting state
    const readResult = { role: 'toolResult', toolCallId: 'call-read', toolName: 'read', content: [{ type: 'text', text: '10: const oldVal = 1;' }], isError: false, timestamp: ++ticks };
    messages.push(readResult);
    send({ type: 'tool_execution_end', toolCallId: 'call-read', toolName: 'read', result: readResult, isError: false });
    send({ type: 'message_end', message: readResult });
    await page.waitForFunction(() => document.querySelector('.pi-side-tool[data-tool-id="call-read"]')?.dataset.state === 'done');
    assert.equal(await page.locator('.pi-side-pending-reply .pi-side-activity-label').textContent(), english ? 'Continuing from the result' : '正在根据结果继续');

    // Complete edit tool WITH diff patch -> verify PiToolDiff renders inside .pi-side-tool
    const editResult = {
        role: 'toolResult', toolCallId: 'call-edit', toolName: 'edit', isError: false, timestamp: ++ticks,
        content: [{ type: 'text', text: 'Updated src/deep/path/sample.js' }],
        details: { patch: '--- a/src/deep/path/sample.js\n+++ b/src/deep/path/sample.js\n@@ -10,1 +10,1 @@\n-const oldVal = 1;\n+const newVal = 2;\n' }
    };
    messages.push(editResult);
    send({ type: 'tool_execution_end', toolCallId: 'call-edit', toolName: 'edit', result: editResult, isError: false });
    send({ type: 'message_end', message: editResult });
    await page.waitForFunction(() => document.querySelector('.pi-side-tool[data-tool-id="call-edit"] .pi-edit-diff'));
    await page.locator('.pi-side-tool[data-tool-id="call-edit"] > summary').click();
    assert.equal(await page.locator('.pi-side-tool[data-tool-id="call-edit"] .pi-diff-line.added').count(), 1);
    assert.equal(await page.locator('.pi-side-tool[data-tool-id="call-edit"] .pi-diff-line.removed').count(), 1);

    // Complete bash tool WITH error -> verify error state badge
    const bashResult = { role: 'toolResult', toolCallId: 'call-bash', toolName: 'bash', isError: true, timestamp: ++ticks, content: [{ type: 'text', text: 'AssertionError: expected 1 to equal 2' }] };
    messages.push(bashResult);
    send({ type: 'tool_execution_end', toolCallId: 'call-bash', toolName: 'bash', result: bashResult, isError: true });
    send({ type: 'message_end', message: bashResult });
    await page.waitForFunction(() => document.querySelector('.pi-side-tool[data-tool-id="call-bash"]')?.dataset.state === 'error');

    // Check retry & compaction activity phases
    send({ type: 'auto_retry_start', attempt: 1, delayMs: 4000 });
    await page.waitForFunction(() => document.querySelector('.pi-side-pending-reply')?.dataset.phase === 'retry');
    send({ type: 'auto_retry_end' });
    send({ type: 'compaction_start' });
    await page.waitForFunction(() => document.querySelector('.pi-side-pending-reply')?.dataset.phase === 'compacting');
    send({ type: 'compaction_end' });

    // Stream final assistant reply with heading + code block
    send({ type: 'message_start', message: { role: 'assistant', timestamp: ++ticks, content: [] } });
    send({ type: 'message_update', assistantMessageEvent: { type: 'text_delta', contentIndex: 0, delta: '## 修复结论\n\n已定位问题，推荐改动如下：\n\n```js\nconst newVal = 2;\n```' } });
    await page.waitForFunction(() => document.querySelector('#pi-side-messages .assistant:last-child h2')?.textContent === '修复结论');
    // Activity indicator hides while visible text is streaming
    assert.equal(await page.locator('.pi-side-pending-reply').count(), 0, 'activity bar yields once answer text streams');
    // Code block copy button exists and copies code
    await page.locator('#pi-side-messages .pi-code-copy').last().click();
    await page.waitForFunction(() => window.__sideCopied.at(-1)?.includes('const newVal = 2;'));

    const finalReply = { role: 'assistant', timestamp: ++ticks, stopReason: 'stop', content: [{ type: 'text', text: '## 修复结论\n\n已定位问题，推荐改动如下：\n\n```js\nconst newVal = 2;\n```' }] };
    messages.push(finalReply); busy = false;
    send({ type: 'message_end', message: finalReply });
    send({ type: 'agent_settled' });
    await page.waitForFunction(() => document.querySelector('#pi-side-stop').hidden && document.querySelector('.pi-side-pending-reply') === null);

    // Collapse the long user message back down so screenshot shows the sleek collapsed state too!
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');

    // Verify user copy and assistant copy both work
    const userCopy = longUser.locator('[data-side-action="copy-user"]');
    await userCopy.scrollIntoViewIfNeeded();
    const copyBox = await userCopy.boundingBox();
    assert.ok(copyBox && copyBox.x >= 0 && copyBox.x + copyBox.width <= width
        && copyBox.y >= 0 && copyBox.y + copyBox.height <= height, 'user copy action is within the viewport');
    await userCopy.click();
    await page.waitForFunction(() => window.__sideCopied.at(-1)?.includes('Line 1:'));
    await page.locator('#pi-side-messages [data-side-action="copy"]').last().click();
    await page.waitForFunction(() => window.__sideCopied.at(-1)?.includes('修复结论'));

    // Layout, mobile 16px rule, and XSS checks
    assert.equal(await page.evaluate(() => window.xssSide), undefined, 'no XSS');
    for (const selector of ['body', '#pi-side-chat', '#pi-side-content', '#pi-side-form', '.pi-side-tool', '.pi-side-thinking']) {
        const ok = await page.locator(selector).evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1));
        assert.equal(ok, true, `no horizontal overflow for ${selector} at ${width}px`);
    }
    if (width < 900) {
        const fontSize = await page.locator('#pi-side-input').evaluate(node => parseFloat(getComputedStyle(node).fontSize));
        assert.ok(fontSize >= 16, `mobile input font-size ${fontSize} must be >= 16px`);
    }
    await page.screenshot({ path: `/tmp/pi-side-presentation-${width}-${theme}-${language}-settled.png` });
    assert.deepEqual(errors, [], 'no pageerror');
    await context.close();
    console.log(`PASS side presentation ${width}px ${theme} ${language}`);
}

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
    try {
        await run(browser, { width: 1440, language: 'zh-CN', theme: 'daylight' });
        await run(browser, { width: 1440, language: 'en-US', theme: 'dark' });
        await run(browser, { width: 393, height: 852, language: 'zh-CN', theme: 'oat' });
        await run(browser, { width: 320, height: 800, language: 'en-US', theme: 'dark' });
    } finally {
        await browser.close();
    }
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
