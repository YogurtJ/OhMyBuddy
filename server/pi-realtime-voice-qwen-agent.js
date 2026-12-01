'use strict';

const { randomUUID } = require('node:crypto');
const { AgentVoicePlayout, AGENT_VOICE_PLAYOUT_INSTRUCTIONS } = require('./pi-realtime-voice-playout');
const { VoiceEchoGuard } = require('./pi-realtime-voice-echo');
const { playbackAction, spokenReceipt } = require('./pi-realtime-voice-commands');
const MAX_TEXT_CHARS = 8000;
const FINAL_WAIT_MS = 15000;
const PREVIEW_CHARS = 480;
const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 200 && !/[\r\n\0]/.test(id);
const validText = text => typeof text === 'string' && text.length <= MAX_TEXT_CHARS && !!text.trim() && !text.includes('\0');
const deadline = (ms, callback) => { const timer = setTimeout(callback, ms); timer.unref?.(); return timer; };
const conflict = message => { throw Object.assign(new Error(message), { statusCode: 409 }); };

function qwenAgentSessionFields() {
    return {
        modalities: ['text'],
        instructions: AGENT_VOICE_PLAYOUT_INSTRUCTIONS,
        // The Token Plan session starts with fun-asr enabled. An empty override disables it.
        enable_search: false
    };
}

// Only whole, unambiguous controls are interpreted locally. Everything else,
// including questions ABOUT tasks or statuses, goes to Pi with its exact wording.
function voiceAction(text) {
    const phrase = text.trim().replace(/[。？！.!?]+$/, '').trim();
    if (/^(?:嗯+[哼嗯]*|呃+|唔+|哦+|咳+|uh|um|hmm)$/iu.test(phrase)) return 'backchannel';
    const playback = playbackAction(phrase);
    if (playback) return playback;
    const normalized = phrase.replace(/^(?:(?:请问|麻烦|请|你|帮我|给我|现在)\s*)+/u, '');
    const inquiry = normalized.replace(/^(?:查询|查查|看看|(?:查|看|问)(?:一?下)?)\s*/u, '');
    if (/^(?:(?:当前|现在|后台|这个|这项|我的|刚才的|之前的|那个|一下|任务|工作|的)\s*)*(?:状态|进度)(?:怎么样了?|如何|是什么|到哪了)?[啊呢吧吗]?$/u.test(inquiry)
        || /^(?:做到哪了|到哪一步了|完成了吗|做好了吗|进展怎么样了?)$/u.test(normalized)
        || /^(?:(?:what(?:'s| is)|check)\s+(?:(?:the|current|task)\s+)*)?(?:status|progress)$/iu.test(phrase)) return 'status';
    if (/^(?:做完(?:之后|以后|后)?再|完成(?:当前任务)?(?:之后|以后|后)再|下一步再|排入(?:后续)?队列|queue (?:this|a follow-up)\b)/iu.test(phrase)) return 'follow_up';
    return 'submit'; // Bridge interprets explicit stop and selects prompt vs steer against the bound run.
}

class RealtimeVoiceAgent {
    constructor({ bridge, turnDetection, reviewTranscript, send, onNarration, localNarration, onFloor, onInput, onReview, onBoundary, onEcho, trace, openai = false }) {
        this.bridge = bridge;
        this.openai = openai;
        this.onFloor = onFloor;
        this.onInput = onInput;
        this.manual = ['push_to_talk', 'hold_to_talk'].includes(turnDetection);
        this.reviewTranscript = reviewTranscript === true;
        this.onReview = onReview;
        this.onBoundary = onBoundary;
        this.onEcho = onEcho;
        this.send = send;
        this.turns = new Map(); // ordered, bounded unsubmitted user turns
        this.seen = new Set(); // never evict IDs into eligibility for a second dispatch
        this.echo = new VoiceEchoGuard();
        this.manualStartMs = 0;
        this.playout = new AgentVoicePlayout({ send, openai, trace: event => {
            this.trackReading(event);
            trace?.(event);
        }, onPrepared: (delivery, reason) => {
            const slot = this.playedPassage;
            if (!slot || slot.passageId !== delivery.afterPassage || slot.answerRevision !== delivery.answerRevision) return;
            slot.prepared = { delivery, reason };
            this.continueReading();
        }, onNarration: (delivery, frames) => {
            for (const delta of frames) this.echo.output(delivery, { type: 'response.audio.delta', delta });
            onNarration?.(delivery, frames);
        }, localNarration: delivery => {
            if (!localNarration || !bridge.continuousReading || delivery.answerRevision !== bridge.answerRevision) return false;
            this.echo.remember(delivery); // Only an actual browser capture tag activates this reference.
            localNarration(delivery);
            return true;
        }, notice: ({ type, text, reason }) => {
            if (reason !== 'interrupted') this.notice(`语音播报未完成，文字回执：${text}`);
            else if (type === 'result') this.notice('播报已打断。想再听当前段落，可以说“重听结果”。');
        } });
    }

    // At most one locally audible passage can advance this answer. Provider completion
    // arms it; the browser's matching playout receipt consumes it.
    trackReading({ stage, answerRevision, passageId }) {
        if (!this.bridge.continuousReading || answerRevision !== this.bridge.answerRevision) return;
        if (stage === 'queued') this.playedPassage = null;
        if (stage !== 'stream_done' && stage !== 'local_voice') return;
        const cursor = this.bridge.lastAnswer?.cursor();
        if (!cursor || cursor.index >= cursor.total) return;
        const slot = this.playedPassage = { answerRevision, passageId, index: cursor.index };
        const text = this.bridge.lastAnswer.peekNext?.();
        if (text && !this.turns.size && !this.review && !this.commit && !this.heldTarget) {
            // Prepare one successor while the speaker plays. Its PCM, echo reference and
            // reading cursor become visible only after the predecessor's playout receipt.
            slot.preparing = true;
            this.playout.enqueue({ type: 'result', text, answerRevision, afterPassage: passageId });
        }
    }
    played({ answerRevision, passageId }) {
        const slot = this.playedPassage;
        if (!slot || slot.confirmed || slot.answerRevision !== answerRevision || slot.passageId !== passageId) return { accepted: false };
        slot.confirmed = true;
        this.continueReading();
        return { accepted: true };
    }
    continueReading() {
        const slot = this.playedPassage;
        if (!slot?.confirmed || slot.preparing && !slot.prepared || this.turns.size || this.heldTarget || this.commit || this.review) return;
        this.playedPassage = null;
        if (this.closed || this.bridge.closed || !this.bridge.current() || slot.answerRevision !== this.bridge.answerRevision
            || slot.index !== this.bridge.lastAnswer?.cursor().index) return;
        const next = this.bridge.nextFromCard({ answerRevision: slot.answerRevision, expectedIndex: slot.index, operationId: 'played-' + slot.passageId });
        if (next.duplicate) return;
        if (slot.prepared) this.playout.deliver(slot.prepared.delivery, slot.prepared.reason);
        else this.playout.replacePendingResult(slot.answerRevision, next.text, true);
    }
    cancelContinuation() {
        this.playedPassage = null;
        this.playout.dropAutomatic();
    }
    notice(text) { if (!this.closed) this.bridge.notice?.(text); }
    start() {
        this.unsubscribe = this.bridge.subscribe(update => {
            if (this.closed) return;
            if (update.type === 'result') {
                this.cancelContinuation();
                clearTimeout(this.ackTimer);
                this.playout.dropTransient();
                if (this.inflight) this.inflight.hasResult = true;
            }
            if (update.type === 'progress') return; // Automatic progress is already visible in the call log.
            if (update.type === 'attention' && update.text === 'Agent 需要你在原聊天中回答或确认。') {
                this.playout.enqueue({ ...update, text: '有个地方想和你确认一下，点开聊天就能看到。' });
            } else this.playout.enqueue(update);
        });
    }
    dispose() {
        this.closed = true;
        this.playedPassage = null;
        clearTimeout(this.ackTimer);
        this.unsubscribe?.();
        this.clearTurns();
        this.playout.dispose();
        this.echo.clear();
        this.seen.clear();
    }
    // This call-local projection has no path back to dispatch. The receipt carries the full original.
    preview(turn, stage, text = '') {
        if (this.closed || !this.onInput || !turn) return;
        if (stage === 'clear' && !turn.previewStage && !turn.complete) return;
        const excerpt = text.length > PREVIEW_CHARS ? text.slice(0, PREVIEW_CHARS - 1) + '…' : text;
        if (stage === turn.previewStage && excerpt === turn.previewText) return;
        turn.previewStage = stage;
        turn.previewText = excerpt;
        this.onInput({ turnId: turn.targetId, stage, ...(excerpt ? { text: excerpt } : {}) });
    }
    clearTurns() {
        this.closeReview();
        this.heldTarget = null;
        for (const turn of this.turns.values()) {
            clearTimeout(turn.timer); clearTimeout(turn.waitNotice); clearTimeout(turn.floorTimer);
            this.preview(turn, 'clear');
        }
        this.turns.clear();
        clearTimeout(this.commit?.timer);
        this.commit = null;
    }
    pauseInput() {
        this.inputPaused = true;
        this.clearTurns();
        this.playout.setUserBusy(false);
        this.onFloor?.('resume');
    }
    interrupt() { clearTimeout(this.ackTimer); this.cancelContinuation(); this.echo.interrupted(); this.playout.quiet(); }
    onError(event) { this.playout.onError(event); }

    openTurn(id, targetId = id, soft = false, echo) {
        if (this.inputPaused || this.seen.has(id) || !validId(id)) return null;
        if (this.seen.size >= 8192 || this.turns.size >= 12) {
            this.pauseInput();
            this.notice('同时等待的语音过多，已暂停语音输入。请查看原线程，重新通话后继续。');
            return null;
        }
        this.seen.add(id);
        const turn = { id, targetId, soft, echo, openedAt: Date.now() };
        turn.timer = deadline(10 * 60000, () => this.rejectTurn(turn, '长段发言仍未收到结束标记，请分段重说。'));
        if (targetId === id) this.bridge.beginTurn(id, { conversational: !this.manual && !this.reviewTranscript });
        this.turns.set(id, turn);
        this.playout.setUserBusy(true, !soft && !echo?.overlap);
        if (soft) {
            this.onFloor?.('duck');
            // VAD stop can include ~700 ms of trailing silence after a short word.
            turn.floorTimer = deadline(1400, () => {
                if (turn.echo) this.echo.cover(turn.echo);
                if (!turn.echo?.overlap) { turn.floorTaken = true; this.takeFloor(); }
            });
        }
        return turn;
    }
    takeFloor() {
        this.cancelContinuation();
        this.echo.interrupted();
        this.onFloor?.('interrupt');
        this.playout.interrupt();
    }
    waitForEvidence(turn) {
        if (turn.waitNotice) return;
        clearTimeout(turn.timer);
        turn.waitNotice = deadline(3000, () => this.notice('正在核对本轮语音和最终转录。'));
        const speechMs = Math.max(turn.audioMs || 0, Date.now() - turn.openedAt);
        const waitMs = Math.max(FINAL_WAIT_MS, Math.min(60000, speechMs / 2));
        turn.timer = deadline(waitMs, () => {
            if (this.turns.has(turn.id)) this.rejectTurn(turn, turn.complete && turn.text
                ? '此轮发言等待投递超时，未提交。请核对原线程再继续。'
                : '未收到完整转录或有效的结束标记，本轮未提交。请再说一次或在原线程输入。');
        });
    }
    finishBoundary(turn, endMs) {
        if (!turn || turn.complete) return;
        clearTimeout(turn.floorTimer);
        turn.complete = true;
        if (turn.echo) {
            this.echo.cover(turn.echo, endMs);
            turn.audioMs = Math.max(turn.audioMs || 0, this.echo.position(endMs) - turn.echo.start);
        }
        this.onBoundary?.(turn.targetId);
        if (!turn.text && !turn.echo?.overlap) this.preview(turn, 'waiting', turn.previewText);
        this.waitForEvidence(turn);
        this.drain();
    }
    rejectTurn(turn, message) {
        if (!turn) return;
        clearTimeout(turn.timer); clearTimeout(turn.waitNotice); clearTimeout(turn.floorTimer);
        this.turns.delete(turn.id);
        this.preview(turn, 'clear');
        if (message) this.notice(message);
        this.drain();
    }
    askToRepeat(turn) {
        this.onEcho?.('unclear', turn.targetId);
        if (!this.askedToRepeat) {
            this.askedToRepeat = true;
            const cue = /\p{Script=Han}/u.test(turn.text) ? '刚才没听清，能再说一遍吗？' : 'I missed that. Could you say it again?';
            this.notice(cue);
            if (turn.echo.near) {
                this.playout.supersedeAnswer();
                this.takeFloor();
                this.playout.enqueue({ type: 'receipt', text: cue, transient: true });
            }
        }
        this.rejectTurn(turn);
    }
    drain() {
        if (this.closed) return;
        const first = this.turns.values().next().value;
        this.playout.setUserBusy(Boolean(first || this.commit || this.heldTarget), false);
        if (!first && !this.commit && !this.heldTarget) {
            this.onFloor?.('resume');
            this.continueReading();
        }
        if (!first?.complete || !first.text) return;
        const match = first.reviewed ? 'distinct' : this.echo.classify(first.echo, first.text);
        const action = voiceAction(first.text);
        const reading = action === 'repeat' || action === 'next_passage';
        // A listener can intentionally say the very playback command the narrator just quoted.
        const localControl = first.echo?.near && !first.echo.silent && (reading || action === 'quiet');
        if (match === 'echo' && !localControl) {
            this.onEcho?.('ignored', first.targetId);
            this.rejectTurn(first);
            return;
        }
        const readOnly = reading || ['status', 'quiet', 'choose_playback', 'backchannel'].includes(action);
        const unclear = !first.reviewed && first.echo?.overlap && (match === 'mixed' || (!first.echo.near && !readOnly));
        if (unclear && !this.reviewTranscript) return this.askToRepeat(first);
        if (this.inflight && !readOnly) return;
        clearTimeout(first.timer); clearTimeout(first.waitNotice);
        this.turns.delete(first.id);
        if (this.reviewTranscript && !first.reviewed && (!readOnly || unclear)) {
            if (this.review) {
                this.preview(first, 'clear');
                this.notice('先确认或丢弃上一条转写，再说下一条。');
            } else {
                const reviewId = randomUUID();
                const reason = unclear ? 'overlap' : 'requested';
                if (unclear) this.onEcho?.('review', first.targetId);
                this.review = { turn: first, reviewId, reason, timer: deadline(180000, () => this.closeReview('expired')) };
                this.onReview?.({ stage: 'ready', turnId: first.targetId, reviewId, text: first.text, ...(unclear ? { reason } : {}) });
            }
            return this.drain();
        }
        if (!readOnly) {
            this.inflight = first;
            this.askedToRepeat = false;
            clearTimeout(this.ackTimer);
            this.playout.supersedeAnswer();
        }
        void this.dispatch(first, action).finally(() => {
            if (this.inflight === first) this.inflight = null;
            this.drain();
        });
        // Admission is asynchronous. Only unfinished user audio should hold the
        // speaker; an outstanding Pi request must not block a settled answer.
        if (!reading) this.playout.setUserBusy(Boolean(this.turns.size || this.commit || this.heldTarget), false);
    }
    closeReview(reason = 'discarded') {
        const review = this.review;
        if (!review) return;
        this.review = null;
        clearTimeout(review.timer);
        if (!this.closed) this.onReview?.({ stage: 'closed', turnId: review.turn.targetId, reviewId: review.reviewId, reason });
        if (reason !== 'confirmed') {
            this.preview(review.turn, 'clear');
            this.continueReading();
        }
    }
    decideReview({ turnId, reviewId, decision, text }) {
        const review = this.review;
        if (this.closed || this.inputPaused || !review || review.reviewId !== reviewId || review.turn.targetId !== turnId)
            conflict('这条转写已结束，请查看通话记录。');
        if (decision === 'discard') { this.closeReview(); return { discarded: true }; }
        if (decision !== 'confirm' || !validText(text)) conflict('请检查要发送的文字。');
        this.bridge.check?.();
        this.closeReview('confirmed');
        review.turn.text = text;
        review.turn.reviewed = true;
        // This utterance preceded any audio which arrived while the editor was open.
        this.turns = new Map([[review.turn.id, review.turn], ...this.turns]);
        this.drain();
        return { confirmed: true };
    }
    async dispatch(turn, action) {
        if (action === 'choose_playback') {
            this.preview(turn, 'clear');
            this.notice('想听哪一段？可以选择重听或读下一段。');
            return;
        }
        if (action === 'backchannel' || action === 'quiet') {
            this.preview(turn, 'clear');
            if (action === 'quiet') { this.takeFloor(); this.interrupt(); }
            return;
        }
        this.takeFloor();
        const reading = action === 'repeat' || action === 'next_passage';
        this.preview(turn, reading ? 'clear' : 'pending', turn.text);
        const pending = deadline(4000, () => this.notice('已识别完整发言，正在等待原线程的接纳回执。'));
        try {
            const receipt = await this.bridge.dispatch({ action, text: turn.text, turnId: turn.targetId });
            if (this.closed || receipt?.status === 'duplicate') return;
            // Fast workers may settle before the request's Promise resolves. Do not read
            // an acceptance acknowledgement after the answer has already been returned.
            if (receipt?.status !== 'accepted' || !turn.hasResult) {
                if (receipt.answerRevision) {
                    this.playout.replacePendingResult(receipt.answerRevision, receipt.message);
                } else if (receipt.status === 'accepted') {
                    clearTimeout(this.ackTimer);
                    this.ackTimer = deadline(650, () => {
                        if (Date.now() - (this.lastSpokenAck ?? -Infinity) < 12000) return;
                        this.lastSpokenAck = Date.now();
                        this.playout.enqueue({ type: 'receipt', text: spokenReceipt(receipt, action, turn.text), transient: true });
                    });
                } else {
                    this.playout.enqueue({ type: action === 'status' ? 'status' : 'receipt', text: spokenReceipt(receipt, action, turn.text), transient: receipt.status === 'queued' });
                }
            }
        } catch {
            this.notice('原线程未返回可核对的回执。请查看聊天记录，确认后再继续。');
        } finally {
            clearTimeout(pending);
            this.preview(turn, 'clear');
        }
    }

    sendText(text, respond) {
        if (!respond) return;
        const turn = this.openTurn(`text_${randomUUID()}`);
        if (!turn) conflict('语音输入已暂停，请在原线程输入。');
        turn.text = text;
        this.finishBoundary(turn);
    }
    beginHold(targetId) {
        if (this.inputPaused || this.heldTarget || this.commit || this.turns.size) conflict('正在等待本轮转录，请查看通话回执。');
        this.bridge.beginTurn(targetId);
        this.heldTarget = targetId;
        this.playout.setUserBusy(true);
        this.takeFloor();
    }
    cancelHold() { this.heldTarget = null; this.drain(); }
    commitAudio(heldTarget, audioMs) {
        if (!this.manual) return;
        if (this.inputPaused || this.commit || this.turns.size || (heldTarget && heldTarget !== this.heldTarget)) conflict('正在等待本轮转录，请查看通话回执。');
        const targetId = heldTarget || `manual_${randomUUID()}`;
        if (!heldTarget) this.bridge.beginTurn(targetId);
        this.heldTarget = null;
        this.playout.setUserBusy(true);
        const echo = heldTarget ? undefined : this.echo.begin(this.manualStartMs);
        if (echo) this.echo.cover(echo);
        this.manualStartMs = this.echo.inputMs;
        this.commit = { targetId, echo, audioMs, timer: deadline(FINAL_WAIT_MS, () => {
            // No safe correlation remains between future committed events and new audio.
            this.pauseInput();
            this.notice('语音服务未确认手动提交，已暂停输入。请重新通话。');
        }) };
        this.send({ type: 'input_audio_buffer.commit' });
    }

    onEvent(event) {
        if (this.closed) return;
        if (this.seen.size >= 8192 && !this.inputPaused) {
            this.pauseInput(); this.notice('已达到本次通话的输入项上限，请重新通话。');
        }
        const id = event.item_id;
        if (!this.inputPaused && validId(id)) {
            if (this.review?.turn.id === id && (event.type === 'conversation.item.deleted'
                || event.type === 'conversation.item.input_audio_transcription.failed'
                || (event.type === 'conversation.item.input_audio_transcription.completed' && (event.content_index ?? 0) === 0 && event.transcript !== this.review.turn.text))) this.closeReview('invalid');
            let turn = this.turns.get(id);
            switch (event.type) {
                case 'input_audio_buffer.speech_started':
                    if (!this.manual && !turn) this.openTurn(id, id, true, this.echo.begin(event.audio_start_ms));
                    break;
                case 'input_audio_buffer.speech_stopped':
                    if (this.manual) break;
                    if (event.reason) {
                        this.seen.add(id);
                        this.rejectTurn(turn);
                    } else {
                        const end = event.audio_end_ms;
                        const start = Number.isFinite(end) ? Math.max(0, end - 400) : undefined;
                        this.finishBoundary(turn || this.openTurn(id, id, false, this.echo.begin(start)), end);
                    }
                    break;
                case 'input_audio_buffer.committed':
                    if (this.manual && this.commit && !this.seen.has(id)) {
                        const { timer, targetId, echo, audioMs } = this.commit;
                        clearTimeout(timer); this.commit = null;
                        turn = this.openTurn(id, targetId, false, echo);
                        if (turn) {
                            turn.audioMs = audioMs;
                            // OpenAI transcribes committed audio without a response request.
                            if (!this.openai) this.send({ type: 'response.create', response: { modalities: ['text'] } });
                        }
                    } else if (!this.manual && !turn) turn = this.openTurn(id, id, false, this.echo.begin());
                    this.finishBoundary(turn);
                    break;
                case 'conversation.item.input_audio_transcription.delta': {
                    if (!turn || turn.text || (event.content_index != null && event.content_index !== 0)) break;
                    if (this.openai && typeof event.delta === 'string') {
                        turn.transcriptDelta = ((turn.transcriptDelta || '') + event.delta.slice(0, PREVIEW_CHARS + 1)).slice(0, PREVIEW_CHARS + 1);
                    }
                    const confirmed = this.openai ? (turn.transcriptDelta || '') : (typeof event.text === 'string' ? event.text : '');
                    const partial = confirmed.slice(0, MAX_TEXT_CHARS).trim();
                    const stash = typeof event.stash === 'string' ? event.stash : '';
                    const visible = confirmed.slice(0, PREVIEW_CHARS + 1) + stash.slice(0, PREVIEW_CHARS + 1);
                    if (turn.echo && !turn.complete) this.echo.cover(turn.echo);
                    const match = this.echo.classify(turn.echo, visible);
                    if (turn.echo?.overlap && (match !== 'distinct' || !turn.echo.near)) {
                        clearTimeout(turn.floorTimer); turn.floorTimer = null;
                        if (match === 'echo' && !turn.echoResumed && !turn.floorTaken && this.turns.size === 1) {
                            turn.echoResumed = true; this.onFloor?.('resume');
                        }
                        break;
                    }
                    if (visible.trim() && !visible.includes('\0')) this.preview(turn, turn.complete ? 'waiting' : 'partial', visible);
                    if (turn.soft && !turn.complete && !turn.floorTaken && partial) {
                        if (voiceAction(partial) === 'backchannel') {
                            // ASR already identified an acknowledgement. Trailing VAD silence must not cut the answer.
                            clearTimeout(turn.floorTimer); turn.floorTimer = null;
                        } else if (partial.length >= 3 || playbackAction(partial)) {
                            clearTimeout(turn.floorTimer); turn.floorTimer = null;
                            turn.floorTaken = true; this.takeFloor();
                        }
                    }
                    break;
                }
                case 'conversation.item.input_audio_transcription.completed':
                    if (event.content_index != null && event.content_index !== 0) break;
                    if (!turn) {
                        if (!this.seen.has(id)) {
                            this.seen.add(id);
                            this.notice('转录没有对应的输入话轮，未提交。请再说一次。');
                        }
                        break;
                    }
                    if (!validText(event.transcript)) this.rejectTurn(turn, '未获得可提交的完整文字，请再说一次。');
                    else if (turn.text && turn.text !== event.transcript) this.rejectTurn(turn, '转录结果不一致，未提交。请再说一次。');
                    else {
                        turn.text = event.transcript;
                        if (!playbackAction(turn.text) && this.echo.classify(turn.echo, turn.text) !== 'echo') this.preview(turn, 'final', turn.text);
                        this.waitForEvidence(turn);
                        this.drain();
                    }
                    break;
                case 'conversation.item.input_audio_transcription.failed':
                case 'conversation.item.deleted':
                    this.rejectTurn(turn, '这段语音转录失败，未提交。请重新说明。');
                    break;
            }
        }
        this.playout.onEvent(event);
    }
}
module.exports = { RealtimeVoiceAgent, QwenRealtimeVoiceAgent: RealtimeVoiceAgent, qwenAgentSessionFields, MAX_TEXT_CHARS };
