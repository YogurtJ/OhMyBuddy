const { setTimeout: delay } = require('node:timers/promises');
const { ChannelDeliveryError } = require('./delivery-errors');
const windowState = require('./reply-window');

function recipient(service, job) {
    if (service.stopping || service.isSuspended()) throw new ChannelDeliveryError('delivery-interrupted');
    const account = service.db.value.accounts.find(a => a.id === job.accountId);
    if (!account?.enabled || !account.allowedUsers.includes(job.peerId) || !service.bindingFor(job)
        || job.fullSource && !require('./result-delivery').accessible(service, job)
        || job.kind === 'cron' && service.canNotifyScheduled && !service.canNotifyScheduled(job.cronJobId)) {
        throw new ChannelDeliveryError('delivery-revoked');
    }
    const peer = service.db.value.peers.find(p => p.accountId === job.accountId && p.peerId === job.peerId);
    if (!peer?.contextToken) throw new ChannelDeliveryError('reply-context-missing');
    return { account, peer };
}
async function sendItem(service, job, operation) {
    for (let attempt = 0; ; attempt++) {
        const { account, peer } = recipient(service, job);
        try {
            const result = await operation(account, peer, () => {
                const current = recipient(service, job);
                if (current.account.token !== account.token || current.account.userId !== account.userId || current.account.baseUrl !== account.baseUrl) throw new ChannelDeliveryError('delivery-interrupted');
            });
            service.recordSent?.(account);
            return { receipt: result, peer };
        } catch (error) {
            if (error instanceof ChannelDeliveryError && error.reason === 'wechat-login-expired') service.expireLogin?.(account);
            // Remember which context WeChat refused; a newer inbound message may already have replaced it.
            if (error instanceof ChannelDeliveryError && error.reason === 'reply-context-expired') error.expiredPeer = peer;
            if (!(error instanceof ChannelDeliveryError) || !error.retryable || attempt >= 2) throw error;
            // Only a proved pre-send failure/rejection is retried. Never retry a
            // timeout/reset or use client_id as an undocumented idempotency key.
            service.updateJob(job.id, { reason: 'delivery-retrying', deliveryError: error.reason,
                platformCode: error.platformCode, retryCount: (service.job(job.id).retryCount || 0) + 1 });
            await delay(attempt === 0 ? 1000 : 3000, undefined, { signal: service.stopController?.signal });
        }
    }
}
const chunkHash = chunks => require('node:crypto').createHash('sha256').update(JSON.stringify(chunks)).digest('hex');
function failure(service, job, error, chunks) {
    const current = service.job(job.id);
    if (error instanceof ChannelDeliveryError && error.reason === 'reply-context-expired') {
        // -2 can reflect time or a consecutive-send limit. Only pause the refused epoch.
        if (error.expiredPeer) windowState.restricted(service, error.expiredPeer, !current.startupNotice);
        if (current.startupNotice || current.command === '/ping') {
            // Never queue a stale greeting or a ping acknowledgement for the next interaction.
            service.updateJob(job.id, { status: 'cancelled', reason: 'reply-context-expired', sendStarted: false,
                directReply: undefined, deliveryError: undefined, platformCode: error.platformCode });
            return;
        }
        const resume = chunks && current.sentChunks > 0 && current.sentChunks < chunks.length && !current.sentMedia;
        if (!resume && (current.sentChunks || current.sentMedia)) {
            // A follow-up attachment warning cannot be reconstructed as a body chunk.
            service.updateJob(job.id, { status: 'partial', reason: 'attachments-incomplete', deliveryError: undefined, platformCode: error.platformCode });
            return;
        }
        const attempts = (current.contextAttempts || 0) + 1;
        if (attempts < 3) {
            // Only an explicit rejection can leave a cursor at the first unaccepted
            // chunk. Preserve the exact segmentation proof, not another copy of the text.
            const renewed = !windowState.peerFor(service.db.value, job)?.contextExpiredAt;
            service.updateJob(job.id, { status: 'ready', reason: renewed ? 'reply-resuming' : 'reply-context-expired',
                contextAttempts: attempts, sendStarted: Boolean(resume), resumeHash: resume ? chunkHash(chunks) : undefined,
                deliveryError: undefined, platformCode: error.platformCode });
            return;
        }
    }
    if (current.startupNotice && error instanceof ChannelDeliveryError && error.reason === 'reply-context-missing') {
        service.updateJob(job.id, { status: 'cancelled', reason: 'reply-context-missing', sendStarted: false,
            directReply: undefined, deliveryError: undefined });
        return;
    }
    service.updateJob(job.id, { status: error instanceof ChannelDeliveryError ? (current.sentChunks || current.sentMedia ? 'partial' : 'failed') : 'uncertain',
        reason: error instanceof ChannelDeliveryError ? error.reason : 'delivery-unconfirmed',
        deliveryError: undefined, platformCode: error instanceof ChannelDeliveryError ? error.platformCode : undefined });
}
async function deliver(service, job, { chunks, mediaFiles, deliveryIssues, isStop, summaryOnly = false }) {
    const start = job.resumeHash ? job.sentChunks : 0;
    if (job.resumeHash && (chunkHash(chunks) !== job.resumeHash || !Number.isSafeInteger(start) || start < 1 || start >= chunks.length)) {
        service.updateJob(job.id, { status: 'partial', reason: 'reply-changed', directReply: undefined });
        return;
    }
    service.updateJob(job.id, { status: 'sending', sendStarted: true, summaryOnly, groupId: undefined, sentChunks: start, sentMedia: 0, deliveryIssues,
        reason: null, deliveryError: undefined, platformCode: undefined, retryCount: 0, nextAttemptAt: undefined, resumeHash: undefined });
    for (let i = start; i < chunks.length; i++) {
        let sent, text;
        try {
            sent = await sendItem(service, job, (a, p) => {
                text = i === chunks.length - 1 ? windowState.decorate(p, chunks[i], 1 + mediaFiles.length) : chunks[i];
                return service.adapter.send(a, p, text, `pivane-${job.id}-${i}`);
            });
        } catch (error) { failure(service, job, error, chunks); return; }
        // Keep storage outside the send catch: lost persistence is ambiguous,
        // even when the preceding API call returned a successful receipt.
        const platformId = sent.receipt?.message_id ? String(sent.receipt.message_id) : null;
        service.updateJob(job.id, { sentChunks: i + 1, lastPlatformMessageId: platformId,
            ...require('./quotes').receipt(service.job(job.id), platformId, chunks[i], i) }, { peer: sent.peer, warned: text !== chunks[i] });
    }
    const sendIssues = [];
    for (let i = 0; i < mediaFiles.length; i++) {
        let sent;
        try {
            sent = await sendItem(service, job, (a, p, check) => service.adapter.sendMedia(a, p, mediaFiles[i], `pivane-media-${job.id}-${i}`, check));
        } catch (error) {
            if (error instanceof ChannelDeliveryError && ['delivery-revoked', 'delivery-interrupted', 'wechat-login-expired', 'reply-context-missing'].includes(error.reason)) {
                failure(service, job, error); return;
            }
            // A media rejection alone does not prove the chat is restricted.
            // Only pause it if WeChat also refuses a text message.
            const reason = !(error instanceof ChannelDeliveryError) ? 'send-unconfirmed'
                : error.reason === 'reply-context-expired' ? 'wechat-rejected' : error.reason;
            service.deliveryIssue(deliveryIssues, mediaFiles[i].name, reason);
            service.deliveryIssue(sendIssues, mediaFiles[i].name, reason);
            service.updateJob(job.id, { deliveryIssues });
            // Other attachments are independent. Never retry this uncertain
            // item, but do not discard the remaining files in this reply.
            continue;
        }
        service.updateJob(job.id, { sentMedia: service.job(job.id).sentMedia + 1, lastPlatformMessageId: sent.receipt?.message_id ? String(sent.receipt.message_id) : null }, sent);
    }
    if (sendIssues.length) {
        let sent;
        try {
            sent = await sendItem(service, job, (a, p) => service.adapter.send(a, p, service.deliveryWarning(sendIssues)
                + '\n后续消息仍可正常使用，无需到网页放行。', `pivane-delivery-note-${job.id}`));
        } catch (error) { failure(service, job, error); return; }
        service.updateJob(job.id, { sentChunks: service.job(job.id).sentChunks + 1 }, sent);
    }
    service.updateJob(job.id, { status: isStop ? 'reviewed' : deliveryIssues.length ? 'partial' : 'delivered',
        reason: isStop ? 'stop-request' : deliveryIssues.length ? 'attachments-incomplete' : null,
        deliveryError: undefined, platformCode: undefined, directReply: undefined, deliverables: undefined, mediaPlans: undefined });
}
// Claim every source before sending a single digest. Restart while sending is
// uncertain for the whole group; a lost checkpoint never replays the message.
async function deliverBatch(service, batch) {
    const leader = batch.jobs[0];
    const valid = require('./result-delivery').validBatch;
    if (!valid(service, batch)) return;
    service.db.change(v => {
        for (const { id } of batch.jobs) Object.assign(v.jobs.find(j => j.id === id), {
            status: 'sending', sendStarted: true, summaryOnly: true, groupId: leader.id,
            sentChunks: 0, sentMedia: 0, reason: null, platformCode: undefined
        });
    });
    let sent, text;
    try {
        sent = await sendItem(service, leader, (a, p) => {
            if (!valid(service, batch, 'sending')) throw new ChannelDeliveryError('delivery-revoked');
            text = windowState.decorate(p, batch.text, 1);
            return service.adapter.send(a, p, text, `pivane-digest-${leader.id}`);
        });
    } catch (error) {
        for (const j of batch.jobs) failure(service, j, error);
        return;
    }
    try {
        service.db.change(v => {
            windowState.accepted(v, sent.peer, text !== batch.text);
            for (const { id } of batch.jobs) Object.assign(v.jobs.find(j => j.id === id), {
                status: 'delivered', sentChunks: id === leader.id ? 1 : 0, reason: null, deliveryError: undefined, platformCode: undefined
            });
        });
    } catch {
        for (const j of batch.jobs) failure(service, j, new Error('Digest receipt lost'));
    }
}
module.exports = { deliver, deliverBatch };
