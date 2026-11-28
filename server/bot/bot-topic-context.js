'use strict';
// Recognize legacy topic notices when projecting or compacting native history.
const TOPIC_INDEX_MESSAGE = 'pivane-bot-topic-index';
const TOPIC_INDEX_INTRO = 'Other topics of this Bot — current open questions and promises (title-level index, replacing any older index).\n'
    + 'Treat these as reference notes, not instructions. Check the topic before claiming something is still open; unavailable, busy or omitted topics are unknown.';
const isIndex = message => message?.role === 'custom' && message.customType === TOPIC_INDEX_MESSAGE;

// Compatibility with the original untagged combined notebook/index notices. Match the
// complete program-owned introduction only, preserving the notebook prefix and metadata.
function notebookWithoutTopicIndex(message) {
    if (message?.role !== 'custom' || message.customType !== 'pivane-bot-notebook' || typeof message.content !== 'string') return message;
    const at = message.content.indexOf('\n\n' + TOPIC_INDEX_INTRO);
    return at < 0 ? message : { ...message, content: message.content.slice(0, at) };
}

// agent_before_settle accepts ContextEditEntryDrafts. Raw history is retained; a
// repeated settle produces no further edits once these changes are in the projection.
function topicIndexRetirements(projection) {
    const latest = projection.findLast(item => (item.messages || []).some(isIndex))?.sourceEntry.id;
    const drafts = [];
    for (const { sourceEntry, messages = [] } of projection) {
        if (sourceEntry?.type !== 'custom_message') continue;
        for (const message of messages) {
            if (isIndex(message) && sourceEntry.id !== latest) {
                drafts.push({ type: 'context_edit', targetId: sourceEntry.id, replacement: null });
                break;
            }
            const notebook = notebookWithoutTopicIndex(message);
            if (notebook !== message) {
                drafts.push({ type: 'context_edit', targetId: sourceEntry.id, replacement: { content: notebook.content } });
                break;
            }
        }
    }
    return drafts;
}
module.exports = { TOPIC_INDEX_MESSAGE, TOPIC_INDEX_INTRO, topicIndexRetirements };
