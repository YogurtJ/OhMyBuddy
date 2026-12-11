const fs = require('node:fs');
const path = require('node:path');
const { readJson } = require('./media-http-protocol');
const { atomicJson, privateDir, readSafe } = require('./pi-maintenance-files');
const { fail } = require('./pi-file-scope');
const { getSdk } = require('./pi-session-store');

const protocol = 'assemblyai-file';
const origins = new Set(['https://api.assemblyai.com', 'https://api.eu.assemblyai.com']);
const remoteId = /^[a-zA-Z0-9_-]{1,160}$/;
const attachmentId = /^[a-f0-9]{64}$/;
const maxRecord = 4 * 1024 * 1024;
const audioTypes = { m4a: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', webm: 'audio/webm', flac: 'audio/flac' };
const issue = (message, status = 400) => fail(message, status, 'AUDIO_TRANSCRIPTION');

function audioMime(bytes, name) {
    const ext = name.split('.').at(-1).toLowerCase();
    const tag = (offset, length) => bytes.toString('latin1', offset, offset + length);
    if (ext === 'm4a' && tag(4, 4) === 'ftyp' && ['M4A ', 'isom', 'mp42', 'mp41', 'M4B '].includes(tag(8, 4))) return audioTypes.m4a;
    if (ext === 'mp3' && (tag(0, 3) === 'ID3' || bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) return audioTypes.mp3;
    if (ext === 'wav' && tag(0, 4) === 'RIFF' && tag(8, 4) === 'WAVE') return audioTypes.wav;
    if (ext === 'ogg' && tag(0, 4) === 'OggS') return audioTypes.ogg;
    if (ext === 'flac' && tag(0, 4) === 'fLaC') return audioTypes.flac;
    if (ext === 'webm' && tag(0, 4) === '\x1a\x45\xdf\xa3') return audioTypes.webm;
    throw issue('无法识别录音格式，请使用 M4A、MP3、WAV、OGG、WebM 或 FLAC', 415);
}

function normalizeTranscript(result) {
    if (typeof result.text !== 'string' || !result.text.trim() || result.text.length > 450000) throw issue('服务返回的转写为空或超过长度限制', 502);
    const segments = [];
    if (Array.isArray(result.utterances)) {
        for (const item of result.utterances) {
            if (!item || typeof item.text !== 'string' || !item.text.trim() || !Number.isSafeInteger(item.start) || !Number.isSafeInteger(item.end)
                || item.start < 0 || item.end < item.start) continue;
            const speaker = typeof item.speaker === 'string' && /^[A-Za-z0-9]{1,8}$/.test(item.speaker) ? item.speaker : '';
            segments.push({ start: item.start, end: item.end, text: item.text.trim(), speaker });
        }
    }
    // Use the provider's complete transcript whenever its speaker output is absent or incomplete.
    const normalized = { text: result.text.trim(), segments };
    if (segments.length > 20000 || segments.some(item => item.text.length > 6000) || Buffer.byteLength(JSON.stringify(normalized)) > maxRecord / 2
        || segments.map(item => item.text).join('').replace(/\s/g, '') !== normalized.text.replace(/\s/g, '')) normalized.segments = [];
    return normalized;
}

class AudioTranscription {
    constructor({ documents, providers, blocked = () => false, directory, fetch = require('./workspace-network-transport').networkFetch, now = Date.now }) {
        Object.assign(this, { documents, providers, blocked, directory, fetch, now });
        this.operations = new Map();
        this.closed = false;
    }
    get active() { return this.operations.size; }
    async root() {
        const directory = this.directory || path.join(fs.realpathSync.native((await getSdk()).getAgentDir()), 'ohmybuddy-audio-transcripts');
        if (privateDir(directory) !== directory) throw issue('录音转写存储位置已变化', 409);
        return directory;
    }
    models() {
        if (!this.providers) return [];
        const state = this.providers.read();
        return (state.document.transcriptionModels || []).flatMap(model => {
            if (model.protocol !== protocol) return [];
            const provider = state.document.providers.find(item => item.id === model.providerId);
            if (!provider || !origins.has(provider.baseUrl) || provider.auth.mode === 'none') return [];
            if (!['universal-2', 'universal-3-pro'].includes(model.remoteModel)) return [];
            return [{ id: model.id, provider: provider.id, origin: provider.baseUrl, model: model.remoteModel, name: model.name,
                configurationRevision: state.revision, managedModelId: model.id }];
        });
    }
    model(record) {
        if (!record) return this.models()[0];
        return this.models().find(model => model.id === record.id && model.provider === record.provider && model.origin === record.origin && model.model === record.model);
    }
    async scope(input, worker) {
        if (!input || typeof input.id !== 'string' || !attachmentId.test(input.id)) throw issue('音频附件标识无效');
        const leave = this.documents.reserve();
        try {
            const authorized = await this.documents.authorized(input, { metadataOnly: true });
            const reference = authorized.reference;
            if (worker && authorized.initial.worker !== worker) throw issue('会话运行身份已变化', 409);
            if (reference.format !== 'file' || !Object.hasOwn(audioTypes, reference.name.split('.').at(-1).toLowerCase())) throw issue('请选择受支持的音频附件', 415);
            await this.documents.checkCurrent(input, authorized);
            return authorized;
        } finally { leave(); }
    }
    load(file, reference) {
        let record;
        try { record = JSON.parse(readSafe(file, maxRecord)); }
        catch (error) { if (error.code === 'ENOENT') return null; throw error; }
        if (record.version !== 1 || record.id !== reference.id || record.revision !== reference.revision
            || !['submitting', 'processing', 'done', 'failed', 'uncertain'].includes(record.state)
            || record.remoteId !== undefined && (typeof record.remoteId !== 'string' || !remoteId.test(record.remoteId))) throw issue('转写记录与录音不一致', 409);
        return record;
    }
    save(file, record) {
        atomicJson(file, record);
        return record;
    }
    run(id, operation) {
        if (this.closed || this.blocked()) throw issue('录音转写服务暂不可用', 503);
        if (this.operations.size >= 2) throw issue('转写服务正在处理其他录音，请稍后查看', 429);
        const task = Promise.resolve().then(operation).finally(() => this.operations.delete(id));
        this.operations.set(id, task);
        return task;
    }
    async request(model, key, route, options) {
        if (!key) throw issue('请先配置长录音转写服务的 API Key', 503);
        const response = await this.fetch(model.origin + route, { ...options, redirect: 'manual', signal: AbortSignal.timeout(90000), size: 16 * 1024 * 1024,
            headers: { ...options.headers, Authorization: key } });
        if (!response.ok) {
            response.body?.destroy?.();
            await response.body?.cancel?.();
            throw issue('转写服务暂时无法完成请求', 502);
        }
        return readJson(response, 16 * 1024 * 1024);
    }
    async submit(input, authorized, file, record, model) {
        let mayHaveSubmitted = false;
        try {
            const leave = this.documents.reserve();
            let bytes;
            try {
                bytes = await this.documents.bytes(authorized.object);
                audioMime(bytes, authorized.reference.name);
                await this.documents.checkCurrent(input, authorized);
            } finally { leave(); }
            await this.providers.withTranscription(model, async ({ key }) => {
                await this.documents.checkCurrent(input, authorized);
                if (this.blocked()) throw issue('转写服务暂不可用', 503);
                const uploaded = await this.request(model, key, '/v2/upload', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: bytes });
                const url = new URL(uploaded.upload_url);
                if (url.protocol !== 'https:' || url.username || url.password || url.port || !/(^|\.)assemblyai\.com$/.test(url.hostname) || url.href.length > 2000) throw issue('转写服务返回的音频地址无效', 502);
                await this.documents.checkCurrent(input, authorized);
                if (this.blocked()) throw issue('转写服务暂不可用', 503);
                mayHaveSubmitted = true;
                const result = await this.request(model, key, '/v2/transcript', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
                    audio_url: url.href, speech_models: [model.model], speaker_labels: true,
                    ...(record.language === 'auto' ? { language_detection: true } : { language_code: record.language })
                }) });
                if (typeof result.id !== 'string' || !remoteId.test(result.id)) throw issue('转写服务未返回有效任务标识', 502);
                this.save(file, { ...record, state: 'processing', remoteId: result.id, checkedAt: this.now() });
            });
        } catch {
            this.save(file, { ...record, state: mayHaveSubmitted ? 'uncertain' : 'failed' });
        }
    }
    async poll(file, record) {
        const model = this.model(record.backend);
        const checked = { ...record, checkedAt: this.now(), checkIssue: false };
        if (!model) return this.save(file, { ...checked, checkIssue: true });
        let result;
        try {
            result = await this.providers.withTranscription(model, ({ key }) => this.request(model, key, '/v2/transcript/' + record.remoteId, { method: 'GET' }));
        } catch { return this.save(file, { ...checked, checkIssue: true }); }
        if (result.id !== record.remoteId) return this.save(file, { ...checked, checkIssue: true });
        if (result.status === 'completed') {
            try { return this.save(file, { ...checked, state: 'done', transcript: normalizeTranscript(result) }); }
            catch { return this.save(file, { ...checked, state: 'failed', remoteComplete: true }); }
        }
        if (result.status === 'error') return this.save(file, { ...checked, state: 'failed', remoteComplete: true });
        return this.save(file, { ...checked, checkIssue: !['queued', 'processing'].includes(result.status) });
    }
    async operation(input, action, options = {}, worker) {
        const authorized = await this.scope(input, worker);
        const { reference } = authorized;
        const root = await this.root(), file = path.join(root, reference.id + '.json');
        await this.documents.checkCurrent(input, authorized);
        let record = this.load(file, reference);
        if (action === 'prepare') {
            const model = this.model();
            return { name: reference.name, ...(model && { backend: model.name, destination: model.origin, configurationRevision: model.configurationRevision }), ...(record && { existing: record.state }) };
        }
        if (action === 'start' && (!record || record.state === 'failed')) {
            if (!['auto', 'zh', 'en'].includes(options.language || 'auto') || options.confirmed !== true) throw issue('请确认转写与音频语言');
            const model = this.model();
            if (!model) throw issue('请在语音设置添加 AssemblyAI 录音文件转写模型', 503);
            if (options.destination !== model.origin || options.backend !== model.name || options.configurationRevision !== model.configurationRevision) throw issue('录音转写服务已变更，请重新确认', 409);
            if (!this.operations.has(reference.id)) {
                if (this.closed || this.blocked() || this.active >= 2) throw issue('录音转写服务繁忙，请稍后再试', 429);
                if (!record && fs.readdirSync(root).length >= 1000) throw issue('录音转写存储已达上限', 413);
                const { configurationRevision, managedModelId, ...backend } = model;
                record = this.save(file, { version: 1, id: reference.id, revision: reference.revision, state: 'submitting', backend, language: options.language || 'auto', startedAt: this.now() });
                void this.run(reference.id, () => this.submit(input, authorized, file, record, model)).catch(() => {});
            }
        }
        if (!record) return { state: 'ready' };
        if (record.state === 'processing' && action !== 'start' && !this.closed && !this.blocked() && this.now() - record.checkedAt >= 4000) {
            const pending = this.operations.get(reference.id);
            if (pending || this.active < 2) {
                await (pending || this.run(reference.id, () => this.poll(file, record)));
                record = this.load(file, reference);
            }
        }
        await this.documents.checkCurrent(input, authorized);
        const state = record.state === 'submitting' && !this.operations.has(reference.id) ? 'uncertain' : record.state;
        const view = { state, ...(record.checkIssue && { checkIssue: true }) };
        if (state === 'done' && action === 'read') {
            if (!worker) return { ...view, ...record.transcript };
            const start = options.start ?? 1;
            if (!Number.isSafeInteger(start) || start < 1 || start > 450001) throw issue('读取起点无效');
            const { text, segments } = record.transcript;
            if (!segments.length) {
                const page = text.slice(start - 1, start - 1 + 6000);
                return { ...view, text: page, total: text.length, unit: 'utf16', ...(start - 1 + page.length < text.length && { nextStart: start + page.length }) };
            }
            const page = [];
            let chars = 0;
            for (const segment of segments.slice(start - 1, start - 1 + 40)) {
                if (chars + segment.text.length > 6000 && page.length) break;
                page.push(segment); chars += segment.text.length;
            }
            return { ...view, segments: page, total: segments.length, unit: 'segments', ...(start - 1 + page.length < segments.length && { nextStart: start + page.length }) };
        }
        return view;
    }
    async dispose() {
        this.closed = true;
        await Promise.allSettled(this.operations.values());
    }
}

module.exports = { AudioTranscription, audioMime, audioTypes, normalizeTranscript, protocol };
