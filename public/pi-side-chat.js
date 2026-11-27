(() => {
    const translateUi = globalThis.PiI18n?.t || ((text, ...values) => text.replace(/\{(\d+)\}/g, (_, index) => values[index] ?? `{${index}}`));
    const $ = id => document.getElementById(id);
    const textOf = message => typeof message?.content === 'string' ? message.content : (message?.content || []).filter(block => block.type === 'text').map(block => block.text).join('\n');
    const imagesOf = message => Array.isArray(message?.content) ? message.content.filter(block => block?.type === 'image') : Array.isArray(message?.images) ? message.images : [];
    const tokenText = value => typeof value === 'number' && Number.isFinite(value) ? value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value) : '--';
    const randomRequestId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2, '0')).join('');
    const unescapeAttr = value => String(value).replace(/&(amp|lt|gt|quot|apos);/g, (_, entity) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[entity]));
    const SIDE_USER_FOLD_LIMITS = { chars: 480, lines: 10 };
    const ACTIVITY_SLOW_MS = 30000;
    const messageTimeFormat = new Intl.DateTimeFormat(globalThis.PiI18n?.locale || 'zh-CN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const messageFullTimeFormat = new Intl.DateTimeFormat(globalThis.PiI18n?.locale || 'zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    const formatElapsed = ms => {
        const seconds = Math.max(0, Math.floor(ms / 1000));
        return seconds < 60 ? translateUi('{0} 秒', seconds) : translateUi('{0} 分 {1} 秒', Math.floor(seconds / 60), seconds % 60);
    };
    const formatToolArgs = args => {
        if (typeof args === 'string') return args;
        try { return JSON.stringify(args || {}, null, 2); }
        catch { return String(args || ''); }
    };
    const pathLeaf = value => {
        const parts = String(value || '').split(/[\\/]/).filter(Boolean);
        return parts.at(-1) || String(value || '');
    };
    const firstLine = (value, limit = 120) => String(value || '').trim().split(/\r?\n/)[0].slice(0, limit);
    const describeSideTool = (name, rawArgs) => {
        const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};
        const toolName = String(name || 'tool');
        let icon = 'fa-wrench', label = toolName, target = '', fullTarget = '';
        if (toolName === 'read') {
            icon = 'fa-file-lines'; label = '读取';
            fullTarget = typeof args.path === 'string' ? args.path : '';
            const range = args.offset ? `:${args.offset}${args.limit ? `-${Number(args.offset) + Number(args.limit) - 1}` : '+'}` : '';
            target = fullTarget ? `${pathLeaf(fullTarget)}${range}` : '';
        } else if (toolName === 'edit') {
            icon = 'fa-pen-to-square'; label = '编辑';
            fullTarget = typeof args.path === 'string' ? args.path : '';
            target = fullTarget ? pathLeaf(fullTarget) : '';
        } else if (toolName === 'write') {
            icon = 'fa-file-pen'; label = '写入';
            fullTarget = typeof args.path === 'string' ? args.path : '';
            target = fullTarget ? pathLeaf(fullTarget) : '';
        } else if (toolName === 'bash' || toolName === 'powershell') {
            icon = 'fa-terminal'; label = '运行命令';
            fullTarget = typeof args.command === 'string' ? args.command.trim() : '';
            target = firstLine(fullTarget);
        } else if (toolName === 'grep') {
            icon = 'fa-magnifying-glass'; label = '搜索';
            const pattern = firstLine(args.pattern, 80);
            const scope = typeof args.path === 'string' && args.path ? ` · ${pathLeaf(args.path)}` : '';
            target = pattern ? `${pattern}${scope}` : (typeof args.path === 'string' ? pathLeaf(args.path) : '');
            fullTarget = [args.pattern, args.path].filter(Boolean).join(' · ');
        } else if (toolName === 'find') {
            icon = 'fa-folder-tree'; label = '查找文件';
            fullTarget = [args.pattern, args.path].filter(Boolean).join(' · ');
            target = firstLine(args.pattern || pathLeaf(args.path) || '.', 80);
        } else if (toolName === 'ls') {
            icon = 'fa-folder-open'; label = '查看目录';
            fullTarget = typeof args.path === 'string' && args.path ? args.path : '.';
            target = pathLeaf(fullTarget) || '.';
        } else if (toolName === 'read_document') {
            icon = 'fa-book-open'; label = '读取文档';
            fullTarget = [args.sheet, args.id].filter(Boolean).join(' · ');
            target = firstLine(args.sheet || args.id || '', 80);
        } else if (toolName === 'get_attachment') {
            icon = 'fa-paperclip'; label = '取用附件';
            fullTarget = typeof args.id === 'string' ? args.id : '';
            target = firstLine(fullTarget, 80);
        }
        return { icon, label: label === toolName ? toolName : translateUi(label), target, fullTarget: fullTarget || target, rawName: toolName };
    };

    function createThread(host, root, manager) {
    const $ = id => root.querySelector(`#${id}`);
    class SideThread {
        constructor(host) {
            this.root = root;
            this.manager = manager;
            this.host = host;
            this.enabled = false;
            this.generation = 0;
            this.revision = 0;
            this.requests = new Map();
            this.nextId = 0;
            this.connected = false;
            this.busy = false;
            this.messages = [];
            this.history = [];
            this.limits = { messageCharacters: 8000 };
            this.phase = 'draft';
            this.toolEvents = new Map();
            this.userTextState = new Map();
            this.activityPhase = null;
            this.activityTimer = null;
            this.toolMode = manager.toolsEnabled ? 'assist' : 'none';
            this.toolAccess = 'read';
            this.input = $('pi-side-input');
            if (this.input) this.input.rows = 1;
            this.fileInput = $('pi-side-file');
            this.attachButton = $('pi-side-attach');
            this.quotes = [];
            this.files = [];
            this.attachmentEpoch = 0;
            this.attachmentReads = 0;
            this.attachmentQueue = Promise.resolve();
            this.quoteHost = document.createElement('div'); this.quoteHost.className = 'pi-side-quotes';
            this.attachmentHost = document.createElement('div'); this.attachmentHost.className = 'pi-attachments pi-side-attachments hidden';
            $('pi-side-form').before(this.quoteHost, this.attachmentHost);
            if (this.attachButton && this.fileInput) {
                this.attachButton.title = translateUi('添加附件（随侧聊结束释放）');
                this.attachButton.setAttribute('aria-label', translateUi('添加附件'));
                this.attachButton.addEventListener('click', () => { if (!this.attachButton.disabled) this.fileInput.click(); });
                this.fileInput.addEventListener('change', () => {
                    if (this.fileInput.files?.length) void this.handleFiles(this.fileInput.files);
                });
            }
            window.PiAttachments?.bindTransfers({
                zone: root,
                input: this.input,
                onFiles: (files, meta) => this.handleFiles(files, meta),
                onError: message => this.status(message, true)
            });
            this.attachmentHost.addEventListener('click', event => {
                const chip = event.target.closest('[data-attachment-id]');
                if (!chip) return;
                const file = this.files.find(item => item.id === chip.dataset.attachmentId);
                if (!file) return;
                if (event.target.closest('[data-remove-attachment]')) {
                    this.files = this.files.filter(item => item !== file);
                    this.renderAttachments();
                    this.controls();
                    return;
                }
                if (event.target.closest('[data-preview-attachment]')) void this.previewAttachment(file);
            });
            this.content = $('pi-side-messages');
            this.source = $('pi-side-source');
            this.scroll = new window.PiTranscriptScroll({ viewport: $('pi-side-transcript'), content: $('pi-side-content'),
                track: $('pi-side-track'), thumb: $('pi-side-thumb'), latest: $('pi-side-latest') });
            $('pi-side-reference').addEventListener('toggle', () => this.scroll.update());
            $('pi-side-refresh').querySelector('span').textContent = translateUi('更新背景并新开');
            $('pi-side-refresh').title = translateUi('更新背景并新开');
            $('pi-side-refresh').addEventListener('click', () => this.run(() => this.newSegment({ mode: this.fullContext ? 'context' : 'recent', count: 6 })));
            $('pi-side-new').textContent = translateUi('新开侧聊');
            $('pi-side-new').addEventListener('click', () => this.run(() => this.newSegment()));
            this.source.addEventListener('change', () => this.run(async () => {
                if (!await this.newSegment(this.options())) this.source.value = this.referenceValue || this.defaultSource();
            }));
            $('pi-side-end').addEventListener('click', () => this.run(() => this.end()));
            $('pi-side-stop').addEventListener('click', () => this.run(async () => { await this.request('abort', {}, 65000); await this.synchronize(); }));
            $('pi-side-parent-state').addEventListener('click', () => this.host.focusMain());
            $('pi-side-form').addEventListener('submit', event => { event.preventDefault(); void this.send(); });
            this.input.addEventListener('input', () => { this.resizeInput(); this.controls(); });
            const footerMeta = document.createElement('div'); footerMeta.className = 'pi-side-footer-meta';
            const usageNode = $('pi-side-usage');
            const localNote = document.createElement('p'); localNote.className = 'pi-side-local-note';
            localNote.textContent = translateUi('临时侧聊 · 刷新后不保留');
            usageNode.before(footerMeta);
            footerMeta.append(usageNode, localNote);
            this.input.addEventListener('keydown', event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); void this.send(); }
            });
            $('pi-side-transcript').addEventListener('click', event => {
                const codeCopy = event.target.closest('.pi-code-copy');
                if (codeCopy) {
                    const code = codeCopy.parentElement?.querySelector('code')?.textContent || '';
                    this.run(async () => {
                        await host.copyText(code);
                        codeCopy.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>';
                        setTimeout(() => { codeCopy.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i>'; }, 1200);
                    });
                    return;
                }
                const button = event.target.closest('[data-side-action]');
                if (!button) return;
                this.run(async () => {
                    if (button.dataset.sideAction === 'copy' || button.dataset.sideAction === 'copy-user') {
                        await host.copyText(button._sideText);
                        button.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>';
                        setTimeout(() => { button.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i>'; }, 1200);
                    }
                });
            });
            $('pi-side-model-controls').hidden = !manager.modelsEnabled;
            $('pi-side-model-select').setAttribute('aria-label', translateUi('侧聊模型'));
            this.input.placeholder = translateUi('想问些什么？');
            $('pi-side-reference-label').textContent = translateUi('背景与模型');
            $('pi-side-info').title = translateUi('关于侧聊');
            $('pi-side-info').setAttribute('aria-label', translateUi('关于侧聊'));
            $('pi-side-info-title').textContent = translateUi('关于侧聊');
            $('pi-side-info-close').title = translateUi('关闭说明');
            $('pi-side-info-close').setAttribute('aria-label', translateUi('关闭说明'));
            for (const text of [
                '独立讨论，不打断主对话；可以参考主对话，也可以单独聊。',
                '新开侧聊不会继承此前讨论，需要的内容请自行复制。',
                '闲置 12 小时后结束运行。记录和上传附件仅留在当前侧聊，结束、刷新或关页后自动释放。',
                '修改文件或运行命令前，需要你确认。主侧共享文件，请避免同时修改同一处。'
            ]) { const item = document.createElement('li'); item.textContent = translateUi(text); $('pi-side-info-points').append(item); }
            $('pi-side-info').addEventListener('click', () => this.toggleInfo());
            $('pi-side-info-close').addEventListener('click', () => this.toggleInfo(false, true));
            root.addEventListener('keydown', event => {
                if (event.key === 'Escape' && !$('pi-side-info-panel').hidden) {
                    event.preventDefault(); event.stopPropagation(); this.toggleInfo(false, true);
                }
            });
            this.pickerId = `pi-side-model-dialog-${manager.nextPickerId++}`;
            $('pi-side-thinking-select').addEventListener('change', () => this.run(() => this.changeModel(true)));
            this.speedSelect = document.createElement('select'); this.speedSelect.className = 'pi-side-speed-select'; this.speedSelect.hidden = true;
            this.speedSelect.setAttribute('aria-label', translateUi('速度')); $('pi-side-model-controls').append(this.speedSelect);
            this.speedSelect.addEventListener('change', () => this.run(() => this.changeSpeed()));
            this.render([]);
        }

        identity() { const ctx = this.host.context(); return JSON.stringify([ctx.cwd, ctx.session?.id]); }
        async run(action) { try { return await action(); } catch (error) { if (error.code === 'SIDE_CANCELLED') return false; this.status(error.message, true); this.host.toast(error.message, 'error'); return false; } }
        defaultSource() { return this.fullContext ? 'context' : 'recent-6'; }
        setEnabled(enabled, fullContext = false) {
            this.enabled = enabled; this.fullContext = fullContext;
            $('pi-side-model-controls').hidden = !this.manager.modelsEnabled;
            this.source.querySelector('[value="context"]').hidden = !fullContext;
            for (const value of ['recent-6', 'recent-12']) this.source.querySelector(`[value="${value}"]`).hidden = fullContext;
            if (!this.connected && !this.starting) this.source.value = this.referenceValue || this.defaultSource();
            this.updateParent();
        }
        showPane(mode) { if (this.manager.current === this) this.manager.showPane(mode); }
        updateParent() {
            const ctx = this.host.context();
            this.updateMain();
            $('pi-side-parent-state').dataset.waiting = String(Boolean(ctx.waiting));
            if (!this.retainOnSwitch && this.parentKey && (this.parentKey !== this.identity() || !ctx.connected) && (this.connected || this.starting)) {
                this.dropSocket(); this.starting = null;
                this.status(translateUi("主连接已变化，临时侧聊已结束"), true);
            }
            this.controls();
        }
        updateMain() {
            const ctx = this.host.context();
            const parentState = $('pi-side-parent-state');
            const parentLabel = !ctx.connected ? translateUi('主会话未连接') : ctx.waiting ? translateUi('主会话等待确认') : ctx.busy ? translateUi('主会话处理中') : translateUi('主会话空闲');
            parentState.textContent = parentLabel;
            parentState.dataset.state = !ctx.connected ? 'offline' : ctx.waiting ? 'waiting' : ctx.busy ? 'busy' : 'idle';
            this.input.placeholder = ctx.identity ? translateUi('和 {0} 侧聊', ctx.identity.name) : translateUi('想问些什么？');
            if (this.manager.current === this && this.manager.title) this.manager.title.textContent = ctx.identity ? translateUi('和 {0} 侧聊', ctx.identity.name) : translateUi('侧聊');
        }
        controls() {
            const ready = this.enabled && this.host.context().connected;
            const pending = this.attachmentReads > 0;
            const unconfirmed = this.files.some(file => file.kind === 'pending-upload');
            const locked = Boolean(this.busy || this.sending || this.starting || this.submitting || this.configuring || this.confirmation || this.transitioning);
            $('pi-side-refresh').disabled = !ready || locked || pending;
            $('pi-side-new').disabled = !ready || locked || pending;
            this.source.disabled = !ready || locked || pending;
            const toolModeNode = $('pi-side-tool-mode');
            toolModeNode.textContent = this.toolMode !== 'assist' ? translateUi('无工具') : this.confirmation ? translateUi('等待确认') : this.toolAccess === 'write' ? translateUi('本次可修改') : translateUi('可读取');
            toolModeNode.dataset.access = this.toolMode !== 'assist' ? 'none' : this.confirmation ? 'confirm' : this.toolAccess === 'write' ? 'write' : 'read';
            $('pi-side-end').disabled = !this.hasState() || Boolean(this.transitioning);
            this.input.disabled = !ready || Boolean(this.starting || this.transitioning);
            if (this.attachButton) this.attachButton.disabled = !ready || locked || pending || this.phase === 'expired' || this.phase === 'ended';
            this.attachmentHost.setAttribute('aria-busy', String(pending));
            $('pi-side-send').hidden = this.busy;
            $('pi-side-stop').hidden = !this.busy;
            $('pi-side-stop').disabled = !this.connected;
            $('pi-side-send').disabled = !ready || locked || pending || unconfirmed || this.phase === 'expired' || this.phase === 'ended' || (!this.input.value.trim() && !this.quotes.length && !this.files.length);
            const modelDisabled = !ready || locked || pending || !this.catalog?.length;
            if (this.modelPicker) this.modelPicker.setDisabled(modelDisabled);
            else $('pi-side-model-select').disabled = true;
            $('pi-side-thinking-select').disabled = !ready || locked || pending || !$('pi-side-thinking-select').options.length;
            this.speedSelect.disabled = !this.connected || !ready || locked || pending || !this.modelState?.speed?.levels?.length;
            if (this.configuring) { this.input.disabled = true; $('pi-side-send').disabled = true; if (this.attachButton) this.attachButton.disabled = true; }
            this.renderFeedback();
            this.manager.host.changed?.();
        }
        resizeInput() {
            this.input.style.height = 'auto';
            this.input.style.height = `${Math.min(150, Math.max(24, this.input.scrollHeight))}px`;
        }
        setActivity(next) {
            if (!next) {
                this.activityPhase = null;
                clearInterval(this.activityTimer); this.activityTimer = null;
                this.renderFeedback();
                return;
            }
            const prev = this.activityPhase;
            const same = prev && prev.kind === next.kind && prev.label === next.label && prev.afterTool === next.afterTool && prev.attempt === next.attempt;
            const carryWait = prev && ['sending', 'preparing', 'starting', 'uploading', 'waiting'].includes(prev.kind) && ['preparing', 'starting', 'uploading', 'waiting'].includes(next.kind) && !next.afterTool;
            this.activityPhase = { ...next, since: same || carryWait ? prev.since : (next.since || Date.now()) };
            this.renderFeedback();
        }
        activityText(phase) {
            const plain = Boolean(this.host.context().identity);
            if (plain) {
                if (phase.kind === 'sending') return translateUi('正在发送…');
                if (phase.kind === 'preparing') return translateUi('正在准备只读引用');
                if (phase.kind === 'starting') return translateUi('正在启动侧聊');
                if (phase.kind === 'uploading') return translateUi('正在上传临时附件…');
                if (phase.kind === 'confirm') return translateUi('等你确认');
                if (phase.kind === 'retry') return translateUi('连接不太顺，正在重试（第 {0} 次）', phase.attempt || 1);
                if (phase.kind === 'compacting') return translateUi('正在压缩上下文');
                if (phase.kind === 'tool' || phase.kind === 'toolcall' || phase.afterTool) return translateUi('正在处理');
                return translateUi('正在思考');
            }
            if (phase.kind === 'sending') return translateUi('正在发送…');
            if (phase.kind === 'preparing') return translateUi('正在准备只读引用');
            if (phase.kind === 'starting') return translateUi('正在启动侧聊');
            if (phase.kind === 'uploading') return translateUi('正在上传临时附件…');
            if (phase.kind === 'thinking') return translateUi('正在思考');
            if (phase.kind === 'toolcall') return translateUi('正在准备工具调用');
            if (phase.kind === 'tool') return phase.label ? translateUi('正在执行：{0}', phase.label) : translateUi('正在执行工具');
            if (phase.kind === 'confirm') return translateUi('等待执行确认');
            if (phase.kind === 'retry') return translateUi('请求失败，等待第 {0} 次重试', phase.attempt || 1);
            if (phase.kind === 'compacting') return translateUi('正在压缩上下文');
            return phase.afterTool ? translateUi('正在根据结果继续') : translateUi('正在等待模型响应');
        }
        tickActivity() {
            const feedback = this.content.querySelector('.pi-side-pending-reply');
            const phase = this.activeActivity();
            if (!feedback || !phase) { clearInterval(this.activityTimer); this.activityTimer = null; return; }
            const time = feedback.querySelector('.pi-side-activity-time');
            const hint = feedback.querySelector('.pi-side-activity-hint');
            const now = Date.now();
            if (phase.kind === 'retry') {
                const left = Math.max(0, Math.ceil(((phase.until || now) - now) / 1000));
                if (time) time.textContent = left ? translateUi('{0} 秒后', left) : '';
                if (hint) hint.hidden = true;
                return;
            }
            const spent = now - (phase.since || now);
            if (time) time.textContent = spent >= 2000 ? formatElapsed(spent) : '';
            if (hint) {
                const slow = ['waiting', 'sending', 'preparing', 'starting'].includes(phase.kind) && spent >= ACTIVITY_SLOW_MS;
                hint.hidden = !slow;
                if (slow) hint.textContent = translateUi('响应较慢，可继续等待或停止');
            }
        }
        activeActivity() {
            if (this.confirmation) return { kind: 'confirm', since: this.activityPhase?.kind === 'confirm' ? this.activityPhase.since : Date.now() };
            if (!(this.busy || this.sending)) return null;
            if (this.activityPhase?.kind === 'text' && this.liveNode?.isConnected && this.liveNode.querySelector('.pi-markdown')?.textContent?.trim()) return null;
            return this.activityPhase || { kind: this.sending ? 'sending' : 'waiting', since: Date.now() };
        }
        renderFeedback() {
            let feedback = this.content.querySelector('.pi-side-pending-reply');
            const phase = this.activeActivity();
            const emptyState = this.content.querySelector('.pi-side-empty-state');
            if (emptyState) emptyState.hidden = Boolean(phase);
            if (!phase) {
                feedback?.remove();
                clearInterval(this.activityTimer); this.activityTimer = null;
                return;
            }
            const labelText = this.activityText(phase);
            if (!feedback || feedback.dataset.phase !== phase.kind) {
                feedback?.remove();
                feedback = document.createElement('div');
                feedback.className = 'pi-side-pending-reply';
                feedback.setAttribute('role', 'status');
                feedback.dataset.phase = phase.kind;
                if (phase.kind === 'compacting') {
                    const icon = document.createElement('span'); icon.className = 'pi-side-compact-icon'; icon.setAttribute('aria-hidden', 'true');
                    icon.innerHTML = '<i class="fa-solid fa-compress"></i>';
                    const label = document.createElement('span'); label.className = 'pi-side-activity-label';
                    const time = document.createElement('span'); time.className = 'pi-side-activity-time'; time.setAttribute('aria-hidden', 'true');
                    const bar = document.createElement('span'); bar.className = 'pi-side-compact-bar'; bar.setAttribute('aria-hidden', 'true');
                    feedback.append(icon, label, time, bar);
                } else {
                    const dots = document.createElement('span'); dots.className = 'pi-side-activity-dots'; dots.setAttribute('aria-hidden', 'true');
                    dots.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
                    const label = document.createElement('span'); label.className = 'pi-side-activity-label';
                    const time = document.createElement('span'); time.className = 'pi-side-activity-time'; time.setAttribute('aria-hidden', 'true');
                    const hint = document.createElement('span'); hint.className = 'pi-side-activity-hint'; hint.hidden = true;
                    feedback.append(dots, label, time, hint);
                }
                this.content.append(feedback);
            } else if (feedback !== this.content.lastElementChild) {
                this.content.append(feedback);
            }
            const labelNode = feedback.querySelector('.pi-side-activity-label');
            if (labelNode && labelNode.textContent !== labelText) labelNode.textContent = labelText;
            this.tickActivity();
            if (!this.activityTimer) this.activityTimer = setInterval(() => this.tickActivity(), 1000);
            this.scroll.update();
        }
        showModel(state) {
            this.modelState = state;
            $('pi-side-model').textContent = state.model?.name || state.model?.id || translateUi('侧聊');
            $('pi-side-model').title = `${state.model?.provider}/${state.model?.id}`;
            this.modelPicker?.update(this.catalog || [], state.model, $('pi-side-model-select').disabled);
            $('pi-side-thinking-select').value = state.thinkingLevel || 'off';
            const speed = state.speed, levels = speed?.levels || [];
            this.speedSelect.hidden = levels.length === 0;
            const labels = { auto: translateUi('跟随服务商'), standard: translateUi('标准 Standard'), fast: 'Fast', ultrafast: 'Ultrafast' };
            this.speedSelect.replaceChildren(...levels.map(level => new Option(`${translateUi('速度')} · ${labels[level]}${speed.modes[level] ? ` · ${translateUi('费用 {0}×', speed.modes[level].costMultiplier)}` : ''}`, level)));
            this.speedSelect.value = speed?.level || 'auto';
        }
        async loadModels() {
            if (!this.manager.modelsEnabled) return;
            if (!this.connected && (!this.manager.lifecycleEnabled || !this.host.context().connected)) return;
            const generation = this.generation;
            const data = this.connected ? await this.request('get_side_models') : await this.host.modelOptions();
            if (generation !== this.generation) return;
            this.catalog = data.models;
            this.modelPicker ||= new window.PiModelPicker({ button: $('pi-side-model-select'), id: this.pickerId,
                onSelect: model => this.run(() => this.changeModel(false, model)) });
            if (!this.connected) {
                if (!this.modelState || !this.modelOverride && this.phase === 'draft') this.modelState = { model: data.model, thinkingLevel: data.thinkingLevel || 'off' };
                const chosen = data.models.find(m => m.provider === this.modelState.model?.provider && m.id === this.modelState.model?.id);
                this.showLevels(chosen?.levels || ['off']);
            } else this.showLevels(data.levels);
            if (this.modelState) this.showModel(this.modelState);
            this.controls();
        }
        showLevels(levels) {
            const labels = { off: translateUi("不启用"), minimal: translateUi("极简"), low: translateUi("低"), medium: translateUi("中"), high: translateUi("高"), xhigh: translateUi("极高"), max: translateUi("最大") };
            $('pi-side-thinking-select').setAttribute('aria-label', translateUi('思考等级'));
            $('pi-side-thinking-select').replaceChildren(...levels.map(level => new Option(labels[level] || level, level)));
        }
        async changeSpeed() {
            if (!this.connected || this.configuring || this.busy || this.confirmation || this.starting || this.destroyed) return;
            const speed = this.modelState?.speed, generation = this.generation; if (!speed) return;
            const level = this.speedSelect.value; this.configuring = true; this.controls();
            try {
                const data = await this.request('set_side_speed', { runtimeId: speed.runtimeId, revision: speed.revision, provider: speed.provider, modelId: speed.modelId, level });
                if (generation === this.generation) this.showModel(data.state);
            } finally { if (generation === this.generation) { this.configuring = false; await this.synchronize(); this.controls(); } }
        }
        async changeModel(thinking, selection = this.modelState?.model) {
            if (this.manager.current !== this || this.destroyed || this.busy || this.confirmation || this.configuring || this.submitting || this.starting) return;
            if (!this.connected) {
                const { provider, id } = selection || {};
                const model = this.catalog?.find(m => m.provider === provider && m.id === id);
                if (!model) return;
                const level = $('pi-side-thinking-select').value;
                if (!thinking) this.showLevels(model.levels || ['off']);
                this.modelState = { model, thinkingLevel: (model.levels || ['off']).includes(level) ? level : (model.levels || ['off'])[0] };
                this.modelOverride = true; this.showModel(this.modelState); this.controls(); return;
            }
            const generation = this.generation;
            const { provider, id: modelId } = selection || {};
            this.configuring = true; this.controls();
            try {
                const data = await this.request(thinking ? 'set_side_thinking' : 'set_side_model', thinking ? { thinkingLevel: $('pi-side-thinking-select').value } : { provider, modelId });
                if (generation !== this.generation) return;
                this.modelOverride = true;
                this.limits = data.limits; this.input.maxLength = data.limits.messageCharacters;
                this.showLevels(data.levels); this.showModel(data.state);
                this.status(translateUi('侧聊模型设置已更新，记录保持不变'));
            } finally {
                if (generation === this.generation) { this.configuring = false; await this.synchronize(); this.controls(); }
            }
        }
        toggleInfo(open = $('pi-side-info-panel').hidden, restoreFocus = false) {
            $('pi-side-info-panel').hidden = !open;
            $('pi-side-info').setAttribute('aria-expanded', String(open));
            if (restoreFocus) $('pi-side-info').focus();
            this.scroll.update();
        }
        status(text, error = false) {
            const quiet = ['', '侧聊已就绪', '侧聊已完成', '侧聊已结束', '侧聊模型设置已更新，记录保持不变', '新侧聊已准备，发送时才创建运行实例', '正在发送…', '侧聊回复中', '侧聊等待执行确认'].some(value => text === translateUi(value));
            this.activityLabel = text; this.renderFeedback();
            $('pi-side-status').textContent = text;
            $('pi-side-status').dataset.error = String(error);
            $('pi-side-status').hidden = quiet && !error;
        }
        options(value = this.source.value) {
            return value === 'context' ? { mode: 'context' } : value === 'blank' ? { mode: 'blank' } : { mode: 'recent', count: value === 'recent-12' ? 12 : 6 };
        }
        renderQuotes() {
            this.quoteHost.replaceChildren(...this.quotes.map(quote => window.PiQuotes.card(quote, () => {
                this.quotes = this.quotes.filter(item => item !== quote); this.renderQuotes(); this.controls();
            })));
        }
        validateDraft(text = this.input.value, files = this.files, quotes = this.quotes, { allowPending = false } = {}) {
            const limits = window.PiAttachments?.limits || { files: 8, documents: 5, images: 6, batchBytes: 200 * 1024 * 1024 };
            if (!allowPending && files.some(file => file.kind === 'pending-upload')) throw new Error(translateUi('有附件上传结果待确认，请先查询结果或移除该项'));
            if (quotes.length + files.length > limits.files) throw new Error(translateUi('一次最多添加 8 个附件'));
            if (files.reduce((sum, item) => sum + (item.size || 0), 0) > limits.batchBytes) throw new Error(translateUi('附件总量不能超过 200 MiB'));
            if (files.filter(item => item.kind === 'image').length > limits.images) throw new Error(translateUi('一次最多添加 6 张图片'));
            if (files.filter(item => item.kind === 'document' && !['file', 'image'].includes(item.format)).length > limits.documents) throw new Error(translateUi('一次最多添加 5 个文档附件'));
            const prose = quotes.map(window.PiQuotes.serialize).join('') + text;
            if (prose.length > this.limits.messageCharacters) throw new Error(translateUi('引用与问题超过侧聊长度限制，请减少选中文字'));
            if (window.PiAttachments) {
                const inlineFiles = files.filter(item => item.kind !== 'document' || item.reference);
                window.PiAttachments.validatePayload(window.PiAttachments.payload(prose, inlineFiles));
            }
        }
        renderAttachments() {
            this.attachmentHost.classList.toggle('hidden', !this.files.length);
            this.attachmentHost.replaceChildren(...this.files.map(file => {
                const chip = document.createElement('div'); chip.className = 'pi-attachment-chip'; chip.dataset.attachmentId = file.id;
                const open = document.createElement('button'); open.className = 'pi-attachment-open'; open.type = 'button'; open.dataset.previewAttachment = '';
                open.title = translateUi(file.kind === 'pending-upload' ? '查询上传结果' : '预览附件');
                open.setAttribute('aria-label', translateUi('预览 {0}', file.name));
                if (file.kind === 'image') {
                    const img = document.createElement('img'); img.src = file.preview; img.alt = '';
                    open.append(img);
                } else {
                    const mark = document.createElement('span'); mark.className = 'pi-file-mark';
                    const icon = document.createElement('i'); icon.className = `fa-solid ${file.kind === 'pending-upload' ? 'fa-circle-question' : 'fa-file'}`;
                    mark.append(icon); open.append(mark);
                }
                const meta = document.createElement('span'); meta.title = file.name;
                const name = document.createElement('strong'); name.textContent = file.name;
                const detail = document.createElement('small');
                const stateLabel = file.kind === 'pending-upload' ? translateUi('上传结果待确认 · 点击查询') : translateUi('临时附件 · 待随消息发送');
                detail.textContent = `${stateLabel}${file.size == null ? '' : ` · ${Math.ceil(file.size / 1024)} KiB`}`;
                meta.append(name, detail);
                const remove = document.createElement('button'); remove.type = 'button'; remove.dataset.removeAttachment = '';
                remove.title = translateUi('移除附件'); remove.setAttribute('aria-label', translateUi('移除附件'));
                const removeIcon = document.createElement('i'); removeIcon.className = 'fa-solid fa-xmark'; remove.append(removeIcon);
                chip.append(open, meta, remove);
                return chip;
            }));
        }
        resetStagedUploads() {
            this.sideSessionId = null;
            for (const file of this.files) { delete file.reference; delete file.sideSessionId; }
        }
        clearAttachments() {
            this.attachmentEpoch++;
            this.attachmentReads = 0;
            this.attachmentQueue = Promise.resolve();
            this.files = [];
            if (this.fileInput) this.fileInput.value = '';
            this.renderAttachments();
        }
        async checkAttachmentUpload(file) {
            if (file.checking || !this.connected || !this.sideSessionId || !this.host.sideAttachmentStatus) return;
            const epoch = this.attachmentEpoch; file.checking = true;
            try {
                const saved = await this.host.sideAttachmentStatus({ sideSessionId: this.sideSessionId, requestId: file.requestId });
                if (epoch !== this.attachmentEpoch || !this.files.includes(file)) return;
                const format = window.PiAttachments.classify(file.source);
                const item = { id: file.id, kind: 'document', format: format.format, name: file.name, size: file.size, source: file.source, requestId: file.requestId, reference: saved.reference, sideSessionId: this.sideSessionId };
                const next = this.files.map(existing => existing === file ? item : existing);
                this.validateDraft(this.input.value, next, this.quotes, { allowPending: true });
                this.files = next;
                this.status(translateUi('已确认临时附件上传成功'));
            } catch (error) {
                if (epoch === this.attachmentEpoch) this.status(translateUi('上传结果仍待确认：{0}；保留原标识，未重新上传', error.message), true);
            } finally {
                file.checking = false;
                if (epoch === this.attachmentEpoch) { this.renderAttachments(); this.controls(); }
            }
        }
        async previewAttachment(file) {
            if (file.kind === 'pending-upload') { await this.checkAttachmentUpload(file); return; }
            if (file.kind === 'document') {
                if (file.source instanceof Blob) {
                    const url = URL.createObjectURL(file.source), link = document.createElement('a');
                    link.href = url; link.download = file.name; link.hidden = true; document.body.append(link); link.click(); link.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 10000);
                    return;
                }
                if (file.reference && this.connected && this.sideSessionId && this.host.downloadSideAttachment) {
                    try { await this.host.downloadSideAttachment(this.sideSessionId, file.reference); }
                    catch (error) { this.host.toast(error.message, 'error'); }
                }
                return;
            }
            this.host.previewAttachment?.(file);
        }
        handleFiles(fileList, metadata = {}) {
            if (!window.PiAttachments) return Promise.resolve();
            const files = [...fileList];
            if (this.fileInput) this.fileInput.value = '';
            const ready = this.enabled && this.host.context().connected;
            const locked = Boolean(this.busy || this.sending || this.starting || this.submitting || this.configuring || this.confirmation || this.transitioning);
            if (!ready || locked || ['expired', 'ended'].includes(this.phase)) {
                const message = translateUi(!ready ? '请先连接主会话' : '请等待当前侧聊操作完成后再添加附件');
                this.status(message, true); this.host.toast(message, 'info');
                return Promise.resolve();
            }
            const epoch = this.attachmentEpoch;
            this.attachmentReads++;
            this.controls();
            this.attachmentQueue = this.attachmentQueue.then(async () => {
                const errors = [...(metadata.errors || [])], accepted = [], failed = [];
                const limits = window.PiAttachments.limits;
                for (const file of files) {
                    if (epoch !== this.attachmentEpoch || this.destroyed) return;
                    try {
                        const format = window.PiAttachments.classify(file);
                        if (this.quotes.length + this.files.length >= limits.files) throw new Error(translateUi('一次最多添加 8 个附件'));
                        if (this.files.reduce((sum, item) => sum + (item.size || 0), 0) + file.size > limits.batchBytes) throw new Error(translateUi('附件总量不能超过 200 MiB'));
                        if (format.kind === 'image' && this.files.filter(item => item.kind === 'image').length >= limits.images) throw new Error(translateUi('一次最多添加 6 张图片'));
                        if (format.kind === 'document' && format.format !== 'file' && this.files.filter(item => item.kind === 'document' && !['file', 'image'].includes(item.format)).length >= limits.documents) throw new Error(translateUi('一次最多添加 5 个文档附件'));
                        let item;
                        if (format.kind === 'document') {
                            if (!this.manager.toolsEnabled || !this.manager.uploadsEnabled) throw new Error(translateUi('当前无工具侧聊仅支持图片与文本文件'));
                            const maximum = format.format === 'file' ? limits.fileBytes : limits.documentBytes;
                            if (!file.size || file.size > maximum) throw new Error(translateUi('单个附件须为非空文件且不超过 {0} MiB', maximum / 1024 / 1024));
                            item = { id: window.PiAttachments.id(), name: file.name, size: file.size, ...format, source: file, requestId: randomRequestId() };
                        } else {
                            item = await window.PiAttachments.read(file, {
                                preserveImages: false,
                                assertCurrent: () => { if (epoch !== this.attachmentEpoch || this.destroyed) throw new Error(translateUi('侧聊状态已变化，附件未加入当前草稿')); }
                            });
                        }
                        if (epoch !== this.attachmentEpoch || this.destroyed) return;
                        this.validateDraft(this.input.value, [...this.files, item], this.quotes, { allowPending: true });
                        this.files.push(item); accepted.push(file);
                    } catch (error) {
                        if (epoch !== this.attachmentEpoch || this.destroyed) return;
                        failed.push(file);
                        errors.push(`${file.name}: ${error.message}`);
                    }
                    this.renderAttachments();
                }
                if (epoch !== this.attachmentEpoch || this.destroyed) return;
                if (errors.length) {
                    const summary = window.PiAttachments.errorSummary(errors);
                    this.status(summary, true);
                    this.host.toast(summary, 'error', 6500);
                }
                return { accepted, failed };
            }).finally(() => {
                if (epoch === this.attachmentEpoch && !this.destroyed) {
                    this.attachmentReads--;
                    this.renderAttachments();
                    this.controls();
                }
            });
            return this.attachmentQueue;
        }
        async open({ question, quote } = {}) {
            const key = this.identity();
            if (!this.enabled) throw new Error(translateUi("当前后端尚未启用侧聊"));
            if (!this.host.context().connected) throw new Error(translateUi("请先连接主会话"));
            this.showPane('side'); this.unread = false;
            if (this.starting) await this.starting;
            if (!this.manager.lifecycleEnabled && !this.connected && !await this.startRuntime()) return false;
            if (this.manager.lifecycleEnabled && !this.connected) void this.run(() => this.loadModels());
            if (this.destroyed || this.manager.current !== this || key !== this.identity()) return false;
            if (quote) {
                const quotes = [...this.quotes, quote];
                this.validateDraft(this.input.value, this.files, quotes, { allowPending: true });
                this.quotes = quotes; this.renderQuotes(); this.controls();
            }
            if (question) {
                if (this.input.value.trim() && this.input.value !== question) throw new Error(translateUi("侧聊已有未发送草稿，请先处理该草稿"));
                this.input.value = question;
                this.controls();
                return this.send();
            }
            this.input.focus();
            return true;
        }
        updateSessionNote() {
            const visible = ['expired', 'ended'].includes(this.phase);
            $('pi-side-session-note').hidden = !visible;
            $('pi-side-session-title').textContent = translateUi(this.phase === 'expired' ? '这段侧聊已过期' : '这段侧聊已结束');
            $('pi-side-session-description').textContent = translateUi('记录和草稿仅保留在本页。新开后不会继承旧讨论；需要的内容请自行复制。');
        }
        async newSegment(options = this.options()) {
            if (this.busy || this.sending || this.confirmation || this.starting || this.submitting || this.configuring || this.transitioning) return false;
            const hasRecord = this.messages.length > 0;
            if (hasRecord && this.history.length >= 20) throw new Error(translateUi('本线程已保留 20 段侧聊，请先复制所需内容并清空侧聊；已有记录不会自动删除。'));
            if ((this.connected && hasRecord || !this.manager.lifecycleEnabled && this.input.value.trim()) && !window.confirm(translateUi('将结束当前侧聊，下次发送使用新的背景。旧记录仍可查看，但不会传给新 Agent。继续？'))) return false;
            const generation = this.generation;
            this.transitioning = true; this.controls();
            try {
                if (this.connected && this.manager.lifecycleEnabled) {
                    const final = await this.request('close_side_segment');
                    if (generation !== this.generation) return false;
                    this.render(final.messages || this.messages); this.showModel(final.state); this.updateUsage(final.stats);
                    this.modelOverride = true; this.dropSocket();
                } else {
                    if (this.connected) await this.synchronize();
                    if (generation !== this.generation) return false;
                    if (this.connected && this.modelState) this.modelOverride = true;
                    await this.shutdownSocket();
                }
                if (this.destroyed) return false;
                if (this.messages.length) {
                    if (this.modelState?.model) this.modelOverride = true;
                    const details = document.createElement('details'); details.className = 'pi-side-archive';
                    const summary = document.createElement('summary');
                    const chevron = document.createElement('i'); chevron.className = 'fa-solid fa-chevron-right pi-side-archive-chevron'; chevron.setAttribute('aria-hidden', 'true');
                    const summaryCopy = document.createElement('div'); summaryCopy.className = 'pi-side-archive-summary-copy';
                    const title = document.createElement('strong'); title.textContent = translateUi('侧聊 {0}', this.history.length + 1);
                    const meta = document.createElement('span'); meta.textContent = `${new Date(this.segmentStarted || this.reference?.capturedAt || Date.now()).toLocaleTimeString(globalThis.PiI18n?.locale, { hour: '2-digit', minute: '2-digit' })} · ${translateUi(this.phase === 'expired' ? '已过期' : '已结束')} · ${this.modelState?.model?.name || this.modelState?.model?.id || ''}`;
                    summaryCopy.append(title, meta);
                    summary.append(chevron, summaryCopy); details.append(summary);
                    const body = document.createElement('div'); body.className = 'pi-side-archive-body';
                    const note = document.createElement('p'); note.className = 'pi-side-archive-note';
                    note.textContent = translateUi('历史讨论，仅供你查看。未传给新侧聊；背景捕获于 {0}。', this.reference?.capturedAt ? new Date(this.reference.capturedAt).toLocaleString(globalThis.PiI18n?.locale) : '--');
                    const archivedNodes = [...this.content.childNodes].filter(node => !node.classList?.contains('pi-side-pending-reply') && !node.classList?.contains('pi-side-empty-state'));
                    body.append(note, ...archivedNodes); details.append(body);
                    if (!this.history.length) {
                        const heading = document.createElement('p'); heading.className = 'pi-side-history-title'; heading.textContent = translateUi('此前侧聊 · 仅本页可见');
                        $('pi-side-history').append(heading);
                    }
                    this.history.push(details); $('pi-side-history').append(details); $('pi-side-history').hidden = false;
                }
                this.phase = 'draft'; this.clearLive(); this.delivery = null; this.uncertain = false; this.toolEvents.clear(); this.userTextState.clear(); this.setActivity(null);
                this.reference = null; this.referenceValue = options.mode === 'context' ? 'context' : options.mode === 'blank' ? 'blank' : `recent-${options.count || 6}`;
                this.source.value = this.referenceValue;
                $('pi-side-reference-label').textContent = translateUi('背景与模型'); $('pi-side-reference-preview').replaceChildren();
                $('pi-side-usage').textContent = ''; this.render([]); this.updateSessionNote();
                this.status(translateUi('新侧聊已准备，发送时才创建运行实例')); this.input.focus();
                if (!this.manager.lifecycleEnabled) return this.startRuntime(options);
                return true;
            } catch (error) {
                if (error.code === 'RPC_TIMEOUT') {
                    this.phase = 'ended'; this.dropSocket(); this.updateSessionNote();
                }
                throw error;
            } finally { this.transitioning = false; this.controls(); this.manager.reconcile(this); }
        }
        async startRuntime(options = this.options()) {
            this.manager.reserve(this);
            if (this.starting) return this.starting;
            const key = this.identity(), draft = this.input.value;
            const promise = (async () => {
                await this.shutdownSocket();
                if (key !== this.identity() || !this.host.context().connected) return false;
                const generation = ++this.generation;
                this.parentKey = key; this.uncertain = false; this.clearLive();
                this.render([]); this.scroll.reset();
                this.setActivity({ kind: 'preparing' });
                this.status(translateUi("正在准备只读引用"));
                const prepared = await this.host.prepare({ ...options, ...(this.manager.lifecycleEnabled && this.modelOverride && this.modelState?.model ? { model: { provider: this.modelState.model.provider, id: this.modelState.model.id }, thinkingLevel: this.modelState.thinkingLevel || 'off' } : {}) });
                if (generation !== this.generation || key !== this.identity()) return false;
                this.referenceValue = options.mode === 'context' ? 'context' : options.mode === 'blank' ? 'blank' : `recent-${options.count || 6}`;
                this.source.value = this.referenceValue;
                this.showReference(prepared.reference);
                const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
                const socket = new WebSocket(`${protocol}//${location.host}/api/pi/ws`);
                this.socket = socket;
                this.setActivity({ kind: 'starting' });
                this.status(this.manager.toolsEnabled ? translateUi('正在启动侧聊') : translateUi("正在启动无工具侧聊"));
                await new Promise((resolve, reject) => {
                    const handshake = setTimeout(() => {
                        if (socket.readyState === WebSocket.CONNECTING) { socket.close(); reject(new Error(translateUi("侧聊连接超时"))); }
                    }, 15000);
                    socket.addEventListener('open', async () => {
                        clearTimeout(handshake);
                        if (generation !== this.generation) { reject(Object.assign(new Error(translateUi("侧聊已结束")), { code: 'SIDE_CANCELLED' })); return; }
                        try {
                            const data = await this.request('open_side_chat', { token: this.host.context().token, ticket: prepared.ticket }, 90000);
                            if (generation !== this.generation) return reject(new Error(translateUi("侧聊已结束")));
                            this.phase = 'active'; this.segmentStarted = Date.now(); this.updateSessionNote();
                            this.connected = true; this.sideSessionId = data.state?.sessionId || null;
                            this.busy = Boolean(data.state?.isStreaming || data.state?.isCompacting);
                            this.limits = data.limits;
                            this.input.maxLength = data.limits.messageCharacters;
                            this.input.value = draft;
                            $('pi-side-model').textContent = data.state.model?.name || data.state.model?.id || translateUi("侧聊");
                            $('pi-side-model').title = `${data.state.model?.provider}/${data.state.model?.id}`;
                            this.showModel(data.state); void this.run(() => this.loadModels());
                            this.setToolState(data.state);
                            this.showReference(data.reference); this.render(data.messages || []); this.updateUsage(data.stats);
                            if (!this.sending && !this.busy) this.setActivity(null);
                            else if (data.state?.isCompacting) this.setActivity({ kind: 'compacting' });
                            this.status(translateUi("侧聊已就绪")); this.controls(); resolve();
                        } catch (error) { if (generation === this.generation) this.dropSocket(); reject(error); }
                    });
                    socket.addEventListener('message', event => { if (generation === this.generation) this.record(event.data); });
                    socket.addEventListener('close', () => {
                        clearTimeout(handshake);
                        reject(Object.assign(new Error(translateUi("侧聊已结束")), { code: generation === this.generation ? 'SIDE_DISCONNECTED' : 'SIDE_CANCELLED' }));
                        if (generation !== this.generation) return;
                        this.connected = false; this.busy = false; this.clearLive(); this.setActivity(null); this.resetStagedUploads();
                        this.confirmation = null; this.toolAccess = 'read'; this.renderConfirmation();
                        if (this.socket === socket) this.socket = null;
                        this.rejectRequests(new Error(translateUi("侧聊连接已断开")));
                        if (this.transitioning) { this.connected = false; this.controls(); return; }
                        if (this.phase !== 'expired') { this.phase = 'ended'; this.status(translateUi('连接已断开，记录仍可复制；请新开侧聊'), true); }
                        this.updateSessionNote(); this.controls(); this.manager.reconcile(this); reject(new Error(translateUi("侧聊已结束")));
                    });
                    socket.addEventListener('error', () => { if (generation === this.generation) this.status(translateUi("侧聊连接失败"), true); });
                });
                return true;
            })();
            this.starting = promise; this.controls();
            try { return await promise; }
            finally { if (this.starting === promise) { this.starting = null; if (!this.sending && !this.busy) this.setActivity(null); this.controls(); this.manager.reconcile(this); } }
        }
        showReference(reference) {
            this.reference = reference;
            const captured = new Date(reference.capturedAt).toLocaleTimeString(globalThis.PiI18n?.locale || 'zh-CN', { hour: '2-digit', minute: '2-digit' });
            $('pi-side-reference-label').textContent = `${reference.mode === 'context' ? translateUi("主上下文 · {0} 条", reference.messageCount || 0) : reference.mode === 'quote' ? translateUi("所选文本") : reference.mode === 'blank' ? translateUi("空白背景") : translateUi("{0} 条正文{1}", reference.messageCount, reference.summaryIncluded ? translateUi(" + 摘要") : '')} · ${captured}`;
            const preview = $('pi-side-reference-preview'); preview.replaceChildren();
            const meta = document.createElement('small');
            const scope = reference.mode === 'context' ? translateUi("{0} 次工具调用 · {1} 条结果 · {2} 份摘要{3} · 创建时冻结", reference.toolCalls || 0, reference.toolResults || 0, reference.summaryCount || 0, reference.systemIncluded ? translateUi(" · 主会话指令") : '') : reference.mode === 'recent' ? translateUi("不含图片、思考与工具输出") : reference.mode === 'quote' ? translateUi("仅所选文本") : translateUi("无主会话背景");
            meta.textContent = translateUi("{0} · 约 {1} tokens{2} · {3}", reference.source?.name || translateUi("主会话"), tokenText(reference.estimatedTokens), reference.omittedMessages ? translateUi(" · {0} 条正文未引用", reference.omittedMessages) : '', scope);
            preview.appendChild(meta);
            if (reference.mode === 'context') {
                const note = document.createElement('p');
                note.textContent = translateUi(reference.toolMode === 'assist' ? '历史工具是只读背景；侧聊可读取当前文件，修改和命令需确认。{0}{1}' : "历史工具作为只读记录，侧聊无执行工具。{0}{1}", reference.omittedThinking ? translateUi("未复制 {0} 块思考及签名。", reference.omittedThinking) : '', reference.omittedImages ? translateUi("当前模型不支持图像，{0} 张图片仅保留占位说明。", reference.omittedImages) : reference.images ? translateUi("含 {0} 张图片。", reference.images) : '');
                preview.appendChild(note);
            }
            for (const item of reference.preview || []) { const p = document.createElement('p'); p.textContent = item.text; preview.appendChild(p); }
        }
        setToolState(state = {}) {
            this.toolMode = state.toolMode || 'none';
            this.toolAccess = state.toolAccess === 'write' ? 'write' : 'read';
            this.confirmation = (state.pendingUi || []).find(item => item.method === 'confirm') || null;
            this.renderConfirmation(); this.controls();
        }
        renderConfirmation() {
            const panel = $('pi-side-confirm');
            const sameRequest = panel.dataset.requestId === this.confirmation?.id;
            const detailsOpen = sameRequest && panel.querySelector('details')?.open;
            const scrollTop = sameRequest ? panel.querySelector('.pi-side-confirm-body')?.scrollTop || 0 : 0;
            panel.dataset.requestId = this.confirmation?.id || '';
            panel.replaceChildren(); panel.hidden = !this.confirmation;
            if (!this.confirmation) { this.confirmationAnswer = null; return; }
            const request = this.confirmation;
            const node = (tag, className, text) => {
                const element = document.createElement(tag); element.className = className;
                if (text !== undefined) element.textContent = text;
                return element;
            };
            let operation;
            try {
                const value = JSON.parse(request.message || '');
                if (value && !Array.isArray(value) && typeof value.tool === 'string' && value.tool.length <= 128
                    && value.arguments && typeof value.arguments === 'object' && !Array.isArray(value.arguments)) operation = value;
            } catch { /* Older/unstructured confirmations retain their exact text preview. */ }
            const deciding = this.confirmationAnswer?.id === request.id && this.confirmationAnswer.generation === this.generation;
            panel.setAttribute('aria-busy', String(Boolean(deciding)));
            const header = node('header', 'pi-side-confirm-header');
            const shield = node('span', 'pi-side-confirm-icon'); shield.setAttribute('aria-hidden', 'true');
            shield.append(node('i', 'fa-solid fa-shield-halved'));
            const heading = node('div', 'pi-side-confirm-heading');
            const title = node('strong', '', translateUi('允许侧聊执行操作？')); title.id = 'pi-side-confirm-title';
            title.title = translateUi(request.title);
            heading.append(title, node('span', 'pi-side-confirm-badge', translateUi('仅本次回复')));
            header.append(shield, heading);
            const body = node('div', 'pi-side-confirm-body');
            body.append(node('p', 'pi-side-confirm-scope', translateUi('允许后，本次回复可修改文件和运行命令；结束后重新询问。')));
            const preview = (label, text) => {
                const section = node('div', 'pi-side-confirm-preview');
                const code = node('pre', '', text); code.tabIndex = 0; code.setAttribute('aria-label', translateUi(label));
                section.append(node('span', 'pi-side-confirm-caption', translateUi(label)), code);
                body.append(section);
            };
            if (operation) {
                const captions = { bash: '运行命令', powershell: '运行命令', edit: '编辑文件', write: '写入文件' };
                const action = node('div', 'pi-side-confirm-operation');
                action.append(node('span', '', translateUi(captions[operation.tool] || '待执行操作')), node('code', 'pi-side-confirm-tool', operation.tool));
                body.append(action);
                for (const [label, text] of [['工作目录', operation.cwd], ['文件', operation.arguments.path]]) {
                    if (typeof text !== 'string' || !text) continue;
                    const row = node('div', 'pi-side-confirm-location');
                    row.append(node('span', '', translateUi(label)), node('code', '', text)); body.append(row);
                }
                const args = operation.arguments;
                if (['bash', 'powershell'].includes(operation.tool) && typeof args.command === 'string') preview('命令', args.command);
                else if (operation.tool === 'write' && typeof args.content === 'string') preview('写入内容', args.content);
                else if (operation.tool === 'edit' && typeof args.oldText === 'string' && typeof args.newText === 'string') {
                    preview('替换前', args.oldText); preview('替换后', args.newText);
                } else if (operation.tool === 'edit' && Array.isArray(args.edits)) preview('修改内容', JSON.stringify(args.edits, null, 2));
                const details = node('details', 'pi-side-confirm-details'); details.open = Boolean(detailsOpen);
                const parameters = node('pre', '', request.message || ''); parameters.tabIndex = 0; parameters.setAttribute('aria-label', translateUi('查看完整参数'));
                details.append(node('summary', '', translateUi('查看完整参数')), parameters);
                body.append(details);
            } else preview('待执行操作', request.message || '');
            const footer = node('div', 'pi-side-confirm-footer');
            footer.append(node('p', 'pi-side-confirm-note', translateUi('主侧共享文件，请避免同时修改同一处。')));
            const actions = node('div', 'pi-side-confirm-actions');
            for (const [allowed, label] of [[false, '取消执行'], [true, '允许本次回复执行']]) {
                const button = node('button', allowed ? 'pi-side-confirm-allow' : 'pi-side-confirm-deny'); button.type = 'button';
                button.dataset.sideConfirmed = String(allowed); button.disabled = Boolean(deciding);
                const pending = deciding && this.confirmationAnswer.allowed === allowed;
                if (pending) { const spinner = node('i', 'fa-solid fa-spinner fa-spin'); spinner.setAttribute('aria-hidden', 'true'); button.append(spinner); }
                button.append(node('span', '', translateUi(pending ? '正在提交确认…' : label)));
                button.addEventListener('click', () => this.run(async () => {
                    if (this.manager.current !== this || this.confirmation?.id !== request.id
                        || this.confirmationAnswer?.id === request.id && this.confirmationAnswer.generation === this.generation) return;
                    const generation = this.generation;
                    const answer = { id: request.id, generation, allowed };
                    this.confirmationAnswer = answer; this.renderConfirmation();
                    try {
                        await this.request('answer_side_confirmation', { requestId: request.id, confirmed: allowed });
                        if (generation === this.generation && this.confirmation?.id === request.id) { this.confirmation = null; this.renderConfirmation(); }
                    } finally {
                        if (this.confirmationAnswer === answer) {
                            this.confirmationAnswer = null;
                            if (generation === this.generation) this.renderConfirmation();
                        }
                    }
                }));
                actions.append(button);
            }
            footer.append(actions); panel.append(header, body, footer); body.scrollTop = scrollTop;
        }
        request(type, payload = {}, timeout = 45000) {
            if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return Promise.reject(new Error(translateUi("侧聊未连接")));
            const id = `side-${++this.nextId}`;
            return new Promise((resolve, reject) => {
                const timer = setTimeout(() => { this.requests.delete(id); reject(Object.assign(new Error(translateUi("侧聊请求超时，结果不确定")), { code: 'RPC_TIMEOUT' })); }, timeout);
                this.requests.set(id, { resolve, reject, timer });
                this.socket.send(JSON.stringify({ id, type, ...payload }));
            });
        }
        rejectRequests(error) { for (const pending of this.requests.values()) { clearTimeout(pending.timer); pending.reject(error); } this.requests.clear(); }
        clearLive() {
            this.live = null;
            this.liveBlocks = null;
            this.liveNodes = null;
            this.livePending = null;
            this.liveNode = null;
            if (this.frame) { cancelAnimationFrame(this.frame); this.frame = null; }
        }
        dropSocket() {
            const socket = this.socket;
            this.generation++; this.socket = null; this.connected = false; this.busy = false; this.submitting = false; this.configuring = false;
            this.clearLive();
            if (!this.sending) this.setActivity(null);
            this.resetStagedUploads();
            this.rejectRequests(Object.assign(new Error(translateUi("侧聊已结束")), { code: 'SIDE_CANCELLED' }));
            this.confirmation = null; this.renderConfirmation(); this.toolAccess = 'read';
            socket?.close(1000, 'Side chat ended');
            this.controls();
        }
        async shutdownSocket() {
            try { if (this.connected) await this.request('quit_side_chat', {}, 10000); } catch {}
            this.dropSocket();
        }
        async end() {
            if (this.transitioning) return false;
            if (this.hasState() && !window.confirm(translateUi('结束并清空当前主线程的全部侧聊、草稿和此前记录？主会话与其他线程不受影响。'))) return false;
            this.transitioning = true; this.starting = null; this.sending = null; this.setActivity(null); this.controls();
            try {
                await this.shutdownSocket();
                this.history = []; $('pi-side-history').replaceChildren(); $('pi-side-history').hidden = true;
                // Clearing records keeps the user's explicit side model and thinking choice.
                this.phase = 'draft'; this.delivery = null; this.unread = false; this.updateSessionNote();
                if (!this.manager.lifecycleEnabled) {
                    this.modelState = null; this.modelOverride = false; this.catalog = [];
                    this.modelPicker?.update([], null, true); this.showLevels([]);
                    $('pi-side-model').textContent = translateUi('临时侧聊'); $('pi-side-model').title = '';
                }
                this.clearLive(); this.uncertain = false; this.toolEvents.clear(); this.userTextState.clear(); this.setActivity(null);
                this.clearAttachments();
                this.render([]); this.input.value = ''; this.quotes = []; this.renderQuotes(); this.resizeInput(); this.scroll.reset();
                this.reference = null; this.referenceValue = this.defaultSource(); this.source.value = this.referenceValue;
                $('pi-side-reference-label').textContent = translateUi('背景与模型'); $('pi-side-reference-preview').replaceChildren();
                $('pi-side-usage').textContent = '';
                if (this.modelState) this.showModel(this.modelState);
                if (!this.modelOverride && this.manager.modelsEnabled) await this.loadModels();
                this.status(translateUi('侧聊已结束')); this.manager.reconcile(this);
                return true;
            } finally { this.transitioning = false; this.controls(); }
        }
        async send() {
            if (this.manager.current !== this || this.destroyed) return false;
            if (this.attachmentReads > 0) { this.status(translateUi('附件正在读取，请稍候'), true); return false; }
            if (this.busy || this.sending || this.submitting || this.starting || this.configuring || this.transitioning || ['expired', 'ended'].includes(this.phase)) return false;
            const draft = this.input.value, quotes = this.quotes, files = [...this.files];
            const prose = quotes.map(window.PiQuotes.serialize).join('') + draft.trim();
            if (!prose.trim() && !files.length) return false;
            try { this.validateDraft(draft.trim(), files, quotes); }
            catch (error) { this.status(error.message, true); return false; }
            if (/^\//.test(prose)) { this.status(translateUi('侧聊不执行斜杠命令，请用普通文字提问'), true); return false; }
            const confirmUncertain = this.uncertain && window.confirm(translateUi('上次发送结果不确定，请先核对侧聊记录。确认仍要发送？'));
            if (this.uncertain && !confirmUncertain) return false;
            const previewPayload = window.PiAttachments ? window.PiAttachments.payload(prose, files.filter(item => item.kind !== 'document' || item.reference)) : { message: prose, images: [] };
            const attempt = { role: 'user', content: previewPayload.message, images: previewPayload.images, timestamp: Date.now(), delivery: 'sending', baseCount: null };
            this.sending = attempt; this.delivery = attempt;
            this.setActivity({ kind: 'sending' });
            this.status(translateUi('正在发送…')); this.render(this.messages, this.live); this.scroll.jumpToLatest(); this.controls();
            let generation = this.generation;
            try {
                if (!this.connected) {
                    if (!await this.startRuntime()) return false;
                    generation = this.generation;
                    if (this.destroyed || this.manager.current !== this) return false;
                }
                if (this.parentKey !== this.identity()) throw Object.assign(new Error(translateUi('主会话已切换，请开始新的侧聊')), { code: 'RPC_REJECTED' });
                for (let index = 0; index < files.length; index++) {
                    const file = files[index];
                    if (file.kind !== 'document' || file.reference && file.sideSessionId === this.sideSessionId) continue;
                    if (!this.sideSessionId || !this.host.uploadSideAttachment) throw Object.assign(new Error(translateUi('当前侧聊未启用文件上传')), { code: 'RPC_REJECTED' });
                    this.setActivity({ kind: 'uploading' });
                    this.status(translateUi('正在上传临时附件…'));
                    try {
                        const uploaded = await this.host.uploadSideAttachment({ sideSessionId: this.sideSessionId, file: file.source, requestId: file.requestId });
                        if (generation !== this.generation || this.destroyed) return false;
                        file.reference = uploaded.reference;
                        file.sideSessionId = this.sideSessionId;
                    } catch (error) {
                        if (error.uploadUnknown) {
                            const pendingItem = { id: file.id, kind: 'pending-upload', name: file.name, size: file.size, source: file.source, requestId: error.requestId || file.requestId };
                            this.files = this.files.map(existing => existing === file ? pendingItem : existing);
                            this.renderAttachments();
                        }
                        throw Object.assign(error, { code: 'RPC_REJECTED' });
                    }
                }
                const { message, images } = window.PiAttachments ? window.PiAttachments.payload(prose, files) : { message: prose, images: [] };
                attempt.content = message; attempt.images = images;
                attempt.baseCount = this.messages.length;
                this.submitting = true; this.setActivity({ kind: 'sending' }); this.status(translateUi('正在发送…')); this.render(this.messages, this.live); this.controls();
                await this.request('prompt', { message, ...(images.length ? { images } : {}), ...(confirmUncertain ? { confirmUncertain: true } : {}) }, 65000);
                if (generation !== this.generation) return false;
                if (this.input.value === draft && this.quotes === quotes && this.files.length === files.length && this.files.every((item, index) => item === files[index])) {
                    this.input.value = ''; this.quotes = []; this.files = [];
                    this.renderQuotes(); this.renderAttachments(); this.resizeInput();
                }
                this.uncertain = false; attempt.delivery = 'accepted';
                return true;
            } catch (error) {
                if (!this.destroyed && this.sending === attempt) {
                    this.uncertain = attempt.baseCount !== null && !['RPC_REJECTED', 'SESSION_BUSY'].includes(error.code);
                    attempt.delivery = this.uncertain ? 'uncertain' : 'failed';
                    this.setActivity(null);
                    this.status(error.message, true);
                    if (this.connected) void this.synchronize();
                }
                return false;
            } finally {
                if (this.sending === attempt) {
                    if (attempt.delivery === 'sending') attempt.delivery = 'failed';
                    this.sending = null; this.submitting = false;
                    if (!this.busy) this.setActivity(null);
                    if (!this.destroyed) { this.render(this.messages, this.live); this.controls(); }
                }
            }
        }
        record(raw) {
            let event; try { event = JSON.parse(raw); } catch { return; }
            const pending = this.requests.get(event.id);
            if (event.type === 'response' && pending) {
                this.requests.delete(event.id); clearTimeout(pending.timer);
                if (event.success) pending.resolve(event.data);
                else pending.reject(Object.assign(new Error(event.error || translateUi("侧聊请求失败")), { code: event.errorCode || 'RPC_REJECTED' }));
                return;
            }
            if (event.type === 'gateway_side_expired') {
                this.revision++; this.phase = 'expired'; this.busy = false; this.clearLive(); this.setActivity(null);
                this.confirmation = null; this.toolAccess = 'read'; this.renderConfirmation();
                this.render(event.messages || this.messages); this.updateUsage(event.stats); this.dropSocket();
                this.status(translateUi('闲置 12 小时，运行资源已释放')); this.updateSessionNote(); this.controls(); return;
            }
            if (event.type === 'gateway_model_speed') {
                this.showModel({ ...this.modelState, speed: event.speed }); this.controls(); return;
            }
            if (event.type === 'gateway_side_tool_access') {
                this.revision++; this.toolAccess = event.access === 'write' ? 'write' : 'read'; this.controls(); return;
            }
            if (event.type === 'extension_ui_request' && event.method === 'confirm' && this.toolMode === 'assist') {
                this.revision++; this.confirmation = event; this.renderConfirmation();
                this.setActivity({ kind: 'confirm' });
                this.status(translateUi('侧聊等待执行确认')); this.controls(); return;
            }
            if (event.type === 'gateway_ui_resolved' && this.confirmation?.id === event.id) {
                this.revision++; this.confirmation = null; this.renderConfirmation();
                if (this.busy) {
                    const runningTool = [...this.toolEvents.values()].reverse().find(item => item.type !== 'tool_execution_end');
                    if (runningTool) {
                        const info = describeSideTool(runningTool.toolName, runningTool.args);
                        this.setActivity({ kind: 'tool', label: info.target ? `${info.label} ${info.target}` : info.label });
                    } else this.setActivity({ kind: 'waiting' });
                    this.status(translateUi('侧聊回复中'));
                }
                this.controls(); return;
            }
            if (['tool_execution_start', 'tool_execution_update', 'tool_execution_end'].includes(event.type)) {
                this.toolEvents.set(event.toolCallId, event);
                if (event.type === 'tool_execution_start') {
                    const info = describeSideTool(event.toolName, event.args);
                    this.setActivity({ kind: 'tool', label: info.target ? `${info.label} ${info.target}` : info.label });
                } else if (event.type === 'tool_execution_end' && this.busy) {
                    const otherRunning = [...this.toolEvents.values()].find(item => item.toolCallId !== event.toolCallId && item.type !== 'tool_execution_end');
                    if (otherRunning) {
                        const info = describeSideTool(otherRunning.toolName, otherRunning.args);
                        this.setActivity({ kind: 'tool', label: info.target ? `${info.label} ${info.target}` : info.label });
                    } else this.setActivity({ kind: 'waiting', afterTool: true });
                }
                if (!this.toolFrame) this.toolFrame = requestAnimationFrame(() => {
                    this.toolFrame = null;
                    if (!this.destroyed && this.root.isConnected) this.render(this.messages, this.live);
                });
            }
            if (event.type === 'gateway_side_parent_ended' && event.reason === 'deleted') {
                this.manager.forget(this.key); return;
            }
            if (['agent_start', 'agent_settled', 'compaction_start', 'compaction_end', 'auto_retry_start', 'auto_retry_end'].includes(event.type)) this.revision++;
            if (event.type === 'agent_start') { this.busy = true; this.setActivity({ kind: 'waiting' }); this.status(translateUi("侧聊回复中")); }
            if (event.type === 'message_start' && event.message?.role === 'assistant') {
                this.clearLive();
                this.live = { ...event.message, content: [] };
                this.liveBlocks = new Map();
                this.liveNodes = new Map();
                this.livePending = new Set();
                if (!this.activityPhase || ['sending', 'preparing', 'starting', 'uploading', 'text'].includes(this.activityPhase.kind)) {
                    this.setActivity({ kind: 'waiting' });
                }
            }
            if (event.type === 'message_update' && this.live) {
                const delta = event.assistantMessageEvent;
                const index = delta?.contentIndex ?? 0;
                if (delta?.type === 'thinking_start' || delta?.type === 'thinking_delta' || delta?.type === 'thinking_end') {
                    let entry = this.liveBlocks.get(index);
                    if (!entry || entry.type !== 'thinking') {
                        entry = { type: 'thinking', thinking: '', streaming: true, contentIndex: index };
                        this.liveBlocks.set(index, entry);
                    }
                    if (delta.type === 'thinking_delta') { entry.thinking += delta.delta || ''; entry.streaming = true; }
                    else if (delta.type === 'thinking_end') entry.streaming = false;
                    else entry.streaming = true;
                    if (delta.type !== 'thinking_end') this.setActivity({ kind: 'thinking' });
                    this.livePending.add(index);
                    this.syncLiveContent();
                    this.scheduleRender();
                } else if (delta?.type === 'text_start' || delta?.type === 'text_delta' || delta?.type === 'text_end') {
                    let entry = this.liveBlocks.get(index);
                    if (!entry || entry.type !== 'text') {
                        entry = { type: 'text', text: '', contentIndex: index };
                        this.liveBlocks.set(index, entry);
                    }
                    if (delta.type === 'text_delta') entry.text += delta.delta || '';
                    if (entry.text.trim()) this.setActivity({ kind: 'text' });
                    this.livePending.add(index);
                    this.syncLiveContent();
                    this.scheduleRender();
                } else if (delta?.type === 'toolcall_start' || delta?.type === 'toolcall_delta' || delta?.type === 'toolcall_end') {
                    let entry = this.liveBlocks.get(index);
                    if (!entry || entry.type !== 'toolCall') {
                        entry = { type: 'toolCall', id: delta.id || '', name: delta.toolName || 'tool', arguments: {}, rawArgs: '', streaming: true, streamKey: `live-tool-${index}`, contentIndex: index };
                        this.liveBlocks.set(index, entry);
                    }
                    if (delta.type === 'toolcall_start') {
                        if (delta.id) entry.id = delta.id;
                        if (delta.toolName) entry.name = delta.toolName;
                        entry.streaming = true;
                    } else if (delta.type === 'toolcall_delta') {
                        entry.rawArgs = (entry.rawArgs || '') + (delta.delta || '');
                        entry.streaming = true;
                    } else if (delta.type === 'toolcall_end' && delta.toolCall) {
                        entry.id = delta.toolCall.id || entry.id;
                        entry.name = delta.toolCall.name || entry.name;
                        entry.arguments = delta.toolCall.arguments || {};
                        entry.argumentsError = delta.toolCall.argumentsError;
                        entry.streaming = false;
                    }
                    const info = describeSideTool(entry.name, entry.arguments);
                    this.setActivity({ kind: 'toolcall', label: info.target ? `${info.label} ${info.target}` : info.label });
                    this.livePending.add(index);
                    this.syncLiveContent();
                    this.scheduleRender();
                }
            }
            if (event.type === 'message_end' && ['user', 'assistant', 'toolResult'].includes(event.message?.role)) {
                if (!this.messages.some(item => item.role === event.message.role && (event.message.role !== 'toolResult' || item.toolCallId === event.message.toolCallId) && item.timestamp === event.message.timestamp && textOf(item) === textOf(event.message) && imagesOf(item).length === imagesOf(event.message).length)) this.messages.push(event.message);
                if (event.message.role === 'assistant') {
                    this.clearLive();
                    const panel = document.getElementById('pi-inspector');
                    if (this.manager.current !== this || !panel.classList.contains('open') || !panel.classList.contains('show-side')) this.unread = true;
                }
                if (event.message.role === 'toolResult') this.toolEvents.delete(event.message.toolCallId);
                this.render(this.messages, this.live);
            }
            if (event.type === 'agent_settled') {
                this.toolAccess = 'read'; this.confirmation = null; this.renderConfirmation();
                this.busy = false;
                this.clearLive();
                this.setActivity(null);
                const last = this.messages.filter(message => message.role === 'assistant').at(-1);
                this.status(last?.stopReason === 'aborted' ? translateUi("侧聊回复已停止") : last?.errorMessage || last?.stopReason === 'error' ? translateUi("侧聊回复失败") : translateUi("侧聊已完成"), Boolean(last?.errorMessage || last?.stopReason === 'error'));
                void this.synchronize();
            }
            if (event.type === 'compaction_start') { this.busy = true; this.setActivity({ kind: 'compacting' }); this.status(translateUi("侧聊上下文压缩中")); }
            if (event.type === 'compaction_end') {
                if (this.activityPhase?.kind === 'compacting') this.setActivity(null);
                this.status(event.errorMessage || translateUi("侧聊上下文已更新"), Boolean(event.errorMessage));
                void this.synchronize();
            }
            if (event.type === 'auto_retry_start') {
                this.setActivity({ kind: 'retry', attempt: event.attempt, until: Date.now() + Math.max(0, Number(event.delayMs) || 0) });
                this.status(translateUi("侧聊重试中 · {0}", event.attempt));
            }
            if (event.type === 'auto_retry_end' && this.activityPhase?.kind === 'retry') this.setActivity({ kind: 'waiting' });
            if (event.type === 'gateway_error') { this.setActivity(null); this.status(translateUi("侧聊 runtime 已停止"), true); }
            this.controls();
        }
        syncLiveContent() {
            if (!this.live || !this.liveBlocks) return;
            this.live.content = [...this.liveBlocks.entries()].sort((a, b) => a[0] - b[0]).map(([, block]) => block);
        }
        decorateCodeBlocks(root, markdownFragment = false) {
            if (!root) return;
            root.querySelectorAll(markdownFragment ? 'pre' : '.pi-markdown pre').forEach(pre => {
                if (pre.querySelector('.pi-code-copy')) return;
                const button = document.createElement('button');
                button.className = 'pi-code-copy';
                button.type = 'button';
                button.title = translateUi('复制代码');
                button.setAttribute('aria-label', translateUi('复制代码'));
                button.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i>';
                pre.appendChild(button);
            });
        }
        insertLiveChild(body, index, node) {
            const entries = [...(this.liveNodes?.entries() || [])].filter(([key, el]) => key > index && el?.parentElement === body).sort((a, b) => a[0] - b[0]);
            if (entries.length) entries[0][1].before(node);
            else body.appendChild(node);
        }
        createLiveArticle() {
            const article = document.createElement('article');
            article.className = 'pi-message assistant';
            article.dataset.messageKey = JSON.stringify(['side', 'assistant', this.live?.timestamp]);
            const header = document.createElement('header');
            const strong = document.createElement('strong');
            strong.textContent = this.host.context().identity?.name || translateUi('Pi · 侧聊');
            header.appendChild(strong);
            article.appendChild(header);
            const body = document.createElement('div');
            body.className = 'pi-message-body';
            body.dataset.readingKey = article.dataset.messageKey;
            article.appendChild(body);
            return article;
        }
        scheduleRender() {
            if (this.frame) return;
            this.frame = requestAnimationFrame(() => {
                this.frame = null;
                this.flushLive();
            });
        }
        flushLive() {
            if (!this.live || !this.liveBlocks || this.destroyed) return;
            this.syncLiveContent();
            const indices = [...(this.livePending || [])].sort((a, b) => a - b);
            if (!indices.length) return;
            this.livePending.clear();
            const hasVisible = [...this.liveBlocks.values()].some(block => block.type === 'toolCall' || (block.type === 'thinking' ? Boolean(block.thinking) : Boolean(block.text)));
            if (!hasVisible) return;
            this.content.querySelector('.pi-side-empty-state')?.remove();
            if (!this.liveNode || !this.liveNode.isConnected) {
                this.liveNode = this.createLiveArticle();
                this.liveNodes = new Map();
                const feedback = this.content.querySelector('.pi-side-pending-reply');
                if (feedback) feedback.before(this.liveNode);
                else this.content.appendChild(this.liveNode);
                for (const key of this.liveBlocks.keys()) if (!indices.includes(key)) indices.push(key);
                indices.sort((a, b) => a - b);
            }
            const body = this.liveNode.querySelector('.pi-message-body');
            const msgOrdinal = this.messages.length + (this.delivery ? 1 : 0);
            for (const index of indices) {
                const entry = this.liveBlocks.get(index);
                if (!entry) continue;
                let node = this.liveNodes.get(index);
                if (entry.type === 'text') {
                    if (!entry.text) continue;
                    if (!node || !node.isConnected) {
                        node = document.createElement('div');
                        node.className = 'pi-markdown';
                        this.liveNodes.set(index, node);
                        this.insertLiveChild(body, index, node);
                    }
                    if (this.host.renderStreamingMarkdown) this.host.renderStreamingMarkdown(node, entry.text, fragment => this.decorateCodeBlocks(fragment, true));
                    else {
                        window.PiFileViewer.updateMarkdown(node, this.host.renderMarkdown(entry.text));
                        this.decorateCodeBlocks(node);
                    }
                } else if (entry.type === 'thinking') {
                    if (!entry.thinking) continue;
                    const detailKey = `thinking-${msgOrdinal}-${index}`;
                    if (!node || !node.isConnected) {
                        node = this.createThinkingBlock(entry.thinking, detailKey, { streaming: entry.streaming });
                        this.liveNodes.set(index, node);
                        this.insertLiveChild(body, index, node);
                    } else {
                        node.dataset.streaming = entry.streaming ? 'true' : 'false';
                        const label = node.querySelector('.pi-side-thinking-label');
                        if (label) label.textContent = translateUi(entry.streaming ? '正在思考…' : '思考过程');
                        const content = node.querySelector('.pi-thinking-content');
                        if (content) content.textContent = entry.thinking;
                    }
                } else if (entry.type === 'toolCall') {
                    const updated = this.renderTool(entry, null, { streaming: entry.streaming });
                    if (node && node.isConnected) {
                        updated.open = node.open;
                        const oldPres = [...node.querySelectorAll('pre')];
                        const newPres = [...updated.querySelectorAll('pre')];
                        node.replaceWith(updated);
                        newPres.forEach((pre, i) => { if (oldPres[i]) { pre.scrollTop = oldPres[i].scrollTop; pre.scrollLeft = oldPres[i].scrollLeft; } });
                    } else {
                        this.insertLiveChild(body, index, updated);
                    }
                    this.liveNodes.set(index, updated);
                }
            }
            this.renderFeedback();
            this.scroll.update();
        }
        createThinkingBlock(text, detailKey, { streaming = false } = {}) {
            const details = document.createElement('details');
            details.className = 'pi-thinking-block pi-side-thinking';
            details.dataset.detailKey = detailKey;
            details.dataset.streaming = streaming ? 'true' : 'false';
            const summary = document.createElement('summary');
            const icon = document.createElement('span'); icon.className = 'pi-side-thinking-icon'; icon.setAttribute('aria-hidden', 'true');
            icon.innerHTML = '<i class="fa-solid fa-brain"></i>';
            const label = document.createElement('span'); label.className = 'pi-side-thinking-label';
            label.textContent = translateUi(streaming ? '正在思考…' : '思考过程');
            const chevron = document.createElement('i'); chevron.className = 'fa-solid fa-chevron-right pi-side-tool-chevron'; chevron.setAttribute('aria-hidden', 'true');
            summary.append(icon, label, chevron);
            const content = document.createElement('div');
            content.className = 'pi-thinking-content';
            content.textContent = text || '';
            details.append(summary, content);
            const saved = this.toolViewState?.get(detailKey);
            if (saved) details.open = saved.open;
            return details;
        }
        renderTool(call, result, { streaming = false } = {}) {
            const event = call.id ? this.toolEvents.get(call.id) : null;
            const output = result || event?.result || event?.partialResult;
            const args = call.arguments && Object.keys(call.arguments).length ? call.arguments : (event?.args || call.arguments || {});
            const info = describeSideTool(call.name || event?.toolName, args);
            const isFinished = Boolean(result || event?.type === 'tool_execution_end');
            const isError = Boolean(result?.isError || event?.isError || call.argumentsError);
            const state = isFinished ? (isError ? 'error' : 'done') : streaming ? 'preparing' : 'running';
            const detailKey = call.id || call.streamKey || `tool-${info.rawName}`;

            const details = document.createElement('details');
            details.className = 'pi-side-tool pi-tool-row';
            details.dataset.detailKey = detailKey;
            details.dataset.toolId = call.id || '';
            details.dataset.toolName = info.rawName;
            details.dataset.state = state;
            details._piToolArgs = args;
            details._piResult = output || null;

            const summary = document.createElement('summary');
            const iconWrap = document.createElement('span'); iconWrap.className = 'pi-tool-icon'; iconWrap.setAttribute('aria-hidden', 'true');
            iconWrap.innerHTML = `<i class="fa-solid ${info.icon}"></i>`;
            const copy = document.createElement('span'); copy.className = 'pi-side-tool-copy';
            const title = document.createElement('strong'); title.className = 'pi-side-tool-title'; title.textContent = info.label;
            title.title = info.rawName !== info.label ? `${info.label} (${info.rawName})` : info.label;
            copy.append(title);
            if (info.target) {
                const target = document.createElement('span'); target.className = 'pi-side-tool-target';
                target.textContent = info.target; target.title = info.fullTarget;
                copy.append(target);
            }
            const badge = document.createElement('span'); badge.className = 'pi-side-tool-badge'; badge.dataset.state = state;
            const badgeIcon = document.createElement('i'); badgeIcon.setAttribute('aria-hidden', 'true');
            badgeIcon.className = state === 'done' ? 'fa-solid fa-check' : state === 'error' ? 'fa-solid fa-triangle-exclamation' : 'fa-solid fa-spinner fa-spin';
            const badgeText = document.createElement('span');
            badgeText.textContent = translateUi(state === 'preparing' ? '准备中' : state === 'running' ? '执行中' : state === 'error' ? '失败' : '完成');
            badge.append(badgeIcon, badgeText);
            const chevron = document.createElement('i'); chevron.className = 'fa-solid fa-chevron-right pi-side-tool-chevron'; chevron.setAttribute('aria-hidden', 'true');
            summary.append(iconWrap, copy, badge, chevron);

            const detail = document.createElement('div'); detail.className = 'pi-tool-detail';
            if (call.argumentsError) {
                const argErr = document.createElement('pre'); argErr.className = 'pi-tool-arguments-error';
                argErr.textContent = String(call.argumentsError).slice(0, 8192);
                detail.append(argErr);
            }
            const argsText = streaming && call.rawArgs && !Object.keys(args).length ? call.rawArgs : formatToolArgs(args);
            const argsSection = document.createElement('div'); argsSection.className = 'pi-side-tool-section pi-side-tool-args-section';
            const argsLabel = document.createElement('span'); argsLabel.className = 'pi-side-tool-section-label'; argsLabel.textContent = translateUi('参数');
            const params = document.createElement('pre'); params.className = 'pi-tool-args'; params.textContent = argsText;
            argsSection.append(argsLabel, params);
            detail.append(argsSection);

            if (output) {
                const outputText = textOf(output);
                const outputImages = imagesOf(output).filter(block => ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(block?.mimeType));
                const outputSection = document.createElement('div'); outputSection.className = 'pi-side-tool-section pi-side-tool-output-section';
                const outputLabel = document.createElement('span'); outputLabel.className = 'pi-side-tool-section-label'; outputLabel.textContent = translateUi('输出');
                const pre = document.createElement('pre'); pre.className = 'pi-tool-output';
                pre.textContent = outputText || (outputImages.length ? '' : translateUi('工具返回了非文本内容'));
                outputSection.append(outputLabel, pre);
                detail.append(outputSection);
                if (outputImages.length) {
                    const imagesWrap = document.createElement('div'); imagesWrap.className = 'pi-tool-images';
                    for (const [imgIndex, block] of outputImages.entries()) {
                        const img = document.createElement('img');
                        img.className = 'pi-message-image';
                        img.src = `data:${block.mimeType};base64,${block.data}`;
                        img.alt = translateUi('工具输出图片');
                        img.addEventListener('click', () => this.host.previewAttachment?.({ kind: 'image', name: translateUi('图片 {0}', imgIndex + 1), mimeType: block.mimeType, data: block.data, preview: img.src }));
                        imagesWrap.append(img);
                    }
                    detail.append(imagesWrap);
                }
            }
            details.append(summary, detail);
            if (output && info.rawName === 'edit' && window.PiToolDiff) {
                window.PiToolDiff.render(details, output, text => this.host.copyText(text), (message, kind) => this.host.toast(message, kind));
                const rawDetails = details.querySelector('.pi-tool-raw');
                if (rawDetails) {
                    const savedRaw = this.toolViewState?.get(rawDetails.dataset.detailKey);
                    if (savedRaw) rawDetails.open = savedRaw.open;
                }
            }
            const saved = this.toolViewState?.get(detailKey);
            if (saved) details.open = saved.open;
            return details;
        }
        foldLongUserText(node, source, foldKey, limits = SIDE_USER_FOLD_LIMITS) {
            const text = String(source || '');
            if (text.length <= limits.chars && text.split(/\r\n|\r|\n/).length <= limits.lines) return;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'pi-user-text-toggle';
            const update = expanded => {
                const isExpanded = Boolean(expanded);
                node.classList.toggle('pi-user-text-collapsed', !isExpanded);
                button.setAttribute('aria-expanded', String(isExpanded));
                button.textContent = translateUi(isExpanded ? '收起全文' : '展开全文');
                if (foldKey) this.userTextState.set(foldKey, isExpanded);
            };
            node.classList.add('pi-user-long-text');
            node._piSetExpanded = update;
            update(Boolean(foldKey && this.userTextState.get(foldKey)));
            button.addEventListener('click', () => {
                const top = node.getBoundingClientRect().top;
                const expanded = button.getAttribute('aria-expanded') === 'true';
                update(!expanded);
                this.scroll.update();
                if (expanded && top < this.scroll.viewport.getBoundingClientRect().top) {
                    node.scrollIntoView({ block: 'start' });
                }
            });
            node.after(button);
        }
        renderDocumentCard(reference) {
            const card = document.createElement('div'); card.className = 'pi-document-card';
            const icon = document.createElement('i'); icon.className = 'fa-solid fa-file-lines'; icon.setAttribute('aria-hidden', 'true');
            const caption = document.createElement('span'), name = document.createElement('strong'), info = document.createElement('small');
            name.textContent = reference.name; name.title = reference.name;
            const kind = reference.format === 'file' ? reference.name.split('.').at(-1).toUpperCase().slice(0, 12) : reference.format.toUpperCase();
            const active = Boolean(this.connected && this.sideSessionId && this.host.downloadSideAttachment);
            info.textContent = `${translateUi(active ? '临时附件 · 随侧聊结束释放' : '临时附件 · 已随侧聊释放')} · ${kind} · ${Math.ceil(reference.size / 1024)} KiB`;
            caption.append(name, info);
            card.append(icon, caption);
            if (active) {
                const sessionId = this.sideSessionId;
                const download = document.createElement('button'); download.type = 'button'; download.className = 'icon-btn subtle';
                download.title = translateUi('下载原件'); download.setAttribute('aria-label', translateUi('下载 {0}', reference.name));
                download.innerHTML = '<i class="fa-solid fa-download" aria-hidden="true"></i>';
                download.addEventListener('click', async () => {
                    download.disabled = true;
                    try { await this.host.downloadSideAttachment(sessionId, reference); }
                    catch (error) { this.host.toast(error.message, 'error'); }
                    finally { download.disabled = false; }
                });
                card.append(download);
            }
            return card;
        }
        renderUserMessage(container, text, userFoldPrefix = '') {
            const attachedFiles = [];
            const attachedPattern = /(?:\n\n)?<attached_file name="([^"<>\r\n]{1,240})">\n([\s\S]*?)\n<\/attached_file>/g;
            const stripped = String(text || '').replace(attachedPattern, (_, rawName, content) => {
                attachedFiles.push({ name: unescapeAttr(rawName), text: content });
                return '';
            });
            const parts = globalThis.PiDocumentReferences ? globalThis.PiDocumentReferences.split(stripped) : [{ text: stripped }];
            let partIndex = 0;
            for (const part of parts) {
                if (part.reference) container.append(this.renderDocumentCard(part.reference));
                else if (part.text.trim()) {
                    const node = document.createElement('div');
                    node.className = 'pi-side-user-text';
                    window.PiQuotes.renderUser(node, part.text);
                    container.append(node);
                    this.foldLongUserText(node, part.text, userFoldPrefix ? `${userFoldPrefix}:${partIndex}` : '');
                    partIndex++;
                }
            }
            for (const [index, file] of attachedFiles.entries()) {
                const details = document.createElement('details'); details.className = 'pi-side-tool pi-side-attached-file';
                details.dataset.detailKey = `attached-${userFoldPrefix}-${index}-${file.name}`;
                const summary = document.createElement('summary');
                const iconWrap = document.createElement('span'); iconWrap.className = 'pi-tool-icon'; iconWrap.setAttribute('aria-hidden', 'true');
                iconWrap.innerHTML = '<i class="fa-solid fa-file-code"></i>';
                const copy = document.createElement('span'); copy.className = 'pi-side-tool-copy';
                const title = document.createElement('strong'); title.className = 'pi-side-tool-title'; title.textContent = file.name; title.title = file.name;
                const tag = document.createElement('span'); tag.className = 'pi-side-tool-target'; tag.textContent = translateUi('临时文本附件');
                copy.append(title, tag);
                const chevron = document.createElement('i'); chevron.className = 'fa-solid fa-chevron-right pi-side-tool-chevron'; chevron.setAttribute('aria-hidden', 'true');
                summary.append(iconWrap, copy, chevron);
                const detail = document.createElement('div'); detail.className = 'pi-tool-detail';
                const pre = document.createElement('pre'); pre.textContent = file.text;
                detail.append(pre);
                details.append(summary, detail);
                const saved = this.toolViewState?.get(details.dataset.detailKey);
                if (saved) details.open = saved.open;
                container.append(details);
            }
        }
        formatTimeNode(timestamp, className) {
            if (typeof timestamp !== 'number' && typeof timestamp !== 'string') return null;
            const date = new Date(timestamp);
            if (!Number.isFinite(date.getTime())) return null;
            const time = document.createElement('time');
            time.className = className;
            time.dateTime = date.toISOString();
            time.textContent = messageTimeFormat.format(date);
            time.title = translateUi('消息时间：{0}', messageFullTimeFormat.format(date));
            time.setAttribute('aria-label', time.title);
            return time;
        }
        render(messages, live = null) {
            this.messages = messages;
            const position = this.scroll.capture();
            this.toolViewState = new Map([...this.content.querySelectorAll('[data-detail-key]')].map(node => [node.dataset.detailKey,
                {
                    open: node.open,
                    scroll: [...node.querySelectorAll('pre')].map(pre => ({ top: pre.scrollTop, left: pre.scrollLeft })),
                    thinkingTop: node.querySelector('.pi-thinking-content')?.scrollTop || 0
                }]));
            this.content.replaceChildren(); this.liveNode = null;
            if (this.delivery?.baseCount != null && messages.slice(this.delivery.baseCount).some(message => message.role === 'user' && textOf(message) === this.delivery.content && imagesOf(message).length === (this.delivery.images?.length || 0))) this.delivery = null;
            const sequence = [...messages, ...(this.delivery ? [this.delivery] : []), ...(live ? [live] : [])];
            const finalReplies = this.host.finalReplyIndices(sequence, this.busy);
            let userOrdinal = 0;
            for (const [index, message] of sequence.entries()) {
                if (!['user', 'assistant', 'toolResult', 'compactionSummary'].includes(message.role)) continue;
                if (message.role === 'toolResult') {
                    const paired = sequence.some(item => Array.isArray(item.content) && item.content.some(block => block.type === 'toolCall' && block.id === message.toolCallId));
                    if (!paired) this.content.appendChild(this.renderTool({ id: message.toolCallId, name: message.toolName }, message));
                    continue;
                }
                const isLive = message === live;
                const blocks = Array.isArray(message.content) ? message.content : (typeof message.content === 'string' && message.content ? [{ type: 'text', text: message.content }] : []);
                if (isLive && !blocks.some(block => block.type === 'toolCall' || (block.type === 'thinking' ? Boolean(block.thinking) : Boolean(block.text)))) continue;

                const text = message.role === 'compactionSummary' ? message.summary : textOf(message);
                const images = imagesOf(message);
                const article = document.createElement('article'); article.className = `pi-message ${message.role}`;
                article.dataset.messageKey = JSON.stringify(['side', message.role, message.timestamp]);
                const header = document.createElement('header'); const strong = document.createElement('strong');
                strong.textContent = message.role === 'user' ? translateUi('你') : message.role === 'compactionSummary' ? translateUi('侧聊摘要') : this.host.context().identity?.name || translateUi('Pi · 侧聊');
                header.appendChild(strong);
                if (message.role === 'user') {
                    const timeNode = this.formatTimeNode(message.timestamp, 'pi-message-time');
                    if (timeNode) header.append(timeNode);
                    if (message.delivery) {
                        const receipt = document.createElement('small'); receipt.className = 'pi-side-delivery'; receipt.dataset.state = message.delivery;
                        receipt.textContent = translateUi(message.delivery === 'failed' ? '未发送，草稿已保留' : message.delivery === 'uncertain' ? '发送结果待核对' : message.delivery === 'accepted' ? '已发送' : '正在发送…');
                        header.append(receipt);
                    } else if (text && text.trim()) {
                        const copyBtn = document.createElement('button');
                        copyBtn.type = 'button'; copyBtn.className = 'pi-message-action pi-side-user-copy';
                        copyBtn.dataset.sideAction = 'copy-user';
                        copyBtn.title = translateUi('复制消息'); copyBtn.setAttribute('aria-label', translateUi('复制消息'));
                        copyBtn.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i>';
                        copyBtn._sideText = text;
                        header.append(copyBtn);
                    }
                }
                article.appendChild(header);

                const body = document.createElement('div'); body.className = 'pi-message-body'; body.dataset.readingKey = article.dataset.messageKey;
                if (message.role === 'assistant') {
                    if (isLive) this.liveNodes = new Map();
                    for (const [blockIndex, block] of blocks.entries()) {
                        const liveKey = block.contentIndex ?? blockIndex;
                        if (block.type === 'thinking' && block.thinking) {
                            const thinkingNode = this.createThinkingBlock(block.thinking, `thinking-${index}-${liveKey}`, { streaming: Boolean(isLive && block.streaming) });
                            body.appendChild(thinkingNode);
                            if (isLive) this.liveNodes.set(liveKey, thinkingNode);
                        } else if (block.type === 'text' && block.text) {
                            const markdown = document.createElement('div'); markdown.className = 'pi-markdown';
                            if (isLive && this.host.renderStreamingMarkdown) {
                                this.host.renderStreamingMarkdown(markdown, block.text, fragment => this.decorateCodeBlocks(fragment, true));
                            } else {
                                markdown.innerHTML = this.host.renderMarkdown(block.text);
                                this.decorateCodeBlocks(markdown);
                            }
                            body.appendChild(markdown);
                            if (isLive) this.liveNodes.set(liveKey, markdown);
                        } else if (block.type === 'toolCall') {
                            const toolNode = this.renderTool(block, sequence.find(item => item.role === 'toolResult' && item.toolCallId === block.id), { streaming: Boolean(isLive && block.streaming) });
                            body.appendChild(toolNode);
                            if (isLive) this.liveNodes.set(liveKey, toolNode);
                        } else if (block.type === 'image') {
                            const img = document.createElement('img');
                            img.className = 'pi-message-image';
                            img.src = `data:${block.mimeType};base64,${block.data}`;
                            img.alt = translateUi('消息附件');
                            img.addEventListener('click', () => this.host.previewAttachment?.({ kind: 'image', name: translateUi('图片 {0}', blockIndex + 1), mimeType: block.mimeType, data: block.data, preview: img.src }));
                            body.appendChild(img);
                        }
                    }
                } else {
                    const markdown = document.createElement('div'); markdown.className = 'pi-markdown';
                    if (message.role === 'user') this.renderUserMessage(markdown, text, `side-user-${userOrdinal++}`);
                    else window.PiQuotes.renderUser(markdown, text);
                    if (markdown.childNodes.length) body.appendChild(markdown);
                    for (const [imgIndex, block] of images.entries()) {
                        const img = document.createElement('img');
                        img.className = 'pi-message-image';
                        img.src = `data:${block.mimeType};base64,${block.data}`;
                        img.alt = translateUi('消息附件');
                        img.addEventListener('click', () => this.host.previewAttachment?.({ kind: 'image', name: translateUi('图片 {0}', imgIndex + 1), mimeType: block.mimeType, data: block.data, preview: img.src }));
                        body.appendChild(img);
                    }
                }
                if (message.stopReason === 'aborted') {
                    const stopped = document.createElement('div'); stopped.className = 'pi-inline-stopped';
                    stopped.textContent = message.errorMessage || translateUi('回复已停止');
                    body.appendChild(stopped);
                } else if (message.stopReason === 'length') {
                    const notice = document.createElement('div'); notice.className = 'pi-inline-stopped';
                    notice.textContent = translateUi('本次回复已达到输出上限，可发送消息要求继续。');
                    body.appendChild(notice);
                } else if (message.errorMessage || message.stopReason === 'error') {
                    const error = document.createElement('p'); error.className = 'pi-inline-error';
                    error.textContent = message.errorMessage || translateUi('回复已停止');
                    body.appendChild(error);
                }
                article.appendChild(body);
                if (message.role === 'assistant' && text && finalReplies.has(index)) {
                    const footer = document.createElement('footer'); footer.className = 'pi-message-actions';
                    for (const [action, title, icon] of [['copy', translateUi("复制侧聊回复"), 'fa-regular fa-copy']]) {
                        const button = document.createElement('button'); button.type = 'button'; button.className = 'pi-message-action';
                        button.dataset.sideAction = action; button.title = title; button.setAttribute('aria-label', title); button.innerHTML = `<i class="${icon}" aria-hidden="true"></i>`; button._sideText = text; footer.appendChild(button);
                    }
                    const replyTime = this.formatTimeNode(message.timestamp, 'pi-reply-time');
                    if (replyTime) footer.appendChild(replyTime);
                    article.appendChild(footer);
                }
                this.content.appendChild(article);
                if (isLive) this.liveNode = article;
            }
            if (!this.content.children.length && !(this.busy || this.sending)) {
                const emptyWrap = document.createElement('div');
                emptyWrap.className = `pi-side-empty-state${this.history.length ? ' is-compact' : ''}`;
                if (!this.history.length) {
                    const mark = document.createElement('span'); mark.className = 'pi-side-empty-icon'; mark.setAttribute('aria-hidden', 'true');
                    mark.innerHTML = '<i class="fa-regular fa-comment-dots"></i>';
                    emptyWrap.append(mark);
                }
                const empty = document.createElement('p'); empty.className = 'pi-side-empty';
                empty.textContent = translateUi('在这里聊，不打断主对话。');
                emptyWrap.append(empty);
                if (!this.history.length) {
                    const hint = document.createElement('small'); hint.className = 'pi-side-empty-hint';
                    hint.textContent = translateUi('支持引用正文、临时附件与独立切换模型');
                    emptyWrap.append(hint);
                }
                this.content.appendChild(emptyWrap);
            }
            for (const details of this.content.querySelectorAll('[data-detail-key]')) {
                const saved = this.toolViewState.get(details.dataset.detailKey);
                if (saved) {
                    details.querySelectorAll('pre').forEach((pre, i) => { pre.scrollTop = saved.scroll[i]?.top || 0; pre.scrollLeft = saved.scroll[i]?.left || 0; });
                    const thinkingBody = details.querySelector('.pi-thinking-content');
                    if (thinkingBody && saved.thinkingTop) thinkingBody.scrollTop = saved.thinkingTop;
                }
            }
            this.renderFeedback();
            this.scroll.restore(position);
        }
        async synchronize() {
            if (!this.connected) return;
            const generation = this.generation, revision = this.revision;
            try {
                const [state, data, stats] = await Promise.all([this.request('get_state'), this.request('get_messages'), this.request('get_session_stats')]);
                if (generation !== this.generation || revision !== this.revision) return;
                this.busy = Boolean(state.isStreaming || state.isCompacting); this.uncertain ||= Boolean(state.uncertain);
                if (!this.busy) { this.clearLive(); this.setActivity(null); this.render(data.messages || []); }
                else if (state.isCompacting) this.setActivity({ kind: 'compacting' });
                this.showModel(state); this.setToolState(state);
                this.updateUsage(stats); this.controls();
            } catch {}
        }
        hasState() { return Boolean(this.socket || this.starting || this.messages.length || this.history.length || this.input.value || this.quotes.length || this.files.length || this.attachmentReads); }
        destroy() {
            this.destroyed = true;
            this.starting = null;
            this.setActivity(null);
            this.clearLive();
            this.dropSocket();
            this.clearAttachments();
            this.history = []; this.messages = []; this.quotes = []; this.toolEvents.clear(); this.userTextState.clear(); this.input.value = '';
            this.scroll.resizeObserver.disconnect(); this.scroll.mutationObserver.disconnect();
            if (this.scroll.frame !== null) cancelAnimationFrame(this.scroll.frame);
            if (this.frame) cancelAnimationFrame(this.frame);
            if (this.toolFrame) cancelAnimationFrame(this.toolFrame);
            this.modelPicker?.dispose(); this.root.remove();
        }
        updateUsage(stats = {}) {
            const usage = stats.contextUsage;
            $('pi-side-usage').textContent = translateUi("侧聊上下文 {0} / {1}{2}", tokenText(usage?.tokens), tokenText(usage?.contextWindow), typeof stats.cost === 'number' ? ` · $${stats.cost.toFixed(4)}` : '');
        }
    }
    return new SideThread(host);
    }

    class PiSideChat {
        constructor(host) {
            this.host = host;
            this.enabled = false;
            this.retention = false;
            this.entries = new Map();
            this.maxEntries = 3;
            this.nextPickerId = 1;
            this.title = document.createElement('span'); this.title.className = 'pi-side-panel-title';
            document.querySelector('.inspector-heading').prepend(this.title);
            const root = $('pi-side-chat');
            this.template = root.cloneNode(true);
            this.anchor = document.createComment('side-chat-panel'); root.before(this.anchor);
            this.current = this.create(host.context(), root);
            $('pi-toggle-side-chat').addEventListener('click', () => this.run(() => this.open()));
            $('pi-side-tab').addEventListener('click', () => this.run(() => this.open()));
            $('pi-details-tab').addEventListener('click', () => this.showPane('details'));
            $('pi-inspector-tabs').addEventListener('keydown', event => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || event.target.getAttribute('role') !== 'tab') return;
                event.preventDefault();
                const tabs = [...$('pi-inspector-tabs').querySelectorAll('[role="tab"]')].filter(tab => !tab.hidden);
                const index = tabs.indexOf(event.target);
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
                tabs[next].click(); tabs[next].focus();
            });
        }
        activity() {
            const entry = this.current;
            // Retained work from another thread must never decorate this thread.
            if (!entry || entry.destroyed || (entry.retainOnSwitch ? entry.key : entry.parentKey) !== this.key()) return {};
            return { busy: entry.connected && (entry.busy || entry.submitting), waiting: entry.connected && Boolean(entry.confirmation),
                starting: Boolean(entry.starting || entry.sending && !entry.connected), uncertain: Boolean(entry.uncertain), unread: Boolean(entry.unread) };
        }
        key(ctx = this.host.context()) { return JSON.stringify([ctx.cwd, ctx.session?.id]); }
        create(ctx, root = this.template.cloneNode(true)) {
            const saved = { ...ctx, session: ctx.session && { ...ctx.session } }, key = this.key(ctx);
            let entry;
            const isCurrent = () => this.current === entry && this.key() === key;
            const guard = action => (...args) => {
                if (this.retention && !isCurrent()) throw new Error(translateUi("侧聊属于其他线程，请先返回原线程"));
                return action(...args);
            };
            entry = createThread({ ...this.host,
                context: () => !this.retention || isCurrent() ? this.host.context() : { ...saved, connected: false },
                prepare: guard(options => this.host.prepare({ ...options, ...(this.toolsEnabled ? { toolMode: 'assist' } : {}), ...(entry.retainOnSwitch ? { retainOnSwitch: true } : {}) })),
                modelOptions: guard(() => this.host.modelOptions()), focusMain: guard(() => this.host.focusMain()),
                toast: (...args) => { if (!this.retention || isCurrent()) this.host.toast(...args); }
            }, root, this);
            entry.key = key; entry.ephemeral = Boolean(ctx.session?.ephemeral);
            entry.retainOnSwitch = this.retention && !entry.ephemeral && Boolean(ctx.session?.id);
            entry.setEnabled(this.enabled, this.fullContext);
            return entry;
        }
        reserve(entry) {
            if (entry.destroyed || this.current !== entry) throw new Error(translateUi("请先返回这段侧聊所属的线程"));
            if (!entry.retainOnSwitch) return;
            const liveCount = [...this.entries.values()].filter(item => item !== entry && (item.socket || item.starting)).length;
            if (liveCount >= this.maxEntries) throw new Error(translateUi('本页最多同时运行 3 段侧聊，请先结束其他线程的侧聊；历史记录不会自动删除。'));
            this.entries.set(entry.key, entry);
        }
        reconcile(entry) {
            if (!entry.hasState()) {
                if (this.entries.get(entry.key) === entry) this.entries.delete(entry.key);
                if (this.current !== entry && !entry.destroyed) entry.destroy();
            }
        }
        sync() {
            const ctx = this.host.context(), key = this.key(ctx);
            if (!this.retention || this.current?.key === key) return;
            const old = this.current;
            if (old) {
                const reading = old.scroll.capture();
                old.panelTop = old.root.scrollTop;
                old.modelPicker?.close(); old.root.remove(); old.scroll.restore(reading);
                if (old.retainOnSwitch && old.hasState()) this.entries.set(old.key, old);
                else { this.entries.delete(old.key); old.destroy(); }
            }
            const entry = this.entries.get(key) || this.create(ctx);
            this.current = entry;
            if (entry.live) entry.render(entry.messages, entry.live);
            this.anchor.after(entry.root);
            entry.root.hidden = !$('pi-inspector').classList.contains('show-side');
            entry.scroll.update();
            requestAnimationFrame(() => { if (this.current === entry) entry.root.scrollTop = entry.panelTop || 0; });
            if (entry.connected) void entry.synchronize();
        }
        setEnabled(enabled, fullContext = false, retention = false, toolsEnabled = false, modelsEnabled = false, lifecycleEnabled = false, uploadsEnabled = true) {
            this.lifecycleEnabled = lifecycleEnabled;
            this.modelsEnabled = modelsEnabled;
            this.toolsEnabled = toolsEnabled;
            this.uploadsEnabled = uploadsEnabled;
            this.enabled = enabled; this.fullContext = fullContext;
            // Capability changes are only applied before an entry has a running conversation.
            if (retention !== this.retention && !this.current.hasState() && !this.entries.size) {
                this.retention = retention;
                const old = this.current;
                this.current = this.create(this.host.context());
                old.destroy(); this.anchor.after(this.current.root);
            }
            this.updateParent();
        }
        updateParent() {
            this.sync();
            $('pi-toggle-side-chat').hidden = !this.enabled;
            $('pi-side-tab').hidden = !this.enabled;
            $('pi-toggle-side-chat').disabled = !this.host.context().connected;
            if (!this.current.hasState()) { this.current.toolMode = this.toolsEnabled ? 'assist' : 'none'; this.current.toolAccess = 'read'; }
            this.current.setEnabled(this.enabled, this.fullContext);
        }
        async run(action) {
            this.sync();
            const entry = this.current;
            try { return await action(); }
            catch (error) {
                if (error.code === 'SIDE_CANCELLED') return false;
                if (!entry.destroyed) entry.status(error.message, true);
                if (this.current === entry) this.host.toast(error.message, 'error');
                return false;
            }
        }
        open(options) { this.sync(); return this.current.open(options); }
        showPane(mode) {
            this.sync();
            const side = mode === 'side';
            if (side) { this.current.unread = false; this.host.changed?.(); }
            $('pi-inspector-details').hidden = mode !== 'details';
            this.current.root.hidden = !side;
            $('pi-changes').hidden = mode !== 'changes';
            $('pi-history').hidden = mode !== 'history';
            for (const [id, selected] of [['pi-details-tab', mode === 'details'], ['pi-side-tab', side], ['pi-changes-tab', mode === 'changes'], ['pi-history-tab', mode === 'history']]) {
                $(id).setAttribute('aria-selected', String(selected)); $(id).tabIndex = selected ? 0 : -1;
            }
            const panel = $('pi-inspector');
            panel.classList.toggle('show-side', side); panel.classList.toggle('show-history', mode === 'history'); panel.classList.toggle('show-changes', mode === 'changes'); panel.classList.add('open');
            if (innerWidth <= 900) $('pi-session-pane').classList.remove('open');
            this.current.scroll.update();
        }
        parentDisconnected() {
            const entry = this.current;
            if (entry?.connected || entry?.starting) {
                entry.phase = 'ended'; entry.updateSessionNote();
                entry.starting = null; entry.dropSocket(); entry.status(translateUi("主连接已断开，侧聊已结束；记录仍可复制"), true);
                this.reconcile(entry);
            }
        }
        forget(key) {
            const entry = this.entries.get(key) || (this.current?.key === key ? this.current : null);
            this.entries.delete(key);
            if (!entry) return;
            if (this.current === entry) {
                this.current = this.create(this.host.context());
                this.current.root.hidden = !$('pi-inspector').classList.contains('show-side');
                this.anchor.after(this.current.root);
            }
            entry.destroy();
        }
        // Side chats a page reload would end (checked before deliberate reloads such as a language switch).
        liveCount() { return new Set([...this.entries.values(), this.current].filter(entry => entry && entry.hasState())).size; }
        disposeAll() {
            const entries = new Set([...this.entries.values(), this.current]);
            this.entries.clear();
            for (const entry of entries) entry?.destroy();
            this.current = this.create(this.host.context()); this.anchor.after(this.current.root);
            this.current.root.hidden = !$('pi-inspector').classList.contains('show-side');
        }
    }
    window.PiSideChat = PiSideChat;
})();
