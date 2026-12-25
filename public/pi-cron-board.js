/* Read-only views of the scheduler snapshot. Only the server determines the next run. */
(() => {
    const t = (s, ...args) => window.PiI18n.t(s, ...args);
    const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const activeRun = job => job.activeRun || (['waiting', 'dispatching', 'running', 'uncertain'].includes(job.lastRun?.status) ? job.lastRun : null);
    const ended = (job, now) => job.schedule.kind === 'once' && !activeRun(job) &&
        (job.nextAt === null || !job.enabled && job.schedule.at <= now);
    const calendar = () => new Intl.DateTimeFormat(window.PiI18n.locale, { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' });
    const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const failed = status => ['failed', 'error', 'stopped'].includes(status);
    const matches = (job, state, now) => {
        const live = activeRun(job);
        switch (state) {
            case 'active': return Boolean(live);
            case 'paused': return !job.enabled && !live && !ended(job, now);
            case 'issues': return live ? live.status === 'uncertain' : failed(job.lastRun?.status);
            case 'enabled': return job.enabled && !ended(job, now);
            default: return true;
        }
    };

    function groups(jobs, view, state, search, now, targetName) {
        const query = search.trim().toLocaleLowerCase();
        const result = new Map();
        const day = calendar();
        const labels = ['正在进行', '重复任务', '单次安排', '已暂停', '历史任务'];
        if (view !== 'agenda') for (const label of labels) result.set(t(label), []);
        for (const job of jobs) {
            if (!matches(job, state, now)) continue;
            if (query && ![job.name, job.prompt, job.target.cwd, targetName(job), job.schedule.timeZone]
                .some(value => value?.toLocaleLowerCase().includes(query))) continue;
            const past = ended(job, now);
            if (view === 'agenda') {
                if (past || !job.enabled || !job.nextAt) continue;
                const label = day.format(job.nextAt);
                if (!result.has(label)) result.set(label, []);
                result.get(label).push(job);
            } else if (query || past === (view === 'history')) {
                const key = activeRun(job) ? 0 : past ? 4 : !job.enabled ? 3 : job.schedule.kind === 'cron' ? 1 : 2;
                result.get(t(labels[key])).push(job);
            }
        }
        const sorted = [...result].filter(([, entries]) => entries.length);
        for (const [, entries] of sorted) entries.sort((a, b) => ended(a, now)
            ? (b.lastRun?.completedAt || b.schedule.at) - (a.lastRun?.completedAt || a.schedule.at)
            : (a.nextAt || Infinity) - (b.nextAt || Infinity));
        if (view === 'agenda') sorted.sort((a, b) => a[1][0].nextAt - b[1][0].nextAt);
        return sorted;
    }

    // Buttons link to actual records, including gaps and skipped runs. Never infer success from missing data.
    function runIndex({ runs, node, button, label, filter, onFilter }) {
        const nav = node('div', 'cron-run-index');
        const bar = node('div', 'cron-run-strip'), heading = node('div', 'cron-run-heading');
        heading.append(node('h3', '', t('运行记录')), node('small', '', t('最近 {0} 次', runs.length)));
        const select = node('select');
        select.setAttribute('aria-label', t('筛选运行记录'));
        const filters = [
            ['all', '全部结果', () => true],
            ['issues', '异常与停止', run => failed(run.status) || run.status === 'uncertain'],
            ['success', '已完成', run => ['completed', 'silent'].includes(run.status)],
            ['skip', '跳过与取消', run => ['skipped', 'cancelled'].includes(run.status)]
        ];
        for (const [key, name, test] of filters) select.append(new Option(`${t(name)} · ${runs.filter(test).length}`, key));
        heading.append(select);
        const rows = [];
        const empty = node('p', 'cron-muted', t('没有符合条件的运行记录。'));
        function apply(value) {
            select.value = value;
            const test = filters.find(([key]) => key === value)[2];
            rows.forEach((row, i) => { row.hidden = !test(runs[i]); });
            empty.hidden = rows.some(row => !row.hidden);
        }
        select.onchange = () => { onFilter(select.value); apply(select.value); };
        for (const [i, run] of runs.slice(0, 24).entries()) {
            const mark = button('', null, () => {
                if (rows[i].hidden) { onFilter('all'); apply('all'); }
                rows[i].focus({ preventScroll: true }); rows[i].scrollIntoView({ block: 'nearest' });
            }, `cron-run-mark ${run.status}`);
            mark.title = label(run); mark.setAttribute('aria-label', mark.title);
            bar.prepend(mark);
        }
        const latest = runs.slice(0, 24);
        const issues = latest.filter(filters[1][2]).length;
        const summary = node('div', 'cron-run-caption');
        summary.append(node('span', '', t('最近 {0} 次中有 {1} 次异常或停止', latest.length, issues)), node('span', '', t('最新在右侧')));
        nav.append(heading, bar, summary, empty);
        return { nav, rows, finish: () => apply(filter) };
    }

    function weekdayPicker({ node, button, initial, change }) {
        const group = node('div', 'cron-days');
        group.setAttribute('role', 'group'); group.setAttribute('aria-label', t('选择星期'));
        const selected = new Set(initial.split(',').map(n => Number(n) % 7));
        const days = [1, 2, 3, 4, 5, 6, 0];
        for (const day of days) {
            const control = button(dayNames[day], null, () => {
                if (!selected.delete(day)) selected.add(day);
                control.setAttribute('aria-pressed', String(selected.has(day)));
                change();
            });
            control.setAttribute('aria-pressed', String(selected.has(day))); group.append(control);
        }
        return { group, expression: () => days.filter(d => selected.has(d)).join(',') };
    }
    window.PiCronBoard = { groups, activeRun, ended, dayNames, deviceZone, runIndex, weekdayPicker };
})();
