(() => {
    const t = globalThis.PiI18n.t;
    const base = '/api/pi/uploads/transcription';
    const supported = /\.(?:m4a|mp3|wav|ogg|flac|webm)$/i;
    const labels = {
        ready: () => t('转写录音'), submitting: () => t('正在提交录音'), processing: () => t('正在转写'),
        done: () => t('查看转写'), failed: () => t('转写失败'), uncertain: () => t('提交待核对')
    };
    function node(tag, className, value) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (value) element.textContent = value;
        return element;
    }
    function button(label, handler) {
        const control = node('button', 'pi-audio-transcript-action', label);
        control.type = 'button';
        control.addEventListener('click', handler);
        return control;
    }
    function formatTime(ms) {
        const seconds = Math.floor(ms / 1000);
        return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    }
    class PiAudioTranscripts {
        constructor({ api, attachments, useTranscript, openSettings }) {
            Object.assign(this, { api, attachments, useTranscript, openSettings });
            this.enabled = false;
            this.statusTail = Promise.resolve();
        }
        bind(card, reference) {
            if (!this.enabled || reference.format !== 'file' || !supported.test(reference.name)) return;
            let target;
            try { target = this.attachments.target(); } catch { return; }
            const scope = { cwd: target.context.cwd, sessionId: target.context.session.id, id: reference.id };
            const valid = () => card.isConnected && this.attachments.key() === target.key;
            const refresh = (action = 'status') => this.api(`${base}?${new URLSearchParams({ ...scope, action })}`);
            let state = 'ready', timer;
            const control = button(labels.ready(), async () => {
                if (!valid()) return;
                await this.open(reference, scope, refresh, valid, setState);
            });
            control.dataset.audioTranscription = '';
            function setState(value) {
                if (!valid() || !labels[value.state]) return;
                state = value.state;
                control.textContent = labels[state]();
                control.dataset.state = state;
                clearTimeout(timer);
                if (state === 'submitting' || state === 'processing') timer = setTimeout(query, 6000);
            }
            const query = () => {
                this.statusTail = this.statusTail.then(async () => {
                    if (!valid()) return;
                    try { setState(await refresh()); }
                    catch { if (valid() && ['submitting', 'processing'].includes(state)) timer = setTimeout(query, 12000); }
                });
            };
            card.classList.add('pi-audio-transcript-card');
            card.insertBefore(control, card.lastChild);
            // Rendering occurs before the new card joins the active transcript.
            if (typeof IntersectionObserver !== 'undefined') {
                const observer = new IntersectionObserver(entries => {
                    if (!entries.some(entry => entry.isIntersecting)) return;
                    observer.disconnect(); query();
                });
                observer.observe(control);
                setTimeout(() => observer.disconnect(), 30000);
            } else setTimeout(query, 0);
        }
        async open(reference, scope, refresh, valid, setState) {
            if (this.dialog?.open) return;
            const dialog = this.dialog = node('dialog', 'pi-audio-transcript-dialog');
            const header = node('header', 'pi-audio-transcript-header');
            const title = node('h2', '', reference.name);
            title.id = 'pi-audio-transcript-title';
            dialog.setAttribute('aria-labelledby', title.id);
            const close = button(t('关闭'), () => dialog.close());
            header.append(title, close);
            const contents = node('div', 'pi-audio-transcript-contents');
            const footer = node('footer', 'pi-audio-transcript-footer');
            dialog.append(header, contents, footer);
            document.body.append(dialog);
            dialog.showModal();
            close.focus();
            let timer, player;
            const current = () => dialog.open && valid();
            dialog.addEventListener('close', () => {
                clearTimeout(timer);
                if (player) { player.pause(); player.removeAttribute('src'); player.load(); }
                dialog.remove();
            }, { once: true });
            function note(text) { contents.replaceChildren(node('p', 'pi-audio-transcript-note', text)); footer.replaceChildren(); }
            const openReader = transcript => {
                const article = node('article', 'pi-audio-transcript-text');
                player = node('audio');
                player.controls = true;
                player.preload = 'metadata';
                player.setAttribute('aria-label', t('原录音'));
                player.src = `${base}/audio?${new URLSearchParams(scope)}`;
                player.addEventListener('error', () => footer.append(node('small', '', t('此浏览器无法播放原录音，可下载原件回听。'))), { once: true });
                if (transcript.segments?.length) {
                    const fragment = document.createDocumentFragment();
                    for (const segment of transcript.segments) {
                        const paragraph = node('p', 'pi-audio-transcript-segment');
                        const seek = button(formatTime(segment.start), () => {
                            player.currentTime = segment.start / 1000;
                            void player.play().catch(() => {});
                        });
                        seek.setAttribute('aria-label', t('跳到 {0}', formatTime(segment.start)));
                        const body = node('span', '');
                        if (segment.speaker) body.append(node('small', 'pi-audio-transcript-speaker', t('说话人 {0}', segment.speaker)));
                        body.append(document.createTextNode(segment.text));
                        paragraph.append(seek, body);
                        fragment.append(paragraph);
                    }
                    article.append(fragment);
                } else article.append(node('p', 'pi-audio-transcript-plain', transcript.text));
                const actions = node('div', 'pi-audio-transcript-actions');
                actions.append(button(t('复制全文'), async () => {
                    try { await navigator.clipboard.writeText(transcript.text); this.attachments.toast(t('已复制转写全文'), 'success'); }
                    catch { this.attachments.toast(t('复制失败，可以下载全文'), 'error'); }
                }), button(t('下载全文'), () => {
                    const link = node('a');
                    const url = URL.createObjectURL(new Blob([transcript.text], { type: 'text/plain;charset=utf-8' }));
                    link.href = url; link.download = reference.name.replace(/\.[^.]+$/, '') + '.txt';
                    link.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
                }), button(t('用转写做纪要'), () => {
                    if (!current()) return dialog.close();
                    try { this.useTranscript(reference); dialog.close(); }
                    catch (error) { this.attachments.toast(error.message, 'error'); }
                }));
                contents.replaceChildren(article);
                footer.replaceChildren(player, actions);
            };
            const show = async () => {
                if (!current()) return dialog.close();
                try {
                    const result = await refresh('read');
                    if (!current()) return dialog.close();
                    setState(result);
                    if (result.state === 'done') { openReader(result); return; }
                    if (result.state === 'uncertain') { note(t('提交结果待核对。请先到转写服务查询这次任务。')); return; }
                    if (result.state === 'submitting' || result.state === 'processing') {
                        note(result.checkIssue ? t('暂时查不到转写状态，稍后会继续查询。') : t('正在转写，可以关闭此窗口，稍后回来查看。'));
                        timer = setTimeout(show, 6000); return;
                    }
                    const config = await refresh('prepare');
                    if (!current()) return dialog.close();
                    if (!config.backend) {
                        note(t('请先在语音设置添加录音文件转写模型。'));
                        footer.append(button(t('打开语音设置'), () => { dialog.close(); this.openSettings(); }));
                        return;
                    }
                    note(result.state === 'failed' ? t('转写失败，可以手动重新提交。') : t('转写准备就绪。'));
                    contents.append(node('p', 'pi-audio-transcript-note', t('将录音发送至 {0}（{1}）。', config.backend, config.destination)));
                    const start = button(t('开始转写'), async () => {
                        if (!current()) return;
                        start.disabled = true;
                        try {
                            setState(await this.api(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...scope, ...config, confirmed: true }) }));
                            await show();
                        } catch (error) {
                            if (!current()) return;
                            note(error.message);
                            footer.append(button(t('查询状态'), show));
                        }
                    });
                    footer.append(start);
                } catch (error) {
                    if (!current()) return;
                    note(error.message);
                    footer.append(button(t('查询状态'), show));
                }
            };
            note(t('正在查询…'));
            await show();
        }
    }
    globalThis.PiAudioTranscripts = PiAudioTranscripts;
})();
