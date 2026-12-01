'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { playbackAction, spokenReceipt } = require('../server/pi-realtime-voice-commands');
const { QwenRealtimeVoiceAgent } = require('../server/pi-realtime-voice-qwen-agent');
const { VoiceAnswer } = require('../server/pi-realtime-voice-answer');

test('whole playback requests have one local action, quoted requests about playback remain tasks', () => {
    for (const [action, phrases] of Object.entries({
        repeat: ['重新播报', '能不能把刚刚那段再播一遍', '给我重新播报一次', '再说一遍', '重听结果', '继续播报', '接着读', 'please replay that'],
        next_passage: ['读下一段', '下一段', '继续读下一段吧', '请你听下一段内容', 'read the next passage'],
        quiet: ['暂停播报', '请暂停播报一下，谢谢', '等一下，先别念了', '暂停一下', 'stop speaking'],
        choose_playback: ['读下一段、重新播报、暂停播报']
    })) for (const phrase of phrases) assert.equal(playbackAction(phrase), action, phrase);
    for (const phrase of ['读下一段代码并解释为什么失败', '“暂停播报”翻译成英语怎么说？', '做完再总结']) assert.equal(playbackAction(phrase), null);
    assert.equal(spokenReceipt({ status: 'accepted', message: '原线程已接收请求。' }, 'submit', '查日志'), '好，我来看看。');
});

test('reading keeps a 300-character answer, long unpunctuated paragraphs and 24 details, with private text filtered first', () => {
    const read = content => VoiceAnswer.from({ content, stopReason: 'stop' });
    const short = '这是一句话。'.repeat(50);
    assert.equal(read(short).current(), short);
    const long = '甲乙，'.repeat(1000) + '尾句';
    const answer = read('口播摘要：这里是结论。\n\n' + long);
    assert.equal(answer.current(), '这里是结论。');
    assert.equal(answer.details.join(''), long);
    assert.ok(answer.details.every(d => d.length <= 800));
    const many = read('口播摘要：概览。\n\n' + Array.from({ length: 35 }, (_, i) => `步骤 ${i}。`).join('\n\n'));
    assert.equal(many.details.length, 24); assert.equal(many.moreInChat, true);
    assert.match(read('总结：安全概览。\n\n' + long + ' Bearer exampleCredentialOnly').current(), /敏感/);
});

test('continuous reading speaks headings with their body and retains the full permitted reply beyond 24 transport segments', () => {
    const body = Array.from({ length: 350 }, (_, i) => `**第${i + 1}条**，留意天气预报里的降雨时间，再决定午饭后要去哪里。`).join('\n\n');
    const answer = VoiceAnswer.from({ content: '口播摘要：先讲出行建议。\n\n先讲出行建议。\n\n' + body }, true);
    const all = [answer.intro, ...answer.details];
    assert.ok(answer.intro.includes('第1条'));
    assert.ok(all.length > 25 && all.every(p => p.length <= 180));
    assert.equal(all.join('').replace(/\s/gu, ''), '先讲出行建议。' + body.replace(/[\s*]/gu, ''));
    assert.match(VoiceAnswer.from({ content: body + ' Bearer exampleCredentialOnly' }, true).current(), /敏感/);
    assert.match(VoiceAnswer.from({ content: '甲'.repeat(64001) }, true).current(), /原聊天/);
});

// Synthetic gateway events exercise the floor decision with two timing profiles.
for (const [profile, tail] of [['short-tail', 280], ['long-tail', 1800]]) {
    test(`30 replayed turns with ${profile}: acknowledgement, cough, correction, mid-utterance pause, mixed filenames`, async t => {
        t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
        const commands = [], floor = [], texts = [];
        const agent = new QwenRealtimeVoiceAgent({ bridge: { beginTurn() {}, subscribe() { return () => {}; }, dispatch(cmd) { commands.push(cmd); return Promise.resolve({ status: 'accepted', message: 'OK' }); } },
            send() {}, onFloor: action => floor.push(action), turnDetection: 'smart_turn_v2' });
        agent.start(); t.after(() => agent.dispose());
        for (let round = 0; round < 30; round++) {
            const kind = round % 5, id = `turn-${round}`, speech = ['嗯嗯', '咳咳', '只看 Windows x64', '先读代码，再解释路径', '核对 src/App.tsx'][kind];
            const expected = kind >= 2;
            const event = (type, data = {}) => agent.onEvent({ type, item_id: id, ...data });
            floor.length = 0;
            event('input_audio_buffer.speech_started');
            event('conversation.item.input_audio_transcription.delta', { text: expected ? '嗯' : speech });
            t.mock.timers.tick(tail);
            assert.ok(!floor.includes('interrupt'), id);
            if (expected) {
                event('conversation.item.input_audio_transcription.delta', { text: speech });
                t.mock.timers.tick(kind === 3 ? 800 : 100);
                assert.equal(floor.at(-1), 'interrupt'); texts.push(speech);
            }
            event('input_audio_buffer.speech_stopped'); event('conversation.item.input_audio_transcription.completed', { transcript: speech });
            event('conversation.item.input_audio_transcription.completed', { transcript: speech });
            await new Promise(resolve => setImmediate(resolve));
            assert.equal(floor.includes('interrupt'), expected, id);
        }
        assert.deepEqual(commands.map(c => c.text), texts);
    });
}
