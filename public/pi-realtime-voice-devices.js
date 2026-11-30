(() => {
    const t = globalThis.PiI18n?.t || ((s, ...args) => s.replace(/\{(\d+)\}/g, (_, i) => args[i]));
    const stop = stream => stream?.getTracks().forEach(track => track.stop());
    class PiVoiceDevices {
        constructor(voice, node) {
            this.voice = voice;
            this.epoch = this.listEpoch = 0;
            this.panel = node('div', 'pi-rtv-devices');
            const label = node('label', '', t('输入设备'));
            this.select = node('select'); this.select.append(new Option(t('系统默认麦克风'), ''));
            label.append(this.select);
            this.test = node('button', '', t('试麦三秒')); this.test.type = 'button';
            this.test.addEventListener('click', () => this.probe ? this.cancel() : this.preflight());
            this.select.addEventListener('change', () => { this.cancel(); this.message.textContent = ''; });
            this.message = node('small'); this.message.setAttribute('role', 'status');
            this.level = node('meter'); this.level.min = 0; this.level.max = 1; this.level.hidden = true;
            this.level.setAttribute('aria-label', t('麦克风电平'));
            this.panel.append(label, this.test, this.level, this.message);
            this.changed = () => { if (this.voice.dialog.open || this.voice.isCallActive()) void this.list(true); };
            navigator.mediaDevices?.addEventListener?.('devicechange', this.changed);
        }
        constraints() {
            return { audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true,
                ...(this.select.value ? { deviceId: { exact: this.select.value } } : {}) }, video: false };
        }
        async list(checkActive = false) {
            const generation = ++this.listEpoch;
            const epoch = this.voice.epoch;
            try {
                const items = await navigator.mediaDevices?.enumerateDevices?.();
                if (!items || generation !== this.listEpoch || epoch !== this.voice.epoch) return;
                const inputs = items.filter(i => i.kind === 'audioinput' && i.deviceId && i.deviceId !== 'default');
                const id = this.select.value;
                const options = inputs.map((item, i) => new Option(item.label || t('麦克风 {0}', i + 1), item.deviceId));
                if (id && !inputs.some(i => i.deviceId === id)) {
                    const missing = new Option(t('所选麦克风已断开'), id); missing.disabled = true; options.push(missing);
                }
                this.select.replaceChildren(new Option(t('系统默认麦克风'), ''), ...options); this.select.value = id;
                const track = this.voice.stream?.getAudioTracks?.()[0];
                const watchedId = id || this.activeId;
                if (checkActive && track && watchedId && !inputs.some(i => i.deviceId === watchedId)) this.lost(track, epoch);
            } catch { /* Browser permission controls device enumeration. */ }
        }
        async preflight() {
            const v = this.voice;
            if (v.isCallActive() || !v.dialog.open || document.hidden || this.probe) return;
            if (!navigator.mediaDevices?.getUserMedia) { this.message.textContent = t('浏览器无法打开麦克风'); return; }
            const epoch = ++this.epoch;
            this.probe = {}; this.message.textContent = t('等待麦克风授权…'); this.test.textContent = t('结束试麦');
            try {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                const ctx = this.probe.ctx = new Ctx(); await ctx.resume();
                if (!this.probe || epoch !== this.epoch) return;
                const stream = await navigator.mediaDevices.getUserMedia(this.constraints());
                if (!this.probe || epoch !== this.epoch || !v.dialog.open || document.hidden) { stop(stream); return; }
                this.probe.stream = stream;
                const source = ctx.createMediaStreamSource(stream), meter = ctx.createAnalyser();
                source.connect(meter); meter.fftSize = 512;
                const frame = new Float32Array(meter.fftSize);
                this.level.hidden = false; this.message.textContent = t('说句话，看看电平'); let peak = 0;
                this.probe.interval = setInterval(() => {
                    meter.getFloatTimeDomainData(frame);
                    const value = Math.sqrt(frame.reduce((a, b) => a + b * b, 0) / frame.length);
                    peak = Math.max(value, peak); this.level.value = Math.min(1, value * 5);
                }, 90);
                void this.list();
                this.probe.timer = setTimeout(() => {
                    this.cancel(); this.message.textContent = t(peak > .003 ? '能听到声音，麦克风已释放。' : '电平很低，可以换一个麦克风再试。');
                }, 3000);
            } catch {
                if (epoch === this.epoch) { this.cancel(); this.message.textContent = t('请检查麦克风和浏览器权限后重试。'); }
            }
        }
        cancel() {
            this.epoch++;
            const probe = this.probe; this.probe = null;
            if (probe) {
                clearTimeout(probe.timer); clearInterval(probe.interval); stop(probe.stream);
                if (probe.ctx && probe.ctx.state !== 'closed') void probe.ctx.close().catch(() => {});
                this.message.textContent = '';
            }
            this.level.hidden = true; this.test.textContent = t('试麦三秒');
        }
        watch(stream, epoch) {
            const track = stream.getAudioTracks()[0];
            if (!track || track.readyState === 'ended') throw new Error(t('所选麦克风已断开'));
            const id = track.getSettings?.().deviceId;
            this.activeId = id && id !== 'default' && id !== 'communications' ? id : '';
            track.addEventListener('ended', () => this.lost(track, epoch), { once: true });
            void this.list();
        }
        lost(track, epoch) {
            const v = this.voice;
            if (epoch !== v.epoch || v.stream?.getAudioTracks?.()[0] !== track) return;
            v.hangup();
            const text = t('麦克风已断开。选择输入设备，再开始通话。');
            if (!document.hidden && v.enabled && v.host.context().connected && !v.dialog.open) v.dialog.showModal();
            v.setStatus('error', text);
            v.advanced.open = true;
            void this.list();
        }
    }
    window.PiVoiceDevices = PiVoiceDevices;
})();
