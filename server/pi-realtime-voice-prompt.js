'use strict';

const { createHmac } = require('node:crypto');
const { AsyncLocalStorage } = require('node:async_hooks');
// Native ESM and the extension loader can evaluate the module separately in one worker.
const key = Symbol.for('ohmybuddy.realtime.promptScope');
const scope = globalThis[key] ??= new AsyncLocalStorage();
const prefix = '\u001eOMB_VOICE_PROMPT:';
const sign = (text, token) => createHmac('sha256', token).update(prefix).update(text).digest('base64url');
function wrapPrompt(text, token) { return prefix + JSON.stringify({ text, signature: sign(text, token) }); }
function runPrompt(original, receiver, args, token) {
    if (typeof args[0] !== 'string' || !args[0].startsWith(prefix)) return original.apply(receiver, args);
    const envelope = JSON.parse(args[0].slice(prefix.length));
    if (!token || typeof envelope.text !== 'string' || envelope.signature !== sign(envelope.text, token)) throw new Error('Invalid voice prompt');
    return scope.run({ text: envelope.text }, () => original.call(receiver, envelope.text, ...args.slice(1)));
}
function registerVoiceBrief(pi) {
    pi.on('before_agent_start', event => {
        const turn = scope.getStore();
        if (!turn || turn.used || event.prompt !== turn.text) return;
        turn.used = true;
        if (event.systemPromptOptions.forceSystemPrompt !== undefined) return;
        event.systemPromptOptions.sections.voice_presentation = '用户正在实时通话。短答直接作答。较长的最终回复，请先单独写一段“口播摘要：”，用日常交谈的口吻完整说明结论、关键依据和不确定性，按需要用两三个自然句，保留具体细节，然后空一行给出完整书面答复。只概括已完成的工作。';
    });
}
module.exports = { wrapPrompt, runPrompt, registerVoiceBrief };
