// Follow real transcript receipts through the notebook and lazy-loaded profile page.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { BOT, MAIN, botPage, botRecord, newWorld, serve, say, layout } = require('./pi-bot-fixture');

(async () => {
    const server = await serve(); let browser;
    try {
        browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
        for (const width of [1440, 390]) {
            let clock = Date.now() - 30000;
            const at = () => new Date(clock += 1000).toISOString(), history = [];
            const tool = (id, name, details) => {
                history.push({ ...say('assistant', '', at()), stopReason: 'toolUse', content: [{ type: 'toolCall', id, name, arguments: {} }] },
                    { role: 'toolResult', toolCallId: id, toolName: name, content: [], details, timestamp: Date.parse(at()) });
            };
            const note = (call, ...ids) => tool(call, 'window_note', { pivaneNoteSaved: { v: 1, scope: 'buddy', ids } });
            const ref = `mem-${'a'.repeat(64)}`, itemId = 'b'.repeat(64), rev = 'c'.repeat(64);
            const preview = '同一个很长的开头'.repeat(20);
            history.push(say('user', '记住这个约定', at())); tool('legacy', 'window_note', { pivaneNoteSaved: { v: 1, ids: ['n1'] } }); history.push(say('assistant', '记下了。', at()));
            history.push(say('user', '更新约定和长期偏好', at())); note('second', 'b71'); note('third', 'b72'); note('gone', 'b73');
            tool('preferences', 'edit', { pivaneBotChanges: { v: 1, changes: [{ area: 'user', action: 'added', count: 1, previews: [preview], refs: [ref] }] } });
            history.push(say('assistant', '更新好了。', at()));
            const bot = botRecord(), world = newWorld({ bots: () => [bot], messages: () => history });
            const items = Array.from({ length: 72 }, (_, i) => ({ id: `b${i + 1}`, kind: 'preference', status: i === 71 ? 'done' : 'active',
                text: i === 70 ? '约定的最新内容' : `其他内容 ${i + 1}`, createdAt: '2026-01-01', updatedAt: '2026-01-01' }));
            items[0].legacy = { windowId: 'other-window', id: 'n1' };
            items[70].legacy = { windowId: MAIN, id: 'n1' };
            let available = true;
            const entry = { id: itemId, content: `${preview}，确切的那一条`, kind: 'memory', target: 'user', category: 'preference', scope: 'profile', state: 'active', revision: rev };
            const { context, page, errors } = await botPage(browser, server.base, world, { width, mobile: width < 600, hash: `#/bot?profileId=${BOT}`,
                api: ({ pathname, url }) => {
                    if (pathname.endsWith('/notebook')) return { json: { items, scope: 'buddy', version: 'book1' } };
                    if (pathname === '/api/pi/profiles') return { json: { version: 1, revision: 'profiles1', cwd: url.searchParams.get('cwd') || '', profiles: [bot] } };
                    if (pathname.endsWith('/knowledge')) return { json: { version: 1, status: 'ready', revision: rev, receipts: [], hasMore: true, capabilities: {},
                        items: [{ ...entry, id: 'd'.repeat(64), content: `${preview}，另一条` }] } };
                    if (pathname.endsWith(`/knowledge/items/${ref}`)) return { json: available ? { version: 1, status: 'ready', receiptRef: ref, item: entry } : { version: 1, status: 'missing' } };
                } });
            try {
                const sheet = page.locator('.pi-bot-notes[open]');
                await page.getByRole('button', { name: '查看这件事', exact: true }).click();
                const notes = sheet.locator('[data-note-id]');
                await notes.first().waitFor();
                assert.deepEqual(await notes.evaluateAll(rows => rows.map(r => r.dataset.noteId)), ['b71']);
                assert.equal(await notes.first().evaluate(row => row === document.activeElement), true);
                assert.equal(await sheet.locator('.pi-bot-note-text').textContent(), items[70].text);
                await sheet.getByRole('button', { name: '查看全部事项' }).click();
                assert.equal(await sheet.locator('[data-notes-tab="reference"]').getAttribute('aria-selected'), 'true');
                await page.keyboard.press('Escape');
                await page.getByRole('button', { name: '查看这些事项' }).click();
                await sheet.getByText('有 1 件事项已无法定位，可能已被删除。').waitFor();
                assert.deepEqual(await notes.evaluateAll(rows => rows.map(r => r.dataset.noteId)), ['b71', 'b72']);
                assert.equal(await sheet.locator('.pi-bot-notes-search').isVisible(), false);
                await page.keyboard.press('Escape');
                await page.getByRole('button', { name: '查看这条记忆' }).click();
                const opened = page.locator(`.pi-id-entry.is-open[data-item-id="${itemId}"]`);
                await opened.waitFor();
                assert.match(await opened.innerText(), /确切的那一条/);
                assert.equal(await opened.evaluate(row => { const box = row.querySelector('button').getBoundingClientRect(); return box.top < innerHeight && box.bottom > 0; }), true);
                assert.deepEqual(await layout(page), { width, overflow: false });
                available = false;
                await page.evaluate(profileId => PiWorkspaceRoute.navigate('bot', { profileId }), BOT);
                await page.getByRole('button', { name: '查看这条记忆' }).click();
                await page.getByText('这条回执对应的条目已无法定位。', { exact: true }).waitFor();
                assert.equal(await opened.count(), 0, 'a missing target never leaves the previous item expanded');
                assert.deepEqual(errors, []); assert.deepEqual(world.prompts, []);
                console.log(`receipt destinations ${width}: passed`);
            } finally { await context.close(); }
        }
    } finally { await browser?.close(); await server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
