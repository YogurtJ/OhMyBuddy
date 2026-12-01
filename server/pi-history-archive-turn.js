// Projections of one archive turn. The branch and its half-open entry range belong
// to this request. A summary has an empty range and can sit inside another turn.
const { projectNativeMessage, channelSource } = require('./pi-native-input');
const { isReference } = require('./pi-session-images');

const timestamp = entry => entry.message?.timestamp ?? entry.timestamp;
const failed = message => Boolean(message.errorMessage || ['error', 'aborted'].includes(message.stopReason));
const bashError = message => Boolean(message.cancelled || (message.exitCode != null && message.exitCode !== 0));
function blocks(content) { return Array.isArray(content) ? content.slice(0, 10000) : []; }
function toolsOf(entry) { return blocks(entry.message?.content).filter(block => block?.type === 'toolCall'); }

// Iterate code points only up to the requested cap. Skipped whitespace also costs a scan step.
function clip(value, limit, singleLine = false) {
    if (typeof value !== 'string') return { text: '', truncated: false };
    let text = '', count = 0, space = false, scanned = 0;
    const scanLimit = limit + 4096;
    for (const point of value) {
        if (++scanned > scanLimit) return { text: singleLine ? text.trimEnd() : text, truncated: true };
        if (singleLine && /\s/u.test(point)) { if (!text || space) continue; space = true; }
        else space = false;
        if (count === limit) return { text: singleLine ? text.trimEnd() : text, truncated: true };
        text += singleLine && space ? ' ' : point; count++;
    }
    return { text: singleLine ? text.trimEnd() : text, truncated: false };
}
function textOf(entry, limit, check, inputs) {
    let content = entry.type === 'compaction' || entry.type === 'branch_summary' ? entry.summary : entry.type === 'custom_message' ? entry.content : entry.message?.content;
    if (inputs && entry.type === 'custom_message') content = projectNativeMessage(entry, { content }, inputs).content;
    if (typeof content === 'string') return clip(content, limit);
    let text = '', count = 0, images = 0, truncated = false;
    for (const block of blocks(content)) {
        check();
        if (block?.type === 'image' || isReference(block)) { images++; continue; }
        if (count > limit) { truncated = true; continue; }
        if (block?.type !== 'text' || typeof block.text !== 'string' || !block.text) continue;
        if (text) { text += '\n'; count++; }
        const part = clip(block.text, Math.max(0, limit + 1 - count));
        text += part.text; count += [...part.text].length; truncated ||= part.truncated;
    }
    const result = clip(text, limit);
    return { text: result.text, truncated: truncated || result.truncated, images };
}
function hasText(entry, check) {
    // Search in bounded chunks so even blank replies observe the projection deadline.
    const nonblank = value => {
        for (let start = 0; start < value.length; start += 8192) {
            check();
            if (/\S/u.test(value.slice(start, start + 8192))) return true;
        }
        return false;
    };
    const content = entry.message?.content;
    if (typeof content === 'string') return nonblank(content);
    for (const block of blocks(content)) { check(); if (block?.type === 'text' && typeof block.text === 'string' && nonblank(block.text)) return true; }
    return false;
}

function summarizeTurn(branch, turn, check) {
    let lastText = null, lastAssistant = null, texts = 0, tools = 0, bashes = 0, errors = 0;
    let endedAt = timestamp(turn.entry);
    for (let i = turn.from; i < turn.end; i++) {
        check();
        const entry = branch[i];
        if (entry.type !== 'message') continue;
        const message = entry.message;
        switch (message?.role) {
            case 'assistant':
                lastAssistant = entry;
                if (hasText(entry, check)) { lastText = entry; texts++; }
                tools += toolsOf(entry).length;
                break;
            case 'bashExecution':
                bashes++;
                if (bashError(message)) errors++;
                break;
            case 'toolResult':
                if (message.isError) errors++;
                break;
            default: continue;
        }
        endedAt = timestamp(entry);
    }
    const reply = turn.continues ? null : lastText || (lastAssistant && failed(lastAssistant.message) ? lastAssistant : null);
    return { reply, process: { steps: tools + bashes + texts - (reply && reply === lastText ? 1 : 0), tools, errors, startedAt: timestamp(turn.entry), endedAt } };
}
function metadata(turn, inputs) {
    return { index: turn.index, kind: turn.kind, entryId: turn.entry.id, ...channelSource(inputs?.channels.get(turn.entry.id)), timestamp: timestamp(turn.entry),
        ...(turn.kind === 'agent' ? { customType: clip(turn.entry.customType ?? turn.entry.message?.customType, 64).text } : {}),
        ...(turn.kind === 'summary' ? { summaryType: turn.entry.type, ...(turn.entry.type === 'compaction' ? { tokensBefore: turn.entry.tokensBefore } : {}) } : {}),
        ...(turn.continues ? { continues: true } : {}) };
}
function indexTurn(branch, turn, inputs, check) {
    const question = textOf(turn.entry, 12000, check, inputs), { reply, process } = summarizeTurn(branch, turn, check);
    const source = turn.kind === 'agent' ? question.text.split(/\r?\n/, 1)[0] : question.text;
    return { ...metadata(turn, inputs), title: turn.kind === 'summary' ? '' : clip(source, 160, true).text, images: question.images || 0, tools: process.tools,
        reply: reply ? { entryId: reply.id, excerpt: textOf(reply, 600, check).text, ...(reply.message.stopReason !== undefined ? { stopReason: clip(reply.message.stopReason, 80).text } : {}), ...(failed(reply.message) ? { failed: true } : {}) } : null };
}
function fullTurn(branch, turn, inputs, check) {
    const question = textOf(turn.entry, 12000, check, inputs), { reply, process } = summarizeTurn(branch, turn, check);
    const message = reply?.message, text = reply && textOf(reply, 20000, check);
    return { ...metadata(turn, inputs), text: question.text, textTruncated: question.truncated, images: question.images || 0,
        reply: reply ? { entryId: reply.id, timestamp: timestamp(reply), model: clip(message.model, 120).text, stopReason: clip(message.stopReason, 80).text,
            errorMessage: clip(message.errorMessage, 1000).text, text: text.text, truncated: text.truncated } : null,
        process };
}

function selectProcessSteps(branch, turn, reply, offset, pageSize, check) {
    const steps = [], results = new Map();
    function take(kind, entry, tool) {
        if (offset > 0) { offset--; return; }
        steps.push({ kind, entry, tool });
        if (tool) results.set(tool.id, null);
    }
    for (let i = turn.from; i < turn.end && steps.length < pageSize; i++) {
        check();
        const entry = branch[i];
        if (entry.type !== 'message') continue;
        if (entry.message?.role === 'bashExecution') take('bash', entry);
        if (entry.message?.role !== 'assistant') continue;
        if (entry !== reply && hasText(entry, check)) take('text', entry);
        if (steps.length === pageSize) break;
        for (const tool of toolsOf(entry)) {
            check();
            take('tool', entry, tool);
            if (steps.length === pageSize) break;
        }
    }
    // Results can precede or follow a call. Last result in this turn wins, even
    // after the page ends. Only keep references for the requested tool IDs.
    if (results.size) {
        for (let i = turn.from; i < turn.end; i++) {
            check();
            const entry = branch[i];
            if (entry.type === 'message' && entry.message?.role === 'toolResult' && results.has(entry.message.toolCallId)) results.set(entry.message.toolCallId, entry);
        }
        for (const step of steps) if (step.tool) step.result = results.get(step.tool.id);
    }
    return steps;
}
function toolLabel(args, check) {
    if (!args || typeof args !== 'object') return '';
    for (const key of ['command', 'path', 'file_path', 'pattern', 'query', 'url', 'description']) if (typeof args[key] === 'string') return args[key];
    for (const key in args) { check(); if (Object.hasOwn(args, key) && typeof args[key] === 'string') return args[key]; }
    return '';
}
function processRow({ kind, entry, tool, result }, check) {
    const message = entry.message;
    if (kind === 'text') return { entryId: entry.id, kind, label: clip(textOf(entry, 12000, check).text, 200, true).text, isError: failed(message), timestamp: timestamp(entry) };
    if (kind === 'bash') return { entryId: entry.id, kind, label: clip(message.command, 200, true).text, isError: bashError(message), timestamp: timestamp(entry) };
    return { entryId: entry.id, kind, name: clip(tool.name, 80).text, label: clip(toolLabel(tool.arguments, check), 200, true).text,
        isError: Boolean(result?.message.isError), timestamp: timestamp(entry), ...(result ? { resultEntryId: result.id } : {}) };
}
module.exports = { indexTurn, fullTurn, summarizeTurn, selectProcessSteps, processRow };
