(() => {
    const t = globalThis.PiI18n?.t || (s => s);
    const button = (node, label, click) => {
        const el = node('button', '', t(label)); el.type = 'button';
        if (click) el.addEventListener('click', click);
        return el;
    };
    class PiVoiceTurnControls {
        constructor(voice, node) {
            this.voice = voice;
            this.sequence = 0;
            this.mode = node('label', 'pi-rtv-review-choice');
            this.check = node('input'); this.check.type = 'checkbox';
            this.mode.append(this.check, node('span', '', t('先校对文字再发给伙伴')));
            this.panel = node('section', 'pi-rtv-review-panel');
            this.panel.hidden = true;
            const label = node('label', '', t('校对这句话'));
            this.editor = node('textarea'); this.editor.maxLength = 8000; this.editor.rows = 3;
            label.append(this.editor);
            this.confirm = button(node, '确认并发送', () => this.decide('confirm'));
            this.discard = button(node, '放弃这句话', () => this.decide('discard'));
            this.editor.addEventListener('input', () => this.syncReview());
            this.overlapNote = node('small', '', t('两边的声音重叠了。这是你想发的话吗？'));
            this.overlapNote.hidden = true;
            this.panel.append(this.overlapNote, label, this.confirm, this.discard);
            this.link = button(node, '校对这句话', async () => {
                const item = this.review;
                await voice.openDialog();
                if (item && this.review === item) { this.panel.scrollIntoView({ block: 'nearest' }); this.editor.focus(); }
            });
            this.link.className = 'pi-rtv-review-link';
            this.holdButtons = [this.makeHold(node), this.makeHold(node)];
            this.toggle = button(node, '点按开始发言', () => this.hold ? this.finish(true) : this.begin());
            this.cancel = button(node, '放弃这句话', () => this.finish(false));
            window.addEventListener('blur', () => this.finish(false));
        }
        makeHold(node) {
            const el = button(node, '按住说话');
            el.className = 'pi-rtv-hold';
            const within = event => {
                const box = el.getBoundingClientRect();
                return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
            };
            el.addEventListener('pointerdown', e => {
                if (e.button !== 0 || !e.isPrimary || this.hold || el.disabled) return;
                e.preventDefault();
                if (this.begin(el, e.pointerId)) el.setPointerCapture(e.pointerId);
            });
            const owns = e => this.hold?.el === el && this.hold.pointer === e.pointerId;
            el.addEventListener('pointermove', e => { if (owns(e) && !within(e)) this.finish(false); });
            el.addEventListener('pointerup', e => { if (owns(e)) this.finish(within(e)); });
            for (const type of ['lostpointercapture', 'pointercancel']) el.addEventListener(type, e => { if (owns(e)) this.finish(false); });
            el.addEventListener('keydown', e => {
                if (e.key === 'Escape' && this.hold) { e.preventDefault(); e.stopPropagation(); this.finish(false); }
                if (![' ', 'Enter'].includes(e.key)) return;
                e.preventDefault(); if (!e.repeat) this.begin(el, e.key);
            });
            el.addEventListener('keyup', e => { if (this.hold?.el === el && this.hold.pointer === e.key) { e.preventDefault(); this.finish(true); } });
            el.addEventListener('blur', () => { if (this.hold?.el === el) this.finish(false); });
            el.addEventListener('contextmenu', e => e.preventDefault());
            // Assistive devices can activate a button with click alone.
            el.addEventListener('click', e => { if (e.detail === 0) this.hold ? this.finish(true) : this.begin(); });
            return el;
        }
        begin(el, pointer) {
            const v = this.voice;
            if (!v.holdMode || this.hold || this.finishing || this.review || v.inputPaused || v.muted || !v.stream || !v.isCurrentCall(v.epoch)) return false;
            const h = { sequence: ++this.sequence, epoch: v.epoch, el, pointer, frames: 0, buffered: [], bytes: 0 };
            this.hold = h;
            h.ready = v.sendCommand('realtime_voice_hold_begin', { sequence: h.sequence }).then(() => {
                if (!this.owns(h) || !v.isCurrentCall(h.epoch)) return false;
                h.admitted = true;
                if (!h.cancelled) {
                    if (v.currentResponse) v.currentResponse.discardAudio = true;
                    v.stopPlayback();
                }
                if (this.hold === h) {
                    for (const audio of h.buffered) v.fireCommand('realtime_voice_audio', { sequence: h.sequence, audio });
                    h.buffered.length = 0;
                }
                return true;
            }).catch(error => {
                if (!this.owns(h)) return false;
                if (error.rejected) {
                    this.hold = this.finishing = null;
                    this.stopCapture(); v.setStatus(v.phase, error.message);
                } else this.failed(h, error);
                return false;
            });
            try {
                for (const track of v.stream.getAudioTracks()) track.enabled = true;
                v.setupMicCapture(h.epoch, h);
            } catch (error) { this.finish(false); v.host.toast?.(error.message, 'error'); return false; }
            v.sync(); return true;
        }
        owns(h) { return this.voice.epoch === h.epoch && (this.hold === h || this.finishing === h); }
        stopCapture() {
            for (const track of this.voice.stream?.getAudioTracks?.() || []) track.enabled = false;
            this.voice.disconnectMic();
        }
        frame(h, audio) {
            if (this.hold !== h || !this.voice.isCurrentCall(h.epoch)) return;
            if (h.admitted) this.voice.fireCommand('realtime_voice_audio', { sequence: h.sequence, audio });
            else {
                h.bytes += audio.length;
                if (h.bytes > 128 * 1024) { this.finish(false); return; }
                h.buffered.push(audio);
            }
            h.frames++;
        }
        failed(h, error) {
            const v = this.voice;
            if (v.epoch !== h.epoch) return;
            this.hold = this.finishing = null;
            v.pauseMicInput();
            v.host.toast?.(t(error.message), 'error');
        }
        finish(commit) {
            const v = this.voice, h = this.hold;
            if (!h) return;
            this.hold = null;
            this.stopCapture();
            if (v.inputPaused || !v.isCurrentCall(h.epoch)) return;
            this.finishing = h;
            const release = commit && h.frames > 0;
            h.cancelled = !release;
            if (h.cancelled) h.buffered.length = 0;
            if (release) v.measure.boundary(`hold_${h.sequence}`);
            void h.ready.then(async admitted => {
                if (!admitted || !this.owns(h) || !v.isCurrentCall(h.epoch)) return;
                try {
                    // A quick release may beat the begin acknowledgement. Its bounded tail belongs to this release.
                    const tail = release && h.buffered.length ? { tail: h.buffered } : {};
                    await v.sendCommand(release ? 'realtime_voice_hold_release' : 'realtime_voice_hold_cancel', { sequence: h.sequence, ...tail });
                    if (!this.owns(h)) return;
                    this.finishing = null;
                    v.setStatus(v.phase, t(release ? '正在识别这句话…' : '这句话已丢弃'));
                } catch (error) { if (this.owns(h)) this.failed(h, error); }
            });
            v.sync();
        }
        reviewEvent(event) {
            if (event.stage === 'closed') {
                if (this.review?.reviewId !== event.reviewId) return;
                this.clearReview();
                if (event.reason === 'expired' || event.reason === 'invalid') this.voice.host.toast?.(t('这条转写已失效，请再说一次。'), 'info');
            } else if (event.stage === 'ready' && typeof event.text === 'string' && event.text.length <= 8000 && event.reviewId && event.turnId) {
                if (this.review?.reviewId === event.reviewId) return;
                this.review = { reviewId: event.reviewId, turnId: event.turnId };
                this.editor.value = event.text;
                this.overlapNote.hidden = event.reason !== 'overlap';
            }
            this.voice.sync();
        }
        clearReview() { this.review = null; this.editor.value = ''; this.syncReview(); }
        syncReview() {
            this.panel.hidden = this.link.hidden = !this.review;
            this.editor.disabled = this.discard.disabled = Boolean(this.review?.sent);
            this.confirm.disabled = this.editor.disabled || !this.editor.value.trim() || this.editor.value.includes('\0') || this.editor.value.length > 8000;
        }
        async decide(decision) {
            const v = this.voice, review = this.review, epoch = v.epoch;
            if (!review || review.sent || !v.isCurrentCall(epoch)) return;
            review.sent = true; this.syncReview();
            try {
                await v.sendCommand('realtime_voice_review', { reviewId: review.reviewId, turnId: review.turnId, decision, ...(decision === 'confirm' ? { text: this.editor.value } : {}) });
            } catch (error) {
                if (epoch === v.epoch) {
                    if (error.rejected && this.review === review) { review.sent = false; this.syncReview(); }
                    v.appendAgentEvent({ type: 'attention', text: t(error.message) });
                }
            }
        }
        sync(ready, agentMode) {
            const v = this.voice;
            this.mode.hidden = !agentMode || v.catalog?.controlsVersion !== 2 || v.isCallActive();
            const visible = ready && v.holdMode;
            for (const b of this.holdButtons) {
                b.hidden = !visible;
                b.disabled = !visible || v.muted || v.inputPaused || Boolean(this.finishing || this.review);
                b.setAttribute('aria-pressed', String(Boolean(this.hold)));
                b.textContent = t(this.hold ? '松开发送' : '按住说话');
            }
            this.toggle.hidden = !visible; this.toggle.disabled = this.holdButtons[0].disabled;
            this.toggle.textContent = t(this.hold ? '点按发送' : '点按开始发言');
            this.cancel.hidden = !visible || !this.hold;
            this.syncReview();
        }
        reset() { this.hold = this.finishing = null; this.sequence = 0; this.clearReview(); }
    }
    window.PiVoiceTurnControls = PiVoiceTurnControls;
})();
