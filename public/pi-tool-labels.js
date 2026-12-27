(() => {
    const t = (s, ...args) => globalThis.PiI18n?.t ? globalThis.PiI18n.t(s, ...args) : s.replace(/\{(\d+)\}/g, (_, i) => args[i] ?? '');
    const text = (s, limit = 4096) => typeof s === 'string' && s.length <= limit ? s : '';
    // pi-subagents tools. Titles summarize the call; the raw tool name stays in the detail line.
    const role = value => {
        const id = text(value, 128);
        return id ? globalThis.PiSubagentSettings?.roleName?.(id) || id : '';
    };
    const withRole = (label, value) => role(value) ? `${label} · ${role(value)}` : label;
    const SUBAGENT_ACTIONS = {
        status: '查看子 Agent 状态', list: '列出子 Agent 角色', get: '查看子 Agent 角色', models: '查看子 Agent 可用模型',
        steer: '引导子 Agent', resume: '继续子 Agent', stop: '停止子 Agent', interrupt: '中断子 Agent', 'children.list': '列出子 Agent 运行',
        guide: '读取子 Agent 使用说明', doctor: '诊断子 Agent 环境', validate: '检查子 Agent 工作流', create: '创建子 Agent 角色',
        update: '修改子 Agent 角色', delete: '删除子 Agent 角色', 'inspector.command': '查看子 Agent 检查命令'
    };
    function subagentTitle(name, args) {
        if (name === 'subagents_enable') return t('启用子 Agent 工具');
        if (name === 'subagent_reply') return t('回复子 Agent 请示');
        if (name === 'subagent_agents') return withRole(t(args.agent ? SUBAGENT_ACTIONS.get : SUBAGENT_ACTIONS.list), args.agent);
        if (name === 'subagent_stop') return t(args.interrupt ? SUBAGENT_ACTIONS.interrupt : SUBAGENT_ACTIONS.stop);
        if (name === 'subagent_status' && args.view === 'children') return t(SUBAGENT_ACTIONS['children.list']);
        if (name === 'subagent_workflow') return args.validate ? t(SUBAGENT_ACTIONS.validate)
            : t(args.async === false ? '运行子 Agent 工作流' : '后台运行子 Agent 工作流');
        if (name === 'bg_wait' || name === 'subagent_wait') return args.nonBlocking ? t('订阅后台任务完成提醒') : t('等待后台任务');
        if (name === 'subagent_supervisor') {
            return t(({ reply: '回复子 Agent 请示', pending: '查看待回复的子 Agent 请示', status: '查看子 Agent 请示状态', list: '列出子 Agent 请示' })[args.action] || '处理子 Agent 请示');
        }
        const action = name.startsWith('subagent_') ? name.slice(9) : text(args.action, 80);
        if (action) return Object.hasOwn(SUBAGENT_ACTIONS, action) ? withRole(t(SUBAGENT_ACTIONS[action]), action === 'status' ? '' : args.agent) : t('子 Agent 操作 · {0}', action);
        const background = args.async === true;
        if (args.workflow || args.workflowScript || args.workflowScriptPath) return t(background ? '后台运行子 Agent 工作流' : '运行子 Agent 工作流');
        if (Array.isArray(args.tasks)) return t(background ? '后台并行运行 {0} 个子 Agent' : '并行运行 {0} 个子 Agent', args.tasks.length);
        if (Array.isArray(args.options?.chain)) return t(background ? '后台依次运行 {0} 个子 Agent' : '依次运行 {0} 个子 Agent', args.options.chain.length);
        if (Array.isArray(args.chain)) return t(background ? '后台依次运行 {0} 个子 Agent' : '依次运行 {0} 个子 Agent', args.chain.length);
        return withRole(t(background ? '后台启动子 Agent' : '运行子 Agent'), args.agent);
    }
    function update(row) {
        const name = row.dataset.toolName || 'tool', args = row._piToolArgs || {}, result = row._piResult;
        globalThis.PiRuntimeDiagnostics?.readResult(row, result);
        const raw = result?.details?.pivaneToolProvenance ?? result?.details?.pi5ToolProvenance;
        const meta = raw?.version === 1 && raw.toolName === name && raw.toolCallId === row.dataset.toolId ? raw : null;
        const source = meta?.source && text(meta.source.source, 1000) && text(meta.source.path) ? meta.source : null;
        const skill = meta?.skill && text(meta.skill.name, 256) && text(meta.skill.path) ? meta.skill : null;
        let title = name, origin = '', info = '';
        const parts = text(args.path).split(/[\\/]/).filter(Boolean);
        if (name === 'read' && skill) { title = t('读取技能 · {0}', skill.name); info = t('匹配本轮的技能清单：{0}', skill.path); }
        else if (name === 'read' && !source && /^SKILL\.md$/i.test(parts.at(-1) || '')) {
            title = t('读取技能文件 · {0}', parts.at(-2) || 'SKILL.md');
            info = t('按文件名识别，未核对技能加载状态。');
        } else if (name === 'update_plan') title = t('更新任务计划');
        else if (name === 'ask_user_question') {
            const count = Array.isArray(args.questions) ? args.questions.length : 0;
            title = count > 1 ? t('向你提问 · {0} 个问题', count) : t('向你提问');
        } else if (name === 'bot_setup_propose') title = args.finish === true ? t('完成互相认识') : t('请你确认设置')
        else if (name === 'window_note') {
            const what = text(args.text, 500) || text(args.id, 12);
            title = ({ add: t('记到“我记着的事” · {0}', what), update: t('改了记下的事 · {0}', what), done: t('标为完成 · {0}', what),
                cancel: t('标为不需要了 · {0}', what), reopen: t('重新打开 · {0}', what) })[args.action] || t('记事本');
        } else if (name === 'buddy_notes') title = text(args.query, 200) ? t('查找记着的事 · {0}', args.query) : t('查看记着的事');
        else if (name === 'window_recall') title = text(args.query, 200) ? t('翻找之前的聊天 · {0}', args.query) : t('翻找之前的聊天');
        else if (name === 'window_read') title = t('查看之前的聊天');
        else if (name === 'deliver_files') title = text(args.title, 160) ? t('交付文件 · {0}', args.title) : t('交付文件');
        else if (name === 'agent_message') {
            const peer = text(result?.details?.to?.name, 160) || (text(args.to, 160) ? `${args.to.slice(0, 8)}…` : '');
            title = args.action === 'threads' ? t('查看可联系的线程') : args.action === 'status' ? t('查看消息投递状态')
                : peer ? t(args.replyTo ? '回复 Agent 消息 · {0}' : '发送 Agent 消息 · {0}', peer) : t('发送 Agent 消息');
        } else if (name === 'agent_thread') {
            title = args.action === 'create' && text(args.title, 120) ? t('新建任务线程 · {0}', args.title) : args.action === 'status' ? t('查看任务线程状态')
                : args.action === 'result' ? t('读取任务结果') : args.action === 'models' ? t('查看可用模型') : title;
        }
        else if (name.startsWith('subagent_') || ['subagent', 'subagents_enable', 'bg_wait'].includes(name)) title = subagentTitle(name, args);
        else if (name === 'extensions_inventory') title = t('检查扩展清单');
        else if (name === 'extensions_package') {
            title = ({ install: t('安装扩展包'), update: t('更新扩展包'), remove: t('移除扩展包') })[args.action] || t('管理扩展包');
            if (text(args.source, 1000)) title += ' · ' + args.source;
        }
        if (document.getElementById('chat-tab')?.classList.contains('pi-bot-mode')) {
            const line = value => typeof value === 'string' ? value.trim().split(/\r?\n/)[0].slice(0, 160) : '';
            const file = parts.at(-1) || line(args.path);
            if (name === 'bash') title = t('运行命令 · {0}', line(args.command));
            else if (name === 'read') title = t('读取 {0}', file);
            else if (name === 'write') title = t('写入 {0}', file);
            else if (name === 'edit') title = t('修改 {0}', file);
            else if (name === 'grep') title = t('搜索“{0}”', line(args.pattern));
            else if (['find', 'ls'].includes(name)) title = t('查看文件夹 {0}', file || '.');
            else if (name === 'web_search') title = t('上网搜索 · {0}', line(args.query));
            else if (name === 'fetch_content') {
                let host = ''; try { host = new URL(args.url).hostname; } catch {}
                title = t('打开网页 · {0}', host);
            } else if (name === 'memory_add') title = t(args.target === 'user' ? '记到“关于你”' : '记到长期记忆');
            else if (name === 'memory_replace') title = t('更新记忆');
            else if (name === 'memory_remove') title = t('删掉一条记忆');
            else if (name === 'skill_manage') title = t('整理技能 · {0}', line(args.name));
            else if (name === 'bot_schedule') title = t('定时任务 · {0}', t(({ create: '创建', cancel: '取消', list: '查看' })[args.action] || '查看'));
            else if (name === 'codemode') title = t('运行一段脚本');
            else if (title === name) title = t('使用工具 · {0}', name);
            const output = Array.isArray(result?.content) ? result.content.filter(item => item.type === 'text').map(item => item.text).join('\n') : '';
            const denied = /The user did not approve this step|This step could access credentials or private application state|This step needs the user's approval in the current mode/.test(output);
            if (denied) { row.dataset.botDenied = '1'; title = t('没有执行（你没有允许）') + ' · ' + title; }
            else delete row.dataset.botDenied;
        }
        if (source) {
            origin = source.origin === 'package' ? t('来自 {0}', source.source.replace(/^npm:/, '')) : t('扩展工具');
            info = t('调用时注册的来源：{0}', source.source) + '\n' + source.path;
        }
        let argumentError = row.querySelector('.pi-tool-arguments-error');
        if (row._piArgsError) {
            row.dataset.state = 'error';
            row.querySelector('.pi-tool-status').textContent = t('失败');
            const detail = row.querySelector('.pi-tool-detail');
            if (detail && !argumentError) { argumentError = document.createElement('pre'); argumentError.className = 'pi-tool-arguments-error'; detail.prepend(argumentError); }
            if (argumentError) argumentError.textContent = row._piArgsError;
        } else argumentError?.remove();
        const heading = row.querySelector('summary > strong'); if (!heading) return;
        let duration = row.querySelector('.pi-tool-duration');
        if (name === 'codemode' && Number.isSafeInteger(result?.durationMs) && result.durationMs >= 0) {
            if (!duration) { duration = document.createElement('span'); duration.className = 'pi-tool-duration'; row.querySelector('.pi-tool-status')?.after(duration); }
            duration.textContent = `${result.durationMs}ms`;
        } else duration?.remove();
        heading.textContent = title; heading.title = title;
        let badge = row.querySelector('.pi-tool-source');
        if (origin) {
            if (!badge) { badge = document.createElement('span'); badge.className = 'pi-tool-source'; heading.after(badge); }
            badge.textContent = origin; badge.title = origin;
        } else badge?.remove();
        let detail = row.querySelector('.pi-tool-provenance');
        if (title !== name || info) {
            if (!detail) { detail = document.createElement('p'); detail.className = 'pi-tool-provenance'; row.querySelector('.pi-tool-detail')?.prepend(detail); }
            detail.textContent = t('原始工具：{0}', name) + (info ? '\n' + info : '');
        } else detail?.remove();
        if (name === 'extensions_package' && (result?.details?.pivanePackageOperation ?? result?.details?.pi5PackageOperation)?.status === 'cancelled') {
            row.dataset.state = 'cancelled'; row.querySelector('.pi-tool-status').textContent = t('已取消');
        }
    }
    globalThis.PiToolLabels = { update };
})();
