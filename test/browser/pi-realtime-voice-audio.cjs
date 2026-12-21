const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PI_REALTIME_VOICE_URL || 'http://127.0.0.1:5199';

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true });
    try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route(`${base}/voice-audio-test`, route => route.fulfill({ contentType: 'text/html', body: '<script src="/pi-realtime-voice-echo.js"></script><script src="/pi-realtime-voice-turns.js"></script><script src="/pi-realtime-voice-devices.js"></script><script src="/pi-realtime-voice-measurements.js"></script><script src="/pi-realtime-voice-activity.js"></script><script src="/pi-realtime-voice.js"></script>' }));
        await page.goto(`${base}/voice-audio-test`);
        await page.evaluate(() => {
            window.makeVoice = () => {
                document.body.innerHTML = '<div class="pi-composer"><button id="pi-realtime-voice-button"></button></div><dialog id="pi-realtime-voice-dialog"></dialog>';
                const commands = [];
                const context = { connected: true, agent: { sessionId: 'voice-test', runtimeId: 'voice-runtime' } };
                const voice = new window.PiRealtimeVoice({ context: () => context });
                voice.enabled = voice.agentEnabled = true;
                voice.origin = context;
                voice.turnSelect.value = 'push_to_talk';
                voice.socket = { bufferedAmount: 0, readyState: WebSocket.OPEN, send: json => commands.push(JSON.parse(json)), close() { this.readyState = WebSocket.CLOSED; } };
                voice.setStatus('listening');
                const send = msg => voice.onSocketMessage(voice.epoch, JSON.stringify(msg));
                return { voice, commands, send, push: event => send({ type: 'gateway_realtime_voice', event }) };
            };
        });
        const playback = await page.evaluate(async () => {
            const { voice, commands, push } = window.makeVoice();
            const rate = 24000;
            const ctx = voice.audioCtx = new OfflineAudioContext(1, rate * 64, rate);
            voice.outputSampleRate = rate;
            voice.playbackBatch = new Float32Array(rate / 10);
            voice.playbackBatchSize = 0;
            const int16 = new Int16Array(rate / 100).fill(16384);
            const delta = btoa(String.fromCharCode(...new Uint8Array(int16.buffer)));
            const created = responseId => push({ type: 'response.created', responseId });
            const chunk = responseId => push({ type: 'response.audio.delta', responseId, delta });
            const done = responseId => push({ type: 'response.done', responseId, status: 'completed' });
            created('minute');
            for (let n = 0; n < 6000; n++) chunk('minute');
            done('minute');
            const minuteNodes = voice.activePlayNodes.size;
            const phaseWhilePlaying = voice.phase;
            const out = document.querySelector('#pi-realtime-voice-dialog .pi-rtv-media-notice');
            created('overflow');
            for (let n = 0; n < 1700; n++) chunk('overflow');
            const overflowNotice = out.textContent;
            const nodesAfterOverflow = voice.activePlayNodes.size;
            done('overflow');
            created('next');
            chunk('overflow');
            chunk('next');
            done('next');
            const signal = (await ctx.startRendering()).getChannelData(0);
            const start = rate * 0.02;
            const end = start + rate * 60.01;
            let incorrectSamples = 0;
            for (let i = start; i < end; i++) if (signal[i] !== 0.5) incorrectSamples++;
            return { minuteNodes, phaseWhilePlaying, nodesAfterOverflow, overflowNotice, incorrectSamples,
                head: signal[start - 1], tail: signal[end], noticesCleared: !out.textContent,
                callStillOpen: voice.isCallActive() && voice.socket.readyState === WebSocket.OPEN,
                commands: commands.map(command => command.type) };
        });
        assert.equal(playback.minuteNodes, 600, 'small chunks are coalesced into bounded Web Audio buffers');
        assert.equal(playback.phaseWhilePlaying, 'speaking', 'provider completion precedes playback completion');
        assert.equal(playback.nodesAfterOverflow, playback.minuteNodes, 'only the oversized reply was removed');
        assert.match(playback.overflowNotice, /已停止播放/);
        assert.equal(playback.incorrectSamples, 0, 'one minute of fast output and the next reply rendered without sample gaps');
        assert.equal(playback.head, 0);
        assert.equal(playback.tail, 0, 'late chunks from the oversized reply did not play');
        assert.equal(playback.noticesCleared, true);
        assert.equal(playback.callStillOpen, true);
        assert.deepEqual(playback.commands, [], 'playback overflow is local');

        const floorTrace = await page.evaluate(async () => {
            const { voice, push } = window.makeVoice();
            voice.agentCall = true;
            const ctx = voice.audioCtx = new OfflineAudioContext(1, 4800, 24000);
            voice.outputSampleRate = 24000;
            voice.playbackBatch = new Float32Array(240);
            voice.playbackBatchSize = 0;
            push({ type: 'response.created', responseId: 'answer', passageId: 8 });
            push({ type: 'response.audio.delta', responseId: 'answer', delta: btoa('a'.repeat(480)) });
            push({ type: 'agent.floor', action: 'duck' });
            push({ type: 'input_audio_buffer.speech_started' });
            const ducked = voice.playGain.gain.value;
            const kept = voice.activePlayNodes.size;
            push({ type: 'agent.floor', action: 'resume' });
            push({ type: 'response.done', responseId: 'answer', status: 'completed' });
            await ctx.startRendering();
            await new Promise(resolve => setTimeout(resolve, 25));
            return { ducked, kept, normal: voice.playGain.gain.value, trace: voice.traceRows.join(' ') };
        });
        assert.ok(floorTrace.ducked < 0.2 && floorTrace.kept === 1 && floorTrace.normal === 1);
        assert.match(floorTrace.trace, /P8  play_scheduled.*P8  play_ended/);

        const echoHandling = await page.evaluate(async () => {
            const rate = 48000, block = 2048, delay = 2649;
            const filter = new window.PiVoiceEchoFilter(rate);
            const wave = i => i < 0 ? 0 : .13 * Math.sin(i * .027 + .7 * Math.sin(i * .0009)) +
                .05 * Math.cos(i * .041 + Math.sin(i * .0003));
            const classified = [];
            for (let n = 0; n < 14; n++) {
                const ref = new Float32Array(block), mic = new Float32Array(block);
                for (let j = 0; j < block; j++) {
                    const at = n * block + j;
                    ref[j] = wave(at);
                    mic[j] = -.42 * wave(at - delay);
                    if (n >= 10) mic[j] += .22 * Math.sin(at * .119);
                }
                classified.push(filter.inspect(mic, ref, true, true));
            }

            const { voice, push, commands } = window.makeVoice();
            voice.agentCall = voice.echoTags = true;
            voice.turnSelect.value = 'smart_turn_v2';
            const ctx = voice.audioCtx = new OfflineAudioContext(1, 4800, rate);
            // Exercise the normal capture wiring with a synthetic mic source; the test drives paired input channels.
            ctx.createMediaStreamSource = () => ctx.createGain();
            voice.stream = { getTracks: () => [] };
            voice.setupMicCapture(voice.epoch);
            const id = { response: { passageId: 12 }, startAt: 0, endAt: .1 };
            const source = ctx.createBufferSource(); voice.activePlayNodes.set(source, id);
            const feed = (mic, output) => voice.processor.onaudioprocess({ inputBuffer: { numberOfChannels: 2, getChannelData: i => i === 0 ? mic : output } });
            const signal = Float32Array.from({ length: block }, (_, i) => wave(i));
            voice.socket.bufferedAmount = 512 * 1024;
            feed(signal, signal);
            const gain = voice.playGain;
            push({ type: 'agent.floor', action: 'duck' });
            push({ type: 'input_audio_buffer.speech_started', itemId: 'candidate' });
            const undisturbed = voice.activePlayNodes.has(source) && voice.playGain === gain;
            feed(Float32Array.from(signal, (_, i) => .8 * Math.sin(i * .19)), new Float32Array(block));
            push({ type: 'agent.floor', action: 'resume' });
            // Playback state may change before the queued microphone frames go on the wire.
            voice.stopPlayback(); const tailId = voice.capturePassage(); voice.echoTail = null;
            voice.socket.bufferedAmount = 0; voice.flushMicAudio(voice.epoch);
            feed(signal, new Float32Array(block));
            const frames = commands.filter(e => e.type === 'realtime_voice_audio');
            // Replay the same 88 ms echo and overlapping 543 Hz voice on a 48 kHz
            // sample clock, independent of the browser's MediaStream block timing.
            const fixed = new window.PiVoiceEchoFilter(rate);
            const speaker = i => {
                if (i < 0) return 0;
                const t = i / rate;
                return Math.round(4400 * Math.sin(t * 630 + 20 * Math.sin(t * 34)) + 1900 * Math.sin(t * 1621)) / 32768;
            };
            const fixedFrames = [];
            for (let start = 0; start < rate * 1.95; start += block) {
                const ref = Float32Array.from({ length: block }, (_, i) => speaker(start + i));
                const mic = Float32Array.from(ref, (_, i) => {
                    const t = (start + i) / rate;
                    return .32 * speaker(start + i - 4224) + (t >= 1.15 ? .5 * Math.sin(2 * Math.PI * 543 * t) : 0);
                });
                fixedFrames.push({ at: start / rate, result: fixed.inspect(mic, ref) });
            }
            const output = { classified, fixedFrames, verifiedFrames: frames.map(frame => ({ tag: frame.playoutId, near: frame.nearVoice === true,
                silent: [...atob(frame.audio)].every(c => c.charCodeAt(0) === 0) })), tailId, undisturbed };
            voice.disconnectMic();
            return output;
        });
        assert.ok(echoHandling.classified.slice(3, 10).every(s => s === 'echo'), 'attenuated, inverted and delayed loudspeaker signal');
        assert.ok(echoHandling.classified.slice(10).every(s => s !== 'echo'), 'independent speech survives double-talk');
        const echoOnly = echoHandling.fixedFrames.filter(f => f.at > .35 && f.at < 1);
        const overlap = echoHandling.fixedFrames.filter(f => f.at > 1.35 && f.at < 1.9);
        assert.ok(echoOnly.length >= 15 && echoOnly.every(f => f.result === 'echo'), '48 kHz fixed-delay echo is suppressed');
        assert.ok(overlap.length >= 12 && overlap.every(f => f.result !== 'echo'), '48 kHz double-talk survives');
        assert.equal(echoHandling.undisturbed, true);
        assert.equal(echoHandling.tailId, 12);
        assert.deepEqual(echoHandling.verifiedFrames, [
            { tag: 12, near: false, silent: true }, { tag: 12, near: true, silent: false }, { tag: 0, near: false, silent: false }
        ]);

        const loop = await page.evaluate(async () => {
            const { voice, push } = window.makeVoice();
            voice.agentCall = voice.echoTags = true;
            // The synthetic MediaStream bridge transfers 10 ms at a time. Use four
            // 128-sample render quanta per transfer so that this fixed-delay fixture
            // doesn't insert/drop partial blocks. The filter test above runs at 48 kHz.
            const ctx = voice.audioCtx = new AudioContext({ sampleRate: 51200 });
            await ctx.resume();
            const syntheticMic = ctx.createMediaStreamDestination();
            voice.stream = syntheticMic.stream;
            voice.outputSampleRate = 24000; voice.playbackBatch = new Float32Array(2400);
            voice.playbackBatchSize = 0;
            voice.setupMicCapture(voice.epoch);
            const delay = ctx.createDelay(.5), gain = ctx.createGain();
            delay.delayTime.value = .088; gain.gain.value = .32;
            voice.ensurePlayGain().connect(delay); delay.connect(gain); gain.connect(syntheticMic);
            const observations = [];
            const inspect = voice.echoFilter.inspect.bind(voice.echoFilter);
            let start = ctx.currentTime;
            voice.echoFilter.inspect = (mic, ref, playing, ducked) => {
                const result = inspect(mic, ref, playing, ducked);
                let energy = 0; for (const sample of mic) energy += sample * sample;
                observations.push({ at: ctx.currentTime - start, containsMicSignal: energy > mic.length * .00002, result });
                return result;
            };
            // Start the stimulus only once the MediaStream bridge is delivering frames.
            await new Promise((resolve, reject) => {
                const deadline = performance.now() + 2500;
                function ready() {
                    if (observations.length >= 16) return resolve();
                    if (performance.now() >= deadline) return reject(new Error('synthetic microphone did not start'));
                    setTimeout(ready, 10);
                }
                ready();
            });
            observations.length = 0;
            const speak = ctx.createOscillator(), level = ctx.createGain();
            speak.frequency.value = 543; level.gain.value = .5; speak.connect(level); level.connect(syntheticMic);
            push({ type: 'response.created', responseId: 'loopback', passageId: 42 });
            for (let n = 0; n < 20; n++) {
                const pcm = Int16Array.from({ length: 2400 }, (_, i) => {
                    const at = (n * 2400 + i) / 24000;
                    return Math.round(4400 * Math.sin(at * 630 + 20 * Math.sin(at * 34)) + 1900 * Math.sin(at * 1621));
                });
                push({ type: 'response.audio.delta', responseId: 'loopback', delta: btoa(String.fromCharCode(...new Uint8Array(pcm.buffer))) });
            }
            push({ type: 'response.done', responseId: 'loopback', status: 'completed' });
            start = ctx.currentTime; speak.start(start + 1.15); speak.stop(start + 1.95);
            try {
                await new Promise((resolve, reject) => {
                    const timer = setTimeout(() => reject(new Error('synthetic loopback stalled')), 6000);
                    speak.onended = () => { clearTimeout(timer); resolve(); };
                });
                const early = observations.filter(o => o.at > .35 && o.at < 1 && o.containsMicSignal);
                const doubleTalk = observations.filter(o => o.at > 1.35 && o.at < 1.9 && o.containsMicSignal);
                return { early: early.length, suppressed: early.filter(o => o.result === 'echo').length, doubleTalk: doubleTalk.length,
                    preserved: doubleTalk.filter(o => o.result !== 'echo').length };
            } finally { voice.hangup(); }
        });
        assert.ok(loop.early >= 5 && loop.suppressed >= loop.early * .75, 'delayed speaker reaches the synthetic microphone: ' + JSON.stringify(loop));
        assert.ok(loop.doubleTalk >= 4 && loop.preserved === loop.doubleTalk, 'overlapping independent voice is audible: ' + JSON.stringify(loop));

        const fallback = await page.evaluate(() => {
            const { voice, commands, push, send } = window.makeVoice();
            voice.agentCall = voice.activityView.continuous = true;
            voice.audioCtx = { currentTime: 0, state: 'closed' };
            const spoken = []; let cancelled = 0;
            const zh = { lang: 'zh-CN', localService: true }, cloud = { lang: 'zh-CN', localService: false };
            const synth = { getVoices: () => [cloud, zh], speak: u => spoken.push(u), cancel: () => { cancelled++; }, pause() {}, resume() {} };
            Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
            Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { constructor(text) { this.text = text; } } });
            send({ type: 'gateway_realtime_agent_voice', event: { type: 'result', text: '确认的正文。', answerRevision: 1, cursor: { index: 0, total: 2 } } });
            const local = passageId => {
                push({ type: 'agent.playout', stage: 'queued', passageId, answerRevision: 1 });
                push({ type: 'agent.local_narration', text: '确认的正文。', passageId, answerRevision: 1 });
            };
            local(4); local(4); spoken[0].onstart(); const actual = voice.capturePassage();
            spoken[0].onend(); local(4);
            local(5); spoken[1].onstart(); const late = spoken[1].onend;
            push({ type: 'agent.floor', action: 'interrupt' }); late();
            synth.getVoices = () => [cloud]; local(6);
            const result = { actual, spoken: spoken.map(u => [u.text, u.voice === zh]), cancelled,
                played: commands.filter(c => c.type === 'realtime_voice_played').map(c => c.passageId),
                textOnly: voice.activityView.latestAnswer.playback.textContent };
            voice.hangup(); return result;
        });
        assert.deepEqual(fallback.played, [4]); assert.equal(fallback.actual, 4); assert.equal(fallback.cancelled, 1);
        assert.deepEqual(fallback.spoken, [['确认的正文。', true], ['确认的正文。', true]]);
        assert.match(fallback.textOnly, /本机朗读/);

        const recoveredInput = await page.evaluate(async () => {
            const { voice, commands } = window.makeVoice();
            const high = 512 * 1024;
            voice.socket.bufferedAmount = high;
            const queue = id => {
                const pcm = new Uint8Array(3200);
                new DataView(pcm.buffer).setUint16(0, id, true);
                voice.queueMicAudio(pcm, voice.epoch);
            };
            for (let id = 0; id < 650; id++) queue(id);
            voice.commitAudio();
            queue(650);
            const unsent = commands.length;
            voice.muted = true;
            voice.socket.bufferedAmount = 0;
            const deadline = performance.now() + 3000;
            while (commands.length < 652 && performance.now() < deadline) await new Promise(resolve => setTimeout(resolve, 10));
            if (commands.length !== 652) throw new Error(`Expected 652 queued commands after recovery, got ${commands.length}`);
            const ids = commands.map(command => {
                if (command.type === 'realtime_voice_commit') return 'commit';
                const frame = atob(command.audio);
                return frame.charCodeAt(0) + 256 * frame.charCodeAt(1);
            });
            voice.onSocketMessage(voice.epoch, JSON.stringify({ type: 'response', id: commands[650].id, command: 'realtime_voice_commit', success: true }));
            return { unsent, ids, active: voice.isCallActive(), enqueuedBytes: voice.micQueueBytes };
        });
        assert.equal(recoveredInput.unsent, 0);
        assert.deepEqual(recoveredInput.ids, [...Array.from({ length: 650 }, (_, id) => id), 'commit', 650]);
        assert.equal(recoveredInput.enqueuedBytes, 0);
        assert.equal(recoveredInput.active, true);

        const pausedInput = await page.evaluate(async () => {
            const testPause = remote => {
                const { voice, commands, send } = window.makeVoice();
                voice.agentCall = true;
                let trackStopped = false;
                voice.stream = { getTracks: () => [{ stop() { trackStopped = true; } }] };
                const pcm = new Uint8Array(3200);
                voice.queueMicAudio(pcm, voice.epoch);
                voice.socket.bufferedAmount = 512 * 1024;
                voice.queueMicAudio(pcm, voice.epoch);
                voice.commitAudio();
                const inputPaused = { type: 'gateway_realtime_voice_error', fatal: false, code: 'input_paused', message: 'Synthetic upstream audio limit' };
                if (remote) send(inputPaused);
                else for (let n = 0; n < 760; n++) voice.queueMicAudio(pcm, voice.epoch);
                voice.socket.bufferedAmount = 0;
                voice.muted = false;
                voice.queueMicAudio(pcm, voice.epoch);
                voice.flushMicAudio(voice.epoch);
                voice.commitAudio();
                send(inputPaused);
                send({ type: 'gateway_realtime_agent_voice', event: { type: 'result', text: 'Task result after input paused' } });
                return { commands: commands.map(command => command.type), queuedBytes: voice.micQueueBytes, trackStopped,
                    notice: voice.barNotice.textContent, activity: voice.barActivity.textContent, active: voice.isCallActive(),
                    commitDisabled: voice.barCommit.disabled, muteHidden: voice.barMute.hidden };
            };
            return { local: testPause(false), remote: testPause(true) };
        });
        for (const [origin, result] of Object.entries(pausedInput)) {
            assert.deepEqual(result.commands, origin === 'local'
                ? ['realtime_voice_audio', 'realtime_voice_pause_input'] : ['realtime_voice_audio']);
            assert.equal(result.queuedBytes, 0);
            assert.equal(result.trackStopped, true);
            assert.equal(result.active, true);
            assert.equal(result.commitDisabled, true);
            assert.equal(result.muteHidden, true);
            assert.match(result.notice, /语音输入已暂停/);
            assert.match(result.activity, /Task result after input paused/);
        }

        const captions = await page.evaluate(() => {
            const { voice, commands, push } = window.makeVoice();
            const add = (itemId, transcript) => push({ type: 'conversation.item.input_audio_transcription.completed', itemId, transcript });
            for (let n = 0; n < 101; n++) add(`turn${n}`, `turn ${n}`);
            const rolledByCount = !voice.turnByItemId.has('turn0') && voice.turns.length === 100;
            for (let n = 0; n < 20; n++) add(`long${n}`, 'x'.repeat(16000));
            add('oversize', 'y'.repeat(20000));
            const truncated = voice.transcriptEl.lastElementChild;
            add('new', 'New complete caption');
            return { rolledByCount, chars: voice.turns.reduce((total, turn) => total + turn.text.length + turn.stash.length, 0),
                evicted: !voice.turnByItemId.has('long0'), truncated: truncated.textContent.includes('字幕已截断'),
                insertable: Boolean(truncated.querySelector('button')), notices: voice.transcriptEl.firstElementChild.textContent,
                nextCaption: voice.transcriptEl.lastElementChild.textContent, active: voice.isCallActive(), commands };
        });
        assert.equal(captions.rolledByCount, true);
        assert.ok(captions.chars <= 262144);
        assert.equal(captions.evicted, true);
        assert.equal(captions.truncated, true);
        assert.equal(captions.insertable, false);
        assert.match(captions.notices, /较早的字幕已移除/);
        assert.match(captions.nextCaption, /New complete caption/);
        assert.equal(captions.active, true);
        assert.deepEqual(captions.commands, []);
        assert.deepEqual(errors, []);
        console.log('PASS continuous minute-long PCM, isolated playback overflow, ordered mic backlog and commit, local/remote input pause, bounded captions');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
