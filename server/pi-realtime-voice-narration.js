'use strict';

// Qwen can generate different words even on a response linked to our assistant item.
// Keep the audio private until its own final audio transcript agrees with the script.
const MAX_PCM_BYTES = 75 * 24000 * 2;
const MAX_FRAMES = 4096;
const MAX_TRANSCRIPT = 4000;
function spokenKey(text) {
    if (typeof text !== 'string' || text.length > MAX_TRANSCRIPT) return '';
    return text.normalize('NFKC').toLowerCase().replace(/乘以|乘/gu, '×').replace(/等于/gu, '=')
        .replace(/[\s，,。！？!?、；;：“”‘’「」『』"`]/gu, '').replace(/[.:](?!\d)/gu, '');
}

class VoiceNarration {
    constructor(script) {
        this.expected = spokenKey(script);
        this.frames = [];
        this.ids = new Map();
        this.bytes = 0;
    }
    transcript(text) {
        if (!this.expected || spokenKey(text) !== this.expected) this.failure = 'wrong_narration';
        else this.matched = true;
    }
    observe(event) {
        if (this.failure) return;
        if (event.type === 'response.audio_transcript.done') {
            this.transcript(event.transcript);
            return;
        }
        if (event.type !== 'response.audio.delta') return;
        const id = event.event_id;
        if (typeof id === 'string' && id.length <= 200) {
            if (this.ids.has(id)) {
                if (this.ids.get(id) !== event.delta) this.failure = 'wrong_narration';
                return;
            }
            this.ids.set(id, event.delta);
        }
        const audio = event.delta;
        if (typeof audio !== 'string' || !audio || audio.length % 4 || audio.length > Math.ceil((MAX_PCM_BYTES - this.bytes) / 3) * 4
            || this.frames.length >= MAX_FRAMES) { this.failure = 'narration_budget'; return; }
        const pcm = Buffer.from(audio, 'base64');
        if (!pcm.length || pcm.length % 2 || this.bytes + pcm.length > MAX_PCM_BYTES || pcm.toString('base64') !== audio) {
            this.failure = 'invalid_audio'; return;
        }
        this.bytes += pcm.length;
        this.frames.push(audio);
    }
    finish(response, itemId) {
        const output = response.output;
        if (Array.isArray(output) && output.length) {
            const item = output[0];
            if (output.length !== 1 || item?.id !== itemId || item.role !== 'assistant' || item.type !== 'message') return 'unexpected_output';
            const audio = (Array.isArray(item.content) ? item.content : []).filter(part => ['audio', 'output_audio'].includes(part?.type));
            if (audio.length > 1) return 'unexpected_output';
            if (audio[0]?.transcript != null) this.transcript(audio[0].transcript);
        }
        return this.failure || (!this.frames.length ? 'no_audio' : !this.matched ? 'unverified_narration' : null);
    }
}
module.exports = { VoiceNarration };
