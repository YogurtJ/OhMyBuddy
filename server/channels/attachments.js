'use strict';
const refs = require('../../public/pi-document-references');
const { nativeInputIndex, nativeMessage } = require('../pi-native-input');
const { MAX_FILES, MAX_MEDIA_BYTES, validName } = require('./weixin-inbound');

// Neither a pasted XML marker nor a quoted message is an upload grant. The managed
// turn records the actual uploads on its start entry and appends their canonical
// markers to the message. Both halves must still match on this native branch.
function markers(uploads) {
    if (!Array.isArray(uploads) || uploads.length > MAX_FILES || uploads.some(ref => !refs.valid(ref)
        || ref.size > MAX_MEDIA_BYTES || !validName(ref.name))) throw new Error('Invalid WeChat uploads');
    return uploads.length ? '\n\n' + uploads.map(ref => refs.marker(ref)).join('\n') : '';
}
function references(branch, sessionId) {
    const regular = refs.references(branch);
    if (!sessionId || !branch.some(e => e.customType === 'pivane-channel-turn' && e.data?.uploads?.length)) return regular;
    const index = nativeInputIndex(branch, sessionId);
    const found = new Map(regular.map(ref => [ref.id, ref]));
    for (const entry of branch) {
        const uploads = index.channels.get(entry.id)?.uploads;
        if (!uploads?.length) continue;
        const effective = nativeMessage(entry, index);
        const text = Array.isArray(effective?.content) ? effective.content[0]?.text : effective?.content;
        if (typeof text !== 'string' || !text.endsWith(markers(uploads))) continue;
        for (const ref of uploads) found.set(ref.id, ref);
        if (found.size > 500) throw new Error('Document reference budget exceeded');
    }
    return [...found.values()];
}
module.exports = { markers, references };
