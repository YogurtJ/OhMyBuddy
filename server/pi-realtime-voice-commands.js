'use strict';

// Match a complete utterance. Discussion of a control is ordinary task text.
function playbackAction(text) {
    const single = singlePlayback(text);
    if (single || typeof text !== 'string') return single;
    const parts = text.split(/(?:[、，,。;；]|然后|接下来)+/u).map(s => s.trim()).filter(Boolean);
    return parts.length > 1 && parts.every(singlePlayback) ? 'choose_playback' : null;
}
function singlePlayback(text) {
    if (typeof text !== 'string') return null;
    const phrase = text.normalize('NFKC').trim().replace(/[\s。.,，!！?？]+$/u, '')
        .replace(/[,，\s]*谢谢$/u, '').replace(/[\s。.,，!！?？]+$/u, '')
        .replace(/^(?:(?:麻烦你|麻烦|请问|请你|请|你|帮我|给我|能不能|可不可以|可以|我想|现在|先)[\s,，]*)+/u, '')
        .replace(/^(?:please\s+)/iu, '').replace(/(?:吧|啊|呀|好吗|可以吗|吗)$/u, '').replace(/一下$/u, '').trim();
    if (/^(?:(?:停止|暂停|取消)(?:一下)?(?:语音)?(?:播报|播放|朗读)|等一下[,，、\s]*先别念了|别(?:念|说|读)了|停(?:一下)?|暂停|stop speaking|pause playback)$/iu.test(phrase)) return 'quiet';
    if (/^(?:继续播报|继续朗读|接着读|接着念|恢复播报|resume (?:reading|playback))$/iu.test(phrase)) return 'repeat';
    if (/^(?:重(?:新)?(?:播报|播放|朗读|读|播|听)(?:一下|一遍|一次)?(?:刚才的)?(?:结果|这一?段)?|(?:把)?(?:(?:刚才|刚刚)(?:的)?(?:结果|那一?段)|这一?段)?再(?:读|念|说|播|播报|播放)(?:一次|一遍)|repeat (?:the result|that passage)|replay(?: that)?)$/iu.test(phrase)) return 'repeat';
    if (/^(?:(?:再|接着|继续)?(?:读|念|听|朗读|播报|播放)(?:一下)?(?:结果的)?下一段(?:内容)?|下一段|read the next (?:part|passage)|next passage)$/iu.test(phrase)) return 'next_passage';
    return null;
}

function spokenReceipt(receipt, action, text) {
    const zh = /\p{Script=Han}/u.test(text);
    switch (receipt.status) {
        case 'accepted': return zh ? '好，我来看看。' : 'Okay, I’ll take a look.';
        case 'queued': return action === 'follow_up' ? (zh ? '好，这件事接着做。' : 'Okay, I’ll do that next.') : (zh ? '好，这点我记下了。' : 'Got it, I’ll keep that in mind.');
        case 'attention': return zh ? '有个地方想请你确认一下，点开聊天就能看到。' : 'There’s a question for you in the chat.';
        case 'uncertain': return zh ? '我还没收到回音，我们看一下聊天里的记录吧。' : 'I haven’t heard back yet. Let’s check the chat.';
        case 'busy': return zh ? '手上这一步还没结束，稍等一下。' : 'I’m still finishing this step.';
        case 'stopped': return zh ? '好，已经停下来了。之前做过的操作还保留着。' : 'Okay, I’ve stopped. Earlier changes are still in place.';
        default: return receipt.spoken || receipt.message;
    }
}
module.exports = { playbackAction, spokenReceipt };
