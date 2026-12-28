#!/usr/bin/env node
'use strict';
// Installation is local to this release. It never writes the user's Pi settings.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const { vendorFiles } = require('./vendor-files.cjs');
const { catalog, packagePath, memoryBundle } = require('../server/pi-bundled-capabilities');
const { buildMemoryBundle, installIntegrityWorker } = require('./profile-memory-bundle.cjs');
// Older reviewed Pi packages shipped a shrinkwrap ahead of root overrides;
// Pi 1.0.2 does not. Validate the real consumer in either nested or hoisted
// layouts, retaining the fixed root lock and removing only known old copies.
const SHRINKWRAP_FIXES = [{
    name: 'brace-expansion', owner: '@earendil-works/pi-coding-agent', consumer: 'minimatch', fixed: '5.0.12',
    vulnerable: version => /^4\.\d+\.\d+$/.test(version) || /^5\.0\.(\d|1[01])$/.test(version),
}, {
    // Pi 1.6's security baseline includes the advisories fixed in 8.12.4.
    name: 'undici', owner: '@earendil-works/pi-coding-agent', consumer: '@earendil-works/pi-ai', fixed: '8.12.4',
    vulnerable: version => /^8\.(?:\d|1[01])\.\d+$/.test(version) || /^8\.12\.[0-3]$/.test(version),
}];
function packageVersion(directory) {
    const stat = fs.lstatSync(directory);
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error(`Unexpected dependency layout: ${directory}`);
    return JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8')).version;
}
function dependencyCopies(modules, name, depth = 0, found = []) {
    if (depth > 12 || !fs.existsSync(modules)) return found;
    for (const entry of fs.readdirSync(modules, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        const dirs = entry.name.startsWith('@')
            ? fs.readdirSync(path.join(modules, entry.name), { withFileTypes: true }).filter(item => item.isDirectory()).map(item => path.join(modules, entry.name, item.name))
            : [path.join(modules, entry.name)];
        for (const dir of dirs) {
            if (path.relative(modules, dir) === name) found.push(dir);
            dependencyCopies(path.join(dir, 'node_modules'), name, depth + 1, found);
        }
    }
    return found;
}
function dependencyDirectory(start, name, base) {
    let dir = start;
    while (true) {
        const candidate = path.join(dir, 'node_modules', name);
        if (fs.existsSync(candidate)) { packageVersion(candidate); return candidate; }
        if (dir === base || path.dirname(dir) === dir) return null;
        dir = path.dirname(dir);
    }
}
function enforceShrinkwrapFixes(base = root, fixes = SHRINKWRAP_FIXES) {
    const manifest = JSON.parse(fs.readFileSync(path.join(base, 'package.json'), 'utf8'));
    const lock = JSON.parse(fs.readFileSync(path.join(base, 'package-lock.json'), 'utf8'));
    const modules = path.join(base, 'node_modules'), removed = [];
    for (const fix of fixes) {
        if (manifest.overrides?.[fix.name] !== fix.fixed || lock.packages?.[`node_modules/${fix.name}`]?.version !== fix.fixed
            || packageVersion(path.join(modules, fix.name)) !== fix.fixed) throw new Error(`Reviewed ${fix.name} ${fix.fixed} is not installed`);
        const nested = path.join(modules, fix.owner, 'node_modules', fix.name);
        if (fs.existsSync(nested)) {
            const version = packageVersion(nested);
            if (version !== fix.fixed) {
                if (!fix.vulnerable(version)) throw new Error(`Unexpected ${fix.name} ${version}; review the dependency fix`);
                fs.rmSync(nested, { recursive: true });
                removed.push(`${fix.name}@${version}`);
            }
        }
        for (const copy of dependencyCopies(modules, fix.name))
            if (fix.vulnerable(packageVersion(copy))) throw new Error(`Vulnerable ${fix.name} remains at ${path.relative(base, copy)}`);
        // Node's module lookup order without require.resolve's process cache.
        // The consumer may itself be hoisted now that Pi no longer shrinkwraps.
        const consumer = dependencyDirectory(path.join(modules, fix.owner), fix.consumer, base);
        const dependency = consumer && dependencyDirectory(consumer, fix.name, base);
        if (!dependency || packageVersion(dependency) !== fix.fixed)
            throw new Error(`${fix.consumer} does not resolve ${fix.name} ${fix.fixed}`);
    }
    return removed;
}
function install() {
    const removed = enforceShrinkwrapFixes();
    const { verifyArchive } = require('./repack-pi.cjs');
    verifyArchive(root);
    if (removed.length) console.log('[OhMyBuddy] Replaced legacy nested ' + removed.join(', ') + ' with reviewed fixed release.');
    vendorFiles(root);
    for (const entry of catalog) {
        const metadata = JSON.parse(fs.readFileSync(path.join(packagePath(entry), 'package.json'), 'utf8'));
        if (metadata.name !== entry.name || metadata.version !== entry.version) throw new Error('Bundled integration catalog differs from upstream');
    }
    const source = packagePath(catalog.find(entry => entry.id === 'memory'));
    const bytes = buildMemoryBundle(source);
    const digest = createHash('sha256').update(bytes).digest('hex');
    if (digest !== require('../server/profile-memory/management').BUNDLE_SHA256) throw new Error(`Memory build differs from reviewed bundle: ${digest}`);
    require.resolve('effect/Effect');
    for (const Database of [require('better-sqlite3'), require('node:sqlite').DatabaseSync]) {
        const db = new Database(':memory:');
        try { db.exec('CREATE VIRTUAL TABLE verify_fts USING fts5(content, tokenize=trigram)'); } finally { db.close(); }
    }
    const target = memoryBundle(), tmp = `${target}.${process.pid}.tmp`;
    installIntegrityWorker(source, target);
    try { fs.writeFileSync(tmp, bytes); fs.renameSync(tmp, target); } finally { fs.rmSync(tmp, { force: true }); }
    console.log('[OhMyBuddy] Bundled ' + catalog.map(entry => `${entry.name} ${entry.version}`).join(', ') + ' ready.');
}
if (require.main === module) { try { install(); } catch (error) { console.error(error.message); process.exitCode = 1; } }
module.exports = { install, enforceShrinkwrapFixes, SHRINKWRAP_FIXES };
