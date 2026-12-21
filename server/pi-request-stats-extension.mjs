import { performance } from 'node:perf_hooks';

// Counts cover the same successful provider requests as the timer. A missing
// component makes the token breakdown unknown for the segment, not zero.
function emptyUsage() {
    return { input: 0, cacheRead: 0, cacheWrite: 0, reportedUsd: 0, estimatedUsd: 0,
        reportedRequests: 0, estimatedRequests: 0, unpricedRequests: 0 };
}

function addUsage(sum, message, outputTokens) {
    if (!sum) return null;
    const usage = message.usage;
    for (const key of ['input', 'cacheRead', 'cacheWrite']) {
        if (!Number.isSafeInteger(usage[key]) || usage[key] < 0 || usage[key] > 1e9) return null;
        sum[key] += usage[key];
    }
    if (!Number.isSafeInteger(sum.input + sum.cacheRead + sum.cacheWrite + outputTokens)) return null;
    const amount = usage.cost?.total;
    if (!Number.isFinite(amount) || amount < 0 || amount > 1e9) sum.unpricedRequests++;
    else if (usage.cost.totalFromProvider === true) {
        sum.reportedUsd += amount;
        sum.reportedRequests++;
    } else if (amount > 0 && (!message.pivaneSpeed || Number.isFinite(message.pivaneSpeed.costMultiplier))) {
        // The speed extension has already applied any known multiplier once.
        sum.estimatedUsd += amount;
        sum.estimatedRequests++;
    } else sum.unpricedRequests++;
    return sum;
}

// Only boundary hooks: no stream-delta handlers, timers, history scans or extra
// writes. Pi persists this small snapshot with its normal assistant message.
export function registerRequestStats(pi, { now = () => performance.now() } = {}) {
    let active = false, compacting = false, started;
    let outputTokens = 0, requestMs = 0, requests = 0, excludedRequests = 0;
    let totals, firstRequest, toolStart, toolMs, tools, timingValid;
    const activeTools = new Set();
    const reset = () => {
        started = undefined;
        totals = emptyUsage();
        firstRequest = toolStart = undefined;
        toolMs = tools = 0;
        activeTools.clear();
        timingValid = true;
        outputTokens = requestMs = requests = excludedRequests = 0;
    };
    pi.on('agent_start', () => {
        // Automatic overflow recovery/retries emit another agent_start before
        // agent_settled. Preserve the same run's totals across those starts.
        if (!active) reset();
        active = true;
    });
    pi.on('message_start', event => {
        // Steering/follow-up user messages begin a new visible reply segment.
        if (event.message?.role === 'user') reset();
    });
    pi.on('before_provider_request', () => {
        if (active && !compacting && started === undefined) {
            started = now();
            firstRequest ??= started;
        }
        // A transport retry within this message retains the original start;
        // its request time includes transport retry/backoff, not tool waiting.
    });
    // Measure the union of top-level tool intervals. Child calls already run
    // inside a parent interval. Drop the timing split if a boundary is missing.
    pi.on('tool_execution_start', event => {
        if (!active || !timingValid || firstRequest === undefined || event.parentToolCallId) return;
        const id = event.toolCallId;
        if (typeof id !== 'string' || !id || id.length > 1024 || activeTools.size >= 1024 || activeTools.has(id)) {
            timingValid = false; return;
        }
        if (!activeTools.size) toolStart = now();
        activeTools.add(id); tools++;
    });
    pi.on('tool_execution_end', event => {
        if (!active || !timingValid || firstRequest === undefined || event.parentToolCallId) return;
        if (!activeTools.delete(event.toolCallId)) { timingValid = false; return; }
        if (!activeTools.size) {
            const elapsed = now() - toolStart;
            if (Number.isFinite(elapsed) && elapsed >= 0) toolMs += elapsed;
            else timingValid = false;
        }
    });
    pi.on('session_before_compact', () => { compacting = true; started = undefined; });
    const compactDone = () => { compacting = false; started = undefined; };
    pi.on('session_compact', compactDone);
    pi.on('session_compact_failed', compactDone);
    pi.on('message_end', event => {
        const message = event.message;
        if (!active || compacting || message?.role !== 'assistant') return;
        const end = started === undefined ? NaN : now();
        const elapsed = end - started;
        if (!Number.isFinite(elapsed) || elapsed < 0) timingValid = false;
        started = undefined;
        const usage = message.usage, output = usage?.output;
        // All-zero usage is also Pi's fallback when the provider omits usage.
        const valid = ['stop', 'length', 'toolUse'].includes(message.stopReason)
            && Number.isFinite(elapsed) && elapsed > 0
            && Number.isSafeInteger(output) && output >= 0
            && (output > 0 || Number.isFinite(usage?.totalTokens) && usage.totalTokens > 0);
        if (valid && Number.isSafeInteger(outputTokens + output) && Number.isFinite(requestMs + elapsed)) {
            outputTokens += output; requestMs += elapsed; requests++;
            totals = addUsage(totals, message, outputTokens);
        } else excludedRequests++;
        const elapsedMs = end - firstRequest;
        const measured = valid && timingValid && !activeTools.size && Number.isFinite(elapsedMs)
            && elapsedMs >= requestMs && toolMs <= elapsedMs && ['stop', 'length'].includes(message.stopReason);
        return { message: { ...message, pivaneRequestStats: {
            version: 1, outputTokens, requestMs, requests, excludedRequests,
            ...(measured ? { timing: { elapsedMs, toolMs, tools } } : {}),
            ...(totals && requests ? { usage: { ...totals } } : {})
        } } };
    });
    const clear = () => { active = compacting = false; reset(); };
    for (const event of ['agent_settled', 'session_start', 'session_switch', 'session_tree', 'session_shutdown']) pi.on(event, clear);
}
