(() => {
    // The reference is a second channel from the actual output gain, on the microphone clock.
    // Compare downsampled blocks at plausible acoustic/device delays; keep double-talk intact.
    class PiVoiceEchoFilter {
        constructor(sampleRate) {
            this.stride = Math.max(1, Math.round(sampleRate / 2000));
            this.maxDelay = Math.ceil(sampleRate / this.stride * .6);
            this.history = new Float32Array(4096);
            this.blocks = [];
            this.position = this.count = this.micSum = this.refSum = 0;
            this.mic = new Float32Array(Math.ceil(2048 / this.stride) + 1);
        }
        inspect(microphone, reference, playing = true, ducked = false) {
            if (!reference || reference.length !== microphone.length) return 'unknown';
            const first = this.position;
            const needed = Math.floor((this.count + microphone.length) / this.stride);
            if (needed > this.mic.length) this.mic = new Float32Array(needed);
            let size = 0, micEnergy = 0, refEnergy = 0;
            for (let i = 0; i < microphone.length; i++) {
                this.micSum += microphone[i]; this.refSum += reference[i];
                if (++this.count < this.stride) continue;
                const m = this.micSum / this.stride, r = this.refSum / this.stride;
                this.mic[size++] = m; this.history[this.position++ & 4095] = r;
                micEnergy += m * m; refEnergy += r * r;
                this.count = this.micSum = this.refSum = 0;
            }
            if (!size) return 'unknown';
            const rms = Math.sqrt(micEnergy / size);
            this.blocks.push({ end: this.position, rms: Math.sqrt(refEnergy / size) });
            while (this.blocks.length && this.blocks[0].end < first - this.maxDelay) this.blocks.shift();
            if (!playing || rms < .003 || size < 24) return 'unknown';
            let peak = 0, recent = 0;
            for (const block of this.blocks) {
                peak = Math.max(peak, block.rms);
                if (block.end > first - this.maxDelay / 2) recent = Math.max(recent, block.rms);
            }
            // Positive near-end evidence requires voice energy well above the recent speaker reference.
            const near = rms > Math.max(.012, peak * 3) || (ducked && rms > Math.max(.025, recent * 2));
            if (peak < .003) return near ? 'near' : 'unknown';
            const maxLag = Math.min(first, this.maxDelay);
            let previousDot = 0, previousEnergy = 0;
            for (let lag = 0; lag <= maxLag; lag++) {
                let dot = 0, energy = 0;
                for (let j = 0; j < size; j++) {
                    const r = this.history[(first - lag + j) & 4095];
                    dot += this.mic[j] * r; energy += r * r;
                }
                if (energy >= size * .000004 && dot * dot >= .65 * micEnergy * energy) {
                    let explained = dot * dot / energy;
                    // A fractional sample of delay lies between two adjacent taps.
                    if (previousEnergy > 0) {
                        let cross = 0;
                        for (let j = 0; j < size; j++) {
                            const index = first - lag + j;
                            cross += this.history[index & 4095] * this.history[(index + 1) & 4095];
                        }
                        const determinant = energy * previousEnergy - cross * cross;
                        if (determinant > 1e-6 * energy * previousEnergy) {
                            const a = (dot * previousEnergy - previousDot * cross) / determinant;
                            const b = (previousDot * energy - dot * cross) / determinant;
                            if (a * b >= 0) explained = a * dot + b * previousDot;
                        }
                    }
                    const residual = Math.sqrt(Math.max(0, micEnergy - explained) / size);
                    if (residual <= Math.max(.002, rms * .12)) return 'echo';
                }
                previousDot = dot; previousEnergy = energy;
            }
            return near ? 'near' : 'unknown';
        }
    }
    window.PiVoiceEchoFilter = PiVoiceEchoFilter;
})();
