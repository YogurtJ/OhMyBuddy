import { fileURLToPath } from 'node:url';
import { getCurrentTools } from '@earendil-works/pi-ai';
import upstream from '../vendor/pi-subagents/index.js';
import { setChildSessionFactory, setChildSessionFactoryModule } from '../vendor/pi-subagents/src/runs/shared/child-session.js';
import { SUBAGENT_TOOL_NAMES } from '../vendor/pi-subagents/src/shared/tool-call.js';
import { foregroundEvents } from './pi-subagent-foreground.mjs';
import childFactory from './pi-subagent-child-factory.mjs';

// Pi retains active tools on reload and replays each branch's native selection.
// Mark the split tools inactive on registration so Pi cannot grant every new
// sibling to an older branch (or re-enable a tool during reload).
const managedFactory = childFactory();
const legacyNames = new Map([['bg_wait', 'subagent_wait'], ['subagent_supervisor', 'subagent_reply']]);

export default function bundledSubagents(pi) {
    setChildSessionFactory(managedFactory);
    setChildSessionFactoryModule(fileURLToPath(new URL('./pi-subagent-child-factory.mjs', import.meta.url)));
    const events = foregroundEvents(pi);
    const defaults = new Set();
    let fresh = false;
    function select(event, ctx) {
        const messages = ctx.sessionManager.getBranch().flatMap(entry =>
            entry.type === 'message' && entry.message.role === 'system' ? [entry.message] : []);
        const recorded = messages.some(message => message.toolsAdded || message.toolsRemoved);
        fresh = event.type === 'session_start' && event.reason !== 'reload' && !recorded;
        const active = pi.getActiveTools();
        if (fresh) {
            // An older exclusion of the monolithic launcher must also prevent
            // auto-selecting its new siblings (notably workflow and resume).
            // An explicit native selection, including a status-only list, stands.
            if (pi.getAllTools().some(tool => tool.name === 'subagent' && tool.exposure === 'direct'))
                pi.setActiveTools([...new Set([...active, ...defaults])]);
        } else if (recorded && event.reason !== 'reload') {
            // Only carry over a selected equivalent. The retired enable tool
            // grants nothing. Pi still filters unavailable and hidden tools.
            const old = new Set(getCurrentTools(messages).map(tool => tool.name));
            const mentioned = new Set(messages.flatMap(message =>
                [...(message.toolsAdded || []), ...(message.toolsRemoved || [])].map(tool => tool.name)));
            const aliases = [...legacyNames].filter(([from, to]) => old.has(from) && !mentioned.has(to)).map(([, to]) => to);
            if (aliases.length) pi.setActiveTools([...new Set([...active, ...aliases])]);
        }
    }
    pi.on('session_start', select);
    pi.on('session_tree', select);
    const guarded = new Proxy(pi, { get(target, key) {
        if (key === 'events') return events;
        if (key === 'registerTool') return tool => {
            if (SUBAGENT_TOOL_NAMES.has(tool.name) || tool.name === 'contact_supervisor') {
                if (tool.defaultActive !== false) defaults.add(tool.name);
                return pi.registerTool({ ...tool, defaultActive: false });
            }
            // Deferred tools remain callable from scripts even when not declared.
            // Searching for a tool must not bypass removal of delegation.
            if (tool.exposure === 'deferred' && tool.namespace?.name === 'subagents') {
                return pi.registerTool({ ...tool, execute(...args) {
                    if (!pi.getActiveTools().includes('subagent')) throw new Error('Subagent delegation is inactive for this session.');
                    return tool.execute(...args);
                } });
            }
            return pi.registerTool(tool);
        };
        // Upstream enables tool_search (or all rare tools without it) at startup.
        // Only a fresh, delegation-enabled session can opt into those defaults.
        if (key === 'setActiveTools') return names => {
            if (fresh && pi.getActiveTools().includes('subagent')) return pi.setActiveTools(names);
        };
        return Reflect.get(target, key);
    } });
    const result = upstream(guarded);
    pi.on('session_start', () => { fresh = false; });
    return result;
}
