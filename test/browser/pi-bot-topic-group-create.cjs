// Creating a Buddy topic in a group through the real sidebar. Synthetic HTTP and WS only.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { BOT, MAIN, botRecord, windowRecord, botPage, newWorld, layout } = require('./pi-bot-fixture');

const WORK = '11111111-aaaa-4000-8000-111111111111', STUDY = '22222222-aaaa-4000-8000-222222222222';
const OLD = '33333333-aaaa-4000-8000-333333333333', PLAN = '44444444-aaaa-4000-8000-444444444444', NEW = '55555555-aaaa-4000-8000-555555555555';
(async () => {
    const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
    try {
        for (const [width, theme, language] of [[1440, 'daylight', 'zh-CN'], [393, 'dark', 'en'], [320, 'mint', 'zh-CN']]) {
            const mobile = width < 900;
            let groups = [{ id: WORK, name: '找工作' }, { id: STUDY, name: '复习计划' }];
            let windowsRevision = 'a'.repeat(64);
            const windows = [windowRecord(MAIN), windowRecord(OLD, { kind: 'topic', groupId: WORK, title: '准备面试问题与自我介绍', emoji: '' }),
                windowRecord(PLAN, { kind: 'topic', groupId: STUDY, title: '本周复习计划', emoji: '📝' })];
            const world = newWorld({ bots: () => [{ ...botRecord({ windows, windowsRevision }), groups }] });
            const creates = [];
            const api = ({ pathname, method, body }) => {
                if (pathname !== `/api/pi/bots/${BOT}/windows` || method !== 'POST') return undefined;
                creates.push(body);
                if (body.expectedRevision !== windowsRevision) return { status: 409, json: { error: 'Windows changed' } };
                const topic = windowRecord(NEW, { kind: 'topic', title: body.title, groupId: body.groupId, focus: body.focus, emoji: body.emoji });
                windows.push(topic); windowsRevision = 'c'.repeat(64);
                return { json: { ok: true, window: topic, windowsRevision } };
            };
            const { page, context, errors } = await botPage(browser, process.env.PI_TOPIC_GROUP_CREATE_URL + '/', world, { width, language, mobile, api });
            try {
                await page.waitForFunction(() => document.querySelector('#pi-bot-header .pi-bot-status')?.dataset.state === 'connected');
                await page.locator('html').evaluate((node, theme) => { node.dataset.theme = theme; }, theme);
                const pane = page.locator('#pi-session-pane');
                const openPane = async () => { if (mobile && !await pane.evaluate(node => node.classList.contains('open'))) await page.locator('.pi-bot-menu').click(); };
                await openPane();
                const section = page.locator(`.pi-bot-topic-group:has(summary[data-window-id="${STUDY}"])`);
                const header = section.locator('summary'), row = section.locator('.pi-bot-topic-row');
                const headerBox = await header.boundingBox(), rowBox = await row.boundingBox();
                assert.ok(rowBox.x >= headerBox.x + 12 && rowBox.x + rowBox.width <= headerBox.x + headerBox.width + 1);
                assert.ok(await header.evaluate(node => parseFloat(getComputedStyle(node).fontWeight) >= 600));
                assert.equal(await layout(page).then(result => result.overflow), false);
                if (process.env.PI_BOT_EVIDENCE) await pane.screenshot({ path: path.join(process.env.PI_BOT_EVIDENCE, `topic-sidebar-${width}.png`) });
                await header.focus(); await header.press('Enter'); await row.waitFor({ state: 'hidden' });
                const filter = pane.locator('[data-bot-action="topic-filter"]'), add = pane.locator('.pi-bot-topic-add');
                const sheet = page.locator('.pi-bot-topic-sheet[open]'), group = sheet.locator('[data-topic-field="groupId"]');
                const name = sheet.locator('[data-topic-field="title"]'), save = sheet.locator('.pi-bot-sheet-save');
                await add.click(); await sheet.waitFor(); assert.equal(await group.inputValue(), '');
                await sheet.locator('.pi-bot-sheet-close').click(); assert.equal(creates.length, 0);
                const search = pane.locator('[data-bot-action="topic-search"]');
                await filter.selectOption(WORK); await search.fill('面试');
                await add.click(); await sheet.waitFor(); assert.equal(await group.inputValue(), WORK);
                assert.equal(await name.inputValue(), language === 'en' ? 'New topic' : '新话题');
                await group.selectOption(STUDY);
                if (mobile) assert.ok(await group.evaluate(node => parseFloat(getComputedStyle(node).fontSize) >= 16));
                if (process.env.PI_BOT_EVIDENCE) await sheet.screenshot({ path: path.join(process.env.PI_BOT_EVIDENCE, `topic-create-${width}.png`) });
                await name.fill('每周回顾');
                if (width === 320) {
                    groups = groups.filter(item => item.id !== STUDY);
                    windows.find(item => item.id === PLAN).groupId = null;
                    windowsRevision = 'b'.repeat(64);
                    await save.click(); await sheet.getByText('所选分组已删除，请重新选择分组。').waitFor();
                    assert.equal(await save.isDisabled(), true); assert.equal(await name.inputValue(), '每周回顾');
                    assert.equal(creates.length, 1); assert.equal(windows.length, 3);
                    await group.selectOption('');
                }
                await save.click(); await sheet.waitFor({ state: 'detached' });
                await page.waitForFunction(() => document.activeElement?.id === 'pi-input');
                assert.deepEqual(creates.map(body => body.groupId), width === 320 ? [STUDY, null] : [STUDY]);
                assert.equal(creates.at(-1).title, '每周回顾');
                if (mobile) assert.equal(await pane.evaluate(node => node.classList.contains('open')), false);
                await openPane(); assert.equal(await filter.inputValue(), width === 320 ? '' : STUDY);
                await filter.selectOption('*');
                const selected = pane.locator(`.pi-bot-window[data-window-id="${NEW}"][aria-current="page"]`);
                await selected.waitFor();
                assert.equal(await selected.evaluate(node => node.closest('details').querySelector('summary').dataset.windowId), width === 320 ? 'ungrouped' : STUDY);
                assert.equal(await search.inputValue(), '');
                assert.equal((await layout(page)).overflow, false); assert.deepEqual(errors, []); assert.deepEqual(world.prompts, []);
            } finally { await context.close(); }
        }
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
