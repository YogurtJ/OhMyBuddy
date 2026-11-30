// Observe only emissions from this bundled extension instance. Pi's event bus may
// also host children. A late completion from a prior session has no matching row.
export function foregroundEvents(pi) {
    const rows = new Map();
    let ui;
    const key = 'ohmybuddy-subagent-foreground';
    const reset = () => { if (rows.size) ui?.setWidget(key, undefined); rows.clear(); ui = undefined; };
    pi.on('session_start', (_event, ctx) => { reset(); if (ctx.mode === 'rpc') ui = ctx.ui; });
    pi.on('session_shutdown', reset);
    const states = new Map([['started', 'running'], ['completed', 'complete'], ['failed', 'failed'], ['aborted', 'stopped']]);
    function observe(event) {
        if (!ui || event?.mode !== 'foreground' || !states.has(event.status) || typeof event.id !== 'string'
            || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(event.id)) return;
        const previous = rows.get(event.id);
        if (event.status === 'started' ? previous : previous?.state !== 'running') return;
        const now = Date.now();
        if (!previous && rows.size >= 20) {
            const ended = [...rows.values()].find(row => row.state !== 'running');
            if (!ended) return;
            rows.delete(ended.id);
        }
        rows.set(event.id, { id: event.id, kind: 'subagent', label: String(event.description || event.agent || event.id).slice(0, 200),
            state: states.get(event.status), startedAt: previous?.startedAt || now, ...(previous && { endedAt: now }) });
        ui.setWidget(key, [JSON.stringify([...rows.values()])]);
    }
    return new Proxy(pi.events, { get(target, prop) {
        if (prop === 'emit') return (topic, data) => {
            if (topic === 'task:subagent:lifecycle') { try { observe(data); } catch { /* display is best effort */ } }
            return target.emit(topic, data);
        };
        const value = target[prop]; return typeof value === 'function' ? value.bind(target) : value;
    } });
}
