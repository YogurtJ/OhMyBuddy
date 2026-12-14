// Read-only views of native session totals and one completed reply. Never add the two.
((root, factory) => {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.PiSessionUsage = api;
})(globalThis, root => {
    'use strict';
    const locale = root.PiI18n?.locale || 'zh-CN';
    const t = (zh, en) => locale === 'en' ? en : zh;
    const count = n => Number.isSafeInteger(n) && n >= 0;
    const amount = n => Number.isFinite(n) && n >= 0;
    const number = n => count(n) ? n.toLocaleString(locale) : '--';
    const price = n => !amount(n) ? '--' : n === 0 ? '$0' : n < 0.0001 ? '<$0.0001'
        : '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    function percent(n) {
        if (!amount(n)) return '--';
        if (n > 0 && n < 0.1) return '<0.1%';
        if (n > 99.9 && n < 100) return '>99.9%';
        return n.toLocaleString(locale, { maximumFractionDigits: 1 }) + '%';
    }
    const cacheLabel = t('缓存读取占输入', 'Cached share of input');
    const cacheBasis = t('缓存读取 ÷（输入 + 缓存读取 + 缓存写入）', 'Cache read ÷ (input + cache read + cache write)');
    function cacheShare(tokens) {
        const { input, cacheRead, cacheWrite } = tokens || {};
        if (![input, cacheRead, cacheWrite].every(count)) return null;
        const total = input + cacheRead + cacheWrite;
        return total > 0 && count(total) ? cacheRead / total * 100 : null;
    }
    function context(usage) {
        const { tokens, contextWindow, percent } = usage || {};
        const capacity = count(contextWindow) && contextWindow > 0 ? contextWindow : null;
        if (!capacity || !count(tokens) || !amount(percent)) return { capacity, known: false };
        return { known: true, capacity, tokens, percent, remaining: Math.max(0, capacity - tokens) };
    }
    function threshold(stats, enabled) {
        const usage = context(stats?.contextUsage);
        const reserve = stats?.webCompactionReserveTokens;
        if (enabled !== true || !usage.known || !count(reserve)) return '';
        const gap = usage.capacity - reserve - usage.tokens;
        if (gap < 0) return t('预计已超过自动压缩阈值', 'Likely past the auto-compaction threshold');
        if (gap === 0) return t('预计已到自动压缩阈值', 'Near the auto-compaction threshold');
        return t(`距自动压缩阈值约 ${number(gap)} tokens`, `About ${number(gap)} tokens to auto-compaction threshold`);
    }
    function renderThreshold(stats, enabled) {
        const hint = root.document.getElementById('pi-context-threshold');
        const text = threshold(stats, enabled);
        hint.hidden = !text;
        hint.textContent = text;
    }
    function reduction(compact) {
        const { tokensBefore: before, estimatedTokensAfter: after } = compact || {};
        if (compact?.status !== 'success' || !count(before) || !before || !count(after)) return '';
        const delta = before - after;
        if (delta === 0) return t('预计占用不变', 'No estimated change');
        const change = delta > 0 ? t('预计减少', 'Estimated decrease') : t('预计增加', 'Estimated increase');
        return `${change} ${number(Math.abs(delta))} tokens (${percent(Math.abs(delta) / before * 100)})`;
    }
    function requestRate(stats) {
        if (stats?.version !== 1 || !count(stats.outputTokens) || !stats.outputTokens || !amount(stats.requestMs) || !stats.requestMs
            || !count(stats.requests) || !stats.requests || !count(stats.excludedRequests)) return null;
        const rate = stats.outputTokens * 1000 / stats.requestMs;
        return Number.isFinite(rate) && rate > 0 ? rate : null;
    }
    function breakdown(stats) {
        const u = stats?.usage;
        if (!u || !requestRate(stats) || ![u.input, u.cacheRead, u.cacheWrite, u.reportedRequests, u.estimatedRequests, u.unpricedRequests].every(count)
            || u.reportedRequests + u.estimatedRequests + u.unpricedRequests !== stats.requests
            || !amount(u.reportedUsd) || !amount(u.estimatedUsd) || !amount(u.reportedUsd + u.estimatedUsd)
            || (!u.reportedRequests && u.reportedUsd !== 0) || Boolean(u.estimatedRequests) !== Boolean(u.estimatedUsd)) return null;
        const total = u.input + u.cacheRead + u.cacheWrite + stats.outputTokens;
        if (!count(total)) return null;
        const cost = u.reportedRequests || u.estimatedRequests ? u.reportedUsd + u.estimatedUsd : null;
        return { ...u, total, cost };
    }
    function node(tag, text, className) {
        const el = root.document.createElement(tag);
        el.textContent = text;
        if (className) el.className = className;
        return el;
    }
    function cacheLine(tokens) {
        const share = cacheShare(tokens);
        const line = node('div', '', 'pi-cache-share');
        line.title = cacheBasis;
        line.append(node('span', cacheLabel), node('strong', percent(share)));
        if (share !== null) {
            const bar = node('div', '', 'pi-usage-track');
            bar.setAttribute('aria-hidden', 'true');
            const fill = node('span', ''); fill.style.width = `${share}%`; bar.append(fill); line.append(bar);
        }
        return line;
    }
    function reply(stats) {
        const panel = root.document.getElementById('pi-reply-usage');
        const rate = requestRate(stats);
        panel.hidden = !rate;
        const list = panel.querySelector('dl'); list.replaceChildren();
        const summary = panel.querySelector('summary'); summary.replaceChildren();
        if (!rate) { panel.open = false; return; }
        const u = breakdown(stats);
        const partial = stats.excludedRequests > 0;
        summary.append(node('span', t('最近完成的回复', 'Last completed reply') + (partial ? t('（部分）', ' (partial)') : '')));
        const cost = u?.cost != null && !u.unpricedRequests ? (u.estimatedRequests ? '≈ ' : '') + price(u.cost) : '';
        if (cost) summary.append(node('strong', cost));
        function row(label, value) { list.append(node('dt', label), node('dd', value)); }
        row(t('有效请求', 'Valid requests'), number(stats.requests));
        if (partial) row(t('已排除', 'Excluded'), number(stats.excludedRequests));
        const seconds = ms => ms < 10 ? '<0.01 s' : `${(ms / 1000).toFixed(2)} s`;
        const timing = stats.timing;
        const split = amount(timing?.elapsedMs) && timing.elapsedMs >= stats.requestMs && amount(timing.toolMs)
            && timing.toolMs <= timing.elapsedMs && count(timing.tools) && (timing.tools > 0 || timing.toolMs === 0);
        if (split) row(t('回复总耗时', 'Reply duration'), seconds(timing.elapsedMs));
        row(t('请求耗时', 'Request time'), seconds(stats.requestMs));
        if (split) row(t(`工具耗时（${number(timing.tools)} 次）`, `Tool time (${number(timing.tools)})`), seconds(timing.toolMs));
        row(t('请求平均', 'Average rate'), `≈ ${rate.toLocaleString(locale, { maximumFractionDigits: 1 })} tok/s`);
        if (u) row(t('输入', 'Input'), number(u.input));
        row(t('输出', 'Output'), number(stats.outputTokens));
        if (u) {
            row(t('缓存读取 / 写入', 'Cache read / write'), `${number(u.cacheRead)} / ${number(u.cacheWrite)}`);
            row(cacheLabel, percent(cacheShare(u)));
            row(t('总 Token', 'Total tokens'), number(u.total));
            if (u.reportedRequests) row(t('服务商实报', 'Provider reported'), price(u.reportedUsd));
            if (u.estimatedRequests) row(t('估算费用', 'Estimated cost'), price(u.estimatedUsd));
            if (u.unpricedRequests) row(t('费用未知的请求', 'Unpriced requests'), number(u.unpricedRequests));
        }
        panel.querySelector('p').textContent = (split ? t('总耗时从首次模型请求到最终回复，含重试与等待。并行工具按重叠时间去重。',
            'Reply duration includes waits and retries from the first model request. Overlapping tool intervals count once. ') : '')
            + t('请求耗时只计有效主模型请求，含请求等待，不含工具执行和压缩摘要。',
                'Request time includes valid main-model requests and their waits. Excludes tools and compaction.');
    }
    function render(stats) {
        const $ = id => root.document.getElementById(id);
        const usage = context(stats?.contextUsage);
        const remaining = $('pi-context-remaining');
        remaining.hidden = !usage.known;
        remaining.textContent = usage.known ? t(`窗口剩余约 ${number(usage.remaining)} tokens`, `About ${number(usage.remaining)} tokens left in window`) : '';
        const tokens = stats?.tokens;
        for (const [id, field] of [['input', 'input'], ['output', 'output'], ['cache', 'cacheRead'], ['write', 'cacheWrite'], ['total', 'total']]) {
            $('pi-stat-' + id).textContent = number(tokens?.[field]);
        }
        $('pi-stat-write-label').textContent = t('缓存写入', 'Cache write');
        $('pi-stat-total-label').textContent = t('总 Token', 'Total tokens');
        $('pi-stat-cost').textContent = stats?.cost === 0 && tokens?.total > 0 ? '--' : price(stats?.cost);
        $('pi-stat-share').replaceChildren(cacheLine(tokens));
        $('pi-stat-scope').textContent = t('所有分支累计。费用可能含估算，未定价的用量不代表免费。',
            'All branches. Costs may include estimates. Unpriced usage is not necessarily free.');
    }
    return { cacheShare, cacheLine, cacheLabel, cacheBasis, percent, price, context, threshold, renderThreshold, reduction, requestRate, breakdown, render, reply };
});
