const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'pivane-bundled-subagents-')));
const agentDir = path.join(root, 'agent'), cwd = path.join(root, 'project');
for (const directory of [agentDir, cwd]) fs.mkdirSync(directory);
process.env.PI_CODING_AGENT_DIR = agentDir;
process.env.PI_PROJECT_ROOTS = root;
process.env.PI_OFFLINE = '1';
process.env.PI_TELEMETRY = '0';
process.env.PI_SUBAGENTS_TEMP_ROOT = path.join(root, 'temporary');
const wrapper = path.resolve(__dirname, '../server/pi-bundled-subagents.mjs');
const delegation = ['subagent', 'subagent_agents', 'subagent_status', 'subagent_steer', 'subagent_resume', 'subagent_stop', 'subagent_wait', 'subagent_reply', 'subagent_workflow', 'contact_supervisor'];
const sorted = session => session.getActiveToolNames().sort();
let sdk, runtime, model, provider, nextTool, executions = [], requests = [];
test.before(async () => {
    sdk = await import('@earendil-works/pi-coding-agent');
    provider = http.createServer(async (req, res) => {
        let raw = ''; for await (const chunk of req) raw += chunk;
        const body = JSON.parse(raw); requests.push(body);
        const tool = nextTool; nextTool = undefined;
        const delta = tool ? { tool_calls: [{ index: 0, id: 'explicit-control', type: 'function', function: { name: tool.name, arguments: JSON.stringify(tool.arguments) } }] } : { content: 'Native selection recorded.' };
        res.writeHead(200, { 'Content-Type': 'text/event-stream' });
        res.end(`data: ${JSON.stringify({ id: 'fixture', choices: [{ index: 0, delta, finish_reason: tool ? 'tool_calls' : 'stop' }], usage: { prompt_tokens: 5, completion_tokens: 2, total_tokens: 7 } })}\n\ndata: [DONE]\n\n`);
    });
    provider.listen(0, '127.0.0.1'); await once(provider, 'listening');
    const settings = { enableInstallTelemetry: false, defaultProjectTrust: 'never', defaultTools: ['read'], defaultProvider: 'fixture', defaultModel: 'fixture', compaction: { enabled: false }, retry: { enabled: false } };
    fs.writeFileSync(path.join(agentDir, 'settings.json'), JSON.stringify(settings));
    const models = { providers: { fixture: { api: 'openai-completions', apiKey: 'synthetic', baseUrl: `http://127.0.0.1:${provider.address().port}/v1`, models: [{ id: 'fixture', input: ['text'], contextWindow: 32000, maxTokens: 1024 }] } } };
    fs.writeFileSync(path.join(agentDir, 'models.json'), JSON.stringify(models));
    runtime = await sdk.ModelRuntime.create({ authPath: path.join(agentDir, 'auth.json'), modelsPath: path.join(agentDir, 'models.json'), modelsStorePath: path.join(agentDir, 'catalog.json'), allowModelNetwork: false });
    model = runtime.getModel('fixture', 'fixture');
});
test.after(async () => { provider.closeAllConnections(); await new Promise(resolve => provider.close(resolve)); fs.rmSync(root, { recursive: true, force: true }); });
async function open(manager, extra = {}) {
    const { factories = [], entry = wrapper, eventBus, bindMode = 'print', ...sessionOptions } = extra;
    const settings = sdk.SettingsManager.create(cwd, agentDir);
    const paths = [entry];
    const loader = new sdk.DefaultResourceLoader({ cwd, agentDir, settingsManager: settings, noExtensions: true, noSkills: true, noThemes: true, noPromptTemplates: true, noContextFiles: true, additionalExtensionPaths: paths, extensionFactories: factories, eventBus });
    await loader.reload();
    const errors = [];
    const { session } = await sdk.createAgentSession({ cwd, agentDir, modelRuntime: runtime, model, settingsManager: settings, resourceLoader: loader, sessionManager: manager, ...sessionOptions });
    session.subscribe(event => { if (event.type === 'tool_execution_start') executions.push(event.toolName); });
    const before = manager.getSessionFile() && fs.existsSync(manager.getSessionFile()) ? fs.readFileSync(manager.getSessionFile()) : null;
    const count = requests.length, effects = executions.length;
    await session.bindExtensions({ mode: bindMode, onError: error => errors.push(String(error.error)) });
    assert.equal(requests.length, count, 'binding makes no provider request');
    assert.equal(executions.length, effects, 'binding executes no tools');
    if (before) assert.deepEqual(fs.readFileSync(manager.getSessionFile()), before, 'binding preserves existing native bytes');
    return { session, paths, errors, async close() { paths.length = 0; await session.reload(); session.dispose(); assert.deepEqual(errors, []); } };
}
async function disabledFixture(name) {
    const manager = sdk.SessionManager.create(cwd, path.join(root, name));
    const first = await open(manager);
    assert.ok(sorted(first.session).includes('subagent'));
    await first.session.prompt('Persist eager selection.');
    const enabledLeaf = manager.getLeafId();
    first.session.setActiveToolsByName(['read']);
    await first.session.prompt('Persist deliberate removal of all delegation sentinels.');
    assert.deepEqual(sorted(first.session), ['read']);
    const disabledLeaf = manager.getLeafId(), file = manager.getSessionFile();
    const original = fs.readFileSync(file);
    assert.ok(manager.getBranch().some(entry => entry.type === 'message' && entry.message.toolsRemoved?.some(tool => tool.name === 'subagent')));
    await first.close();
    return { file, original, enabledLeaf, disabledLeaf };
}

test('bundled wrapper retains native removals across reopen, reload and tree navigation without changing history', async () => {
    const fresh = await open(sdk.SessionManager.create(cwd, path.join(root, 'unpersisted')));
    try {
        fresh.session.setActiveToolsByName(['read']);
        await fresh.session.reload();
        assert.deepEqual(sorted(fresh.session), ['read'], 'an unpersisted choice before the first prompt survives reload');
    } finally { await fresh.close(); }
    const fixture = await disabledFixture('resume');
    const current = await open(sdk.SessionManager.open(fixture.file));
    try {
        assert.deepEqual(sorted(current.session), ['read']);
        await current.session.reload();
        assert.deepEqual(sorted(current.session), ['read'], 'reload cannot resurrect removed sentinels');
        assert.deepEqual(fs.readFileSync(fixture.file), fixture.original);
        await current.session.navigateTree(fixture.enabledLeaf, { summarize: false });
        assert.ok(sorted(current.session).includes('subagent'), 'enabled branch keeps its native selection');
        await current.session.navigateTree(fixture.disabledLeaf, { summarize: false });
        assert.deepEqual(sorted(current.session), ['read'], 'disabled branch takes precedence over prior enabled branch');
        assert.deepEqual(fs.readFileSync(fixture.file), fixture.original);
        await current.session.prompt('Keep the resumed selection.');
        assert.deepEqual(sorted(current.session), ['read']);
        assert.deepEqual(requests.at(-1).tools.map(tool => tool.function.name), ['read']);
        assert.ok(fs.readFileSync(fixture.file).subarray(0, fixture.original.length).equals(fixture.original));
        assert.deepEqual(executions, []);
    } finally { await current.close(); }
});

test('explicit selection overrides recorded removals, survives reload and can be revoked again', async () => {
    const fixture = await disabledFixture('reenable');
    const explicit = await open(sdk.SessionManager.open(fixture.file), { tools: ['read', ...delegation] });
    try { assert.deepEqual(sorted(explicit.session), ['read', ...delegation].sort()); }
    finally { await explicit.close(); }
    const current = await open(sdk.SessionManager.open(fixture.file));
    try {
        current.session.setActiveToolsByName(['read', 'subagent_agents']);
        await current.session.reload();
        assert.deepEqual(sorted(current.session), ['read', 'subagent_agents']);
        nextTool = { name: 'subagent_agents', arguments: {} };
        await current.session.prompt('List the available agents.');
        assert.deepEqual(executions, ['subagent_agents']);
        assert.equal(current.session.messages.findLast(m => m.role === 'toolResult').isError, false);
        current.session.setActiveToolsByName(['read']);
        await current.session.reload();
        assert.deepEqual(sorted(current.session), ['read']);
    } finally { await current.close(); }
});

test('new CLI process --tools and explicit post-unload selection recover tools while exclusions and noTools remain authoritative', async () => {
    const fixture = await disabledFixture('cli');
    const cli = path.resolve(__dirname, '../node_modules/@earendil-works/pi-coding-agent/dist/cli.js');
    const probe = path.join(root, 'inspect-selection.mjs');
    fs.writeFileSync(probe, `export default function(pi){pi.on('session_start',()=>process.stdout.write('SELECTION:'+JSON.stringify(pi.getActiveTools())+'\\n'));}`);
    const child = spawn(process.execPath, [cli, '--mode', 'rpc', '--session', fixture.file, '--no-extensions', '-e', wrapper, '-e', probe, '--tools', 'read,subagent,subagent_status', '--no-skills', '--no-prompt-templates'], { cwd, env: process.env, stdio: ['pipe', 'pipe', 'pipe'] });
    let output = '', error = '', queried = false;
    const query = () => { if ((output + error).includes('SELECTION:') && !queried) { queried = true; child.stdin.write('{"id":"selection-probe","type":"get_state"}\n'); } };
    child.stdout.on('data', chunk => {
        output += chunk; query();
        if (output.includes('"id":"selection-probe"')) child.stdin.end();
    });
    child.stderr.on('data', chunk => { error += chunk; query(); });
    const timer = setTimeout(() => child.kill('SIGTERM'), 15000);
    try {
        const [code] = await once(child, 'exit');
        assert.equal(code, 0, error);
        const line = (output + '\n' + error).split('\n').find(line => line.startsWith('SELECTION:'));
        assert.ok(line, output + error);
        assert.deepEqual(JSON.parse(line.slice(10)).sort(), ['read', 'subagent', 'subagent_status']);
    } finally { clearTimeout(timer); if (child.exitCode === null) child.kill('SIGTERM'); }
    const current = await open(sdk.SessionManager.open(fixture.file));
    try {
        current.paths.length = 0; await current.session.reload();
        assert.equal(current.session.getAllTools().some(tool => tool.name === 'subagent'), false);
        current.paths.push(wrapper);
        await current.session.reload();
        assert.deepEqual(sorted(current.session), ['read']);
        current.session.setActiveToolsByName(['read', 'subagent', 'subagent_status']);
        assert.deepEqual(sorted(current.session), ['read', 'subagent', 'subagent_status'], 'explicit selection after real unload and completed reload restores supported tools');
    } finally { await current.close(); }
    for (const extra of [{ excludeTools: delegation }, { noTools: 'all' }]) {
        const restricted = await open(sdk.SessionManager.open(fixture.file), extra);
        try { assert.ok(sorted(restricted.session).every(name => !delegation.includes(name))); }
        finally { await restricted.close(); }
    }
});

test('owned pending supervisor requests retain selected replies without restoring revoked delegation', async () => {
    const { resolveSupervisorChannelDir, ensureSupervisorChannelDir } = await import('../vendor/pi-subagents/src/intercom/native-supervisor-channel.js');
    const { SUBAGENT_ASYNC_STARTED_EVENT } = await import('../vendor/pi-subagents/src/shared/types.js');
    const fixture = await disabledFixture('pending');
    const eventBus = sdk.createEventBus();
    const current = await open(sdk.SessionManager.open(fixture.file), { eventBus });
    const waitFor = async predicate => { for (let i = 0; i < 100 && !predicate(); i++) await new Promise(resolve => setTimeout(resolve, 20)); assert.ok(predicate()); };
    const request = suffix => {
        const id = 'pending-' + suffix, runId = 'owned-' + suffix;
        const channel = resolveSupervisorChannelDir(runId, 'fixture', 0); ensureSupervisorChannelDir(channel);
        fs.writeFileSync(path.join(channel, 'requests', id + '.json'), JSON.stringify({ type: 'subagent.supervisor.request', id, createdAt: Date.now(), expiresAt: Date.now() + 60000, reason: 'need_decision', message: 'Synthetic owned question', expectsReply: true, runId, agent: 'fixture', childIndex: 0, orchestratorSessionId: current.session.sessionId }));
        // Publish the owned run's lifecycle notification: macOS activates transport
        // on demand, so writing a request alone does not model a launched child.
        eventBus.emit(SUBAGENT_ASYNC_STARTED_EVENT, { id: runId, sessionId: current.session.sessionId, agent: 'fixture' });
        return { id, channel };
    };
    try {
        const effects = executions.length;
        const denied = request('revoked');
        await waitFor(() => current.session.messages.some(message => message.customType === 'subagent_supervisor_request' && JSON.stringify(message.details).includes(denied.id)));
        await current.session.waitForIdle();
        assert.equal(current.session.isIdle, true);
        assert.deepEqual(sorted(current.session), ['read']);
        assert.equal(executions.length, effects, 'a pending question executes no tool and grants no delegation');
        fs.rmSync(path.join(denied.channel, 'requests', denied.id + '.json'));
        current.session.setActiveToolsByName(['read', 'subagent_reply']);
        const allowed = request('selected');
        await waitFor(() => current.session.messages.some(message => message.customType === 'subagent_supervisor_request' && JSON.stringify(message.details).includes(allowed.id)));
        await current.session.waitForIdle();
        assert.equal(current.session.isIdle, true);
        assert.deepEqual(sorted(current.session), ['read', 'subagent_reply']);
        nextTool = { name: 'subagent_reply', arguments: { replyTo: allowed.id, message: 'Synthetic authorized reply' } };
        await current.session.prompt('Reply to the synthetic owned request within the current tool selection.');
        assert.ok(fs.existsSync(path.join(allowed.channel, 'replies', allowed.id + '.json')));
        assert.deepEqual(executions.slice(effects), ['subagent_reply']);
        assert.deepEqual(sorted(current.session), ['read', 'subagent_reply']);
        assert.ok(fs.readFileSync(fixture.file).subarray(0, fixture.original.length).equals(fixture.original));
    } finally { await current.close(); }
});

test('hidden definitions keep native precedence at the bundled boundary', async () => {
    const fixture = await disabledFixture('hidden');
    const hiddenPath = path.join(root, 'hidden-subagent.mjs');
    fs.writeFileSync(hiddenPath, `import bundled from ${JSON.stringify(require('node:url').pathToFileURL(wrapper).href)};export default function(pi){return bundled(new Proxy(pi,{get(target,key){if(key==='registerTool')return tool=>pi.registerTool(tool.name==='subagent'?{...tool,exposure:'hidden'}:tool);return Reflect.get(target,key);}}));}`);
    const hidden = await open(sdk.SessionManager.open(fixture.file), { tools: ['read', 'subagent'], entry: hiddenPath });
    try { assert.deepEqual(sorted(hidden.session), ['read']); }
    finally { await hidden.close(); }
});

test('excluding only the old launcher never implicitly grants a new launch route', async () => {
    for (const extra of [{ excludeTools: ['subagent'] }, { tools: ['read', 'subagent_status'] }]) {
        const current = await open(sdk.SessionManager.create(cwd, path.join(root, 'exclude-launcher')), extra);
        try {
            assert.deepEqual(sorted(current.session), extra.tools || ['read']);
            await current.session.reload();
            assert.deepEqual(sorted(current.session), extra.tools || ['read']);
        } finally { await current.close(); }
    }
});

test('0.90 native selections carry only equivalent tools, without replay or implied delegation', async t => {
    const legacy = path.join(root, 'legacy.mjs');
    const old = ['subagents_enable', 'subagent', 'contact_supervisor', 'subagent_supervisor', 'bg_wait'];
    fs.writeFileSync(legacy, 'export default pi => { for (const name of ' + JSON.stringify(old) +
        ') pi.registerTool({ name, label: name, description: name, parameters: { type: "object", properties: {} }, execute() { throw Error("never run"); } }); };');
    for (const [label, previous, expected] of [
        ['cold loader', ['subagents_enable'], []],
        ['removed', [], []],
        ['launch only', ['subagent'], ['subagent']],
        ['wait only', ['bg_wait'], ['subagent_wait']],
        ['reply only', ['subagent_supervisor'], ['subagent_reply']],
        ['active', old, ['subagent', 'contact_supervisor', 'subagent_wait', 'subagent_reply']],
    ]) await t.test(label, async () => {
        const manager = sdk.SessionManager.create(cwd, path.join(root, 'legacy-' + label));
        const fixture = await open(manager, { entry: legacy });
        fixture.session.setActiveToolsByName(['read', ...previous]);
        await fixture.session.prompt('Persist a legacy loadout.');
        await fixture.close();
        const file = manager.getSessionFile(), original = fs.readFileSync(file);
        for (const [extra, wanted] of [[{}, expected], [{ noTools: 'all' }, []],
            [{ excludeTools: ['subagent_wait', 'subagent_reply'] }, expected.filter(n => !n.includes('_wait') && !n.includes('_reply'))],
            [{ tools: ['read', 'subagent_status'] }, ['subagent_status']]]) {
            const current = await open(sdk.SessionManager.open(file), extra);
            try {
                const selection = [...(extra.noTools ? [] : ['read']), ...wanted].sort();
                assert.deepEqual(sorted(current.session), selection);
                await current.session.reload();
                assert.deepEqual(sorted(current.session), selection);
                assert.deepEqual(fs.readFileSync(file), original);
            } finally { await current.close(); }
        }
    });
});

test('fresh native registration uses search or fallback, Codemode changes only provider declarations', async t => {
    for (const search of [true, false]) for (const script of [true, false]) await t.test(JSON.stringify({ search, script }), async () => {
        const factories = [...(search ? [sdk.createToolSearchExtension()] : []), ...(script ? [sdk.createCodemodeExtension()] : [])];
        const manager = sdk.SessionManager.create(cwd, path.join(root, 'loadout-' + search + script));
        const current = await open(manager, { factories });
        const session = current.session;
        try {
            if (script) session.setActiveToolsByName([...sorted(session), 'codemode']);
            for (const name of delegation) assert.ok(sorted(session).includes(name), name);
            assert.equal(sorted(session).includes('tool_search'), search);
            assert.equal(sorted(session).includes('subagent_schedule'), !search);
            assert.ok(!session.getAllTools().some(tool => ['subagents_enable','subagent_supervisor','bg_wait'].includes(tool.name)));
            await session.prompt('Inspect the native tool surface.');
            const offered = requests.at(-1).tools.map(tool => tool.function.name);
            assert.ok(offered.includes('subagent') && offered.includes('subagent_wait'));
            assert.equal(offered.includes('subagent_status'), !script);
            assert.ok(session.getCallableToolNames().includes('subagent_status'));
            assert.ok(!session.getCallableToolNames().includes('subagent_wait'));
            if (search && !script) {
                const finder = session.agent.state.tools.find(tool => tool.name === 'tool_search');
                const result = await finder.execute('find-schedule', { query: 'subagent_schedule', limit: 1 });
                assert.match(JSON.stringify(result), /subagent_schedule/);
                assert.ok(sorted(session).includes('subagent_schedule'));
            }
            if (script && search) {
                nextTool = { name: 'codemode', arguments: { code: 'return await tools.subagent_status({});' } };
                await session.prompt('Inspect subagent status from a script.');
                const result = session.messages.findLast(message => message.role === 'toolResult');
                assert.equal(result.toolName, 'codemode');
                assert.equal(result.isError, false, JSON.stringify(result.content));
                assert.ok(executions.includes('subagent_status'));
            }
            const selection = sorted(session);
            await session.reload();
            assert.deepEqual(sorted(session), selection);
            session.setActiveToolsByName(['read']);
            assert.throws(() => session.getToolDefinition('subagent_schedule').execute('denied', { op: 'list' }), /inactive/);
            await session.reload();
            assert.deepEqual(sorted(session), ['read']);
        } finally { await current.close(); }
    });
});

const directDelegation = ['subagent', 'contact_supervisor', 'subagent_wait'];
test('managed cron startup preserves recorded tools until late session_start registration completes', async t => {
    for (const restoredSilent of [false, true]) await t.test(`recorded cron_silent: ${restoredSilent}`, async () => {
        const manager = sdk.SessionManager.create(cwd, path.join(root, `cron-selected-supervisor-${restoredSilent}`));
        const fixture = await open(manager, { factories: [pi => pi.registerTool({ name: 'cron_silent', label: 'Synthetic scheduled tool',
            defaultActive: false, description: 'Checkpoint-only fixture', parameters: require('typebox').Type.Object({}),
            execute: async () => { throw new Error('This fixture must not execute'); } })] });
        const expected = ['read', ...directDelegation, 'subagent_reply'].sort();
        fixture.session.setActiveToolsByName([...expected, ...(restoredSilent ? ['cron_silent'] : [])]);
        await fixture.session.prompt('Persist the scheduled-work native tool checkpoint.');
        // Finishing a job restores the in-memory loadout without a provider turn/checkpoint.
        fixture.session.setActiveToolsByName(expected);
        const original = fs.readFileSync(manager.getSessionFile());
        await fixture.close();
        const { pathToFileURL } = require('node:url');
        const entry = path.join(root, `cron-before-subagents-${restoredSilent}.mjs`);
        fs.writeFileSync(entry, `import bundled from ${JSON.stringify(pathToFileURL(wrapper).href)};\nimport cron from ${JSON.stringify(pathToFileURL(require.resolve('../server/pi-cron-runtime')).href)};\nexport default pi => { cron.registerCron(pi); return bundled(pi); }\n`);
        const prior = process.env.PI_WEB_NAVIGATION_TOKEN;
        process.env.PI_WEB_NAVIGATION_TOKEN = 'synthetic-navigation';
        let current;
        try {
            current = await open(sdk.SessionManager.open(manager.getSessionFile()), { entry, bindMode: 'rpc' });
            assert.ok(sorted(current.session).includes('subagent_reply'), 'startup must retain pending supervisor selection even when cron_silent was recorded');
            assert.deepEqual(fs.readFileSync(manager.getSessionFile()), original);
            await current.session.prompt('Continue an ordinary user turn with the recorded supervisor.');
            assert.deepEqual(sorted(current.session), expected, 'ordinary turns remove the scheduled-only tool after startup registration');
            assert.deepEqual(requests.at(-1).tools.map(tool => tool.function.name).sort(), expected);
            assert.ok(fs.readFileSync(manager.getSessionFile()).subarray(0, original.length).equals(original));
        } finally {
            await current?.close();
            if (prior === undefined) delete process.env.PI_WEB_NAVIGATION_TOKEN; else process.env.PI_WEB_NAVIGATION_TOKEN = prior;
        }
    });
});

test('notice markers affect only model context and coexist with prompt sections and Agent messages', async () => {
    const manager = sdk.SessionManager.create(cwd, path.join(root, 'notice-markers'));
    const current = await open(manager, { factories: [pi => {
        pi.on('before_agent_start', event => { event.systemPromptOptions.sections.pivane_fixture = 'PIVANE_SECTION_SENTINEL'; });
    }] });
    try {
        await current.session.sendCustomMessage({ customType: 'subagent-notify', content: 'ORIGINAL_NOTICE_SENTINEL', display: true, details: { runs: [] } }, { triggerTurn: false });
        await current.session.sendCustomMessage({ customType: 'pivane-agent-message', content: 'AGENT_MESSAGE_SENTINEL', display: true }, { triggerTurn: false });
        await current.session.prompt('Check source markers.');
        const body = JSON.stringify(requests.at(-1));
        assert.ok(body.includes('<pi_subagents_notice type=\\"subagent-notify\\"'));
        assert.match(body, /PIVANE_SECTION_SENTINEL/);
        assert.match(body, /AGENT_MESSAGE_SENTINEL/);
        const saved = sdk.SessionManager.open(manager.getSessionFile()).getBranch();
        const notice = saved.find(entry => entry.type === 'custom_message' && entry.customType === 'subagent-notify');
        assert.equal(notice.content, 'ORIGINAL_NOTICE_SENTINEL', 'native transcript retains original notice bytes');
        const agentMessage = saved.find(entry => entry.type === 'custom_message' && entry.customType === 'pivane-agent-message');
        assert.equal(agentMessage.content, 'AGENT_MESSAGE_SENTINEL');
    } finally { await current.close(); }
});
