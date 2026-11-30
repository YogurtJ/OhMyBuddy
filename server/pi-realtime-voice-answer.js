'use strict';

// A transient reading copy of one settled reply. The native thread owns the
// transcript. The cursor records what was requested, never what the user heard.
const MAX_SOURCE = 64000;
const MAX_PASSAGE = 800;
const MAX_DETAILS = 24;
const compact = text => text.replace(/\s+/gu, ' ').trim();
const sentences = new Intl.Segmenter('zh', { granularity: 'sentence' });
const conclusion = /^(?:#{1,6}\s+)?(?:\*\*)?(?:口播摘要|结论|诊断结论|总结|summary|conclusion)(?:\*\*)?(?:[：:]\s*(?:\*\*)?|\s*\n|$)/iu;
const privateText = /-----BEGIN [\w ]*PRIVATE KEY-----|\bBearer\s+[A-Za-z0-9._~+/=-]{10,}|\bsk-[\w-]{16,}/i;

function finalBlock(block) {
    if (block?.type !== 'text' || typeof block.text !== 'string') return false;
    // Responses models can mark commentary and final text inside one message.
    if (!block.textSignature?.startsWith?.('{')) return true;
    try { return JSON.parse(block.textSignature)?.phase !== 'commentary'; } catch { return true; }
}

function passages(paragraphs, firstBudget) {
    const pages = [];
    for (const paragraph of paragraphs) {
        let page = '';
        for (const { segment } of sentences.segment(compact(paragraph))) {
            const sentence = segment.trim();
            if (!sentence) continue;
            const budget = pages.length ? MAX_PASSAGE : firstBudget;
            if (page && page.length + sentence.length + 1 > budget) {
                pages.push(page); page = '';
            }
            if (sentence.length <= MAX_PASSAGE) {
                page = page ? `${page} ${sentence}` : sentence;
                continue;
            }
            let rest = sentence;
            while (rest.length > MAX_PASSAGE) {
                const prefix = rest.slice(0, MAX_PASSAGE);
                const boundary = Math.max(...['，', '；', '、', ',', ';', ' '].map(separator => prefix.lastIndexOf(separator)));
                let cut = boundary >= MAX_PASSAGE / 2 ? boundary + 1 : MAX_PASSAGE;
                if (/[\uD800-\uDBFF]/u.test(rest.charAt(cut - 1))) cut--;
                pages.push(rest.slice(0, cut).trimEnd());
                rest = rest.slice(cut).trimStart();
            }
            page = rest;
        }
        if (page) pages.push(page);
    }
    return pages;
}

class VoiceAnswer {
    constructor(intro, details = [], moreInChat = false) {
        this.intro = intro;
        this.details = details;
        this.moreInChat = moreInChat;
        this.index = -1;
    }
    static from(message) {
        const blocks = message.content;
        const text = typeof blocks === 'string' ? blocks : (Array.isArray(blocks) ? blocks : []).filter(finalBlock).map(block => block.text).join('\n');
        if (!text.trim()) return null;
        if (privateText.test(text)) return new VoiceAnswer('回复中含有可能敏感的凭据，请在原聊天中查看。');
        if (message.stopReason === 'length') return new VoiceAnswer('这次回复达到长度上限，请在原聊天查看已返回的内容。');
        if (text.length > MAX_SOURCE) return new VoiceAnswer('回复较长，请在原聊天查看完整内容。');
        const clean = text.replace(/```[\s\S]*?(?:```|$)/g, '（代码见聊天）')
            .replace(/\[([^\]\n]{1,160})\]\([^\n]*?\)/g, '$1').replace(/https?:\/\/\S+/gi, '（链接见聊天）');
        const brief = compact(clean);
        // Spoken introductions favor one or two sentences. A single longer
        // sentence is still preferable to cutting a qualification in half.
        const firstBudget = /\p{Script=Han}/u.test(brief) ? 320 : 640;
        const paragraphs = clean.split(/\r?\n[ \t]*\r?\n/).map(part => part.trim()).filter(Boolean);
        if (brief.length <= firstBudget && !paragraphs.some(p => conclusion.test(p))) return new VoiceAnswer(brief);
        let summary;
        for (const [index, paragraph] of paragraphs.entries()) {
            const label = paragraph.match(conclusion);
            if (!label) continue;
            const inline = paragraph.slice(label[0].length).trim();
            const excerpt = compact(inline || paragraphs[index + 1] || '');
            if (!excerpt || excerpt.length > MAX_PASSAGE || excerpt.startsWith('#')) continue;
            summary = excerpt;
            paragraphs.splice(index, inline ? 1 : 2);
            break;
        }
        const pages = passages(paragraphs, summary ? MAX_PASSAGE : firstBudget);
        if (!summary && pages.length === 1) return new VoiceAnswer(pages[0]);
        const intro = summary || pages.shift();
        return new VoiceAnswer(intro, pages.slice(0, MAX_DETAILS), pages.length > MAX_DETAILS);
    }
    cursor() { return { index: this.index + 1, total: this.details.length }; }
    current() {
        return this.index < 0 ? this.intro : this.details[this.index];
    }
    next() {
        if (this.index + 1 >= this.details.length) return this.moreInChat ? '其余内容请在原聊天查看。' : '这是最后一段了。';
        this.index++;
        return this.current();
    }
}
module.exports = { VoiceAnswer };
