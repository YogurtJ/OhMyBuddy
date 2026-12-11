(() => {
    const t = globalThis.PiI18n?.t || ((text, ...values) => text.replace(/\{(\d+)\}/g, (_, index) => values[index] ?? `{${index}}`));
    const node = (tag, text, className) => { const n = document.createElement(tag); if (text) n.textContent = text; if (className) n.className = className; return n; };
    const id = prefix => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    function create({ apiFetch }) {
        const section = document.getElementById('settings-speech');
        const body = document.getElementById('settings-transcription-body');
        let snapshot, epoch = 0, busy = false, noticeText = '';
        const action = (label, fn, primary = false) => { const b = node('button', label, primary ? 'settings-primary-button' : 'settings-secondary-button'); b.type = 'button'; b.addEventListener('click', fn); return b; };
        const message = (text, error = false, container = body) => { const p = node('p', text, error ? 'lab-error' : 'settings-help'); p.setAttribute('role', error ? 'alert' : 'status'); container.append(p); return p; };
        const configured = () => window.dispatchEvent(new CustomEvent('transcription:configured'));
        const stamp = () => ({ confirmed: true, expectedRevision: snapshot.revision });
        function protocolLabel(protocolId) {
            const match = (snapshot?.transcriptionProtocols || []).find(item => item.id === protocolId);
            return match ? t(match.name) : protocolId || '';
        }
        function activeModelId() {
            const available = snapshot?.availableModels || [];
            if (!available.length) return '';
            if (snapshot.preferences?.defaultModelId && available.some(model => model.id === snapshot.preferences.defaultModelId)) {
                return snapshot.preferences.defaultModelId;
            }
            const preferred = (() => { try { return localStorage.getItem('pi.web.transcriptionModel') || ''; } catch { return ''; } })();
            if (preferred && available.some(model => model.id === preferred)) return preferred;
            if (snapshot.defaultModelId && available.some(model => model.id === snapshot.defaultModelId)) return snapshot.defaultModelId;
            return available[0].id;
        }
        function field(form, label, type = 'text', value = '', choices) {
            const wrap = node('label'), title = node('span', label);
            const input = node(type === 'select' ? 'select' : 'input');
            if (choices) for (const option of choices) input.append(new Option(option.label, option.value));
            if (type !== 'select') input.type = type;
            input.value = value; input.setAttribute('aria-label', label); input.maxLength = type === 'password' ? 32768 : 2000;
            wrap.append(title, input); form.append(wrap); return { input, wrap };
        }
        async function load(statusMessage = '') {
            const view = ++epoch; noticeText = statusMessage; body.replaceChildren(); message(t("正在读取转录模型…"));
            if (window.PiSkeleton) body.innerHTML = window.PiSkeleton.html('list', { rows: 3, label: t("正在读取转录模型…") });
            try {
                const data = await apiFetch('/api/pi/composer/transcription/settings');
                if (view !== epoch || section.hidden) return;
                snapshot = data; render();
            } catch (error) {
                if (view !== epoch || section.hidden) return;
                body.replaceChildren(); message(error.message, true); body.append(action(t("刷新列表"), () => load()));
            }
        }
        async function savePreferences(patch, successMessage) {
            if (busy || !snapshot?.preferencesSupported || !snapshot.preferences) return false;
            const view = epoch; busy = true;
            try {
                const saved = await apiFetch('/api/pi/composer/transcription/preferences', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...patch, expectedRevision: snapshot.preferences.revision })
                });
                if (patch.defaultModelId) { try { localStorage.setItem('pi.web.transcriptionModel', patch.defaultModelId); } catch {} }
                configured();
                if (view === epoch && !section.hidden) {
                    snapshot.preferences = saved.preferences;
                    snapshot.defaultModelId = saved.defaultModelId;
                    if (saved.catalog) snapshot.availableModels = saved.catalog.models;
                    const disabled = new Set(saved.preferences?.disabledNativeModels || []);
                    if (Array.isArray(snapshot.nativeModels)) {
                        snapshot.nativeModels = snapshot.nativeModels.map(item => ({ ...item, disabled: disabled.has(item.id) }));
                    }
                    noticeText = successMessage;
                    render();
                }
                return true;
            } catch (error) {
                if (view === epoch && !section.hidden) {
                    noticeText = '';
                    message(error.message, true);
                    body.append(action(t("刷新列表"), () => load()));
                }
                return false;
            } finally { busy = false; }
        }
        async function selectDefault(modelId) {
            try { localStorage.setItem('pi.web.transcriptionModel', modelId); } catch {}
            if (snapshot?.preferencesSupported && snapshot.preferences) {
                await savePreferences({ defaultModelId: modelId }, t("默认转录模型已保存，所有设备生效。"));
            } else {
                configured();
                noticeText = t("默认转录模型已保存到当前浏览器。");
                render();
            }
        }
        function render() {
            body.replaceChildren();
            const available = snapshot.availableModels || [];
            const active = activeModelId();
            const canPersist = Boolean(snapshot.preferencesSupported && snapshot.preferences);
            const control = node('div', '', 'transcription-default');
            const select = field(control, t("录音转录模型"), 'select', '', available.map(model => ({ value: model.id, label: model.name }))).input;
            select.id = 'settings-transcription-model';
            if (!available.length) { select.append(new Option(t("没有可用的转录模型。"), '')); select.disabled = true; }
            else select.value = active;
            select.addEventListener('change', () => { void selectDefault(select.value); });
            body.append(control);
            if (noticeText) {
                const status = node('p', noticeText, 'mc-notice transcription-notice');
                status.setAttribute('role', 'status');
                body.append(status);
            }
            if (!available.length) message(t("添加转录模型后，点击输入框的麦克风即可录音。"));
            else message(canPersist ? t("选择后保存到此实例，所有设备生效；录音结束后，文字会加入草稿。") : t("选择后自动保存到当前浏览器；录音结束后，文字会加入草稿。"));

            const managedHeading = node('div', '', 'transcription-group-head');
            managedHeading.append(node('h4', t("手动接入的转录模型")));
            body.append(managedHeading);
            const managedList = snapshot.transcriptionModels || [];
            if (!managedList.length) {
                message(t("还没有手动添加的转录模型；可以复用已有语音服务，或接入新服务。"));
            }
            for (const definition of managedList) {
                const provider = snapshot.providers.find(item => item.id === definition.providerId);
                const selectionId = `asr:${definition.providerId}:${definition.id}`;
                const usable = available.some(item => item.id === selectionId);
                const isDefault = active === selectionId;
                const row = node('article', '', 'transcription-model-row');
                const info = node('div');
                const titleLine = node('div', '', 'transcription-title-line');
                titleLine.append(node('strong', definition.name));
                if (isDefault) titleLine.append(node('span', t("当前默认"), 'transcription-badge active'));
                else if (!usable) titleLine.append(node('span', t("缺少 Key"), 'transcription-badge muted'));
                info.append(titleLine, node('small', [provider?.name || '', definition.remoteModel, protocolLabel(definition.protocol)].filter(Boolean).join(' · ')));
                const buttons = node('div', '', 'transcription-actions');
                if (usable && !isDefault) buttons.append(action(t("设为默认"), () => void selectDefault(selectionId)));
                buttons.append(action(t("编辑"), () => edit(definition)), action(t("删除"), () => remove(definition)));
                row.append(info, buttons); body.append(row);
            }
            const addRow = node('div', '', 'transcription-add-row');
            addRow.append(action(t("添加转录模型"), () => edit(), true));
            body.append(addRow);

            const nativeModels = snapshot.nativeModels || [];
            if (nativeModels.length) {
                const nativeGroup = node('section', '', 'transcription-native-group');
                nativeGroup.append(node('h4', t("来自对话服务商的自动发现模型")));
                message(t("这些模型来自“服务商与模型”中已配置的对话服务商；隐藏后不会出现在输入框转录列表中，不影响聊天模型。"), false, nativeGroup);
                const disabledList = snapshot.preferences?.disabledNativeModels || [];
                for (const model of nativeModels) {
                    const isDefault = !model.disabled && active === model.id;
                    const row = node('article', '', 'transcription-model-row' + (model.disabled ? ' is-disabled' : ''));
                    const info = node('div');
                    const titleLine = node('div', '', 'transcription-title-line');
                    titleLine.append(node('strong', model.name));
                    if (model.disabled) titleLine.append(node('span', t("已隐藏"), 'transcription-badge muted'));
                    else if (isDefault) titleLine.append(node('span', t("当前默认"), 'transcription-badge active'));
                    else titleLine.append(node('span', t("自动发现"), 'transcription-badge'));
                    info.append(titleLine, node('small', [model.provider, model.modelId, protocolLabel(model.protocol)].filter(Boolean).join(' · ')));
                    const buttons = node('div', '', 'transcription-actions');
                    if (canPersist) {
                        if (model.disabled) {
                            buttons.append(action(t("恢复显示"), () => {
                                const next = disabledList.filter(item => item !== model.id);
                                void savePreferences({ disabledNativeModels: next }, t("已恢复显示该转录模型。"));
                            }));
                        } else {
                            if (!isDefault) buttons.append(action(t("设为默认"), () => void selectDefault(model.id)));
                            buttons.append(action(t("隐藏"), () => {
                                const next = [...new Set([...disabledList, model.id])];
                                void savePreferences({ disabledNativeModels: next }, t("已隐藏该转录模型，聊天模型不受影响。"));
                            }));
                        }
                    } else if (!isDefault && !model.disabled) {
                        buttons.append(action(t("设为默认"), () => void selectDefault(model.id)));
                    }
                    row.append(info, buttons);
                    nativeGroup.append(row);
                }
                body.append(nativeGroup);
            }
        }
        function edit(existing) {
            const view = ++epoch; noticeText = ''; body.replaceChildren();
            const form = node('form', '', 'transcription-form');
            const provider = field(form, t("语音服务"), 'select', existing?.providerId || '', [{ value: '', label: t("新建语音服务") }, ...snapshot.providers.map(p => ({ value: p.id, label: p.name }))]);
            const remote = field(form, t("转录模型 ID"), 'text', existing?.remoteModel || ''); remote.input.required = true; remote.input.maxLength = 500;
            const name = field(form, t("显示名称"), 'text', existing?.name || ''); name.input.maxLength = 200; name.input.placeholder = t("可留空，使用模型 ID");
            const url = field(form, t("服务地址"), 'url'); url.input.placeholder = 'https://api.example.com/v1';
            const key = field(form, 'API Key', 'password'); key.input.autocomplete = 'new-password';
            const advanced = node('details'); advanced.append(node('summary', t("协议与认证")));
            const fields = node('div', '', 'transcription-form');
            const protocol = field(fields, t("转录协议"), 'select', existing?.protocol || snapshot.transcriptionProtocols[0].id, snapshot.transcriptionProtocols.map(item => ({ value: item.id, label: t(item.name) })));
            const auth = field(fields, t("认证方式"), 'select', 'bearer', [{ value: 'bearer', label: 'Bearer API Key' }, { value: 'header', label: t("自定义 Key Header") }, { value: 'none', label: t("无需 Key") }]);
            const header = field(fields, t("Key Header 名称"), 'text', 'api-key');
            advanced.append(fields); form.append(advanced);
            const hint = node('p', t("服务地址、模型 ID 和协议由你的语音服务提供；保存不会发送录音。"), 'settings-help');
            form.append(hint); body.append(form);
            let protocolEdited = Boolean(existing);
            protocol.input.addEventListener('change', () => { protocolEdited = true; });
            function authView() {
                const needsKey = !provider.input.value && auth.input.value !== 'none';
                key.wrap.hidden = !needsKey; key.input.required = needsKey; key.input.disabled = !needsKey;
                header.wrap.hidden = provider.input.value !== '' || auth.input.value !== 'header';
                header.input.required = !header.wrap.hidden; header.input.disabled = header.wrap.hidden;
            }
            function providerView() {
                const selected = snapshot.providers.find(p => p.id === provider.input.value);
                url.input.value = selected?.baseUrl || ''; url.input.readOnly = Boolean(selected); url.input.required = !selected;
                auth.wrap.hidden = Boolean(selected); authView();
                if (selected && !protocolEdited) {
                    const host = new URL(selected.baseUrl).hostname;
                    const mimo = ['api.xiaomimimo.com', 'token-plan-cn.xiaomimimo.com', 'token-plan-sgp.xiaomimimo.com', 'token-plan-ams.xiaomimimo.com'].includes(host);
                    const qwen = host === 'dashscope.aliyuncs.com' || host === 'dashscope-intl.aliyuncs.com' || host === 'token-plan.maas.qianwenaiapi.com' || /^[a-z0-9-]+\.(?:cn-beijing|ap-southeast-1)\.maas\.aliyuncs\.com$/i.test(host);
                    const assembly = ['api.assemblyai.com', 'api.eu.assemblyai.com'].includes(host);
                    protocol.input.value = mimo ? 'mimo' : qwen ? 'qwen-asr' : assembly ? 'assemblyai-file' : 'openai';
                    if (qwen && !remote.input.value.trim()) remote.input.value = 'qwen-audio-3.0-asr-flash';
                    if (assembly && !remote.input.value.trim()) remote.input.value = 'universal-2';
                }
                hint.textContent = selected ? t("复用此服务已保存的地址和凭据；管理语音服务可修改共享配置。") : t("服务地址、模型 ID 和协议由你的语音服务提供；保存不会发送录音。");
            }
            provider.input.addEventListener('change', providerView); auth.input.addEventListener('change', authView); providerView();
            url.input.addEventListener('change', () => {
                if (provider.input.value || protocolEdited) return;
                let host; try { host = new URL(url.input.value).hostname; } catch { return; }
                if (['api.xiaomimimo.com', 'token-plan-cn.xiaomimimo.com', 'token-plan-sgp.xiaomimimo.com', 'token-plan-ams.xiaomimimo.com'].includes(host)) {
                    protocol.input.value = 'mimo'; auth.input.value = 'header'; header.input.value = 'api-key'; authView();
                } else if (host === 'dashscope.aliyuncs.com' || host === 'dashscope-intl.aliyuncs.com' || host === 'token-plan.maas.qianwenaiapi.com' || /^[a-z0-9-]+\.(?:cn-beijing|ap-southeast-1)\.maas\.aliyuncs\.com$/i.test(host)) {
                    protocol.input.value = 'qwen-asr'; auth.input.value = 'bearer'; authView();
                    if (!remote.input.value.trim()) remote.input.value = 'qwen-audio-3.0-asr-flash';
                } else if (['api.assemblyai.com', 'api.eu.assemblyai.com'].includes(host)) {
                    protocol.input.value = 'assemblyai-file'; auth.input.value = 'header'; header.input.value = 'Authorization'; authView();
                    if (!remote.input.value.trim()) remote.input.value = 'universal-2';
                }
            });
            const save = action(t("保存转录模型"), async () => {
                if (busy || !form.reportValidity()) return;
                if (!provider.input.value && auth.input.value !== 'none' && !key.input.value.trim()) { key.input.required = true; key.input.reportValidity(); return; }
                const providerId = provider.input.value || id('speech-');
                const model = { id: existing?.id || id('model-'), providerId, name: (name.input.value.trim() || remote.input.value.trim()).slice(0, 200), remoteModel: remote.input.value.trim(), protocol: protocol.input.value };
                const input = { ...stamp(), model };
                if (!provider.input.value) {
                    input.provider = { id: providerId, name: (name.input.value.trim() || remote.input.value.trim()).slice(0, 200), baseUrl: url.input.value.trim(),
                        auth: auth.input.value === 'header' ? { mode: 'header', header: header.input.value.trim(), prefix: '' } : { mode: auth.input.value }, probePath: '/models', modelsPath: '/models', downloadOrigins: [] };
                    if (auth.input.value !== 'none') input.apiKey = key.input.value.trim();
                }
                key.input.value = ''; busy = true; save.disabled = true;
                try {
                    const data = await apiFetch('/api/pi/composer/transcription/models', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
                    if (model.protocol !== 'assemblyai-file') try { localStorage.setItem('pi.web.transcriptionModel', data.modelId); } catch {}
                    if (!existing && snapshot.preferencesSupported && snapshot.preferences && data.modelId) {
                        try {
                            await apiFetch('/api/pi/composer/transcription/preferences', {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ defaultModelId: data.modelId, expectedRevision: snapshot.preferences.revision })
                            });
                        } catch {}
                    }
                    configured();
                    if (view === epoch && !section.hidden) {
                        await load(t("转录模型已保存，可以直接录音。"));
                    }
                } catch (error) {
                    if (view === epoch && !section.hidden) { message(error.message + t("；请刷新列表核对保存状态后再操作。"), true); body.append(action(t("刷新列表"), () => load())); }
                } finally { busy = false; save.disabled = false; }
            }, true);
            form.addEventListener('submit', e => { e.preventDefault(); save.click(); });
            const buttons = node('div', '', 'transcription-actions'); buttons.append(action(t("取消"), () => { key.input.value = ''; epoch++; render(); }), save); body.append(buttons);
        }
        async function remove(model) {
            if (busy || !confirm(t("删除此转录模型？共享服务和凭据会保留。"))) return;
            const view = epoch; busy = true;
            try { await apiFetch('/api/pi/composer/transcription/models/' + encodeURIComponent(model.id), { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(stamp()) }); configured(); if (view === epoch) await load(t("转录模型已删除。")); }
            catch (error) { if (view === epoch) message(error.message, true); }
            finally { busy = false; }
        }
        function close() {
            epoch++; noticeText = ''; section.hidden = true;
            body.querySelectorAll('input[type="password"]').forEach(input => { input.value = ''; });
            body.replaceChildren();
        }
        document.getElementById('settings-transcription-refresh').addEventListener('click', () => load());
        window.addEventListener('media-connections:section', event => {
            if (event.detail?.section === 'asr') { section.hidden = false; void load(); }
            else close();
        });
        const dialog = document.getElementById('lab-connections-dialog');
        dialog.addEventListener('close', () => { if (!dialog.open) close(); });
        window.addEventListener('media-lab:configured', () => { if (!section.hidden) void load(); });
    }
    window.PiTranscriptionSettings = { create };
})();
