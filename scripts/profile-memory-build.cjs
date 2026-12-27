#!/usr/bin/env node
'use strict';

// Build only the selected upstream components in an isolated prefix. Never patch npm's node_modules.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const SHA256 = '245483a1d51a17e929a2cfce6d197f0f9ea9ef522a3bd139efcb715c4049071d';
const [tarball, prefix] = process.argv.slice(2);
if (!tarball || !prefix || !path.isAbsolute(tarball) || !path.isAbsolute(prefix)) {
    throw new Error('Usage: node scripts/profile-memory-build.cjs /absolute/pi-hermes-memory-0.14.2.tgz /absolute/isolated-prefix');
}
if (crypto.createHash('sha256').update(fs.readFileSync(tarball)).digest('hex') !== SHA256) throw new Error('Upstream tarball SHA256 mismatch');
if (fs.existsSync(prefix) && fs.readdirSync(prefix).length) throw new Error('Build prefix must be empty; retain existing data and choose a fresh prefix');
fs.mkdirSync(prefix, { recursive: true, mode: 0o700 });
// Git Bash's GNU tar treats the drive letter in an absolute path as a remote host.
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32/tar.exe') : 'tar';
execFileSync(tar, ['-xzf', tarball, '-C', prefix]);
const source = path.join(prefix, 'package');
const metadata = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
if (metadata.name !== 'pi-hermes-memory' || metadata.version !== '0.14.2' || metadata.license !== 'MIT') throw new Error('Unexpected package metadata');
const esbuild = require(require('../server/pi-local-env').environmentValue(process.env, 'PROFILE_MEMORY_ESBUILD') || 'esbuild');
const { buildMemoryBundle, installIntegrityWorker } = require('./profile-memory-bundle.cjs');
fs.writeFileSync(path.join(source, 'profile-memory-bundle.mjs'), buildMemoryBundle(source, esbuild));
const bundle = path.join(source, 'profile-memory-bundle.mjs');
installIntegrityWorker(source, bundle);
console.log(JSON.stringify({ version: metadata.version, source, bundle, sha256: crypto.createHash('sha256').update(fs.readFileSync(bundle)).digest('hex') }));
