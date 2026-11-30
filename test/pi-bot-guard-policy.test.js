const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { approvalFor, ruleFor, normalizeRule, parseRule, approvalMessage, parseApprovalMessage, classifyCommand, BLOCKED, newToken } = require('../server/bot/bot-guard');
const { systemPath, criticalPath } = require('../server/bot/bot-guard-paths');

const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'pivane-bot-guard-policy-')));
const cwd = path.join(root, 'workspace'), agentDir = path.join(root, 'agent'), outside = path.join(root, 'outside');
const systemFile = process.platform === 'win32' ? path.join(process.env.SystemRoot || process.env.SYSTEMROOT || 'C:/Windows', 'example.conf') : '/etc/example.conf';
for (const dir of [cwd, agentDir, outside]) fs.mkdirSync(dir);
process.env.PI_CODING_AGENT_DIR = agentDir;
fs.writeFileSync(path.join(cwd, 'notes.txt'), 'synthetic note');
fs.writeFileSync(path.join(agentDir, 'private.txt'), 'synthetic private state');
fs.writeFileSync(path.join(cwd, '.env'), 'synthetic credential');
fs.symlinkSync(agentDir, path.join(cwd, 'private-alias'));
fs.writeFileSync(path.join(agentDir, 'linked.txt'), 'synthetic hardlinked state');
fs.symlinkSync(path.join(agentDir, 'private.txt'), path.join(cwd, 'innocent.txt'));
fs.linkSync(path.join(agentDir, 'linked.txt'), path.join(cwd, 'hard.txt'));
fs.symlinkSync(outside, path.join(cwd, 'escape'));
fs.symlinkSync(outside, path.join(cwd, '@where'));
fs.symlinkSync(agentDir, path.join(cwd, '@private'));
fs.symlinkSync(agentDir, path.join(cwd, "pri'vate"));
fs.symlinkSync(agentDir, path.join(cwd, 'private\u00a0alias'));
fs.symlinkSync(path.join(root, 'missing'), path.join(cwd, 'dangling'));
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
const check = (preset, toolName, input, rules = [], annotations) => approvalFor({ permissions: { preset, rules }, cwd, agentDir, toolName, input, annotations });
test('workflow child approvals inspect verification commands, output and explicit environment', () => {
    const launch = input => check('balanced', 'subagent_launch', { key: 'step', task: 'Fixture', cwd, ...input });
    assert.equal(launch({ commands: [{ command: 'npm test' }] }), null);
    assert.equal(launch({ commands: [{ command: 'git reset --hard' }] }).kind, 'delegate');
    assert.equal(check('ask', 'subagent_launch', { output: path.join(cwd, '.env') }).block, true);
    const custom = launch({ commands: [{ command: 'npm test', env: { EXAMPLE: 'synthetic-private-value' } }] });
    assert.equal(custom.kind, 'delegate');
    assert.equal(custom.detail.includes('synthetic-private-value'), false);
});

const classify = (command, toolName = 'bash') => classifyCommand({ toolName, input: { command }, cwd, agentDir }).status;

test('free is unrestricted like the workspace Pi Agent; balanced runs ordinary and opaque commands and asks on the short danger list', () => {
    const runs = ['node script.js', "python -c 'print(1)'", 'npm test', 'npm install lodash', 'pip install x', 'cp a b', 'mv a b', 'sed -i s/a/b/ notes.txt',
        'curl https://example.invalid', "ssh host 'rm -rf /tmp/x'", 'scp a host:b', 'docker run --rm img', 'docker restart example', 'echo ok; date', 'rm notes.txt',
        'git commit -m x', 'git branch -d old', 'export FOO=1 && npm test', 'env FOO=1 node x.js', 'set -e', 'chmod 755 x', 'rg "rm -rf" .',
        'git log --grep=push', 'systemctl status example', 'crontab -l', `touch ${outside}/new.txt`, 'cat $(echo notes.txt)'];
    for (const command of runs) {
        assert.equal(check('free', 'bash', { command }), null, command);
        assert.equal(check('balanced', 'bash', { command }), null, command);
    }
    assert.equal(check('free', 'powershell', { command: 'Remove-Item notes.txt' }), null);
    assert.equal(check('balanced', 'powershell', { command: 'Remove-Item notes.txt' }), null);
    const asks = ['sudo ls', 'rm -rf notes', 'rm -r -f notes', 'find . -name x -delete', "bash -c 'cd x && rm -rf y'", 'ls | xargs rm -rf', 'timeout 5 rm -rf x',
        'shutdown now', 'kill 123', 'pkill -f server.js', 'systemctl --user restart pivane', 'git push origin main', 'git reset --hard', 'git clean -fd',
        'git branch -D old', 'npm publish', 'gh release create v1', 'crontab -e', 'cat x > .pivane-runtime/state.json', 'mkfs.ext4 disk.img', 'ls && rm -rf notes'];
    for (const command of asks) {
        assert.equal(check('free', 'bash', { command }), null, `free allows ${command}`);
        const decision = check('balanced', 'bash', { command });
        assert.equal(decision?.kind, 'command', command);
        assert.equal(decision.rule, undefined, command);
    }
    assert.equal(check('free', 'powershell', { command: 'Remove-Item -Recurse notes' }), null);
    assert.equal(check('balanced', 'powershell', { command: 'Remove-Item -Recurse notes' }).kind, 'command');
    assert.equal(check('free', 'bash', { command: 'ls' }, [], { destructiveHint: true }), null);
    assert.equal(check('balanced', 'bash', { command: 'ls' }, [], { destructiveHint: true }).kind, 'command');
    for (const command of ['env', 'printenv', 'export', 'export -p', 'set', 'env | grep KEY', "bash -c 'env'"]) {
        assert.equal(check('free', 'bash', { command }), null, `free allows ${command}`);
        assert.deepEqual(check('balanced', 'bash', { command }), { block: true, reason: BLOCKED.protected }, command);
    }
});

test('ask classification still recognises understood commands and asks before danger or opaque shell syntax', () => {
    for (const command of ['pwd', 'date', "date '+%Y-%m-%d %H:%M:%S %:z %u'", 'date -u "+%Y-%m-%dT%H:%M:%SZ"', "date -d 'next friday' '+%F'", 'date --date="tomorrow" +%F', 'cal', 'cal 2026', 'ls -la', 'cat "notes.txt"', "cat 'notes.txt'", 'cat no\\ tes.txt', 'echo "hello; world"', 'printf "%s" "hi"',
        'git status --short', 'git diff --no-ext-diff --no-textconv --stat', 'git diff --no-ext-diff --no-textconv', 'git show -s HEAD', 'fd notes', 'tree -L 2', 'uniq -c notes.txt', 'git log -n 5 --oneline', 'rg -n pattern notes.txt',
        'find . -maxdepth 2 -name notes.txt', 'ls | head -n 5', 'echo ok && pwd', 'cd .. && ls -la', 'mkdir -p notes/new', 'touch notes/new.txt']) {
        assert.equal(classify(command), 'safe', command);
        assert.equal(check('free', 'bash', { command }), null, command);
        assert.equal(check('balanced', 'bash', { command }), null, command);
        assert.ok(check('ask', 'bash', { command }).rule, command);
    }
    const risky = ['rm -rf notes', 'sudo ls', 'systemctl restart example', 'kill 123', 'chmod 777 notes', 'git push origin main', 'git reset --hard',
        'curl https://example.invalid', 'gh release create v1', 'npm publish', 'docker restart example', 'cp notes.txt ../outside/note.txt',
        `touch '${outside.replaceAll('\\', '/')}/new.txt'`, "touch '@where/new.txt'", 'sed -i s/a/b/ notes.txt', 'ls && rm -rf notes'];
    const opaque = ['echo ok; date', 'echo ok || pwd', 'echo ok\npwd', 'echo hi > ../outside/note.txt',
        'cat <(echo hi)', 'cat $(echo notes.txt)', 'cat `echo notes.txt`', 'cat *.txt', 'cat "$FILE"',
        "python -c 'print(1)'", 'node -e "console.log(1)"', "bash -c 'date'", "eval 'date'", 'command date',
        'timeout 2 date', 'X=1 date', 'date -s "2026-01-01"', 'date --set="2026-01-01"', 'date -f notes.txt', 'date -r 1700000000', 'fd -x sh -c id', 'fd -tfx id', 'tree -o out.txt', 'uniq notes.txt out.txt', 'rg -z pattern', 'rg --search-zip pattern', 'git diff', 'git log -p', 'git show HEAD', 'LS', 'ls.exe', './script.sh', '/tmp/ls', 'cat "unterminated', 'git -c core.pager=x status', 'git status --help', 'git log --no-ext-diff --no-textconv --help',
        'git log --no-ext-diff --no-textconv --output=notes.txt', 'find . -exec echo {} \\;'];
    for (const command of [...risky, ...opaque]) {
        const decision = check('ask', 'bash', { command });
        assert.equal(decision.kind, 'command', command);
        assert.equal(decision.rule, undefined, command);
        assert.notEqual(classify(command), 'safe', command);
    }
    assert.equal(classify('Get-Date', 'powershell'), 'safe');
    assert.equal(check('free', 'powershell', { command: 'Get-Content "notes.txt"' }), null);
    assert.equal(check('balanced', 'powershell', { command: 'Get-Content "notes.txt"' }), null);
    for (const command of ['Remove-Item -Recurse notes', 'Restart-Service Example', 'Invoke-WebRequest https://example.invalid',
        'Get-Date; Get-Location', '& "script.ps1"', 'powershell -EncodedCommand AAAA', 'Get-Content $file', 'Get-Content @files', 'Get-Content notes.txt,other.txt', '/usr/bin/get-date', 'Get-Content Function:foo']) {
        assert.equal(check('ask', 'powershell', { command }).kind, 'command', command);
        assert.equal(check('ask', 'powershell', { command }).rule, undefined, command);
    }
});

test('credentials, private state paths and unverified aliases follow preset policy without persistent grants', () => {
    const credentials = ['.env', '.env.local', '.env*', '/etc/shadow', '.ssh/id_ed25519', '.aws/credentials', '.config/gcloud/token.json', '.docker/config.json',
        'auth.json', '.netrc', 'key.pem', 'private.key', 'pivane-access.json', 'pi5-access.json', 'pivane-channels/state.json'];
    const states = ['pivane-profiles/profiles.json', 'pivane-bots/bot-1/windows.json', '.pivane/state.json', '.pi/agent/pivane-profiles/data/other/MEMORY.md',
        'private-alias/new.txt', 'innocent.txt', path.join(agentDir, 'new/deep/state.json'), pathToFileURL(path.join(agentDir, 'private.txt')).href];
    const invalidTargets = ['/proc/self/environ', 'hard.txt', 'dangling'];
    for (const preset of ['free', 'balanced', 'ask', 'unknown', undefined]) {
        for (const target of invalidTargets) {
            for (const toolName of ['read', 'write', 'edit', 'grep', 'find', 'ls', 'custom_reader']) {
                const decision = check(preset, toolName, { path: target }, [{ v: 9, allow: '*' }], { readOnlyHint: true });
                if (preset === 'free') {
                    assert.equal(decision, null, `free does not gate ${toolName} ${target}`);
                } else {
                    assert.deepEqual(decision, { block: true, reason: BLOCKED.protected }, `${preset} ${toolName} ${target}`);
                    assert.ok(!decision.reason.includes(target), 'refusal does not echo a private path');
                }
            }
        }
        for (const target of credentials) {
            for (const toolName of ['read', 'write', 'edit', 'grep', 'find', 'ls', 'custom_reader']) {
                const decision = check(preset, toolName, { path: target }, [{ v: 9, allow: '*' }], { readOnlyHint: true });
                if (preset === 'free') {
                    assert.equal(decision, null, `free allows credential ${toolName} ${target}`);
                } else if (preset === 'balanced') {
                    assert.ok(decision?.kind, `balanced asks once for credential ${toolName} ${target}`);
                    assert.equal(decision.rule, undefined, `credential ${target} cannot become a persistent grant`);
                } else {
                    assert.deepEqual(decision, { block: true, reason: BLOCKED.protected }, `${preset} ${toolName} ${target}`);
                    assert.ok(!decision.reason.includes(target), 'refusal does not echo a private path');
                }
            }
        }
        for (const target of states) {
            for (const toolName of ['read', 'write', 'edit', 'grep', 'find', 'ls', 'custom_reader']) {
                const decision = check(preset, toolName, { path: target }, [{ v: 9, allow: '*' }], { readOnlyHint: true });
                if (preset === 'free' || preset === 'balanced') {
                    assert.equal(decision, null, `${preset} allows state path ${toolName} ${target}`);
                } else {
                    assert.ok(decision?.kind, `${preset} asks once for state path ${toolName} ${target}`);
                    assert.equal(decision.rule, undefined, `state path ${target} cannot become a persistent grant`);
                }
            }
        }
        for (const command of ['printenv', 'env', 'cat /proc/self/environ', 'cat hard.txt']) {
            if (preset === 'free') assert.equal(check(preset, 'bash', { command }), null, `free ${command}`);
            else assert.equal(check(preset, 'bash', { command }).block, true, `${preset} ${command}`);
        }
        if (preset === 'free') assert.equal(check(preset, 'powershell', { command: 'Get-ChildItem Env:' }), null);
        else assert.equal(check(preset, 'powershell', { command: 'Get-ChildItem Env:' }).block, true, `${preset} Get-ChildItem Env:`);
        for (const command of ['cat .env', 'cat .env*', 'cat /etc/shadow', 'cat ".e"\'nv\'', 'cat .e\\nv', 'cat .e\\\nnv', 'echo ok; cat auth.json',
            'cat "$HOME/.ssh/id_rsa"', 'cat ${HOME}/.env', 'cat < .env', 'cat $(echo .env)', "python -c 'open(\".env\").read()'", "eval 'cat .env'",
            'echo "$API_TOKEN"', 'git show --no-ext-diff --no-textconv HEAD:.env']) {
            const decision = check(preset, 'bash', { command });
            if (preset === 'free') assert.equal(decision, null, `free allows ${command}`);
            else if (preset === 'balanced') { assert.equal(decision?.kind, 'command', `balanced asks for ${command}`); assert.equal(decision.rule, undefined); }
            else assert.equal(decision.block, true, `${preset} ${command}`);
        }
        for (const command of ['Get-Content .env', 'Write-Output $env:API_TOKEN', 'Get-Content Variable:API_TOKEN']) {
            const decision = check(preset, 'powershell', { command });
            if (preset === 'free') assert.equal(decision, null, `free allows ${command}`);
            else if (preset === 'balanced') { assert.equal(decision?.kind, 'command', `balanced asks for ${command}`); assert.equal(decision.rule, undefined); }
            else assert.equal(decision.block, true, `${preset} ${command}`);
        }
        if (preset === 'free') assert.equal(check(preset, 'powershell', { command: 'Get-Content hard.txt' }), null);
        else assert.equal(check(preset, 'powershell', { command: 'Get-Content hard.txt' }).block, true, `${preset} hardlink`);
        for (const command of ['cat private-alias/private.txt', "cat '@private/private.txt'", "cat 'private\u00a0alias/private.txt'", 'cat innocent.txt',
            "python -c 'open(\"innocent.txt\").read()'", `cat '${agentDir}/private.txt'`, `cat ${pathToFileURL(path.join(agentDir, 'private.txt')).href}`]) {
            const decision = check(preset, 'bash', { command });
            if (preset === 'free' || preset === 'balanced') assert.equal(decision, null, `${preset} allows state command ${command}`);
            else { assert.equal(decision?.kind, 'command', `${preset} asks for state command ${command}`); assert.equal(decision.rule, undefined); }
        }
        for (const command of ['Get-Content private-alias/private.txt', 'Get-Content private-alias\\private.txt', "Get-Content 'pri''vate/private.txt'"]) {
            const decision = check(preset, 'powershell', { command });
            if (preset === 'free' || preset === 'balanced') assert.equal(decision, null, `${preset} allows state command ${command}`);
            else { assert.equal(decision?.kind, 'command', `${preset} asks for state command ${command}`); assert.equal(decision.rule, undefined); }
        }
    }
});

test('Darwin canonical system aliases retain system and autostart policy', () => {
    for (const target of ['/etc/example.conf', '/private/etc/example.conf', '/var/lib/example/state', '/private/var/lib/example/state',
        '/var/run/example.pid', '/private/var/run/example.pid']) {
        assert.equal(systemPath(target), true, target);
        assert.equal(criticalPath(target), false, target);
    }
    for (const target of ['/etc/cron.d/example', '/private/etc/cron.d/example', '/var/spool/cron/example', '/private/var/spool/cron/example']) {
        assert.equal(systemPath(target), true, target);
        assert.equal(criticalPath(target), true, target);
    }
    for (const target of ['/private/etc-not-system/example', '/private/varied/lib/example', '/workspace/private/etc/example']) {
        assert.equal(systemPath(target), false, target);
        assert.equal(criticalPath(target), false, target);
    }
});

test('file grants are canonical, exact and bound to tool and working directory', () => {
    const input = { path: 'escape/new.txt', content: 'synthetic' };
    assert.equal(check('free', 'write', input), null, 'free allows ordinary file writes outside the Bot workspace');
    assert.equal(check('balanced', 'write', input), null, 'balanced allows ordinary file writes outside the Bot workspace');
    const approval = check('ask', 'write', input), rule = approval.rule;
    assert.equal(approval.kind, 'outside');
    assert.equal(rule.value, path.join(outside, 'new.txt'));
    assert.deepEqual(normalizeRule(rule), rule);
    assert.equal(check('ask', 'write', input, [rule]), null);
    assert.equal(check('ask', 'write', { path: '../outside/new.txt' }, [rule]), null);
    assert.equal(check('ask', 'edit', input, [rule]).kind, 'outside');
    assert.equal(check('ask', 'write', { path: '../outside/other.txt' }, [rule]).kind, 'outside');
    assert.equal(approvalFor({ permissions: { preset: 'ask', rules: [rule] }, toolName: 'write', input: { path: rule.value }, cwd: outside, agentDir }).kind, 'write');
    assert.equal(check('ask', 'write', input, []).kind, 'outside', 'revocation takes effect');
    const ordinary = ruleFor({ toolName: 'write', input: { path: 'notes.txt' }, cwd, agentDir });
    fs.unlinkSync(path.join(cwd, 'notes.txt')); fs.symlinkSync(path.join(agentDir, 'private.txt'), path.join(cwd, 'notes.txt'));
    const retargeted = check('ask', 'write', { path: 'notes.txt' }, [ordinary]);
    assert.equal(retargeted.kind, 'outside', 'retargeted state paths cannot reuse an ordinary grant');
    assert.equal(retargeted.rule, undefined);
    fs.unlinkSync(path.join(cwd, 'notes.txt')); fs.symlinkSync(path.join(cwd, '.env'), path.join(cwd, 'notes.txt'));
    assert.equal(check('ask', 'write', { path: 'notes.txt' }, [ordinary]).block, true, 'retargeted credential paths are blocked');
    fs.unlinkSync(path.join(cwd, 'notes.txt')); fs.writeFileSync(path.join(cwd, 'notes.txt'), 'synthetic note');
    for (const target of [systemFile, '.git/config', '.bashrc', '.config/systemd/test.service']) {
        const decision = check('ask', 'write', { path: target });
        assert.ok(decision);
        assert.equal(decision.rule, undefined, target);
    }
    // Careful ('balanced') writes system and startup files directly; only OhMyBuddy's runtime, autostart and scheduler locations ask.
    for (const target of ['.git/config', '.bashrc', '.zprofile']) {
        assert.equal(check('free', 'write', { path: target }), null, target);
        assert.equal(check('balanced', 'write', { path: target }), null, target);
    }
    for (const target of ['.config/systemd/test.service', '.config/autostart/x.desktop', 'Library/LaunchAgents/x.plist', '.pivane-runtime/state.json']) {
        assert.equal(check('free', 'write', { path: target }), null, target);
        const decision = check('balanced', 'write', { path: target });
        assert.ok(decision?.kind, target);
        assert.equal(decision.rule, undefined, target);
    }
});

test('command grants never override risk, unknown classification, private paths or destructive metadata', () => {
    const rule = check('ask', 'bash', { command: 'ls -la' }).rule;
    assert.equal(check('ask', 'bash', { command: 'ls -la' }, [rule]), null);
    assert.equal(check('ask', 'bash', { command: 'ls  -la' }, [rule]).kind, 'command', 'command bytes must match');
    assert.equal(check('ask', 'powershell', { command: 'ls -la' }, [rule]).kind, 'command');
    assert.equal(check('ask', 'bash', { command: 'ls -la' }, [rule], { destructiveHint: true }).kind, 'command');
    for (const command of ['rm -rf notes', 'sudo pwd', "bash -c 'pwd'", 'pwd; date', 'cat .env', 'cat private-alias/private.txt']) {
        const forged = { ...rule, value: command };
        const decision = check('ask', 'bash', { command }, [forged]);
        assert.ok(decision, command); assert.equal(decision.rule, undefined, command);
        assert.throws(() => normalizeRule(forged), /Invalid/);
    }
    assert.equal(check('ask', 'bash', { command: 'pwd' }, [{ v: 2, id: 'future', allow: '*' }]).kind, 'command');
    assert.equal(check('unknown', 'bash', { command: 'date' }).kind, 'command');
    assert.equal(check('unknown', 'bash', { command: 'ls -la' }, [rule]).kind, 'command');
    assert.equal(check('ask', 'grep', { path: '.', glob: '.env*', pattern: 'anything' }).block, true);
    for (const preset of ['free', 'balanced']) assert.equal(check(preset, 'subagent', { task: 'routine' }), null);
    assert.equal(check('ask', 'subagent', { task: 'routine' }).kind, 'delegate');
    for (const tool of ['bot_setup_propose', 'bot_topic_propose', 'codemode', 'ask_user_question', 'read_document'])
        assert.equal(check('ask', tool, {}), null, tool);
    assert.equal(check('balanced', 'memory_add', { content: 'remember' }), null);
    assert.equal(check('ask', 'window_note', { text: 'remember' }).kind, 'action');
});

test('NB-02 PowerShell quoted wildcard file selectors are refused in careful/ask modes and cannot become grants', () => {
    for (const command of ["Get-Content 'auth.*'", "Get-Content '*'", 'Get-Content "auth?json"',
        "Get-Content 'auth[.]json'", "Get-Content '[a]uth.json'", "Get-Content -Path '*.json'", "Get-Content 'safe.*'",
        "Get-ChildItem '*'", "Get-Item '?'", "Get-Content -LiteralPath '*' -Force", 'Get-Content -LiteralPath safe[1].txt']) {
        const input = { command }, forged = { v: 1, id: 'old-ps-rule', tool: 'powershell', value: command, cwd };
        assert.equal(check('free', 'powershell', input, [forged]), null, command);
        for (const preset of ['balanced', 'ask']) {
            const decision = check(preset, 'powershell', input, [forged]);
            assert.deepEqual(decision, { block: true, reason: BLOCKED.protected }, command);
            assert.equal(ruleFor({ toolName: 'powershell', input, cwd, agentDir }), null);
            assert.throws(() => normalizeRule(forged), /Invalid/);
        }
    }
    fs.writeFileSync(path.join(cwd, 'safe[1].txt'), 'synthetic literal');
    for (const command of ["Get-Content 'notes.txt'", "Get-Content -LiteralPath 'safe[1].txt'", 'Write-Output "*"']) {
        assert.equal(check('free', 'powershell', { command }), null, command);
        assert.equal(check('balanced', 'powershell', { command }), null, command);
        assert.ok(check('ask', 'powershell', { command }).rule, command);
    }
});

test('rule parsing rejects broad shapes and approval envelopes keep both formats', () => {
    const rule = ruleFor({ toolName: 'bash', input: { command: 'pwd' }, cwd, agentDir });
    const token = newToken(), detail = 'a\n\nb';
    const message = approvalMessage({ kind: 'command', token, detail, rule });
    assert.equal(message, `command #${token}\nrule ${JSON.stringify(rule)}\n\na\n\nb`);
    assert.deepEqual(parseApprovalMessage(message), { kind: 'command', token, detail, rule });
    assert.deepEqual(parseApprovalMessage(approvalMessage({ kind: 'topic', token, detail })), { kind: 'topic', token, detail });
    for (const bad of [{ ...rule, v: 2 }, { ...rule, id: '' }, { ...rule, tool: 'read' }, { ...rule, cwd: '.' }, { ...rule, glob: '*' },
        { ...rule, tool: 'write', value: path.join(cwd, '*.txt') }, { ...rule, value: 'pwd\ndate' }]) {
        assert.equal(parseRule(bad), null); assert.throws(() => normalizeRule(bad), /Invalid/);
    }
    for (const header of ['{', '{}', JSON.stringify({ ...rule, allow: true })]) assert.equal(parseApprovalMessage(`command #${token}\nrule ${header}\n\nx`), null);
    for (const target of [cwd, path.join(cwd, '.env'), systemFile, path.join(cwd, 'hard.txt')])
        assert.throws(() => normalizeRule({ ...rule, tool: 'write', value: target }), /Invalid/);
});
