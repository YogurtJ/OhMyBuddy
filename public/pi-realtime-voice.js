(() => {
    const translateUi = globalThis.PiI18n?.t || ((text, ...values) => text.replace(/\{(\d+)\}/g, (_, index) => values[index] ?? `{${index}}`));
    const node = (tag, className = '', text = '') => {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text) el.textContent = text;
        return el;
    };
    const stopTracks = stream => stream?.getTracks().forEach(track => track.stop());
    const MAX_MIC_QUEUE_BYTES = 75 * 16000 * 2;
    const MAX_SOCKET_AUDIO_BYTES = 512 * 1024;
    const MAX_PLAYBACK_SECONDS = 75;
    const MAX_PLAYBACK_NODES = 1024;
    const MAX_TRANSCRIPT_TURNS = 100;
    const MAX_TRANSCRIPT_CHARS = 262144;
    const MAX_TURN_CHARS = 16000;
    const putText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

    function sameCallContext(current, origin, agentCall) {
        return current.key === origin.key && current.generation === origin.generation
            && current.route === origin.route && current.routeEpoch === origin.routeEpoch && current.navigation === origin.navigation
            && (!agentCall || current.agent?.sessionId === origin.agent.sessionId && current.agent.runtimeId === origin.agent.runtimeId);
    }

    function downsamplePcm16(float32, inputRate, targetRate = 16000) {
        if (!float32?.length || !(inputRate > 0)) return new Uint8Array(0);
        const frames = Math.floor(float32.length * targetRate / inputRate);
        if (frames <= 0) return new Uint8Array(0);
        const buffer = new ArrayBuffer(frames * 2);
        const view = new DataView(buffer);
        for (let i = 0; i < frames; i++) {
            const start = Math.floor(i * inputRate / targetRate);
            const end = Math.min(float32.length, Math.max(start + 1, Math.floor((i + 1) * inputRate / targetRate)));
            let sum = 0;
            for (let j = start; j < end; j++) sum += float32[j];
            const sample = Math.max(-1, Math.min(1, sum / (end - start)));
            view.setInt16(i * 2, sample * (sample < 0 ? 32768 : 32767), true);
        }
        return new Uint8Array(buffer);
    }

    class PcmResampler {
        constructor(rate) { this.ratio = rate / 16000; this.pending = new Float32Array(0); this.position = 0; }
        push(input) {
            const samples = new Float32Array(this.pending.length + input.length);
            samples.set(this.pending); samples.set(input, this.pending.length);
            const count = Math.max(0, Math.floor((samples.length - this.position) / this.ratio));
            const bytes = new Uint8Array(count * 2), view = new DataView(bytes.buffer);
            for (let i = 0; i < count; i++) {
                const start = Math.floor(this.position), end = Math.min(samples.length, Math.max(start + 1, Math.floor(this.position + this.ratio)));
                let sum = 0;
                for (let at = start; at < end; at++) sum += samples[at];
                const value = Math.max(-1, Math.min(1, sum / (end - start)));
                view.setInt16(i * 2, value * (value < 0 ? 32768 : 32767), true);
                this.position += this.ratio;
            }
            const consumed = Math.floor(this.position);
            this.pending = samples.slice(consumed); this.position -= consumed;
            return bytes;
        }
    }

    function bytesToBase64(bytes) {
        let binary = '';
        const step = 0x8000;
        for (let i = 0; i < bytes.length; i += step) {
            binary += String.fromCharCode(...bytes.subarray(i, i + step));
        }
        return btoa(binary);
    }

    function base64ToFloat32(b64) {
        const binary = atob(b64);
        const samples = Math.floor(binary.length / 2);
        const out = new Float32Array(samples);
        for (let i = 0; i < samples; i++) {
            const lo = binary.charCodeAt(i * 2);
            const hi = binary.charCodeAt(i * 2 + 1);
            let val = (hi << 8) | lo;
            if (val >= 0x8000) val -= 0x10000;
            out[i] = val / 32768;
        }
        return out;
    }

    function formatTimer(seconds) {
        const m = String(Math.floor(seconds / 60)).padStart(2, '0');
        const s = String(seconds % 60).padStart(2, '0');
        return `${m}:${s}`;
    }

    class PiRealtimeVoice {
        constructor(host) {
            this.host = host;
            this.button = document.getElementById('pi-realtime-voice-button');
            this.dialog = document.getElementById('pi-realtime-voice-dialog');
            if (!this.button || !this.dialog) return;
            this.enabled = false;
            this.agentEnabled = false;
            this.modePreference = null;
            this.agentCall = false;
            this.phase = 'idle'; // idle | connecting | listening | speaking | error
            this.muted = false;
            this.responding = false;
            this.epoch = 0;
            this.catalogRequest = 0;
            this.catalog = null;
            this.model = null;
            this.socket = null;
            this.pendingRequests = new Map();
            this.nextReqId = 0;
            this.turns = [];
            this.turnByItemId = new Map();
            this.activePlayNodes = new Map();
            this.nextPlayTime = 0;
            this.micQueue = [];
            this.micQueueBytes = 0;
            this.startedAt = 0;
            this.timer = null;

            this.turnControl = new window.PiVoiceTurnControls(this, node);
            this.devices = new window.PiVoiceDevices(this, node);
            this.measure = new window.PiVoiceMeasurements(node);
            this.buildDialog();
            this.buildCallBar();
            this.button.addEventListener('click', () => this.openDialog());
            window.addEventListener('pagehide', () => this.hangup());
            document.addEventListener('visibilitychange', () => { if (document.hidden) { this.devices.cancel(); if (this.isCallActive()) this.hangup(); } });
            for (const event of ['realtime-voice:configured', 'media-lab:configured', 'workspace:settings-closed']) {
                window.addEventListener(event, () => { if (this.enabled) void this.load(true); });
            }
            this.sync();
        }

        buildDialog() {
            const header = node('header', 'pi-rtv-header');
            const heading = node('div', 'pi-rtv-heading');
            this.titleEl = node('h2', '', translateUi("实时语音对话"));
            this.titleEl.id = 'pi-rtv-title';
            this.subtitleEl = node('small', '', translateUi("双工低延迟语音交流 · 通话记录可选择性加入草稿"));
            heading.append(this.titleEl, this.subtitleEl);

            const headerActions = node('div', 'pi-rtv-header-actions');
            this.settingsBtn = node('button', 'icon-btn subtle');
            this.settingsBtn.type = 'button';
            this.settingsBtn.title = translateUi("语音与模型设置");
            this.settingsBtn.setAttribute('aria-label', this.settingsBtn.title);
            this.settingsBtn.innerHTML = '<i class="fa-solid fa-sliders" aria-hidden="true"></i>';
            this.settingsBtn.addEventListener('click', () => {
                if (this.isCallActive()) return;
                this.dialog.close();
                window.dispatchEvent(new CustomEvent('workspace:open-settings', { detail: { tab: 'media', section: 'realtime' } }));
            });

            this.closeBtn = node('button', 'icon-btn subtle');
            this.closeBtn.type = 'button';
            this.closeBtn.title = translateUi("关闭窗口");
            this.closeBtn.setAttribute('aria-label', this.closeBtn.title);
            this.closeBtn.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
            this.closeBtn.addEventListener('click', () => this.hideDialog());
            headerActions.append(this.settingsBtn, this.closeBtn);
            header.append(heading, headerActions);

            const controls = node('div', 'pi-rtv-controls-bar');
            this.modeWrap = node('label', 'pi-rtv-call-mode');
            this.modeWrap.append(node('span', '', translateUi('通话对象')));
            this.modeSelect = node('select');
            this.modeSelect.setAttribute('aria-label', translateUi('通话对象'));
            this.modeSelect.append(new Option(translateUi('和当前 Agent 通话'), 'agent'), new Option(translateUi('独立聊天'), 'independent'));
            this.modeSelect.addEventListener('change', () => { this.modePreference = this.modeSelect.value; this.sync(); });
            this.modeWrap.append(this.modeSelect);
            const modelWrap = node('label'); modelWrap.append(node('span', '', translateUi("实时语音模型")));
            this.modelSelect = node('select'); this.modelSelect.id = 'pi-rtv-model-select';
            this.modelSelect.setAttribute('aria-label', translateUi("实时语音模型"));
            this.modelSelect.addEventListener('change', () => this.onModelSelected());
            modelWrap.append(this.modelSelect);

            const voiceWrap = node('label'); voiceWrap.append(node('span', '', translateUi("音色 ID")));
            this.voiceInput = node('input'); this.voiceInput.type = 'text'; this.voiceInput.maxLength = 200;
            this.voiceInput.placeholder = 'longanqian';
            this.voiceInput.setAttribute('aria-label', translateUi("音色 ID"));
            voiceWrap.append(this.voiceInput);

            const turnWrap = node('label'); turnWrap.append(node('span', '', translateUi("对话模式")));
            this.turnSelect = node('select'); this.turnSelect.setAttribute('aria-label', translateUi("对话模式"));
            for (const [val, label] of [
                ['smart_turn_v2', translateUi("智能轮次 v2")],
                ['semantic_vad', translateUi('OpenAI 语义轮次')],
                ['smart_turn', translateUi("智能轮次 v1")],
                ['server_vad', translateUi("自动检测 VAD")],
                ['push_to_talk', translateUi("手动发送语音")],
                ['hold_to_talk', translateUi('按住说话，松开发送')]
            ]) this.turnSelect.append(new Option(label, val));
            turnWrap.append(this.turnSelect);
            this.dialInfo = node('div', 'pi-rtv-dial-info');
            this.deviceText = node('span');
            this.serviceText = node('span');
            this.dialInfo.append(this.serviceText, this.deviceText);
            const advanced = this.advanced = node('details', 'pi-rtv-options');
            const options = node('div', 'pi-rtv-options-grid');
            options.append(modelWrap, voiceWrap, turnWrap, this.turnControl.mode, this.devices.panel);
            this.optionsSummary = node('summary', '', translateUi('模型、音色与轮次'));
            this.callInfoText = node('p', 'pi-rtv-call-info');
            advanced.append(this.optionsSummary, options, this.callInfoText);
            controls.append(this.modeWrap, this.dialInfo, advanced);

            this.agentInfo = node('div', 'pi-rtv-agent-info');
            this.agentTitle = node('strong', 'pi-rtv-agent-title');
            this.agentStatus = node('span', 'pi-rtv-agent-status');
            this.agentStatus.setAttribute('role', 'status');
            this.reviewBtn = node('button', '', translateUi('返回线程处理确认'));
            this.reviewBtn.type = 'button';
            this.reviewBtn.title = translateUi('返回线程处理确认');
            this.reviewBtn.addEventListener('click', () => {
                const context = this.host.context();
                if (!this.useAgentMode(context) || !context.agent.pending
                    || (this.origin && !sameCallContext(context, this.origin, true))) return;
                this.hideDialog();
                this.host.reviewConfirmation();
            });
            this.agentInfo.append(this.agentTitle, this.agentStatus, this.reviewBtn,
                node('p', '', translateUi('打断播报或挂断不会停止任务。确认与停止任务仍在原线程操作。')));

            this.statusBanner = node('div', 'pi-rtv-status-banner');
            this.statusBanner.dataset.phase = 'idle';
            const statusLeft = node('div', 'pi-rtv-status-indicator');
            this.meters = [];
            statusLeft.append(this.makeMeter());
            const statusContent = node('div', 'pi-rtv-status-text');
            this.statusText = node('span', '', translateUi("准备就绪，点击下方开始通话。建议使用耳机避免回声打断。"));
            this.statusText.setAttribute('role', 'status');
            this.mediaNotice = node('div', 'pi-rtv-media-notice');
            this.mediaNotice.setAttribute('role', 'status');
            statusContent.append(this.statusText, this.mediaNotice);
            statusLeft.append(statusContent);
            this.timerEl = node('span', 'pi-rtv-timer', '00:00');
            this.timerEl.hidden = true;
            this.statusBanner.append(statusLeft, this.timerEl);

            this.transcriptEl = node('div', 'pi-rtv-transcript');
            this.renderTranscript();
            this.activityView = new window.PiVoiceCallActivity({
                node, replay: (revision, button) => this.replayResult(revision, button),
                next: row => this.nextPassage(row),
                reviewThread: () => {
                    if (!this.agentEventOrigin || !sameCallContext(this.host.context(), this.agentEventOrigin, true)) return;
                    this.hideDialog();
                    this.host.focusThread?.();
                }
            });
            this.agentLog = this.activityView.log;
            this.traceView = node('details', 'pi-rtv-trace');
            this.traceView.append(node('summary', '', translateUi('播报诊断')), this.traceText = node('div'));
            this.traceRows = [];

            const textRow = this.textRow = node('form', 'pi-rtv-text-row');
            this.textInput = node('input'); this.textInput.type = 'text'; this.textInput.maxLength = 4000;
            this.textInput.placeholder = translateUi("通话中也可输入文字补充…");
            this.textInput.setAttribute('aria-label', translateUi("发送文字到实时语音对话"));
            this.textSendBtn = node('button', '', translateUi("发送"));
            this.textSendBtn.type = 'submit';
            textRow.append(this.textInput, this.textSendBtn);
            textRow.addEventListener('submit', e => { e.preventDefault(); void this.sendText(); });
            this.textInput.addEventListener('input', () => this.sync());

            const footer = node('footer', 'pi-rtv-footer');
            const left = this.draftActions = node('div', 'pi-rtv-actions-left');
            const right = node('div', 'pi-rtv-actions-right');

            this.insertAllBtn = node('button', '', translateUi("将记录加入主草稿"));
            this.insertAllBtn.type = 'button';
            this.insertAllBtn.addEventListener('click', () => this.insertAllTurns());
            this.clearLogBtn = node('button', '', translateUi("清空记录"));
            this.clearLogBtn.type = 'button';
            this.clearLogBtn.addEventListener('click', () => { this.turns = []; this.turnByItemId.clear(); this.transcriptTrimmed = false; this.renderTranscript(); this.sync(); });
            left.append(this.insertAllBtn, this.clearLogBtn);

            this.muteBtn = node('button'); this.muteBtn.type = 'button';
            this.muteBtn.addEventListener('click', () => { if (!this.muted) this.turnControl.finish(false); this.muted = !this.muted; this.sync(); });

            this.commitBtn = node('button', '', translateUi("说完发送"));
            this.commitBtn.type = 'button';
            this.commitBtn.addEventListener('click', () => { void this.commitAudio(); });

            this.interruptBtn = node('button', '', translateUi("打断播报"));
            this.interruptBtn.type = 'button';
            this.interruptBtn.addEventListener('click', () => { void this.interrupt(); });

            this.callBtn = node('button', 'pi-rtv-primary');
            this.callBtn.type = 'button';
            this.callBtn.addEventListener('click', () => {
                if (this.isCallActive()) this.hangup();
                else void this.startCall();
            });
            right.append(this.muteBtn, this.commitBtn, this.turnControl.holdButtons[0], this.turnControl.toggle, this.turnControl.cancel, this.interruptBtn, this.callBtn);
            footer.append(left, right);

            this.configureVoice = node('button', 'pi-rtv-primary', translateUi('配置实时语音'));
            this.configureVoice.type = 'button';
            this.configureVoice.addEventListener('click', () => this.settingsBtn.click());
            this.typeInstead = node('button', '', translateUi('改用文字'));
            this.typeInstead.type = 'button';
            this.typeInstead.addEventListener('click', () => { this.hideDialog(); this.host.focusThread?.({ compose: true }); });
            right.prepend(this.configureVoice, this.typeInstead);
            const content = node('div', 'pi-rtv-content');
            content.append(controls, this.agentInfo, this.statusBanner, this.turnControl.panel, this.transcriptEl, this.agentLog, this.traceView, this.measure.panel, textRow);
            this.dialog.replaceChildren(header, content, footer);
            this.dialog.addEventListener('keydown', event => {
                if (event.key === 'Escape' && !this.dialog.matches(':modal')) {
                    event.preventDefault();
                    event.stopPropagation();
                    this.hideDialog();
                    (this.isCallActive() ? this.barDetails : this.button).focus();
                }
            });
            this.dialog.addEventListener('cancel', event => {
                event.preventDefault();
                this.hideDialog();
            });
            this.dialog.addEventListener('close', () => { this.devices.cancel(); this.sync(); });
        }

        buildCallBar() {
            this.bar = node('section', 'pi-rtv-call-bar');
            this.bar.hidden = true;
            this.bar.setAttribute('aria-label', translateUi('通话控制'));
            const button = (label, icon, handle) => {
                const el = node('button');
                el.type = 'button';
                el.title = translateUi(label);
                el.setAttribute('aria-label', el.title);
                const glyph = node('i', `fa-solid ${icon}`);
                glyph.setAttribute('aria-hidden', 'true');
                el.append(glyph);
                el.addEventListener('click', handle);
                return el;
            };
            this.barDetails = button('展开通话详情', 'fa-headset', () => this.openDialog());
            this.barState = node('strong');
            this.barTime = node('span', 'pi-rtv-timer');
            this.barThread = node('span', 'pi-rtv-thread-line');
            const lines = node('span', 'pi-rtv-bar-lines');
            lines.append(this.barState, this.barThread);
            this.barDetails.replaceChildren(this.makeMeter(), lines, this.barTime);
            this.barMute = button('静音', 'fa-microphone', () => this.muteBtn.click());
            this.barCommit = button('说完发送', 'fa-paper-plane', () => this.commitBtn.click());
            this.barInterrupt = button('打断播报', 'fa-hand', () => this.interruptBtn.click());
            this.barEnd = button('结束通话', 'fa-phone-slash', () => this.hangup());
            this.barActivity = node('button', 'pi-rtv-last-receipt');
            this.barActivity.type = 'button';
            this.barActivity.title = translateUi('查看通话动态');
            this.barActivity.setAttribute('aria-live', 'polite');
            this.barActivity.addEventListener('click', async () => {
                const card = this.activityView.last?.card;
                await this.openDialog();
                if (this.dialog.open && card?.isConnected) card.scrollIntoView({ block: 'nearest' });
            });
            this.barNotice = node('button', 'pi-rtv-last-receipt');
            this.barNotice.type = 'button';
            this.barNotice.title = translateUi('查看通话提示');
            this.barNotice.setAttribute('aria-live', 'polite');
            this.barNotice.addEventListener('click', () => this.openDialog());
            this.barReview = button('返回线程处理确认', 'fa-arrow-up-right-from-square', () => this.reviewBtn.click());
            this.barReview.append(node('span', '', translateUi('去处理确认')));
            this.barActions = node('div', 'pi-rtv-bar-actions');
            this.barActions.append(this.barMute, this.barCommit, this.turnControl.holdButtons[1], this.barInterrupt, this.barEnd);
            this.bar.append(this.barDetails, this.barActions, this.barReview, this.turnControl.link, this.barActivity, this.barNotice);
            this.button.closest('.pi-composer')?.before(this.bar);
        }

        makeMeter() {
            const meter = node('span', 'pi-rtv-meter');
            meter.setAttribute('aria-hidden', 'true');
            for (let i = 0; i < 4; i++) meter.append(node('i'));
            this.meters.push(meter);
            return meter;
        }

        meterLevel(samples) {
            let level = 0;
            if (samples) {
                const now = performance.now();
                if (now - (this.meterAt || 0) < 90) return;
                this.meterAt = now;
                let sum = 0;
                for (let i = 0; i < samples.length; i += 8) sum += samples[i] * samples[i];
                level = Math.min(1, Math.sqrt(sum / Math.max(1, Math.ceil(samples.length / 8))) * 5);
            }
            const scale = (.15 + level * .85).toFixed(2);
            if (scale === this.lastScale) return;
            this.lastScale = scale;
            for (const meter of this.meters) meter.style.setProperty('--mic-scale', scale);
        }

        syncActivitySummary() {
            const row = this.activityView.last;
            this.barActivity.setAttribute('aria-live', row?.settled ? 'polite' : 'off');
            putText(this.barActivity, row?.summary || '');
            this.barActivity.hidden = !this.agentCall || !row;
        }

        syncCallBar(active, ready, context) {
            this.bar.hidden = this.dialog.open || !active;
            let mic = '可以说话';
            if (this.inputPaused) mic = '语音输入已暂停';
            else if (this.muted) mic = '已静音';
            else if (this.holdMode) mic = this.turnControl.hold ? '你正在说话' : '按住说话';
            else if (this.userSpeaking) mic = '你正在说话';
            else if (this.pairedInput ? this.activityView.currentInput?.stage === 'waiting' : this.waitingTranscript) mic = '正在等待语音转录…';
            const playing = this.activePlayNodes.size > 0;
            const media = [translateUi(mic)];
            if (playing) media.push(translateUi(this.softFloor ? '已压低播报音量' : '正在播报'));
            else if (this.responding) media.push(translateUi('准备播报'));
            putText(this.barState, this.phase === 'connecting' ? this.statusText.textContent : media.join(' · '));
            const thread = this.agentCall ? context.agent : null;
            const name = thread ? [thread.title, thread.step || thread.status].filter(Boolean).join(' · ') : translateUi('独立聊天');
            putText(this.barThread, name);
            this.barThread.title = name;
            this.barReview.hidden = !thread?.pending;
            this.syncActivitySummary();
            if (!active || this.inputPaused || this.muted) this.meterLevel();
            this.barTime.textContent = ready ? this.timerEl.textContent : '';
            this.barMute.hidden = this.muteBtn.hidden;
            this.barMute.setAttribute('aria-pressed', String(this.muted));
            this.barMute.title = translateUi(this.muted ? '取消静音' : '静音');
            this.barMute.setAttribute('aria-label', this.barMute.title);
            this.barMute.firstChild.className = this.muted ? 'fa-solid fa-microphone-slash' : 'fa-solid fa-microphone';
            this.barCommit.hidden = this.commitBtn.hidden;
            this.barCommit.disabled = this.commitBtn.disabled;
            this.barInterrupt.hidden = !ready || this.interruptBtn.disabled;
            this.barNotice.hidden = !this.barNotice.textContent;
        }

        syncMediaNotice() {
            const messages = [];
            if (this.inputPaused) messages.push(translateUi('网络发送积压过多，语音输入已暂停。请重新开始通话后再说。'));
            if (this.playbackLimited) messages.push(translateUi('这段播报超出播放缓冲上限，已停止播放。通话仍在进行。'));
            const text = messages.join(' ');
            if (this.mediaNotice.textContent !== text) this.mediaNotice.textContent = text;
            if (this.barNotice.textContent !== text) this.barNotice.textContent = text;
        }

        hideDialog() {
            this.turnControl.finish(false);
            this.devices.cancel();
            if (this.dialog.open) this.dialog.close();
            this.sync();
        }

        isCallActive() {
            return ['connecting', 'listening', 'speaking'].includes(this.phase);
        }

        async setEnabled(value, agentEnabled) {
            this.enabled = value;
            this.agentEnabled = agentEnabled;
            if (!value) this.closeDialog();
            this.sync();
            if (value) await this.load();
        }

        async load(force = false) {
            if (this.loading && !force) return this.loading;
            const req = ++this.catalogRequest;
            this.loading = (async () => {
                try {
                    const data = await this.host.api('/api/pi/composer/realtime-voice');
                    if (!this.enabled || req !== this.catalogRequest) return;
                    this.catalog = data;
                    let preferred = '';
                    try { preferred = localStorage.getItem('pi.web.realtimeVoiceModel') || ''; } catch {}
                    this.model = data.models?.find(item => item.id === preferred) || data.models?.[0] || null;
                    this.populateModels();
                } catch {
                    if (req !== this.catalogRequest) return;
                    this.catalog = this.model = null;
                    this.populateModels();
                } finally {
                    if (req === this.catalogRequest) { this.loading = null; this.sync(); }
                }
            })();
            this.sync();
            return this.loading;
        }

        populateModels() {
            const models = this.catalog?.models || [];
            this.modelSelect.replaceChildren();
            if (!models.length) {
                this.modelSelect.append(new Option(translateUi("没有可用的实时语音模型"), ''));
                this.modelSelect.disabled = true;
                return;
            }
            for (const m of models) this.modelSelect.append(new Option(m.name, m.id));
            this.modelSelect.disabled = this.isCallActive();
            this.modelSelect.value = this.model?.id || models[0].id;
            this.applyModelDefaults(this.model || models[0]);
        }

        applyModelDefaults(model) {
            if (!model || this.isCallActive()) return;
            this.voiceInput.value = model.voice || (/3\.1/.test(model.modelId) ? 'longanqian_v3.1' : 'longanqian');
            this.turnSelect.value = model.turnDetection || 'smart_turn_v2';
        }

        onModelSelected() {
            const selected = (this.catalog?.models || []).find(item => item.id === this.modelSelect.value) || null;
            this.model = selected;
            if (selected) {
                try { localStorage.setItem('pi.web.realtimeVoiceModel', selected.id); } catch {}
                this.applyModelDefaults(selected);
            }
            this.sync();
        }

        async openDialog() {
            if (!this.enabled || this.dialog.open) return;
            const context = this.host.context();
            if (!this.catalog) await this.load();
            const current = this.host.context();
            if (!this.enabled || document.hidden || this.dialog.open || !sameCallContext(current, context, false)) return;
            if (!this.isCallActive()) { this.modePreference = null; void this.devices.list(); }
            if (this.agentCall && this.isCallActive() && window.matchMedia('(min-width: 700px)').matches) {
                this.dialog.show();
                this.closeBtn.focus();
            } else this.dialog.showModal();
            if (!this.model && !this.isCallActive()) {
                this.setStatus('idle', translateUi("尚未配置可用的实时语音模型，请点击右上角设置按钮添加。"));
            } else if (!this.isCallActive()) {
                this.setStatus('idle', translateUi("准备就绪，点击下方开始通话。建议使用耳机避免回声打断。"));
            }
            this.sync();
        }

        setStatus(phase, message) {
            this.phase = phase;
            this.statusBanner.dataset.phase = phase;
            if (message) this.statusText.textContent = message;
            if (phase === 'error' && !this.dialog.open) this.host.toast?.(message, 'error');
            this.sync();
        }

        closeDialog() {
            this.devices.cancel();
            if (this.isCallActive()) this.hangup();
            if (this.dialog?.open) this.dialog.close();
        }

        useAgentMode(context) {
            return Boolean(this.model?.agentCompatible !== false && this.agentEnabled && context.agent && this.modePreference !== 'independent');
        }

        isCurrentCall(epoch) {
            if (epoch !== this.epoch) return false;
            const current = this.host.context();
            if (!document.hidden && current.connected && this.origin && sameCallContext(current, this.origin, this.agentCall)) return true;
            this.hangup();
            return false;
        }

        sync() {
            if (!this.button) return;
            const active = this.isCallActive();
            const context = this.host.context();
            if (active && this.origin && (!context.connected || !sameCallContext(context, this.origin, this.agentCall) || (this.agentCall && !this.agentEnabled))) {
                this.hangup();
                return;
            }
            if (this.agentEventOrigin && !sameCallContext(context, this.agentEventOrigin, true)) this.clearAgentLog();
            const agentMode = active ? this.agentCall : this.useAgentMode(context);
            this.dialog.dataset.view = active && agentMode ? 'agent-call' : 'dial';
            this.titleEl.textContent = translateUi(active && agentMode ? '通话详情' : '实时语音对话');
            this.typeInstead.hidden = this.phase !== 'error';
            this.devices.panel.hidden = active;
            for (const option of this.turnSelect.options) {
                option.hidden = this.model?.turnModes ? !this.model.turnModes.includes(option.value) : option.value === 'semantic_vad';
                option.disabled = option.hidden || option.value === 'hold_to_talk' && this.catalog?.controlsVersion !== 2;
            }
            this.modeSelect.options[0].disabled = this.model?.agentCompatible === false;
            this.measure.panel.hidden = !agentMode;
            this.configureVoice.hidden = active || !!this.model || !!this.loading;
            const service = this.model?.name || translateUi('尚未配置模型');
            const model = agentMode ? context.agent?.modelName : '';
            putText(this.serviceText, [translateUi('语音服务 · {0}', service), model && translateUi('工作模型 · {0}', model)].filter(Boolean).join('　'));
            const device = this.stream?.getAudioTracks?.()[0]?.label || translateUi('系统默认麦克风');
            putText(this.deviceText, translateUi('麦克风 · {0}', device));
            const showingCallInfo = active && agentMode;
            putText(this.optionsSummary, translateUi(showingCallInfo ? '通话信息' : '模型、音色与轮次'));
            this.callInfoText.hidden = !showingCallInfo;
            if (showingCallInfo) {
                putText(this.callInfoText, [this.serviceText.textContent, this.deviceText.textContent,
                    this.turnSelect.selectedOptions[0]?.textContent, this.voiceInput.value].filter(Boolean).join('\n'));
            }
            this.modeWrap.hidden = !this.agentEnabled || !context.agent;
            this.modeSelect.disabled = active;
            this.modeSelect.value = agentMode ? 'agent' : 'independent';
            this.agentInfo.hidden = this.agentLog.hidden = !agentMode;
            this.traceView.hidden = !agentMode || !this.traceRows.length;
            const replay = this.activityView.latestAnswer?.button;
            if (replay) replay.disabled = !this.agentCall || !active || this.replayPending;
            this.activityView.syncNext(Boolean(active && this.agentCall && this.controlsVersion === 2), this.nextPending);
            this.transcriptEl.hidden = this.textRow.hidden = this.draftActions.hidden = agentMode;
            const subtitle = agentMode ? translateUi('对当前 Agent 说的完整有效发言默认按转写原话提交到此线程。语音服务会收到 Pi 回复的节选用于播报。') : translateUi('双工低延迟语音交流 · 通话记录可选择性加入草稿');
            if (this.subtitleEl.textContent !== subtitle) this.subtitleEl.textContent = subtitle;
            if (agentMode && context.agent) {
                const { title, profile, status, pending } = context.agent;
                this.agentTitle.textContent = translateUi('当前线程：{0}', profile ? `${profile} · ${title}` : title);
                const statusLabel = translateUi('线程状态：{0}', status);
                if (this.agentStatus.textContent !== statusLabel) this.agentStatus.textContent = statusLabel;
                this.reviewBtn.hidden = !pending;
            }
            this.button.hidden = !this.enabled;
            this.button.disabled = !this.enabled || (!active && Boolean(this.loading));
            this.button.dataset.active = String(active);
            const label = active ? translateUi("实时语音通话中（点击查看）") : translateUi("实时语音对话");
            this.button.title = label;
            this.button.setAttribute('aria-label', label);

            this.settingsBtn.hidden = active;
            this.settingsBtn.disabled = active;
            this.modelSelect.disabled = active || !(this.catalog?.models?.length > 0);
            this.voiceInput.disabled = active || !this.model;
            this.turnSelect.disabled = active || !this.model;

            const ready = this.phase === 'listening' || this.phase === 'speaking';
            this.textInput.disabled = !ready;
            this.textSendBtn.disabled = !ready || !this.textInput.value.trim() || this.responding || this.sendingText;

            this.muteBtn.hidden = !ready || this.inputPaused;
            this.muteBtn.innerHTML = this.muted
                ? `<i class="fa-solid fa-microphone-slash" aria-hidden="true"></i><span>${translateUi("取消静音")}</span>`
                : `<i class="fa-solid fa-microphone" aria-hidden="true"></i><span>${translateUi("静音")}</span>`;

            this.commitBtn.hidden = !ready || this.turnSelect.value !== 'push_to_talk';
            this.commitBtn.disabled = !ready || this.responding || this.inputPaused || this.audioCommitPending;

            this.interruptBtn.hidden = !ready;
            this.interruptBtn.disabled = !ready || (!this.responding && this.activePlayNodes.size === 0 && !this.playbackBatchSize);

            this.callBtn.className = active ? 'pi-rtv-danger' : 'pi-rtv-primary';
            this.callBtn.hidden = !this.configureVoice.hidden;
            this.callBtn.disabled = !active && (!this.model || !context.connected);
            this.callBtn.innerHTML = active
                ? `<i class="fa-solid fa-phone-slash" aria-hidden="true"></i><span>${translateUi("结束通话")}</span>`
                : `<i class="fa-solid fa-headset" aria-hidden="true"></i><span>${translateUi("开始通话")}</span>`;

            const hasCompletedTurns = this.turns.some(turn => !turn.truncated && turn.text.trim());
            this.insertAllBtn.disabled = !hasCompletedTurns || !context.connected || context.submitting;
            this.clearLogBtn.disabled = this.turns.length === 0 || active;
            this.closeBtn.title = active ? translateUi('收起通话') : translateUi('关闭窗口');
            this.closeBtn.setAttribute('aria-label', this.closeBtn.title);
            this.closeBtn.firstElementChild.className = active ? 'fa-solid fa-minus' : 'fa-solid fa-xmark';
            this.timerEl.hidden = !active;
            this.turnControl.sync(ready, agentMode);
            this.syncCallBar(active, ready, context);
        }

        async startCall() {
            const context = this.host.context();
            if (this.isCallActive() || !this.dialog.open || document.hidden || !context.connected) return;
            this.devices.cancel();
            const selectedModel = this.model;
            const reviewTranscript = this.useAgentMode(context) && this.turnControl.check.checked;
            const overrides = { voice: this.voiceInput.value.trim(), turnDetection: this.turnSelect.value };
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !AudioCtx) {
                this.setStatus('error', translateUi("实时语音需要 HTTPS 或 localhost 以及浏览器麦克风支持。"));
                return;
            }
            const epoch = ++this.epoch;
            this.origin = context;
            this.measure.resetAnchors();
            this.agentCall = this.useAgentMode(context);
            this.reviewRequested = reviewTranscript;
            if (this.agentCall) {
                this.clearAgentLog();
                this.agentEventOrigin = context;
            }
            this.host.beforeStart?.();
            this.muted = false;
            this.responding = false;
            this.advanced.open = false;
            this.setStatus('connecting', translateUi('正在准备通话…'));
            if (!this.isCurrentCall(epoch)) return;
            try {
                this.audioCtx = new AudioCtx();
                await this.audioCtx.resume();
                if (!this.isCurrentCall(epoch)) return;
                await this.load(true);
                if (!this.isCurrentCall(epoch)) return;
                this.model = this.catalog?.models?.find(item => item.id === selectedModel?.id) || this.model;
                if (!this.model || !this.catalog) throw new Error(translateUi("没有可用的实时语音模型，请先在语音设置中配置。"));
                this.voiceInput.value = overrides.voice;
                this.turnSelect.value = overrides.turnDetection;
                this.setStatus('connecting', translateUi('等待麦克风授权…'));
                const stream = await navigator.mediaDevices.getUserMedia(this.devices.constraints());
                if (!this.isCurrentCall(epoch)) { stopTracks(stream); return; }
                this.stream = stream;
                this.devices.watch(stream, epoch);
                if (overrides.turnDetection === 'hold_to_talk') for (const track of stream.getAudioTracks()) track.enabled = false;
                this.setStatus('connecting', translateUi('正在连接语音服务…'));

                let agentTicket;
                if (this.agentCall) {
                    const prepared = await this.host.prepareAgent();
                    if (!this.isCurrentCall(epoch)) return;
                    const { sessionId, runtimeId } = context.agent;
                    if (typeof prepared?.ticket !== 'string' || !prepared.ticket.trim()
                        || prepared.sessionId !== sessionId || prepared.runtimeId !== runtimeId) {
                        throw new Error(translateUi('通话票据与当前线程不匹配，请重新开始通话。'));
                    }
                    agentTicket = prepared.ticket;
                }

                const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
                const ws = new WebSocket(`${protocol}//${location.host}/api/pi/ws`);
                this.socket = ws;
                ws.addEventListener('message', event => this.onSocketMessage(epoch, event.data));
                ws.addEventListener('close', () => {
                    if (epoch !== this.epoch || this.socket !== ws) return;
                    const opening = this.phase === 'connecting';
                    this.cleanupMediaAndSocket();
                    this.setStatus(opening ? 'error' : 'idle', opening
                        ? translateUi('实时语音通道连接被拒绝') : translateUi('连接已断开。可重新开始通话。'));
                    if (!opening && !this.dialog.open) this.host.toast?.(this.statusText.textContent, 'info');
                });
                ws.addEventListener('error', () => {
                    if (epoch !== this.epoch || this.socket !== ws) return;
                    this.cleanupMediaAndSocket();
                    this.setStatus('error', translateUi("实时语音连接异常中断。"));
                });

                await new Promise((resolve, reject) => {
                    ws.addEventListener('open', resolve, { once: true });
                    ws.addEventListener('error', () => reject(new Error(translateUi("无法建立实时语音通道"))), { once: true });
                    ws.addEventListener('close', () => reject(new Error(translateUi("实时语音通道连接被拒绝"))), { once: true });
                });
                if (!this.isCurrentCall(epoch)) return;

                const token = this.host.token?.() || '';
                const openResult = await this.sendCommand('open_realtime_voice', {
                    ...(token ? { token } : {}),
                    ...(agentTicket ? { agentTicket } : {}),
                    ...(agentTicket && this.catalog.agentContinuousReading === true ? { continuousReading: true } : {}),
                    confirmed: true,
                    cwd: context.cwd || undefined,
                    modelId: this.model.id,
                    revision: this.catalog.revision,
                    session: {
                        voice: this.voiceInput.value.trim() || undefined,
                        turnDetection: this.turnSelect.value,
                        ...(reviewTranscript ? { reviewTranscript: true } : {}),
                        speechRate: this.model.speechRate ?? 1,
                        ...(!agentTicket ? { enableSearch: Boolean(this.model.enableSearch),
                            ...(this.model.instructions ? { instructions: this.model.instructions } : {}) } : {})
                    }
                }, 20000);
                if (!this.isCurrentCall(epoch)) return;
                this.controlsVersion = openResult?.controlsVersion;
                this.holdMode = overrides.turnDetection === 'hold_to_talk';
                if ((this.holdMode || reviewTranscript) && (this.controlsVersion !== 2 || (reviewTranscript && openResult?.config?.reviewTranscript !== true)))
                    throw new Error(translateUi('请更新语音服务后使用这项功能。'));
                this.pairedInput = this.agentCall && openResult?.agentInputPreview === true;
                this.echoTags = this.agentCall && openResult?.agentEchoGuard === true;
                this.activityView.continuous = this.agentCall && openResult?.agentContinuousReading === true;
                if (this.activityView.continuous) window.speechSynthesis?.getVoices();
                const rate = openResult?.outputSampleRate;
                this.outputSampleRate = Number.isInteger(rate) && rate >= 8000 && rate <= 48000 ? rate : 24000;
                this.playbackBatch = new Float32Array(Math.floor(this.outputSampleRate / 10));
                this.playbackBatchSize = 0;
                if (!this.holdMode) this.setupMicCapture(epoch);
                this.startedAt = Date.now();
                this.timerEl.textContent = '00:00';
                this.timer = setInterval(() => {
                    this.timerEl.textContent = formatTimer(Math.floor((Date.now() - this.startedAt) / 1000));
                    this.barTime.textContent = this.timerEl.textContent;
                }, 1000);
                this.setStatus('listening', this.holdMode ? translateUi('按住说话，松开发送') : this.turnSelect.value === 'push_to_talk'
                    ? translateUi("已连接（手动模式）：说话后点击“说完发送”。")
                    : translateUi("正在聆听，请直接说话…"));
                if (this.agentCall) this.hideDialog();
            } catch (error) {
                if (!this.isCurrentCall(epoch)) return;
                this.cleanupMediaAndSocket();
                const errors = { NotAllowedError: '麦克风权限被拒绝。请在浏览器的网站设置中允许麦克风，或改用文字。', NotFoundError: '没有找到麦克风。请接入设备后重新开始通话。' };
                if (['NotFoundError', 'NotReadableError', 'OverconstrainedError'].includes(error?.name)) {
                    this.advanced.open = true; void this.devices.list();
                }
                this.setStatus('error', translateUi(errors[error?.name] || error?.message || '无法启动实时语音通话'));
            }
        }

        ensurePlayGain() {
            if (!this.playGain) {
                this.playGain = this.audioCtx.createGain();
                this.playGain.gain.value = this.softFloor ? 0.12 : 1;
                this.playGain.connect(this.audioCtx.destination);
            }
            return this.playGain;
        }

        capturePassage() {
            if (this.deviceSpeech?.started) return this.deviceSpeech.passageId;
            const now = this.audioCtx.currentTime;
            // activePlayNodes is in playback order. Future scheduled passages are not audible yet.
            for (const node of this.activePlayNodes.values()) {
                if (node.startAt > now) break;
                if (node.endAt >= now && node.response.passageId) return node.response.passageId;
                if (node.endAt >= now - 1.6) this.rememberTail(node, now);
            }
            return this.echoTail && this.echoTail.until >= now ? this.echoTail.id : 0;
        }

        rememberTail(scheduled, now) {
            if (!scheduled?.response.passageId || scheduled.startAt > now) return;
            const until = Math.min(now, scheduled.endAt) + 1.6;
            if (!this.echoTail || until >= this.echoTail.until) this.echoTail = { id: scheduled.response.passageId, until };
        }

        disconnectMic() {
            if (this.echoMerger) {
                try { this.playGain?.disconnect(this.echoMerger); } catch {}
                this.echoMerger.disconnect(); this.echoMerger = null;
            }
            this.echoFilter = null;
            try { this.micSource?.disconnect(); } catch {}
            try { this.processor?.disconnect(); } catch {}
            try { this.muteGain?.disconnect(); } catch {}
            if (this.processor) this.processor.onaudioprocess = null;
            this.micSource = this.processor = this.muteGain = null;
            this.resampler = null;
        }

        setupMicCapture(epoch, hold) {
            if (!this.audioCtx || !this.stream) return;
            const rate = this.audioCtx.sampleRate;
            this.resampler = new PcmResampler(rate);
            this.micSource = this.audioCtx.createMediaStreamSource(this.stream);
            const withReference = this.agentCall && !hold && typeof this.audioCtx.createChannelMerger === 'function' && typeof window.PiVoiceEchoFilter === 'function';
            this.processor = this.audioCtx.createScriptProcessor(2048, withReference ? 2 : 1, 1);
            this.muteGain = this.audioCtx.createGain();
            this.muteGain.gain.value = 0;
            this.processor.onaudioprocess = event => {
                if (epoch !== this.epoch || this.muted || this.inputPaused || this.socket?.readyState !== WebSocket.OPEN) return;
                if (this.holdMode && (!hold || this.turnControl.hold !== hold)) return;
                if (this.phase !== 'listening' && this.phase !== 'speaking') return;
                const samples = event.inputBuffer.getChannelData(0);
                const passageId = this.agentCall && !hold ? this.capturePassage() : 0;
                const reference = this.echoFilter && event.inputBuffer.numberOfChannels > 1 ? event.inputBuffer.getChannelData(1) : null;
                const deviceOutput = this.deviceSpeech?.passageId === passageId || this.echoTail?.device && this.echoTail.id === passageId;
                const origin = deviceOutput ? 'unknown' : this.echoFilter?.inspect(samples, reference, passageId !== 0, this.softFloor);
                const pcm = this.resampler.push(samples);
                if (origin === 'echo') pcm.fill(0);
                this.meterLevel(origin === 'echo' ? null : samples);
                if (hold) {
                    if (this.socket.bufferedAmount >= MAX_SOCKET_AUDIO_BYTES) { this.pauseMicInput(); return; }
                    if (pcm.length) {
                        this.turnControl.frame(hold, bytesToBase64(pcm));
                    }
                } else this.queueMicAudio(pcm, epoch, passageId, origin === 'near');
            };
            if (withReference) {
                this.echoFilter = new window.PiVoiceEchoFilter(rate);
                this.echoMerger = this.audioCtx.createChannelMerger(2);
                this.micSource.connect(this.echoMerger, 0, 0);
                this.ensurePlayGain().connect(this.echoMerger, 0, 1);
                this.echoMerger.connect(this.processor);
            } else this.micSource.connect(this.processor);
            this.processor.connect(this.muteGain);
            this.muteGain.connect(this.audioCtx.destination);
        }

        queueMicAudio(pcm, epoch, playoutId = 0, nearVoice = false) {
            if (!pcm.length || epoch !== this.epoch || this.inputPaused) return;
            if (this.micQueueBytes + pcm.length > MAX_MIC_QUEUE_BYTES) {
                if (this.isCurrentCall(epoch)) this.pauseMicInput();
                return;
            }
            this.micQueue.push({ pcm, playoutId, nearVoice });
            this.micQueueBytes += pcm.length;
            this.flushMicAudio(epoch);
        }

        flushMicAudio(epoch) {
            if (!this.micQueue.length || this.inputPaused || this.socket?.readyState !== WebSocket.OPEN || !this.isCurrentCall(epoch)) return;
            while (this.micQueue.length && this.socket.bufferedAmount < MAX_SOCKET_AUDIO_BYTES) {
                const frame = this.micQueue.shift();
                if (frame) {
                    this.micQueueBytes -= frame.pcm.length;
                    this.fireCommand('realtime_voice_audio', { audio: bytesToBase64(frame.pcm),
                        ...(this.echoTags ? { playoutId: frame.playoutId, ...(frame.nearVoice && frame.playoutId ? { nearVoice: true } : {}) } : {}) });
                } else {
                    // The manual commit is ordered with the captured audio, including under backpressure.
                    void this.sendAudioCommit(epoch);
                }
            }
            if (this.micQueue.length && !this.micFlushTimer) {
                this.micFlushTimer = setTimeout(() => {
                    this.micFlushTimer = null;
                    this.flushMicAudio(epoch);
                }, 50);
            }
        }

        clearMicQueue() {
            clearTimeout(this.micFlushTimer);
            this.micFlushTimer = null;
            this.micQueue.length = 0;
            this.micQueueBytes = 0;
            this.audioCommitPending = false;
        }

        pauseMicInput(notifyServer = true) {
            if (this.inputPaused) return;
            this.inputPaused = true;
            this.turnControl.reset();
            this.disconnectMic();
            this.activityView.clearPreviews();
            this.clearMicQueue();
            if (notifyServer) this.fireCommand('realtime_voice_pause_input');
            stopTracks(this.stream);
            this.syncMediaNotice();
            if (this.phase === 'listening') this.setListening();
            else this.sync();
        }

        sendCommand(type, payload = {}, timeoutMs = 10000) {
            if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
                return Promise.reject(new Error(translateUi("实时语音通道未连接")));
            }
            const id = `rtv-${++this.nextReqId}`;
            return new Promise((resolve, reject) => {
                const timer = setTimeout(() => {
                    this.pendingRequests.delete(id);
                    reject(new Error(translateUi("实时语音操作超时")));
                }, timeoutMs);
                this.pendingRequests.set(id, { resolve, reject, timer });
                this.socket.send(JSON.stringify({ id, type, ...payload }));
            });
        }

        fireCommand(type, payload = {}) {
            if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
            this.socket.send(JSON.stringify({ ...(type === 'realtime_voice_audio' ? {} : { id: `rtv-${++this.nextReqId}` }), type, ...payload }));
        }

        onSocketMessage(epoch, raw) {
            if (!this.isCurrentCall(epoch)) return;
            let msg;
            try { msg = JSON.parse(raw); } catch { return; }
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'response') {
                if (msg.command === 'realtime_voice_audio' && msg.success === false) this.pauseMicInput();
                const pending = this.pendingRequests.get(msg.id);
                if (!pending) return;
                clearTimeout(pending.timer);
                this.pendingRequests.delete(msg.id);
                if (msg.success) pending.resolve(msg.data);
                else pending.reject(Object.assign(new Error(translateUi(msg.error || "操作失败")), { rejected: true }));
                return;
            }
            if (msg.type === 'gateway_realtime_voice_error') {
                if (msg.code === 'input_paused' && !msg.fatal) {
                    this.pauseMicInput(false);
                    return;
                }
                const message = typeof msg.message === 'string' && msg.message
                    ? translateUi(msg.message.slice(0, 4000)) : translateUi('实时语音服务返回错误');
                if (this.agentCall) this.appendAgentEvent({ type: 'attention', text: message });
                if (msg.fatal) this.cleanupMediaAndSocket();
                this.setStatus(msg.fatal ? 'error' : this.phase, message);
                return;
            }
            if (msg.type === 'gateway_realtime_voice_closed') {
                this.cleanupMediaAndSocket();
                this.setStatus('idle', msg.message || translateUi("实时语音通话已结束。"));
                if (!this.dialog.open) this.host.toast?.(this.statusText.textContent, 'info');
                return;
            }
            if (msg.type === 'gateway_realtime_agent_voice' && this.agentCall) {
                this.appendAgentEvent(msg.event);
                if (msg.event?.type === 'receipt' && this.phase === 'listening') { this.waitingTranscript = false; this.setListening(); }
            } else if (msg.type === 'gateway_realtime_voice' && msg.event) {
                this.handleRealtimeEvent(msg.event);
            }
        }

        recordTrace(stage, id, at = Date.now(), reason = '') {
            this.traceRows.push(`${new Date(at).toLocaleTimeString([], { hour12: false })}.${String(at % 1000).padStart(3, '0')}  ${id}  ${stage} ${reason}`);
            if (this.traceRows.length > 96) this.traceRows.shift();
            this.traceText.replaceChildren(...this.traceRows.map(text => node('div', '', text)));
            this.traceView.hidden = false;
        }

        async replayResult(answerRevision, button) {
            const epoch = this.epoch;
            if (this.replayPending || !this.agentCall || !this.isCurrentCall(epoch)) return;
            this.replayPending = button.disabled = true;
            try {
                await this.sendCommand('realtime_voice_replay', { answerRevision });
            } catch (error) {
                if (this.isCurrentCall(epoch)) this.appendAgentEvent({ type: 'attention', text: error.message });
            } finally {
                if (epoch === this.epoch) { this.replayPending = false; this.sync(); }
            }
        }

        async nextPassage(row) {
            const epoch = this.epoch;
            if (this.nextPending || !this.agentCall || row !== this.activityView.latestAnswer || !this.isCurrentCall(epoch)) return;
            this.nextPending = true; this.sync();
            try {
                await this.sendCommand('realtime_voice_next', { answerRevision: row.answerRevision, expectedIndex: row.cursor.index, operationId: crypto.randomUUID() });
            } catch (error) {
                if (epoch === this.epoch) this.appendAgentEvent({ type: 'attention', text: error.message });
            } finally { if (epoch === this.epoch) { this.nextPending = false; this.sync(); } }
        }

        clearAgentLog() {
            this.traceRows.length = 0;
            this.traceText.replaceChildren();
            this.traceView.hidden = true;
            this.agentEventOrigin = null;
            this.activityView.clear();
            this.syncActivitySummary();
        }

        appendAgentEvent(event) {
            this.measure.agent(event);
            this.activityView.event(event);
            this.activityView.syncNext(this.agentCall && this.controlsVersion === 2, this.nextPending);
            this.syncActivitySummary();
            if (event?.type === 'result' && Number.isSafeInteger(event.answerRevision)) {
                this.recordTrace('result', 'R' + event.answerRevision);
            }
        }

        handleRealtimeEvent(evt) {
            if (typeof evt.type !== 'string') return;
            if (this.agentCall && (evt.type.startsWith('conversation.item.input_audio_transcription.')
                || /^response\.(audio_transcript|text)\./.test(evt.type))) return;
            switch (evt.type) {
                case 'agent.local_narration':
                    this.playDeviceSpeech(evt);
                    break;
                case 'agent.review':
                    if (!this.agentCall || this.inputPaused) break;
                    if (this.reviewRequested) this.turnControl.reviewEvent(evt);
                    else if (evt.stage === 'ready' && evt.reason === 'overlap' && evt.reviewId && evt.turnId && this.discardedReview !== evt.reviewId) {
                        // Older gateways can offer an overlap editor even when review was off.
                        this.discardedReview = evt.reviewId;
                        this.fireCommand('realtime_voice_review', { turnId: evt.turnId, reviewId: evt.reviewId, decision: 'discard' });
                        this.appendAgentEvent({ type: 'attention', text: translateUi('刚才没听清，能再说一遍吗？') });
                    }
                    break;
                case 'agent.echo':
                    if (this.agentCall && ['ignored', 'unclear', 'review'].includes(evt.outcome)) {
                        this.recordTrace('echo_' + evt.outcome, 'mic');
                        if (evt.outcome !== 'review') this.measure.input({ stage: 'clear', turnId: evt.turnId });
                    }
                    break;
                case 'agent.boundary':
                    if (this.agentCall) this.measure.boundary(evt.turnId);
                    break;
                case 'agent.input':
                    if (this.agentCall && !this.inputPaused) {
                        this.measure.input(evt);
                        this.activityView.input(evt);
                        if (this.phase === 'listening') putText(this.statusText, this.listeningLabel());
                        this.syncCallBar(true, true, this.host.context());
                    }
                    break;
                case 'agent.playout':
                    if (this.agentCall) {
                        this.measure.playout(evt);
                        this.recordTrace(evt.stage, `R${evt.answerRevision}/P${evt.passageId}`, Date.now(), evt.reason);
                        this.activityView.playback(evt.answerRevision, evt.passageId, evt.stage, evt.reason);
                        this.syncActivitySummary();
                    }
                    break;
                case 'agent.floor':
                    if (!this.agentCall) break;
                    this.measure.floor(evt.action, this.activePlayNodes.size > 0);
                    this.softFloor = evt.action === 'duck';
                    if (this.playGain) this.playGain.gain.value = this.softFloor ? 0.12 : 1;
                    if (this.deviceSpeech?.started && evt.action === 'duck') {
                        this.deviceSpeech.ducked = true; window.speechSynthesis.pause();
                    } else if (this.deviceSpeech?.ducked && evt.action === 'resume') {
                        this.deviceSpeech.ducked = false; window.speechSynthesis.resume();
                    }
                    if (evt.action === 'interrupt') {
                        if (this.currentResponse) this.currentResponse.discardAudio = true;
                        this.stopPlayback();
                        this.responding = false;
                    }
                    this.sync();
                    break;
                case 'input_audio_buffer.speech_started':
                    if (this.inputPaused) break;
                    this.userSpeaking = true;
                    this.waitingTranscript = false;
                    if (this.agentCall && (this.echoTags || this.softFloor)) { this.recordTrace('input_started', 'mic'); this.sync(); break; }
                    if (this.currentResponse) this.currentResponse.discardAudio = true;
                    this.stopPlayback();
                    this.responding = false;
                    this.setStatus('listening', translateUi("检测到你正在说话…"));
                    break;
                case 'input_audio_buffer.speech_stopped':
                    this.userSpeaking = false;
                    this.waitingTranscript = this.agentCall && !evt.reason;
                    if (this.agentCall) this.recordTrace('input_stopped', 'mic');
                    if (this.inputPaused) break;
                    if (this.echoTags && this.activePlayNodes.size) { this.sync(); break; }
                    if (evt.reason === 'turn_invalid') {
                        if (!this.agentCall && evt.itemId) this.removeEmptyTurn(evt.itemId);
                        this.setStatus('listening', translateUi("继续聆听中…"));
                    } else if (this.agentCall && this.pairedInput) {
                        this.setListening();
                    } else {
                        this.setStatus('listening', this.agentCall ? translateUi('正在等待语音转录…') : translateUi('语音已接收，正在思考…'));
                    }
                    break;
                case 'conversation.item.input_audio_transcription.delta':
                    this.updateTurn(evt.itemId || 'user-live', 'user', { text: evt.text || undefined, delta: evt.delta, stash: evt.stash || '' });
                    break;
                case 'conversation.item.input_audio_transcription.completed':
                    this.updateTurn(evt.itemId || 'user-live', 'user', { text: evt.transcript || undefined, stash: '', completed: true });
                    break;
                case 'response.created':
                    this.stopDeviceSpeech();
                    this.flushPlaybackBatch();
                    this.currentResponse = { id: evt.responseId, passageId: evt.passageId, answerRevision: evt.answerRevision, epoch: this.epoch, done: false, discardAudio: false };
                    this.responding = true;
                    this.setStatus('speaking', translateUi("AI 正在回复…"));
                    break;
                case 'response.audio.delta': {
                    const response = this.currentResponse;
                    if (!response || response.done || response.discardAudio || (evt.responseId && response.id && evt.responseId !== response.id)) break;
                    this.enqueueAudio(evt.delta);
                    break;
                }
                case 'response.audio_transcript.delta':
                case 'response.text.delta':
                    this.updateTurn(evt.itemId || evt.responseId || 'assistant-live', 'assistant', { delta: evt.delta });
                    break;
                case 'response.audio_transcript.done':
                case 'response.text.done':
                    this.updateTurn(evt.itemId || evt.responseId || 'assistant-live', 'assistant', { text: evt.transcript || evt.text || undefined, completed: true });
                    break;
                case 'response.done': {
                    const response = this.currentResponse;
                    if (!response || (evt.responseId && response.id && evt.responseId !== response.id)) break;
                    response.done = true;
                    response.completed = evt.status === 'completed';
                    this.responding = false;
                    if (evt.status === 'cancelled') this.stopPlayback(response);
                    else {
                        this.flushPlaybackBatch();
                        if (![...this.activePlayNodes.values()].some(node => node.response === response)) this.endPlaybackTrace(response, 'play_ended');
                    }
                    if (this.activePlayNodes.size) this.setStatus('speaking', translateUi('AI 正在播报语音…'));
                    else this.setListening();
                    break;
                }
                default:
                    break;
            }
        }

        updateTurn(itemId, role, { text, delta, stash, completed = false }) {
            let turn = this.turnByItemId.get(itemId);
            if (!turn) {
                turn = { id: itemId, role, text: '', stash: '', truncated: false };
                this.turnByItemId.set(itemId, turn);
                this.turns.push(turn);
            }
            const replacement = typeof text === 'string';
            const suffix = typeof delta === 'string' ? delta : '';
            const nextText = replacement ? text : turn.text;
            const nextStash = typeof stash === 'string' ? stash : turn.stash;
            const textSize = nextText.length + suffix.length;
            turn.truncated = (!replacement && turn.truncated) || textSize + nextStash.length > MAX_TURN_CHARS;
            turn.text = nextText.slice(0, MAX_TURN_CHARS) + suffix.slice(0, Math.max(0, MAX_TURN_CHARS - nextText.length));
            turn.stash = nextStash.slice(0, MAX_TURN_CHARS - turn.text.length);
            this.renderTranscript();
            if (completed) this.sync();
        }

        listeningLabel() {
            if (this.inputPaused) return translateUi('语音输入已暂停');
            if (this.muted) return translateUi('已静音');
            if (this.agentCall && this.activityView.currentInput?.stage === 'waiting') return translateUi('正在等待语音转录…');
            if (this.holdMode) return translateUi(this.turnControl.hold ? '你正在说话' : '按住说话，松开发送');
            if (this.userSpeaking) return translateUi('你正在说话');
            return translateUi(this.turnSelect.value === 'push_to_talk' ? '等待下一轮发言（说完点“说完发送”）' : '正在聆听，请直接说话…');
        }

        setListening() {
            this.setStatus('listening', this.listeningLabel());
        }

        removeEmptyTurn(itemId) {
            const turn = this.turnByItemId.get(itemId);
            if (turn && !turn.text.trim() && !turn.stash.trim()) {
                this.turnByItemId.delete(itemId);
                this.turns = this.turns.filter(item => item !== turn);
                this.renderTranscript();
            }
        }

        enqueueAudio(base64Chunk) {
            if (!this.audioCtx || typeof base64Chunk !== 'string' || !base64Chunk) return;
            const rate = this.outputSampleRate;
            const queuedSeconds = Math.max(0, this.nextPlayTime - this.audioCtx.currentTime) + this.playbackBatchSize / rate;
            const availableSamples = Math.max(0, Math.floor((MAX_PLAYBACK_SECONDS - queuedSeconds) * rate));
            if (base64Chunk.length > Math.ceil(availableSamples * 2 / 3) * 4) {
                this.limitPlayback();
                return;
            }
            let samples;
            try { samples = base64ToFloat32(base64Chunk); } catch { /* Incomplete local audio must not advance the cursor. */ }
            if (!samples?.length) { this.currentResponse.damaged = true; return; }
            if (samples.length > availableSamples) {
                this.limitPlayback();
                return;
            }
            if (this.playbackLimited) {
                this.playbackLimited = false;
                this.syncMediaNotice();
                this.sync();
            }
            const batch = this.playbackBatch;
            for (let offset = 0; offset < samples.length;) {
                const count = Math.min(batch.length - this.playbackBatchSize, samples.length - offset);
                batch.set(samples.subarray(offset, offset + count), this.playbackBatchSize);
                this.playbackBatchSize += count;
                offset += count;
                if (this.playbackBatchSize === batch.length && !this.flushPlaybackBatch()) return;
            }
            if (this.playbackBatchSize && !this.playbackTimer) {
                this.playbackTimer = setTimeout(() => this.flushPlaybackBatch(), 40);
            }
        }

        flushPlaybackBatch() {
            clearTimeout(this.playbackTimer);
            this.playbackTimer = null;
            if (!this.playbackBatchSize) return true;
            if (this.activePlayNodes.size >= MAX_PLAYBACK_NODES) {
                this.limitPlayback();
                return false;
            }
            const ctx = this.audioCtx;
            const buffer = ctx.createBuffer(1, this.playbackBatchSize, this.outputSampleRate);
            buffer.copyToChannel(this.playbackBatch.subarray(0, this.playbackBatchSize), 0);
            this.playbackBatchSize = 0;
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(this.agentCall ? this.ensurePlayGain() : ctx.destination);
            const now = ctx.currentTime;
            const startAt = this.nextPlayTime > now ? this.nextPlayTime : now + 0.02;
            this.nextPlayTime = startAt + buffer.duration;
            const response = this.currentResponse;
            const firstNode = !this.activePlayNodes.size;
            const scheduled = { response, startAt, endAt: this.nextPlayTime };
            this.activePlayNodes.set(source, scheduled);
            if (response.passageId && !response.started) {
                response.started = true;
                this.measure.scheduled(response.passageId);
                this.recordTrace('play_scheduled', 'P' + response.passageId);
                this.activityView.playback(response.answerRevision, response.passageId, 'play_scheduled');
            }
            if (firstNode || !response.barUpdated) {
                response.barUpdated = true;
                this.sync();
            }
            source.onended = () => {
                this.rememberTail(scheduled, ctx.currentTime);
                source.disconnect();
                this.activePlayNodes.delete(source);
                if (response.done && ![...this.activePlayNodes.values()].some(node => node.response === response)) this.endPlaybackTrace(response, 'play_ended');
                if (!this.activePlayNodes.size && !this.playbackBatchSize && !this.responding && this.phase === 'speaking') this.setListening();
            };
            source.start(startAt);
            return true;
        }

        limitPlayback() {
            this.currentResponse.discardAudio = true;
            this.playbackCutReason = 'play_budget';
            this.stopPlayback(this.currentResponse);
            this.playbackCutReason = null;
            this.playbackLimited = true;
            this.syncMediaNotice();
            this.sync();
        }

        endPlaybackTrace(response, stage) {
            if (!response?.passageId || !response.started || response.terminal) return;
            response.terminal = true;
            if (stage === 'play_ended' && response.completed && !response.discardAudio && !response.damaged
                && this.activityView.continuous && response.answerRevision && !document.hidden && this.isCurrentCall(response.epoch)) {
                this.fireCommand('realtime_voice_played', { answerRevision: response.answerRevision, passageId: response.passageId });
            }
            this.recordTrace(stage, 'P' + response.passageId);
            this.activityView.playback(response.answerRevision, response.passageId, stage);
            this.syncActivitySummary();
        }

        playDeviceSpeech({ answerRevision, passageId, text }) {
            const row = this.activityView.latestAnswer;
            if (!this.activityView.continuous || !this.agentCall || !this.isCurrentCall(this.epoch)
                || !row || row.answerRevision !== answerRevision || row.passageId !== passageId || passageId <= (this.lastDevicePassage || 0)
                || typeof text !== 'string' || !text.trim() || text.length > 1000) return;
            this.lastDevicePassage = passageId;
            row.body.textContent = text;
            const synth = window.speechSynthesis;
            const language = /\p{Script=Han}/u.test(text) ? 'zh' : 'en';
            const voice = synth?.getVoices().find(v => v.localService && v.lang.toLowerCase().split(/[-_]/u)[0] === language);
            if (!voice || !window.SpeechSynthesisUtterance || !this.deviceSpeech && (synth.speaking || synth.pending || synth.paused)) {
                this.activityView.playback(answerRevision, passageId, 'ended', 'no_device_voice');
                this.syncActivitySummary();
                return;
            }
            this.stopPlayback();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.voice = voice; utterance.lang = voice.lang;
            utterance.rate = this.model?.speechRate ?? 1;
            const speech = this.deviceSpeech = { utterance, answerRevision, passageId, epoch: this.epoch };
            utterance.onstart = () => {
                if (this.deviceSpeech !== speech || !this.isCurrentCall(speech.epoch)) return;
                clearTimeout(speech.timer); speech.started = true;
                speech.timer = setTimeout(() => { if (this.deviceSpeech === speech) { this.stopDeviceSpeech(); this.setListening(); } }, 180000);
                this.measure.scheduled(passageId);
                this.activityView.playback(answerRevision, passageId, 'play_scheduled');
                this.setStatus('speaking', translateUi('AI 正在播报语音…'));
            };
            const finish = success => {
                if (this.deviceSpeech !== speech) return;
                clearTimeout(speech.timer); this.deviceSpeech = null;
                this.rememberDeviceTail(speech);
                speech.completed = success;
                if (speech.started) this.endPlaybackTrace(speech, success ? 'play_ended' : 'play_interrupted');
                else this.activityView.playback(answerRevision, passageId, 'ended', 'no_device_voice');
                if (speech.epoch === this.epoch) this.setListening();
            };
            utterance.onend = () => finish(true);
            utterance.onerror = () => finish(false);
            speech.timer = setTimeout(() => { if (this.deviceSpeech === speech) { this.stopDeviceSpeech(); this.setListening(); } }, 8000);
            try { synth.speak(utterance); } catch { finish(false); }
        }

        rememberDeviceTail(speech) {
            if (speech.started && this.audioCtx) this.echoTail = { id: speech.passageId, until: this.audioCtx.currentTime + 1.6, device: true };
        }

        stopDeviceSpeech() {
            const speech = this.deviceSpeech;
            if (!speech) return;
            this.deviceSpeech = null; clearTimeout(speech.timer);
            this.rememberDeviceTail(speech);
            speech.utterance.onstart = speech.utterance.onend = speech.utterance.onerror = null;
            window.speechSynthesis.cancel();
            if (speech.ducked) window.speechSynthesis.resume();
            if (speech.started) this.endPlaybackTrace(speech, 'play_interrupted');
            else this.activityView.playback(speech.answerRevision, speech.passageId, 'ended', 'interrupted');
        }

        stopPlayback(response) {
            if (!response) this.stopDeviceSpeech();
            if (!response || response === this.currentResponse) {
                clearTimeout(this.playbackTimer);
                this.playbackTimer = null;
                this.playbackBatchSize = 0;
            }
            this.nextPlayTime = 0;
            for (const [source, scheduled] of this.activePlayNodes) {
                if (response && scheduled.response !== response) {
                    this.nextPlayTime = Math.max(this.nextPlayTime, scheduled.endAt);
                    continue;
                }
                this.rememberTail(scheduled, this.audioCtx?.currentTime ?? 0);
                this.endPlaybackTrace(scheduled.response, this.playbackCutReason || 'play_interrupted');
                source.onended = null;
                try { source.stop(); } catch {}
                source.disconnect();
                this.activePlayNodes.delete(source);
            }
        }

        commitAudio() {
            const epoch = this.epoch;
            if (this.commitBtn.disabled || this.turnSelect.value !== 'push_to_talk' || !this.isCurrentCall(epoch)) return;
            this.audioCommitPending = true;
            this.micQueue.push(null);
            this.flushMicAudio(epoch);
            this.sync();
        }

        async sendAudioCommit(epoch) {
            try {
                await this.sendCommand('realtime_voice_commit');
                if (this.isCurrentCall(epoch) && !this.inputPaused && !this.responding) {
                    this.setStatus('listening', translateUi('已提交本轮语音，等待回复…'));
                }
            } catch (error) {
                if (this.isCurrentCall(epoch) && !this.inputPaused) this.setStatus(this.phase, error.message);
            } finally {
                if (epoch === this.epoch) {
                    this.audioCommitPending = false;
                    this.sync();
                }
            }
        }

        async interrupt() {
            const epoch = this.epoch;
            if (!this.isCallActive() || !this.isCurrentCall(epoch)) return;
            if (this.currentResponse) this.currentResponse.discardAudio = true;
            this.stopPlayback();
            if (!this.responding && !this.agentCall) { this.setListening(); return; }
            try {
                await this.sendCommand('realtime_voice_interrupt', {});
                if (!this.isCurrentCall(epoch)) return;
                this.responding = false;
                if (this.inputPaused) this.setListening();
                else this.setStatus('listening', translateUi("已打断播报，请继续说话…"));
            } catch {
                if (!this.isCurrentCall(epoch)) return;
                this.responding = false;
                this.sync();
            }
        }

        async sendText() {
            const text = this.textInput.value.trim();
            const epoch = this.epoch;
            if (this.agentCall || !text || !this.isCallActive() || this.sendingText || this.responding || !this.isCurrentCall(epoch)) return;
            this.sendingText = true;
            this.sync();
            this.stopPlayback();
            this.updateTurn(`text-${Date.now()}-${Math.random()}`, 'user', { text, completed: true });
            try {
                await this.sendCommand('realtime_voice_text', { text, respond: true });
                if (!this.isCurrentCall(epoch)) return;
                if (this.textInput.value.trim() === text) this.textInput.value = '';
                this.setStatus('speaking', translateUi("文字已发送，等待 AI 回复…"));
            } catch (error) {
                if (!this.isCurrentCall(epoch)) return;
                this.hangup();
                this.setStatus('error', error.message);
            } finally {
                if (epoch === this.epoch) { this.sendingText = false; this.sync(); }
            }
        }

        insertTurnText(text) {
            const trimmed = String(text || '').trim();
            if (!trimmed) return;
            try {
                if (this.host.append(trimmed)) {
                    this.host.toast?.(translateUi("已加入主对话草稿"), 'success', 2600);
                } else {
                    this.host.toast?.(translateUi("当前会话未连接或正在提交，无法加入草稿"), 'info');
                }
            } catch (error) {
                this.host.toast?.(translateUi(error.message), 'error');
            }
        }

        insertAllTurns() {
            const lines = this.turns
                .filter(turn => !turn.truncated && turn.text.trim())
                .map(turn => `${turn.role === 'user' ? translateUi("我") : 'AI'}：${turn.text.trim()}`);
            if (!lines.length) return;
            this.insertTurnText(lines.join('\n'));
        }

        renderTranscript() {
            if (!this.transcriptEl) return;
            const nearBottom = this.transcriptEl.scrollHeight - this.transcriptEl.scrollTop - this.transcriptEl.clientHeight < 60;
            this.transcriptEl.replaceChildren();
            let chars = this.turns.reduce((total, turn) => total + turn.text.length + turn.stash.length, 0);
            while (this.turns.length > MAX_TRANSCRIPT_TURNS || chars > MAX_TRANSCRIPT_CHARS) {
                const oldest = this.turns.shift();
                chars -= oldest.text.length + oldest.stash.length;
                this.turnByItemId.delete(oldest.id);
                this.transcriptTrimmed = true;
            }
            const visible = this.turns.filter(t => t.text || t.stash);
            if (this.transcriptTrimmed) this.transcriptEl.append(node('p', '', translateUi('通话字幕已达上限，较早的字幕已移除。')));
            if (!visible.length) {
                this.transcriptEl.append(node('p', 'pi-rtv-empty', translateUi("通话开始后，你的语音识别字幕与 AI 回复会实时显示在这里。需要保留的内容可加入主草稿。")));
                return;
            }
            for (const turn of visible) {
                const card = node('article', `pi-rtv-turn ${turn.role === 'user' ? 'is-user' : 'is-assistant'}`);
                const head = node('div', 'pi-rtv-turn-head');
                head.append(node('strong', '', turn.role === 'user' ? translateUi("你") : 'AI'));
                if (turn.truncated) head.append(node('span', '', translateUi('字幕已截断')));
                else if (turn.text.trim()) {
                    const insertBtn = node('button', 'pi-rtv-turn-insert', translateUi("加入草稿"));
                    insertBtn.type = 'button';
                    insertBtn.addEventListener('click', () => this.insertTurnText(turn.text));
                    head.append(insertBtn);
                }
                const body = node('div', 'pi-rtv-turn-body', turn.text);
                if (turn.stash) body.append(node('span', 'pi-rtv-turn-stash', turn.stash));
                card.append(head, body);
                this.transcriptEl.append(card);
            }
            if (nearBottom) this.transcriptEl.scrollTop = this.transcriptEl.scrollHeight;
        }

        cleanupMediaAndSocket() {
            this.epoch++;
            this.turnControl.reset(); this.devices.cancel(); this.measure.resetAnchors();
            this.holdMode = this.nextPending = false; this.controlsVersion = 0;
            this.pairedInput = this.waitingTranscript = this.userSpeaking = false;
            this.reviewRequested = false; this.discardedReview = null;
            this.softFloor = this.replayPending = false;
            this.playGain?.disconnect(); this.playGain = null;
            this.origin = null;
            this.agentCall = false;
            this.currentResponse = null;
            this.sendingText = false;
            clearInterval(this.timer);
            this.timer = null;
            this.inputPaused = false;
            this.playbackLimited = false;
            this.syncMediaNotice();
            this.clearMicQueue();
            this.stopPlayback();
            this.activityView.endCall();
            this.echoTail = null; this.echoTags = false;
            this.activityView.continuous = false; this.lastDevicePassage = 0;
            this.playbackBatch = null;
            this.resampler = null;
            stopTracks(this.stream);
            this.stream = null;
            this.disconnectMic();
            const ctx = this.audioCtx;
            this.audioCtx = null;
            if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});

            for (const pending of this.pendingRequests.values()) {
                clearTimeout(pending.timer);
                pending.reject(new Error(translateUi("通话已结束")));
            }
            this.pendingRequests.clear();

            const ws = this.socket;
            this.socket = null;
            if (ws) {
                try {
                    if (ws.readyState === WebSocket.OPEN) {
                        ws.send(JSON.stringify({ id: `rtv-close-${++this.nextReqId}`, type: 'close_realtime_voice' }));
                        ws.close(1000, 'Hangup');
                    } else if (ws.readyState === WebSocket.CONNECTING) {
                        ws.close();
                    }
                } catch {}
            }
            this.responding = false;
        }

        hangup() {
            const wasActive = this.isCallActive();
            this.cleanupMediaAndSocket();
            if (wasActive) this.setStatus('idle', translateUi("实时语音通话已挂断。"));
            else this.sync();
        }
    }

    window.PiRealtimeVoice = PiRealtimeVoice;
    window.PiRealtimeVoice.PcmResampler = PcmResampler;
    window.PiRealtimeVoice.downsamplePcm16 = downsamplePcm16;
    window.PiRealtimeVoice.base64ToFloat32 = base64ToFloat32;
})();
