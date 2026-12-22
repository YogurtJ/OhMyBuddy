'use strict';
const { threadOutcome } = require('./thread-results');
const { outcome } = require('./turn-results');
const { held, expire } = require('./reply-window');
const same = (a, b) => a?.cwd === b?.cwd && a?.sessionId === b?.sessionId;
const visible = (job, binding) => job.summaryOnly && (job.status === 'delivered' || job.status === 'partial' && job.sentChunks > 0)
    && job.bindingId === binding.id && job.accountId === binding.accountId && job.peerId === binding.peerId && same(job.target, binding);
const code = job => job.id.slice(0, 12);
const modes = new Set(['full', 'smart', 'brief']);
function excerpt(binding, job, result) {
    if (!binding || !same(binding, job.target) || !modes.has(binding.deliveryMode) || binding.deliveryMode === 'full' || result.status !== 'completed'
        || job.directReply !== undefined || job.kind && job.kind !== 'thread' || !result.body || result.mediaPlans?.length) return '';
    const brief = binding.deliveryMode === 'brief';
    const chars = Array.from(result.body);
    if (chars.length <= (brief ? 320 : 1800)) return '';
    // Local excerpt, not model-generated: no extra model call and no fabricated conclusions.
    return `正文节选（共 ${chars.length} 字）\n${chars.slice(0, brief ? 200 : 1200).join('').trimEnd()}…\n\n发送 /full ${code(job)} 查看完整回复。`;
}
function capture(v, binding, args) {
    const key = args.trim().toLowerCase();
    const rows = v.jobs.filter(j => visible(j, binding));
    if (!key) return rows.at(-1)?.id;
    if (!/^[0-9a-f]{12,64}$/.test(key)) return;
    const found = rows.filter(j => j.id.startsWith(key));
    if (found.length === 1) return found[0].id;
}
function accessible(service, job) {
    const source = service.job(job.fullSource), binding = service.bindingFor(job);
    return Boolean(source && binding && visible(source, binding) && service.bindingFor(source) && same(job.target, source.target));
}
function retrieve(service, job, manager) {
    if (!accessible(service, job)) return null;
    const source = service.job(job.fullSource);
    const result = source.kind === 'thread' ? threadOutcome(manager, source.turnId) : !source.kind ? outcome(manager, source.id) : null;
    if (result?.status !== 'completed' || manager.getBranch().some(e => e.type === 'context_edit' && e.targetId === result.replyEntryId)) return null;
    // Single excerpts already sent their files. A digest did not.
    return { ...result, deliverables: source.groupId ? result.deliverables : [], mediaPlans: [] };
}
function eligible(result) { return result?.status === 'completed' && result.body && !result.mediaPlans?.length; }
function batch(service, job, manager, result) {
    const mode = service.bindingFor(job)?.deliveryMode;
    if (job.sendStarted || !held(job) || !['smart', 'brief'].includes(mode) || !eligible(result)) return;
    const rows = [{ job, result }];
    for (const other of service.db.value.jobs.slice(service.db.value.jobs.findIndex(row => row.id === job.id) + 1)) {
        if (other.accountId !== job.accountId || other.peerId !== job.peerId || other.status !== 'ready') continue;
        if (other.kind !== 'thread' || other.bindingId !== job.bindingId || !same(job.target, other.target) || !held(other)
            || expire(other, Date.now()) || other.nextAttemptAt > Date.now() || other.sendStarted || service.runs.has(other.id) || !service.bindingFor(other)) break;
        const value = threadOutcome(manager, other.turnId);
        if (!eligible(value)) break;
        rows.push({ job: other, result: value });
        if (rows.length === 5) break;
    }
    if (rows.length < 2) return;
    const parts = rows.map(({ job, result }) => {
        const time = new Date(job.at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
        const text = Array.from(result.body.replace(/\s+/g, ' ').trim());
        const width = mode === 'brief' ? 60 : 180;
        return `${time} · ${text.slice(0, width).join('')}${text.length > width ? '…' : ''}\n/full ${code(job)}${result.deliverables?.length ? '（含交付文件）' : ''}`;
    });
    return { mode, jobs: rows.map(r => r.job), text: `📬 ${rows.length} 条积压结果节选\n\n${parts.join('\n\n')}\n\n发送对应的 /full 指令取回正文及文件。` };
}
function validBatch(service, batch, status = 'ready') {
    return batch.jobs.every(old => {
        const j = service.job(old.id), b = j && service.bindingFor(j);
        return j?.status === status && j.turnId === old.turnId && b?.deliveryMode === batch.mode && same(b, j.target)
            && j.bindingId === old.bindingId && same(j.target, old.target) && (status !== 'ready' || held(j) && !expire(j, Date.now()) && !j.sendStarted);
    });
}
module.exports = { modes, excerpt, capture, accessible, retrieve, batch, validBatch };
