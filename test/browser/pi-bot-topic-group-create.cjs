// One-click Buddy topic creation, inline composer group picker, and refined sidebar hierarchy.
// Synthetic HTTP and WS only.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { BOT, MAIN, say, botRecord, windowRecord, botPage, newWorld, layout } = require('./pi-bot-fixture');

const WORK = '11111111-aaaa-4000-8000-111111111111', STUDY = '22222222-aaaa-4000-8000-222222222222';
const MATH = '22222222-bbbb-4000-8000-222222222222', EXTRA_GROUP = '66666666-aaaa-4000-8000-666666666666';
const OLD = '33333333-aaaa-4000-8000-333333333333', OLD2 = '33333333-bbbb-4000-8000-333333333333';
const PLAN = '44444444-aaaa-4000-8000-444444444444', NEW = '55555555-aaaa-4000-8000-555555555555';

(async () => {
    const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
    try {
        for (const [width, theme, language] of [[1440, 'daylight', 'zh-CN'], [393, 'dark', 'en'], [320, 'mint', 'zh-CN']]) {
            const mobile = width < 900;
            let groups = [{ id: WORK, name: '找工作' }, { id: STUDY, name: '规划与复盘' }, { id: MATH, name: '数学' }];
            let revIndex = 1;
            const rev = () => revIndex.toString(16).padStart(64, '0');
            const windows = [
                windowRecord(MAIN),
                windowRecord(OLD, { kind: 'topic', groupId: WORK, title: '乌昌地区算法工程师岗位投递建议', focus: '整理岗位与投递节奏', emoji: '' }),
                windowRecord(OLD2, { kind: 'topic', groupId: WORK, title: '考研迷茫与AI时代软件外包转型探讨', emoji: '🧭' }),
                windowRecord(PLAN, { kind: 'topic', groupId: STUDY, title: '考研数一与408全科复习规划', focus: '按周复盘数学与专业课进度', emoji: '' }),
                windowRecord('77777777-aaaa-4000-8000-777777777777', { kind: 'topic', groupId: MATH, title: '多元函数积分学知识框架与解题思路', emoji: '' }),
                windowRecord('88888888-aaaa-4000-8000-888888888888', { kind: 'topic', groupId: MATH, title: '高数｜新课程预习和复习', emoji: '' })
            ];
            const oldHistory = [
                say('user', '帮我梳理一下最近的面试节奏', '2026-10-26T06:00:00Z'),
                say('assistant', '好的，我们按岗位优先级一步一步排。', '2026-10-26T06:00:05Z')
            ];
            const world = newWorld({
                bots: () => [{ ...botRecord({ windows, windowsRevision: rev() }), groups }],
                messages: sessionId => sessionId === windowRecord(OLD).sessionId ? oldHistory : []
            });
            const writes = [];
            let conflictOnce = width === 320;
            const api = ({ pathname, method, body }) => {
                if (pathname === `/api/pi/bots/${BOT}/topics/open-items`) return { json: { v: 1, omittedTopics: 0, topics: [] } };
                if (pathname === `/api/pi/bots/${BOT}/windows` && method === 'POST') {
                    writes.push({ method, pathname, body });
                    assert.equal(body.expectedRevision, rev());
                    const topic = windowRecord(NEW, { kind: 'topic', title: body.title, groupId: body.groupId, focus: '', emoji: '' });
                    windows.push(topic); revIndex++;
                    return { json: { ok: true, window: topic, windowsRevision: rev() } };
                }
                const patch = new RegExp(`^/api/pi/bots/${BOT}/windows/([^/]+)$`).exec(pathname);
                if (patch && method === 'PATCH') {
                    writes.push({ method, pathname, body });
                    if (conflictOnce) {
                        conflictOnce = false;
                        groups = groups.filter(item => item.id !== MATH);
                        for (const item of windows) if (item.groupId === MATH) item.groupId = null;
                        revIndex++;
                        return { status: 404, json: { error: 'Topic group not found', code: 'BOT_TOPIC_GROUP_NOT_FOUND' } };
                    }
                    assert.equal(body.expectedRevision, rev());
                    const target = windows.find(item => item.id === patch[1]);
                    target.groupId = body.groupId; revIndex++;
                    return { json: { ok: true, window: target, windowsRevision: rev() } };
                }
                if (pathname === `/api/pi/bots/${BOT}/topic-groups` && method === 'POST') {
                    writes.push({ method, pathname, body });
                    assert.equal(body.expectedRevision, rev());
                    const group = { id: EXTRA_GROUP, name: body.name };
                    groups = [...groups, group];
                    for (const item of windows) if (body.windowIds?.includes(item.id)) item.groupId = group.id;
                    revIndex++;
                    return { json: { ok: true, group, groups, windowsRevision: rev() } };
                }
                return undefined;
            };
            const { page, context, errors } = await botPage(browser, process.env.PI_TOPIC_GROUP_CREATE_URL + '/', world, { width, language, mobile, api });
            try {
                await page.waitForFunction(() => document.querySelector('#pi-bot-header .pi-bot-status')?.dataset.state === 'connected');
                await page.locator('html').evaluate((node, theme) => { node.dataset.theme = theme; }, theme);
                const pane = page.locator('#pi-session-pane');
                const openPane = async () => { if (mobile && !await pane.evaluate(node => node.classList.contains('open'))) { await page.locator('.pi-bot-menu').click(); await pane.waitFor(); } };
                const groupTrigger = page.locator('.pi-bot-composer-group-trigger');
                const groupMenu = page.locator('#pi-bot-composer-group-menu');

                // 1. Main chat hides the composer group picker.
                assert.equal(await page.locator('.pi-bot-composer-group').isVisible(), false, 'main chat never shows topic group selector');

                // 2. Sidebar hierarchy: crisp neutral group strip, outline folder switches on toggle, indented topics.
                await openPane();
                // Visibility alone does not wait for the mobile drawer's slide-in transition.
                if (mobile) await pane.evaluate(el => Promise.all(el.getAnimations().filter(a => a.transitionProperty === 'transform').map(a => a.finished)));
                const section = page.locator(`.pi-bot-topic-group:has(summary[data-window-id="${STUDY}"])`);
                const header = section.locator('summary'), row = section.locator('.pi-bot-topic-row');
                const headerBox = await header.boundingBox(), rowBox = await row.boundingBox();
                assert.ok(rowBox.x >= headerBox.x + 10 && rowBox.x + rowBox.width <= headerBox.x + headerBox.width + 1, 'indented cleanly inside sidebar');
                assert.ok(await header.evaluate(node => parseFloat(getComputedStyle(node).fontWeight) >= 600), 'group title stays bold');
                assert.equal(await section.locator('.pi-bot-topic-folder-open').isVisible(), true);
                assert.equal(await section.locator('.pi-bot-topic-folder-closed').isVisible(), false);
                if (process.env.PI_BOT_EVIDENCE) await pane.screenshot({ path: path.join(process.env.PI_BOT_EVIDENCE, `topic-sidebar-${width}-${theme}.png`) });
                await header.focus(); await header.press('Enter'); await row.waitFor({ state: 'hidden' });
                assert.equal(await section.locator('.pi-bot-topic-folder-closed').isVisible(), true);

                // 3. Existing topic chat also shows the composer group picker beside "+" inside .pi-composer.
                await pane.locator(`.pi-bot-window[data-window-id="${OLD}"]`).click();
                await page.waitForFunction(() => document.querySelector('#pi-bot-header .pi-bot-who-topic')?.textContent === '乌昌地区算法工程师岗位投递建议');
                await groupTrigger.waitFor({ state: 'visible' });
                assert.equal(await groupTrigger.locator('.pi-bot-composer-group-label').textContent(), '找工作');
                const addBox = await page.locator('#pi-composer-add-button').boundingBox();
                const triggerBox = await groupTrigger.boundingBox();
                const composerBox = await page.locator('.pi-composer').boundingBox();
                assert.ok(triggerBox.x >= addBox.x + addBox.width - 1 && triggerBox.y >= composerBox.y && triggerBox.y + triggerBox.height <= composerBox.y + composerBox.height + 1,
                    'group picker sits inside .pi-composer bottom-left beside +');

                // 4. Clicking "+" creates a topic immediately with NO modal, inheriting the filtered group.
                await openPane();
                const filter = pane.locator('[data-bot-action="topic-filter"]');
                await filter.selectOption(WORK);
                await pane.locator('.pi-bot-topic-add').click();
                assert.equal(await page.locator('.pi-bot-topic-sheet[open]').count(), 0, 'no modal blocks starting a new topic');
                await page.waitForFunction(id => decodeURIComponent(location.hash).includes(`windowId=${id}`), NEW);
                await page.waitForFunction(() => document.activeElement?.id === 'pi-input');
                assert.equal(writes[0].method, 'POST');
                assert.equal(writes[0].body.groupId, WORK);
                assert.equal(writes[0].body.title, language === 'en' ? 'New topic' : '新话题');
                assert.equal(await groupTrigger.locator('.pi-bot-composer-group-label').textContent(), '找工作');

                // 5. Switch group from composer bottom-left popover while preserving unsent draft.
                await page.locator('#pi-input').fill('帮我列一份学习计划');
                await groupTrigger.click();
                await groupMenu.waitFor({ state: 'visible' });
                const menuBox = await groupMenu.boundingBox();
                assert.ok(menuBox.y + menuBox.height <= composerBox.y + 4, 'popover opens cleanly above the composer');
                assert.ok(menuBox.x >= 0 && menuBox.x + menuBox.width <= width + 1, 'popover fits viewport width');
                if (process.env.PI_BOT_EVIDENCE) await page.screenshot({ path: path.join(process.env.PI_BOT_EVIDENCE, `composer-group-menu-${width}-${theme}.png`) });

                if (width === 320) {
                    // Deleted-group refusal reloads fresh groups, informs the owner, and never replays blindly.
                    await groupMenu.locator(`[data-group-option="${MATH}"]`).click();
                    await groupMenu.locator('.pi-bot-composer-group-status[data-tone="warn"]').filter({ hasText: '所选分组已删除，请重新选择分组。' }).waitFor();
                    assert.equal(await groupMenu.locator(`[data-group-option="${MATH}"]`).count(), 0, 'deleted group removed after refresh');
                    assert.equal(writes.filter(w => w.method === 'PATCH').length, 1, 'never auto-replays a failed write');
                }
                await groupMenu.locator(`[data-group-option="${STUDY}"]`).click();
                await groupMenu.waitFor({ state: 'hidden' });
                assert.equal(await groupTrigger.locator('.pi-bot-composer-group-label').textContent(), '规划与复盘');
                assert.equal(await page.locator('#pi-input').inputValue(), '帮我列一份学习计划', 'changing group keeps unsent draft');

                // 6. Inline "+ 新建分组…" inside composer popover creates and assigns atomically.
                await groupTrigger.click();
                await groupMenu.waitFor({ state: 'visible' });
                await groupMenu.locator('[data-composer-group-new]').click();
                const createInput = groupMenu.locator('[data-composer-group-input]');
                await createInput.waitFor({ state: 'visible' });
                if (mobile) assert.ok(await createInput.evaluate(node => parseFloat(getComputedStyle(node).fontSize) >= 16), 'mobile create input keeps 16px text');
                await createInput.fill('英语阅读');
                if (process.env.PI_BOT_EVIDENCE) await page.screenshot({ path: path.join(process.env.PI_BOT_EVIDENCE, `composer-group-create-${width}-${theme}.png`) });
                await createInput.press('Enter');
                await groupMenu.waitFor({ state: 'hidden' });
                assert.equal(await groupTrigger.locator('.pi-bot-composer-group-label').textContent(), '英语阅读');
                assert.equal(writes.at(-1).pathname, `/api/pi/bots/${BOT}/topic-groups`);
                assert.deepEqual(writes.at(-1).body.windowIds, [NEW]);

                // 7. Sidebar shows the new topic in the newly created group, cleanly uncollapsed.
                await openPane();
                assert.equal(await filter.inputValue(), EXTRA_GROUP);
                await filter.selectOption('*');
                const selected = pane.locator(`.pi-bot-window[data-window-id="${NEW}"][aria-current="page"]`);
                await selected.waitFor();
                assert.equal(await selected.evaluate(node => node.closest('details').querySelector('summary').dataset.windowId), EXTRA_GROUP);
                assert.equal(await page.locator('#pi-input').inputValue(), '帮我列一份学习计划');
                assert.equal((await layout(page)).overflow, false, `no horizontal overflow at ${width}`);
                assert.deepEqual(errors, []);
                assert.deepEqual(world.prompts, []);
                console.log(JSON.stringify({ width, theme, language, writes: writes.length, status: 'passed' }));
            } finally { await context.close(); }
        }
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
