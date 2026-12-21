((root, factory) => {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.PiNestedTools = api;
})(typeof window === 'object' ? window : globalThis, root => {
    const LIMIT = 256, DEPTH = 8, TEXT = 32768;
    const t = (s, ...args) => root.PiI18n?.t?.(s, ...args) ?? s.replace(/\{(\d+)\}/g, (_, i) => args[i] ?? '');
    const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 1024;
    const bounded = value => typeof value === 'string' ? value.slice(0, TEXT) + (value.length > TEXT ? '\n' + t('显示已截断') : '') : '';
    function argsText(args) {
        try { return bounded(JSON.stringify(args, null, 2) || ''); } catch { return ''; }
    }
    // Pi 0.99 assigns <caller>/<positive integer>, and flattens descendants into the
    // model-issued parent's nestedCalls. No arbitrary id-prefix inference is allowed.
    const validPart = part => /^[1-9]\d{0,8}$/.test(part);
    const validName = name => typeof name === 'string' && name.length > 0 && name.length <= 256;
    function records(parentId, record) {
        if (!validId(parentId) || !Array.isArray(record?.calls)) return { calls: [], complete: false };
        const source = record.calls.slice(0, LIMIT), ids = new Map();
        for (const call of source) if (validId(call?.id)) ids.set(call.id, (ids.get(call.id) || 0) + 1);
        const calls = [], accepted = new Set([parentId]);
        let argumentBytes = 0, complete = record.complete === true;
        // Native records are start ordered: a child cannot precede its caller.
        for (const call of source) {
            if (ids.get(call?.id) !== 1 || !call.id.startsWith(parentId + '/')) continue;
            const suffix = call.id.slice(parentId.length + 1).split('/');
            if (suffix.length > DEPTH || !suffix.every(validPart)) continue;
            const parent = call.id.slice(0, call.id.lastIndexOf('/'));
            if (!accepted.has(parent) || !validName(call.name)) continue;
            accepted.add(call.id);
            let args, omitted = call.argumentsBytes;
            try {
                if (call.arguments !== undefined) {
                    const json = JSON.stringify(call.arguments), bytes = new TextEncoder().encode(json).length;
                    if (call.arguments && typeof call.arguments === 'object' && !Array.isArray(call.arguments)
                        && bytes <= 8192 && argumentBytes + bytes <= 32768) { args = call.arguments; argumentBytes += bytes; }
                    else { omitted = bytes; complete = false; }
                }
            } catch { complete = false; }
            if (omitted !== undefined || call.status === 'unfinished') complete = false;
            calls.push({ id: call.id, parent, name: call.name, arguments: args,
                argumentsBytes: omitted, status: ['ok', 'error', 'unfinished'].includes(call.status) ? call.status : 'unfinished',
                durationMs: Number.isSafeInteger(call.durationMs) && call.durationMs >= 0 ? call.durationMs : null,
                error: typeof call.error === 'string' ? call.error.slice(0, 500) : '' });
        }
        return { calls, complete: complete && source.length === record.calls.length && calls.length === source.length };
    }
    function mutations(parentId, record, policy) {
        if (!Array.isArray(record?.calls) || record.calls.length > LIMIT) return [];
        const normalized = records(parentId, record);
        return normalized.calls.filter(call => call.status === 'ok' && ['edit', 'write'].includes(call.name)
            && typeof call.arguments?.path === 'string' && call.arguments.path.trim() && call.arguments.path.length <= 4096
            && !/[\x00-\x1f\x7f]/.test(call.arguments.path) && !policy.restricted(call.arguments.path)
            && (call.name !== 'write' || typeof call.arguments.content === 'string'
                && new TextEncoder().encode(call.arguments.content).length <= policy.maxBytes));
    }
    function container(row) {
        let host = row.querySelector(':scope > .pi-nested-tools');
        if (!host) { host = root.document.createElement('section'); host.className = 'pi-nested-tools'; row.append(host); }
        return host;
    }
    function paint(row) {
        const data = row._piNested;
        if (!data) return;
        const host = container(row);
        if (data.nodes?.get(row.dataset.toolId) === host) return paintChanges(data, data.dirty);
        const opened = new Set([...host.querySelectorAll('details[open]')].map(node => node.dataset.nestedId));
        host.replaceChildren();
        const note = root.document.createElement('p'); note.className = 'pi-nested-note';
        note.textContent = data.persisted ? t('嵌套调用 · 原生记录不保存输出；编辑差异不可恢复') : t('嵌套调用 · 实时输出仅在本页保留');
        if (!data.complete) note.append(' · ' + t('记录不完整或仍在执行'));
        host.append(note);
        data.nodes = new Map([[row.dataset.toolId, host]]);
        paintChanges(data, data.calls.keys(), opened);
    }
    function paintChanges(data, ids, opened) {
        for (const id of ids) {
            const existing = data.nodes.get(id);
            if (existing) { existing._piUpdate(); continue; }
            const call = data.calls.get(id);
            const owner = data.nodes.get(call.parent); if (!owner) continue;
            const node = root.document.createElement('details'); node.className = 'pi-nested-call'; node.dataset.nestedId = call.id;
            node.dataset.detailKey = `nested:${call.id}`;
            const summary = root.document.createElement('summary');
            const name = root.document.createElement('strong'); name.textContent = call.name;
            const state = root.document.createElement('span');
            summary.append(name, state); node.append(summary); owner.append(node); data.nodes.set(id, node);
            let args, output;
            node._piUpdate = () => {
                const current = data.calls.get(id);
                const label = t(({ ok: '完成', error: '失败', unfinished: '未完成' })[current.status]) + (current.durationMs != null ? ` · ${current.durationMs}ms` : '');
                if (state.textContent !== label) state.textContent = label;
                if (!args) return;
                const input = current.arguments === undefined
                    ? t('参数未保留{0}', Number.isSafeInteger(current.argumentsBytes) ? ` (${current.argumentsBytes} bytes)` : '') : argsText(current.arguments);
                if (args.textContent !== input) args.textContent = input;
                output.textContent = (data.persisted ? t('原生记录未保存此调用的输出') : current.output || t('尚无输出'))
                    + (current.error ? '\n' + current.error : '');
            };
            const load = () => {
                if (args) return;
                const detail = root.document.createElement('div'); detail.className = 'pi-nested-detail';
                args = root.document.createElement('pre'); output = root.document.createElement('pre');
                detail.append(args, output); node.append(detail); node._piUpdate();
            };
            summary.addEventListener('click', load); node.addEventListener('toggle', () => { if (node.open) load(); });
            if (opened?.has(id)) { node.open = true; load(); } else node._piUpdate();
        }
        data.dirty?.clear();
    }
    const frames = new WeakMap();
    function cancelPaint(row) {
        const frame = frames.get(row);
        if (frame !== undefined) { root.cancelAnimationFrame(frame); frames.delete(row); }
    }
    function schedulePaint(row) {
        if (frames.has(row)) return;
        if (typeof root.requestAnimationFrame !== 'function') return paint(row);
        frames.set(row, root.requestAnimationFrame(() => {
            frames.delete(row);
            if (row.isConnected) paint(row);
        }));
    }
    function persisted(row, record) {
        cancelPaint(row);
        if (!record) { delete row._piNested; row.querySelector(':scope > .pi-nested-tools')?.remove(); return; }
        const normalized = records(row.dataset.toolId, record);
        row._piNested = { persisted: true, complete: normalized.complete, calls: new Map(normalized.calls.map(call => [call.id, call])) };
        paint(row);
    }
    function live(rows, event) {
        if (!validId(event.parentToolCallId) || !validId(event.toolCallId)) return null;
        const parent = event.parentToolCallId, id = event.toolCallId, slash = id.lastIndexOf('/');
        if (slash !== parent.length || id.slice(0, slash) !== parent || !validPart(id.slice(slash + 1))
            || !validName(event.toolName) || rows.has(id) || !['tool_execution_start', 'tool_execution_update', 'tool_execution_end'].includes(event.type)) return null;
        // Top-level IDs can themselves contain '/'. Check all possible roots,
        // requiring the exact declared caller in that root's validated tree.
        let owner = null;
        for (let key = parent, depth = 0; depth <= DEPTH; depth++) {
            const row = rows.get(key);
            if (row?.isConnected && row.dataset.toolId === key && (key === parent || row._piNested?.calls.has(parent))) {
                if (owner || depth === DEPTH) return null;
                owner = row;
            }
            const split = key.lastIndexOf('/');
            if (split <= 0 || !validPart(key.slice(split + 1))) break;
            key = key.slice(0, split);
        }
        if (!owner || owner._piResult?.nestedCalls) return null;
        let data = owner._piNested;
        if (data?.persisted) return null; // Late frames cannot overwrite native truth.
        data ||= owner._piNested = { persisted: false, complete: false, calls: new Map(), dirty: new Set() };
        const previous = data.calls.get(id);
        if (previous && (previous.parent !== parent || previous.name !== event.toolName || previous.status !== 'unfinished')) return null;
        if (!previous && data.calls.size >= LIMIT) return null;
        const result = event.result || event.partialResult;
        const output = Array.isArray(result?.content) ? result.content.filter(b => b.type === 'text').map(b => bounded(b.text)).join('\n').slice(0, TEXT) : '';
        const call = { ...previous, id: event.toolCallId, parent: event.parentToolCallId, name: event.toolName,
            arguments: event.args === undefined ? previous?.arguments : event.args,
            durationMs: event.type === 'tool_execution_end' && Number.isSafeInteger(event.durationMs) && event.durationMs >= 0 ? event.durationMs : previous?.durationMs,
            status: event.type === 'tool_execution_end' ? event.isError ? 'error' : 'ok' : 'unfinished', output: output || previous?.output || '' };
        // Live arguments/output have an independent display budget; never retain
        // an unbounded result or the raw event object in page memory.
        if (event.args !== undefined) {
            const serialized = argsText(event.args);
            try { call.arguments = serialized ? JSON.parse(serialized) : undefined; } catch { call.arguments = undefined; }
        }
        data.calls.set(id, call); data.dirty.add(id); schedulePaint(owner); return owner;
    }
    return { records, mutations, persisted, live, limits: { calls: LIMIT, depth: DEPTH, text: TEXT } };
});
