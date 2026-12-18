const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PI_ASSIGNMENT_URL || 'http://127.0.0.1:3001';
const home = '/work/shop', second = '/work/orders', blocked = '/work/guest';
async function run(browser, width, theme) {
    const ctx = await browser.newContext({ locale: 'zh-CN', viewport: { width, height: 820 }, isMobile: width < 800, hasTouch: width < 800 });
    const page = await ctx.newPage(), errors = [], writes = [];
    page.setDefaultTimeout(7500);
    page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
    await page.addInitScript(({ home, theme }) => { localStorage.setItem('pi.web.cwd', home); localStorage.setItem('pi.workspace.theme', theme); }, { home, theme });
    const names = ['api-review', 'release-notes', 'frontend-design'];
    const projects = [[home, '商城'], [second, '订单'], [blocked, '未信任'], ['/work/hidden', '隐藏']].map(([cwd, name]) => ({ cwd, name, sessionCount: 0 }));
    let conflict = false, independent = false, trusted = true;
    const state = new Map(), rev = cwd => `${state.get('global') || 0}-${state.get(cwd) || 0}`;
    await page.route('**/api/**', route => {
        const req = route.request(), url = new URL(req.url()), path = url.pathname;
        const cwd = url.searchParams.get('cwd'), scope = url.searchParams.get('scope');
        const reply = json => route.fulfill({ json });
        if (req.method() !== 'GET') {
            const body = req.postDataJSON(); writes.push(body);
            if (conflict || body.expectedRevision !== rev(body.cwd)) return route.fulfill({ status: 409, json: { error: 'conflict' } });
            const key = body.scope === 'global' ? 'global' : body.cwd;
            state.set(key, (state.get(key) || 0) + 1);
            return reply({ ok: true });
        }
        if (path.endsWith('/status')) return reply({ ok: true, nativeResources: true, projectRoots: ['/work'], defaultProject: home });
        if (path.endsWith('/projects')) return reply({ projects, hiddenProjects: ['/work/hidden'], roots: ['/work'] });
        if (path.endsWith('/sessions')) return reply({ sessions: [] });
        if (path.endsWith('/activity')) return reply({ runtimes: [], replyNotices: [] });
        if (path.endsWith('/settings/models')) return reply({ providers: [], models: [], preferences: {} });
        const snapshot = { cwd, scope, revision: rev(cwd), globalRevision: `base-${state.get('global') || 0}`, trust: { effective: cwd !== blocked || trusted } };
        const resources = names.map((name, i) => ({ id: `${scope}-${i}`, type: 'skills', path: `/skills/${name}/SKILL.md`, source: 'auto', scope: 'user', enabled: i !== 2 && !state.get('global'), override: 'inherit' }));
        if (path.endsWith('/settings/resources')) return reply({ skills: resources.map((r, i) => ({ name: names[i], filePath: r.path, description: ['检查接口文档与调用方式。', '整理版本变更与验证清单。', '前端样式与可访问性。'][i] })) });
        if (path.endsWith('/native/resources')) return reply({ ...snapshot, skillBatchLimit: 50, packages: [], resources });
        if (path.endsWith('/settings/mcp')) {
            const server = { name: 'company-tools', valid: true, enabled: false, exposure: 'deferred', transport: 'http', config: { description: '管理公司内部工单与流程。' } };
            const inherit = scope === 'project' && !independent;
            return reply({ ...snapshot, inherited: inherit ? [server] : [], servers: inherit ? [] : [server] });
        }
        return reply(path.includes('history') ? [] : {});
    });
    await page.routeWebSocket('**/api/pi/ws', () => errors.push('must not start a session'));
    const check = async () => {
        const bad = await page.evaluate(() => [...document.querySelectorAll('body,.workspace-settings-panel.active,.assignment-dialog,.assignment-body,.native-item-row,.mcp-saved,.mcp-item,.skill-tools')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => `${e.className}:${e.scrollWidth}/${e.clientWidth}`));
        assert.deepEqual(bad, []); assert.deepEqual(errors, []);
    };
    const shot = async part => { if (process.env.PI_ASSIGNMENT_SCREENSHOTS) await page.screenshot({ path: `/tmp/assign-${part}-${width}.png` }); };
    const dialog = page.locator('.assignment-dialog');
    const pick = name => dialog.getByRole('checkbox', { name });
    const review = () => dialog.getByText('预览更改').click();
    const save = () => dialog.getByText('确认保存').click();
    const done = () => dialog.getByText('完成', { exact: true }).click();
    try {
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => window.PiWorkspaceRoute.navigate('extensions'));
        await page.locator('.extensions-skill-shortcut').click();
        await page.locator('#skill-batch').waitFor(); await check(); await shot('skills');
        await page.evaluate(cwd => {
            window.PiNativeRuntime = { currentSession: () => ({ cwd, id:'fixture', runtimeId:'r1' }), context: () => ({ generation:1 }), resources: async () => ({ cwd, sessionId:'fixture', skills: ['api-review','frontend-design'].map(name => ({name,path:'/skills/'+name+'/SKILL.md'})) }) };
        }, home);
        await page.locator('#native-installed-refresh').click();
        await page.locator('#skill-inspect').click();
        await page.locator('#skill-diff').click();
        assert.equal(await page.locator('[data-skill-id]').count(), 2);
        assert.match(await page.locator('[data-skill-id="global-2"] .different').textContent(), /项目停用.*会话已加载/);
        await check(); await shot('compare');
        await page.locator('#skill-diff').click();
        await page.locator('#skill-state').selectOption('off'); assert.equal(await page.locator('[data-skill-id]').count(), 1);
        await page.locator('#skill-state').selectOption('all'); await page.locator('#skill-batch').click();
        await page.locator('.skill-check').first().check();
        await page.locator('#native-installed-search').fill('release'); await page.locator('.skill-check').check();
        await page.locator('#skill-assign').click();
        await dialog.getByText('查看现有设置').click();
        await dialog.locator('.assignment-current').last().waitFor();
        assert.equal(await dialog.locator('.assignment-current').filter({ hasText: '当前启用 2/2' }).count(), 3);
        assert.equal(await dialog.locator('input:checked').count(), 0);
        await pick('商城').check(); await pick('未信任').check();
        assert.equal(await pick('隐藏').count(), 0);
        trusted = false; // Preview must recheck trust, not rely on the previous inspection.
        await review(); await dialog.locator('.assignment-review').getByText('未信任，不能写入').waitFor(); assert.equal(await dialog.getByText('确认保存').isVisible(), false);
        await dialog.getByText('返回修改').click(); await pick('未信任').uncheck();
        assert.equal(await pick('未信任').isDisabled(), true);
        await dialog.getByRole('searchbox').fill('订单'); await pick('订单').check(); await dialog.getByRole('searchbox').fill('');
        await pick('同时把全局默认改为停用').check(); await check(); await shot('dialog');
        await review(); await dialog.getByText('确认保存').waitFor(); await check(); await shot('review');
        assert.deepEqual(writes, []); await save(); await done();
        assert.deepEqual(writes.map(r => [r.cwd, r.scope, r.state, r.resourceIds]), [[home, 'project', 'on', ['project-0', 'project-1']], [second, 'project', 'on', ['project-0', 'project-1']], [home, 'global', 'off', ['global-0', 'global-1']]]);
        await page.locator('.skill-projects:enabled').first().click(); await pick('商城').check(); await pick('订单').check(); conflict = true;
        await review(); await save(); await dialog.getByText('未执行').waitFor(); await done(); conflict = false; assert.equal(writes.length, 4);
        await page.locator('#extensions-nav [data-extensions-tab=mcp]').click();
        await page.locator('.mcp-saved').getByText('分配项目').waitFor(); await check(); await shot('mcp');
        independent = true;
        await page.locator('.mcp-saved').getByText('分配项目').click(); await pick('商城').check(); await review();
        await dialog.getByText('同名独立配置或配置无效').waitFor(); await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' });
        assert.equal(writes.length, 4); independent = false;
        await page.locator('.mcp-saved').getByText('分配项目').click(); await pick('订单').check(); await review(); await save(); await done();
        assert.deepEqual(writes.at(-1), { cwd: second, scope: 'project', name: 'company-tools', action: 'upsert', config: { enabled: true }, expectedRevision: '1-1', confirmed: true });
        await page.locator('.mcp-scope select').selectOption('project');
        await page.locator('.mcp-saved').getByText('跟随全局', { exact: true }).waitFor();
        assert.equal(await page.locator('.mcp-saved .mcp-button-danger').count(), 0);
        await page.locator('.mcp-saved').getByRole('button', { name: '启用', exact: true }).click();
        await page.locator('.mcp-status').filter({ hasText: '已保存' }).waitFor();
        assert.deepEqual(writes.at(-1).config, { enabled: true }); assert.equal(writes.length, 6);
        await check(); console.log('PASS assignment', width);
    } catch (e) { console.log(errors, await page.locator('body').innerText().then(s => s.slice(-850))); throw e; }
    finally { await ctx.close(); }
}
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true });
    try { for (const [width, theme] of [[1440, 'light'], [393, 'mint'], [320, 'dark']]) await run(browser, width, theme); }
    finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
