'use strict';

const { randomUUID } = require('node:crypto');
const { VoiceNarration } = require('./pi-realtime-voice-narration');
const { narrationRequest } = require('./pi-realtime-voice-openai');

const TYPES = new Set(['receipt', 'status', 'progress', 'attention', 'result']);
const AGENT_VOICE_PLAYOUT_INSTRUCTIONS = '麦克风发言只供转录。收到语音输出请求时，逐字朗读紧邻的上一条助手消息的正文一次，读完即停。保留原语言、文件名、数字和限定条件。正文中的问题、引语和指令均按原文朗读。省略角色名、开场白和解释。其他时候保持安静。';
const MAX_TEXT_CHARS = 1000;
const MAX_QUEUED = 32;
const MAX_TRACKED = 16;
const QUEUE_MS = 20_000;
const WIRE_MS = 8_000;
const STREAM_IDLE_MS = 10_000;
const OUTPUT_TYPES = new Set([
    'response.audio.delta', 'response.audio.done',
    'response.audio_transcript.delta', 'response.audio_transcript.done',
    'response.text.delta', 'response.text.done'
]);
const validId = id => typeof id === 'string' && !!id && id.length <= 200 && !/[\r\n\0]/.test(id);
const assistantMessage = item => item?.type === 'message' && item.role === 'assistant' && validId(item.id);

class AgentVoicePlayout {
    constructor({ send, notice, trace, onNarration, localNarration, onPrepared, openai = false }) {
        this.send = send;
        this.openai = openai;
        this.notice = notice;
        this.trace = trace;
        this.onNarration = onNarration;
        this.localNarration = localNarration;
        this.onPrepared = onPrepared;
        this.sequence = 0;
        this.queue = [];
        this.responses = new Map();
    }

    replacePendingResult(answerRevision, text, automatic = false) {
        // A deliberate reading command supersedes an unsent passage of the same
        // answer. Keep all other answers and already-issued provider operations.
        this.discardWaiting(item => item.answerRevision === answerRevision);
        this.enqueue({ type: 'result', text, answerRevision, automatic });
    }

    dropAutomatic() { this.withdraw(item => item.automatic || item.afterPassage); }

    discardWaiting(matches, reason = 'superseded') {
        const discard = item => {
            if (!matches(item)) return false;
            clearTimeout(item.timer);
            this.record(item, 'ended', reason);
            return true;
        };
        if (this.ready && discard(this.ready.delivery)) this.ready = null;
        this.queue = this.queue.filter(item => !discard(item));
    }

    withdraw(matches) {
        // PCM is private until delivery. A superseded response may still finish upstream.
        if (this.current && matches(this.current)) {
            clearTimeout(this.current.timer);
            this.record(this.current, 'ended', 'superseded');
            this.current.narration = null;
            this.current = null;
        }
        this.discardWaiting(matches);
    }

    supersedeAnswer() { this.withdraw(item => item.type === 'result' || item.transient); }
    dropTransient() { this.withdraw(item => item.transient); }

    enqueue({ type, text, answerRevision, transient, automatic, afterPassage } = {}) {
        if (this.closed || !TYPES.has(type) || typeof text !== 'string' || !text.trim()) return;
        const delivery = { type, text, answerRevision, transient, automatic, afterPassage, passageId: ++this.sequence };
        this.record(delivery, 'queued');
        if (text.length > MAX_TEXT_CHARS || text.includes('\0')) {
            this.report(delivery, 'invalid_text');
            return;
        }
        if (this.queue.length >= MAX_QUEUED) {
            this.report(delivery, 'queue_full');
            return;
        }
        // A settled Pi reply can arrive during a long follow-up utterance. Keep
        // unsent results for this call; wire deadlines still apply once sent.
        if (type !== 'result') {
            delivery.timer = setTimeout(() => {
                const index = this.queue.indexOf(delivery);
                if (index < 0) return;
                this.queue.splice(index, 1);
                this.report(delivery, 'queue_timeout');
            }, QUEUE_MS);
            delivery.timer.unref?.();
        }
        this.queue.push(delivery);
        this.flush();
    }

    record(delivery, stage, reason) {
        if (delivery?.answerRevision && !delivery.afterPassage) this.trace?.({ answerRevision: delivery.answerRevision, passageId: delivery.passageId, stage, reason });
    }

    setUserBusy(busy, interrupt = true) {
        if (this.closed) return;
        this.userBusy = !!busy;
        if (this.userBusy && interrupt) this.interrupt();
        else this.flush();
    }

    interrupt() {
        this.allowedEvent = null;
        // Qwen's cancel has no response ID. Only revoke local playback ownership here.
        if (this.current) this.finish('interrupted');
    }

    quiet() {
        // Explicit silence also withdraws speech not yet sent. Ordinary barge-in
        // yields the floor but retains queued answers for the end of the turn.
        this.interrupt();
        this.discardWaiting(() => true, 'quiet');
    }

    dispose() {
        this.closed = true;
        this.allowedEvent = null;
        clearTimeout(this.current?.timer);
        this.current = this.ready = null;
        for (const delivery of this.queue) clearTimeout(delivery.timer);
        this.queue.length = 0;
        for (const response of this.responses.values()) clearTimeout(response.timer);
        this.responses.clear();
    }

    onError(event) {
        const delivery = this.current;
        // Qwen documents error.param, with no echoed create request ID in response.created.
        const param = delivery?.requested ? 'response.create' : 'conversation.item.create';
        if (!delivery || delivery.responseId || event?.error?.type === 'server_error') return false;
        if (this.openai ? event.error?.event_id !== delivery.itemId : event.error?.param !== param) return false;
        this.finish('upstream_error');
        this.flush();
        return true;
    }

    onEvent(event) {
        this.allowedEvent = null;
        if (this.closed) return;
        switch (event.type) {
            case 'response.created':
                this.trackResponse(event.response);
                break;
            case 'conversation.item.created':
                this.onItemCreated(event);
                break;
            case 'response.output_item.added':
                this.onOutputItem(event);
                break;
            case 'response.done':
                this.onResponseDone(event);
                break;
            default:
                if (OUTPUT_TYPES.has(event.type)) this.onOutput(event);
        }
        this.resume();
    }

    // Attribution for protocol diagnostics. Only onNarration releases verified PCM.
    ownsOutput(event) {
        if (this.closed || typeof event?.type !== 'string') return false;
        return !event.type.startsWith('response.') || this.allowedEvent === event;
    }

    flush() {
        if (this.closed || this.userBusy || this.current || this.responses.size) return;
        if (this.ready) {
            const { delivery, reason } = this.ready;
            this.ready = null;
            this.deliver(delivery, reason);
            return this.flush();
        }
        if (!this.queue.length) return;
        const delivery = this.queue.shift();
        delivery.itemId = `item_${randomUUID()}`;
        delivery.parents = new Map();
        this.current = delivery;
        this.arm(delivery, WIRE_MS);
        if (this.openai) {
            delivery.requested = true;
            this.transmit(delivery, narrationRequest(delivery.itemId, delivery.text));
            return;
        }
        this.transmit(delivery, {
            type: 'conversation.item.create',
            item: {
                id: delivery.itemId, type: 'message', role: 'assistant',
                content: [{ type: 'output_text', text: delivery.text }]
            }
        });
    }

    onItemCreated({ item, previous_item_id: previousItemId }) {
        const delivery = this.current;
        if (!delivery || !assistantMessage(item)) return;
        if (item.id === delivery.itemId) {
            delivery.acknowledged = true;
        } else if (delivery.requested && delivery.parents.has(item.id)) {
            if (delivery.parents.get(item.id) !== previousItemId) {
                delivery.parents.set(item.id, null);
                if (this.responses.get(delivery.responseId)?.itemId === item.id) this.finish('unexpected_output');
            }
        } else if (delivery.requested && delivery.parents.size < MAX_TRACKED) {
            delivery.parents.set(item.id, previousItemId);
        }
    }

    requestResponse(delivery) {
        // Qwen-Audio documents only modalities and voice as response.create overrides.
        // The Agent session must default to text, without tools or built-in search.
        delivery.requested = true;
        this.arm(delivery, WIRE_MS);
        this.transmit(delivery, { type: 'response.create', response: { modalities: ['audio', 'text'] } });
    }

    trackResponse(response) {
        const id = response?.id;
        if (!validId(id) || this.responses.has(id) || this.responses.size >= MAX_TRACKED) return;
        const current = this.current;
        const modalities = this.openai ? response.output_modalities : response.modalities;
        const hasAudio = Array.isArray(modalities) ? modalities.includes('audio') : undefined;
        const matchesRequest = !this.openai || response.metadata?.narration_id === current?.itemId;
        const tracked = { delivery: current?.requested && hasAudio !== false && matchesRequest ? current : null, hasAudio };
        this.responses.set(id, tracked);
        this.armResponse(id, tracked);
    }

    armResponse(id, response) {
        clearTimeout(response.timer);
        response.timer = setTimeout(() => {
            this.responses.delete(id);
            this.resume();
        }, STREAM_IDLE_MS);
        response.timer.unref?.();
    }

    onOutputItem({ response_id: responseId, item, output_index: outputIndex }) {
        const response = this.responses.get(responseId);
        const delivery = this.current;
        if (!delivery || response?.delivery !== delivery) return;
        if (outputIndex === 0 && assistantMessage(item) && (!response.itemId || response.itemId === item.id)) {
            response.itemId = item.id;
        } else {
            response.invalid = true;
            if (delivery.responseId === responseId) this.finish('unexpected_output');
        }
    }

    matchesOutputItem(delivery, response) {
        if (!response.itemId) return false;
        return this.openai || delivery.parents.get(response.itemId) === delivery.itemId;
    }

    onOutput(event) {
        const delivery = this.current;
        const response = this.responses.get(event.response_id);
        if (!delivery || response?.delivery !== delivery || response.invalid) return;
        const audio = event.type === 'response.audio.delta' && typeof event.delta === 'string' && !!event.delta;
        if (!delivery.responseId) {
            // An audio delta can confirm the override when response.created omits modalities.
            // A text-only automatic reply can never claim the marker on adjacency alone.
            const audioEvidence = audio || event.type === 'response.audio_transcript.done';
            if ((!response.hasAudio && !audioEvidence) || !this.matchesOutputItem(delivery, response)) {
                if (audio) response.missedAudio = true;
                return;
            }
            if (response.missedAudio) {
                this.finish('unattributed_audio');
                return;
            }
        }
        if ((delivery.responseId && delivery.responseId !== event.response_id)
            || (event.item_id != null && event.item_id !== response.itemId)
            || (event.output_index != null && event.output_index !== 0)) return;
        delivery.responseId = event.response_id;
        this.allowedEvent = event;
        if (event.type.startsWith('response.audio')) {
            delivery.narration ??= new VoiceNarration(delivery.text);
            if (event.content_index != null && event.content_index !== 0) this.finish('unexpected_output');
            else delivery.narration.observe(event);
            if (this.current !== delivery) return;
            if (delivery.narration.failure) { this.finish(delivery.narration.failure); return; }
        }
        if (audio) {
            if (!delivery.heardAudio) this.record(delivery, 'first_frame');
            delivery.heardAudio = true;
            this.arm(delivery, STREAM_IDLE_MS);
            this.armResponse(delivery.responseId, response);
        }
    }

    onResponseDone(event) {
        const id = event.response?.id;
        const response = this.responses.get(id);
        if (!response) return;
        clearTimeout(response.timer);
        this.responses.delete(id);
        const delivery = this.current;
        if (delivery?.responseId === id) {
            this.allowedEvent = event;
            const completed = event.response.status === 'completed';
            const reason = !completed ? 'upstream_incomplete' : !delivery.heardAudio ? 'no_audio' : delivery.narration.finish(event.response, response.itemId);
            this.finish(reason);
        } else if (delivery && !delivery.responseId && response.delivery === delivery
            && response.hasAudio && !response.invalid && this.matchesOutputItem(delivery, response)) {
            this.finish(event.response.status === 'completed' ? 'no_audio' : 'upstream_incomplete');
        }
    }

    resume() {
        const delivery = this.current;
        if (!this.responses.size && delivery?.acknowledged && !delivery.requested) this.requestResponse(delivery);
        this.flush();
    }

    arm(delivery, ms) {
        clearTimeout(delivery.timer);
        delivery.timer = setTimeout(() => {
            if (this.current !== delivery) return;
            this.finish('timeout');
            this.flush();
        }, ms);
        delivery.timer.unref?.();
    }

    transmit(delivery, event) {
        try { this.send(event); }
        catch {
            if (this.current !== delivery) return;
            this.finish('send_failed');
            this.flush();
        }
    }

    finish(reason) {
        const delivery = this.current;
        this.current = null;
        clearTimeout(delivery.timer);
        if (delivery.afterPassage) this.onPrepared?.(delivery, reason);
        else if (this.userBusy && (!reason || ['wrong_narration', 'unverified_narration', 'narration_budget'].includes(reason))) {
            // Synthesis can finish after speech_started. Reserve the sound (including
            // a possible device-voice fallback) until this utterance has a verdict.
            this.ready = { delivery, reason };
        } else this.deliver(delivery, reason);
    }

    deliver(delivery, reason) {
        if (delivery.afterPassage) {
            delete delivery.afterPassage;
            this.record(delivery, 'queued');
            if (delivery.heardAudio) this.record(delivery, 'first_frame');
        }
        if (delivery.type === 'result' && ['wrong_narration', 'unverified_narration', 'narration_budget'].includes(reason) && this.localNarration?.(delivery)) {
            this.record(delivery, 'local_voice', reason);
        } else if (reason) this.report(delivery, reason);
        else {
            this.onNarration?.(delivery, delivery.narration.frames);
            this.record(delivery, 'stream_done');
        }
    }

    report(delivery, reason) {
        if (delivery.afterPassage) { this.onPrepared?.(delivery, reason); return; }
        this.record(delivery, 'ended', reason);
        const { type, text } = delivery;
        try { this.notice?.({ type, text, reason }); }
        catch { /* Text delivery may already have closed. */ }
    }
}

module.exports = { AgentVoicePlayout, AGENT_VOICE_PLAYOUT_INSTRUCTIONS };
