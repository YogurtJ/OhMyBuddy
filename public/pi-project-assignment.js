// One explicit, reviewed plan across native project files. No persistent second inventory.
(() => {
    const { node, button, select, label } = window.PiNativeUI;
    const t = (zh, en) => window.PiI18n?.locale === 'en' ? en : zh;
    const limit = 20;
    const basename = cwd => cwd.split(/[\\/]/).filter(Boolean).at(-1) || cwd;
    const stateName = state => ({ on: t('启用', 'Enable'), off: t('停用', 'Disable'), inherit: t('恢复继承', 'Inherit') })[state];
    let current;
    function close(owner) { if (current && (!owner || current.owner === owner)) current.dismiss(false); }
    for (const event of ['workspace:access-locked', 'workspace:settings-closed']) window.addEventListener(event, () => close());

    // Bind project resource IDs by exact file path: a native project delta can change
    // the reported scope/source (and thus ID). Never match a display name.
    function matchSkills(snapshot, items) {
        const byPath = new Map();
        for (const r of snapshot.resources) if (r.type === 'skills') byPath.set(r.path, byPath.has(r.path) ? null : r);
        return items.map(item => {
            const resource = byPath.get(item.path);
            if (!resource) throw Error('missing');
            return resource;
        });
    }
    function changeFor(snapshot, items, state, mcp) {
        if (!mcp) {
            const resources = matchSkills(snapshot, items);
            const selected = resources.filter(r => state === 'inherit' ? r.override !== 'inherit'
                : snapshot.scope === 'global' ? r.enabled !== (state === 'on') : r.override !== state || r.enabled !== (state === 'on'));
            return selected.length ? { resourceIds: selected.map(r => r.id), state } : null;
        }
        const name = items[0].name, server = snapshot.servers.find(s => s.name === name);
        if (snapshot.scope === 'global') {
            if (!server?.valid) throw Error('missing');
            return server.enabled === (state === 'on') ? null : { name, action: 'patch', patch: { enabled: state === 'on' } };
        }
        if (server && (!server.valid || !server.override)) throw Error('independent');
        if (!server && !snapshot.inherited?.some(s => s.name === name)) throw Error('missing');
        if (state === 'inherit') {
            if (server?.config.enabled === undefined) return null;
            if (Object.keys(server.config).length === 1) return { name, action: 'remove' };
            return { name, action: 'patch', patch: { enabled: null } };
        }
        if (server?.config.enabled === (state === 'on')) return null;
        return { name, action: 'upsert', config: { enabled: state === 'on' } };
    }

    function assignmentError(error) {
        if (error.message === 'trust') return t('未信任，不能写入', 'Untrusted · read-only');
        if (error.message === 'independent') return t('同名独立配置或配置无效', 'Independent or invalid entry');
        return t('配置变化或无法核对，请刷新', 'Changed or unavailable · refresh');
    }
    function currentState(snapshot, items, mcp) {
        const rows = mcp ? [...snapshot.servers, ...(snapshot.inherited || [])].filter(s => s.name === items[0].name) : matchSkills(snapshot, items);
        const enabled = rows.filter(r => r.enabled).length;
        const explicit = rows.filter(r => mcp ? r.config?.enabled !== undefined : r.override !== 'inherit').length;
        if (items.length > 1) return t(`当前启用 ${enabled}/${items.length}，单独设置 ${explicit} 项`, `${enabled}/${items.length} enabled, ${explicit} overridden`);
        const origin = explicit ? t('单独设置', 'Override') : t('跟随默认', 'Default');
        return origin + ' · ' + (enabled ? t('已启用', 'Enabled') : t('已停用', 'Disabled'));
    }
    // Recent projects without a session need server-side resolution, just as in the sidebar.
    function projectsUrl() {
        try {
            const recent = JSON.parse(localStorage.getItem('pi.web.recentProjects') || '[]');
            const paths = recent.map(r => r?.cwd).filter(path => typeof path === 'string' && path.length <= 4096).slice(0, 64);
            const query = encodeURIComponent(JSON.stringify(paths));
            if (paths.length && query.length < 12000) return `/api/pi/projects?recent=${query}`;
        } catch { /* The regular inventory is still usable. */ }
        return '/api/pi/projects';
    }
    function open({ owner, apiFetch, snapshot, items, currentCwd, active, refresh }) {
        if (current || !active() || !items.length || snapshot.scope !== 'global' || !snapshot.globalRevision) return;
        const mcp = owner === 'mcp';
        const endpoint = mcp ? '/api/pi/settings/mcp' : '/api/pi/settings/native/resources';
        const selected = new Set(), projects = new Map(), checked = new Map(), unavailable = new Set();
        let writing = false, attempted = false, plan = null, inspecting = false;
        const dialog = node('dialog', undefined, { class: 'assignment-dialog', 'aria-labelledby': 'assignment-heading' });
        const live = () => {
            if (dialog.open && !active()) dismiss(false);
            return dialog.open;
        };
        function dismiss(reload = true) {
            if (current?.dialog !== dialog) return;
            current = null; dialog.close(); dialog.remove();
            if (reload && attempted && active()) refresh();
        }
        current = { dialog, owner, dismiss };
        dialog.addEventListener('cancel', event => { event.preventDefault(); if (!writing) dismiss(); });
        const head = node('header'), title = node('h2', t('分配项目', 'Assign projects'), { id: 'assignment-heading' });
        const subject = node('div', undefined, { class: 'assignment-subject' });
        if (items.length === 1) subject.append(node('strong', items[0].name));
        else {
            const details = node('details');
            details.append(node('summary', t(`已选 ${items.length} 个技能`, `${items.length} skills selected`)));
            for (const item of items) details.append(node('strong', item.name), node('small', item.path));
            subject.append(details);
        }
        const enabled = items.filter(i => i.enabled).length;
        subject.append(node('span', enabled === 0 ? t('当前默认停用', 'Currently off by default') : enabled === items.length ? t('当前默认启用', 'Currently on by default') : t(`${enabled} 个默认启用`, `${enabled} on by default`)));
        head.append(title, subject);
        const body = node('div', undefined, { class: 'assignment-body' });
        const choices = [['on', t('在所选项目启用', 'Enable in selected projects')], ['off', t('在所选项目停用', 'Disable in selected projects')], ['inherit', t('移除所选项目的启停设置', 'Reset selected projects to inherited state')]];
        if (items.length > 1) choices.push(['global-off', t('只改全局默认：停用', 'Change global default only: off')], ['global-on', t('只改全局默认：启用', 'Change global default only: on')]);
        const mode = select(choices, 'on');
        const defaults = node('input', undefined, { type: 'checkbox' });
        const defaultRow = label(t('同时把全局默认改为停用', 'Also turn off the global default'), defaults);
        defaultRow.className = 'assignment-default'; defaultRow.prepend(defaults);
        const hint = node('p'), picker = node('section'), toolbar = node('div', undefined, { class: 'assignment-tools' });
        const search = node('input', undefined, { type: 'search', placeholder: t('搜索项目名称或路径', 'Search project or path'), 'aria-label': t('搜索项目', 'Search projects') });
        const count = node('span'), list = node('div', undefined, { class: 'assignment-list' });
        const inspect = button(t('查看现有设置', 'Check settings'), '', () => void inspectProjects());
        inspect.className = 'assignment-inspect'; inspect.hidden = true;
        toolbar.append(search, count); picker.append(toolbar, inspect, list);
        const form = node('section'); form.append(label(t('如何应用', 'Apply to'), mode), defaultRow, hint, picker);
        const review = node('section', undefined, { class: 'assignment-review' });
        const message = node('p', '', { role: 'status' });
        const footer = node('footer'), cancel = button(t('取消', 'Cancel'), '', () => dismiss());
        const back = button(t('返回修改', 'Back'), '', () => { plan = null; showForm(); renderList(); });
        const next = button(t('预览更改', 'Review changes'), '', () => void preview());
        const save = button(t('确认保存', 'Confirm and save'), '', () => void apply());
        next.className = save.className = 'assignment-primary';
        footer.append(cancel, back, next, save); body.append(form, review); dialog.append(head, body, message, footer);
        document.body.append(dialog); dialog.showModal();
        const globalOnly = () => mode.value.startsWith('global-');
        const changeDefault = () => mode.value === 'on' && enabled > 0 && defaults.checked;
        function update() {
            picker.hidden = globalOnly(); defaultRow.hidden = mode.value !== 'on' || !enabled;
            hint.textContent = changeDefault()
                ? t('所选项目启用，其他跟随全局的项目和新项目停用。已有的项目单独设置不变。', 'Enable here and disable by default for other and new projects. Existing overrides elsewhere stay in place.')
                : globalOnly() ? t('影响新项目和跟随全局的项目。项目单独设置不变。', 'Affects new and inheriting projects. Existing overrides stay in place.')
                : mode.value === 'on' && enabled ? t('只想给部分项目用？请勾选上方选项，否则其他项目仍可默认启用。', 'For selected projects only, check the option above. Otherwise enabled defaults still apply elsewhere.')
                : t('只修改所选项目。未选项目和全局默认保持不变。', 'Only selected projects change. Other projects and global defaults stay as they are.');
            count.textContent = t(`已选 ${selected.size}/${limit}`, `${selected.size}/${limit} selected`);
            next.disabled = inspecting || (!globalOnly() && !selected.size);
            for (const box of list.querySelectorAll('input')) box.disabled = !box.checked && (unavailable.has(box.value) || selected.size >= limit);
        }
        function showForm() {
            title.textContent = t('分配项目', 'Assign projects'); form.hidden = next.hidden = false;
            review.hidden = back.hidden = save.hidden = true; message.textContent = ''; body.scrollTop = 0; update();
        }
        function matches() {
            const query = search.value.trim().toLowerCase();
            return [...projects].filter(([cwd, name]) => `${name} ${cwd}`.toLowerCase().includes(query));
        }
        // Never fan out a scan on opening the dialog. Users can inspect the next
        // bounded group or narrow the list first. Preview always re-reads independently.
        async function inspectProjects() {
            if (inspecting || !live() || form.hidden) return;
            const group = matches().filter(([cwd]) => !checked.has(cwd)).slice(0, limit);
            inspecting = search.disabled = mode.disabled = inspect.disabled = true;
            update();
            for (const [cwd] of group) {
                if (!live()) return;
                inspect.textContent = t(`正在核对：${projects.get(cwd)}`, `Checking: ${projects.get(cwd)}`);
                try {
                    const snap = await read(cwd, 'project');
                    if (mcp) changeFor(snap, items, 'on', true); // reject independent and invalid entries
                    checked.set(cwd, currentState(snap, items, mcp));
                } catch (error) { unavailable.add(cwd); checked.set(cwd, assignmentError(error)); }
            }
            if (!live()) return;
            inspecting = search.disabled = mode.disabled = inspect.disabled = false;
            renderList();
        }
        function renderList() {
            list.replaceChildren();
            const rows = matches();
            const pending = rows.filter(([cwd]) => !checked.has(cwd)).length;
            inspect.hidden = pending === 0;
            inspect.textContent = pending > limit || pending < rows.length
                ? t(`再核对 ${Math.min(limit, pending)} 个项目`, `Check ${Math.min(limit, pending)} more projects`)
                : t('查看现有设置', 'Check settings');
            for (const [cwd, name] of rows) {
                const box = node('input', undefined, { type: 'checkbox', value: cwd }); box.checked = selected.has(cwd);
                box.addEventListener('change', () => { if (box.checked) selected.add(cwd); else selected.delete(cwd); update(); });
                const row = node('label'), text = node('span');
                text.append(node('strong', name), node('small', cwd));
                if (checked.has(cwd)) text.append(node('small', checked.get(cwd), { class: 'assignment-current' }));
                row.append(box, text); list.append(row);
            }
            if (!list.childElementCount) list.append(node('p', search.value.trim() ? t('没有匹配项目', 'No matching projects') : t('请先在工作台打开一个项目。', 'Open a project in the workbench first.')));
            update();
        }
        mode.onchange = defaults.onchange = update; search.oninput = renderList; showForm();
        list.append(node('p', t('正在读取项目…', 'Loading projects…')));
        const cwd = currentCwd();
        if (cwd) projects.set(cwd, basename(cwd));
        apiFetch(projectsUrl()).then(data => {
            if (!live()) return;
            const hidden = new Set([...(data.hiddenProjects || []), ...(data.archives?.projects || [])]);
            for (const p of [...(data.projectAliases || []), ...data.projects]) if (p.cwd && (p.cwd === cwd || (!hidden.has(p.cwd) && !p.standalone))) projects.set(p.cwd, p.name || basename(p.cwd));
            renderList();
        }).catch(() => { if (live()) list.replaceChildren(node('p', t('无法读取项目列表，请关闭后重试。', 'Could not load projects. Close and reopen to retry.'))); });

        async function read(cwd, scope) {
            const snap = await apiFetch(`${endpoint}?cwd=${encodeURIComponent(cwd)}&scope=${scope}`);
            if (!live() || snap?.scope !== scope || snap.cwd !== cwd || !snap.revision || snap.globalRevision !== snapshot.globalRevision) throw Error('changed');
            if (scope === 'project' && !snap.trust?.effective) throw Error('trust');
            return snap;
        }
        async function preview() {
            if (next.disabled || next.hidden || !live()) return;
            next.hidden = form.hidden = true; review.hidden = false; review.replaceChildren();
            title.textContent = t('核对更改', 'Review changes'); body.scrollTop = 0;
            const targets = globalOnly() ? [] : [...selected].map(cwd => ({ cwd, scope: 'project', state: mode.value }));
            // Apply the global change last. A failed project must not disable defaults for everyone.
            if (changeDefault() || globalOnly()) targets.push({ cwd: snapshot.cwd, scope: 'global', state: changeDefault() ? 'off' : mode.value.slice(7) });
            review.append(node('p', mode.value === 'on' && enabled && !changeDefault()
                ? t('全局默认不变，其他项目仍可能启用。', 'Global defaults stay unchanged. Other projects may still be enabled.') : hint.textContent));
            let failed = false;
            for (const target of targets) {
                const { cwd, scope, state } = target;
                const row = node('div'), status = node('span'); target.status = status;
                row.append(node('strong', scope === 'global' ? t('全局默认', 'Global default') : projects.get(cwd)), status);
                if (scope === 'project') row.append(node('small', cwd));
                review.append(row); status.textContent = t('核对中…', 'Checking…');
                try {
                    const snap = await read(cwd, scope);
                    if (!live()) return;
                    if (scope === 'global' && snap.revision !== snapshot.revision) throw Error('changed');
                    target.revision = snap.revision; target.change = changeFor(snap, items, state, mcp);
                    if (scope === 'project') {
                        unavailable.delete(cwd);
                        checked.set(cwd, currentState(snap, items, mcp));
                        row.append(node('small', checked.get(cwd), { class: 'assignment-current' }));
                    }
                    status.textContent = !target.change ? t('无需修改', 'No change') : stateName(state) + (items.length > 1 ? ` · ${target.change.resourceIds.length}` : '');
                } catch (error) {
                    if (!live()) return;
                    failed = true; status.className = 'assignment-error';
                    status.textContent = assignmentError(error);
                    if (scope === 'project') { unavailable.add(cwd); checked.set(cwd, status.textContent); }
                }
            }
            plan = targets.filter(target => target.change);
            const file = mcp ? '.pi/mcp.json' : '.pi/settings.json';
            if (!globalOnly()) review.append(node('p', t(`项目设置将写入 ${file}，可能随 Git 提交。`, `Project settings go in ${file} and may be committed to Git.`)));
            review.append(node('p', mcp ? t('只改启停，不复制连接或凭据。启用后，新实例可能启动本地程序或连接网络。', 'Changes availability only. No connection or credentials copied. New runtimes may run programs or connect to a network.') : t('请确认技能来源可信。停用后重新加载，该技能的名称和描述不再由技能列表注入。', 'Use trusted skills only. After reload, disabled skills no longer add their names or descriptions to the skill list.')));
            message.textContent = failed ? t('未写入。请返回取消有问题的项目，或关闭后核对配置。', 'Nothing written. Go back to deselect blocked projects or close to check settings.') : plan.length ? t(`将依次保存 ${plan.length} 处，遇错停止，不回滚。`, `${plan.length} saves in order. Stops on error, without rollback.`) : t('所选配置已符合要求。', 'Already configured.');
            back.hidden = false; save.hidden = failed || !plan.length;
            (save.hidden ? back : save).focus();
        }
        async function apply() {
            if (!live() || writing || save.hidden || !plan?.length) return;
            writing = true; save.hidden = back.hidden = true; cancel.disabled = true;
            for (const line of review.querySelectorAll('.assignment-current, p')) line.remove();
            message.textContent = t('正在保存，请保持页面打开…', 'Saving. Keep this page open…');
            let done = 0;
            for (const target of plan) {
                if (!live()) break;
                const { cwd, scope, change, status } = target;
                try {
                    status.textContent = t('保存中…', 'Saving…');
                    // A write to the current project changes its combined revision. Rebind
                    // only the global write, and only while its reviewed global file matches.
                    let expectedRevision = target.revision;
                    if (scope === 'global' && plan.some(p => p.scope === 'project' && p.cwd === cwd)) {
                        const fresh = await read(cwd, scope);
                        if (!live()) break;
                        if (JSON.stringify(changeFor(fresh, items, target.state, mcp)) !== JSON.stringify(change)) throw Error('changed');
                        expectedRevision = fresh.revision;
                    }
                    attempted = true;
                    const result = await apiFetch(`${endpoint}?cwd=${encodeURIComponent(cwd)}&scope=${scope}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cwd, scope, ...change, confirmed: true, expectedRevision }) });
                    if (!result?.ok) throw Error('unknown');
                    status.textContent = stateName(target.state) + ' · ' + t('已保存', 'Saved'); done++;
                } catch {
                    status.textContent = t('未确认，请核对', 'Unconfirmed · check'); status.className = 'assignment-error';
                    for (const pending of plan.slice(done + 1)) pending.status.textContent = t('未执行', 'Not attempted');
                    break;
                }
            }
            writing = false; const finished = done === plan.length;
            if (!live()) return;
            title.textContent = finished ? t('保存完成', 'Changes saved') : t('保存已停止', 'Saving stopped');
            subject.querySelector('span').hidden = true;
            message.textContent = finished ? t('已保存。已有会话请在空闲时重新加载资源或重开运行实例。', 'Saved. Reload resources when idle or reopen the runtime.') : t(`已确认 ${done}/${plan.length} 处。已停止，请刷新核对，不要重复提交。`, `${done}/${plan.length} confirmed. Stopped. Refresh and verify before trying again.`);
            cancel.disabled = false; cancel.textContent = t('完成', 'Done'); cancel.focus();
        }
    }
    window.PiProjectAssignment = { open, close };
})();
