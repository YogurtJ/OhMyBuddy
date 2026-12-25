#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { createHash } = require('node:crypto');
const { REVIEWED_PI_VERSION: piVersion } = require('../server/pi-reviewed-host');
const { environmentValue } = require('../server/pi-local-env');
const { npmCli, verifyPiPackages } = require('../server/pi-update-installer');
const { BUNDLE_SHA256, safeFile } = require('../server/profile-memory/management');
const { ARCHIVE, verifyArchive } = require('./repack-pi.cjs');
const LOCK_SHA256 = '8db45b7077946bf5e218a773f978916c487ecc0decba1d4d781d6fe37ad07951';

const manifest = {
    name: 'pivane-profile-memory-isolated', version: '1.0.0', private: true,
    dependencies: {
        'pi-hermes-memory': '0.11.0', 'better-sqlite3': '13.0.3',
        '@earendil-works/pi-coding-agent': piVersion, '@earendil-works/pi-ai': piVersion,
        '@earendil-works/pi-tui': piVersion, 'typebox': '1.3.27', 'strip-ansi': '7.2.0',
        'brace-expansion': '5.0.12', undici: '8.12.4',
    },
    overrides: { '@earendil-works/pi-tui': piVersion, '@earendil-works/pi-agent-core': piVersion,
        '@earendil-works/pi-codemode': piVersion, '@earendil-works/pi-mcp': piVersion,
        '@earendil-works/pi-telemetry': piVersion, '@earendil-works/pi-schema': piVersion, undici: '8.12.4', 'brace-expansion': '5.0.12',
        'cross-spawn': '7.1.2', minimatch: '11.0.13', semver: '7.8.6', ws: '8.23.1' },
};
function install(prefix) {
    if (!prefix || !path.isAbsolute(prefix) || !fs.existsSync(path.join(prefix, 'package', 'profile-memory-bundle.mjs')))
        throw new Error('Build a fresh isolated prefix with profile-memory-build.cjs first');
    if (fs.existsSync(path.join(prefix, 'node_modules')))
        throw new Error('Prefix already has installed dependencies; choose a fresh prefix, do not overwrite user data');
    const bundle = path.join(prefix, 'package', 'profile-memory-bundle.mjs');
    if (createHash('sha256').update(safeFile(bundle)?.text || '').digest('hex') !== BUNDLE_SHA256)
        throw new Error('Use the canonical prefix path and a verified profile memory bundle');
    const manifestFile = path.join(prefix, 'package.json');
    if (fs.existsSync(manifestFile)) {
        if (fs.readFileSync(manifestFile, 'utf8') !== JSON.stringify(manifest, null, 2) + '\n')
            throw new Error('Existing manifest differs; choose a fresh prefix');
    } else fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n', { mode: 0o600 });
    // Keep the generated lockfile with the isolated installation for exact reinstall.
    const lockSource = environmentValue(process.env, 'PROFILE_MEMORY_LOCKFILE') || path.join(__dirname, '..', 'server', 'profile-memory', 'upstream-lock.json');
    const bytes = fs.readFileSync(lockSource);
    if (createHash('sha256').update(bytes).digest('hex') !== LOCK_SHA256) throw new Error('Verified lockfile hash mismatch');
    const pinnedArchive = verifyArchive(path.join(__dirname, '..'));
    const localArchive = path.join(prefix, ARCHIVE);
    fs.mkdirSync(path.dirname(localArchive), { mode: 0o700 });
    fs.copyFileSync(pinnedArchive, localArchive, fs.constants.COPYFILE_EXCL);
    fs.copyFileSync(lockSource, path.join(prefix, 'package-lock.json'));
    const cli = npmCli();
    const flags = ['--no-audit', '--no-fund', '--fetch-retries=1', '--fetch-timeout=30000'];
    execFileSync(process.execPath, [cli, 'ci', '--prefix', prefix, '--ignore-scripts', ...flags], { stdio: 'inherit', timeout: 600000 });
    require('./install-bundled-capabilities.cjs').enforceShrinkwrapFixes(prefix);
    verifyPiPackages(prefix, manifest,
        JSON.parse(fs.readFileSync(path.join(prefix, 'package-lock.json'), 'utf8')), piVersion);
    // The pinned package ships native bindings. Probe the actual host ABI and FTS tokenizer.
    const req = createRequire(path.join(prefix, 'package.json'));
    const Database = req('better-sqlite3');
    const db = new Database(':memory:');
    try {
        db.exec('CREATE VIRTUAL TABLE verify_fts USING fts5(content, tokenize=trigram)');
    } finally { db.close(); }
    if (req('pi-hermes-memory/package.json').version !== '0.11.0'
        || JSON.parse(fs.readFileSync(path.join(prefix, 'package-lock.json'), 'utf8')).packages['node_modules/pi-hermes-memory'].integrity
            !== 'sha512-pIcq59OHDCOuwBIsEz+dkFE9hbpso0xOsZjk4smkSmGVYJrR1xqdzPg8h2XHZjb+KfCwlvvuabowefQY+hMnHw==')
        throw new Error('Installed versions or upstream integrity differ from verified recipe');
    console.log(JSON.stringify({ prefix, bundle: path.join(prefix, 'package', 'profile-memory-bundle.mjs'), node: process.version, sqlite: 'ok' }));
}
module.exports = { manifest, install, LOCK_SHA256 };
if (require.main === module) install(process.argv[2]);
