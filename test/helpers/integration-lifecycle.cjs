const { once } = require('node:events');

async function withTimeout(promise, ms, message) {
    let timer;
    try {
        return await Promise.race([promise, new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error(message)), ms);
        })]);
    } finally { clearTimeout(timer); }
}

// Wait for the child to release its fixture files, including after a forced exit.
async function stopTestServer(child) {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, 'exit');
    const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
    try {
        child.kill('SIGTERM');
        await exited;
    } finally { clearTimeout(timer); }
}

module.exports = { stopTestServer, withTimeout };
