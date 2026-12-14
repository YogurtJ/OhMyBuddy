// Managed RPC entrypoint using Pi's public SDK and native RPC transport.
// OhMyBuddy owns resource selection; SessionManager remains the conversation owner.
import path from 'node:path';
import { hostRoot, loadHttpDispatcher, loadOutputGuard } from './pi-host-internals.mjs';
import { createAgentSessionRuntime, createAgentSessionServices,
    getAgentDir, SessionManager, SettingsManager, ProjectTrustStore, runRpcMode, parseArgs,
    resolveCliModel, resolveModelScopeWithDiagnostics, initTheme } from '@earendil-works/pi-coding-agent';
import './pi-subagent-native-loader.mjs';
import { managedLoaderOptions, reloadableLoader } from './pi-bundled-loader.mjs';
import navigation from './pi-session-navigation.js';
import { installQueueAdapter } from './pi-queue-adapter.mjs';
import { installRunStartupAdapter } from './pi-run-startup-adapter.mjs';
import { initializeNativeThemeValidation } from './pi-theme-validation.mjs';
import { createAgentSessionWithSelectionPreflight } from './pi-model-selection-preflight.mjs';
import { installImageCompatibility } from './pi-image-runtime.mjs';
import imageContext from './pi-session-image-context.js';
import { bindCacheWarmingSession } from './pi-cache-warming.js';
import { installRuntimeDiagnostics } from './pi-runtime-diagnostics.js';

// The public RPC reads getSessionStats synchronously. Use Pi's effective per-model
// reserve at that same boundary, including after model switches and reloads.
function exposeCompactionReserve(session) {
    const getStats = session.getSessionStats.bind(session);
    session.getSessionStats = () => {
        const stats = getStats();
        if (!session.model || !stats.contextUsage) return stats;
        let reserve;
        try {
            reserve = session.settingsManager.getCompactionReserveTokens(session.model);
        } catch {
            // An invalid optional setting must not suppress the native totals.
            return stats;
        }
        return Number.isSafeInteger(reserve) && reserve >= 0
            ? { ...stats, webCompactionReserveTokens: reserve } : stats;
    };
}

let runtime;
try {
    const parsed = parseArgs(process.argv.slice(2));
    if (parsed.mode !== 'rpc' || parsed.messages.length || parsed.diagnostics.some(item => item.type === 'error')) throw new Error('Invalid managed RPC arguments');
    const cwd = process.cwd(), agentDir = getAgentDir();
    // Upstream subprocesses resolve the exact host Pi SDK even with our entrypoint.
    process.env.PI_SUBAGENTS_PI_CODING_AGENT_PACKAGE_ROOT = hostRoot;
    // Detached vendor runners resolve their tool plan before the injected child
    // factory loads. Preload the same exact import seam in those Node processes.
    const nativePreload = `--import=${new URL('./pi-subagent-native-loader.mjs', import.meta.url).href}`;
    process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, nativePreload].filter(Boolean).join(' ');
    // Preserve the CLI's proxy/idle-timeout setup when embedding its RPC SDK.
    const http = await loadHttpDispatcher();
    // Pi's RPC stdout takeover routes ordinary writes to stderr. Use the same
    // pinned, serialized raw transport as runRpcMode for private queue evidence.
    const { writeRawStdout } = await loadOutputGuard();
    // Preserve the default-store flag for ordinary sessions. A managed file in a
    // custom store must keep its derived sessions beside it on Pi 1.8 and later.
    let sessionManager;
    if (parsed.noSession) sessionManager = SessionManager.inMemory(cwd);
    else {
        const directory = path.dirname(parsed.session);
        const defaultDir = SessionManager.create(cwd).getSessionDir();
        sessionManager = SessionManager.open(parsed.session, path.relative(defaultDir, directory) ? directory : undefined, cwd);
    }
    const createRuntime = async ({ cwd, sessionManager, sessionStartEvent }) => {
        sessionManager = imageContext.imageSessionManager(sessionManager, agentDir);
        navigation.bindSessionNavigation(sessionManager);
        const global = SettingsManager.create(cwd, agentDir, { projectTrusted: false });
        const trusted = parsed.projectTrustOverride ?? new ProjectTrustStore(agentDir).get(cwd) ?? (global.getDefaultProjectTrust() === 'always');
        const settings = SettingsManager.create(cwd, agentDir, { projectTrusted: trusted });
        if (!['direct', 'custom'].includes(process.env.PIVANE_NETWORK_MODE)) http.applyHttpProxySettings(settings.getGlobalSettings().httpProxy);
        http.configureHttpDispatcher(settings.getHttpIdleTimeoutMs());
        (await import('./workspace-network-transport.js')).default.markSdkNetworkReady();
        const input = { cwd, agentDir, settings, parsed };
        await initializeNativeThemeValidation();
        const { settingsView, options } = await managedLoaderOptions(input);
        const services = await createAgentSessionServices({ cwd, agentDir, settingsManager: settingsView,
            modelRuntimeSignal: AbortSignal.timeout(15000), extensionFlagValues: parsed.unknownFlags, resourceLoaderOptions: options });
        services.resourceLoader = reloadableLoader(services.resourceLoader, input, options);
        const diagnostics = [...services.diagnostics, ...services.resourceLoader.getExtensions().errors.map(item => ({ type: 'error', message: `Extension ${item.path}: ${item.error}` }))];
        const patterns = parsed.models ?? settings.getEnabledModels();
        const scope = patterns?.length ? await resolveModelScopeWithDiagnostics(patterns, services.modelRuntime, { allowNetwork: false }) : { scopedModels: [], diagnostics: [] };
        const scopedModels = scope.scopedModels;
        diagnostics.push(...scope.diagnostics.slice(0, 50).map(item => ({ type: item.type,
            message: String(item.message).slice(0, 2000) })));
        const selected = resolveCliModel({ cliProvider: parsed.provider, cliModel: parsed.model, cliThinking: parsed.thinking, modelRuntime: services.modelRuntime });
        if (selected.error) throw new Error(selected.error);
        const model = selected.model;
        const created = await createAgentSessionWithSelectionPreflight({ services, sessionManager, sessionStartEvent, model,
            thinkingLevel: parsed.thinking ?? selected.thinkingLevel, scopedModels,
            tools: parsed.tools, excludeTools: parsed.excludeTools, noTools: parsed.noTools ? 'all' : parsed.noBuiltinTools ? 'builtin' : undefined });
        if (created.modelFallbackMessage) diagnostics.push({ type: 'warning', message: created.modelFallbackMessage });
        installImageCompatibility(created.session, { agentDir, emit: record => writeRawStdout(JSON.stringify(record) + '\n') });
        bindCacheWarmingSession(created.session);
        exposeCompactionReserve(created.session);
        installQueueAdapter(created.session, { token: process.env.PIVANE_QUEUE_TOKEN,
            sessionPath: parsed.noSession ? null : sessionManager.getSessionFile(), sessionId: sessionManager.getSessionId(),
            emit: record => writeRawStdout(JSON.stringify(record) + '\n') });
        installRunStartupAdapter(created.session, { token: process.env.PI_WEB_NAVIGATION_TOKEN,
            sessionId: sessionManager.getSessionId(), emit: record => writeRawStdout(JSON.stringify(record) + '\n') });
        if (model && (parsed.thinking !== undefined || selected.thinkingLevel !== undefined)) created.session.setThinkingLevel(created.session.thinkingLevel);
        return { ...created, services, diagnostics };
    };
    runtime = await createAgentSessionRuntime(createRuntime, { cwd, agentDir, sessionManager });
    installRuntimeDiagnostics(runtime, { token: process.env.PI_WEB_NAVIGATION_TOKEN,
        emit: record => writeRawStdout(JSON.stringify(record) + '\n') });
    initTheme(runtime.services.settingsManager.getTheme(), false);
    await runRpcMode(runtime);
} catch (error) {
    process.stderr.write(`Managed Pi runtime could not initialize: ${error.message}\n`);
    process.exitCode = 1;
} finally { await runtime?.dispose(); }
