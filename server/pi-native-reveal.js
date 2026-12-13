'use strict';
const fs = require('node:fs');
const path = require('node:path');
const childProcess = require('node:child_process');
const { localRequest, guiEnvironment } = require('./pi-native-directory-picker');
const { descriptorBackendAvailable } = require('./pi-file-descriptor');
const { takeHttpOperationCompletion } = require('./pi-maintenance-client');
const fail = (message, status = 400) => Object.assign(new Error(message), { status });

function manager(platform, env) {
    if (platform === 'win32' && env.SESSIONNAME !== 'Services' && env.SystemRoot) return path.win32.join(env.SystemRoot, 'explorer.exe');
    if (platform === 'darwin' && !env.SSH_CONNECTION) return '/usr/bin/open';
    if (platform === 'linux' && (env.DISPLAY || env.WAYLAND_DISPLAY)) return '/usr/bin/xdg-open';
    return null;
}

function managerArgs(platform, directory, file) {
    // Node quotes paths with spaces and escapes trailing backslashes. Explorer
    // parses those quotes differently, so pass the canonical directory unchanged.
    if (platform === 'win32') return file ? ['/select,', file] : [directory];
    if (platform === 'darwin' && file) return ['-R', file];
    // xdg-open would launch the document itself. Only hand it a directory.
    return [path.posix.join(file ? path.posix.dirname(file) : directory, './')];
}

function launch(command, args) {
    return new Promise((resolve, reject) => {
        // Explorer honors SW_HIDE for the folder window itself, even when spawn succeeds.
        const child = childProcess.spawn(command, args, { env: guiEnvironment(process.env), stdio: 'ignore', windowsHide: false });
        child.once('error', () => reject(fail('无法启动文件管理器', 503)));
        child.once('spawn', () => { child.unref(); resolve(); });
    });
}

function mountNativeReveal(router, browser, { platform = process.platform, command = manager(platform, process.env), run = launch } = {}) {
    let busy = false;
    const available = req => Boolean(command && localRequest(req) && descriptorBackendAvailable() && fs.existsSync(command));
    router.post('/directories/reveal', async (req, res) => {
        const complete = takeHttpOperationCompletion(req);
        res.set('Cache-Control', 'no-store');
        try {
            if (!available(req) || !req.is('application/json')) throw fail('仅支持本机桌面访问', 403);
            const { cwd, file } = req.body || {};
            if (typeof cwd !== 'string' || !path.isAbsolute(cwd) || Object.keys(req.body).some(k => !['cwd', 'file'].includes(k))
                || file !== undefined && (typeof file !== 'string' || !file || file.length > 4096 || /[\x00-\x1f\x7f]/.test(file)
                    || path.isAbsolute(file) || file.split(/[\\/]/).includes('..'))
                || platform === 'win32' && (!/^[a-z]:\\/i.test(cwd) || file?.includes(':'))) throw fail('目录或文件路径无效');
            if (busy) throw fail('正在打开文件夹', 409);
            busy = true;
            try {
                const directory = await browser.resolveRoot(cwd);
                if (directory !== cwd) throw fail('目录已变化，请刷新后重试', 409);
                const entry = file && await browser.resolveFile(directory, path.join(directory, file));
                if (entry && entry.root !== directory) throw fail('文件目录已变化，请刷新后重试', 409);
                if (res.destroyed) return;
                await run(command, managerArgs(platform, directory, entry?.absolutePath));
                res.json({ launched: true });
            } finally { busy = false; }
        } catch (error) { res.status(error.status || 500).json({ error: error.status ? error.message : '无法打开文件夹' }); }
        finally { complete(); }
    });
    return req => available(req) ? platform : null;
}
module.exports = { mountNativeReveal, manager, managerArgs };
