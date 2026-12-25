/* One read-only view per media kind. Editing and destructive actions stay with the lab. */
(() => {
    const t = (text, ...args) => window.PiI18n.t(text, ...args);
    const $ = id => document.getElementById(id);
    const modelKey = item => item.labModelId || [item.provider, item.model].filter(Boolean).join('/');
    const title = asset => asset.prompt || asset.text || asset.model || asset.filename;
    const time = item => new Date(item.createdAt).getTime();
    const date = item => Number.isFinite(time(item)) ? new Date(item.createdAt).toLocaleString(window.PiI18n.locale,
        { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : '';
    function create({ element, icon, button, mediaNode, icons, labels, actions, retry, onSelection }) {
        const grid = $('lab-history'), preview = $('lab-preview'), search = $('lab-search'), filter = $('lab-filter'), sort = $('lab-sort');
        const tools = filter.parentElement, settings = new Map();
        let kind, history = [], items = [], selected = null, pinned = null, count = 60, loading = false, error = '';
        const views = element('div', 'lab-gallery-views');
        const modes = [['grid', '网格视图', 'fa-solid fa-border-all'], ['list', '列表视图', 'fa-solid fa-list']];
        for (const [mode, name, glyph] of modes) {
            const toggle = button(t(name), glyph, () => setView(mode), 'icon-btn');
            toggle.dataset.view = mode; views.append(toggle);
        }
        tools.append(views);
        function setView(mode) {
            grid.dataset.view = mode;
            for (const toggle of views.children) toggle.setAttribute('aria-pressed', String(toggle.dataset.view === mode));
        }
        setView('grid');
        const key = item => item?.url;
        const position = () => items.findIndex(item => key(item) === key(selected));
        const updateSelection = () => {
            for (const card of grid.querySelectorAll('.lab-asset')) {
                card.setAttribute('aria-current', String(card.dataset.url === key(selected)));
                card.classList.toggle('lab-pinned', card.dataset.url === key(pinned));
            }
        };
        function card(asset, handler) {
            const control = element('button', 'lab-asset'); control.type = 'button'; control.dataset.url = asset.url;
            control.title = title(asset);
            const visual = element('span', 'lab-thumbnail');
            visual.append(mediaNode(asset));
            if (asset.kind === 'video') visual.append(icon('fa-solid fa-circle-play'));
            const meta = element('span', 'lab-asset-meta');
            meta.append(element('strong', '', title(asset)), element('small', '', date(asset)), element('small', 'lab-asset-model', asset.model));
            control.append(visual, meta);
            control.addEventListener('click', () => handler(asset)); return control;
        }
        function revealMore() {
            const previous = count;
            count += 60; appendCards(previous);
            grid.children[previous]?.focus({ preventScroll: true });
        }
        function appendCards(start) {
            grid.querySelector('.lab-more')?.remove();
            const fragment = document.createDocumentFragment();
            for (const asset of items.slice(start, count)) fragment.append(card(asset, open));
            if (count < items.length) fragment.append(button(t('更多记录'), 'fa-solid fa-chevron-down', revealMore, 'lab-secondary lab-more'));
            grid.append(fragment); updateSelection();
        }
        function close(restore = false) {
            const url = key(selected);
            selected = pinned = null; onSelection();
            preview.querySelectorAll('video,audio').forEach(node => node.pause());
            preview.hidden = true; preview.replaceChildren(); updateSelection();
            if (restore) {
                const origin = [...grid.querySelectorAll('.lab-asset')].find(card => card.dataset.url === url);
                (origin || search).focus();
            }
        }
        function render() {
            const query = search.value.trim().toLocaleLowerCase();
            items = history.filter(row => (!filter.value || modelKey(row.asset) === filter.value) && (!query || row.search.includes(query)))
                .sort((a, b) => {
                    if (!Number.isFinite(a.time) || !Number.isFinite(b.time)) return Number(Number.isFinite(b.time)) - Number(Number.isFinite(a.time));
                    return (a.time - b.time) * (sort.value === 'old' ? 1 : -1);
                }).map(row => row.asset);
            $('lab-history-count').textContent = loading || error ? '' : String(items.length);
            grid.replaceChildren();
            if (!items.length) {
                const empty = element('div', 'lab-empty');
                const limited = query || filter.value;
                empty.append(icon(icons[kind]), element('strong', '', error || (loading ? t('正在读取…') : limited ? t('没有匹配的记录') : t('暂无{0}记录', labels[kind]))));
                if (error) empty.append(button(t('重试读取'), 'fa-solid fa-rotate', retry));
                else if (!loading && limited) empty.append(button(t('清除筛选'), 'fa-solid fa-filter-circle-xmark', () => { search.value = filter.value = ''; changed(); search.focus(); }));
                else if (!loading) empty.append(element('span', '', t('生成后可在这里预览、下载或复用作品。')));
                grid.append(empty);
            } else appendCards(0);
            if (selected) updateNavigation();
        }
        function changed() {
            count = 60; close(); render();
        }
        search.addEventListener('input', changed);
        filter.addEventListener('change', changed);
        sort.addEventListener('change', changed);
        function begin(nextKind) {
            if (kind) settings.set(kind, { query: search.value, filter: loading ? settings.get(kind)?.filter : filter.value, sort: sort.value, count });
            kind = nextKind;
            const saved = settings.get(kind);
            search.value = saved?.query || ''; sort.value = saved?.sort || 'new'; count = saved?.count || 60;
            close(); history = []; loading = true; error = '';
            filter.replaceChildren(new Option(t('所有模型'), '')); filter.disabled = true;
            render();
        }
        function setHistory(assets, failure = '') {
            const value = loading ? settings.get(kind)?.filter : filter.value;
            error = failure; loading = false;
            history = assets.map(asset => ({ asset, time: time(asset), search: JSON.stringify(asset).toLocaleLowerCase() }));
            const models = new Map();
            for (const item of assets) {
                const id = modelKey(item);
                if (id) models.set(id, [item.providerName || item.provider, item.model || id].filter(Boolean).join(' / '));
            }
            filter.replaceChildren(new Option(t('所有模型'), ''));
            for (const [id, name] of models) filter.append(new Option(name, id));
            filter.disabled = !models.size;
            if (models.has(value)) filter.value = value;
            if (selected && !failure && !assets.some(asset => key(asset) === key(selected))) close();
            if (pinned && !failure && !assets.some(asset => key(asset) === key(pinned))) { pinned = null; if (selected) open(selected); }
            render();
        }
        function updateNavigation() {
            const index = position();
            $('lab-previous').disabled = index <= 0; $('lab-next').disabled = index < 0 || index >= items.length - 1;
            $('lab-position').textContent = index < 0 ? t('本次生成结果') : `${index + 1} / ${items.length}`;
        }
        function step(delta) {
            const next = position() + delta;
            if (position() < 0 || !items[next]) return;
            if (next >= count) { const previous = count; count += 60; appendCards(previous); }
            open(items[next]);
            const control = $(delta < 0 ? 'lab-previous' : 'lab-next');
            if (!control.disabled) control.focus({ preventScroll: true });
        }
        preview.addEventListener('keydown', event => {
            if (event.altKey || event.metaKey || event.ctrlKey || event.target.matches('input,video,audio,select,textarea')) return;
            if (event.key === 'Escape') { event.preventDefault(); close(true); }
            if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); step(event.key === 'ArrowLeft' ? -1 : 1); }
        });
        function differences(a, b) {
            const panel = element('details', 'lab-record-details lab-diff');
            const before = a.parameters, after = b.parameters;
            const value = (params, key) => Object.hasOwn(params, key)
                ? JSON.stringify(params[key], (_, item) => window.PiMediaFields.displayValue(item)) : '—';
            const rows = [];
            for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
                const left = value(before, key), right = value(after, key);
                if (left === right) continue;
                const row = element('div');
                row.append(element('strong', '', key), element('span', '', left), element('span', '', right));
                rows.push(row);
            }
            panel.append(element('summary', '', t('参数差异 · {0}', rows.length)));
            if (rows.length) {
                const grid = element('div', 'lab-diff-grid'); grid.tabIndex = 0;
                const head = element('div');
                head.append(element('strong', '', t('参数')), element('strong', '', 'A'), element('strong', '', 'B'));
                grid.append(head, ...rows); panel.append(grid);
            } else panel.append(element('p', '', t('两条记录保存的参数相同。')));
            return panel;
        }
        function open(asset) {
            onSelection(); selected = asset; preview.hidden = false;
            preview.querySelectorAll('video,audio').forEach(node => node.pause());
            const toolbar = element('div', 'lab-preview-bar');
            const previous = button(t('上一件作品'), 'fa-solid fa-chevron-left', () => step(-1), 'icon-btn');
            const next = button(t('下一件作品'), 'fa-solid fa-chevron-right', () => step(1), 'icon-btn');
            const position = element('span'); position.id = 'lab-position';
            previous.id = 'lab-previous'; next.id = 'lab-next';
            toolbar.append(previous, position, next);
            if (kind === 'image') toolbar.append(button(t(pinned ? '退出对比' : '对比图片'), 'fa-solid fa-columns', () => {
                pinned = pinned ? null : asset; open(asset);
            }, 'lab-secondary lab-compare'));
            toolbar.append(button(t('关闭预览'), 'fa-solid fa-xmark', () => close(true), 'icon-btn'));
            const media = element('div', 'lab-preview-media');
            const comparing = pinned && key(pinned) !== key(asset);
            if (comparing) {
                media.classList.add('lab-pair');
                for (const [label, item] of [['A', pinned], ['B', asset]]) {
                    const frame = element('figure');
                    frame.append(mediaNode(item, true), element('figcaption', '', `${label} · ${title(item)}`)); media.append(frame);
                }
            } else media.append(mediaNode(asset, true));
            preview.replaceChildren(toolbar, media);
            if (pinned) preview.append(element('p', 'lab-compare-note', comparing ? t('下方操作仅应用于 B。') : t('已固定 A。用方向键或从下方选择另一张图片。')));
            if (comparing && asset.parameters && pinned.parameters) preview.append(differences(pinned, asset));
            const controls = element('div', 'lab-preview-actions');
            actions(controls, asset);
            const original = element('a', 'icon-btn'); original.href = asset.url; original.target = '_blank'; original.rel = 'noopener';
            original.title = t('新标签查看原文件'); original.setAttribute('aria-label', original.title); original.append(icon('fa-solid fa-arrow-up-right-from-square'));
            const download = element('a', 'icon-btn'); download.href = asset.url; download.download = asset.filename || ''; download.title = t('下载');
            download.setAttribute('aria-label', download.title); download.append(icon('fa-solid fa-download'));
            controls.append(download, original);
            preview.append(controls, element('p', 'lab-preview-text', asset.prompt || asset.text || ''), element('p', 'lab-preview-meta',
                [asset.model, asset.width && asset.height && `${asset.width} × ${asset.height}`, asset.extraInfo?.rtf && `RTF ${asset.extraInfo.rtf}`, date(asset)].filter(Boolean).join(' · ')));
            if (asset.parameters) {
                const info = element('details', 'lab-record-details');
                const data = element('pre', '', JSON.stringify(asset.parameters, (_, value) => window.PiMediaFields.displayValue(value), 2));
                info.append(element('summary', '', t('查看原始参数')), data); preview.append(info);
            }
            updateSelection(); updateNavigation();
            preview.tabIndex = -1; preview.focus({ preventScroll: true }); preview.scrollIntoView({ block: 'start' });
        }
        return { begin, setHistory, open, card, close, current: () => selected };
    }
    window.PiMediaGallery = { create };
})();
