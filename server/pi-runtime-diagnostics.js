const { outputRedactor } = require('./pi-update-output');
const MAX_ROWS = 50, MAX_MESSAGE = 2000, MAX_BYTES = 32 * 1024;
const installed = new WeakSet();

// Diagnostics are a bounded, disposable view of this runtime, never session entries.
function diagnosticRows(values, redact = text => text) {
    const rows = []; let bytes = 2;
    for (const value of Array.isArray(values) ? values.slice(0, MAX_ROWS) : []) {
        if (!['error', 'warning', 'info'].includes(value?.type) || typeof value.message !== 'string') continue;
        const message = redact(value.message.slice(0, 16384)).slice(0, MAX_MESSAGE);
        if (!message.trim()) continue;
        const row = { type: value.type, message };
        bytes += Buffer.byteLength(JSON.stringify(row)) + (rows.length ? 1 : 0);
        if (bytes > MAX_BYTES) break;
        rows.push(row);
    }
    return rows;
}

function reasoningDropsNotice(settings) {
    if (typeof settings?.getNotices === 'function') return Boolean(settings.getNotices()?.reasoningDrops);
    const explicit = settings?.getSettings?.()?.notices?.reasoningDrops;
    if (typeof explicit === 'boolean') return explicit;
    return typeof settings?.getShowCacheMissNotices === 'function' ? Boolean(settings.getShowCacheMissNotices()) : false;
}

function runtimeNotices(runtime) {
    return { reasoningDrops: reasoningDropsNotice(runtime?.services?.settingsManager) };
}

// Pi 1.6 calls this public method after runtime replacement. Consume the startup
// batch here too, so warnings do not repeat when the first replacement happens.
function installRuntimeDiagnostics(runtime, { token, emit, write = text => process.stderr.write(text), env = process.env }) {
    if (installed.has(runtime)) return;
    installed.add(runtime);
    const take = runtime.takeUnreportedDiagnostics.bind(runtime), redact = outputRedactor(env);
    let reportedNoticesKey = null;
    runtime.takeUnreportedDiagnostics = () => {
        const values = take();
        const diagnostics = diagnosticRows(values, redact);
        const notices = runtimeNotices(runtime);
        const noticesKey = JSON.stringify(notices);
        if (token && (diagnostics.length || noticesKey !== reportedNoticesKey)) {
            reportedNoticesKey = noticesKey;
            emit({ type: 'ohmybuddy_runtime_diagnostics', token,
                sessionId: runtime.session.sessionManager.getSessionId(), diagnostics, notices });
        }
        return values;
    };
    for (const row of diagnosticRows(runtime.takeUnreportedDiagnostics(), redact)) write(`${row.type}: ${row.message}\n`);
}

class PiRuntimeDiagnostics {
    constructor(worker) { this.worker = worker; this.rows = []; this.notices = { reasoningDrops: false }; }
    handle(event) {
        if (event.type !== 'ohmybuddy_runtime_diagnostics') return false;
        const worker = this.worker;
        // Consume unknown and late private frames even when they cannot be accepted.
        if (worker.exited || event.token !== worker.navigationToken || !/^[a-f0-9-]{36}$/.test(event.sessionId || '')
            || !worker.noSession && event.sessionId !== worker.sessionId) return true;
        const rows = diagnosticRows(event.diagnostics);
        const prevReasoningDrops = this.notices.reasoningDrops;
        const nextReasoningDrops = event.notices && typeof event.notices === 'object' && typeof event.notices.reasoningDrops === 'boolean'
            ? event.notices.reasoningDrops : prevReasoningDrops;
        const noticesChanged = nextReasoningDrops !== prevReasoningDrops;
        this.notices = { reasoningDrops: nextReasoningDrops };
        const merged = new Map([...this.rows, ...rows].map(row => [JSON.stringify(row), row]));
        this.rows = diagnosticRows([...merged.values()].slice(-MAX_ROWS));
        if (rows.length || noticesChanged) {
            worker._broadcast({ type: 'gateway_runtime_diagnostics', diagnostics: this.snapshot(), notices: this.noticesSnapshot() });
        }
        return true;
    }
    snapshot() { return this.rows.map(row => ({ ...row })); }
    noticesSnapshot() { return { ...this.notices }; }
}
module.exports = { diagnosticRows, reasoningDropsNotice, installRuntimeDiagnostics, PiRuntimeDiagnostics };
