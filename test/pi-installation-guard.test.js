const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { once } = require('node:events');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { acquireInstallationGuard, includesPort } = require('../server/pi-installation-guard');

// Deliberately independent of the implementation: this is the pre-1.18.2 protocol.
const legacyPort = root => 40000 + createHash('sha256').update(root).digest().readUInt32BE(0) % 20000;
function fixture(t) {
    const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-install-lock-')));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    return root;
}
function otherProcess(root) {
    const program = `require('./server/pi-installation-guard').acquireInstallationGuard(process.argv[1])
        .then(async guard => { await guard.close(); console.log('acquired'); }, error => console.log(error.code));`;
    return execFileSync(process.execPath, ['-e', program, root], { cwd: path.resolve(__dirname, '..'),
        windowsHide: true, encoding: 'utf8', timeout: 10000 }).trim();
}

test('Windows exclusion rows are bounded, inclusive, and independent of header language', () => {
    const rows = '开始端口    结束端口\r\n   50000   50059  *\r\n   57788   57887\r\n';
    for (const port of [50000, 50059, 57788, 57872, 57887]) assert.equal(includesPort(rows, port), true);
    for (const port of [49999, 50060, 57787, 57888]) assert.equal(includesPort(rows, port), false);
    for (const text of ['', '0 60000', '1 65536', '57788\n57887', 'error: 57788 57887', '57788 57887 extra'])
        assert.equal(includesPort(text, 57872), false);
});

test('legacy TCP owner blocks new guards and a failed attempt does not leak a lock', async t => {
    const base = fixture(t);
    // The legacy listener itself cannot bind in an excluded range. Pick an available test path.
    let root, legacy;
    for (let i = 0; i < 32; i++) {
        root = path.join(base, String(i)); fs.mkdirSync(root);
        legacy = net.createServer();
        try { legacy.listen(legacyPort(root), '127.0.0.1'); await once(legacy, 'listening'); break; }
        catch (error) { if (!['EADDRINUSE', 'EACCES'].includes(error.code)) throw error; }
    }
    assert.ok(legacy.listening);
    try { await assert.rejects(acquireInstallationGuard(root), { code: 'EADDRINUSE' }); }
    finally { await new Promise(resolve => legacy.close(resolve)); }
    const guard = await acquireInstallationGuard(root);
    try {
        const old = net.createServer();
        old.listen(legacyPort(root), '127.0.0.1');
        await assert.rejects(once(old, 'listening'), { code: 'EADDRINUSE' });
        assert.equal(otherProcess(root), 'EADDRINUSE');
    } finally { await guard.close(); }
    assert.equal(guard.listening, false);
    assert.equal(otherProcess(root), 'acquired');
});

test('unconfirmed permission errors are not treated as port exclusions', async t => {
    const root = fixture(t), original = net.Server.prototype.listen;
    // No successful system query can confirm the denial. Leave pipe acquisition real.
    const system = process.env.SystemRoot;
    const mock = t.mock.method(net.Server.prototype, 'listen', function (options, ...args) {
        if (options.port !== legacyPort(root)) return original.call(this, options, ...args);
        process.nextTick(() => this.emit('error', Object.assign(Error('denied'), { code: 'EACCES' })));
        return this;
    });
    try {
        delete process.env.SystemRoot;
        await assert.rejects(acquireInstallationGuard(root), { code: 'EACCES' });
    } finally {
        mock.mock.restore();
        if (system !== undefined) process.env.SystemRoot = system;
    }
    const guard = await acquireInstallationGuard(root); await guard.close();
});

test('Windows excluded legacy port: launcher, offline restore and peer still exclude each other', { skip: process.platform !== 'win32' }, async t => {
    const base = fixture(t);
    const table = execFileSync(path.join(process.env.SystemRoot, 'System32/netsh.exe'),
        ['interface', 'ipv4', 'show', 'excludedportrange', 'protocol=tcp'], { timeout: 5000, windowsHide: true, encoding: 'utf8' });
    let root;
    for (let i = 0; i < 100000; i++) {
        const candidate = path.join(base, String(i));
        if (includesPort(table, legacyPort(candidate))) { root = candidate; break; }
    }
    if (!root) return t.skip('Host has no matching TCP exclusion');
    fs.mkdirSync(root);
    const { ManagedLauncher } = require('../server/pi-managed-launcher');
    const { restoreBackup } = require('../server/pi-maintenance-restore');
    const launcher = new ManagedLauncher({ root, env: { OHMYBUDDY_RUNTIME_DIR: path.join(base, 'runtime') } });
    launcher.boot = async () => {};
    try {
        await launcher.start(); assert.ok(launcher.guard.listening);
        assert.equal(otherProcess(root), 'EADDRINUSE');
        await assert.rejects(restoreBackup(root, 'invalid'), { code: 'EADDRINUSE' });
    } finally { await launcher.close(); }
    await assert.rejects(restoreBackup(root, 'invalid'), /backup ID/);
    assert.equal(otherProcess(root), 'acquired');
});
