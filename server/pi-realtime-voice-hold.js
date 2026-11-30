'use strict';

// A press owns a short, bounded PCM buffer. Only its matching release can feed
// it to the provider. A cancelled press never enters the provider input buffer.
const MAX_BYTES = 75 * 16000 * 2;
const fail = message => { throw Object.assign(new Error(message), { statusCode: 409 }); };
class VoiceHoldBuffer {
    constructor() { this.sequence = 0; }
    begin(sequence) {
        if (this.current || !Number.isSafeInteger(sequence) || sequence <= this.sequence) fail('发言已变化，请重新按住说话。');
        this.sequence = sequence;
        this.current = { sequence, targetId: `hold_${sequence}`, chunks: [], bytes: 0 };
        return this.current.targetId;
    }
    check(sequence) {
        if (!this.current || this.current.sequence !== sequence) fail('发言已结束。');
        return this.current;
    }
    append(sequence, audio) {
        const hold = this.check(sequence);
        const pcm = Buffer.from(audio, 'base64');
        if (hold.bytes + pcm.length > MAX_BYTES || hold.chunks.length >= 6000) fail('本次按住发言过长，请分段重说。');
        hold.chunks.push(pcm);
        hold.bytes += pcm.length;
    }
    take(sequence) {
        const hold = this.check(sequence);
        this.current = null;
        return hold;
    }
    clear() { this.current = null; }
}
module.exports = { VoiceHoldBuffer };
