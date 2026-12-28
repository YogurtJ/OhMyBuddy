'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { REVIEWED_PI_VERSION } = require('../server/pi-reviewed-host');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const { PI_PACKAGES, verifyPiPackages } = require('../server/pi-update-installer');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pivane-dependency-runtime-'));
process.env.PI_CODING_AGENT_DIR = path.join(root, 'agent');
process.env.PI_PACKAGE_DIR = path.resolve(__dirname, '../node_modules/@earendil-works/pi-coding-agent');
process.env.PI_PROJECT_ROOTS = root;
process.env.PI_OFFLINE = '1';
process.env.PI_TELEMETRY = '0';
process.env.PI_SKIP_VERSION_CHECK = '1';
fs.mkdirSync(process.env.PI_CODING_AGENT_DIR);
test.after(() => fs.rmSync(root, { recursive: true, force: true }));

test('isolated memory lock pins the reviewed archive and has no development links', () => {
    const { manifest, LOCK_SHA256 } = require('../scripts/profile-memory-install.cjs');
    const { verifyArchive } = require('../scripts/repack-pi.cjs');
    verifyArchive(path.resolve(__dirname, '..'));
    const bytes = fs.readFileSync(require.resolve('../server/profile-memory/upstream-lock.json'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), LOCK_SHA256);
    const { packages } = JSON.parse(bytes);
    assert.deepEqual(packages[''].dependencies, manifest.dependencies);
    const primary = require('../package-lock.json').packages;
    const fromPi = require('node:module').createRequire(path.join(process.env.PI_PACKAGE_DIR, 'package.json'));
    for (const [name, fixed] of Object.entries({ semver: '7.8.6', minimatch: '11.0.13' })) {
        assert.equal(manifest.overrides[name], fixed);
        assert.equal(require('../package.json').overrides[name], fixed);
        for (const tree of [primary, packages]) {
            assert.equal(tree[`node_modules/${name}`].version, fixed);
            assert.equal(tree[`node_modules/@earendil-works/pi-coding-agent/node_modules/${name}`], undefined);
        }
        assert.equal(fromPi(`${name}/package.json`).version, fixed);
    }
    for (const [location, entry] of Object.entries(packages)) {
        assert.ok(!entry.link && (!location || location.startsWith('node_modules/')), location);
        if (entry.resolved?.startsWith('file:')) assert.equal(location, 'node_modules/@earendil-works/pi-coding-agent');
    }
    for (const name of PI_PACKAGES) {
        const key = `node_modules/${name}`;
        for (const field of ['version', 'resolved', 'integrity', 'bin'])
            assert.deepEqual(packages[key][field], primary[key][field], `${name}: ${field}`);
    }
});

test('installed official Pi group imports its public entries with the exact reviewed lock and security resolutions', async () => {
    const manifest = require('../package.json'), lock = require('../package-lock.json');
    verifyPiPackages(path.resolve(__dirname, '..'), manifest, lock, REVIEWED_PI_VERSION);
    for (const name of PI_PACKAGES) assert.ok(await import(name));
    assert.deepEqual(require('../scripts/install-bundled-capabilities.cjs').enforceShrinkwrapFixes(), []);
});

test('reviewed internal loaders resolve against the installed SDK and preserve the native builtin list', async () => {
    const host = await import('../server/pi-host-internals.mjs');
    const { nativeBuiltins } = await import('../server/pi-native-mcp.mjs');
    assert.equal(host.hostRoot, process.env.PI_PACKAGE_DIR);
    for (const [name, load] of Object.entries(host)) {
        if (name === 'hostRoot') continue;
        const api = await load();
        if (name === 'loadBuiltinExtensions') {
            assert.deepEqual(api.map(entry => entry.name), nativeBuiltins);
            for (const entry of api) assert.equal(typeof entry.factory, 'function', entry.name);
        } else {
            assert.ok(Object.keys(api).length, name);
            for (const fn of Object.values(api)) assert.equal(typeof fn, 'function', name);
        }
    }
});

test('Pi internal imports reject host drift before loading code and check only requested exports', async () => {
    // Synthetic local packages, isolated from the installed SDK and module cache.
    function fixture(version, entry = './dist/index.js') {
        const base = fs.mkdtempSync(path.join(root, 'host-'));
        const name = '@earendil-works/pi-coding-agent', pkg = path.join(base, 'node_modules', name);
        fs.mkdirSync(path.join(pkg, 'dist/core'), { recursive: true });
        fs.mkdirSync(path.join(base, 'server'));
        for (const file of ['pi-host-internals.mjs', 'pi-reviewed-host.js']) {
            fs.copyFileSync(path.join(__dirname, '../server', file), path.join(base, 'server', file));
        }
        fs.writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name, version, type: 'module', exports: entry }));
        for (const file of ['dist/index.js', 'dist/other.js']) fs.writeFileSync(path.join(pkg, file), 'throw Error("SDK loaded eagerly")');
        fs.writeFileSync(path.join(pkg, 'dist/core/output-guard.js'), 'export const writeRawStdout = 42;');
        fs.writeFileSync(path.join(pkg, 'dist/core/model-resolver.js'), 'export function findInitialModel() {}');
        return import(pathToFileURL(path.join(base, 'server/pi-host-internals.mjs')).href);
    }
    await assert.rejects(fixture('0.0.0'), /require the reviewed/);
    await assert.rejects(fixture(REVIEWED_PI_VERSION, './dist/other.js'), /SDK entry does not match/);
    const host = await fixture(REVIEWED_PI_VERSION);
    assert.equal(typeof (await host.loadModelResolver()).findInitialModel, 'function');
    await assert.rejects(host.loadOutputGuard(), /output-guard\.js#writeRawStdout/);
});

test('server SDK adapters keep Pi internal module paths in the reviewed loader', () => {
    const { sourceFiles } = require('../scripts/source-files.cjs');
    const project = path.resolve(__dirname, '..');
    const paths = ['server.js', ...sourceFiles(project, 'server')].filter(file => {
        const source = fs.readFileSync(path.join(project, file), 'utf8');
        return /\bdist\/(?:core|extensions|modes)\//.test(source) || /\bpi-coding-agent\/dist\//.test(source);
    });
    assert.deepEqual(paths, ['server/pi-host-internals.mjs']);
});

test('reviewed Pi SDK retains offline models, settings and historical session tree/context edits', async () => {
    const sdk = await import('@earendil-works/pi-coding-agent');
    const ai = await import('@earendil-works/pi-ai');
    assert.equal(sdk.VERSION, REVIEWED_PI_VERSION);
    const runtime = await sdk.ModelRuntime.create({ authPath: path.join(root, 'agent', 'auth.json'),
        modelsPath: null, modelsStorePath: path.join(root, 'models-store.json'), allowModelNetwork: false });
    assert.ok(Array.isArray(await runtime.getAvailable()));
    assert.equal(typeof ai.getSupportedThinkingLevels, 'function');
    const settings = sdk.SettingsManager.create(root, process.env.PI_CODING_AGENT_DIR);
    assert.ok(settings.getGlobalSettings());
    const legacy = path.join(root, 'legacy.jsonl');
    fs.copyFileSync(path.join(__dirname, 'fixtures/pi-0843-session.jsonl'), legacy);
    const session = sdk.SessionManager.open(legacy);
    assert.ok(session.getEntries().length);
    const original = session.appendMessage({ role: 'user', content: 'Original dependency fixture', timestamp: 1 });
    session.appendContextEdit(original, { content: 'Edited dependency fixture' });
    assert.ok(session.getEntries().some(entry => entry.type === 'context_edit'));
    assert.ok(session.buildSessionContext().messages.some(message => message.content === 'Edited dependency fixture'));
});

test('memory 0.14.2 bundle imports against reviewed Pi without rebuilding upstream implementation', async () => {
    const bundle = require('../server/pi-bundled-capabilities').memoryBundle();
    assert.equal(createHash('sha256').update(fs.readFileSync(bundle)).digest('hex'), require('../server/profile-memory/management').BUNDLE_SHA256);
    assert.doesNotMatch(fs.readFileSync(bundle, 'utf8'), /stream-json|stream-chain/, 'only verified native snapshots are indexed');
    const memory = await import(pathToFileURL(bundle).href);
    for (const name of ['DatabaseManager', 'MemoryStore', 'SkillStore', 'parseSessionManagerSnapshot', 'registerMemoryTool', 'registerSessionSearchTool'])
        assert.equal(typeof memory[name], 'function');
});
