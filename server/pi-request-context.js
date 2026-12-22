const { references, marker } = require('../public/pi-document-references');

// Use with context_with_system: Pi otherwise folds mid-conversation system/tool
// updates into the initial prompt on any edit. Custom messages become user data,
// so keep them at a stable boundary, never after a prompt or between tool items.
function backgroundContext(messages, customType, content) {
    const start = messages.findIndex(message => message.role !== 'system');
    if (start < 0) return;
    const background = { role: 'custom', customType, content, display: false, timestamp: 0 };
    return { messages: [...messages.slice(0, start), background, ...messages.slice(start)] };
}

function uploadContext(messages, branch, description, sessionId) {
    const available = (sessionId ? require('./channels/attachments').references(branch, sessionId) : references(branch)).slice(-100);
    if (!available.length) return;
    // Only complete native user markers count. A tool mentioning an ID is not
    // a reference. Never serialize image bytes or tool outputs to test presence.
    const users = messages.filter(m => m.role === 'user').map(message => ({ type: 'message', message }));
    const visible = new Set(references(users).map(marker));
    const missing = available.filter(ref => !visible.has(marker(ref)));
    if (!missing.length) return;
    return backgroundContext(messages, 'pivane-document-index', `${description}\n${JSON.stringify(missing)}`);
}

module.exports = { backgroundContext, uploadContext };
