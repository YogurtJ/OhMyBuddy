'use strict';
const { setTimeout: delay } = require('node:timers/promises');
const { ChannelDeliveryError } = require('./delivery-errors');
const STALE_PAUSE = 60 * 60 * 1000;
function diagnostics(service, id) {
    const map = service.connectionInfo ||= new Map();
    if (!map.has(id)) map.set(id, { failures: 0 });
    return map.get(id);
}
function sameLogin(service, account) {
    const now = service.db.value.accounts.find(a => a.id === account.id);
    return now?.enabled && now.token === account.token && now.baseUrl === account.baseUrl && now.userId === account.userId;
}
function expireLogin(service, account) {
    if (!sameLogin(service, account)) return;
    const info = diagnostics(service, account.id);
    info.loginExpired = true;
    info.retryAt = Date.now() + STALE_PAUSE;
    service.connections.set(account.id, 'expired');
}
async function poll(service, id, signal) {
    let announced = false, timeout = 35000;
    const info = diagnostics(service, id);
    const wait = ms => delay(ms, undefined, { signal });
    const stopped = () => signal.aborted || service.stopping || service.error;
    while (!stopped()) {
        const account = service.db.value.accounts.find(a => a.id === id);
        if (!account?.enabled) return;
        if (service.isSuspended() || service.mutating) { await wait(500); continue; }
        if (info.retryAt > Date.now()) { await wait(info.retryAt - Date.now()); continue; }
        if (!announced) {
            // Lifecycle notification is advisory; it is not a health check.
            try {
                const reply = await service.adapter.notify(account, true);
                info.startNoticeFailed = Boolean(reply?.ret || reply?.errcode);
            } catch { info.startNoticeFailed = true; }
            announced = true;
            if (stopped() || !sameLogin(service, account) || service.isSuspended()) continue;
            if (service.startupAccounts?.delete(id)) {
                await service.reconciling;
                if (stopped() || !sameLogin(service, account) || service.isSuspended()) continue;
                // A startup greeting must never borrow a context from the first new message.
                if (!info.startNoticeFailed) {
                    try { service.admitStartupNotices(id); service.pump(); }
                    catch { service.error = '渠道消息记录保存失败，已停止接收与投递，请核对数据文件。'; return; }
                }
            }
        }
        let result;
        try { result = await service.adapter.poll(account, signal, timeout); }
        catch (error) {
            if (stopped() || !sameLogin(service, account)) continue;
            info.failures++;
            if (error instanceof ChannelDeliveryError && error.reason === 'wechat-login-expired') expireLogin(service, account);
            else if (!(info.retryAt > Date.now())) {
                service.connections.set(id, info.loginExpired ? 'expired' : 'error');
                info.retryAt = Date.now() + Math.min(30000, 1000 * 2 ** Math.min(info.failures, 5));
            }
            continue;
        }
        if (stopped() || !sameLogin(service, account) || service.isSuspended()) continue;
        // Preserve the transport deadline (40s including body) even on a bad hint.
        const hint = result.longpolling_timeout_ms;
        if (Number.isSafeInteger(hint) && hint > 0) timeout = Math.min(35000, Math.max(5000, hint));
        try {
            service.receive(id, result);
            if (info.retryAt > Date.now()) continue; // A concurrent send reported stale credentials.
            Object.assign(info, { lastPollAt: Date.now(), failures: 0, retryAt: undefined, loginExpired: false });
            service.connections.set(id, 'connected');
        } catch { service.error = '渠道消息记录保存失败，已停止接收与投递，请核对数据文件。'; return; }
        await wait(250);
    }
}
module.exports = { poll, diagnostics, expireLogin, sameLogin };
