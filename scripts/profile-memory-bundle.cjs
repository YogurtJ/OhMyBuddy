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
module.exports = { buildMemoryBundle };
