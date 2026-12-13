'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { mountNativeReveal, manager, managerArgs } = require('../server/pi-native-reveal');

test('file managers select the document or open its parent, never run the document', () => {
    assert.equal(manager('linux', {}), null);
    assert.equal(manager('win32', { SESSIONNAME: 'Services', SystemRoot: 'Windows' }), null);
    assert.equal(manager('darwin', { SSH_CONNECTION: 'remote' }), null);
    const file = '/tmp/demo/报告 & 文档.txt';
    assert.deepEqual(managerArgs('darwin', '/tmp', file), ['-R', file]);
    const windowsDirectory = 'D:\\项目资料\\Studio & Notes';
    const windowsFile = path.win32.join(windowsDirectory, '示例 文件.txt');
    assert.deepEqual(managerArgs('win32', windowsDirectory), [windowsDirectory]);
    assert.deepEqual(managerArgs('win32', windowsDirectory, windowsFile), ['/select,', windowsFile]);
    assert.deepEqual(managerArgs('linux', '/tmp', file), ['/tmp/demo/']);
});

test('Explorer launches a visible folder window and selects files without hiding the UI', async t => {
    const cwd = process.platform === 'win32' ? 'D:\\示例 项目' : '/tmp/示例 项目';
    const calls = [];
    t.mock.method(require('node:child_process'), 'spawn', (command, args, options) => {
        calls.push({ command, args, windowsHide: options.windowsHide });
        const child = new (require('node:events').EventEmitter)();
        child.unref = () => {};
        queueMicrotask(() => child.emit('spawn'));
        return child;
    });
    let handler;
    mountNativeReveal({ post(_, fn) { handler = fn; } }, {
        resolveRoot: async () => cwd,
        resolveFile: async (root, absolutePath) => ({ root, absolutePath })
    }, { command: process.execPath });
    const file = '示例 文件.txt';
    for (const body of [{ cwd }, { cwd, file }]) {
        await handler({ socket: { remoteAddress: '127.0.0.1' }, headers: { host: 'localhost' }, is: () => true, body },
            { set() {}, status(code) { assert.fail(`unexpected HTTP ${code}`); }, json(value) { assert.equal(value.launched, true); } });
    }
    assert.deepEqual(calls.map(call => call.windowsHide), [false, false]);
    if (process.platform === 'win32') assert.deepEqual(calls.map(call => call.args), [[cwd], ['/select,', path.join(cwd, file)]]);
});

test('reveal rechecks local admission, real directory scope, file type and concurrent calls', async t => {
    const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'omb-reveal-')));
    const cwd = path.join(root, '项目 & text'), agent = path.join(root, 'agent');
    fs.mkdirSync(cwd); fs.mkdirSync(agent); fs.mkdirSync(path.join(cwd, 'docs'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    Object.assign(process.env, { PI_CODING_AGENT_DIR: agent, PI_PROJECT_ROOTS: root, PI_OFFLINE: '1' });
    const { PiSessionStore } = require('../server/pi-session-store');
    const { PiFileBrowser } = require('../server/pi-file-browser');
    const file = 'docs/test name.txt';
    fs.writeFileSync(path.join(cwd, file), 'sample'); fs.writeFileSync(path.join(cwd, '.env'), 'fixture');
    const calls = [];
    let handler;
    const available = mountNativeReveal({ post(route, fn) { assert.equal(route, '/directories/reveal'); handler = fn; } },
        new PiFileBrowser(new PiSessionStore()), { command: process.execPath, run: async (_, args) => calls.push(args) });
    const request = { socket: { remoteAddress: '127.0.0.1' }, headers: { host: 'localhost', origin: 'http://localhost' }, is: () => true };
    async function call(body, overrides) {
        const res = { code: 200, set() {}, status(code) { this.code = code; return this; }, json(value) { this.value = value; } };
        await handler({ ...request, body, ...overrides }, res);
        return res.code;
    }
    assert.equal(available(request), process.platform);
    assert.equal(await call({ cwd }, { socket: { remoteAddress: '192.0.2.10' } }), 403);
    assert.equal(await call({ cwd }, { headers: { host: 'localhost', origin: 'https://remote.example' } }), 403);
    assert.equal(await call({ cwd: path.dirname(root) }), 403);
    assert.equal(await call({ cwd: agent }), 403);
    for (const invalid of ['.env', 'docs', '../test.txt', 'docs/../test.txt', path.join(cwd, file), 'missing']) {
        assert.ok(await call({ cwd, file: invalid }) >= 400);
    }
    assert.deepEqual(calls, []);
    const opening = call({ cwd });
    assert.equal(await call({ cwd }), 409);
    assert.equal(await opening, 200);
    assert.equal(await call({ cwd, file }), 200);
    assert.deepEqual(calls, [managerArgs(process.platform, cwd), managerArgs(process.platform, cwd, path.join(cwd, file))]);
});
