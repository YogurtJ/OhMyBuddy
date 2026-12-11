const path = require('node:path');
const { once } = require('node:events');
const { withVerifiedFile } = require('./pi-file-bytes');
const { MAX_FILE_BYTES } = require('./pi-document-uploads');
const { audioMime } = require('./pi-audio-transcription');

function requestedRange(header, size) {
    if (!header) return { start: 0, end: size - 1 };
    const match = /^bytes=(\d{0,16})-(\d{0,16})$/.exec(header);
    if (!match || !(match[1] || match[2])) return null;
    const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) return null;
    return { start, end };
}

function mountAudioTranscription(router, service) {
    const input = ({ cwd, sessionId, id }) => ({ cwd, sessionId, id });
    const respond = action => async (req, res) => {
        try { await action(req, res); }
        catch (error) {
            if (res.destroyed) return;
            if (res.headersSent) return res.destroy();
            const status = error.status || error.statusCode || (error.code === 'ENOENT' ? 404 : 500);
            res.status(status).json({ error: status < 500 && error.status ? error.message : '录音处理暂不可用，请检查录音与语音设置' });
        }
    };
    const base = '/uploads/transcription';
    router.get(base, respond(async (req, res) => {
        const action = req.query.action || 'status';
        if (!['status', 'prepare', 'read'].includes(action)) return res.sendStatus(400);
        res.json(await service.operation(input(req.query), action));
    }));
    router.post(base, respond(async (req, res) => {
        res.json(await service.operation(input(req.body || {}), 'start', req.body));
    }));
    router.post(base + '/agent', respond(async (req, res) => {
        const worker = req.workspaceIdentity?.kind === 'agent-thread' && req.workspaceIdentity.worker;
        if (!worker || worker.disposed || worker.noSession || worker.restarting) return res.sendStatus(403);
        if (!['prepare', 'status', 'start', 'read'].includes(req.body?.action)) return res.sendStatus(400);
        res.json(await service.operation({ cwd: worker.cwd, sessionId: worker.sessionId, id: req.body.id }, req.body.action, req.body, worker));
    }));
    router.get(base + '/audio', respond(async (req, res) => {
        const target = input(req.query);
        const authorized = await service.scope(target);
        const { documents } = service;
        const { object, reference } = authorized;
        const leave = documents.reserve();
        const controller = new AbortController();
        const cancel = () => controller.abort();
        res.once('close', cancel);
        try {
            await withVerifiedFile(path.join(object.folder, 'original'), { check: object.check, maxBytes: MAX_FILE_BYTES, signal: controller.signal }, async file => {
                const size = file.size, range = requestedRange(req.headers.range, size);
                if (size !== reference.size) return res.sendStatus(409);
                if (!range) return res.status(416).set('Content-Range', `bytes */${size}`).end();
                let mime;
                await file.transfer(bytes => { mime ||= audioMime(bytes, reference.name); }, {
                    expectedRevision: reference.revision, beforeComplete: () => documents.checkCurrent(target, authorized)
                });
                const partial = Boolean(req.headers.range);
                res.status(partial ? 206 : 200).set({ 'Content-Type': mime, 'Accept-Ranges': 'bytes', 'Content-Length': String(range.end - range.start + 1),
                    'Content-Security-Policy': "default-src 'none'; sandbox", 'Cross-Origin-Resource-Policy': 'same-origin',
                    ...(partial && { 'Content-Range': `bytes ${range.start}-${range.end}/${size}` }) });
                if (req.method !== 'HEAD') await file.range(range.start, range.end, async bytes => {
                    if (!res.write(bytes)) await once(res, 'drain', { signal: controller.signal });
                }, { beforeComplete: () => documents.checkCurrent(target, authorized) });
                res.end();
            });
        } finally {
            res.removeListener('close', cancel);
            leave();
        }
    }));
}
module.exports = { mountAudioTranscription, requestedRange };
