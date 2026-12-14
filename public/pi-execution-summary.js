// Read the current owners at paint time. No task records or control requests live here.
(() => {
    const t = (zh, en) => window.PiI18n?.locale === 'en' ? en : zh;
    const text = value => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
    const needsReview = run => ['paused', 'partial', 'failed', 'rejected'].includes(run.state)
        || (['running', 'queued'].includes(run.state) && (run.activity?.state === 'needs_attention' || run.children?.some(needsReview)));
    const active = run => run.state === 'running' || run.state === 'queued';
    const clock = ms => {
        const seconds = Math.floor(Math.max(0, ms) / 1000);
        return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    };
    function create({ root, read, review, work, details, locateFailure, verifyDelivery }) {
        const button = root.querySelector('button');
        const name = t('执行概览', 'Execution');
        button.querySelector('strong').textContent = name;
        const dialog = document.createElement('dialog');
        dialog.id = 'pi-execution-dialog';
        dialog.setAttribute('aria-labelledby', 'pi-execution-title');
        dialog.innerHTML = `<header><strong id="pi-execution-title"></strong><button type="button">×</button></header>
            <div class="exec-body"><div class="exec-phase"><span></span><time></time></div>
            <div class="exec-tools"></div><button type="button" data-exec="review"></button>
            <button type="button" data-exec="delivery"></button><button type="button" data-exec="failure"></button>
            <button type="button" data-exec="plan"></button><button type="button" data-exec="children"></button>
            <button type="button" data-exec="results"></button><button type="button" data-exec="queue"></button></div>
            <footer><button type="button" data-exec="work"></button><button type="button" data-exec="details"></button></footer>`;
        document.body.append(dialog);
        const find = selector => dialog.querySelector(selector);
        find('header strong').textContent = name;
        const close = find('header button');
        close.setAttribute('aria-label', t('关闭', 'Close'));
        close.onclick = () => dialog.close();
        const phaseLabel = find('.exec-phase span'), time = find('time'), tools = find('.exec-tools');
        const actions = new Map();
        const targets = { plan: 'pi-task-progress', children: 'pi-subagent-runs', results: 'pi-task-results' };
        const queue = document.getElementById('pi-queue');
        let frame, timer, started;
        function show(id, label, value = '', note = '') {
            const item = actions.get(id);
            item.hidden = !label;
            item.children[0].textContent = label || '';
            item.children[1].textContent = value;
            item.children[2].textContent = note;
            item.children[2].hidden = !note;
        }
        function tick() {
            time.textContent = started == null ? '' : clock(performance.now() - started);
        }
        function stopClock() { clearInterval(timer); timer = null; }
        function reset() {
            cancelAnimationFrame(frame); frame = null; started = null;
            stopClock(); root.hidden = true;
            if (dialog.open) dialog.close();
            for (const id of actions.keys()) show(id, '');
            phaseLabel.textContent = tools.textContent = time.textContent = '';
        }
        function render() {
            const view = read();
            if (!view) return reset();
            const { phase, plan, pending, runs, background, streaming, compacting, stopping, shell, retrying } = view;
            const activeRuns = runs.filter(active);
            const attention = runs.filter(needsReview).length;
            const { results } = view;
            const alert = pending || view.uncertain || attention || results?.state === 'attention';
            root.hidden = !(streaming || compacting || stopping || shell || retrying || pending || activeRuns.length
                || background || attention || results || view.uncertain || view.queued || plan?.some(step => step.status !== 'completed')) && !dialog.open;
            root.dataset.tone = alert ? 'attention' : 'active';
            button.title = alert ? t('执行概览 · 需处理', 'Execution · Needs attention') : name;
            button.setAttribute('aria-label', button.title);
            if (!dialog.open) return;
            const status = pending ? t('等待你处理', 'Waiting for you') : stopping ? t('正在停止或取回', 'Stopping or retrieving')
                : compacting ? t('压缩上下文', 'Compacting context') : retrying ? (phase?.kind === 'retry' && view.phaseLabel || t('正在重试', 'Retrying'))
                : shell ? t('Shell 执行中', 'Running shell') : !streaming ? t('空闲', 'Idle')
                : phase?.kind === 'text' ? t('正在生成回复', 'Writing reply')
                : phase?.kind === 'tool' ? t('执行工具', 'Running tools') : view.phaseLabel || t('执行中', 'Running');
            phaseLabel.textContent = t('主 Agent · ', 'Main agent · ') + status;
            time.hidden = !streaming || started == null;
            if (time.hidden) stopClock();
            else { tick(); timer ??= setInterval(tick, 1000); }
            const names = streaming && phase?.kind === 'tool' ? [...phase.active.values()].slice(0, 4).map(item => text(item.detail)) : [];
            if (names.length && phase.active.size > names.length) names.push(`+${phase.active.size - names.length}`);
            tools.hidden = !names.length;
            tools.textContent = names.join(' · ');
            show('review', pending && t('查看待处理请求', 'Review requests'), String(pending));
            show('delivery', view.uncertain && t('核对上次提交', 'Check last submission'), '', view.uncertain ? t('送达情况未知。刷新记录和队列，草稿会保留。', 'Delivery unknown. Refresh history and queue while keeping your draft.') : '');
            show('failure', view.failure && t('本轮最近失败的工具', 'Last failed tool this run'), text(view.failure));
            const step = plan?.find(item => item.status === 'in_progress');
            show('plan', plan?.length && t('任务计划', 'Plan'), plan ? `${plan.filter(item => item.status === 'completed').length}/${plan.length}` : '', text(step?.step));
            const fg = activeRuns.filter(run => run.foreground).length, bg = activeRuns.length - fg;
            const parts = [fg && t(`前台 ${fg}`, `${fg} foreground`), bg && t(`后台 ${bg}`, `${bg} background`),
                !bg && background && t('后台工作未结束', 'Background work pending'), attention && t(`需关注 ${attention}`, `${attention} flagged`)].filter(Boolean);
            const focus = runs.find(needsReview) || activeRuns[0];
            show('children', (runs.length || background) && t('子 Agent', 'Sub-agents'), parts.join(' · ') || t('已结束', 'Finished'), text(focus?.label));
            show('results', results && t('任务结果', 'Task results'), text(results?.text));
            show('queue', view.queued && queue.querySelector('button') && !queue.hidden && t('待发消息', 'Queued messages'), String(view.queued));
            show('work', t('工作中', 'Work'));
            show('details', t('耗时与用量', 'Timing & usage'));
        }
        function update() {
            if (frame == null) frame = requestAnimationFrame(() => { frame = null; render(); });
        }
        for (const item of dialog.querySelectorAll('[data-exec]')) {
            const id = item.dataset.exec;
            actions.set(id, item);
            item.innerHTML = '<strong></strong><span></span><small></small><i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';
            item.onclick = () => {
                render();
                if (!dialog.open || item.hidden) return;
                dialog.close();
                if (id === 'delivery') return verifyDelivery();
                if (id === 'failure') return locateFailure();
                if (id === 'review') return review();
                if (id === 'work') return work();
                if (id === 'details') return details();
                if (id === 'queue') return queue.querySelector('button')?.click();
                const target = document.getElementById(targets[id]);
                if (!target || target.hidden) return;
                target.open = true;
                target.querySelector('summary').focus({ preventScroll: true });
            };
        }
        button.onclick = () => {
            render();
            if (root.hidden || dialog.open) return;
            dialog.showModal(); render(); close.focus();
        };
        dialog.addEventListener('close', () => { stopClock(); update(); });
        return { update, reset, start() { started ??= performance.now(); update(); },
            restore(live) {
                started = live?.running && Number.isSafeInteger(live.elapsedMs) && live.elapsedMs >= 0 ? performance.now() - live.elapsedMs : null;
                update();
            }, settle() { started = null; update(); } };
    }
    window.PiExecutionSummary = { create };
})();
