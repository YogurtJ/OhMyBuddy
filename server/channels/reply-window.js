'use strict';
const { randomUUID } = require('node:crypto');
const { waitingForContext } = require('./store');
const { sameLogin } = require('./weixin-poll');
const DAY = 86400000;
const WARNING = 8; // Observed limits vary. Never block a send based on this estimate.
const hint = '\n\n💡 连续推送较多，微信可能限制后续消息。单独回复 /ping 可更新接收上下文。';
function peerFor(v, job) {
    return v.peers.find(p => p.accountId === job.accountId && p.peerId === job.peerId);
}
function matches(peer, used) {
    return peer && used && peer.contextToken === used.contextToken && peer.replyEpoch === used.replyEpoch;
}
function renewal(peer, token) {
    peer.contextToken = token;
    peer.replyEpoch = randomUUID();
    peer.sentSinceInbound = 0;
    delete peer.contextExpiredAt;
    delete peer.warned;
}
function accepted(v, used, warned) {
    const peer = peerFor(v, used);
    if (!matches(peer, used)) return;
    peer.sentSinceInbound = (peer.sentSinceInbound || 0) + 1;
    peer.lastSentAt = Date.now();
    if (warned) peer.warned = true;
}
function decorate(peer, text, remaining) {
    if (peer.warned || (peer.sentSinceInbound || 0) + remaining < WARNING || [...text].length + [...hint].length > 1800) return text;
    return text + hint;
}
function restricted(service, used, notify = true) {
    const peer = peerFor(service.db.value, used);
    if (!matches(peer, used) || peer.contextExpiredAt) return;
    const at = Date.now();
    const alert = notify && (!peer.lastRestrictionAlert || at - peer.lastRestrictionAlert >= 15 * 60000);
    service.db.change(v => {
        const p = peerFor(v, used);
        p.contextExpiredAt = at;
        if (alert) p.lastRestrictionAlert = at;
    });
    if (alert && service.onRestricted) {
        const task = Promise.resolve().then(() => service.onRestricted()).catch(() => {});
        service.track(task);
    }
}
// An interactive prompt belongs to the running worker, not a new result job. Only
// account for a confirmed send; never put an approval code in a durable retry queue.
function prompt(service, account, peer, text, clientId) {
    if (peer.contextExpiredAt) return;
    service.track((async () => {
        try {
            await service.adapter.send(account, peer, text, clientId);
            if (!sameLogin(service, account)) return;
            service.recordSent(account);
            service.db.change(v => accepted(v, peer, false));
        } catch (error) {
            if (!sameLogin(service, account)) return;
            if (error.reason === 'reply-context-expired') restricted(service, peer);
            if (error.reason === 'wechat-login-expired') service.expireLogin(account);
        }
    })().catch(() => {}));
}
function held(job) { return waitingForContext(job) || job.status === 'ready' && (job.resuming || job.contextAttempts > 0); }
function expire(job, now) { return held(job) && now - (job.at || 0) > DAY; }
function resume(v, peer, now) {
    for (const j of v.jobs) {
        if (j.accountId !== peer.accountId || j.peerId !== peer.peerId || !held(j) || expire(j, now)) continue;
        j.resuming = true;
        if (waitingForContext(j)) j.reason = 'reply-resuming';
    }
}
function snapshot(v) {
    if (!v) return [];
    const pending = new Map();
    for (const j of v.jobs) if (waitingForContext(j)) {
        const key = JSON.stringify([j.accountId, j.peerId]);
        pending.set(key, (pending.get(key) || 0) + 1);
    }
    return v.peers.map(({ accountId, peerId, lastSeenAt, lastSentAt, sentSinceInbound = 0, contextExpiredAt }) => ({
        accountId, peerId, lastSeenAt, lastSentAt, sentSinceInbound, restricted: Boolean(contextExpiredAt),
        highUsage: sentSinceInbound >= WARNING, waitingCount: pending.get(JSON.stringify([accountId, peerId])) || 0
    }));
}
module.exports = { DAY, peerFor, renewal, accepted, decorate, restricted, prompt, held, expire, resume, snapshot };
