(() => {
    'use strict';
    const t = window.PiI18n.t;
    const endpoint = '/api/pi/settings/models/typed';
    const pageSize = 15, previewSize = 4;
    const sections = { chat: ['聊天模型', 'fa-comments'], media: ['媒体模型', 'fa-photo-film'], purposes: ['按用途', 'fa-sliders'] };
    const mediaKinds = {
        image: ['图像模型', '图像生成与编辑', 'fa-image'],
        video: ['视频模型', '文字、图片生成视频', 'fa-film'],
        tts: ['语音模型', '语音合成与回复朗读', 'fa-volume-high']
    };
    function icon(name) {
        const el = node('i', null, 'fa-solid ' + name);
        el.setAttribute('aria-hidden', 'true');
        return el;
    }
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
        const nav = node('div', null, 'mc-nav');
        nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', t('服务商与模型'));
        const go = section => window.PiWorkspaceRoute.navigate('settings', { tab: 'providers', section });
        for (const [key, [label, glyph]] of Object.entries(sections)) {
            const pick = button(t(label), () => go(key), 'mc-choice');
            pick.prepend(icon(glyph));
            pick.dataset.modelSection = key; nav.append(pick);
        }
        const panel = node('section', null, 'mc-panel');
        const anchor = document.createComment('auxiliary model settings');
        auxiliary?.root?.before(anchor);
        actions.before(nav); catalog.after(panel);
        let current = null;
        function leave() {
            if (editorBody.querySelector('.mc-form')) closeEditor();
            if (auxiliary?.root && panel.contains(auxiliary.root)) anchor.after(auxiliary.root);
            current = null;
            nav.hidden = panel.hidden = true;
            panel.replaceChildren();
            catalog.hidden = actions.hidden = false;
        }
        leave();
        function select(section) {
            const type = ['image', 'video', 'voice', 'tts', 'speech', 'asr', 'realtime'].includes(section)
                ? 'media' : Object.hasOwn(sections, section) ? section : 'chat';
            nav.hidden = false;
            for (const pick of nav.children) pick.setAttribute('aria-pressed', String(pick.dataset.modelSection === type));
            catalog.hidden = actions.hidden = type !== 'chat';
            panel.hidden = type === 'chat';
            if (type === 'media') {
                current = { type: 'image', page: 0, media: node('div', null, 'mc-media') };
                panel.append(current.media);
                void mediaHub(current);
            } else if (type === 'purposes') {
                panel.append(node('p', t('正在读取模型目录')));
            }
            return type;
        }
        function acceptSnapshot(type, snapshot) {
            if (type === 'purposes') {
                panel.replaceChildren();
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
            if (type === 'media' && snapshot.typedModels) {
                current.names = new Map(snapshot.providers.map(p => [p.id, p.name || p.id]));
                renderNativeImageAdvanced(current);
            }
        }
        function showError(type, error) {
            if (type === 'purposes') panel.replaceChildren(node('p', error.message), button(t('重试'), () => go(type)));
        }
        async function mediaHub(view) {
            const pending = node('p', t('正在读取模型目录'), 'mc-media-loading');
            pending.setAttribute('role', 'status');
            view.media.replaceChildren(pending);
            try {
                const data = await apiFetch('/api/pi/media/lab');
                if (!pending.isConnected) return;
                if (!Array.isArray(data?.models)) throw new Error(t('媒体模型读取失败'));
                const cards = Object.keys(mediaKinds).map(kind => mediaCard(kind, data.models.filter(model => model.kind === kind)));
                view.media.replaceChildren(...cards);
            } catch {
                if (!pending.isConnected) return;
                pending.replaceChildren(t('媒体模型读取失败'), button(t('重试'), () => mediaHub(view)));
            }
        }
        function mediaCard(kind, models) {
            const [label, description, glyph] = mediaKinds[kind];
            const open = (options = {}) => window.PiMediaConnections.open({ kind, origin: 'settings', ...options });
            const card = node('article', null, 'mc-media-card');
            card.dataset.mediaKind = kind;
            const heading = node('header');
            const copy = node('div');
            const title = node('h4', t(label));
            title.id = 'mc-kind-' + kind;
            card.setAttribute('aria-labelledby', title.id);
            copy.append(title, node('p', t(description)));
            heading.append(icon(glyph), copy);
            if (models.length) {
                const ready = models.filter(model => model.executable).length;
                heading.append(node('span', t('{0} / {1} 就绪', ready, models.length), 'mc-ready'));
            }
            const list = node('div', null, 'mc-preview');
            function preview(model) {
                const editable = model.managed && model.id;
                const row = editable ? button('', () => open({ modelId: model.id }), 'mc-preview-row') : node('div', null, 'mc-preview-row');
                // The catalog already prefixes managed names with the provider.
                const provider = model.providerName || model.providerId || '';
                const full = model.name || model.id;
                const name = provider && full.startsWith(provider + ' / ') ? full.slice(provider.length + 3) : full;
                const status = model.executable ? t('可执行') : t('不可执行');
                const dot = node('span', null, 'mc-status');
                dot.dataset.ready = String(Boolean(model.executable));
                dot.setAttribute('role', 'img'); dot.setAttribute('aria-label', status);
                const line = node('span', name, 'mc-preview-name');
                row.title = [name, provider, status].filter(Boolean).join(' · ');
                row.append(dot, line);
                if (provider) row.append(node('small', provider));
                if (editable) {
                    row.setAttribute('aria-label', t('编辑模型：{0}', row.title));
                    row.append(icon('fa-chevron-right'));
                }
                return row;
            }
            list.append(...models.slice(0, previewSize).map(preview));
            if (models.length > previewSize) {
                const extra = node('div'); extra.hidden = true;
                const showAll = t('查看全部 {0} 个模型', models.length);
                const more = button(showAll, () => {
                    if (!extra.hasChildNodes()) extra.append(...models.slice(previewSize).map(preview));
                    extra.hidden = !extra.hidden;
                    more.textContent = extra.hidden ? showAll : t('收起');
                    more.setAttribute('aria-expanded', String(!extra.hidden));
                }, 'mc-more');
                more.setAttribute('aria-expanded', 'false');
                list.append(more, extra);
            }
            if (!models.length) list.append(node('p', kind === 'tts' ? t('还没有语音合成模型') : t('还没有{0}模型', t(kind === 'image' ? '图像' : '视频')), 'mc-no-models'));
            if (kind === 'tts') {
                for (const [section, text, symbol] of [['asr', '语音转录', 'fa-microphone'], ['realtime', '实时对话', 'fa-headphones']]) {
                    const shortcut = button(t(text), () => open({ section }), 'mc-speech-action');
                    shortcut.prepend(icon(symbol)); shortcut.append(icon('fa-chevron-right'));
                    shortcut.dataset.section = section; list.append(shortcut);
                }
            }
            const actions = node('footer');
            const manage = button(t('管理服务'), () => open(), 'mc-manage');
            const add = button(t('添加模型'), () => open({ addModel: true }), 'mc-add');
            add.prepend(icon('fa-plus'));
            actions.append(manage, add);
            card.append(heading, list, actions);
            return card;
        }
        function renderNativeImageAdvanced(view) {
            const advanced = node('details', null, 'mc-native-advanced');
            const summary = node('summary', t('Pi 原生图片声明（高级）'));
            summary.prepend(icon('fa-chevron-right'));
            view.content = node('div', null, 'mc-native');
            advanced.append(summary, view.content);
            panel.append(advanced);
            advanced.addEventListener('toggle', () => {
                if (advanced.open && current === view && !view.content.hasChildNodes()) void load(view);
            });
        }
        window.addEventListener('media-lab:configured', () => { if (current) void mediaHub(current); });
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
                if (!pending.isConnected) return;
                view.content.replaceChildren(node('p', error.message), button(t('重试'), () => load(view)));
            }
        }
        function render(view) {
            const { data, names, content } = view;
            const title = node('div', null, 'mc-heading');
            title.append(node('h4', t('Pi 原生图片声明')),
                button(t('重新读取'), () => load(view)));
            const add = button(t('添加模型'), () => edit(view, 'create'), 'settings-primary-button');
            title.append(add);
            const hint = t('这里只修改 Pi 的图片目录。聊天和创作使用上方的图像模型。');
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
            const traits = [model.api, model.input.join(' + '), `→ ${model.output.join(' + ')}`];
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
            openEditor(`${t('Pi 原生图片声明')} · ${title}`, '');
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
                grid.append(node('p', 'openrouter-images → /images · openrouter-chat-images → /chat/completions', 'wide'));
                field('textOutput', t('同时支持文本输出'), 'checkbox', model?.output.includes('text'));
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
                    body.textOutput = fields.textOutput.checked;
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
        return { select, acceptSnapshot, showError, leave, get active() { return !nav.hidden; } };
    }
    window.PiModelCenter = { create };
})();
