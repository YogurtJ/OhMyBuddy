// Read-only, revision-bound pages of a native branch. Live threads use the prefix
// omitted by compaction. Earlier Bot generations use the whole branch.
const { createHash } = require('node:crypto');
const { nativeInputIndex } = require('./pi-native-input');
const { indexTurn, fullTurn, summarizeTurn, selectProcessSteps, processRow } = require('./pi-history-archive-turn');
const PAGE_SIZE = 100, PAGE_BYTES = 160 * 1024, DETAIL_BYTES = 192 * 1024;
const bytes = value => Buffer.byteLength(JSON.stringify(value));
const error = (message, code = 'HISTORY_INVALID') => Object.assign(new Error(message), { code });
const integer = value => Number.isSafeInteger(value) && value >= 0;
function validateArchiveRequest(input = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw error('压缩前查询参数无效');
    const view = input.view ?? 'index', offset = input.offset ?? 0, revision = input.revision;
    if (!['index', 'turns', 'process'].includes(view)) throw error('压缩前查询视图无效');
    if (revision !== undefined && (typeof revision !== 'string' || !/^[a-f0-9]{64}$/.test(revision))) throw error('压缩前记录修订无效');
    if (view === 'turns') {
        if (!integer(input.start) || !integer(input.end) || input.start >= input.end || input.end - input.start > 24 || !revision) throw error('压缩前回合范围无效');
        return { view, start: input.start, end: input.end, revision };
    }
    if (!integer(offset) || (view === 'index' && offset > 50000) || (view === 'process' && (!integer(input.index) || !revision)) || (offset > 0 && !revision)) throw error('压缩前分页位置无效');
    return { view, offset, revision, ...(view === 'process' ? { index: input.index } : {}) };
}
function startKind(entry) {
    if (entry.type === 'compaction' || entry.type === 'branch_summary') return 'summary';
    if (entry.type === 'custom_message' && entry.display !== false) return 'agent';
    if (entry.type === 'message' && entry.message?.role === 'user') return 'user';
    if (entry.type === 'message' && entry.message?.role === 'custom' && entry.message.display === true) return 'agent';
    return null;
}

function selectTurns(branch, cut, compaction, first, end, check) {
    const turns = [];
    let total = 0, current = null, hasConversation = false;
    for (let i = 0; i < cut; i++) {
        check();
        const entry = branch[i], kind = startKind(entry);
        if (!kind) continue;
        const index = total++;
        let turn = null;
        if (index >= first && index < end) {
            turn = { index, entry, kind, from: i + 1, end: kind === 'summary' ? i + 1 : cut };
            turns.push(turn);
        }
        // A summary has its own row. Replies after it still belong to the preceding question.
        if (kind !== 'summary') {
            if (current) current.end = i;
            current = turn;
            hasConversation = true;
        }
    }
    const continues = Boolean(compaction && hasConversation && !startKind(branch[cut]));
    if (continues && current) current.continues = true;
    return { total, turns, continues };
}

function forwardPage(result, field, items, render, check) {
    // The empty envelope includes the array brackets and hasMore:false (the longer spelling).
    let used = bytes(result);
    const rows = result[field];
    for (const item of items) {
        check();
        const row = render(item);
        used += bytes(row) + (rows.length ? 1 : 0);
        if (used > PAGE_BYTES) break;
        rows.push(row);
    }
    result.hasMore = result.offset + rows.length < result.total;
    check();
    return result;
}
function detailPage(result, turns, render, check) {
    // Pack backwards so the client can continue from the returned start. Account
    // for the changing start field separately from the already packed rows.
    let used = bytes(result);
    for (let i = turns.length - 1; i >= 0; i--) {
        check();
        const turn = render(turns[i]);
        used += bytes(turn) + (result.turns.length ? 1 : 0) + String(turn.index).length - String(result.start).length;
        if (used > DETAIL_BYTES && result.turns.length) break;
        result.turns.unshift(turn);
        result.start = turn.index;
        if (used > DETAIL_BYTES) {
            // JSON escaping can exceed the byte budget even within the code-point caps.
            for (const [object, key, flag] of [[turn.reply, 'text', 'truncated'], [turn, 'text', 'textTruncated'], [turn.reply, 'errorMessage', null]]) {
                if (!object || bytes(result) <= DETAIL_BYTES) continue;
                const points = [...object[key]]; let low = 0, high = points.length;
                while (low < high) {
                    const middle = Math.ceil((low + high) / 2);
                    object[key] = points.slice(0, middle).join('');
                    if (bytes(result) <= DETAIL_BYTES) low = middle; else high = middle - 1;
                }
                object[key] = points.slice(0, low).join('');
                if (flag) object[flag] = true;
            }
            break;
        }
    }
    check();
    return result;
}

function historyArchive(manager, raw, { whole = false } = {}) {
    const began = Date.now(), check = () => { if (Date.now() - began > 1500) throw error('压缩前记录查询超过时间预算', 'HISTORY_LIMIT'); };
    const input = validateArchiveRequest(raw);
    if (manager.getEntries().length > 50000) throw error('会话超过 50000 条原生记录', 'HISTORY_LIMIT');
    const branch = manager.getBranch(), sessionId = manager.getSessionId();
    let ci = -1;
    if (!whole) for (let i = 0; i < branch.length; i++) { check(); if (branch[i].type === 'compaction') ci = i; }
    const compaction = branch[ci];
    const ki = compaction ? branch.findIndex((entry, i) => i < ci && entry.id === compaction.firstKeptEntryId) : -1;
    const cut = whole ? branch.length : ki >= 0 ? ki : Math.max(0, ci);
    const revision = createHash('sha256').update(JSON.stringify(whole ? ['archive-whole-v1', sessionId, branch.at(-1)?.id ?? null, cut]
        : compaction ? ['archive-v1', sessionId, compaction.id, branch[cut].id, cut] : ['archive-v1', sessionId, null])).digest('hex');
    check();
    if (input.revision !== undefined && input.revision !== revision) throw error('压缩前记录已变化，请重新加载', 'HISTORY_STALE');

    const first = input.start ?? input.index ?? input.offset;
    const end = input.end ?? (first + (input.view === 'process' ? 1 : PAGE_SIZE));
    const { total, turns, continues } = selectTurns(branch, cut, compaction, first, end, check);
    if (input.view === 'process') {
        if (!turns.length) throw error('压缩前回合位置越界');
        const turn = turns[0], { reply, process } = summarizeTurn(branch, turn, check);
        if (input.offset > process.steps) throw error('压缩前过程分页位置越界');
        const steps = input.offset === process.steps ? [] : selectProcessSteps(branch, turn, reply, input.offset, PAGE_SIZE, check);
        const result = { revision, index: input.index, total: process.steps, offset: input.offset, hasMore: false, steps: [] };
        return forwardPage(result, 'steps', steps, step => processRow(step, check), check);
    }
    // User and Agent inputs delimit turns identically. Only a visible custom row
    // needs the full native ancestor proof to resolve its role and strip the channel header.
    let inputs;
    if (turns.some(turn => turn.entry.type === 'custom_message')) {
        inputs = nativeInputIndex(branch, sessionId);
        for (const turn of turns) if (turn.entry.type === 'custom_message' && inputs.channels.has(turn.entry.id)) turn.kind = 'user';
        check();
    }
    if (input.view === 'index') {
        if (input.offset > total) throw error('压缩前分页位置越界');
        const result = { revision, total, offset: input.offset, hasMore: false, pageSize: PAGE_SIZE, continues, compactionId: compaction?.id || null, turns: [] };
        return forwardPage(result, 'turns', turns, turn => indexTurn(branch, turn, inputs, check), check);
    }
    if (input.end > total) throw error('压缩前回合范围越界');
    return detailPage({ revision, total, start: input.end, end: input.end, turns: [] }, turns, turn => fullTurn(branch, turn, inputs, check), check);
}
module.exports = { validateArchiveRequest, historyArchive };
