(() => {
    // Display metadata only. Every write uses the revision shown to the owner and is submitted once.
    const t = globalThis.PiI18n?.t || ((text, ...values) => text.replace(/\{(\d+)\}/g, (_, i) => values[i] ?? `{${i}}`));
    const el = (tag, cls, text) => { const node = document.createElement(tag); if (cls) node.className = cls; if (text != null) node.textContent = text; return node; };
    const btn = (text, cls = 'pi-bot-chip') => { const node = el('button', cls, text); node.type = 'button'; return node; };
    const icon = (name, style = 'fa-solid') => { const node = el('i', `${style} ${name}`); node.setAttribute('aria-hidden', 'true'); return node; };
    const body = value => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
    const baseUrl = bot => `/api/pi/bots/${encodeURIComponent(bot.id)}`;
    const filters = new Map();
    const stateFor = id => { if (!filters.has(id)) filters.set(id, { group: '*', search: '', closed: new Set() }); return filters.get(id); };
    const groupSelect = (bot, selected = '') => {
        const select = el('select'); select.append(new Option(t('未分组'), ''), ...(bot.groups || []).map(group => new Option(group.name, group.id))); select.value = selected; return select;
    };
    const wrapSelect = (select, extra = '') => {
        const wrap = el('span', `pi-bot-select-wrap${extra ? ` ${extra}` : ''}`);
        wrap.append(select, icon('fa-chevron-down'));
        return wrap;
    };
    function revealCreated(profileId, topic) {
        if (!topic) return;
        const state = stateFor(profileId), group = topic.groupId || '';
        state.closed.delete(group);
        if (state.group !== '*') state.group = group;
        if (!`${topic.title} ${topic.focus || ''}`.toLocaleLowerCase().includes(state.search.trim().toLocaleLowerCase())) state.search = '';
    }
    const groupName = (bot, id) => bot.groups?.find(group => group.id === id)?.name || t('未分组');
    function problem(error) {
        const code = error?.code || '';
        if (code === 'BOT_TOPIC_GROUP_EXISTS') return t('已有同名分组，请换一个名称。');
        if (code === 'BOT_TOPIC_GROUP_LIMIT') return t('分组已到上限（50 个）。');
        if (code === 'BOT_TOPIC_GROUP_NOT_FOUND') return t('所选分组已删除，请重新选择分组。');
        if (code === 'BOT_TOPIC_LIMIT') return t('话题已到上限，请先整理已有话题再恢复。');
        if (code === 'BOT_TOPIC_TRASH_LIMIT') return t('回收站已满，请先彻底删除不需要的话题。');
        if (/SCHEDULE/.test(code)) return t('还有定时任务发到这个话题。先在“定时”页调整或取消它，再继续。');
        if (/MEDIA/.test(code)) return t('这个话题还有进行中或结果待核实的媒体任务，请先在媒体卡片中处理。');
        if (/LEARNING/.test(code)) return t('伙伴正在整理学到的内容，等它结束后再试。');
        if (/BUSY|PENDING|QUEUE|ACTIVE|ROTATING|RECOVERY|DEFERRED/.test(code)) return t('这个话题还在忙或有未完成的任务，请先处理后再试。');
        if (/DELETING/.test(code)) return t('这个话题已开始彻底删除，不能恢复；可以继续完成删除。');
        return error?.message || t('保存失败');
    }
    function field(label, control, hint) {
        const node = el('label', 'pi-bot-sheet-field'); node.append(el('span', 'pi-bot-sheet-label', label), control);
        if (hint) node.append(el('span', 'pi-bot-sheet-hint', hint)); return node;
    }
    function searchBox(value, changed) {
        const wrap = el('div', 'pi-bot-topic-search'), input = el('input'); input.type = 'search'; input.value = value;
        input.placeholder = t('搜索话题'); input.setAttribute('aria-label', t('搜索话题'));
        const clear = btn('', 'pi-bot-topic-search-clear'); clear.append(icon('fa-xmark')); clear.setAttribute('aria-label', t('清除搜索')); clear.hidden = !value;
        input.addEventListener('input', () => { clear.hidden = !input.value; changed(input.value); });
        clear.addEventListener('click', () => { input.value = ''; clear.hidden = true; changed(''); input.focus(); });
        wrap.append(icon('fa-magnifying-glass'), input, clear); return { wrap, input };
    }
    const visibleTopics = bot => (bot?.windows || []).filter(item => item.kind === 'topic' && item.generation !== null && !item.archivedAt && !item.trashedAt);

    function list({ bot, topicItem, creating, create, manage }) {
        const state = stateFor(bot.id), root = el('section', 'pi-bot-topic-list');
        const topics = visibleTopics(bot);
        const heading = el('div', 'pi-bot-section-row'), label = el('p', 'pi-bot-section', t('话题')), actions = el('div', 'pi-bot-topic-heading-actions');
        label.append(el('span', 'pi-bot-topic-total', String(topics.length)));
        const more = btn('', 'pi-bot-topic-manage'), add = btn('', 'pi-bot-topic-add');
        more.dataset.botAction = 'topic-manager-control'; more.title = t('整理话题'); more.setAttribute('aria-label', more.title); more.append(icon('fa-folder-tree'), el('span', null, t('整理'))); more.addEventListener('click', () => manage('move'));
        add.dataset.botAction = 'topic-create-control'; add.title = t('新话题'); add.setAttribute('aria-label', add.title); add.disabled = creating; add.append(creating ? el('span', 'pi-spinner') : icon('fa-plus')); add.addEventListener('click', create);
        actions.append(more, add); heading.append(label, actions); root.append(heading);
        if (state.group !== '*' && state.group !== '' && !(bot.groups || []).some(group => group.id === state.group)) state.group = '*';
        const controls = el('div', 'pi-bot-topic-filters'), search = searchBox(state.search, value => { state.search = value; paint(); });
        search.input.dataset.botAction = 'topic-search'; controls.append(search.wrap);
        if (bot.groups?.length) {
            const select = groupSelect(bot, state.group); select.prepend(new Option(t('全部'), '*')); select.value = state.group;
            select.dataset.botAction = 'topic-filter'; select.setAttribute('aria-label', t('筛选话题分组'));
            select.addEventListener('change', () => { state.group = select.value; paint(); }); controls.append(wrapSelect(select, 'pi-bot-topic-filter-wrap'));
        }
        if (topics.length || bot.groups?.length || state.search) root.append(controls);
        const rows = el('div', 'pi-bot-topic-results'); root.append(rows);
        function paint() {
            rows.replaceChildren(); const query = state.search.trim().toLocaleLowerCase();
            const selected = topics.filter(topic => (state.group === '*' || (topic.groupId || '') === state.group)
                && (!query || `${topic.title} ${topic.focus}`.toLocaleLowerCase().includes(query)));
            if (!selected.length) { rows.append(el('p', 'pi-bot-topic-empty', topics.length ? t('没有匹配的话题') : t('想专心聊某件事时，可以单独开一个话题。'))); return; }
            if (state.group !== '*' || !bot.groups?.length) { rows.append(...selected.map(topicItem)); return; }
            for (const group of [...bot.groups, { id: '', name: t('未分组') }]) {
                const items = selected.filter(topic => (topic.groupId || '') === group.id); if (!items.length) continue;
                const section = el('details', 'pi-bot-topic-group'); section.open = !state.closed.has(group.id) || Boolean(query);
                const summary = el('summary'); summary.dataset.botAction = 'topic-group'; summary.dataset.windowId = group.id || 'ungrouped';
                const mark = el('span', 'pi-bot-topic-group-mark'); mark.setAttribute('aria-hidden', 'true');
                if (group.id) {
                    const closedIcon = icon('fa-folder', 'fa-regular'); closedIcon.classList.add('pi-bot-topic-folder-closed');
                    const openIcon = icon('fa-folder-open', 'fa-regular'); openIcon.classList.add('pi-bot-topic-folder-open');
                    mark.append(closedIcon, openIcon);
                } else mark.append(icon('fa-inbox'));
                summary.append(mark, el('span', null, group.name), el('small', null, String(items.length)));
                const children = el('div', 'pi-bot-topic-children'); children.append(...items.map(topicItem));
                section.append(summary, children);
                section.addEventListener('toggle', () => { if (!query) { if (section.open) state.closed.delete(group.id); else state.closed.add(group.id); } }); rows.append(section);
            }
        }
        paint(); return root;
    }

    // Inline topic-group picker inside the Bot composer bottom-left bar (beside "+").
    // Shown on every active topic chat, never on the main chat.
    function composerGroupPicker(host) {
        const composer = host?.composer;
        if (!composer) return null;
        const root = el('div', 'pi-bot-composer-group'); root.hidden = true;
        const trigger = btn('', 'pi-bot-composer-group-trigger'); trigger.dataset.botAction = 'composer-group';
        trigger.setAttribute('aria-haspopup', 'menu'); trigger.setAttribute('aria-expanded', 'false'); trigger.setAttribute('aria-controls', 'pi-bot-composer-group-menu');
        const triggerIcon = icon('fa-folder', 'fa-regular');
        const triggerLabel = el('span', 'pi-bot-composer-group-label', t('未分组'));
        const triggerCaret = icon('fa-chevron-down'); triggerCaret.classList.add('pi-bot-composer-group-caret');
        trigger.append(triggerIcon, triggerLabel, triggerCaret);
        const menu = el('div', 'pi-bot-composer-group-menu'); menu.id = 'pi-bot-composer-group-menu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', t('选择话题分组')); menu.hidden = true;
        root.append(trigger, menu);
        const anchor = composer.querySelector('.pi-composer-add');
        if (anchor) anchor.after(root); else composer.prepend(root);

        let openState = false, busy = false, creating = false, draftName = '', statusText = '', statusTone = '', lastKey = '';
        const currentTopic = () => {
            if (!host.active()) return null;
            const bot = host.bot(), win = host.window();
            if (!bot || !win || win.kind !== 'topic' || win.archivedAt || win.trashedAt || win.generation === null) return null;
            return { bot, win };
        };
        const setBusy = value => {
            busy = value;
            trigger.disabled = value;
            menu.querySelectorAll('button,input').forEach(node => { node.disabled = value || node.dataset.unavailable === 'true'; });
        };
        function close(restoreFocus = false) {
            if (!openState && menu.hidden) return;
            openState = false; creating = false; draftName = ''; statusText = ''; statusTone = '';
            menu.hidden = true; trigger.setAttribute('aria-expanded', 'false');
            if (restoreFocus && !root.hidden && trigger.isConnected) trigger.focus({ preventScroll: true });
        }
        function renderMenu() {
            const ctx = currentTopic();
            if (!ctx) { close(false); return; }
            const { bot, win } = ctx, currentGroupId = win.groupId && (bot.groups || []).some(g => g.id === win.groupId) ? win.groupId : '';
            const topics = visibleTopics(bot), countOf = id => topics.filter(item => (item.groupId || '') === id).length;
            menu.replaceChildren();
            const head = el('div', 'pi-bot-composer-group-head');
            const manage = btn(t('整理'), 'pi-bot-composer-group-manage');
            manage.addEventListener('click', () => { if (busy) return; close(false); host.onManage?.(); });
            head.append(el('span', null, t('话题分组')), manage);
            const items = el('div', 'pi-bot-composer-group-list');
            const entries = [{ id: '', name: t('未分组') }, ...(bot.groups || [])];
            for (const group of entries) {
                const chosen = currentGroupId === group.id;
                const option = btn('', 'pi-bot-composer-group-option');
                option.setAttribute('role', 'menuitemradio'); option.setAttribute('aria-checked', String(chosen));
                option.dataset.groupOption = group.id;
                const glyph = group.id ? icon('fa-folder', 'fa-regular') : icon('fa-inbox');
                const check = icon('fa-check'); check.classList.add('pi-bot-composer-group-check');
                option.append(glyph, el('span', null, group.name), el('small', null, String(countOf(group.id))), check);
                option.addEventListener('click', () => { void chooseGroup(group.id || null); });
                items.append(option);
            }
            const status = el('p', 'pi-bot-composer-group-status', statusText); status.setAttribute('role', 'status');
            if (statusTone) status.dataset.tone = statusTone;
            const foot = el('div', 'pi-bot-composer-group-footer');
            if (!creating) {
                const add = btn('', 'pi-bot-composer-group-new'); add.dataset.composerGroupNew = 'true';
                add.append(icon('fa-plus'), el('span', null, t('新建分组…')));
                add.addEventListener('click', () => {
                    if (busy) return;
                    creating = true; statusText = ''; statusTone = '';
                    renderMenu();
                    menu.querySelector('[data-composer-group-input]')?.focus();
                });
                foot.append(add);
            } else {
                const form = el('form', 'pi-bot-composer-group-create');
                const input = el('input'); input.type = 'text'; input.maxLength = 60; input.value = draftName;
                input.placeholder = t('新分组名称'); input.setAttribute('aria-label', t('新分组名称')); input.dataset.composerGroupInput = 'true';
                const submit = el('button', 'pi-bot-primary', t('创建')); submit.type = 'submit';
                const refreshSubmit = () => { submit.disabled = busy || !input.value.trim(); submit.dataset.unavailable = String(!input.value.trim()); };
                refreshSubmit();
                const cancel = btn('', 'pi-bot-composer-group-cancel'); cancel.append(icon('fa-xmark')); cancel.setAttribute('aria-label', t('取消')); cancel.title = t('取消');
                input.addEventListener('input', () => { draftName = input.value; statusText = ''; statusTone = ''; status.textContent = ''; delete status.dataset.tone; refreshSubmit(); });
                cancel.addEventListener('click', () => { if (busy) return; creating = false; draftName = ''; statusText = ''; statusTone = ''; renderMenu(); menu.querySelector('[data-composer-group-new]')?.focus(); });
                form.addEventListener('submit', event => { event.preventDefault(); if (!submit.disabled) void createAndAssign(input.value.trim()); });
                form.append(input, submit, cancel);
                foot.append(form);
            }
            menu.append(head, items, status, foot);
            if (busy) setBusy(true);
        }
        async function chooseGroup(groupId) {
            if (busy) return;
            const ctx = currentTopic(); if (!ctx) { close(false); return; }
            const { bot, win } = ctx;
            if ((win.groupId || null) === (groupId || null)) { close(true); return; }
            const targetKey = host.key(), profileId = bot.id, windowId = win.id, expectedRevision = bot.windowsRevision;
            const sameTarget = () => host.active() && host.key() === targetKey;
            setBusy(true); statusText = ''; statusTone = '';
            try {
                const result = await host.api(`${baseUrl(bot)}/windows/${encodeURIComponent(windowId)}`, {
                    method: 'PATCH', ...body({ expectedRevision, groupId })
                });
                if (!sameTarget()) return;
                await host.onChanged?.(result.window || { ...win, groupId });
                if (!sameTarget()) return;
                close(true);
            } catch (error) {
                if (!sameTarget()) return;
                if ((error.status === 409 && !error.code) || error.code === 'BOT_TOPIC_GROUP_NOT_FOUND') {
                    try { await host.latest(); } catch {}
                    if (!sameTarget()) return;
                    statusText = error.code === 'BOT_TOPIC_GROUP_NOT_FOUND' ? t('所选分组已删除，请重新选择分组。') : t('话题列表刚刚有变化，请检查后重新确认。');
                    statusTone = 'warn';
                } else { statusText = problem(error); statusTone = 'error'; }
                setBusy(false);
                if (openState) renderMenu();
                return;
            } finally { setBusy(false); }
        }
        async function createAndAssign(name) {
            if (busy || !name) return;
            const ctx = currentTopic(); if (!ctx) { close(false); return; }
            const { bot, win } = ctx;
            const targetKey = host.key(), expectedRevision = bot.windowsRevision;
            const sameTarget = () => host.active() && host.key() === targetKey;
            setBusy(true); statusText = ''; statusTone = '';
            try {
                const result = await host.api(`${baseUrl(bot)}/topic-groups`, {
                    method: 'POST', ...body({ expectedRevision, name, windowIds: [win.id] })
                });
                if (!sameTarget()) return;
                creating = false; draftName = '';
                await host.onChanged?.({ ...win, groupId: result.group?.id || null });
                if (!sameTarget()) return;
                close(true);
            } catch (error) {
                if (!sameTarget()) return;
                if (error.status === 409 && !error.code) {
                    try { await host.latest(); } catch {}
                    if (!sameTarget()) return;
                    statusText = t('话题列表刚刚有变化，请检查后重新确认。'); statusTone = 'warn';
                } else { statusText = problem(error); statusTone = 'error'; }
                setBusy(false);
                if (openState) { renderMenu(); menu.querySelector('[data-composer-group-input]')?.focus(); }
                return;
            } finally { setBusy(false); }
        }
        function openMenu() {
            if (busy || !currentTopic()) return;
            openState = true; creating = false; draftName = ''; statusText = ''; statusTone = '';
            renderMenu();
            menu.hidden = false; trigger.setAttribute('aria-expanded', 'true');
            (menu.querySelector('[aria-checked="true"]') || menu.querySelector('.pi-bot-composer-group-option'))?.focus({ preventScroll: true });
        }
        trigger.addEventListener('click', () => { if (!busy) openState ? close(true) : openMenu(); });
        trigger.addEventListener('keydown', event => {
            if (!event.isComposing && ['ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); if (!openState) openMenu(); }
        });
        menu.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !event.isComposing) {
                event.preventDefault(); event.stopPropagation();
                if (busy) return;
                if (creating) { creating = false; draftName = ''; statusText = ''; statusTone = ''; renderMenu(); menu.querySelector('[data-composer-group-new]')?.focus(); }
                else close(true);
                return;
            }
            if (event.target.matches('input') || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
            const choices = [...menu.querySelectorAll('.pi-bot-composer-group-option:not(:disabled), .pi-bot-composer-group-new:not(:disabled)')];
            if (!choices.length) return;
            event.preventDefault();
            const index = choices.indexOf(document.activeElement);
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1
                : (index + (event.key === 'ArrowUp' ? -1 : 1) + choices.length) % choices.length;
            choices[next]?.focus();
        });
        document.addEventListener('pointerdown', event => { if (openState && !busy && !root.contains(event.target)) close(false); });
        function sync() {
            const key = host.key(), ctx = currentTopic();
            if (key !== lastKey) { lastKey = key; close(false); }
            if (!ctx) { root.hidden = true; close(false); return; }
            const { bot, win } = ctx;
            const matched = win.groupId ? (bot.groups || []).find(group => group.id === win.groupId) : null;
            const label = matched ? matched.name : t('未分组');
            root.hidden = false;
            trigger.classList.toggle('is-grouped', Boolean(matched));
            triggerIcon.className = matched ? 'fa-regular fa-folder' : 'fa-solid fa-inbox';
            triggerLabel.textContent = label;
            trigger.title = t('话题分组，当前：{0}', label);
            trigger.setAttribute('aria-label', trigger.title);
            if (openState && !busy && !creating) renderMenu();
        }
        return { element: root, sync, close };
    }

    let active = null;
    const liveTopics = bot => bot.windows.filter(item => item.kind === 'topic' && !item.trashedAt);
    const tile = (topic, extra = '') => {
        const plain = !topic?.emoji;
        const mark = el('span', `pi-bot-topic-tile${plain ? ' is-plain' : ''}${extra}`);
        if (topic?.emoji) mark.textContent = topic.emoji; else mark.append(icon('fa-hashtag'));
        return mark;
    };
    function blank(mark, title, text) {
        const node = el('div', 'pi-bot-topic-blank'); node.append(mark ? icon(mark) : el('span', 'pi-spinner'), el('strong', null, title));
        if (text) node.append(el('p', null, text)); return node;
    }
    function open(options, initial = 'move') {
        if (active?.busy) return; active?.sheet.close();
        const sheet = el('dialog', 'pi-bot-sheet pi-bot-topic-manager'); sheet.setAttribute('aria-labelledby', 'pi-bot-topic-manager-title');
        const wrap = el('div', 'pi-bot-sheet-form'), head = el('header', 'pi-bot-sheet-head');
        const headLead = el('div', 'pi-bot-topic-head-lead'), heading = el('div', 'pi-bot-topic-heading');
        const title = el('h2', null, t('整理话题')); title.id = 'pi-bot-topic-manager-title'; heading.append(title, el('p', null, options.bot.name));
        if (options.face) headLead.append(options.face());
        headLead.append(heading);
        const close = btn('', 'pi-bot-sheet-close'); close.append(icon('fa-xmark')); close.setAttribute('aria-label', t('关闭')); close.title = t('关闭');
        head.append(headLead, close);
        const tabs = el('nav', 'pi-bot-topic-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', t('话题整理方式'));
        const content = el('div', 'pi-bot-sheet-body'); content.id = 'pi-bot-topic-panel'; content.setAttribute('role', 'tabpanel');
        const footer = el('footer', 'pi-bot-sheet-foot'), actionArea = el('div', 'pi-bot-topic-footer-actions'), status = el('p', 'pi-bot-sheet-status'); status.setAttribute('role', 'status');
        footer.append(actionArea, status); wrap.append(head, tabs, content, footer); sheet.append(wrap); document.body.append(sheet);
        let bot = options.bot, view = initial, selected = new Set(), searchText = '', source = bot.windows.some(item => item.kind === 'topic' && !item.trashedAt && !item.groupId) ? '' : '*';
        let destinationId = '@', moveName = '', newName = '', editing = null, armed = null, trashData = null, trashLoading = false, trashError = null, trashSerial = 0;
        const drafts = new Map(), counts = {}, state = { sheet, busy: false }; active = state;
        const alive = () => sheet.open && active === state && options.current();
        const say = (text, error = false) => { status.textContent = text; status.dataset.tone = error ? 'error' : text === t('已保存') ? 'ok' : ''; };
        const latest = async () => { const fresh = await options.latest(); if (alive() && fresh) bot = fresh; };
        const lock = value => { state.busy = value; sheet.querySelectorAll('button,input,select').forEach(node => { node.disabled = value || node.dataset.unavailable === 'true'; }); };
        const invalidateTrash = () => { trashSerial++; trashData = null; trashLoading = false; trashError = null; };
        async function mutate(path, method, fields, done = () => {}) {
            if (state.busy || !alive()) return;
            const expectedRevision = view === 'trash' ? trashData?.windowsRevision : bot.windowsRevision; if (!expectedRevision) return;
            lock(true); say(t('正在保存…'));
            try {
                const result = await options.api(baseUrl(bot) + path, { method, ...body({ expectedRevision, ...fields }) });
                if (!alive()) return; await options.onSaved?.(result); if (!alive()) return;
                await latest(); if (!alive()) return; done(result); invalidateTrash(); paint();
                say(result.imageCleanupWarning ? t(result.imageCleanupWarning) : result.imageDeletionId ? t('话题已删除，图片已登记待核对；其他会话仍使用的图片会保留，可在附件管理中检查。') : t('已保存'), Boolean(result.imageCleanupWarning));
            } catch (error) {
                if (!alive()) return; try { await latest(); } catch {}
                if (!alive()) return; invalidateTrash(); paint();
                say(error.status === 409 && !error.code ? t('话题列表刚刚有变化，请检查后重新确认。') : problem(error), true);
            } finally { lock(false); }
        }
        function leave() { if (!state.busy) sheet.close(); }
        close.addEventListener('click', leave); sheet.addEventListener('cancel', event => { event.preventDefault(); leave(); });
        sheet.addEventListener('close', () => { trashSerial++; sheet.remove(); if (active === state) active = null; });
        function changeView(key) { if (view === key) return; view = key; armed = null; paint(); say(''); }
        for (const [key, text, mark, style] of [['move', t('移动话题'), 'fa-arrow-right-arrow-left', 'fa-solid'], ['groups', t('管理分组'), 'fa-folder', 'fa-regular'], ['trash', t('回收站'), 'fa-trash-can', 'fa-regular']]) {
            const tab = btn('', 'pi-bot-topic-tab'); tab.dataset.topicTab = key; tab.id = `pi-bot-topic-tab-${key}`; tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', content.id);
            counts[key] = el('small'); tab.append(icon(mark, style), el('span', null, text), counts[key]); tab.addEventListener('click', () => changeView(key));
            tab.addEventListener('keydown', event => {
                const keys = ['move', 'groups', 'trash'], index = keys.indexOf(view);
                const next = event.key === 'ArrowRight' ? (index + 1) % 3 : event.key === 'ArrowLeft' ? (index + 2) % 3 : event.key === 'Home' ? 0 : event.key === 'End' ? 2 : null;
                if (next === null) return; event.preventDefault(); changeView(keys[next]); tabs.children[next].focus();
            }); tabs.append(tab);
        }
        function makeStage() {
            const stageHead = el('div', 'pi-bot-topic-stage-head'), stageScroll = el('div', 'pi-bot-topic-stage-scroll');
            content.append(stageHead, stageScroll);
            return { stageHead, stageScroll };
        }
        function paint() {
            content.replaceChildren(); actionArea.replaceChildren(); footer.classList.remove('has-selection');
            sheet.dataset.topicView = view; content.dataset.topicView = view; content.setAttribute('aria-labelledby', `pi-bot-topic-tab-${view}`);
            tabs.querySelectorAll('button').forEach(tab => { const chosen = tab.dataset.topicTab === view; tab.setAttribute('aria-selected', String(chosen)); tab.tabIndex = chosen ? 0 : -1; });
            const trashTotal = trashData ? trashData.windows.length : bot.trashCount ?? 0;
            const groupTotal = bot.groups?.length || 0;
            for (const [key, value] of [['move', 0], ['groups', groupTotal], ['trash', trashTotal]]) { counts[key].textContent = value ? String(value) : ''; counts[key].hidden = !value; }
            if (view === 'groups') paintGroups(); else if (view === 'trash') paintTrash(); else paintMove();
            if (state.busy) lock(true);
        }
        function paintGroups() {
            const { stageHead, stageScroll } = makeStage();
            stageHead.append(el('p', 'pi-bot-topic-view-hint', t('分组只用来整理话题列表，不改变聊天方式。')));
            const createRow = el('div', 'pi-bot-topic-group-create'), name = el('input'); name.type = 'text'; name.maxLength = 60; name.placeholder = t('新分组名称'); name.setAttribute('aria-label', t('新分组名称')); name.value = newName; name.dataset.topicGroupName = 'true';
            const create = btn('', 'pi-bot-primary'); create.append(icon('fa-plus'), el('span', null, t('新建分组')));
            name.addEventListener('input', () => { newName = name.value; });
            const run = () => {
                const value = name.value.trim();
                if (!value) { name.focus(); return; }
                void mutate('/topic-groups', 'POST', { name: value }, () => { newName = ''; });
            };
            create.addEventListener('click', run);
            name.addEventListener('keydown', event => {
                if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
                event.preventDefault(); run();
            });
            createRow.append(name, create); stageHead.append(createRow);
            if (!bot.groups?.length) { stageScroll.append(blank('fa-folder-plus', t('还没有分组'), t('先起个名字，再把相关话题放在一起。'))); return; }
            const cards = el('div', 'pi-bot-topic-group-cards'); stageScroll.append(cards);
            for (const [position, group] of bot.groups.entries()) {
                const card = el('section', 'pi-bot-topic-group-card'); card.dataset.groupId = group.id;
                const row = el('div', 'pi-bot-topic-group-card-head'), mark = el('span', 'pi-bot-topic-tile is-group'); mark.append(icon('fa-folder', 'fa-regular'));
                const total = bot.windows.filter(topic => topic.kind === 'topic' && topic.groupId === group.id && !topic.trashedAt).length;
                if (editing === group.id) {
                    card.classList.add('is-editing');
                    const input = el('input'); input.type = 'text'; input.maxLength = 60; input.value = drafts.get(group.id) ?? group.name; input.dataset.groupRename = group.id; input.setAttribute('aria-label', t('分组名称'));
                    const save = btn(t('保存'), 'pi-bot-primary'), cancel = btn(t('取消')); save.setAttribute('aria-label', t('保存名称'));
                    const validity = () => { save.disabled = !input.value.trim() || input.value.trim() === group.name; save.dataset.unavailable = String(save.disabled); }; validity();
                    const done = () => { drafts.delete(group.id); editing = null; };
                    const submit = () => { if (!save.disabled) void mutate(`/topic-groups/${group.id}`, 'PATCH', { name: input.value.trim() }, done); };
                    input.addEventListener('input', () => { drafts.set(group.id, input.value); validity(); });
                    input.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); submit(); } else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); done(); paint(); } });
                    save.addEventListener('click', submit); cancel.addEventListener('click', () => { done(); paint(); });
                    row.append(mark, input, save, cancel); card.append(row); cards.append(card); continue;
                }
                const copy = el('div', 'pi-bot-topic-group-copy'); copy.append(el('strong', null, group.name), el('small', null, t('{0} 个话题', total)));
                const actions = el('div', 'pi-bot-topic-group-tools');
                const orderTools = el('div', 'pi-bot-topic-order-tools');
                const tool = (container, mark, label, disabled, run, extra = '') => {
                    const node = btn('', `pi-bot-topic-icon-button${extra}`); node.append(icon(mark)); node.title = label; node.setAttribute('aria-label', label);
                    node.disabled = disabled; node.dataset.unavailable = String(disabled); node.addEventListener('click', run); container.append(node); return node;
                };
                tool(actions, 'fa-pen', t('改名分组“{0}”', group.name), false, () => { editing = group.id; armed = null; if (!drafts.has(group.id)) drafts.set(group.id, group.name); paint(); const input = cardFor(group.id)?.querySelector('[data-group-rename]'); input?.focus(); input?.select(); });
                tool(orderTools, 'fa-arrow-up', t('{0}分组“{1}”', t('上移'), group.name), position === 0, () => { void mutate(`/topic-groups/${group.id}`, 'PATCH', { beforeGroupId: bot.groups[position - 1]?.id }); });
                tool(orderTools, 'fa-arrow-down', t('{0}分组“{1}”', t('下移'), group.name), position === bot.groups.length - 1, () => { void mutate(`/topic-groups/${group.id}`, 'PATCH', { beforeGroupId: bot.groups[position + 2]?.id || null }); });
                actions.append(orderTools);
                tool(actions, 'fa-trash-can', t('删除分组“{0}”', group.name), false, () => { armed = group.id; editing = null; paint(); cardFor(group.id)?.querySelector('[data-confirm-group-delete]')?.focus(); }, ' is-danger');
                row.append(mark, copy, actions); card.append(row);
                if (armed === group.id) {
                    card.classList.add('is-armed');
                    const confirm = el('div', 'pi-bot-topic-group-inline'); confirm.append(el('p', null, t('删除“{0}”分组？其中的话题会回到未分组，聊天不会删除。', group.name)));
                    const yes = btn(t('确认删除分组'), 'pi-bot-chip is-danger'), no = btn(t('取消')); yes.dataset.confirmGroupDelete = 'true';
                    yes.addEventListener('click', () => { void mutate(`/topic-groups/${group.id}`, 'DELETE', {}, () => { armed = null; drafts.delete(group.id); }); }); no.addEventListener('click', () => { armed = null; paint(); });
                    const buttons = el('div', 'pi-bot-topic-actions'); buttons.append(no, yes); confirm.append(buttons); card.append(confirm);
                }
                cards.append(card);
            }
        }
        function cardFor(id) { return [...content.querySelectorAll('[data-group-id]')].find(node => node.dataset.groupId === id); }
        function paintMove() {
            const { stageHead, stageScroll } = makeStage();
            const topics = liveTopics(bot), available = new Set(topics.map(item => item.id)); selected = new Set([...selected].filter(id => available.has(id)));
            if (source !== '*' && source !== '' && !bot.groups?.some(group => group.id === source)) source = '*';
            const toolbar = el('div', 'pi-bot-topic-organizer-tools'), search = searchBox(searchText, value => { searchText = value; paintRows(); });
            const scopes = el('div', 'pi-bot-topic-scopes'); scopes.setAttribute('role', 'group'); scopes.setAttribute('aria-label', t('查看分组'));
            const inGroup = id => topics.filter(topic => (topic.groupId || '') === id).length;
            for (const [id, text, total, mark, style] of [['*', t('全部'), topics.length, '', ''], ['', t('未分组'), inGroup(''), 'fa-inbox', 'fa-solid'], ...(bot.groups || []).map(group => [group.id, group.name, inGroup(group.id), 'fa-folder', 'fa-regular'])]) {
                const scope = btn('', 'pi-bot-topic-scope'); if (mark) scope.append(icon(mark, style)); scope.append(el('span', null, text), el('small', null, String(total)));
                scope.setAttribute('aria-pressed', String(source === id)); scope.dataset.topicSource = id; scope.title = text;
                scope.addEventListener('click', () => {
                    if (source === id) return; const left = scopes.scrollLeft; source = id; selected.clear(); paint();
                    const again = content.querySelector('.pi-bot-topic-scopes'); if (again) again.scrollLeft = left; again?.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
                }); scopes.append(scope);
            }
            toolbar.append(search.wrap, scopes);
            const selection = el('div', 'pi-bot-topic-selection'), all = btn(t('选择当前结果'), 'pi-bot-topic-text-button'), matchesLabel = el('span'); selection.append(matchesLabel, all);
            stageHead.append(toolbar, selection);
            const rows = el('div', 'pi-bot-topic-checklist'); stageScroll.append(rows);
            const hint = el('p', 'pi-bot-topic-bulk-hint', t('勾选话题后，在这里选择要移到的分组。'));
            const bulk = el('div', 'pi-bot-topic-bulk'), summary = el('div', 'pi-bot-topic-bulk-summary'), counter = el('strong'), clear = btn(t('清除选择'), 'pi-bot-topic-text-button'); clear.addEventListener('click', () => { selected.clear(); paintRows(); }); summary.append(counter, clear);
            const destination = groupSelect(bot, destinationId); destination.prepend(new Option(t('选择目标分组'), '@')); destination.append(new Option(t('新建分组…'), '+')); destination.value = destinationId; destination.setAttribute('aria-label', t('移动到分组')); destination.dataset.topicDestination = 'true';
            const name = el('input'); name.type = 'text'; name.maxLength = 60; name.placeholder = t('新分组名称'); name.setAttribute('aria-label', t('新分组名称')); name.value = moveName; name.hidden = destinationId !== '+';
            const move = btn('', 'pi-bot-primary'); move.append(icon('fa-arrow-right'), el('span', null, t('移动')));
            const target = el('div', 'pi-bot-topic-bulk-target'); target.append(wrapSelect(destination, 'pi-bot-topic-destination-wrap'), name, move); bulk.append(summary, target); actionArea.append(hint, bulk);
            const matches = () => topics.filter(topic => (source === '*' || (topic.groupId || '') === source) && `${topic.title} ${topic.focus || ''}`.toLocaleLowerCase().includes(searchText.trim().toLocaleLowerCase()));
            function updateCount() {
                hint.hidden = Boolean(selected.size) || !topics.length; bulk.hidden = !selected.size;
                footer.classList.toggle('has-selection', Boolean(selected.size));
                counter.textContent = t('已选择 {0} 个话题', selected.size);
                const noop = destinationId !== '+' && [...selected].every(id => (topics.find(topic => topic.id === id)?.groupId || '') === destinationId);
                move.disabled = !selected.size || destinationId === '@' || destinationId === '+' && !moveName.trim() || noop; move.dataset.unavailable = String(move.disabled);
                const visible = matches(); all.textContent = visible.length && visible.every(topic => selected.has(topic.id)) ? t('取消选择当前结果') : t('选择当前结果'); all.disabled = !visible.length; all.dataset.unavailable = String(all.disabled);
                all.hidden = !visible.length;
            }
            function paintRows() {
                rows.replaceChildren(); const found = matches(); matchesLabel.textContent = t('{0} 个话题', found.length);
                for (const group of [...(bot.groups || []), { id: '', name: t('未分组') }]) {
                    const items = found.filter(topic => (topic.groupId || '') === group.id); if (!items.length) continue;
                    const section = el('section', 'pi-bot-topic-check-group');
                    if (source === '*') { const head = el('div', 'pi-bot-topic-check-group-head'); head.append(icon(group.id ? 'fa-folder' : 'fa-inbox', group.id ? 'fa-regular' : 'fa-solid'), el('strong', null, group.name), el('small', null, String(items.length))); section.append(head); }
                    const list = el('div', 'pi-bot-topic-check-items');
                    for (const topic of items) {
                        const label = el('label', 'pi-bot-topic-check-row'); label.dataset.topicGroupId = group.id; const check = el('input'); check.type = 'checkbox'; check.value = topic.id; check.checked = selected.has(topic.id);
                        check.addEventListener('change', () => { if (check.checked) selected.add(topic.id); else selected.delete(topic.id); label.classList.toggle('is-selected', check.checked); updateCount(); }); label.classList.toggle('is-selected', check.checked);
                        const copy = el('span', 'pi-bot-topic-check-copy');
                        const titleRow = el('span', 'pi-bot-topic-check-title-row');
                        titleRow.append(el('span', 'pi-bot-topic-check-title', topic.title));
                        if (topic.archivedAt) titleRow.append(el('small', 'pi-bot-topic-check-badge', t('已归档')));
                        copy.append(titleRow);
                        if (topic.focus?.trim()) copy.append(el('span', 'pi-bot-topic-check-focus', topic.focus.trim()));
                        label.append(check, tile(topic), copy); list.append(label);
                    }
                    section.append(list); rows.append(section);
                }
                if (!found.length) rows.append(blank(searchText.trim() ? 'fa-magnifying-glass' : 'fa-inbox', t('没有匹配的话题')));
                updateCount();
            }
            all.addEventListener('click', () => { const visible = matches(), remove = visible.every(topic => selected.has(topic.id)); visible.forEach(topic => remove ? selected.delete(topic.id) : selected.add(topic.id)); paintRows(); });
            destination.addEventListener('change', () => { destinationId = destination.value; name.hidden = destinationId !== '+'; updateCount(); if (!name.hidden) name.focus(); }); name.addEventListener('input', () => { moveName = name.value; updateCount(); });
            move.addEventListener('click', () => { if (move.disabled) return; void mutate(destinationId === '+' ? '/topic-groups' : '/topics/move', 'POST', destinationId === '+' ? { name: moveName.trim(), windowIds: [...selected] } : { groupId: destinationId || null, windowIds: [...selected] }, () => { selected.clear(); moveName = ''; destinationId = '@'; }); });
            paintRows();
        }
        async function loadTrash() {
            if (trashLoading) return; const serial = ++trashSerial; trashLoading = true; trashError = null;
            try {
                const data = await options.api(baseUrl(bot) + '/topics/trash');
                if (!alive() || serial !== trashSerial) return;
                if (!Array.isArray(data.windows) || typeof data.windowsRevision !== 'string') throw Error(t('回收站暂时无法读取，请重试。'));
                trashData = data; if (view === 'trash') paint();
            } catch (error) { if (alive() && serial === trashSerial) { trashError = error; if (view === 'trash') paint(); } }
            finally { if (serial === trashSerial) trashLoading = false; }
        }
        function paintTrash() {
            const { stageHead, stageScroll } = makeStage();
            stageHead.append(el('p', 'pi-bot-topic-view-hint', t('回收站里的话题可以恢复；彻底删除后无法找回。')));
            if (!trashData) {
                if (trashError) { const box = blank('fa-triangle-exclamation', t('回收站暂时无法读取，请重试。')), retry = btn(t('重试')); retry.addEventListener('click', () => { void loadTrash(); paint(); }); box.append(retry); stageScroll.append(box); }
                else { stageScroll.append(blank('', t('正在读取…'))); if (!trashLoading && sheet.open) void loadTrash(); }
                return;
            }
            const topics = trashData.windows;
            if (!topics.length) { stageScroll.append(blank('fa-trash-can', t('回收站是空的'), t('移到回收站的话题会出现在这里。'))); return; }
            const list = el('div', 'pi-bot-topic-trash-list'); stageScroll.append(list);
            for (const topic of topics) {
                const row = el('section', 'pi-bot-topic-trash-row'); row.dataset.windowId = topic.id;
                const info = el('div', 'pi-bot-topic-trash-head'), copy = el('div', 'pi-bot-topic-trash-copy');
                const meta = topic.deleting ? t('删除尚未完成，不能恢复；请继续完成删除。')
                    : [groupName(trashData, topic.groupId), Number.isFinite(topic.generations) ? t('{0} 段聊天', topic.generations) : ''].filter(Boolean).join(' · ');
                copy.append(el('strong', null, topic.title), el('small', topic.deleting ? 'is-danger' : null, meta)); info.append(tile(topic), copy);
                const actions = el('div', 'pi-bot-topic-actions'), restore = btn('', 'pi-bot-chip pi-bot-topic-restore-btn'); restore.append(icon('fa-rotate-left'), el('span', null, t('恢复')));
                restore.disabled = Boolean(topic.deleting); restore.dataset.unavailable = String(Boolean(topic.deleting)); restore.hidden = Boolean(topic.deleting);
                restore.addEventListener('click', () => { void mutate(`/windows/${topic.id}/restore`, 'POST', {}); });
                const remove = btn('', 'pi-bot-topic-text-button is-danger'); remove.append(el('span', null, topic.deleting ? t('继续彻底删除') : t('彻底删除'))); remove.addEventListener('click', () => confirmDelete(topic, row));
                actions.append(remove, restore); row.append(info, actions); list.append(row);
            }
        }
        function confirmDelete(topic, row) {
            if (row.querySelector('[data-delete-confirm]')) { row.querySelector('[data-delete-confirm] input')?.focus(); return; }
            const section = el('div', 'pi-bot-topic-delete-confirm'); section.dataset.deleteConfirm = 'true';
            const name = el('input'); name.type = 'text'; name.placeholder = topic.title; name.setAttribute('aria-label', t('输入话题名称确认删除'));
            const confirm = btn(t('确认彻底删除'), 'pi-bot-primary is-danger'); confirm.disabled = true; confirm.dataset.unavailable = 'true'; const cancel = btn(t('取消'));
            name.addEventListener('input', () => { confirm.disabled = name.value !== topic.title; confirm.dataset.unavailable = String(confirm.disabled); });
            confirm.addEventListener('click', () => { void mutate(`/windows/${topic.id}`, 'DELETE', { confirmed: true }); }); cancel.addEventListener('click', () => section.remove());
            const buttons = el('div', 'pi-bot-topic-actions'); buttons.append(cancel, confirm);
            section.append(el('p', null, t('将永久删除整个话题及全部更早的聊天，无法恢复。记事本中的事项和已保存的出处引文仍保留，可在“我记着的事”中单独删除。伙伴记忆、技能和文件或媒体仍在各自入口管理。')), field(t('输入话题名称确认删除'), name), buttons); row.append(section); name.focus();
        }
        paint(); sheet.showModal(); if (view === 'trash') void loadTrash(); return sheet;
    }
    window.PiBotTopicManager = { list, open, composerGroupPicker, groupSelect, problem, revealCreated, selectedGroup: id => { const value = stateFor(id).group; return value === '*' || value === '' ? null : value; } };
})();
