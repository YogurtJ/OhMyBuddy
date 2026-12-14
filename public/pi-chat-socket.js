// One instance per main WebSocket. The workbench owns connection generations,
// navigation and reconnect policy. This module owns only protocol state.
((root, factory) => {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.PiChatSocket = api;
})(globalThis, () => {
    'use strict';
    const immediate = new Set(['gateway_session_deleted', 'gateway_session_removing', 'gateway_session_moving', 'gateway_session_moved', 'gateway_runtime_ended']);
    let nextRequestId = 1;

    function create({ socket, translate, onEvent, onOverflow }) {
        const requests = new Map();
        let buffered = [], characters = 0, cursor = null, closed = false;
        function request(type, payload = {}, timeoutMs = 45000) {
            if (closed || socket.readyState !== 1) return Promise.reject(new Error(translate('Agent 尚未连接')));
            const id = `browser-${nextRequestId++}`;
            return new Promise((resolve, reject) => {
                const timer = setTimeout(() => {
                    requests.delete(id);
                    reject(Object.assign(new Error(translate('{0} 请求超时', type)), { deliveryUnknown: true }));
                }, timeoutMs);
                requests.set(id, { resolve, reject, timer });
                try { socket.send(JSON.stringify({ ...payload, id, type })); }
                catch (error) { clearTimeout(timer); requests.delete(id); reject(error); }
            });
        }
        function response(record) {
            const pending = requests.get(record.id);
            if (!pending) return; // Late acknowledgements never become live events.
            requests.delete(record.id);
            clearTimeout(pending.timer);
            if (record.success) return pending.resolve(record.data);
            const message = record.error || translate('{0}失败', record.command || translate('请求'));
            const deliveryUnknown = ['RPC_TIMEOUT', 'EPIPE', 'ECONNRESET'].includes(record.errorCode)
                || /timed out|timeout|exited|closed|EPIPE|ECONNRESET|not running/i.test(message);
            pending.reject(Object.assign(new Error(translate(message)), { errorCode: record.errorCode, deliveryUnknown }));
        }
        function close(reason) {
            closed = true;
            buffered = null;
            for (const pending of requests.values()) {
                clearTimeout(pending.timer);
                pending.reject(Object.assign(new Error(reason), { deliveryUnknown: true }));
            }
            requests.clear();
        }
        function dispatch(event, bootstrap) {
            if (cursor && event.webRuntimeId) {
                if (event.webRuntimeId !== cursor.runtimeId || !Number.isSafeInteger(event.webSequence)) return;
                if (event.webSequence <= cursor.sequence) {
                    // Snapshots do not include one-off extension notices.
                    if (bootstrap && (event.type === 'extension_error' || event.type === 'extension_ui_request' && event.method === 'notify')) onEvent(event);
                    return;
                }
                cursor.sequence = event.webSequence;
            }
            onEvent(event);
        }
        function receive(raw) {
            if (closed) return;
            let record;
            try { record = JSON.parse(raw); } catch { return; }
            if (typeof record?.type !== 'string') return;
            if (record.type === 'response') return response(record);
            if (immediate.has(record.type)) return onEvent(record);
            if (!buffered) return dispatch(record, false);
            characters += raw.length;
            if (characters > 8 * 1024 * 1024 || buffered.length >= 10000) {
                const reason = translate('初始化期间事件过多，请重新打开线程');
                close(reason);
                onOverflow(reason);
                return;
            }
            buffered.push(record);
        }
        function activate(live) {
            if (closed || !buffered) return;
            if (live?.runtimeId && Number.isSafeInteger(live.sequence)) cursor = { runtimeId: live.runtimeId, sequence: live.sequence };
            const events = buffered;
            buffered = null;
            for (const event of events) {
                if (closed) break;
                dispatch(event, true);
            }
        }
        return { request, receive, activate, close };
    }
    return { create };
});
