#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const PACKAGE = '@earendil-works/pi-coding-agent';
const { REVIEWED_PI_VERSION: RELEASE } = require('../server/pi-reviewed-host');
const UPSTREAM_INTEGRITY = 'sha512-9300XHCA+1ZeRH8QeDhA2JVKhDhRAtyUZ5/goIzDMy0dfmNH+K4/wtLZczrSy10KyULW3c2a6E8XLmHqr6rArg==';
const ARCHIVE = `vendor/pi-coding-agent-${RELEASE}-unbundled.tgz`;
const INTEGRITY = 'sha512-k4wH6WpD09FB+lhcplD5CmAtdnUWtdgqIJzcDSZKnNmJ9LkmYLcv4YIC57lAltIQKPczxrLyuJazOAbi4nGa1g==';
const integrity = file => 'sha512-' + createHash('sha512').update(fs.readFileSync(file)).digest('base64');

function verifyArchive(root) {
    root = fs.realpathSync.native(root);
    const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
    const entry = lock.packages[`node_modules/${PACKAGE}`];
    assert.equal(entry.version, RELEASE);
    assert.equal(entry.resolved, `file:${ARCHIVE}`);
    assert.equal(entry.integrity, INTEGRITY);
    const file = path.join(root, ARCHIVE);
    assert.ok(fs.lstatSync(file).isFile() && fs.realpathSync.native(file) === file, 'Pi archive must be a regular file inside the source tree');
    assert.equal(integrity(file), INTEGRITY);
    return file;
}

function repack(input, output) {
    assert.ok(input && output, 'Usage: node scripts/repack-pi.cjs INPUT.tgz OUTPUT.tgz');
    assert.equal(integrity(input), UPSTREAM_INTEGRITY, 'Unexpected Pi npm tarball');
    const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'omb-pi-repack-'));
    try {
        const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32/tar.exe')
            : process.platform === 'darwin' ? '/usr/bin/tar' : 'tar';
        const umask = process.umask(0o077);
        try {
            execFileSync(tar, ['-xzf', path.resolve(input), '-C', temporary], {
                env: { ...process.env, COPYFILE_DISABLE: '1' },
            });
        } finally {
            process.umask(umask);
        }
        const packageDir = path.join(temporary, 'package');
        const manifestPath = path.join(packageDir, 'package.json');
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        assert.equal(manifest.name, PACKAGE);
        assert.equal(manifest.version, RELEASE);
        assert.equal(manifest.bin.pi, 'dist/bundle/cli.js');
        assert.equal(manifest.exports['./rpc-entry'].import, './dist/bundle/rpc-entry.js');
        assert.equal(manifest.dependencies['cross-spawn'], '7.1.2');
        manifest.bin.pi = 'dist/cli.js';
        manifest.exports['./rpc-entry'].import = './dist/rpc-entry.js';
        fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
        fs.rmSync(path.join(packageDir, 'dist/bundle'), { recursive: true });
        const { npmCli } = require('../server/pi-update-installer');
        const [result] = JSON.parse(execFileSync(process.execPath, [npmCli(), 'pack', packageDir, '--ignore-scripts', '--pack-destination', temporary, '--json'], { encoding: 'utf8' }));
        const candidate = path.join(temporary, result.filename);
        assert.equal(integrity(candidate), INTEGRITY, 'Repacked bytes differ from review');
        fs.copyFileSync(candidate, output, fs.constants.COPYFILE_EXCL);
    } finally {
        fs.rmSync(temporary, { recursive: true, force: true });
    }
}

module.exports = { ARCHIVE, verifyArchive };
if (require.main === module) repack(process.argv[2], process.argv[3]);
