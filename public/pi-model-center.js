(() => {
    'use strict';
    const t = window.PiI18n.t;
    const endpoint = '/api/pi/settings/models/typed';
    const pageSize = 15;
    const labels = { chat: '聊天模型', image: '图片模型', video: '视频模型', voice: '语音模型', classifier: '决策模型', purposes: '按用途' };
    const mediaKinds = { image: 'image', video: 'video', voice: 'tts' };
    function node(tag, text, cls) {
        const el = document.createElement(tag);
        if (text != null) el.textContent = text;
        if (cls) el.className = cls;
        return el;
    }
    function button(text, click, cls = 'settings-secondary-button') {
        const el = node('button', text, cls);
        el.type = 'button'; el.onclick = click;
        return el;
    }
    function options(select, values) {
        select.replaceChildren(...values.map(([id, title]) => new Option(title, id)));
    }
    function create({ catalog, apiFetch, auxiliary, openEditor, closeEditor, editorBody, toast, invalidate, focusProvider }) {
        const actions = document.getElementById('settings-provider-header-actions');
        const intro = actions.parentElement.querySelector('p');
        const nav = node('div', null, 'mc-nav');
        nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', t('服务商与模型'));
        const go = section => window.PiWorkspaceRoute.navigate('settings', { tab: 'providers', section });
        for (const [key, label] of Object.entries(labels)) {
            const pick = button(t(label), () => go(key), 'mc-choice');
            pick.dataset.modelSection = key; nav.append(pick);
        }
        const panel = node('section', null, 'mc-panel');
        const anchor = document.createComment('auxiliary model settings');
        auxiliary?.root?.before(anchor);
        catalog.before(nav); catalog.after(panel);
        let current = null;
        function leave() {
            if (editorBody.querySelector('.mc-form')) closeEditor();
            if (auxiliary?.root && panel.contains(auxiliary.root)) anchor.after(auxiliary.root);
            current = null;
            nav.hidden = panel.hidden = true;
            panel.replaceChildren();
            catalog.hidden = actions.hidden = intro.hidden = false;
        }
        leave();
        function show(section, snapshot) {
            if (!snapshot?.typedModels) return;
            const type = Object.hasOwn(labels, section) ? section : 'chat';
            nav.hidden = false;
            for (const pick of nav.children) pick.setAttribute('aria-pressed', String(pick.dataset.modelSection === type));
            if (type === 'chat') return;
            catalog.hidden = actions.hidden = intro.hidden = true;
            panel.hidden = false;
            if (type === 'purposes') {
                const { defaultProvider, defaultModel } = snapshot.preferences;
                const card = node('div', null, 'mc-summary');
                const copy = node('div');
                copy.append(node('strong', t('默认聊天模型')), node('p', defaultModel ? [defaultProvider, defaultModel].filter(Boolean).join('/') : t('自动')));
                card.append(copy, button(t('选择聊天模型'), () => go('chat')));
                panel.append(card);
                // Reuse the same form and drafts, never a second writer for auxiliary preferences.
                if (auxiliary?.root && snapshot.auxiliaryModels?.version === 1) {
                    panel.append(auxiliary.root); void auxiliary.refresh();
                } else panel.append(button(t('使用偏好'), () => window.PiWorkspaceRoute.navigate('settings', { tab: 'models' })));
                return;
            }
            const view = { type, kind: mediaKinds[type], page: 0, names: new Map(snapshot.providers.map(p => [p.id, p.name || p.id])) };
            current = view;
            if (view.kind) {
                view.media = node('div', null, 'mc-media'); panel.append(view.media);
                void media(view);
                return;
            }
            view.content = node('div', null, 'mc-native'); panel.append(view.content);
            void load(view);
        }
        async function media(view) {
            const box = node('div', null, 'mc-summary');
            const info = node('div');
            const label = t(labels[view.type]);
            info.append(node('strong', t('OhMyBuddy {0}', label)), node('p', t('聊天、创作和媒体任务统一使用这里的模型配置。')));
            box.append(info, button(t('添加{0}', label), () => window.PiMediaConnections.open({ kind: view.kind, origin: 'settings' })));
            const content = node('div', t('正在读取模型目录'), 'mc-media-list');
            view.media.replaceChildren(box, content);
            try {
                const data = await apiFetch('/api/pi/media/lab');
                if (!content.isConnected) return;
                const models = (data.models || []).filter(m => m.kind === view.kind);
                const details = node('details');
                details.append(node('summary', t('可执行 {0} / {1} 个{2}', models.filter(m => m.executable).length, models.length, label)));
                for (const model of models) {
                    const row = node('div', null, 'mc-detail');
                    const name = [model.providerName || model.providerId, model.name || model.id].filter(Boolean).join(' · ');
                    row.append(model.managed ? button(name, () => window.PiMediaConnections.open({ kind: view.kind, origin: 'settings', modelId: model.id })) : node('span', name),
                        node('small', model.executable ? t('可执行') : t('不可执行')));
                    details.append(row);
                }
                content.replaceChildren(models.length ? details : node('p', t('还没有配置{0}。', label)));
                if (view.type === 'image') renderNativeImageAdvanced(view);
            } catch {
                if (content.isConnected) content.replaceChildren(button(t('{0}读取失败，重试', label), () => media(view)));
            }
        }
        function renderNativeImageAdvanced(view) {
            const advanced = node('details', null, 'mc-native-advanced');
            const summary = node('summary', t('Pi 原生图片声明（高级）'));
            const copy = node('p', t('供 Pi 1.11 原生运行时识别。它不会直接生成图片，也不会替代上面的 OhMyBuddy 媒体配置。'), 'mc-native-advanced-copy');
            view.nativeContent = node('div', null, 'mc-native');
            advanced.append(summary, copy, view.nativeContent);
            view.media.append(advanced);
            let loaded = false;
            advanced.addEventListener('toggle', () => {
                if (advanced.open && !loaded) {
                    loaded = true;
                    view.content = view.nativeContent;
                    void load(view);
                }
            });
        }
        window.addEventListener('media-lab:configured', () => { if (current?.media) void media(current); });
        async function load(view) {
            const pending = node('p', t('正在读取模型目录')); pending.setAttribute('role', 'status');
            view.content.replaceChildren(pending);
            try {
                const data = await apiFetch(`${endpoint}?type=${view.type}`);
                if (!pending.isConnected) return;
                if (data?.type !== view.type || !Array.isArray(data.models)) throw new Error(t('模型目录不可用'));
                view.data = data;
                render(view);
            } catch (error) {
                if (current !== view) return;
                view.content.replaceChildren(node('p', error.message), button(t('重试'), () => load(view)));
            }
        }
        function render(view) {
            const { type, data, names, content } = view;
            const title = node('div', null, 'mc-heading');
            title.append(node('h4', type === 'image' ? t('Pi 原生图片声明') : t('Pi 原生决策模型')),
                button(t('重新读取'), () => load(view)));
            const add = button(t('添加模型'), () => edit(view, 'create'), 'settings-primary-button');
            title.append(add);
            const hint = type === 'image' ? t('这里管理 Pi 的图片声明，不会生成图片，也不会绕过 OMB 的媒体确认。')
                : t('决策模型用于分类、评分和判断，不参与聊天。保存不会启用自动路由或发起请求。');
            const filters = node('div', null, 'mc-filters');
            const search = node('input'); search.type = 'search'; search.placeholder = t('搜索模型或服务商');
            search.setAttribute('aria-label', search.placeholder); search.value = view.query || '';
            const provider = node('select'); provider.setAttribute('aria-label', t('服务商'));
            const ids = [...new Set(data.models.map(m => m.provider))].sort();
            options(provider, [['', t('全部服务商')], ...ids.map(id => [id, names.get(id) || id])]);
            if (ids.includes(view.provider)) provider.value = view.provider;
            const custom = node('input'); custom.type = 'checkbox'; custom.checked = Boolean(view.custom);
            const toggle = node('label'); toggle.append(custom, t('仅自定义'));
            filters.append(search, provider, toggle);
            const list = node('div', null, 'mc-list');
            content.replaceChildren(title, node('p', hint), filters, list);
            if (!data.addProviders.length) filters.before(node('p', t('可直接添加专用服务商，无需先创建聊天模型。')));
            function draw() {
                const q = search.value.trim().toLowerCase();
                const result = data.models.filter(m => (!custom.checked || m.custom) && (!provider.value || m.provider === provider.value)
                    && (!q || [names.get(m.provider), m.provider, m.name, m.id, m.api].join(' ').toLowerCase().includes(q)))
                    .sort((a, b) => Number(b.custom) - Number(a.custom));
                const pages = Math.max(1, Math.ceil(result.length / pageSize));
                view.page = Math.min(view.page, pages - 1);
                const caption = node('p', t('{0} 个模型 · 目录不代表已认证', result.length));
                caption.setAttribute('role', 'status'); list.replaceChildren(caption);
                for (const model of result.slice(view.page * pageSize, (view.page + 1) * pageSize)) list.append(modelRow(view, model));
                if (!result.length) list.append(node('p', t('没有匹配的模型'), 'settings-empty'));
                if (pages > 1) {
                    const paging = node('div', null, 'settings-model-pagination');
                    const turn = delta => { view.page += delta; draw(); filters.scrollIntoView({ block: 'nearest' }); };
                    const prev = button(t('上一页'), () => turn(-1)), next = button(t('下一页'), () => turn(1));
                    prev.disabled = !view.page; next.disabled = view.page + 1 === pages;
                    paging.append(prev, node('span', `${view.page + 1} / ${pages}`), next); list.append(paging);
                }
            }
            search.oninput = provider.onchange = custom.onchange = () => {
                Object.assign(view, { query: search.value, provider: provider.value, custom: custom.checked, page: 0 }); draw();
            };
            draw();
        }
        function modelRow(view, model) {
            const row = node('article', null, 'mc-row');
            const info = node('div'), controls = node('div', null, 'settings-row-actions');
            const name = node('div', null, 'mc-name');
            name.append(node('strong', model.name), node('span', model.custom ? t('自定义') : t('Pi 内置'), 'settings-badge'));
            const traits = [model.api, model.input.join(' + ')];
            if (view.type === 'classifier') traits.push(`${model.contextWindow} context`);
            else traits.push(`→ ${model.output.join(' + ')}`);
            info.append(name, node('code', `${model.provider}/${model.id}`), node('p', traits.join(' · ')));
            if (model.duplicate) info.append(node('p', t('同类型 ID 重复，请检查 models.json')));
            else if (model.custom) {
                if (model.editable) controls.append(button(t('编辑模型'), () => edit(view, 'edit', model)));
                controls.append(button(t('删除模型'), () => edit(view, 'remove', model), 'danger'));
            } else {
                controls.append(button(t('修改显示名称'), () => edit(view, 'rename', model)));
                if (model.nameOverride) controls.append(button(t('恢复名称'), () => edit(view, 'resetName', model)));
            }
            if (model.custom) controls.prepend(button(t('服务商与凭据'), () => focusProvider(model.provider)));
            row.append(info, controls);
            return row;
        }
        function edit(view, operation, model) {
            const { type, data, names } = view;
            const title = t({ create: '添加模型', edit: '编辑模型', remove: '删除模型', rename: '修改显示名称', resetName: '恢复名称' }[operation]);
            openEditor(`${t(labels[type])} · ${title}`, '');
            const form = node('form', null, 'settings-form mc-form');
            const grid = node('div', null, 'settings-form-grid');
            const field = (name, text, kind, value, wide = false) => {
                const label = node('label'); const el = node(kind === 'select' ? 'select' : 'input');
                if (kind !== 'select') el.type = kind;
                el.name = name;
                if (wide) label.classList.add('wide');
                if (kind === 'checkbox') {
                    label.classList.add('settings-checkbox-field'); el.checked = value;
                    label.append(el, node('span', text));
                } else {
                    el.required = true; el.value = value ?? ''; label.append(node('span', text), el);
                }
                grid.append(label); return el;
            };
            form.append(grid);
            if (model) grid.append(node('code', `${model.provider}/${model.id}`, 'wide'));
            if (operation === 'create') {
                const provider = field('provider', t('服务商'), 'select', '', true);
                options(provider, [...data.addProviders.map(id => [id, names.get(id) === id || !names.has(id) ? id : `${names.get(id)} · ${id}`]),
                    ['', t('新建专用服务商')]]);
                provider.required = false;
                if (data.addProviders.includes(view.provider)) provider.value = view.provider;
                const id = field('providerId', t('服务商 ID'), 'text', '', true);
                id.maxLength = 200; id.pattern = '[a-zA-Z0-9._\\-]+';
                const url = field('newProviderUrl', t('API 地址'), 'url', '', true);
                url.placeholder = 'https://example.com/v1';
                const note = node('p', t('仅保存服务地址。添加后可通过“服务商与凭据”配置 API Key。'), 'wide');
                grid.append(note);
                provider.onchange = () => {
                    note.hidden = Boolean(provider.value);
                    for (const input of [id, url]) input.disabled = input.parentElement.hidden = note.hidden;
                };
                provider.onchange();
                field('modelId', t('模型 ID'), 'text', '', true).maxLength = 500;
            }
            if (['create', 'edit', 'rename'].includes(operation)) field('name', t('显示名称'), 'text', model?.name, true).maxLength = 200;
            if (operation === 'create' || operation === 'edit') {
                const api = field('api', t('接口协议'), 'select', '', true);
                options(api, [['', t('选择接口协议')], ...data.apis.map(id => [id, id])]);
                if (model) api.value = model.api;
                if (type === 'classifier') {
                    const context = field('contextWindow', t('上下文窗口'), 'number', model?.contextWindow, true);
                    context.min = '1'; context.step = '1';
                } else {
                    grid.append(node('p', 'openrouter-images → /images · openrouter-chat-images → /chat/completions', 'wide'));
                    field('textOutput', t('同时支持文本输出'), 'checkbox', model?.output.includes('text'));
                }
                field('imageInput', t('支持图片输入'), 'checkbox', model?.input.includes('image'));
                const consent = field('compatible', t('已确认共用此配置的 Pi 均为 1.11 或更高版本。旧版可能把该模型当作聊天模型。'), 'checkbox', false, true);
                consent.required = true;
            }
            if (operation === 'remove') form.append(node('p', t('仅删除这一类型的自定义声明，保留同名的其他类型和专用覆盖项。')));
            if (operation === 'resetName') form.append(node('p', t('仅移除显示名称覆盖，保留其他参数。')));
            const error = node('p'); error.setAttribute('role', 'alert');
            const footer = node('div', null, 'settings-form-actions');
            const submit = node('button', operation === 'remove' ? title : t('保存'), 'settings-primary-button'); submit.type = 'submit';
            footer.append(button(t('取消'), closeEditor), submit); form.append(error, footer); editorBody.append(form);
            form.querySelector('input,select,button')?.focus();
            form.onsubmit = async event => {
                event.preventDefault();
                if (submit.disabled || current !== view) return;
                const fields = form.elements;
                const body = { operation, type, expectedRevision: data.revision,
                    provider: model?.provider ?? fields.provider.value, modelId: model?.id ?? fields.modelId.value.trim() };
                if (operation === 'create' && !body.provider) {
                    body.provider = fields.providerId.value.trim();
                    body.newProviderUrl = fields.newProviderUrl.value.trim();
                }
                if (fields.namedItem('name')) body.name = fields.namedItem('name').value.trim();
                if (fields.api) {
                    body.api = fields.api.value; body.imageInput = fields.imageInput.checked;
                    if (type === 'classifier') body.contextWindow = fields.contextWindow.valueAsNumber;
                    else body.textOutput = fields.textOutput.checked;
                }
                submit.disabled = true; error.textContent = '';
                try {
                    await apiFetch(endpoint, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
                } catch (failure) {
                    if (!form.isConnected) return;
                    error.textContent = failure.message;
                    if (failure.status === 409) footer.append(button(t('重新读取'), () => { closeEditor(); void load(view); }));
                    else submit.disabled = false;
                    return;
                }
                invalidate();
                if (current !== view || !form.isConnected) return;
                closeEditor(); toast(t('已保存，重新加载 Pi 或新建会话后生效。'), 'success');
                if (operation === 'create') Object.assign(view, { query: body.modelId, provider: body.provider, page: 0 });
                if (operation === 'remove' && view.query === body.modelId) view.query = '';
                void load(view);
            };
        }
        return { show, leave, get active() { return !nav.hidden; } };
    }
    window.PiModelCenter = { create };
})();
