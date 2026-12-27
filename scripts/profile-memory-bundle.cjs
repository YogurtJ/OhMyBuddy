'use strict';
const imports = [
    ['DatabaseManager', 'store/db'], ['MemoryStore', 'store/memory-store'], ['SkillStore', 'store/skill-store'],
    ['parseSessionManagerSnapshot', 'store/session-indexer'], ['indexSession', 'store/session-indexer'],
    ['upsertSessionFileMetadata', 'store/session-indexer'], ['searchSessions', 'store/session-search'],
    ['searchMemories', 'store/sqlite-memory-store'], ['registerMemoryTool', 'tools/memory-tool'],
    ['registerMemorySearchTool', 'tools/memory-search-tool'], ['registerSessionSearchTool', 'tools/session-search-tool'],
    ['registerSkillTool', 'tools/skill-tool'], ['recordSearchHits', 'store/sqlite-memory-store'],
];
function buildMemoryBundle(source, esbuild = require('esbuild')) {
    const result = esbuild.buildSync({
        stdin: { contents: imports.map(([name, file]) => `export { ${name} } from './src/${file}.ts';`).join('\n'),
            resolveDir: source, sourcefile: 'profile-memory-entry.ts', loader: 'ts' },
        bundle: true, platform: 'node', format: 'esm', packages: 'external', target: 'node22',
        minifyWhitespace: true, legalComments: 'none', write: false,
    });
    return result.outputFiles[0].contents;
}
// Hermes resolves the worker relative to import.meta.url. Install the original
// file alongside either bundle, with the same hash and atomic publication.
function installIntegrityWorker(source, bundle) {
    const path = require('node:path'), fs = require('node:fs');
    const name = 'db-integrity-worker.mjs';
    const bytes = fs.readFileSync(path.join(source, 'src/store', name));
    if (require('node:crypto').createHash('sha256').update(bytes).digest('hex') !== require('../server/profile-memory/management').WORKER_SHA256)
        throw new Error('Unexpected Hermes integrity worker');
    const target = path.join(path.dirname(bundle), name), tmp = target + '.' + process.pid + '.tmp';
    try { fs.writeFileSync(tmp, bytes, { flag: 'wx' }); fs.renameSync(tmp, target); }
    finally { fs.rmSync(tmp, { force: true }); }
}
module.exports = { buildMemoryBundle, installIntegrityWorker };
