// Self-contained live-work probe. Run directly for per-viewport work counters;
// the browser suite asserts semantics and work, not machine-specific timings.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '../..');
const session = { cwd: '/synthetic/live-work', id: 'work', name: 'Work' };
const model = { provider: 'fixture', id: 'synthetic', input: ['text'] };
const text = value => ({ type: 'text', text: value });
function history() {
    const rows = [];
    const push = (role, content, extra) => rows.push({ role, timestamp: 1800000000000 + rows.length, content, ...extra });
    for (let i = 0; i < 40; i++) {
        push('user', [text(`Question ${i}`)]);
        push('assistant', [text(`## Reply ${i}\n\nBody`)], { stopReason: 'stop' });
    }
    push('user', [text('Long tool turn')]);
    for (let i = 0; i < 120; i++) {
        const id = `tool-${i}`;
        push('assistant', [{ type: 'toolCall', id, name: 'read', arguments: { path: `src/file-${i}.js` } }], { stopReason: 'toolUse' });
        push('toolResult', [text('Result line\n'.repeat(100))], { toolCallId: id, toolName: 'read' });
    }
    return rows;
}
async function run(browser, base, width) {
    const context = await browser.newContext({ locale: 'zh-CN', viewport: { width, height: 900 }, isMobile: width < 900, hasTouch: width < 900 });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(({ cwd, id }) => {
        localStorage.setItem('pi.web.cwd', cwd); localStorage.setItem(`pi.web.session:${cwd}`, id);
        localStorage.setItem('pi.web.transcriptMode', 'compact');
        Object.defineProperty(window, 'PiTranscriptView', { configurable: true, set(Class) {
            Object.defineProperty(window, 'PiTranscriptView', { configurable: true, value: class extends Class {
                constructor(...args) { super(...args); window.workView = this; }
            } });
        } });
    }, session);
    await page.route('**/pi-chat.js*', route => route.fulfill({ contentType: 'text/javascript', body: `
        { const Socket = window.WebSocket; window.WebSocket = class extends Socket {
            constructor(...args) { super(...args); if (String(args[0]).includes('/api/pi/ws')) window.workSocket = this; }
        }; }
    ` + fs.readFileSync(path.join(root, 'public/pi-chat.js'), 'utf8') }));
    await page.route('**/api/**', route => {
        const endpoint = new URL(route.request().url()).pathname;
        const data = { '/api/pi/status': { ok: true, projectRoots: ['/synthetic'] }, '/api/pi/projects': { projects: [{ cwd: session.cwd, name: 'Fixture', sessionCount: 1 }] },
            '/api/pi/sessions': { sessions: [session] }, '/api/pi/activity': { runtimes: [], pinnedProjects: [], hiddenProjects: [], replyNotices: [] } };
        return route.fulfill({ json: data[endpoint] || (endpoint.includes('history') || endpoint === '/api/prompts' ? [] : {}) });
    });
    await page.routeWebSocket('**/api/pi/ws', ws => ws.onMessage(raw => {
        const c = JSON.parse(raw), state = { model, isStreaming: false, thinkingLevel: 'off' };
        const data = c.type === 'open_session' ? { session, state, messages: { messages: history() }, models: { models: [model] }, stats: {}, thinkingLevels: { levels: ['off'] }, commands: { commands: [] } }
            : c.type === 'get_messages' ? { messages: history() } : c.type === 'get_state' ? state : {};
        ws.send(JSON.stringify({ type: 'response', id: c.id, command: c.type, success: true, data }));
    }));
    try {
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.workSocket && document.querySelectorAll('.pi-tool-row').length === 120 && !document.querySelector('#pi-input').disabled);
        const work = await page.evaluate(async () => {
            const view = window.workView, scroller = view.scroll, root = view.content;
            const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
            const drain = async () => { for (let i = 0; i < 4; i++) await frame(); };
            const send = event => workSocket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(event) }));
            const delta = piece => send({ type: 'message_update', assistantMessageEvent: { type: 'text_delta', contentIndex: 0, delta: piece } });
            const start = timestamp => send({ type: 'message_start', message: { role: 'assistant', timestamp, content: [] } });
            const end = (timestamp, text) => send({ type: 'message_end', message: { role: 'assistant', timestamp, stopReason: 'stop', content: [{ type: 'text', text }] } });
            send({ type: 'agent_start' });
            const tool = { toolCallId: 'burst', toolName: 'bash', args: { command: 'fixture' } };
            const partial = text => send({ ...tool, type: 'tool_execution_update', partialResult: { content: [{ type: 'text', text }] } });
            send({ ...tool, type: 'tool_execution_start' }); await drain();
            const row = root.querySelector('[data-tool-id="burst"]');
            const metrics = { outputWrites: 0, regionCalls: 0, regionMs: 0, oldAttributes: 0, markdownCalls: 0, markdownMs: 0, lexChars: 0, trackWrites: 0 };
            const outputObserver = new MutationObserver(records => { metrics.outputWrites += records.length; });
            outputObserver.observe(row.querySelector('.pi-tool-output'), { childList: true, characterData: true, subtree: true });
            const began = performance.now();
            for (let i = 0; i < 120; i++) partial('Output\n'.repeat(900) + i);
            metrics.burstMs = performance.now() - began;
            await drain(); outputObserver.disconnect();
            const lastPartial = row.querySelector('.pi-tool-output').textContent.endsWith('119');
            partial('Superseded');
            send({ ...tool, type: 'tool_execution_end', partialResult: { content: [{ type: 'text', text: 'Outdated' }] },
                result: { content: [{ type: 'text', text: 'Final output' }] } });
            start(1900000000000);
            const prefix = Array.from({ length: 160 }, (_, i) => `Section ${i}: **stable** with [file](src/file-${i}.js) and \`code\`. ` + '普通段落。'.repeat(10)).join('\n\n') + '\n\nTail';
            delta(prefix); await drain();
            const block = root.querySelector('.streaming .pi-markdown'), first = block.firstElementChild;
            const old = root.querySelector('[data-tool-id="tool-0"]');
            const reader = root.querySelectorAll('.pi-message.user')[12];
            scroller.scrollToNode(reader); await drain();
            const offset = () => reader.getBoundingClientRect().top - scroller.viewport.getBoundingClientRect().top;
            const top = offset();
            const wrap = (object, method, key) => {
                const original = object[method];
                object[method] = function(...args) {
                    const before = performance.now(); metrics[key + 'Calls']++;
                    try { return original.apply(this, args); } finally { metrics[key + 'Ms'] += performance.now() - before; }
                };
            };
            wrap(view, 'refreshRegion', 'region'); wrap(PiFileViewer, 'renderStreamingMarkdown', 'markdown');
            const lexer = marked.Marked.prototype.lexer;
            marked.Marked.prototype.lexer = function(source, ...args) { metrics.lexChars += source.length; return lexer.call(this, source, ...args); };
            const mutations = new MutationObserver(records => { metrics.oldAttributes += records.length; });
            mutations.observe(old, { attributes: true });
            const track = new MutationObserver(records => { metrics.trackWrites += records.length; });
            track.observe(scroller.track, { attributes: true, subtree: true, attributeFilter: ['aria-valuenow', 'aria-valuemax', 'tabindex'] });
            for (let i = 0; i < 32; i++) { delta(` chunk${i}`); await frame(); }
            for (let i = 0; i < 24 && !block.textContent.trimEnd().endsWith(' chunk31'); i++) await frame();
            await drain(); mutations.disconnect(); track.disconnect();
            marked.Marked.prototype.lexer = lexer;
            const measured = { ...metrics };
            const expected = prefix + Array.from({ length: 32 }, (_, i) => ` chunk${i}`).join('');
            const result = { lastPartial, terminal: row.querySelector('.pi-tool-output').textContent, offset: Math.abs(top - offset()),
                finished: block.dataset.raw === expected && block.textContent.trimEnd().endsWith(' chunk31'), stable: first === block.firstElementChild,
                active: !block.closest('article').hidden, oldConnected: old.isConnected, following: scroller.following };
            scroller.jumpToLatest();
            delta('\n\nBefore end'); end(1900000000000, '**Corrected** <script>window.bad=true</script>');
            await drain();
            return { measured, result: { ...result, final: root.lastElementChild.querySelector('.pi-markdown strong')?.textContent === 'Corrected',
                unsafe: Boolean(window.bad || root.querySelector('script')), bottom: scroller.atBottom(), width: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth } };
        });
        console.log(JSON.stringify({ width, ...work.measured }, (_, value) => typeof value === 'number' ? Math.round(value * 10) / 10 : value));
        const { outputWrites, regionCalls, oldAttributes, markdownCalls, lexChars, trackWrites } = work.measured;
        assert.equal(outputWrites, 1, '120 partial snapshots share one paint');
        assert.equal(regionCalls, 0, 'continued prose does not regroup the current turn');
        assert.equal(oldAttributes, 0, 'previous tools are not rewritten by text appends');
        assert.ok(markdownCalls > 0 && markdownCalls <= 32);
        assert.ok(lexChars > 0 && lexChars < 5000, 'only the growing tail is lexed');
        assert.ok(trackWrites < 32, 'only changes of scroll geometry need accessibility updates');
        assert.ok(work.result.offset < 3, 'stationary reader moved');
        assert.deepEqual({ ...work.result, offset: 0 }, { lastPartial: true, terminal: 'Final output', offset: 0, finished: true, stable: true,
            active: true, oldConnected: true, following: false, final: true, unsafe: false, bottom: true, width, overflow: false });
        // Control render cost without busy waiting or relying on CPU speed. An
        // expensive paint should give the next frames back, but never block end.
        const pacing = await page.evaluate(async () => {
            const send = event => workSocket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(event) }));
            const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
            const delta = piece => send({ type: 'message_update', assistantMessageEvent: { type: 'text_delta', contentIndex: 0, delta: piece } });
            const render = PiFileViewer.renderStreamingMarkdown, rendered = [];
            const message = { role: 'assistant', timestamp: 1900000000020, content: [] };
            let now = performance.now();
            Object.defineProperty(performance, 'now', { value: () => now, configurable: true });
            PiFileViewer.renderStreamingMarkdown = function(block, source, options) {
                rendered.push(source); now += 75;
                return render.call(this, block, source, options);
            };
            try {
                send({ type: 'message_start', message }); delta('Start'); await frame();
                now += 10; delta(' and'); await frame();
                now += 10; delta(' more'); await frame();
                const early = [...rendered];
                now += 29; await frame();
                delta(' superseded'); await frame();
                const root = document.getElementById('pi-transcript-content');
                send({ type: 'message_end', message: { ...message, stopReason: 'stop', content: [{ type: 'text', text: 'Authority' }] } });
                const immediate = !root.querySelector('.streaming') && root.lastElementChild.textContent.includes('Authority');
                now += 100; await frame(); await frame();
                return { early, rendered, immediate };
            } finally { delete performance.now; PiFileViewer.renderStreamingMarkdown = render; }
        });
        assert.deepEqual(pacing, { early: ['Start'], rendered: ['Start', 'Start and more'], immediate: true });
        const parallel = await page.evaluate(async () => {
            const emit = (toolCallId, type, output) => {
                const result = output && { content: [{ type: 'text', text: output }] };
                const data = { type, toolCallId, toolName: 'read', partialResult: result };
                if (type === 'message_end') data.message = { role: 'toolResult', toolCallId, toolName: 'read', ...result };
                workSocket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(data) }));
            };
            for (const id of ['left', 'right']) emit(id, 'tool_execution_start');
            emit('left', 'tool_execution_update', 'partial'); emit('right', 'tool_execution_update', 'interleaved');
            emit('left', 'message_end', 'authoritative');
            emit('right', 'tool_execution_update', 'last partial'); emit('right', 'tool_execution_end');
            const values = () => ['left', 'right'].map(id => document.querySelector(`[data-tool-id="${id}"] .pi-tool-output`).textContent);
            const immediate = values(); await new Promise(resolve => requestAnimationFrame(resolve));
            return [immediate, values()];
        });
        assert.deepEqual(parallel, [['authoritative', 'last partial'], ['authoritative', 'last partial']]);
        assert.deepEqual(errors, []);
    } finally { await context.close(); }
}
(async () => {
    const app = express();
    for (const [name, dir] of [['marked', 'marked/lib'], ['dompurify', 'dompurify/dist'], ['highlight', '@highlightjs/cdn-assets']])
        app.use(`/vendor/${name}`, express.static(path.join(root, 'node_modules', dir)));
    app.use(express.static(path.join(root, 'public')));
    const server = app.listen(0, '127.0.0.1'); await require('node:events').once(server, 'listening');
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true });
    try { for (const width of [1440, 393]) await run(browser, `http://127.0.0.1:${server.address().port}`, width); }
    finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
