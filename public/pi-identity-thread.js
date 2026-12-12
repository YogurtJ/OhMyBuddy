// "以身份新建…" in a Pi Agent project (M4-6, D-025): pick one of the user's identities (assistant
// identities and Bots) for a new, ordinary Pi thread in a real project folder. The thread uses the
// identity's personality, memory and skills; it is not a Bot chat, and Pi Agent's own tools and
// permissions apply. Returns the chosen profile ID, or null when cancelled.
(() => {
    'use strict';
    const t = (text, ...values) => globalThis.PiI18n?.t?.(text, ...values) || String(text).replace(/\{(\d+)\}/g, (_, i) => values[i] ?? '');
    const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text != null) node.textContent = text; return node; };
    const LAST = 'pivane.identityThread.last';
    let open = null;

    function remembered() { try { return localStorage.getItem(LAST) || ''; } catch { return ''; } }
    function remember(id) { try { localStorage.setItem(LAST, id); } catch {} }

    // choose({ apiFetch, projectName }) → Promise<string|null>
    function choose({ apiFetch, projectName, preferredId, onCreate }) {
        if (open) return Promise.resolve(null);
        const focus = document.activeElement;
        const dialog = el('dialog', 'pi-identity-thread');
        dialog.setAttribute('aria-labelledby', 'pi-identity-thread-title');
        const form = el('form'); form.method = 'dialog';
        const icon = name => { const mark = el('i', name); mark.ariaHidden = 'true'; return mark; };
        const header = el('header'), heading = el('div');
        const title = el('h2', null, t('选择身份')); title.id = 'pi-identity-thread-title';
        const project = el('p', 'pi-identity-thread-project'); project.title = projectName;
        project.append(icon('fa-regular fa-folder'), document.createTextNode(projectName));
        const close = el('button', 'pi-identity-thread-close'); close.type = 'button';
        close.title = close.ariaLabel = t('关闭'); close.append(icon('fa-solid fa-xmark'));
        close.addEventListener('click', () => finish(null));
        heading.append(title, project); header.append(heading, close);
        const note = el('details', 'pi-identity-thread-note'); note.hidden = true;
        const summary = el('summary'); summary.append(icon('fa-solid fa-circle-info'), document.createTextNode(t('使用工作台的工具和权限')), icon('fa-solid fa-chevron-down'));
        note.append(summary, el('p', null, t('沿用所选身份的性格、记忆和技能，不受伙伴的做事方式限制。此聊天只保存在工作台。')));
        const search = el('input', 'pi-identity-thread-search'); search.type = 'search'; search.hidden = true;
        search.placeholder = search.ariaLabel = t('搜索身份');
        const list = el('div', 'pi-identity-thread-list'); list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-labelledby', title.id);
        list.append(el('p', 'pi-identity-thread-state', t('正在读取…')));
        const actions = el('div', 'pi-identity-thread-actions');
        const cancel = el('button', 'settings-secondary-button', t('取消')); cancel.type = 'button';
        const create = el('button', 'settings-primary-button', t('新聊天')); create.type = 'submit'; create.disabled = true;
        const add = el('button', 'pi-identity-thread-add'); add.type = 'button';
        add.append(icon('fa-solid fa-plus'), document.createTextNode(t('创建身份')));
        add.addEventListener('click', () => { finish(null); onCreate(); });
        actions.hidden = true; actions.append(add, cancel, create);
        form.append(header, search, list, note, actions);
        dialog.append(form);
        let chosen = '';
        const pick = () => { chosen = list.querySelector('input:checked')?.value || ''; create.disabled = !chosen; };

        async function load() {
            list.replaceChildren(el('p', 'pi-identity-thread-state', t('正在读取…')));
            create.disabled = true;
            try {
                const data = await apiFetch('/api/pi/profiles');
                if (!dialog.open) return;
                const profiles = (data?.profiles || []).filter(profile => profile && profile.enabled && profile.trashedAt === undefined);
                if (!profiles.length) {
                    const empty = el('div', 'pi-identity-thread-state');
                    add.classList.add('settings-primary-button');
                    empty.append(icon('fa-regular fa-user'), el('strong', null, t('暂无可用身份')), add);
                    list.replaceChildren(empty);
                    return;
                }
                actions.hidden = note.hidden = false;
                const last = preferredId || remembered();
                const preferred = profiles.some(profile => profile.id === last) ? last : profiles[0].id;
                list.replaceChildren(...profiles.map(profile => {
                    const row = el('label', 'pi-identity-thread-row');
                    const input = el('input'); input.type = 'radio'; input.name = 'pi-identity-thread'; input.value = profile.id; input.checked = profile.id === preferred;
                    const face = globalThis.PiAvatar ? globalThis.PiAvatar.render(profile, 'pi-identity-avatar') : el('span', 'pi-identity-avatar', (profile.name || '?').slice(0, 1));
                    const copy = el('span', 'pi-identity-thread-copy');
                    const name = el('strong', null, profile.name);
                    if (profile.bot) name.append(el('span', 'pi-identity-thread-tag', t('伙伴')));
                    copy.append(name);
                    if (profile.description) copy.append(el('small', null, profile.description));
                    row.append(input, face, copy, icon('fa-solid fa-check'));
                    return row;
                }));
                if (profiles.length > 6) {
                    const rows = [...list.children], empty = el('p', 'pi-identity-thread-state', t('没有匹配的身份'));
                    search.hidden = false; empty.hidden = true; list.append(empty);
                    search.addEventListener('input', () => {
                        const query = search.value.trim().toLocaleLowerCase();
                        for (const row of rows) row.hidden = !row.textContent.toLocaleLowerCase().includes(query);
                        const visible = rows.filter(row => !row.hidden);
                        empty.hidden = visible.length > 0;
                        if (!visible.some(row => row.querySelector('input').checked)) {
                            for (const row of rows) row.querySelector('input').checked = row === visible[0];
                        }
                        pick(); list.scrollTop = 0;
                    });
                }
                pick();
            } catch (error) {
                if (!dialog.open) return;
                const failed = el('div', 'pi-identity-thread-state');
                const retry = el('button', 'settings-secondary-button', t('重试')); retry.type = 'button';
                retry.addEventListener('click', () => void load());
                failed.append(el('p', null, t('读取身份失败：{0}', error.message || '')), retry);
                list.replaceChildren(failed);
            }
        }

        let resolver;
        const finish = value => {
            if (!open) return;
            open = null; dialog.close(); dialog.remove();
            if (focus?.isConnected) focus.focus({ preventScroll: true });
            if (value) remember(value);
            resolver(value);
        };
        list.addEventListener('change', pick);
        cancel.addEventListener('click', () => finish(null));
        dialog.addEventListener('cancel', event => { event.preventDefault(); finish(null); });
        form.addEventListener('submit', event => { event.preventDefault(); if (chosen) finish(chosen); });
        return new Promise(resolve => {
            resolver = resolve; open = dialog;
            document.body.append(dialog); dialog.showModal(); close.focus();
            void load().then(() => {
                if (dialog.open && document.activeElement === close) (list.querySelector('input:checked,button') || close).focus();
            });
        });
    }

    // Keep the return target in this tab only. Leaving the creation route invalidates it.
    let pending = null;
    function createForProject(resume) {
        pending = resume;
        if (window.PiWorkspaceRoute.navigate('profiles', { section: 'new' }) === false) pending = null;
    }
    window.addEventListener('workspace:tabchanged', ({ detail: { tab, params } }) => {
        if (tab !== 'chat') open?.dispatchEvent(new Event('cancel'));
        if (!['loading', 'profiles'].includes(tab) || params?.get('section') !== 'new') pending = null;
    });
    function takeReturn() {
        const resume = pending; pending = null;
        if (resume) return id => {
            const route = window.PiWorkspaceRoute;
            if (route.current().tab === 'profiles' && route.returnToConversation() !== false && route.current().tab === 'chat') resume(id);
        };
    }
    globalThis.PiIdentityThread = Object.freeze({ choose, createForProject, takeReturn, cancel: () => open?.dispatchEvent(new Event('cancel')) });
})();
