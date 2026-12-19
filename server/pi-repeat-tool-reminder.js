const { createHash } = require('node:crypto');

const OBSERVED = new Set(['read', 'grep', 'find', 'ls']);
const REMINDER = '[OhMyBuddy automatic diagnostic, not a user message or permission] The same tool call failed with the same error in three consecutive steps. Check the assumptions, try a different approach within existing permissions, or explain the blocker.';

// A step is a whole assistant batch, not the completion order of parallel calls.
// Only the built-in file queries have the small, flat inputs considered here.
function failureKey(pi, { message, toolResults }) {
    if (message?.role !== 'assistant' || message.stopReason !== 'toolUse' || toolResults?.length !== 1) return;
    const [result] = toolResults;
    if (result?.role !== 'toolResult' || result.isError !== true || !OBSERVED.has(result.toolName)
        || !result.toolCallId || result.content?.length !== 1 || result.content[0]?.type !== 'text') return;
    const text = result.content[0].text;
    if (typeof text !== 'string' || !text || text.length > 16384) return;
    const calls = message.content.filter(block => block.type === 'toolCall');
    const call = calls[0];
    if (calls.length !== 1 || call.id !== result.toolCallId || call.name !== result.toolName
        || pi.getAllTools().find(tool => tool.name === call.name)?.sourceInfo?.source !== 'builtin') return;
    const args = call.arguments;
    if (!args || Object.getPrototypeOf(args) !== Object.prototype) return;
    const keys = Object.keys(args);
    if (!keys.length || keys.length > 32) return;
    const pairs = [];
    let remaining = 8192;
    for (const key of keys.sort()) {
        const value = args[key];
        if (typeof value !== 'string' && typeof value !== 'boolean' && !Number.isFinite(value) && value !== null) return;
        remaining -= key.length + (typeof value === 'string' ? value.length : 0);
        if (remaining < 0) return;
        pairs.push([key, value]);
    }
    return createHash('sha256').update(JSON.stringify([call.name, pairs, text])).digest('hex');
}

function registerRepeatToolReminder(pi) {
    let userRun = false, reminded = false, previous, count = 0, pending, lastEntry;
    function reset() {
        previous = pending = lastEntry = undefined;
        count = 0;
    }
    pi.on('before_agent_start', (event, ctx) => {
        reset();
        userRun = ctx.mode === 'rpc' && event.messageType === 'user';
        reminded = false;
    });
    pi.on('message_start', ({ message }) => {
        if (message.role === 'user') {
            reset(); // steering/follow-up starts a new request within a user run
            reminded = false;
        } else if (message.role === 'custom') reset();
    });
    pi.on('turn_end', event => {
        if (!userRun || reminded) return;
        if (!event.messageEntryId) return reset();
        if (event.messageEntryId === lastEntry) return;
        lastEntry = event.messageEntryId;
        pending = undefined;
        let key;
        try { key = failureKey(pi, event); } catch { /* Missing or unsupported evidence breaks the chain. */ }
        count = !key ? 0 : key === previous ? count + 1 : 1;
        previous = key;
        if (count === 3) {
            pending = event.toolResults[0].toolCallId;
        }
    });
    pi.on('context_with_system', ({ messages }) => {
        if (!pending) return;
        const index = messages.findLastIndex(message => message.role !== 'system');
        const last = messages[index], id = pending;
        pending = undefined;
        if (last?.role !== 'toolResult' || last.toolCallId !== id || !last.isError || !Array.isArray(last.content)) return;
        reminded = true;
        // Annotate only this outgoing result. A separate custom message would
        // become a user turn after the tool output on the provider wire.
        const result = { ...last, content: [...last.content, { type: 'text', text: REMINDER }] };
        return { messages: messages.with(index, result) };
    });
    for (const name of ['agent_settled', 'session_start', 'session_shutdown', 'session_switch', 'session_tree']) {
        pi.on(name, () => { userRun = false; reset(); });
    }
    pi.on('session_before_compact', reset);
}

module.exports = { registerRepeatToolReminder };
