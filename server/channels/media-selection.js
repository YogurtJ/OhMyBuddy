'use strict';
const commands = new Set(['/media', '/result', '/confirm']);
const ageLimit = 30 * 60 * 1000;
const numbered = arg => /^\d+$/.test(arg);
const lastMenu = (jobs, accountId, peerId) => jobs.findLast(j => j.accountId === accountId && j.peerId === peerId && j.mediaChoices);

// Capture before queueing, not at dispatch. A newer, uncertain or partially sent menu
// invalidates numeric choices; never fall through to a numeric substring of a title.
function capture(jobs, accountId, peerId, slash) {
    if (!commands.has(slash?.command) || !numbered(slash.args)) return undefined;
    const menu = lastMenu(jobs, accountId, peerId);
    return menu?.status === 'delivered' ? menu.id : undefined;
}
function select(service, job, slash, plans, status) {
    const arg = slash.args.trim().toLowerCase();
    let matches;
    if (numbered(arg)) {
        const menu = lastMenu(service.db.value.jobs, job.accountId, job.peerId);
        if (!menu || menu.status !== 'delivered' || menu.id !== job.mediaMenuId || !menu.mediaPresentedAt
            || menu.mediaPresentedAt > job.at || Date.now() - menu.mediaPresentedAt > ageLimit
            || menu.bindingId !== job.bindingId || menu.target?.cwd !== job.target.cwd || menu.target.sessionId !== job.target.sessionId
            || !/^[1-8]$/.test(arg) || Number(arg) > menu.mediaChoices.length)
            return { reply: '媒体编号无效或已过期，请重新发送 /media 查看当前列表。未提交生成。' };
        matches = plans.filter(plan => plan.id === menu.mediaChoices[Number(arg) - 1]);
    } else if (arg) {
        matches = plans.filter(plan => arg.startsWith('plan-') ? plan.id.startsWith(arg) : String(plan.summary || '').toLowerCase().includes(arg));
    } else matches = slash.command === '/result' ? plans.slice(-1) : plans;
    if (!matches.length) return { reply: 'ℹ️ 当前聊天没有找到匹配的媒体生成卡片；没有确认其他卡片。' };
    // Never search backwards for an unsubmitted card. An older pending card is not
    // permission to start another paid job when checking a more recent generation.
    if (matches.length === 1 && (arg || slash.command !== '/media')) return { chosen: matches[0] };
    const labels = { queued: '排队中', running: '生成中', done: '已完成', cancelled: '已取消', failed: '失败', uncertain: '需核对' };
    const page = matches.slice(-8).reverse();
    const lines = page.map((plan, i) => {
        const last = status(plan);
        const title = String(plan.summary || plan.modelId).replace(/[\x00-\x1f\u2028\u2029]/g, ' ').slice(0, 60);
        return `[${i + 1}] ${title} · ${last ? labels[last.status] || '需核对' : '待确认'}\n${plan.id}`;
    });
    service.updateJob(job.id, { mediaChoices: page.map(plan => plan.id) });
    return { reply: `🎬 媒体卡片（显示最近 ${lines.length} 张，未提交生成）\n${lines.join('\n')}\n/media 序号 查询或取回结果；/confirm 序号 确认生成（可能收费）。编号 30 分钟有效。` };
}
module.exports = { commands, capture, select };
