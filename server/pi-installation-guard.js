'use strict';
const net = require('node:net');
const path = require('node:path');
const { createHash } = require('node:crypto');
const execFile = require('node:util').promisify(require('node:child_process').execFile);

// Parse only complete numeric rows. Headers and footers vary with the Windows locale.
function includesPort(table, port) {
    return table.split(/\r?\n/).some(line => {
        const row = /^\s*(\d{1,5})\s+(\d{1,5})\s*\*?\s*$/.exec(line);
        return row && +row[1] > 0 && +row[1] <= port && port <= +row[2] && +row[2] <= 65535;
    });
}
async function excludedPort(port) {
    const root = process.env.SystemRoot;
    if (!root || !path.isAbsolute(root)) return false;
    const system = path.join(root, 'System32');
    try {
        const { stdout } = await execFile(path.join(system, 'netsh.exe'), ['interface', 'ipv4', 'show', 'excludedportrange', 'protocol=tcp'],
            { cwd: system, env: { SystemRoot: root, PATH: system }, windowsHide: true, timeout: 5000, maxBuffer: 256 * 1024 });
        return includesPort(stdout, port);
    } catch { return false; }
}
function listen(options) {
    return new Promise((resolve, reject) => {
        const server = net.createServer(socket => socket.destroy());
        server.once('error', reject);
        server.listen({ ...options, exclusive: true }, () => resolve(server));
    });
}
function close(server) {
    if (server?.listening) return new Promise(resolve => server.close(resolve));
}

// All callers pass the native realpath. Windows always takes the same kernel
// pipe first, even if exclusions change between attempts. Keep the TCP lock
// for older launchers and offline tools whenever Windows allows the bind.
async function acquireInstallationGuard(root) {
    const digest = createHash('sha256').update(root).digest();
    const port = 40000 + digest.readUInt32BE(0) % 20000;
    const pipe = process.platform === 'win32'
        ? await listen({ path: `\\\\.\\pipe\\ohmybuddy-install-${digest.toString('hex')}` }) : null;
    let tcp;
    try {
        tcp = await listen({ host: '127.0.0.1', port });
    } catch (error) {
        // Never step around a live legacy owner, an unknown denial, or a failed query.
        if (!pipe || error.code !== 'EACCES' || !await excludedPort(port)) {
            await close(pipe);
            throw error;
        }
    }
    return {
        get listening() { return (pipe || tcp).listening; },
        async close() { await close(tcp); await close(pipe); }
    };
}
module.exports = { acquireInstallationGuard, includesPort };
