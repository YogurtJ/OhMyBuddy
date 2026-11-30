(() => {
    const t = globalThis.PiI18n?.t || (s => s);
    const metrics = { asr: '收句到转写', receipt: '提交到回执', play: '结果到首次排播', floor: '压低音量到裁决' };
    const marks = { ok: '符合预期', falseStop: '误打断', missed: '应停未停', cut: '句中截断' };
    const empty = () => ({ samples: { asr: [], receipt: [], play: [], floor: [] }, marks: { ok: 0, falseStop: 0, missed: 0, cut: 0 }, resumed: 0, interrupted: 0 });
    class PiVoiceMeasurements {
        constructor(node, clock = () => performance.now()) {
            this.clock = clock;
            this.groups = { headset: empty(), speaker: empty() };
            this.panel = node('details', 'pi-rtv-measure');
            this.panel.append(node('summary', '', t('实听记录')));
            const label = node('label', '', t('收听方式'));
            this.route = node('select');
            for (const [value, name] of [['headset', '耳机'], ['speaker', '外放']]) this.route.append(new Option(t(name), value));
            this.route.addEventListener('change', () => { this.resetAnchors(); this.render(); });
            label.append(this.route); this.panel.append(label);
            this.report = node('pre'); this.panel.append(this.report);
            const actions = node('div', 'pi-rtv-observations');
            for (const [key, name] of Object.entries(marks)) {
                const button = node('button', '', t(name)); button.type = 'button';
                button.addEventListener('click', () => { this.group.marks[key]++; this.render(); }); actions.append(button);
            }
            const copy = node('button', '', t('复制本次统计')); copy.type = 'button';
            copy.addEventListener('click', async () => {
                const data = this.text('headset') + '\n\n' + this.text('speaker');
                try { await navigator.clipboard.writeText(data); } catch { this.report.textContent = data; }
            });
            actions.append(copy); this.panel.append(actions);
            this.resetAnchors(); this.render();
        }
        get group() { return this.groups[this.route.value]; }
        resetAnchors() { this.starts = new Map(); this.duckAt = null; }
        start(key) {
            if (this.starts.has(key)) return;
            if (this.starts.size >= 128) this.starts.delete(this.starts.keys().next().value);
            this.starts.set(key, this.clock());
        }
        sample(kind, duration) {
            if (!Number.isFinite(duration) || duration < 0) return;
            const values = this.group.samples[kind];
            if (values.length >= 256) values.shift();
            values.push(Math.round(duration)); this.render();
        }
        end(key, kind) {
            if (!this.starts.has(key)) return;
            const start = this.starts.get(key); this.starts.delete(key);
            this.sample(kind, this.clock() - start);
        }
        boundary(id) { this.start('asr/' + id); }
        input(event) {
            if (event.stage === 'final') this.end('asr/' + event.turnId, 'asr');
            if (event.stage === 'pending') this.start('receipt/' + event.turnId);
            if (event.stage === 'clear') { this.starts.delete('asr/' + event.turnId); this.starts.delete('receipt/' + event.turnId); }
        }
        agent(event) {
            if (event?.type === 'receipt' && event.operation) this.end('receipt/' + event.operation.turnId, 'receipt');
            if (event?.type === 'result' && Number.isSafeInteger(event.answerRevision)) this.start('play/' + event.answerRevision);
        }
        playout(event) {
            if (event.stage !== 'queued') return;
            const key = 'play/' + event.answerRevision;
            if (this.starts.has(key)) {
                this.starts.set('passage/' + event.passageId, this.starts.get(key));
                this.starts.delete(key);
            }
        }
        scheduled(passageId) { this.end('passage/' + passageId, 'play'); }
        floor(action, playing) {
            if (action === 'duck' && playing && this.duckAt == null) this.duckAt = this.clock();
            if (this.duckAt == null || !['interrupt', 'resume'].includes(action)) return;
            this.group[action === 'resume' ? 'resumed' : 'interrupted']++;
            this.sample('floor', this.clock() - this.duckAt); this.duckAt = null;
        }
        text(route) {
            const g = this.groups[route];
            const count = Object.values(g.marks).reduce((sum, n) => sum + n, 0);
            const rows = [t(route === 'speaker' ? '外放' : '耳机') + ' · ' + t('已标记 {0} 轮', count)];
            for (const [kind, name] of Object.entries(metrics)) {
                const a = [...g.samples[kind]].sort((x, y) => x - y);
                const q = p => a[Math.ceil(a.length * p) - 1];
                rows.push(`${t(name)}  ${a.length ? `P50 ${q(.5)} / P95 ${q(.95)} ms` : '—'}  (n=${a.length})`);
            }
            rows.push(`${t('恢复音量')} ${g.resumed} · ${t('让出话轮')} ${g.interrupted}`);
            rows.push(Object.entries(marks).map(([k, name]) => `${t(name)} ${g.marks[k]}`).join(' · '));
            return rows.join('\n');
        }
        render() { this.report.textContent = this.text(this.route.value); }
    }
    window.PiVoiceMeasurements = PiVoiceMeasurements;
})();
