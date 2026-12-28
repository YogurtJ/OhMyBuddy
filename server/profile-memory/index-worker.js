'use strict';

const { immediate } = require('./transaction');
const { parentPort, workerData } = require('node:worker_threads');
const { pathToFileURL } = require('node:url');
const { createIndex } = require('./index');
const { prepareProfileDatabase } = require('./schema-prep');
const { createMutationLock } = require('./mutation-lock');
const MAX_HIT_IDS = 200, MAX_HITS_PER_ID = 1000;
// Advisory counters never wait behind another writer for the connection's normal 5 s.
const HIT_BUSY_TIMEOUT_MS = 100;

const ready = (async () => {
    const upstream = await import(pathToFileURL(workerData.bundle).href);
    const root = workerData.context.profileRoot;
    const db = new upstream.DatabaseManager(root);
    // Hermes creates sessions.db before the memories table. Readers must see
    // either no file or a complete schema, without advancing the user revision.
    await createMutationLock(root).inspect(() => {
        prepareProfileDatabase(root, workerData.bundle);
        db.getDb();
    });
    // The index holds a connection. Finish any generation-changing recovery
    // before capturing it, off the RPC loop.
    await db.waitForStartupIntegrityScan();
    const index = createIndex(db, upstream, workerData.context);
    let search;
    upstream.registerSessionSearchTool({ registerTool: tool => { search = tool; } }, db, { variant: 'legacy' }, {
        isHistoryIncomplete: () => {
            const coverage = index.coverage();
            return coverage.limited || !coverage.initialSweepComplete;
        },
    });
    return { index, search, upstream, db };
})();
// Observe initialization rejection even before the first message arrives.
ready.catch(() => {});
let queue = Promise.resolve();
parentPort.on('message', message => {
    queue = queue.then(async () => {
        try {
            const { index, search, upstream, db } = await ready;
            let result;
            if (message.operation === 'refresh') {
                index.reconcile();
                index.index(message.args.file);
                result = index.advance();
            } else if (message.operation === 'search') {
                index.reconcile();
                result = await search.execute('profile-search', message.args);
                if (index.reconcile()) throw new Error('Profile session sources changed; retry search');
                const coverage = index.coverage();
                result.details = { ...result.details, coverage };
                // The standalone slash command would scan outside this profile.
                if (result.details.message?.includes('/memory-index-sessions')) {
                    const text = 'No verified sessions indexed for this profile yet.';
                    result.content = [{ type: 'text', text: result.details.partialCoverage ? 'History incomplete. ' + text : text }];
                    result.details.message = text;
                }
            } else if (message.operation === 'hits') {
                // Advisory recall counters for rows memory_search returned: [rowId, times] pairs,
                // applied with upstream recordSearchHits in one IMMEDIATE transaction. Never touches sources.
                const counts = message.args?.counts;
                if (!Array.isArray(counts) || !counts.length || counts.length > MAX_HIT_IDS || new Set(counts.map(pair => pair?.[0])).size !== counts.length
                    || !counts.every(pair => Array.isArray(pair) && pair.length === 2 && Number.isSafeInteger(pair[0]) && pair[0] > 0
                        && Number.isSafeInteger(pair[1]) && pair[1] > 0 && pair[1] <= MAX_HITS_PER_ID)) throw new Error('Invalid recall counts');
                const connection = db.getDb();
                const previous = Number(Object.values(connection.prepare('PRAGMA busy_timeout').get() || {})[0]);
                connection.exec(`PRAGMA busy_timeout = ${HIT_BUSY_TIMEOUT_MS}`);
                try {
                    immediate(connection, () => {
                        for (let level = 1, top = Math.max(...counts.map(pair => pair[1])); level <= top; level++)
                            upstream.recordSearchHits(db, counts.filter(pair => pair[1] >= level).map(pair => pair[0]));
                    });
                } finally { connection.exec(`PRAGMA busy_timeout = ${Number.isSafeInteger(previous) && previous >= 0 ? previous : 5000}`); }
            } else if (message.operation === 'close') { index.close(); await db.waitForStartupIntegrityScan(); }
            else throw new Error('Unknown profile index operation');
            parentPort.postMessage({ id: message.id, result });
        } catch (error) { parentPort.postMessage({ id: message.id, error: error.message }); }
    });
});
