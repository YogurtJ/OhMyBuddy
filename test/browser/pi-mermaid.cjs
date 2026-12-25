const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.PI_MERMAID_TEST_WEBKIT === '1' ? 'WebKit' : 'Chromium';
const base = process.env.PI_MERMAID_TEST_URL || 'http://127.0.0.1:3001';
const cwd = '/srv/mermaid-fixture', session = { id: 'mermaid-fixture', cwd, name: 'Mermaid 测试' };
const fence = source => '```mermaid\n' + source + '\n```';
const diagrams = ['flowchart LR\n A[网页] --> B[网关] --> C[Pi 会话]', 'sequenceDiagram\n participant A as 网页\n participant B as 服务\n A->>B: 请求\n B-->>A: 回复', 'stateDiagram-v2\n [*] --> Idle\n Idle --> Running\n Running --> Idle'];
(async () => {
    const browser = engine === 'WebKit'
        ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH, headless: true })
        : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
    try {
        for (const width of [1440, 393, 320]) {
            const context = await browser.newContext({ locale: 'zh-CN', viewport: { width, height: 950 }, isMobile: width < 900, hasTouch: width < 900 });
            const page = await context.newPage(), errors = [], unexpected = [];
            let socket;
            let messages = [{ role: 'user', content: [{ type: 'text', text: '画图' }] }, { role: 'assistant', content: [{ type: 'text', text: diagrams.map(fence).join('\n\n') }], timestamp: 1234 }];
            page.on('pageerror', e => errors.push(e.message));
            page.on('request', request => { if (request.url().includes('example.invalid')) unexpected.push(request.url()); });
            await page.addInitScript(({ cwd, id }) => { if (window !== window.top) return; localStorage.setItem('pi.web.cwd', cwd); localStorage.setItem(`pi.web.session:${cwd}`, id); }, { cwd, id: session.id });
            await page.route('**/api/**', route => {
                const path = new URL(route.request().url()).pathname;
                if (route.request().method() !== 'GET') unexpected.push(path);
                let json = {};
                if (path.endsWith('/status')) json = { ok: true, version: '0.85.0', projectRoots: ['/srv'] };
                if (path.endsWith('/projects')) json = { projects: [{ cwd, name: '测试', sessionCount: 1 }], roots: ['/srv'] };
                if (path.endsWith('/sessions')) json = { sessions: [session] };
                if (path.endsWith('/activity')) json = { runtimes: [], pinnedProjects: [], replyNotices: [] };
                if (path.includes('history') || path.endsWith('/prompts')) json = [];
                return route.fulfill({ json });
            });
            await page.routeWebSocket('**/api/pi/ws', ws => {
                socket = ws;
                ws.onMessage(raw => {
                    const c = JSON.parse(raw), model = { id: 'fixture', provider: 'fixture', input: ['text'] }, state = { model, isStreaming: false };
                    const data = c.type === 'open_session' ? { session, state, messages: { messages }, models: { models: [model] }, stats: {}, thinkingLevels: { levels: ['off'] }, commands: { commands: [] } } : c.type === 'get_messages' ? { messages } : c.type === 'get_state' ? state : {};
                    ws.send(JSON.stringify({ type: 'response', id: c.id, command: c.type, success: true, data }));
                });
            });
            await page.goto(base, { waitUntil: 'domcontentloaded' });
            await page.waitForFunction(() => document.querySelectorAll('.pi-mermaid[data-state="ready"]').length === 3, null, { timeout: 45000 });
            for (const theme of ['daylight', 'mint', 'dark']) {
                await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
                await page.waitForFunction(theme => [...document.querySelectorAll('.pi-mermaid')].every(e => e.dataset.theme === (theme === 'dark' ? 'dark' : 'light')), theme);
                await page.waitForFunction(() => [...document.querySelectorAll('.pi-mermaid-image')].every(i => i.complete && i.naturalWidth > 0));
                const widths = await page.evaluate(() => ['#pi-transcript', '#pi-transcript-content', 'body'].map(s => { const e = document.querySelector(s); return [s, e.scrollWidth, e.clientWidth]; }));
                for (const [s, scroll, client] of widths) assert.ok(scroll <= client + 1, `${width}/${theme}/${s}: ${scroll}>${client}`);
            }
            await page.locator('.pi-mermaid-source summary').first().click();
            assert.equal(await page.locator('.pi-mermaid-source code').first().textContent(), diagrams[0] + '\n');
            const worker = page.locator('.pi-mermaid-worker');
            assert.equal(await worker.getAttribute('sandbox'), 'allow-scripts');
            const srcdoc = await worker.getAttribute('srcdoc');
            assert.match(srcdoc, /script-src 'nonce-[a-f0-9]{48}'/);
            assert.ok(!srcdoc.includes('__PI_MERMAID_NONCE__'));
            const renderer = page.frames().find(frame => frame.parentFrame());
            assert.equal(await renderer.evaluate(() => { try { void parent.document; return false; } catch { return true; } }), true, 'sandbox still blocks parent DOM access');
            assert.match(await renderer.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]').content), /connect-src 'none'/);
            await page.screenshot({ path: `/tmp/pi-mermaid-${engine}-${width}.png` });
            // Ordinary code, even during repeated replacements, never triggers
            // rediscovery of every diagram already mounted in the document.
            const scans = await page.evaluate(async () => {
                const selector = document.querySelectorAll;
                let count = 0;
                const host = document.createElement('div'); host.className = 'pi-markdown';
                document.getElementById('pi-transcript-content').append(host);
                document.querySelectorAll = function(query) {
                    if (query.includes('language-mermaid')) count++;
                    return selector.call(this, query);
                };
                try {
                    for (let i = 0; i < 6; i++) {
                        PiFileViewer.renderStreamingMarkdown(host, '```js\nconst n = ' + i);
                        await new Promise(resolve => requestAnimationFrame(resolve));
                    }
                    await new Promise(resolve => requestAnimationFrame(resolve));
                    return count;
                } finally { delete document.querySelectorAll; host.remove(); }
            });
            assert.equal(scans, 0);
            // Streaming fences stay as code until the closing fence arrives.
            socket.send(JSON.stringify({ type: 'message_start', message: { role: 'assistant', content: [], timestamp: 2222 } }));
            const partial = '```mermaid\nflowchart LR\n X --> Y';
            const delta = text => socket.send(JSON.stringify({ type: 'message_update', assistantMessageEvent: { type: 'text_delta', contentIndex: 0, delta: text } }));
            delta(partial);
            await page.waitForSelector('.streaming .language-mermaid-pending');
            assert.equal(await page.locator('.streaming .pi-mermaid').count(), 0);
            delta('\n```');
            await page.waitForSelector('.streaming .pi-mermaid[data-state="ready"]');
            await page.evaluate(() => {
                const figure = document.querySelector('.streaming .pi-mermaid');
                figure.querySelector('details').open = true;
                window.__stableMermaid = [figure, figure.querySelector('img'), figure.querySelector('code')];
            });
            delta('\n\n图后的正文继续输出。');
            await page.waitForFunction(() => document.querySelector('.streaming').textContent.includes('图后的正文继续输出。'));
            assert.equal(await page.evaluate(() => __stableMermaid.every(node => node.isConnected)
                && __stableMermaid[0].querySelector('details').open
                && __stableMermaid[0].dataset.state === 'ready'), true, 'streaming preserves the image, source and open details');
            const completed = { role: 'assistant', timestamp: 2222, content: [{ type: 'text', text: partial + '\n```\n\n图后的正文继续输出。' }] };
            messages = [...messages, { ...completed, content: [{ type: 'text', text: completed.content[0].text + '\n\n权威快照已恢复。' }] }];
            socket.send(JSON.stringify({ type: 'message_end', message: completed }));
            socket.send(JSON.stringify({ type: 'agent_settled' }));
            await page.waitForFunction(() => document.querySelector('#pi-transcript-content').textContent.includes('权威快照已恢复。'));
            await page.waitForFunction(() => document.querySelectorAll('.pi-mermaid[data-state="ready"]').length === 4 && !document.querySelector('.streaming'));
            assert.equal(await page.locator('.pi-mermaid').count(), 4);
            // Invalid syntax, document configuration and HTML stay isolated and preserve source.
            await page.evaluate(sources => {
                for (const source of sources) { const host = document.createElement('div'); host.className = 'pi-markdown mermaid-bad'; host.innerHTML = PiFileViewer.markdown('```mermaid\n' + source + '\n```'); document.querySelector('#pi-transcript-content').append(host); }
            }, ['not-a-diagram', '%%{init: {"securityLevel":"loose"}}%%\nflowchart LR\n A-->B', 'flowchart LR\n A["<img src=https://example.invalid/x onerror=parent.alert(1)>"] --> B', 'flowchart LR\n' + ' '.repeat(20001)]);
            await page.waitForFunction(() => [...document.querySelectorAll('.mermaid-bad .pi-mermaid')].length === 4 && [...document.querySelectorAll('.mermaid-bad .pi-mermaid')].every(e => e.dataset.state));
            assert.equal(await page.locator('.mermaid-bad .pi-mermaid[data-state="error"]').count() >= 3, true);
            assert.equal(await page.locator('.pi-mermaid iframe, .pi-mermaid svg, .pi-mermaid script').count(), 0);
            // Failed diagrams must also remain stable while the reply grows.
            await page.evaluate(() => {
                const host = document.createElement('div'); host.className = 'pi-markdown mermaid-live';
                document.querySelector('#pi-transcript-content').append(host);
                window.__failedSource = '```mermaid\nnot-a-diagram\n```\n\nTail';
                PiFileViewer.renderStreamingMarkdown(host, __failedSource);
            });
            await page.waitForSelector('.mermaid-live .pi-mermaid[data-state="error"]');
            const stableFailure = await page.evaluate(async () => {
                const host = document.querySelector('.mermaid-live'), figure = host.querySelector('.pi-mermaid');
                const code = figure.querySelector('code'), details = figure.querySelector('details');
                details.open = false;
                for (let index = 0; index < 5; index++) {
                    PiFileViewer.renderStreamingMarkdown(host, __failedSource + index);
                    await new Promise(resolve => requestAnimationFrame(resolve));
                    if (!figure.isConnected || !code.isConnected || details.open || figure.dataset.state !== 'error') return false;
                }
                // A corrected diagram must invalidate the failed result.
                PiFileViewer.renderStreamingMarkdown(host, '```mermaid\nflowchart LR\n C[修正] --> D[完成]\n```');
                return !figure.isConnected;
            });
            assert.equal(stableFailure, true, 'streaming retains failures and source corrections replace them');
            await page.waitForSelector('.mermaid-live .pi-mermaid[data-state="ready"]');
            await page.locator('.mermaid-live').evaluate(node => node.remove());
            // Remove queued work; late results must not revive removed content.
            await page.evaluate(() => document.querySelectorAll('.mermaid-bad').forEach(e => e.remove()));
            assert.deepEqual(errors, []); assert.deepEqual(unexpected, []);
            console.log(`Mermaid ${engine} ${width}: rendering, streaming identity, errors, isolation and width passed`); await context.close();
        }
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
