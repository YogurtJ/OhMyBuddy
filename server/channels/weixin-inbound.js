'use strict';
// The durable queue only needs bounded download descriptors, never the complete iLink envelope.
const MAX_MEDIA_BYTES = 16 * 1024 * 1024;
const MAX_ENCODED = 24 * 1024 * 1024;
const MAX_FILES = 4;
const MAX_QUOTE = 4000;
const notices = {
    'unsupported-message': '目前支持文字、图片、带转写的语音和文件私聊，请换一种方式发送。',
    'voice-unavailable': '这条语音没有可用的转写，请改发文字。',
    'file-invalid': '文件名、大小或下载信息无效，请检查文件后重新发送（单个不超过 16 MiB）。',
    'image-invalid': '无法读取微信图片，请检查格式和大小后重发。',
    'images-limit': '图片过多或总体积过大，请减少图片数量或压缩后重新发送。',
    'input-limit': '单条消息最多 4 个文件、6 张图片和 40000 字，请分开发送。',
    'queue-full': '待处理消息已满，请稍后重发。',
    'empty-message': '没有收到可处理的正文或附件，请重新发送。',
    'file-failed': '文件下载、校验或保存失败，请检查文件与上传额度后重发。',
    'asr-failed': '语音转写未成功或结果未确认，不会自动重试，请改发文字。',
    'command-text-only': '操作指令和授权请单独发送纯文字，不要使用语音、引用或附件。'
};
function validId(value) { return typeof value === 'string' && value.length > 0 && value.length <= 256 && !/[\x00-\x1f]/.test(value); }
function validName(name) {
    return typeof name === 'string' && name.length <= 240 && name.trim() && !/[. ]$/.test(name)
        && !/[\x00-\x1f\x7f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/.test(name)
        && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name);
}
function descriptor(media, imageKey) {
    const field = (s, max) => typeof s === 'string' && s.length <= max ? s : '';
    const encryptQueryParam = field(media?.encrypt_query_param, 4096), fullUrl = field(media?.full_url, 4096);
    const aesKey = typeof imageKey === 'string' && /^[0-9a-f]{32}$/i.test(imageKey)
        ? Buffer.from(imageKey, 'hex').toString('base64') : field(media?.aes_key, 256);
    return (encryptQueryParam || fullUrl) && (aesKey || !media?.aes_key && !imageKey) ? { encryptQueryParam, fullUrl, aesKey } : null;
}
function message(raw) {
    if (!raw || raw.group_id || raw.room_id || raw.message_type !== 1 || raw.message_state !== undefined && raw.message_state !== 2
        || !validId(raw.from_user_id) || !validId(String(raw.message_id ?? '')) || !Array.isArray(raw.item_list)
        || raw.context_token != null && (typeof raw.context_token !== 'string' || raw.context_token.length > 8192)) return null;
    const base = { messageId: String(raw.message_id), peerId: raw.from_user_id, contextToken: raw.context_token || null };
    const reject = reason => ({ ...base, text: '', images: [], files: [], unsupported: true, reason });
    const images = [], files = [], parts = [];
    let voice = false, audio, quoteText = '', quoteId, quoted = false;
    if (raw.item_list.length > 64) return reject('input-limit');
    for (const item of raw.item_list) {
        const ref = item?.ref_msg;
        if (ref && !quoted) {
            quoted = true;
            const original = ref.message_item;
            const id = String(ref.svr_id ?? original?.msg_id ?? '');
            if (validId(id)) quoteId = id;
            quoteText = [ref.title, original?.text_item?.text, original?.voice_item?.text, original?.file_item?.file_name]
                .filter(s => typeof s === 'string' && s.trim()).join(' | ').slice(0, MAX_QUOTE);
        }
        if (item?.type === 1 && typeof item.text_item?.text === 'string') parts.push(item.text_item.text);
        else if (item?.type === 3) {
            voice = true;
            const text = item.voice_item?.text;
            if (typeof text === 'string' && text.trim()) parts.push(text);
            else {
                // Fallback transcription is only for a single voice note, never partial input.
                audio = descriptor(item.voice_item?.media);
                if (!audio?.aesKey || raw.item_list.length !== 1) return reject('voice-unavailable');
            }
        } else if (item?.type === 2) {
            const image = descriptor(item.image_item?.media, item.image_item?.aeskey);
            if (!image) return reject('image-invalid');
            if (images.push(image) > 6) return reject('images-limit');
        } else if (item?.type === 4) {
            const file = item.file_item, media = descriptor(file?.media);
            if (!media?.aesKey || !validName(file.file_name) || file.len != null && (!/^\d{1,9}$/.test(String(file.len))
                || Number(file.len) < 1 || Number(file.len) > MAX_MEDIA_BYTES)) return reject('file-invalid');
            files.push({ ...media, name: file.file_name, ...(file.len != null ? { size: Number(file.len) } : {}) });
            if (files.length > MAX_FILES) return reject('input-limit');
        } else return reject('unsupported-message');
    }
    const text = parts.join('\n');
    if (text.length > 40000) return reject('input-limit');
    return { ...base, text, voice, audio, quoted, quoteId, quoteText, images, files, unsupported: false };
}
function plain(input) {
    return !input.voice && !input.audio && !input.quoted && !input.quoteText && !input.quoteId && !input.files?.length && !input.images?.length && !input.unsupported;
}
function releaseInput(job) {
    for (const key of ['text', 'files', 'images', 'audio', 'quoteText', 'quoteId', 'quoted', 'voice', 'asrRevision']) delete job[key];
}
// Never let a late download or parse overwrite cancellation or follow a different binding.
async function prepare(service, job, session, valid) {
    const images = [], uploads = [];
    let encoded = 0, error = 'image-invalid';
    try {
        for (const ref of job.images || []) {
            if (!valid()) return null;
            const image = await service.adapter.downloadImage(ref);
            encoded += image.data.length;
            if (encoded > MAX_ENCODED) return { error: 'images-limit' };
            images.push(image);
        }
        error = 'file-failed';
        for (const [index, ref] of (job.files || []).entries()) {
            if (!valid()) return null;
            const bytes = await service.adapter.downloadFile(ref);
            if (!valid()) return null;
            const uploaded = await service.documents.upload({ cwd: session.cwd, sessionId: session.id,
                requestId: `weixin-${job.id}-${index}`, name: ref.name }, bytes, { admit: valid });
            uploads.push(uploaded.reference);
        }
        return { images, uploads };
    } catch (cause) {
        if (!valid() || cause.code === 'DOCUMENT_BUSY') return null;
        return { error };
    }
}
// A separate, opt-in upload to the selected ASR destination. Commit the intent before
// the billable call, and leave an interrupted intent non-replayable on restart.
async function transcribe(service, job, valid) {
    const account = () => service.db.value.accounts.find(a => a.id === job.accountId);
    const consent = account()?.voiceAsr;
    const allowed = () => valid() && consent && account()?.userId === job.peerId && account()?.voiceAsr?.id === job.asrRevision;
    if (!allowed()) return { error: 'voice-unavailable' };
    let started = false;
    try {
        const bytes = await service.adapter.downloadFile(job.audio);
        if (!allowed()) return { error: 'voice-unavailable' };
        const audio = { format: bytes.toString('ascii', 0, 4) === 'RIFF' ? 'wav' : 'mp3', data: bytes.toString('base64') };
        require('../pi-transcription-service').audioBytes(audio);
        service.updateJob(job.id, { status: 'dispatching', transcribing: true });
        started = true;
        const { text } = await service.transcription.transcribe({ confirmed: true, requestId: `weixin-${job.id}`, audio,
            modelId: consent.modelId, revision: consent.revision, language: 'auto' }, allowed);
        if (!allowed() || !text.trim() || text.length > 40000) return { error: 'asr-failed' };
        return { text };
    } catch { return { error: started ? 'asr-failed' : 'voice-unavailable' }; }
}
module.exports = { message, validId, validName, plain, releaseInput, prepare, transcribe, notices, MAX_MEDIA_BYTES, MAX_ENCODED, MAX_FILES, MAX_QUOTE };
