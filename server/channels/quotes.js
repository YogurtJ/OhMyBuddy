'use strict';
const { createHash } = require('node:crypto');
const { nativeInputIndex, nativeMessage } = require('../pi-native-input');
const { outcome } = require('./turn-results');
const { threadOutcome } = require('./thread-results');
const { validId, MAX_QUOTE, MAX_ENCODED } = require('./weixin-inbound');
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const identity = (account, peer, id) => digest(['weixin', account, peer, id]);

// Index delivered text by its returned platform ID and exact chunk, not by title,
// not by a global message ID, and never with a second copy of the reply.
function receipt(job, platformId, chunk, index) {
    if (!validId(platformId) || job.kind && job.kind !== 'thread' || typeof job.directReply === 'string' || index >= 40) return {};
    return { quoteParts: [...(job.quoteParts || []), { id: identity(job.accountId, job.peerId, platformId), index, hash: digest(chunk) }] };
}
function lookup(jobs, job) {
    if (!job.quoted) return undefined;
    const result = { text: job.quoteText || '' };
    if (!job.quoteId) return result;
    const id = identity(job.accountId, job.peerId, job.quoteId);
    for (const old of jobs) {
        if (old.id === job.id) break;
        if (old.accountId !== job.accountId || old.peerId !== job.peerId || old.bindingId !== job.bindingId
            || old.target?.cwd !== job.target.cwd || old.target?.sessionId !== job.target.sessionId) continue;
        if (old.id === id) return { ...result, input: id };
        const part = old.quoteParts?.find(p => p.id === id);
        if (part) return { ...result, reply: old.turnId || old.id, thread: old.kind === 'thread', part };
    }
    return result;
}
function resolve(manager, input, canSeeImages) {
    const quote = input.quote;
    if (!quote) return {};
    const inline = String(quote.text || '').slice(0, MAX_QUOTE);
    const unavailable = { text: inline || '（引用内容不可用，请勿猜测）' };
    try {
        const branch = manager.getBranch();
        if (quote.input) {
            const index = nativeInputIndex(branch, input.sessionId);
            const entry = branch.findLast(e => e.details?.messageId === quote.input && e.details.peerId === input.peerId && index.channels.has(e.id));
            if (!entry || index.edits.has(entry.id)) return unavailable;
            const content = nativeMessage(entry, index)?.content;
            const text = (Array.isArray(content) ? content[0]?.text || '' : content || '').slice(0, MAX_QUOTE);
            const result = { text: [inline, text !== inline && text].filter(Boolean).join('\n').slice(0, MAX_QUOTE) || unavailable.text };
            if (Array.isArray(content) && content.length > 1 && canSeeImages && !input.images?.length) {
                const { SessionImages } = require('../pi-session-images');
                const restored = new SessionImages().content(content.slice(1), 'restore', { bytes: 0, max: MAX_ENCODED * 3 / 4 });
                if (restored.every(b => b.type === 'image' && typeof b.data === 'string')
                    && restored.reduce((n, b) => n + b.data.length, 0) <= MAX_ENCODED) result.images = restored;
            }
            if (entry.details.imageCount && !result.images) result.text += '\n（引用图片未附加）';
            return result;
        }
        if (quote.reply && !inline) {
            const original = (quote.thread ? threadOutcome : outcome)(manager, quote.reply);
            if (original?.status !== 'completed' || branch.some(e => e.type === 'context_edit' && e.targetId === original.replyEntryId)) return unavailable;
            const chunk = original.body.match(/[\s\S]{1,1800}/gu)?.[quote.part.index];
            if (chunk && digest(chunk) === quote.part.hash) return { text: chunk };
        }
    } catch { /* A stale attachment is never grounds to drop a new request. */ }
    return unavailable;
}
module.exports = { receipt, lookup, resolve };
