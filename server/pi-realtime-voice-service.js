'use strict';

const { createHash } = require('node:crypto');
const WebSocket = require('ws');
const { endpoint, authHeaders } = require('./media-http-protocol');
const { proxyAgent } = require('./workspace-network-transport');
const { RealtimeVoiceAgent, qwenAgentSessionFields, MAX_TEXT_CHARS } = require('./pi-realtime-voice-qwen-agent');

const { VoiceHoldBuffer } = require('./pi-realtime-voice-hold');
const openaiRealtime = require('./pi-realtime-voice-openai');
const MAX_SESSIONS = 2;
const MAX_DURATION_MS = 2 * 60 * 60_000;
const MAX_UPLINK_BYTES = 4 * 1024 * 1024; // ws buffers complete frames, roughly 95 seconds of base64 PCM
const MAX_AUDIO_CHUNK_CHARS = 131072; // ~96 KiB PCM per frame (up to 3s of 16kHz 16-bit mono)
const MAX_UPSTREAM_BYTES = 2 * 1024 * 1024;
const VALID_TURN_MODES = new Set(['smart_turn_v2', 'smart_turn', 'server_vad', 'push_to_talk', 'hold_to_talk']);
const fail = (message, statusCode = 400) => { throw Object.assign(new Error(message), { statusCode }); };

function qwenRealtimeProviderHost(url) {
    return url.protocol === 'https:' && (url.hostname === 'dashscope.aliyuncs.com' || url.hostname === 'dashscope-intl.aliyuncs.com'
        || url.hostname === 'token-plan.maas.qianwenaiapi.com' || /^[a-z0-9-]+\.(?:cn-beijing|ap-southeast-1)\.maas\.aliyuncs\.com$/i.test(url.hostname));
}

function realtimeModels(models, available) {
    const configured = new Set(available.map(model => model.provider));
    const found = new Map();
    for (const model of models) {
        if (!configured.has(model.provider)) continue;
        let url;
        try { url = new URL(model.baseUrl); } catch { continue; }
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) continue;
        if (!qwenRealtimeProviderHost(url)) continue;
        const remoteModel = /^qwen-audio-\d+\.\d+-realtime-(?:plus|flash)$/i.test(model.id) ? model.id : 'qwen-audio-3.0-realtime-plus';
        const id = JSON.stringify([model.provider, remoteModel]);
        found.set(id, {
            id, provider: model.provider, modelId: remoteModel,
            name: `${model.provider} / ${remoteModel}`,
            protocol: 'qwen-realtime', baseUrl: url.origin,
            voice: /3\.1/.test(remoteModel) ? 'longanqian_v3.1' : 'longanqian',
            turnDetection: 'smart_turn_v2', speechRate: 1, enableSearch: false
        });
    }
    return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function realtimeWsUrl(baseUrl, remoteModel) {
    const base = new URL(baseUrl);
    if (/\/compatible-mode\/v1$/i.test(base.pathname)) base.pathname = base.pathname.replace(/\/compatible-mode\/v1$/i, '') || '/';
    const httpUrl = endpoint(base.href.replace(/\/+$/, ''), '/api-ws/v1/realtime');
    const wsUrl = new URL(httpUrl.href);
    wsUrl.protocol = wsUrl.protocol === 'https:' ? 'wss:' : 'ws:';
    wsUrl.searchParams.set('model', remoteModel);
    return { httpUrl, wsUrl };
}

function defaultVoiceForModel(remoteModel) {
    return /3\.1/.test(remoteModel) ? 'longanqian_v3.1' : 'longanqian';
}

function normalizeSessionOverrides(overrides = {}, model) {
    if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) fail('实时语音会话配置无效');
    for (const key of Object.keys(overrides)) {
        if (!['voice', 'turnDetection', 'instructions', 'speechRate', 'enableSearch', 'reviewTranscript'].includes(key)) fail('实时语音会话包含未知参数');
    }
    const isOpenAi = model.protocol === openaiRealtime.PROTOCOL;
    const voiceRaw = overrides.voice !== undefined ? overrides.voice : model.voice;
    if (voiceRaw !== undefined && typeof voiceRaw !== 'string') fail('实时语音音色 ID 无效');
    const voice = typeof voiceRaw === 'string' && voiceRaw.trim() ? voiceRaw.trim() : isOpenAi ? openaiRealtime.DEFAULT_VOICE : defaultVoiceForModel(model.modelId);
    if (voice.length > 200 || /[\r\n\0]/.test(voice)) fail('实时语音音色 ID 无效');
    const turnDetection = overrides.turnDetection !== undefined ? overrides.turnDetection : (model.turnDetection || (isOpenAi ? 'semantic_vad' : 'smart_turn_v2'));
    if (isOpenAi ? !openaiRealtime.TURN_MODES.includes(turnDetection) : !VALID_TURN_MODES.has(turnDetection)) fail('实时语音轮次检测模式无效');
    const instructionsRaw = overrides.instructions !== undefined ? overrides.instructions : (model.instructions || '');
    if (typeof instructionsRaw !== 'string' || instructionsRaw.length > 4000 || /\0/.test(instructionsRaw)) fail('实时语音系统指令无效');
    const instructions = instructionsRaw.trim() || '你是自然、简明、友善的实时语音助手。请用清晰口语化的表达回答。';
    const rateRaw = overrides.speechRate !== undefined ? overrides.speechRate : (model.speechRate ?? 1);
    const speechRate = Number(rateRaw);
    if (!Number.isFinite(speechRate) || speechRate < 0.5 || speechRate > (isOpenAi ? 1.5 : 2)) fail(isOpenAi ? 'OpenAI Realtime speech rate must be between 0.5 and 1.5' : '实时语音语速须在 0.5 到 2.0 之间');
    if (overrides.enableSearch !== undefined && typeof overrides.enableSearch !== 'boolean' || isOpenAi && overrides.enableSearch) fail('实时语音联网设置无效');
    const enableSearch = overrides.enableSearch !== undefined ? overrides.enableSearch : Boolean(model.enableSearch);
    if (overrides.reviewTranscript !== undefined && typeof overrides.reviewTranscript !== 'boolean') fail('语音校对设置无效');
    return { voice, turnDetection, instructions, speechRate: Math.round(speechRate * 100) / 100, enableSearch, ...(overrides.reviewTranscript ? { reviewTranscript: true } : {}) };
}

function buildSessionUpdatePayload(config, agentMode = false) {
    const turnDetection = ['push_to_talk', 'hold_to_talk'].includes(config.turnDetection) ? null
        : config.turnDetection === 'server_vad' ? { type: 'server_vad', threshold: 0.5, silence_duration_ms: 700 }
        : { type: config.turnDetection, threshold: 0.5 };
    return {
        type: 'session.update',
        session: {
            modalities: ['audio', 'text'],
            voice: config.voice,
            speech_rate: config.speechRate,
            instructions: config.instructions,
            input_audio_format: 'pcm',
            output_audio_format: 'pcm',
            enable_search: config.enableSearch,
            turn_detection: turnDetection,
            ...(agentMode ? qwenAgentSessionFields(config.instructions) : {})
        }
    };
}

function decodePcm(value) {
    if (typeof value !== 'string' || !value || value.length > MAX_AUDIO_CHUNK_CHARS || value.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(value)) return null;
    const bytes = Buffer.from(value, 'base64');
    return bytes.length >= 2 && bytes.length % 2 === 0 && bytes.toString('base64') === value ? bytes : null;
}

class PiRealtimeVoiceSession {
    constructor({ service, model, config, headers, httpUrl, wsUrl, createWebSocket, releaseProvider, emit, onDone, agentBridge }) {
        this.service = service;
        this.model = model;
        this.config = config;
        this.openai = model.protocol === openaiRealtime.PROTOCOL;
        this.upsampler = this.openai ? new openaiRealtime.PcmUpsampler() : null;
        this.releaseProvider = releaseProvider;
        this.emit = emit;
        this.onDone = onDone;
        this.disposed = false;
        this.upstreamReady = false;
        this.sessionReady = false;
        this.upstream = null;
        this.readyResolve = null;
        this.readyReject = null;
        this.ready = new Promise((resolve, reject) => { this.readyResolve = resolve; this.readyReject = reject; });
        this.holds = config.turnDetection === 'hold_to_talk' ? new VoiceHoldBuffer() : null;
        this.agent = agentBridge ? new RealtimeVoiceAgent({
            bridge: agentBridge,
            openai: this.openai,
            turnDetection: config.turnDetection,
            send: payload => this.sendUpstream(payload),
            onFloor: action => this.emit({ type: 'gateway_realtime_voice', event: { type: 'agent.floor', action } }),
            reviewTranscript: config.reviewTranscript,
            onEcho: (outcome, turnId) => this.emit({ type: 'gateway_realtime_voice', event: { type: 'agent.echo', outcome, turnId } }),
            onReview: fields => this.emit({ type: 'gateway_realtime_voice', event: { type: 'agent.review', ...fields } }),
            onBoundary: turnId => this.emit({ type: 'gateway_realtime_voice', event: { type: 'agent.boundary', turnId } }),
            onInput: fields => this.emit({ type: 'gateway_realtime_voice', event: { type: 'agent.input', ...fields } }),
            trace: fields => this.emit({ type: 'gateway_realtime_voice', event: { type: 'agent.playout', ...fields, at: Date.now() } }),
            onNarration: (delivery, frames) => this.playNarration(delivery, frames),
            localNarration: ({ text, passageId, answerRevision }) => this.emit({ type: 'gateway_realtime_voice', event: { type: 'agent.local_narration', text, passageId, answerRevision } })
        }) : null;
        this.maxTimer = setTimeout(() => {
            this.emit({ type: 'gateway_realtime_voice_closed', reason: 'timeout', message: '已达到本次通话的时长上限，可以重新发起通话' });
            void this.dispose(1000, 'Session duration limit reached');
        }, service.maxDurationMs);
        this.maxTimer.unref?.();
        this.handshakeTimer = setTimeout(() => {
            this.failHandshake(Object.assign(new Error('连接实时语音服务超时；未重试'), { statusCode: 502 }));
            void this.dispose(1011, 'Upstream handshake timeout');
        }, service.handshakeTimeoutMs);
        this.handshakeTimer.unref?.();
        this.connect({ headers, httpUrl, wsUrl, createWebSocket });
    }

    failHandshake(error) {
        if (!this.sessionReady && this.readyReject) {
            const reject = this.readyReject;
            this.readyResolve = this.readyReject = null;
            reject(error);
        }
    }

    completeHandshake(sessionInfo) {
        if (!this.sessionReady && this.readyResolve) {
            this.sessionReady = true;
            clearTimeout(this.handshakeTimer);
            const resolve = this.readyResolve;
            this.readyResolve = this.readyReject = null;
            resolve({
                model: { id: this.model.id, provider: this.model.provider, modelId: this.model.modelId, name: this.model.name },
                config: this.config,
                controlsVersion: 2,
                ...(this.agent ? { agentInputPreview: true, agentEchoGuard: true, agentContinuousReading: this.agent.bridge.continuousReading === true } : {}),
                inputSampleRate: 16000,
                outputSampleRate: 24000,
                maximumSeconds: Math.floor(this.service.maxDurationMs / 1000),
                upstreamSessionId: sessionInfo?.id || null
            });
        }
    }

    connect({ headers, httpUrl, wsUrl, createWebSocket }) {
        let ws;
        try {
            ws = createWebSocket(wsUrl.href, {
                headers,
                agent: proxyAgent(httpUrl, process.env),
                handshakeTimeout: this.service.handshakeTimeoutMs,
                maxPayload: MAX_UPSTREAM_BYTES,
                perMessageDeflate: false
            });
        } catch {
            this.failHandshake(Object.assign(new Error('无法连接实时语音服务'), { statusCode: 502 }));
            void this.dispose();
            return;
        }
        this.upstream = ws;
        ws.on('open', () => {
            if (this.disposed) { try { ws.close(1000); } catch {} return; }
            this.upstreamReady = true;
        });
        ws.on('unexpected-response', (_req, res) => {
            const status = res?.statusCode || 502;
            res?.resume?.();
            const message = status === 401 || status === 403
                ? '实时语音服务拒绝了当前 API Key（HTTP ' + status + '）'
                : `实时语音服务握手失败（HTTP ${status}）`;
            this.failHandshake(Object.assign(new Error(message), { statusCode: 502 }));
            void this.dispose(1011, 'Upstream rejected');
        });
        ws.on('message', raw => this.onUpstreamMessage(raw));
        ws.on('error', () => {
            if (this.disposed) return;
            this.failHandshake(Object.assign(new Error('实时语音服务连接异常；未自动重连'), { statusCode: 502 }));
            if (this.sessionReady) {
                this.emit({ type: 'gateway_realtime_voice_error', fatal: true, message: '实时语音服务连接中断' });
            }
            void this.dispose(1011, 'Upstream error');
        });
        ws.on('close', (code) => {
            if (this.disposed) return;
            this.failHandshake(Object.assign(new Error('实时语音服务提前关闭了连接'), { statusCode: 502 }));
            if (this.sessionReady) {
                this.emit({ type: 'gateway_realtime_voice_closed', reason: 'upstream_closed', code: code || 1000, message: '实时语音会话已结束' });
            }
            void this.dispose(1000, 'Upstream closed');
        });
    }

    sendUpstream(payload) {
        if (this.disposed || !this.upstream || this.upstream.readyState !== WebSocket.OPEN) {
            fail('实时语音连接尚未就绪或已断开', 409);
        }
        // Audio admission is bounded in handle(). Small ordered control frames can
        // still pause input or request verified result playback while the socket drains.
        if ((this.upstream.bufferedAmount || 0) > MAX_UPLINK_BYTES + MAX_AUDIO_CHUNK_CHARS * 2) {
            fail('实时语音上行缓冲已满，请稍候', 429);
        }
        if (this.openai && payload.type === 'input_audio_buffer.append') {
            payload = { ...payload, audio: this.upsampler.push(Buffer.from(payload.audio, 'base64')).toString('base64') };
        }
        if (payload.type === 'input_audio_buffer.commit' || payload.type === 'input_audio_buffer.clear') {
            if (this.openai) this.upsampler = new openaiRealtime.PcmUpsampler();
        }
        this.upstream.send(JSON.stringify(payload));
    }

    failAgentProtocol() {
        if (this.disposed) return;
        const message = '实时语音无法确认 Agent 协议状态，连接已结束';
        this.failHandshake(Object.assign(new Error(message), { statusCode: 502 }));
        if (this.sessionReady) this.emit({ type: 'gateway_realtime_voice_error', fatal: true, code: 'upstream_error', message });
        void this.dispose(1011, 'Agent protocol state uncertain');
    }

    onUpstreamMessage(raw) {
        if (this.disposed) return;
        let event;
        try { event = JSON.parse(Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw)); }
        catch { return; }
        if (!event || typeof event.type !== 'string') return;
        if (this.openai) event = openaiRealtime.normalizeEvent(event);
        if (event.type === 'session.created') {
            this.serverHadTranscription = Boolean(event.session?.input_audio_transcription?.model);
            try {
                const agentFields = this.agent ? qwenAgentSessionFields() : null;
                const update = this.openai ? openaiRealtime.sessionUpdate(this.config, agentFields?.instructions)
                    : buildSessionUpdatePayload(this.config, !!this.agent);
                this.sendUpstream(update);
            } catch (error) { this.failHandshake(error); void this.dispose(); }
            return;
        }
        if (event.type === 'session.updated' && !this.sessionReady) {
            const turnDetection = this.openai ? event.session?.audio?.input?.turn_detection : event.session?.turn_detection;
            if ((this.holds || this.openai && this.config.turnDetection === 'push_to_talk') && turnDetection != null) {
                this.failHandshake(new Error('语音服务未启用按住发言模式。'));
                void this.dispose(1011, 'Manual turns unavailable'); return;
            }
            if (this.agent && this.openai && !openaiRealtime.agentSessionReady(event.session, this.config)) {
                this.failAgentProtocol();
                return;
            }
            if (this.agent && !this.openai && this.serverHadTranscription && !event.session?.input_audio_transcription?.model) {
                this.failHandshake(Object.assign(new Error('千问未启用输入转录，无法开始 Agent 通话。'), { statusCode: 502 }));
                void this.dispose(1011, 'Input transcription unavailable');
                return;
            }
            try {
                this.agent?.start();
                this.completeHandshake(event.session);
            } catch { this.failAgentProtocol(); }
            return;
        }
        if (event.type === 'error') {
            const detail = '实时语音服务返回错误，请检查模型、音色和会话参数';
            const fatal = event.error?.type === 'server_error' || !this.sessionReady;
            if (!this.sessionReady) {
                this.failHandshake(Object.assign(new Error(`实时语音配置被拒绝：${detail}`), { statusCode: 502 }));
                void this.dispose(1011, 'Session configuration rejected');
                return;
            }
            if (!fatal) this.agent?.onError(event);
            if (!this.disposed) this.emit({ type: 'gateway_realtime_voice_error', fatal, code: 'upstream_error', message: detail });
            if (fatal) void this.dispose(1011, 'Upstream server error');
            return;
        }
        if (!this.sessionReady) return;
        if (this.holds && !this.agent) {
            if (event.type === 'response.created') this.soloResponse = event.response?.id || true;
            if (event.type === 'response.done' && (this.soloResponse === true || event.response?.id === this.soloResponse)) this.soloResponse = null;
        }
        try { this.agent?.onEvent(event); } catch { this.failAgentProtocol(); }
        // In a bound call only playNarration can send sound. This also covers
        // automatic replies to microphone input and text-only manual commits.
        if (this.disposed || this.agent && event.type.startsWith('response.')) return;
        // Agent input previews come from the correlated turn above. Standalone sessions use raw captions.
        if (this.agent && (event.type.startsWith('conversation.item.input_audio_transcription.') || event.type.startsWith('conversation.item.ambient_audio_transcription.'))) return;
        // Forward bounded, sanitized realtime speech & transcript events without any credentials.
        const forwarded = this.projectUpstreamEvent(event);
        if (!forwarded) return;
        this.emit({ type: 'gateway_realtime_voice', event: forwarded });
    }

    playNarration({ responseId, passageId, answerRevision }, frames) {
        const emit = event => this.emit({ type: 'gateway_realtime_voice', event: { ...event, responseId } });
        emit({ type: 'response.created', passageId, answerRevision });
        for (const delta of frames) emit({ type: 'response.audio.delta', delta });
        emit({ type: 'response.done', status: 'completed' });
    }

    projectUpstreamEvent(event) {
        switch (event.type) {
            case 'input_audio_buffer.speech_started':
                return { type: event.type, itemId: event.item_id || null, audioStartMs: event.audio_start_ms ?? null };
            case 'input_audio_buffer.speech_stopped':
                return { type: event.type, itemId: event.item_id || null, audioEndMs: event.audio_end_ms ?? null, reason: event.reason || null };
            case 'input_audio_buffer.committed':
                return { type: event.type, itemId: event.item_id || null };
            case 'input_audio_buffer.cleared':
                return { type: event.type };
            case 'conversation.item.input_audio_transcription.delta':
                return { type: event.type, itemId: event.item_id || null, text: String(event.text || ''), stash: String(event.stash || ''),
                    ...(this.openai && typeof event.delta === 'string' ? { delta: event.delta } : {}) };
            case 'conversation.item.input_audio_transcription.completed':
                return { type: event.type, itemId: event.item_id || null, transcript: String(event.transcript || '') };
            case 'conversation.item.input_audio_transcription.failed':
                return { type: event.type, itemId: event.item_id || null, message: '语音识别失败' };
            case 'conversation.item.ambient_audio_transcription.delta':
            case 'conversation.item.ambient_audio_transcription.completed':
                return { type: event.type, transcript: String(event.transcript || event.text || '') };
            case 'response.created':
                return { type: event.type, responseId: event.response?.id || null };
            case 'response.audio.delta':
                return typeof event.delta === 'string' && event.delta ? { type: event.type, responseId: event.response_id || null, itemId: event.item_id || null, delta: event.delta } : null;
            case 'response.audio.done':
                return { type: event.type, responseId: event.response_id || null, itemId: event.item_id || null };
            case 'response.audio_transcript.delta':
            case 'response.text.delta':
                return { type: event.type, responseId: event.response_id || null, itemId: event.item_id || null, delta: String(event.delta || '') };
            case 'response.audio_transcript.done':
                return { type: event.type, responseId: event.response_id || null, itemId: event.item_id || null, transcript: String(event.transcript || '') };
            case 'response.text.done':
                return { type: event.type, responseId: event.response_id || null, itemId: event.item_id || null, text: String(event.text || '') };
            case 'response.done':
                return { type: event.type, responseId: event.response?.id || null, status: event.response?.status || 'completed', usage: Object.fromEntries(['input_tokens', 'output_tokens', 'total_tokens'].filter(key => Number.isFinite(event.response?.usage?.[key])).map(key => [key, event.response.usage[key]])) };
            default:
                return null;
        }
    }

    beginHold(sequence) {
        if (!this.holds || !this.sessionReady || this.inputPaused || this.agent?.inputPaused) fail('按住发言尚未就绪', 409);
        if (this.soloResponse) fail('上一句还在生成，请稍等或先打断播报。', 409);
        const targetId = this.holds.begin(sequence);
        try { this.agent?.beginHold(targetId); }
        catch (error) { this.holds.clear(); throw error; }
        return { targetId };
    }

    finishHold(sequence, cancel, tail) {
        if (!this.holds || !this.sessionReady) fail('当前通话未启用按住发言', 409);
        this.holds.check(sequence);
        if (tail !== undefined) {
            try {
                if (!Array.isArray(tail) || tail.length > 512 || tail.reduce((n, frame) => typeof frame === 'string' ? n + frame.length : Infinity, 0) > 128 * 1024
                    || tail.some(frame => !decodePcm(frame))) fail('发言结束帧无效');
                for (const frame of tail) this.holds.append(sequence, frame);
            } catch (error) { this.holds.clear(); this.agent?.cancelHold(); throw error; }
        }
        const hold = this.holds.take(sequence);
        if (cancel || !hold.bytes || this.inputPaused || this.agent?.inputPaused) {
            this.agent?.cancelHold();
            return { discarded: true };
        }
        const wireBytes = this.openai ? Math.ceil(hold.bytes * 1.5) : hold.bytes;
        if (this.upstream.bufferedAmount + Math.ceil(wireBytes * 4 / 3) + 16384 > MAX_UPLINK_BYTES) {
            this.pauseInput();
            fail('音频发送积压，请重新通话。', 409);
        }
        // The release owns the complete buffer. A partially written turn cannot be reused.
        try {
            const pcm = Buffer.concat(hold.chunks, hold.bytes);
            for (let offset = 0; offset < pcm.length; offset += 48000) {
                this.sendUpstream({ type: 'input_audio_buffer.append', audio: pcm.subarray(offset, offset + 48000).toString('base64') });
            }
            if (this.agent) this.agent.commitAudio(hold.targetId, hold.bytes / 32);
            else {
                this.soloResponse = true;
                this.sendUpstream({ type: 'input_audio_buffer.commit' });
                this.sendUpstream({ type: 'response.create' });
            }
        } catch (error) { this.pauseInput(); throw error; }
        return { committed: true, targetId: hold.targetId };
    }

    async handle(message) {
        if (this.disposed) fail('实时语音会话已关闭', 409);
        if (this.agent && !this.sessionReady && message.type !== 'close_realtime_voice') fail('实时语音连接尚未就绪', 409);
        switch (message.type) {
            case 'realtime_voice_hold_begin': return this.beginHold(message.sequence);
            case 'realtime_voice_hold_release': return this.finishHold(message.sequence, false, message.tail);
            case 'realtime_voice_hold_cancel': return this.finishHold(message.sequence, true);
            case 'realtime_voice_review':
                if (!this.agent || !this.config.reviewTranscript) fail('当前通话没有待确认的发言', 409);
                return this.agent.decideReview(message);
            case 'realtime_voice_played':
                if (!this.agent?.bridge.continuousReading) fail('当前通话未启用连续播报', 409);
                return this.agent.played(message);
            case 'realtime_voice_next': {
                if (!this.agent) fail('请在 Agent 通话中选择结果。', 409);
                const next = this.agent.bridge.nextFromCard(message);
                if (!next.duplicate) {
                    this.agent.takeFloor();
                    this.agent.playout.replacePendingResult(message.answerRevision, next.text);
                }
                return { cursor: next.cursor, duplicate: Boolean(next.duplicate) };
            }
            case 'realtime_voice_pause_input':
                this.pauseInput();
                return { paused: true };
            case 'realtime_voice_audio': {
                if (this.inputPaused) return { paused: true };
                if ((this.upstream?.bufferedAmount || 0) > MAX_UPLINK_BYTES) {
                    this.pauseInput();
                    return { paused: true };
                }
                const pcm = decodePcm(message.audio);
                if (!pcm) fail('实时语音音频帧格式无效（需 16kHz 16-bit 单声道 PCM base64）');
                if (this.holds) {
                    try { this.holds.append(message.sequence, message.audio); }
                    catch (error) {
                        if (this.holds.current?.sequence === message.sequence) this.pauseInput();
                        throw error;
                    }
                } else {
                    this.sendUpstream({ type: 'input_audio_buffer.append', audio: message.audio });
                    this.agent?.echo.mic(pcm, message.playoutId, message.nearVoice);
                }
                return { accepted: true };
            }
            case 'realtime_voice_commit': {
                if (this.holds) fail('请松开当前发言按钮。', 409);
                if (this.inputPaused) fail('语音输入已暂停，请重新通话。', 409);
                if (this.agent) {
                    this.agent.commitAudio();
                    return { committed: true };
                }
                if (this.config.turnDetection === 'push_to_talk') {
                    this.sendUpstream({ type: 'input_audio_buffer.commit' });
                }
                this.sendUpstream({ type: 'response.create' });
                return { committed: true };
            }
            case 'realtime_voice_clear': {
                if (this.config.turnDetection === 'push_to_talk') {
                    this.sendUpstream({ type: 'input_audio_buffer.clear' });
                }
                if (this.agent?.manual) this.agent.manualStartMs = this.agent.echo.inputMs;
                return { cleared: true };
            }
            case 'realtime_voice_interrupt': {
                if (this.agent) this.agent.interrupt();
                else this.sendUpstream({ type: 'response.cancel' });
                return { cancelled: true };
            }
            case 'realtime_voice_replay': {
                if (!this.agent || !Number.isSafeInteger(message.answerRevision) || !message.answerRevision ||
                    this.agent.bridge.answerRevision !== message.answerRevision) fail('结果已更新，请选择当前结果。', 409);
                const answer = this.agent.bridge.lastAnswer;
                this.agent.bridge.check();
                this.agent.takeFloor();
                this.agent.playout.replacePendingResult(message.answerRevision, answer.current());
                return { accepted: true };
            }
            case 'realtime_voice_text': {
                const text = typeof message.text === 'string' ? message.text.trim() : '';
                if (!text || text.length > MAX_TEXT_CHARS || /\0/.test(text)) fail('发送文本无效或超出上限');
                if (this.agent) {
                    this.agent.sendText(text, message.respond !== false);
                    return { sent: true };
                }
                if (this.holds && (this.holds.current || this.soloResponse)) fail('请先完成当前发言。', 409);
                if (this.holds && message.respond !== false) this.soloResponse = true;
                this.sendUpstream({
                    type: 'conversation.item.create',
                    item: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] }
                });
                if (message.respond !== false) this.sendUpstream({ type: 'response.create' });
                return { sent: true };
            }
            case 'close_realtime_voice': {
                await this.dispose(1000, 'Closed by user');
                return { closed: true };
            }
            default:
                fail(`不支持的实时语音指令: ${message.type}`);
        }
    }

    pauseInput() {
        if (this.inputPaused) return;
        this.inputPaused = true;
        this.holds?.clear();
        this.agent?.pauseInput();
        this.emit({ type: 'gateway_realtime_voice_error', fatal: false, code: 'input_paused', message: '语音输入已暂停，已接收的任务仍可返回结果。请重新通话后继续说话。' });
    }

    async dispose(code = 1000, reason = 'Closed') {
        if (this.disposed) return this.stopping;
        this.disposed = true;
        this.holds?.clear();
        this.agent?.dispose();
        clearTimeout(this.maxTimer);
        clearTimeout(this.handshakeTimer);
        this.failHandshake(Object.assign(new Error('实时语音连接已取消'), { statusCode: 409 }));
        const ws = this.upstream;
        this.upstream = null;
        this.stopping = (async () => {
            if (ws && ws.readyState !== WebSocket.CLOSED) {
                await new Promise(resolve => {
                    const timer = setTimeout(() => { try { ws.terminate(); } catch {} }, 1000);
                    timer.unref?.();
                    ws.once('close', () => { clearTimeout(timer); resolve(); });
                    try {
                        if (ws.readyState === WebSocket.OPEN) ws.close(code, reason);
                        else if (ws.readyState === WebSocket.CONNECTING) ws.terminate();
                    } catch { try { ws.terminate(); } catch {} }
                });
            }
            try { this.releaseProvider?.(); } finally { this.releaseProvider = null; this.onDone?.(this); }
        })();
        return this.stopping;
    }
}

class PiRealtimeVoiceService {
    constructor({ createModelRuntime, providerService, createWebSocket = (url, options) => new WebSocket(url, options),
        handshakeTimeoutMs = 15000, maxDurationMs = MAX_DURATION_MS, maxSessions = MAX_SESSIONS, blocked = () => false }) {
        this.createModelRuntime = createModelRuntime;
        this.providerService = providerService;
        this.createWebSocket = createWebSocket;
        this.handshakeTimeoutMs = handshakeTimeoutMs;
        this.maxDurationMs = maxDurationMs;
        this.maxSessions = maxSessions;
        this.blocked = blocked;
        this.sessions = new Set();
        this.openingTasks = new Set();
        this.inspecting = 0;
        this.connecting = 0;
        this.closed = false;
    }

    get active() {
        return this.inspecting + this.connecting + this.sessions.size;
    }

    async catalog() {
        if (this.closed) fail('实时语音服务正在关闭', 503);
        this.inspecting++;
        try {
            let models = [], nativeCatalogUnavailable = false;
            try {
                const runtime = await this.createModelRuntime();
                const available = await runtime.getAvailable(undefined, { signal: AbortSignal.timeout(20000) });
                models = realtimeModels(runtime.getModels(), available);
            } catch {
                if (!this.providerService) fail('无法读取实时语音模型，请检查服务商与认证配置', 503);
                nativeCatalogUnavailable = true;
            }
            if (this.providerService) {
                const snapshot = await this.providerService.snapshot();
                for (const definition of snapshot.realtimeModels) {
                    const provider = snapshot.providers.find(item => item.id === definition.providerId);
                    if (!provider || provider.auth.mode !== 'none' && !provider.keyConfigured) continue;
                    models.push({
                        id: `realtime:${provider.id}:${definition.id}`,
                        provider: provider.id,
                        modelId: definition.remoteModel,
                        name: `${provider.name} / ${definition.name}`,
                        protocol: definition.protocol,
                        baseUrl: provider.baseUrl,
                        voice: definition.voice || (definition.protocol === openaiRealtime.PROTOCOL ? openaiRealtime.DEFAULT_VOICE : defaultVoiceForModel(definition.remoteModel)),
                        turnDetection: definition.turnDetection || (definition.protocol === openaiRealtime.PROTOCOL ? 'semantic_vad' : 'smart_turn_v2'),
                        ...(definition.protocol === openaiRealtime.PROTOCOL ? { agentCompatible: true, turnModes: openaiRealtime.TURN_MODES } : {}),
                        instructions: definition.instructions || '',
                        speechRate: definition.speechRate ?? 1,
                        enableSearch: Boolean(definition.enableSearch),
                        managedModelId: definition.id,
                        configurationRevision: snapshot.revision
                    });
                }
            }
            // Preserve the call default for users without a saved model choice.
            models.sort((a, b) => Number(a.protocol === openaiRealtime.PROTOCOL) - Number(b.protocol === openaiRealtime.PROTOCOL)
                || Number(Boolean(b.managedModelId)) - Number(Boolean(a.managedModelId)) || a.name.localeCompare(b.name));
            const revision = createHash('sha256').update(JSON.stringify(models)).digest('hex');
            return {
                revision,
                models,
                controlsVersion: 2,
                agentContinuousReading: true,
                maximumSeconds: Math.floor(this.maxDurationMs / 1000),
                inputSampleRate: 16000,
                outputSampleRate: 24000,
                nativeCatalogUnavailable
            };
        } catch (error) {
            if (error.statusCode) throw error;
            fail('无法读取实时语音模型，请检查服务商与认证配置', 503);
        } finally {
            this.inspecting--;
        }
    }

    async configuration() {
        if (this.closed || !this.providerService) fail('实时语音模型配置暂不可用', 503);
        this.inspecting++;
        try {
            const snapshot = await this.providerService.snapshot();
            const catalog = await this.catalog();
            if (snapshot.revision !== this.providerService.read().revision) fail('语音配置已变化，请刷新后再编辑', 409);
            return { ...snapshot, availableModels: catalog.models, nativeCatalogUnavailable: catalog.nativeCatalogUnavailable };
        } finally {
            this.inspecting--;
        }
    }

    saveModel(input) {
        if (this.closed || this.blocked()) fail('配置正在变更或服务正在关闭，请稍后保存', 409);
        if (!this.providerService) fail('实时语音模型配置暂不可用', 503);
        return this.providerService.saveRealtimeModel(input);
    }

    removeModel(id, input) {
        if (this.closed || this.blocked()) fail('配置正在变更或服务正在关闭，请稍后修改', 409);
        if (!this.providerService) fail('实时语音模型配置暂不可用', 503);
        return this.providerService.removeRealtimeModel(id, input);
    }

    openSession(input, emit, signal, agentBridge) {
        const task = this.executeOpen(input, emit, signal, agentBridge);
        this.openingTasks.add(task);
        void task.then(() => this.openingTasks.delete(task), () => this.openingTasks.delete(task));
        return task;
    }

    async executeOpen(input, emit, signal, agentBridge) {
        if (this.closed || this.blocked()) fail('配置正在变更或服务正在关闭，请稍后再开始语音对话', 409);
        if (agentBridge != null && (typeof agentBridge.dispatch !== 'function' || typeof agentBridge.subscribe !== 'function')) {
            fail('实时语音 Agent 桥接配置无效', 500);
        }
        if (!input || input.confirmed !== true || typeof input.modelId !== 'string' || typeof input.revision !== 'string') {
            fail('实时语音对话启动参数无效');
        }
        if (this.connecting + this.sessions.size >= this.maxSessions) {
            fail('实时语音通话数量已达上限，请先挂断当前通话', 429);
        }
        // Reserve capacity before any await.
        this.connecting++;
        let lease = null;
        try {
            const catalog = await this.catalog();
            if (input.revision !== catalog.revision) fail('实时语音模型配置已变化，请重新选择模型', 409);
            const model = catalog.models.find(item => item.id === input.modelId);
            if (!model) fail('请选择已配置且支持的实时语音模型', 409);
            const isOpenAi = model.protocol === openaiRealtime.PROTOCOL;
            const config = normalizeSessionOverrides(input.session || {}, model);
            if (config.reviewTranscript && !agentBridge) fail('转写校对只适用于当前 Agent 通话');
            if (agentBridge) config.enableSearch = false; // Workspace research goes through the selected Pi agent.
            let headers;
            if (model.managedModelId) {
                lease = await this.providerService.leaseRealtime(model);
                headers = authHeaders(lease.provider, lease.key);
            } else {
                let auth;
                try {
                    const runtime = await this.createModelRuntime();
                    auth = await runtime.getAuth(model.provider, { signal: AbortSignal.timeout(10000) });
                } catch { fail('无法读取实时语音模型认证', 503); }
                if (!auth?.auth?.apiKey) fail('实时语音模型需要已配置的 API Key', 503);
                headers = { Authorization: `Bearer ${auth.auth.apiKey}` };
            }
            if (this.closed || this.blocked() || signal?.aborted) fail('配置正在变更或连接已取消，未发起连接', 409);
            const { httpUrl, wsUrl } = isOpenAi ? openaiRealtime.connectionUrl(model.baseUrl, model.modelId) : realtimeWsUrl(model.baseUrl, model.modelId);
            const releaseProvider = lease ? lease.release : null;
            lease = null;
            const session = new PiRealtimeVoiceSession({
                service: this,
                model,
                config,
                headers,
                httpUrl,
                wsUrl,
                createWebSocket: this.createWebSocket,
                releaseProvider,
                agentBridge,
                emit,
                onDone: active => { active.stoppedSignal?.(); this.sessions.delete(active); }
            });
            this.sessions.add(session);
            if (session.disposed) void session.dispose().finally(() => this.sessions.delete(session));
            if (signal) {
                const abort = () => { void session.dispose(); };
                signal.addEventListener('abort', abort, { once: true });
                void session.ready.catch(() => {}).finally(() => { if (session.disposed) signal.removeEventListener('abort', abort); });
                session.stoppedSignal = () => signal.removeEventListener('abort', abort);
                if (signal.aborted) abort();
            }
            return session;
        } catch (error) {
            lease?.release?.();
            throw error;
        } finally {
            this.connecting--;
        }
    }

    async dispose() {
        this.closed = true;
        await Promise.allSettled([...this.openingTasks]);
        await Promise.allSettled([...this.sessions].map(session => session.dispose(1001, 'Server shutting down')));
        this.sessions.clear();
    }
}

function mountRealtimeVoiceRoutes(router, service, store) {
    const respond = handler => async (req, res) => {
        res.set('Cache-Control', 'no-store');
        try { res.json(await handler(req)); }
        catch (error) { res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : '实时语音操作失败' }); }
    };
    router.get('/composer/realtime-voice/settings', respond(() => service.configuration()));
    router.post('/composer/realtime-voice/models', respond(req => service.saveModel(req.body)));
    router.delete('/composer/realtime-voice/models/:id', respond(req => service.removeModel(req.params.id, req.body)));
    router.get('/composer/realtime-voice', respond(req => {
        if (req.query.cwd) store.resolveProject(req.query.cwd);
        return service.catalog();
    }));
}

module.exports = {
    PiRealtimeVoiceService,
    realtimeModels,
    realtimeWsUrl,
    buildSessionUpdatePayload,
    mountRealtimeVoiceRoutes
};
