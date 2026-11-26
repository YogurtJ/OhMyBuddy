(() => {
    const translateUi = globalThis.PiI18n?.t || ((text, ...values) => text.replace(/\{(\d+)\}/g, (_, index) => values[index] ?? `{${index}}`));
    const node = (tag, text, className) => {
        const n = document.createElement(tag);
        if (text) n.textContent = text;
        if (className) n.className = className;
        return n;
    };
    const stopTracks = stream => stream?.getTracks().forEach(track => track.stop());
    function splitModelLabel(model) {
        const raw = String(model?.name || model?.modelId || model?.id || '');
        const index = raw.indexOf(' / ');
        if (index > 0 && index < raw.length - 3) {
            return { provider: raw.slice(0, index), title: raw.slice(index + 3) };
        }
        return { provider: model?.provider || '', title: raw };
    }
    function protocolTag(protocol) {
        if (protocol === 'qwen-asr') return translateUi("千问原生");
        if (protocol === 'mimo') return translateUi("音频消息");
        if (protocol === 'openai') return translateUi("音频转录");
        return '';
    }
    function wav(chunks, rate) {
        const count = chunks.reduce((sum, chunk) => sum + chunk.length, 0), input = new Float32Array(count);
        let at = 0; for (const chunk of chunks) { input.set(chunk, at); at += chunk.length; }
        const frames = Math.floor(count * 16000 / rate), buffer = new ArrayBuffer(44 + frames * 2), view = new DataView(buffer);
        const text = (at, value) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
        text(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true); text(8, 'WAVE'); text(12, 'fmt ');
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
        text(36, 'data'); view.setUint32(40, frames * 2, true);
        for (let i = 0; i < frames; i++) {
            const start = Math.floor(i * rate / 16000), end = Math.min(count, Math.max(start + 1, Math.floor((i + 1) * rate / 16000)));
            let value = 0; for (let j = start; j < end; j++) value += input[j];
            value = Math.max(-1, Math.min(1, value / (end - start)));
            view.setInt16(44 + i * 2, value * (value < 0 ? 32768 : 32767), true);
        }
        return new Blob([buffer], { type: 'audio/wav' });
    }
    const base64 = blob => new Promise((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = () => reject(new Error(translateUi("无法读取录音"))); reader.readAsDataURL(blob);
    });
    class PiComposerVoice {
        constructor(host) {
            this.host = host;
            this.group = document.getElementById('pi-transcribe-group');
            this.button = document.getElementById('pi-transcribe-button');
            this.menuButton = document.getElementById('pi-transcribe-menu-button');
            this.enabled = false; this.phase = 'idle'; this.epoch = 0; this.catalogRequest = 0; this.lastLoadedAt = 0;
            this.pendingAudio = null; this.menuOpen = false; this.menuSaving = false; this.menuEpoch = 0; this.replyTtsSummary = null;
            this.bar = node('section', '', 'pi-voice-bar'); this.bar.id = 'pi-voice-bar'; this.bar.hidden = true;
            this.bar.setAttribute('aria-label', translateUi("语音转录"));
            this.message = node('p'); this.message.setAttribute('role', 'status'); this.message.setAttribute('aria-live', 'polite');
            this.result = node('textarea'); this.result.id = 'pi-voice-result'; this.result.hidden = true; this.result.setAttribute('aria-label', translateUi("转录文字"));
            this.configure = this.action(translateUi("去配置"), () => this.openSpeechSettings('speech'));
            this.configure.className = 'pi-voice-configure'; this.configure.hidden = true;
            this.close = this.action('', () => { this.cancel(); this.clearRecovery(); this.showModelMeta(null); this.bar.hidden = true; this.button.focus(); });
            this.close.className = 'pi-voice-close'; this.close.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
            const notice = node('div', '', 'pi-voice-notice'); notice.append(this.message, this.configure, this.close);
            this.meta = node('div', '', 'pi-voice-meta'); this.meta.hidden = true;
            this.recovery = node('div', '', 'pi-voice-recovery'); this.recovery.hidden = true;
            this.use = this.action(translateUi("加入当前草稿"), () => this.insert()); this.use.hidden = true;
            this.copy = this.action(translateUi("复制文字"), () => this.host.copy(this.result.value)); this.copy.hidden = true;
            this.bar.append(notice, this.meta, this.recovery, this.result, this.use, this.copy);
            document.getElementById('pi-attachments').before(this.bar);

            this.menu = node('div', '', 'pi-voice-menu');
            this.menu.id = 'pi-voice-menu'; this.menu.hidden = true;
            this.menu.setAttribute('role', 'dialog');
            this.menu.setAttribute('aria-label', translateUi("语音模型与设置"));
            (this.button.closest('.pi-composer') || this.bar.parentElement).append(this.menu);

            this.button.addEventListener('click', () => this.toggle());
            this.button.addEventListener('contextmenu', event => {
                if (!this.enabled || this.phase !== 'idle') return;
                event.preventDefault();
                void this.openMenu();
            });
            this.menuButton?.addEventListener('click', () => {
                if (this.menuOpen) this.closeMenu();
                else void this.openMenu();
            });
            document.addEventListener('pointerdown', event => {
                if (!this.menuOpen) return;
                if (this.menu.contains(event.target) || this.menuButton?.contains(event.target) || this.button.contains(event.target)) return;
                this.closeMenu();
            });
            document.addEventListener('keydown', event => {
                if (event.key === 'Escape' && this.menuOpen) {
                    event.preventDefault();
                    this.closeMenu(true);
                }
            });
            window.addEventListener('pagehide', () => this.cancel());
            document.addEventListener('visibilitychange', () => {
                if (document.hidden && ['permission', 'recording'].includes(this.phase)) this.cancel();
                else if (!document.hidden && this.enabled && this.phase === 'idle') this.refresh();
            });
            for (const event of ['transcription:configured', 'media-lab:configured', 'workspace:settings-closed', 'workspace:access-ready']) {
                window.addEventListener(event, () => { if (this.enabled) void this.load(true, { silent: true }); });
            }
            window.addEventListener('reply-tts:configured', () => {
                this.replyTtsSummary = null;
                if (this.menuOpen) void this.loadReplyTtsSummary().then(() => this.renderMenu());
            });
            this.sync();
        }
        action(text, fn) { const b = node('button', text); b.type = 'button'; b.addEventListener('click', fn); return b; }
        openSpeechSettings(section = 'speech') {
            this.closeMenu();
            window.dispatchEvent(new CustomEvent('workspace:open-settings', { detail: { tab: 'media', section } }));
        }
        status(text, options = false) {
            const opts = typeof options === 'object' && options !== null ? options : { configure: Boolean(options) };
            this.message.textContent = text;
            if (this.configure) {
                this.configure.textContent = opts.configureLabel || translateUi("去配置");
                this.configure.hidden = !opts.configure;
            }
            this.bar.hidden = false;
        }
        showModelMeta(model) {
            if (!this.meta) return;
            if (!model) { this.meta.replaceChildren(); this.meta.hidden = true; return; }
            this.meta.replaceChildren(
                node('span', translateUi("当前模型：{0}", model.name), 'pi-voice-model-pill')
            );
            this.meta.hidden = false;
        }
        clearRecovery() {
            this.pendingAudio = null;
            if (!this.recovery) return;
            this.recovery.replaceChildren();
            this.recovery.hidden = true;
        }
        renderRecovery() {
            if (!this.recovery || !this.pendingAudio || !this.catalog?.models?.length) {
                this.clearRecovery();
                return;
            }
            this.recovery.replaceChildren();
            const select = node('select', '', 'pi-voice-recovery-select');
            select.setAttribute('aria-label', translateUi("选择语音转录模型"));
            for (const model of this.catalog.models) select.append(new Option(model.name, model.id));
            select.value = this.model?.id || this.catalog.models[0].id;
            const retry = this.action(translateUi("用此模型转录"), async () => {
                if (!this.pendingAudio || this.phase !== 'idle') return;
                const chosen = select.value;
                if (chosen && chosen !== this.model?.id) {
                    const updated = await this.selectModel(chosen, { silent: true });
                    if (!updated && !this.catalog?.models?.some(m => m.id === chosen)) return;
                }
                const target = this.catalog?.models?.find(m => m.id === chosen) || this.model;
                if (!target || !this.pendingAudio) return;
                const { blob, origin } = this.pendingAudio;
                this.clearRecovery();
                await this.submit(blob, origin, target.id, this.catalog.revision);
            });
            retry.className = 'pi-voice-retry';
            this.recovery.append(select, retry);
            this.recovery.hidden = false;
        }
        resolveModel(data) {
            const list = data?.models || [];
            if (!list.length) return null;
            if (data.savedDefaultModelId) {
                const saved = list.find(model => model.id === data.savedDefaultModelId);
                if (saved) return saved;
            }
            let preferred = '';
            try { preferred = localStorage.getItem('pi.web.transcriptionModel') || ''; } catch {}
            if (preferred) {
                const local = list.find(model => model.id === preferred);
                if (local) return local;
            }
            if (data.defaultModelId) {
                const fallback = list.find(model => model.id === data.defaultModelId);
                if (fallback) return fallback;
            }
            return list[0];
        }
        async setEnabled(value) { if (!value) { this.cancel(); this.closeMenu(); } this.enabled = value; this.sync(); if (value) await this.load(); }
        refresh() {
            if (!this.enabled || this.phase !== 'idle' || this.loading) return;
            if (this.lastLoadedAt && Date.now() - this.lastLoadedAt < 2500) return;
            void this.load(true, { silent: true });
        }
        async load(force = false, { silent = false } = {}) {
            if (this.loading && !force) return this.loading;
            const request = ++this.catalogRequest;
            this.loading = (async () => {
                try {
                    const data = await this.host.api('/api/pi/composer/transcription');
                    if (!this.enabled || request !== this.catalogRequest) return { ok: false, stale: true };
                    this.catalog = data;
                    this.lastLoadedAt = Date.now();
                    this.model = this.resolveModel(data);
                    if (this.menuOpen) this.renderMenu();
                    return { ok: true, data };
                } catch (error) {
                    if (request !== this.catalogRequest) return { ok: false, stale: true };
                    this.catalog = this.model = null;
                    if (!silent) this.status(translateUi(error.message), { configure: true, configureLabel: translateUi("语音设置") });
                    if (this.menuOpen) this.renderMenu(error.message);
                    return { ok: false, error };
                } finally {
                    if (request === this.catalogRequest) { this.loading = null; this.sync(); }
                }
            })();
            this.sync(); return this.loading;
        }
        async loadReplyTtsSummary() {
            try {
                const snapshot = await this.host.api('/api/pi/settings/reply-tts');
                const models = snapshot?.models || [];
                const active = snapshot?.defaults?.modelId
                    ? models.find(item => item.id === snapshot.defaults.modelId)
                    : !snapshot?.hasSavedDefaults ? models.find(item => item.preferred && item.executable) : null;
                if (active) {
                    const voice = snapshot?.defaults?.parameters?.voice;
                    this.replyTtsSummary = voice ? `${active.name} · ${voice}` : active.name;
                } else if (snapshot?.warning) {
                    this.replyTtsSummary = translateUi("默认配置已失效");
                } else {
                    this.replyTtsSummary = translateUi("未配置默认朗读模型");
                }
            } catch {
                this.replyTtsSummary = '';
            }
        }
        async selectModel(modelId, { silent = false } = {}) {
            if (this.menuSaving) return false;
            try { localStorage.setItem('pi.web.transcriptionModel', modelId); } catch {}
            const chosen = this.catalog?.models?.find(model => model.id === modelId) || null;
            if (chosen) this.model = chosen;
            if (this.catalog?.preferencesSupported && Number.isSafeInteger(this.catalog.preferenceRevision)) {
                this.menuSaving = true;
                if (this.menuOpen) this.renderMenu();
                try {
                    const saved = await this.host.api('/api/pi/composer/transcription/preferences', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ defaultModelId: modelId, expectedRevision: this.catalog.preferenceRevision })
                    });
                    if (saved?.catalog) {
                        this.catalog = saved.catalog;
                        this.lastLoadedAt = Date.now();
                        this.model = this.resolveModel(saved.catalog);
                    }
                    window.dispatchEvent(new CustomEvent('transcription:configured'));
                    return true;
                } catch (error) {
                    await this.load(true, { silent: true });
                    if (!silent && this.menuOpen) this.renderMenu(error.message);
                    else if (!silent) this.host.toast?.(error.message, 'error');
                    return false;
                } finally {
                    this.menuSaving = false;
                    this.sync();
                    if (this.menuOpen) this.renderMenu();
                }
            }
            window.dispatchEvent(new CustomEvent('transcription:configured'));
            this.sync();
            return true;
        }
        async openMenu() {
            if (!this.enabled || this.phase !== 'idle') return;
            const view = ++this.menuEpoch;
            this.menuOpen = true;
            this.menu.hidden = false;
            this.menuButton?.setAttribute('aria-expanded', 'true');
            this.renderMenu('', true);
            const [catalogResult] = await Promise.all([
                this.load(true, { silent: true }),
                this.loadReplyTtsSummary()
            ]);
            if (!this.menuOpen || view !== this.menuEpoch) return;
            this.renderMenu(catalogResult?.ok === false ? catalogResult.error?.message || '' : '');
        }
        closeMenu(restoreFocus = false) {
            if (!this.menuOpen) return;
            this.menuOpen = false;
            this.menuEpoch++;
            this.menu.hidden = true;
            this.menu.replaceChildren();
            this.menuButton?.setAttribute('aria-expanded', 'false');
            if (restoreFocus) this.menuButton?.focus();
        }
        renderMenu(errorMessage = '', loading = false) {
            if (!this.menuOpen) return;
            this.menu.replaceChildren();
            const head = node('div', '', 'pi-voice-menu-head');
            head.append(node('strong', translateUi("语音转录（ASR）")));
            const refreshBtn = this.action('', () => void this.openMenu());
            refreshBtn.className = 'icon-btn subtle pi-voice-menu-refresh';
            refreshBtn.title = translateUi("刷新转录模型");
            refreshBtn.setAttribute('aria-label', refreshBtn.title);
            refreshBtn.disabled = loading || this.menuSaving;
            refreshBtn.innerHTML = `<i class="fa-solid fa-rotate${loading ? ' fa-spin' : ''}" aria-hidden="true"></i>`;
            head.append(refreshBtn);
            this.menu.append(head);

            if (errorMessage) {
                const err = node('p', translateUi(errorMessage), 'pi-voice-menu-error');
                err.setAttribute('role', 'alert');
                this.menu.append(err);
            }

            const models = this.catalog?.models || [];
            if (loading && !models.length) {
                this.menu.append(node('p', translateUi("正在读取转录模型…"), 'pi-voice-menu-empty'));
            } else if (!models.length) {
                const empty = node('div', '', 'pi-voice-menu-empty-box');
                empty.append(node('p', translateUi("尚未配置可用的语音转录模型。"), 'pi-voice-menu-empty'));
                const add = this.action(translateUi("添加转录模型"), () => this.openSpeechSettings('speech'));
                add.className = 'pi-voice-menu-primary';
                empty.append(add);
                this.menu.append(empty);
            } else {
                const list = node('div', '', 'pi-voice-menu-list');
                list.setAttribute('role', 'radiogroup');
                list.setAttribute('aria-label', translateUi("语音转录（ASR）"));
                for (const model of models) {
                    const selected = this.model?.id === model.id;
                    const item = node('button', '', 'pi-voice-menu-option');
                    item.type = 'button';
                    item.setAttribute('role', 'menuitemradio');
                    item.setAttribute('aria-checked', String(selected));
                    item.disabled = this.menuSaving;
                    const parts = splitModelLabel(model);
                    const copy = node('span', '', 'pi-voice-menu-copy');
                    copy.append(node('strong', parts.title));
                    const meta = [parts.provider, protocolTag(model.protocol), model.source === 'native' ? translateUi("对话服务商") : ''].filter(Boolean).join(' · ');
                    if (meta) copy.append(node('small', meta));
                    const check = node('i', '', 'fa-solid fa-check pi-voice-menu-check');
                    check.setAttribute('aria-hidden', 'true');
                    item.append(copy, check);
                    item.addEventListener('click', async () => {
                        const ok = await this.selectModel(model.id);
                        if (ok) this.closeMenu(true);
                    });
                    list.append(item);
                }
                this.menu.append(list);
            }

            const footer = node('div', '', 'pi-voice-menu-footer');
            if (window.PiReplyTts?.open) {
                const ttsBtn = node('button', '', 'pi-voice-menu-link');
                ttsBtn.type = 'button';
                const icon = node('i', '', 'fa-solid fa-volume-high'); icon.setAttribute('aria-hidden', 'true');
                const copy = node('span', '', 'pi-voice-menu-copy');
                copy.append(node('strong', translateUi("回复朗读（TTS）")));
                copy.append(node('small', this.replyTtsSummary || translateUi("配置默认朗读模型与音色")));
                const chevron = node('i', '', 'fa-solid fa-chevron-right pi-voice-menu-arrow'); chevron.setAttribute('aria-hidden', 'true');
                ttsBtn.append(icon, copy, chevron);
                ttsBtn.addEventListener('click', () => { this.closeMenu(); window.PiReplyTts.open(); });
                footer.append(ttsBtn);
            }
            const manageBtn = node('button', '', 'pi-voice-menu-link');
            manageBtn.type = 'button';
            const gear = node('i', '', 'fa-solid fa-sliders'); gear.setAttribute('aria-hidden', 'true');
            const manageCopy = node('span', '', 'pi-voice-menu-copy');
            manageCopy.append(node('strong', translateUi("管理语音模型与服务")));
            manageCopy.append(node('small', translateUi("新增、编辑或隐藏 TTS / ASR 模型")));
            const arrow = node('i', '', 'fa-solid fa-chevron-right pi-voice-menu-arrow'); arrow.setAttribute('aria-hidden', 'true');
            manageBtn.append(gear, manageCopy, arrow);
            manageBtn.addEventListener('click', () => this.openSpeechSettings('speech'));
            footer.append(manageBtn);
            this.menu.append(footer);
        }
        sync() {
            const context = this.host.context();
            if (['permission', 'recording'].includes(this.phase) && (!context.connected || this.origin?.key !== context.key || this.origin?.generation !== context.generation)) this.cancel();
            if (this.menuOpen && (!this.enabled || !context.connected || this.phase !== 'idle')) this.closeMenu();
            if (this.group) this.group.hidden = !this.enabled;
            this.button.hidden = !this.enabled;
            this.button.disabled = !this.enabled || (this.phase === 'idle' && Boolean(this.loading)) || this.phase === 'transcribing' || this.phase === 'permission'
                || (Boolean(this.model) && (!context.connected || context.submitting));
            if (this.menuButton) {
                this.menuButton.hidden = !this.enabled;
                this.menuButton.disabled = !this.enabled || this.phase !== 'idle';
            }
            this.button.dataset.recording = String(this.phase === 'recording');
            this.button.title = this.phase === 'recording' ? translateUi("结束录音并转录")
                : this.phase === 'transcribing' ? translateUi("正在转录…")
                : this.model ? translateUi("开始录音（{0}）", this.model.name) : translateUi("开始录音");
            this.button.setAttribute('aria-label', this.button.title); this.button.setAttribute('aria-pressed', String(this.phase === 'recording'));
            this.button.querySelector('i').className = this.phase === 'recording' ? 'fa-solid fa-stop' : this.phase === 'transcribing' ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-microphone';
            const closeLabel = ['permission', 'recording'].includes(this.phase) ? translateUi("取消录音") : translateUi("关闭转录提示");
            this.close.title = closeLabel; this.close.setAttribute('aria-label', closeLabel);
            this.use.disabled = !context.connected || context.submitting;
        }
        async toggle() {
            this.closeMenu();
            if (this.phase === 'recording') return this.finish();
            if (this.phase !== 'idle') return;
            this.clearRecovery();
            if (!this.catalog) await this.load(true, { silent: true });
            if (!this.model) {
                this.showModelMeta(null);
                this.status(translateUi("没有可用的转录模型。"), { configure: true, configureLabel: translateUi("去配置") });
                void this.load(true, { silent: true }).then(result => {
                    if (result?.ok && this.model && this.phase === 'idle' && !this.bar.hidden) {
                        this.status(translateUi("已发现可用转录模型（{0}），再点一次麦克风即可录音。", this.model.name), { configure: true, configureLabel: translateUi("语音设置") });
                    }
                });
                return;
            }
            if (!this.host.context().connected || this.host.context().submitting) return;
            const Audio = window.AudioContext || window.webkitAudioContext;
            if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !Audio) { this.status(translateUi("麦克风需要 HTTPS 或 localhost 和浏览器录音支持。")); return; }
            this.origin = { ...this.host.context() };
            const epoch = ++this.epoch;
            this.phase = 'permission'; this.status(translateUi("正在请求麦克风权限…")); this.sync();
            try {
                // Resume inside the gesture, before awaiting catalog refresh or microphone permission (Safari).
                this.audio = new Audio(); const resumeAudio = this.audio.resume();
                const refreshed = await this.load(true, { silent: true });
                if (epoch !== this.epoch) { this.release(); return; }
                if (!refreshed.ok) {
                    this.release(); this.phase = 'idle'; this.showModelMeta(null);
                    this.status(translateUi(refreshed.error?.message || "无法读取语音模型，请检查服务商与认证配置"), { configure: true, configureLabel: translateUi("语音设置") });
                    this.sync(); return;
                }
                if (!this.model) {
                    this.release(); this.phase = 'idle'; this.showModelMeta(null);
                    this.status(translateUi("没有可用的转录模型。"), { configure: true, configureLabel: translateUi("去配置") });
                    this.sync(); return;
                }
                this.recordModel = { ...this.model }; this.recordRevision = this.catalog.revision;
                await resumeAudio;
                if (epoch !== this.epoch) { this.release(); return; }
                const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 }, video: false });
                if (epoch !== this.epoch) { stopTracks(stream); this.release(); return; }
                this.stream = stream; this.chunks = []; this.samples = 0; this.rate = this.audio.sampleRate;
                this.source = this.audio.createMediaStreamSource(stream); this.processor = this.audio.createScriptProcessor(4096, 1, 1);
                this.processor.onaudioprocess = event => {
                    if (this.phase !== 'recording') return;
                    const chunk = event.inputBuffer.getChannelData(0), room = Math.max(0, this.rate * 120 - this.samples);
                    this.chunks.push(chunk.slice(0, room)); this.samples += Math.min(room, chunk.length);
                    if (this.samples >= this.rate * 120) { this.status(translateUi("已达到两分钟，正在结束录音并转录…")); void this.finish(); }
                };
                this.source.connect(this.processor); this.processor.connect(this.audio.destination);
                this.startedAt = Date.now(); this.phase = 'recording'; this.result.hidden = true; this.use.hidden = this.copy.hidden = true;
                this.showModelMeta(this.recordModel);
                this.timer = setInterval(() => {
                    const seconds = Math.floor((Date.now() - this.startedAt) / 1000);
                    this.status(translateUi("录音中 {0} 秒，再点麦克风结束并转录", seconds));
                    if (seconds >= 120) void this.finish();
                }, 1000);
                this.status(translateUi("录音中 {0} 秒，再点麦克风结束并转录", 0)); this.sync();
            } catch {
                if (epoch !== this.epoch) return;
                this.release(); this.phase = 'idle'; this.showModelMeta(null); this.status(translateUi("无法使用麦克风，请检查浏览器权限。")); this.sync();
            }
        }
        release() {
            clearInterval(this.timer); stopTracks(this.stream); this.stream = null;
            this.source?.disconnect(); this.processor?.disconnect(); if (this.processor) this.processor.onaudioprocess = null;
            this.source = this.processor = null;
            const audio = this.audio; this.audio = null; if (audio && audio.state !== 'closed') void audio.close().catch(() => {});
        }
        cancel() {
            if (!['permission', 'recording'].includes(this.phase)) return;
            this.epoch++; this.release(); this.chunks = []; this.phase = 'idle'; this.showModelMeta(null); this.status(translateUi("录音已取消，未上传")); this.sync();
        }
        async finish() {
            if (this.phase !== 'recording') return;
            const chunks = this.chunks, rate = this.rate, origin = this.origin;
            this.release(); this.chunks = [];
            if (this.samples < rate / 4) { this.phase = 'idle'; this.showModelMeta(null); this.status(translateUi("录音太短，请重新录音")); this.sync(); return; }
            await this.submit(wav(chunks, rate), origin, this.recordModel.id, this.recordRevision);
        }
        async submit(blob, origin, modelId, revision) {
            if (this.phase === 'transcribing' || !origin.connected || origin.submitting) return;
            this.clearRecovery?.();
            this.phase = 'transcribing'; this.status(translateUi("正在转录…")); this.result.hidden = true; this.use.hidden = this.copy.hidden = true; this.sync();
            try {
                const data = await base64(blob);
                const response = await this.host.api('/api/pi/composer/transcription', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
                    cwd: origin.cwd, requestId: Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join(''), modelId, revision, language: 'auto', audio: { format: 'wav', data }, confirmed: true
                }) });
                this.result.value = response.text; this.phase = 'idle'; this.showModelMeta?.(null);
                const current = this.host.context();
                if (current.key === origin.key && current.generation === origin.generation && current.submissionVersion === origin.submissionVersion && this.insert()) return;
                this.result.hidden = false; this.use.hidden = this.copy.hidden = false;
                this.status(translateUi("转录完成；草稿或线程状态已变化，请检查文字后加入当前草稿。"));
            } catch (error) {
                this.phase = 'idle'; this.showModelMeta?.(null);
                if (error?.status === 409 && typeof this.load === 'function' && this.recovery) {
                    this.pendingAudio = { blob, origin };
                    await this.load(true, { silent: true });
                    if (this.catalog?.models?.length) {
                        this.renderRecovery();
                        this.status(translateUi("语音模型配置已变化，已刷新可用模型。请确认模型后重新转录（刚才的录音已保留）。"), { configure: true, configureLabel: translateUi("语音设置") });
                    } else {
                        this.clearRecovery();
                        this.status(translateUi("语音模型配置已变化，当前没有可用的转录模型。"), { configure: true, configureLabel: translateUi("去配置") });
                    }
                } else {
                    this.clearRecovery?.();
                    this.status(translateUi(error.message), { configure: true, configureLabel: translateUi("语音设置") });
                }
            }
            finally { this.sync(); }
        }
        insert() {
            try {
                if (!this.result.value.trim() || !this.host.append(this.result.value.trim())) return false;
                this.result.value = ''; this.result.hidden = true; this.use.hidden = this.copy.hidden = true; this.showModelMeta?.(null); this.clearRecovery?.(); this.bar.hidden = true;
                return true;
            } catch (error) { this.status(translateUi(error.message)); return false; }
        }
    }
    window.PiComposerVoice = PiComposerVoice;
    window.PiComposerVoice.wav = wav;
})();
