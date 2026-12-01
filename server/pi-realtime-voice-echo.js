'use strict';

// Keep references only to audio whose output item was verified for this call.
// Browser capture tags travel in the PCM queue. Older clients use the PCM duration estimate.
const { performance } = require('node:perf_hooks');
const TAIL_MS = 1600;
const MAX_REF = 32;
const MAX_QUEUE_MS = 75000;
const MAX_SPANS = 512;
const normalize = value => typeof value === 'string' ? value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') : '';
const distinctPrefix = /^(?:不对|不要|不是|不行|别|等一下|等等|先停|改成|actually|instead|no\b)/iu;

// Three-character anchors tolerate ASR substitutions (including mixed Chinese/English).
// Fuzzy matches must stay local to one passage. Novel ends are left for review.
function compare(query, source) {
    if (!query || !source) return 'distinct';
    if (source === query || (query.length >= 2 && source.includes(query))) return 'echo';
    if (query.length < 4) return 'distinct';
    let first = -1, last = -1, covered = 0, longest = 0, run = 0;
    let previousQuery = -2, previousSource = -2;
    for (let i = 0; i + 3 <= query.length; i++) {
        const gram = query.slice(i, i + 3);
        const adjacent = i === previousQuery + 1 && source.startsWith(gram, previousSource + 1);
        const at = adjacent ? previousSource + 1 : source.indexOf(gram, Math.max(0, previousSource + 1));
        if (at >= 0 && previousSource >= 0 && at - previousSource > i - previousQuery + 10) continue;
        if (at < 0) continue;
        if (first < 0) first = i;
        run = adjacent ? run + 1 : 3;
        longest = Math.max(longest, run);
        covered += i + 3 - Math.max(i, last + 1);
        last = i + 2;
        previousQuery = i; previousSource = at;
    }
    if (longest < 4) return 'distinct';
    const tail = query.length - last - 1;
    if (query.length >= 7 && longest >= 5 && covered / query.length >= .70 && first <= 2 && tail <= 2
        && !(first > 0 && distinctPrefix.test(query))) return 'similar';
    return longest >= 6 || covered >= 5 && covered / query.length >= .45 ? 'mixed' : 'distinct';
}

function voiced(pcm) {
    let energy = 0, count = 0;
    for (let offset = 0; offset + 1 < pcm.length; offset += 16) {
        const sample = pcm.readInt16LE(offset); energy += sample * sample; count++;
    }
    return count > 0 && energy > count * 120 ** 2;
}

class VoiceEchoGuard {
    constructor(now = () => performance.now()) {
        this.now = now;
        this.refs = new Map();
        this.spans = [];
        this.inputMs = this.outputUntil = 0;
    }
    remember(delivery, from = Infinity) {
        const ref = { id: delivery.passageId, from, until: -Infinity, source: normalize(delivery.text), spoken: normalize(delivery.echoTranscript) };
        if (this.refs.size >= MAX_REF) this.refs.delete(this.refs.keys().next().value);
        this.refs.set(ref.id, ref);
        return ref;
    }
    output(delivery, event) {
        if (event.type === 'response.audio_transcript.delta' || event.type === 'response.audio_transcript.done') {
            const text = event.type.endsWith('.done') ? event.transcript : (delivery.echoTranscript || '') + String(event.delta || '').slice(0, 1600);
            delivery.echoTranscript = typeof text === 'string' ? text.slice(0, 1600) : '';
            const ref = this.refs.get(delivery.passageId);
            if (ref) ref.spoken = normalize(delivery.echoTranscript);
            return;
        }
        if (event.type !== 'response.audio.delta' || typeof event.delta !== 'string' || !event.delta) return;
        const now = this.now();
        const ref = this.refs.get(delivery.passageId) || this.remember(delivery, Math.max(now, this.outputUntil));
        const bytes = Buffer.byteLength(event.delta, 'base64');
        this.outputUntil = Math.min(now + MAX_QUEUE_MS, Math.max(now, this.outputUntil) + bytes / 48);
        ref.until = this.outputUntil + TAIL_MS;
    }
    mic(pcm, passageId, nearVoice) {
        const start = this.inputMs;
        this.inputMs += pcm.length / 32;
        let tag = Number.isSafeInteger(passageId) && passageId >= 0 ? passageId : null;
        if (tag == null) {
            tag = 0;
            const now = this.now();
            for (const ref of this.refs.values()) if (ref.from <= now && now <= ref.until) tag = ref.id;
        }
        const speech = this.refs.size > 0 && (tag === 0 || tag > 0 && nearVoice === true) && voiced(pcm);
        const silent = tag > 0 && !speech && pcm.every(byte => byte === 0);
        const last = this.spans.at(-1);
        if (last && last.tag === tag && last.speech === speech && last.silent === silent) last.end = this.inputMs;
        else {
            if (this.spans.length >= MAX_SPANS) this.spans.shift();
            this.spans.push({ start, end: this.inputMs, tag, speech, silent });
        }
    }
    position(ms) {
        return Number.isFinite(ms) && ms >= (this.spans[0]?.start ?? 0) && ms <= this.inputMs ? ms : this.inputMs;
    }
    begin(startMs) {
        const known = Number.isFinite(startMs) && startMs >= (this.spans[0]?.start ?? 0) && startMs <= this.inputMs;
        const start = known ? startMs : Math.max(0, this.inputMs - 400);
        const turn = { start, refs: [], overlap: false, incomplete: false };
        // VAD start timestamps can include a short prefix before articulation.
        this.cover(turn, Math.min(this.inputMs, start + 400));
        return turn;
    }
    // Account for speech that began just before playback, and ASR delivered after the speaker stopped.
    cover(turn, endMs) {
        const end = Math.max(turn.start, this.position(endMs));
        let cleanMs = 0, nearMs = 0, silentMs = 0, observed = false;
        const refs = new Set(turn.refs);
        const remember = id => {
            const ref = this.refs.get(id);
            if (ref) refs.add(ref);
            else turn.incomplete = true;
        };
        let firstTagged = -1;
        for (const span of this.spans) {
            const duration = Math.min(end, span.end) - Math.max(turn.start, span.start);
            if (duration <= 0) continue;
            observed = true;
            if (span.silent) silentMs += duration;
            if (span.tag > 0) {
                if (firstTagged < 0) firstTagged = Math.max(turn.start, span.start);
                turn.overlap = true;
                remember(span.tag);
                cleanMs = 0;
                if (span.speech) nearMs += duration;
            } else if (span.speech) cleanMs += duration;
        }
        // The microphone may still hear the last passage when the next one has just started.
        if (firstTagged >= 0) for (let i = this.spans.length - 1; i >= 0; i--) {
            const span = this.spans[i];
            if (span.end > turn.start) continue;
            if (!span.tag || span.end <= firstTagged - TAIL_MS) break;
            remember(span.tag);
        }
        if (!observed) {
            const now = this.now();
            for (const ref of this.refs.values()) if (ref.from <= now && now <= ref.until) refs.add(ref);
        }
        turn.incomplete ||= refs.size > 4;
        turn.refs = [...refs].slice(-4);
        turn.overlap ||= refs.size > 0;
        turn.near = nearMs >= 160 || cleanMs >= 160;
        turn.silent = silentMs >= 80 && silentMs >= end - turn.start - .01;
    }
    classify(turn, text) {
        if (!turn?.overlap) return 'distinct';
        if (turn.silent) return 'echo';
        if (!turn.refs.length) return 'mixed';
        const query = normalize(text);
        if (query.length > 2000) return 'mixed';
        let decision = turn.incomplete ? 'mixed' : 'distinct';
        for (const ref of turn.refs) {
            for (const source of [ref.source, ref.spoken]) {
                const match = compare(query, source);
                if (match === 'echo' || (match === 'similar' && !turn.near)) return 'echo';
                if (match === 'mixed' || match === 'similar') decision = 'mixed';
            }
        }
        return decision;
    }
    interrupted() {
        this.outputUntil = this.now();
        for (const ref of this.refs.values()) ref.until = Math.min(ref.until, this.outputUntil + TAIL_MS);
    }
    clear() { this.refs.clear(); this.spans.length = 0; this.inputMs = this.outputUntil = 0; }
}
module.exports = { VoiceEchoGuard };
