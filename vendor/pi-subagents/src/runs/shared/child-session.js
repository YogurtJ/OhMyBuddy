var __rewriteRelativeImportExtension = (this && this.__rewriteRelativeImportExtension) || function (path, preserveJsx) {
    if (typeof path === "string" && /^\.\.?\//.test(path)) {
        return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function (m, tsx, d, ext, cm) {
            return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : (d + ext + "." + cm.toLowerCase() + "js");
        });
    }
    return path;
};
/**
 * In-process child sessions.
 *
 * A child is a pi `AgentSession` created inside the process that owns it: the
 * parent pi process for foreground children, the detached runner process for
 * background children. The factory is injectable so tests can script a child
 * without the real runtime; the default implementation wraps
 * `createAgentSession` from a pi package module.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { cleanupSessionResources, registerSessionResourceCleanup } from "@earendil-works/pi-ai";
import { CHILD_COMMAND_TOOL, createChildCommandRuntime } from "./child-commands.js";
import { supervisorChannelDir } from "./child-tool-plan.js";
import { installChildFastMode, installChildFastOptOut } from "./child-fast-mode.js";
import { pinChildCacheRetention } from "../../shared/child-cache-retention.js";
import { assertChildThinkingApplied } from "../../shared/child-strict-thinking.js";
import { splitKnownThinkingSuffix, THINKING_LEVELS } from "../../shared/model-info.js";
import { parseAcceptanceReport } from "./acceptance.js";
import { getAgentDir, PI_CODING_AGENT_PACKAGE_ROOT_ENV } from "../../shared/utils.js";
import { resolvePackageSubpath } from "../background/runner-aliases.js";
import { PI_CODING_AGENT_PACKAGE, resolveHostPiPackageRoot } from "./pi-spawn.js";
import { createRequiredChildExtensionIdentity } from "../../shared/required-child-extensions.js";
/**
 * Mirror pi's JSON event projection: `message_update` drops the partial message.
 * `tool_execution_update` drops `partialResult` too: it streams raw tool output before
 * any `tool_result` hook can redact it, while the finished result arrives redacted.
 */
export function projectChildSessionEventForJson(event) {
    if (event.type === "tool_execution_update") {
        const { partialResult: _partialResult, ...update } = event;
        return update;
    }
    if (event.type !== "message_update")
        return event;
    const assistantMessageEvent = event.assistantMessageEvent;
    if (!assistantMessageEvent || typeof assistantMessageEvent !== "object")
        return event;
    const { partial: _partial, ...delta } = assistantMessageEvent;
    return { type: "message_update", usage: event.message?.usage, assistantMessageEvent: delta };
}
export function childSessionHasQueuedMessages(session) {
    try {
        return session?.hasQueuedMessages?.() === true;
    }
    catch {
        return false;
    }
}
/** Registers the parent's providers this child did not claim itself and returns their ids. */
function inheritParentProviders(modelRuntime, parentProviders, claimedProviderIds, onError) {
    let providerIds;
    try {
        providerIds = parentProviders.getRegisteredProviderIds();
    }
    catch (error) {
        onError?.({ extensionPath: "<parent-providers>", event: "inherit_provider", error });
        throw new Error(`Failed to enumerate parent providers: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
    const inherited = new Set();
    for (const providerId of new Set(providerIds)) {
        if (claimedProviderIds.has(providerId))
            continue;
        try {
            const native = parentProviders.getRegisteredNativeProvider(providerId);
            const config = native ? undefined : parentProviders.getRegisteredProviderConfig(providerId);
            if (native)
                modelRuntime.registerNativeProvider(native);
            else if (config)
                modelRuntime.registerProvider(providerId, config);
            else
                throw new Error(`Parent provider '${providerId}' has no registered native provider or config.`);
            inherited.add(providerId);
        }
        catch (error) {
            onError?.({ extensionPath: `<parent-provider:${providerId}>`, event: "inherit_provider", error });
            throw new Error(`Failed to inherit parent provider '${providerId}': ${error instanceof Error ? error.message : String(error)}`, { cause: error });
        }
    }
    return inherited;
}
const CHILD_PROMPT_RUNTIME_EXTENSION_PATH = "<inline:pi-subagents:prompt-runtime>";
const CHILD_PROMPT_BOUNDARY_EXTENSION_PATH = "<inline:pi-subagents:prompt-boundary>";
/** Same class as UNICODE_SPACES in pi-coding-agent dist/utils/paths.js, which resolvePath(..., { normalizeUnicodeSpaces: true }) replaces with a space. */
const PI_UNICODE_SPACES = new RegExp("[\\u00A0\\u2000-\\u200A\\u202F\\u205F\\u3000]", "g");
/** The prompt runtime filters parent-only context before ambient extensions inspect
 *  the child prompt, and the boundary hook appends the child boundary after every
 *  extension has added its prompt sections. Every other extension keeps its order. */
function orderChildPromptHooks(result) {
    const runtime = result.extensions.filter(({ path }) => path === CHILD_PROMPT_RUNTIME_EXTENSION_PATH);
    const boundary = result.extensions.filter(({ path }) => path === CHILD_PROMPT_BOUNDARY_EXTENSION_PATH);
    const others = result.extensions.filter(({ path }) => path !== CHILD_PROMPT_RUNTIME_EXTENSION_PATH && path !== CHILD_PROMPT_BOUNDARY_EXTENSION_PATH);
    return { ...result, extensions: [...runtime, ...others, ...boundary] };
}
/** Ambient bash overrides keep their original backend and priority. */
function prioritizeChildCommandRuntime(result) {
    const index = result.extensions.findIndex(({ path }) => path === "<inline:pi-subagents:commands>");
    if (index < 0)
        return result;
    if (result.extensions.some((extension, otherIndex) => otherIndex !== index && extension.tools?.has("bash"))) {
        const extensions = result.extensions.filter((_, otherIndex) => otherIndex !== index);
        if (!extensions.some((extension) => extension.tools?.has(CHILD_COMMAND_TOOL))) {
            const commands = result.extensions[index];
            const registered = commands.tools.get(CHILD_COMMAND_TOOL);
            const reason = "Native command controls are unavailable with the active custom bash backend. Use that backend's own command controls.";
            extensions.push({ ...commands, tools: new Map([[CHILD_COMMAND_TOOL, { ...registered, definition: {
                                ...registered.definition, description: reason,
                                execute: async () => { throw new Error(reason); },
                            } }]]) });
        }
        return { ...result, extensions };
    }
    if (index === 0)
        return result;
    const extensions = [...result.extensions];
    const [commands] = extensions.splice(index, 1);
    extensions.unshift(commands);
    return { ...result, extensions };
}
/**
 * `dispose()` releases session resources only in the SDK's copy of pi-ai. Under Pi's bundled CLI, the host's
 * extensions register theirs in a different copy: the one this module imports. The observer is registered per
 * dispose because Pi reloads extensions without a module cache, so a module-level one would pile up on each reload.
 */
function disposeChildSession(session) {
    let released = false;
    const unregister = registerSessionResourceCleanup((sessionId) => { if (sessionId === session.sessionId)
        released = true; });
    try {
        session.dispose();
    }
    finally {
        unregister();
        if (!released)
            cleanupSessionResources(session.sessionId);
    }
}
/** One launch at a time from env application through `session_start`, so parallel launches never observe each other's `processEnv` while their extensions load and start. */
let loading = Promise.resolve();
/**
 * pi caches extension factories per process and clears that cache only when a
 * loader reloads a second time, so every child in one process would share each
 * extension's module state. Marking the child's loader as already loaded makes
 * its first `reload()` clear the cache, so the child gets its own instances the
 * way a separate process had them. The flag is a private field of pi's loader.
 */
function resetExtensionCacheOnReload(loader) {
    if (!("loaded" in loader))
        return false;
    loader.loaded = true;
    return true;
}
/** Applies `values` to `process.env` and returns a function that puts back the values they replaced. */
function applyProcessEnv(values) {
    if (!values)
        return () => { };
    const previous = Object.fromEntries(Object.keys(values).map((name) => [name, process.env[name]]));
    for (const [name, value] of Object.entries(values)) {
        if (value === undefined)
            delete process.env[name];
        else
            process.env[name] = value;
    }
    return () => applyProcessEnv(previous);
}
/**
 * Pi's built-in MCP extension registers server tools with the configured exposure, `codemode` by
 * default, which the child's `tools` allowlist cannot declare. Registering the selected names as
 * `direct` makes them model-declared and callable; `hidden` stays hidden. A name counts only when
 * the tool's raw identity, its `<server>/<tool>` label, matches the granting selector: Pi can give
 * the sanitized name of `srv/a.b` to `srv/a_b`. The selector's server part may be the configured
 * name or its `-`→`_` form, which Pi's namespace uses: Pi refuses two servers whose names differ
 * only in `-` and `_`, so both forms name the same server. Every other tool the extension registers becomes
 * `hidden`, so neither codemode nor `ctx.executeTool()` can call it, independent of the `tools`
 * allowlist. The `builtin` entry loads
 * through the explicit `builtin:mcp` path even with `noExtensions`, and `replaceable` lets an
 * ambient MCP extension that registers `/mcp` replace it, as in the parent.
 */
function selectedBuiltinMcpExtension(pi, selections, readinessTool) {
    // Pi 0.99 export; the pinned SDK types predate it.
    const createMcpExtension = pi.createMcpExtension;
    if (typeof createMcpExtension !== "function")
        throw new Error(`Selected built-in MCP tools (${selections.map(({ name }) => name).join(", ")}) need a Pi version with built-in MCP.`);
    const selectors = new Map(selections.map(({ name, selector }) => [name, selector]));
    const split = (value) => {
        const slash = value.indexOf("/");
        return { server: (slash === -1 ? value : value.slice(0, slash)).replace(/-/g, "_"), tool: slash === -1 ? undefined : value.slice(slash + 1) };
    };
    const granted = (tool) => {
        const selector = selectors.get(tool.name);
        if (selector === undefined || tool.exposure === "hidden" || tool.label === undefined)
            return false;
        const want = split(selector);
        const have = split(tool.label);
        return have.tool !== undefined && have.server === want.server && (want.tool === undefined || want.tool === have.tool);
    };
    const mcp = createMcpExtension();
    const startupNamespaces = [...new Set(selections.map(({ selector }) => `mcp__${split(selector).server}`))];
    let waitForTools;
    let checkingStartup = false;
    const factory = async (api) => {
        const toolCallHandlers = [];
        await mcp(new Proxy(api, {
            get(target, prop) {
                if (prop === "getAllTools")
                    return () => {
                        const tool = checkingStartup ? readinessTool() : undefined;
                        // Pi 1.10 codemode reports no reach. Give only the startup hook the selected
                        // namespaces; full tool names can make Pi wait for a server named in a tool suffix.
                        return tool ? [{ ...tool, reachesTools: () => startupNamespaces }] : target.getAllTools();
                    };
                if (prop === "registerTool") {
                    return (tool) => target.registerTool({ ...tool, exposure: granted(tool) ? "direct" : "hidden" });
                }
                if (prop === "on") {
                    return (event, handler) => {
                        if (event === "tool_call")
                            toolCallHandlers.push(handler);
                        return target.on(event, handler);
                    };
                }
                const value = Reflect.get(target, prop, target);
                return typeof value === "function" ? value.bind(target) : value;
            },
        }));
        api.on("session_start", (_event, ctx) => {
            waitForTools = async (signal) => {
                if (toolCallHandlers.length === 0)
                    throw new Error(`Selected built-in MCP tools (${selections.map(({ name }) => name).join(", ")}) need Pi 0.99.2 or later; earlier built-in MCP cannot report when its servers have connected.`);
                // Run only MCP's readiness hook, not a tool or script. Pi 1.0 recognizes its
                // own codemode schema; newer hosts use that tool's reachesTools metadata.
                const event = { type: "tool_call", toolCallId: "pi-subagents:mcp-startup", toolName: "codemode", input: { code: selections.map(({ name }) => `tools.${name}`).join(";\n") } };
                const context = new Proxy(ctx, { get: (target, prop, receiver) => prop === "signal" ? signal : Reflect.get(target, prop, receiver) });
                checkingStartup = true;
                try {
                    for (const handler of toolCallHandlers) {
                        if (signal.aborted)
                            return;
                        const result = await handler(event, context);
                        if (result?.block)
                            throw new Error(result.reason ?? "MCP startup readiness was blocked.");
                    }
                }
                finally {
                    checkingStartup = false;
                }
            };
        });
    };
    return { name: "mcp", factory, builtin: true, replaceable: true, async waitForTools(signal, loadError) {
            if (!waitForTools) {
                const error = loadError();
                throw new Error(`Pi's built-in MCP readiness hook did not start in the child session${error ? `: ${error}` : "."}`);
            }
            await waitForTools(signal);
        } };
}
/** The model whose `provider/id` is exactly `model`, with any thinking suffix, as Pi's resolver would report it. */
function findExactModel(models, model) {
    const byFullId = (fullId) => models.find((entry) => `${entry.provider}/${entry.id}` === fullId);
    const whole = byFullId(model);
    if (whole)
        return { model: whole, warning: undefined, error: undefined };
    const { baseModel, thinkingSuffix } = splitKnownThinkingSuffix(model);
    const thinkingLevel = THINKING_LEVELS.find((level) => `:${level}` === thinkingSuffix);
    const base = thinkingLevel ? byFullId(baseModel) : undefined;
    return base ? { model: base, thinkingLevel, warning: undefined, error: undefined } : undefined;
}
/** Verify the declaration and callable exposure after Pi finishes the selected connection attempts. */
function missingBuiltinMcpTools(session, names) {
    const active = new Set(session.getActiveToolNames());
    const direct = new Set(session.getAllTools().filter((tool) => tool.exposure === "direct").map(({ name }) => name));
    return names.filter((name) => !active.has(name) || !direct.has(name));
}
function flushQueuedProviderRegistrations(loader, modelRuntime, onError, isRequiredSource) {
    const claimedProviderIds = new Set();
    if (!("getExtensions" in loader) || typeof loader.getExtensions !== "function")
        return { claimedProviderIds, registered: false };
    const { runtime } = loader.getExtensions();
    let registered = false;
    for (const { name, config, extensionPath } of runtime.pendingProviderRegistrations ?? []) {
        claimedProviderIds.add(name);
        try {
            modelRuntime.registerProvider(name, config);
            registered = true;
        }
        catch (error) {
            onError?.({ extensionPath, event: "register_provider", error });
            if (isRequiredSource(extensionPath))
                throw new Error(`Required child extension provider registration failed for '${extensionPath}': ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    if (Array.isArray(runtime.pendingProviderRegistrations))
        runtime.pendingProviderRegistrations = [];
    for (const { provider, extensionPath } of runtime.pendingNativeProviderRegistrations ?? []) {
        claimedProviderIds.add(provider.id);
        try {
            modelRuntime.registerNativeProvider(provider);
            registered = true;
        }
        catch (error) {
            onError?.({ extensionPath, event: "register_provider", error });
            if (isRequiredSource(extensionPath))
                throw new Error(`Required child extension provider registration failed for '${extensionPath}': ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    if (Array.isArray(runtime.pendingNativeProviderRegistrations))
        runtime.pendingNativeProviderRegistrations = [];
    // Pi core flushes pendingVirtualModelRegistrations when a session binds extensions
    // (agent-session-services), but this factory resolves the requested model before that
    // binding, so an extension-registered virtual model never resolves for the child. The
    // structural cast keeps compiling against SDK versions that predate virtual models;
    // there the queue is absent and the loop is a no-op.
    const virtualModelRuntime = modelRuntime;
    const virtualModelQueue = runtime;
    const pendingVirtualModelRegistrations = virtualModelQueue.pendingVirtualModelRegistrations ?? [];
    for (const { definition, extensionPath } of pendingVirtualModelRegistrations) {
        if (typeof virtualModelRuntime.registerVirtualModel !== "function")
            break;
        try {
            virtualModelRuntime.registerVirtualModel(definition);
            registered = true;
        }
        catch (error) {
            onError?.({ extensionPath, event: "register_virtual_model", error });
            if (isRequiredSource(extensionPath))
                throw new Error(`Required child extension virtual model registration failed for '${extensionPath}': ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    if (Array.isArray(virtualModelQueue.pendingVirtualModelRegistrations))
        virtualModelQueue.pendingVirtualModelRegistrations = [];
    return { claimedProviderIds, registered };
}
/**
 * Load the host-owned pi-coding-agent module by absolute package entry so a
 * child cannot resolve an extension-owned copy. SDK and CLI root precedence is
 * shared through resolveHostPiPackageRoot. Once any root is selected, its manifest,
 * package identity, entry, and import must all succeed; the bare specifier is used
 * only when no root resolves.
 */
export async function loadHostPiCodingAgent() {
    const overrideRoot = process.env[PI_CODING_AGENT_PACKAGE_ROOT_ENV]?.trim() || undefined;
    const root = resolveHostPiPackageRoot();
    if (root) {
        const entry = fs.realpathSync(resolveHostPackageEntry(root, root === overrideRoot ? overrideRoot : undefined));
        return import(__rewriteRelativeImportExtension(pathToFileURL(entry).href));
    }
    return import(__rewriteRelativeImportExtension(PI_CODING_AGENT_PACKAGE));
}
function resolveHostPackageEntry(root, overrideRoot) {
    const packageJson = path.join(root, "package.json");
    const source = fs.readFileSync(packageJson, "utf8");
    let parsed;
    try {
        parsed = JSON.parse(source);
    }
    catch (error) {
        throw new Error(`invalid host SDK manifest at ${packageJson}: malformed JSON`, { cause: error });
    }
    if (!isUnknownRecord(parsed))
        throw new Error(`invalid host SDK manifest at ${packageJson}: expected a JSON object`);
    const pkg = parsed;
    if (pkg.name !== PI_CODING_AGENT_PACKAGE) {
        const source = overrideRoot !== undefined ? ` (${PI_CODING_AGENT_PACKAGE_ROOT_ENV} override)` : "";
        throw new Error(`refusing to load the host SDK from ${root}${source}: package.json name is "${String(pkg.name ?? "(none)")}", expected "${PI_CODING_AGENT_PACKAGE}"`);
    }
    const entry = resolvePackageSubpath(root, ".");
    if (!entry)
        throw new Error(`host SDK manifest at ${packageJson} has no resolvable root export`);
    return entry;
}
function isUnknownRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
/**
 * Default factory: detached/background sessions retain the existing shared
 * runtime; each parent-bound foreground launch gets an isolated runtime.
 */
export function createDefaultChildSessionFactory(options = {}) {
    const loadPiCodingAgent = options.loadPiCodingAgent ?? loadHostPiCodingAgent;
    const shutdownTimeoutMs = options.shutdownTimeoutMs ?? 5_000;
    let runtime;
    const live = new Map();
    /** Extension shutdowns still running for disposed children; `dispose()` waits for them. */
    const shutdowns = new Set();
    /** Launches still waiting for their MCP tools; `dispose()` ends the wait and waits for their shutdown. */
    const mcpWaits = new Map();
    let globalDisposals = 0;
    /** Per-parent disposal epochs: a child's launch aborts only when its own parent's scope (or the whole process) was disposed while it started. */
    const parentDisposals = new Map();
    const parentDisposalEpoch = (parent) => parentDisposals.get(parent) ?? 0;
    const sharedRuntime = async (pi) => {
        runtime ??= pi.ModelRuntime.create().catch((error) => {
            runtime = undefined;
            throw error;
        });
        return runtime;
    };
    const disposeMatching = async (matches) => {
        for (const [cancel, wait] of mcpWaits)
            if (matches(wait.parent))
                cancel.abort();
        const children = [...live.keys()].filter((child) => !child.detached && matches(live.get(child)));
        for (const child of children)
            child.shutDown = true;
        await Promise.allSettled(children.map((child) => child.abort()));
        for (const child of children) {
            try {
                void child.dispose();
            }
            catch { /* best effort */ }
        }
        await Promise.allSettled([
            ...shutdowns,
            ...[...mcpWaits.values()].filter((wait) => matches(wait.parent)).map((wait) => wait.ready),
        ]);
        if (live.size === 0)
            runtime = undefined;
    };
    return {
        async create(launch) {
            const globalDisposalsAtStart = globalDisposals;
            const parentEpochAtStart = parentDisposalEpoch(launch.parentSessionFile);
            const disposedSinceStart = () => globalDisposals !== globalDisposalsAtStart || parentDisposalEpoch(launch.parentSessionFile) !== parentEpochAtStart;
            const pi = await loadPiCodingAgent();
            const builtinMcpTools = launch.builtinMcpTools ?? [];
            let readinessTool;
            const builtinMcp = builtinMcpTools.length ? selectedBuiltinMcpExtension(pi, builtinMcpTools, () => readinessTool) : undefined;
            const modelRuntime = launch.parentProviderRegistry
                ? await pi.ModelRuntime.create()
                : await sharedRuntime(pi);
            const agentDir = getAgentDir();
            const commands = launch.runtime.runId && launch.runtime.agent && launch.runtime.childIndex !== undefined
                && launch.tools?.includes("bash") && launch.tools.includes(CHILD_COMMAND_TOOL)
                && !launch.excludeTools?.includes("bash") && !launch.excludeTools?.includes(CHILD_COMMAND_TOOL)
                && typeof pi.createBashTool === "function"
                ? createChildCommandRuntime(supervisorChannelDir(launch.runtime.runId, launch.runtime.agent, launch.runtime.childIndex)) : undefined;
            const settingsManager = pi.SettingsManager.create(launch.cwd, agentDir, { projectTrusted: launch.projectTrusted });
            // Foreground children share Pi's global theme with the parent, so reinitializing it
            // would overwrite the parent's active light/dark appearance. Detached runners have
            // no initialized theme and must initialize one for headless extension renderers.
            const themeKey = Symbol.for("@earendil-works/pi-coding-agent:theme");
            const themeInitialized = Boolean(globalThis[themeKey]);
            if (!themeInitialized && typeof pi.initTheme === "function")
                pi.initTheme(settingsManager.getTheme());
            // SDK sessions do not install Pi's CLI built-ins. Use the host's own
            // codemode factory only when this child can select it; older Pi hosts
            // without that factory retain the strict missing-tool diagnostic.
            const createCodemodeExtension = pi.createCodemodeExtension;
            const codemodeAllowed = !launch.runtime.capabilityCeiling?.denyExtensions &&
                (launch.tools === undefined || launch.tools.includes("codemode")) && !launch.excludeTools?.includes("codemode");
            const codemode = typeof createCodemodeExtension === "function" && (codemodeAllowed || builtinMcp)
                ? [{ name: "codemode", replaceable: true, factory: (api) => createCodemodeExtension()(new Proxy(api, {
                            get(target, prop) {
                                if (prop === "registerTool")
                                    return (tool) => {
                                        if (tool.name === "codemode")
                                            readinessTool = tool;
                                        target.registerTool(codemodeAllowed ? tool : { ...tool, exposure: "hidden" });
                                    };
                                const value = Reflect.get(target, prop, target);
                                return typeof value === "function" ? value.bind(target) : value;
                            },
                        })) }]
                : [];
            const requiredPaths = new Set((launch.requiredExtensions ?? []).map(({ path }) => path));
            const requiredExtensionIdentity = createRequiredChildExtensionIdentity(requiredPaths);
            const resolvedExtensionPaths = new Map();
            // Pi reports failures by source path, without resolvedPath. A source Pi never loaded is classified by the
            // file it names, after Pi's Unicode-space normalization. A required extension that failed under an
            // unmatched spelling is still rejected by the missing-identity check after loading.
            const isRequiredSource = (extensionPath) => requiredPaths.size > 0 && requiredExtensionIdentity(resolvedExtensionPaths.get(extensionPath) ?? extensionPath.replace(PI_UNICODE_SPACES, " ")) !== undefined;
            const loader = new pi.DefaultResourceLoader({
                cwd: launch.cwd,
                agentDir,
                settingsManager,
                noExtensions: !launch.ambientExtensions,
                noSkills: launch.noSkills,
                // Pi merges skills from extensions' resources_discover without checking noSkills.
                skillsOverride: launch.noSkills ? (base) => ({ ...base, skills: [] }) : undefined,
                noPromptTemplates: true,
                noThemes: true,
                noContextFiles: launch.noContextFiles,
                additionalExtensionPaths: builtinMcp ? [...launch.extensionPaths, "builtin:mcp"] : launch.extensionPaths,
                extensionFactories: [...launch.hooks, ...(commands ? [{ name: "pi-subagents:commands", factory: (api) => {
                                api.registerTool(commands.wrap(pi.createBashTool(launch.cwd, { commandPrefix: settingsManager.getShellCommandPrefix(), shellPath: settingsManager.getShellPath() })));
                                api.registerTool(commands.tool());
                            } }] : []), ...codemode, ...(builtinMcp ? [builtinMcp] : [])],
                extensionsOverride: (result) => orderChildPromptHooks(prioritizeChildCommandRuntime(result)),
                ...(launch.systemPrompt !== undefined ? { systemPrompt: launch.systemPrompt } : {}),
                // An empty list stops Pi from filling the slot with the operator's APPEND_SYSTEM.md (#2960).
                appendSystemPrompt: launch.appendSystemPrompt !== undefined ? [launch.appendSystemPrompt] : [],
            });
            // pi's own hosts emit `session_shutdown` before disposing a session so the
            // extensions loaded into it (ambient extensions included) release their
            // watchers, servers, and timers. Do the same, then dispose.
            const shutdownSession = async (session) => {
                try {
                    await commands?.shutdown();
                    const runner = session.extensionRunner;
                    if (runner.hasHandlers("session_shutdown")) {
                        // Ref'd so a detached runner with nothing else pending stays alive until the bound
                        // ends and still publishes its result; cleared as soon as the handlers finish.
                        let bound;
                        await Promise.race([runner.emit({ type: "session_shutdown", reason: "quit" }), new Promise((resolve) => { bound = setTimeout(resolve, shutdownTimeoutMs); })])
                            .finally(() => clearTimeout(bound));
                    }
                }
                catch (error) {
                    launch.onExtensionError?.({ extensionPath: "<session>", event: "session_shutdown", error });
                }
                finally {
                    disposeChildSession(session);
                }
            };
            let inheritedProviders = new Set();
            const openSession = async () => {
                if (!resetExtensionCacheOnReload(loader) && (launch.ambientExtensions || launch.extensionPaths.length))
                    launch.onExtensionError?.({ extensionPath: "<loader>", event: "load", error: new Error("pi's extension cache reset is unavailable; extensions loaded into this child share module state with other sessions in this process.") });
                await loader.reload();
                if (requiredPaths.size > 0)
                    for (const extension of loader.getExtensions().extensions)
                        resolvedExtensionPaths.set(extension.path, extension.resolvedPath);
                const loadErrors = requiredPaths.size > 0
                    ? loader.getExtensions().errors.filter(({ path }) => isRequiredSource(path)) : [];
                if (loadErrors.length > 0)
                    throw new Error(`Required child extension failed to load: ${loadErrors.map(({ path, error }) => `${path}: ${error}`).join("; ")}`);
                const queued = flushQueuedProviderRegistrations(loader, modelRuntime, launch.onExtensionError, isRequiredSource);
                if (requiredPaths.size > 0) {
                    const loadedIdentities = new Set(loader.getExtensions().extensions.map(({ resolvedPath }) => requiredExtensionIdentity(resolvedPath)));
                    const missing = [...requiredPaths].filter((extensionPath) => !loadedIdentities.has(requiredExtensionIdentity(extensionPath)));
                    if (missing.length)
                        throw new Error(`Required child extension failed to load: ${missing.join(", ")}`);
                }
                if (launch.parentProviderRegistry)
                    inheritedProviders = inheritParentProviders(modelRuntime, launch.parentProviderRegistry, queued.claimedProviderIds, launch.onExtensionError);
                if (queued.registered || inheritedProviders.size > 0) {
                    try {
                        await modelRuntime.refresh({ allowNetwork: false });
                    }
                    catch (error) {
                        launch.onExtensionError?.({ extensionPath: "<provider-refresh>", event: "refresh_providers", error });
                        throw new Error(`Failed to refresh child providers: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
                    }
                }
                const newSessionOptions = launch.parentSessionFile ? { parentSession: launch.parentSessionFile } : undefined;
                const newSessionFile = launch.storage.kind === "file" && !fs.existsSync(launch.storage.sessionFile);
                const sessionManager = launch.storage.kind === "file"
                    ? pi.SessionManager.open(launch.storage.sessionFile, undefined, launch.cwd)
                    : launch.storage.kind === "dir"
                        ? pi.SessionManager.create(launch.cwd, launch.storage.sessionDir, newSessionOptions)
                        : launch.storage.kind === "memory"
                            ? pi.SessionManager.inMemory(launch.cwd, newSessionOptions)
                            : pi.SessionManager.create(launch.cwd, undefined, newSessionOptions);
                // SessionManager.open takes no parent for a file it is about to create, so set it on the
                // header Pi writes with the first assistant message. Forked and resumed files keep theirs.
                const header = newSessionFile && launch.parentSessionFile ? sessionManager.getHeader() : null;
                if (header)
                    header.parentSession = launch.parentSessionFile;
                // `launch.model` is the exact `provider/id` the parent chose (its own model when inherited), so an exact
                // match keeps it. Pi's text resolver folds provider case, so a `models.json` provider `DeepSeek` next
                // to the built-in `deepseek` would otherwise resolve to another provider's model or fail as ambiguous.
                const exactModel = launch.model ? findExactModel(modelRuntime.getModels(), launch.model) : undefined;
                const resolvedModel = exactModel ?? (launch.model
                    ? pi.resolveCliModel({ cliModel: launch.model, modelRuntime })
                    : undefined);
                if (resolvedModel?.error)
                    throw new Error(resolvedModel.error);
                const { session } = await pi.createAgentSession({
                    cwd: launch.cwd,
                    agentDir,
                    modelRuntime,
                    ...(resolvedModel?.model ? { model: resolvedModel.model } : {}),
                    ...(resolvedModel?.thinkingLevel ? { thinkingLevel: resolvedModel.thinkingLevel } : {}),
                    ...(launch.tools ? { tools: launch.tools } : {}),
                    ...(launch.excludeTools?.length ? { excludeTools: launch.excludeTools } : {}),
                    resourceLoader: loader,
                    sessionManager,
                    settingsManager,
                    sessionStartEvent: { type: "session_start", reason: "startup" },
                });
                pinChildCacheRetention(session.agent);
                // Pi reports handler failures through onError instead of throwing, so required startup failures must be collected here.
                const requiredStartupErrors = [];
                let binding = true;
                try {
                    assertChildThinkingApplied({ requested: resolvedModel?.thinkingLevel, session });
                    if (launch.runtime.fast === true)
                        installChildFastMode(session, modelRuntime);
                    else if (launch.runtime.fast === false)
                        installChildFastOptOut(session);
                    await session.bindExtensions({
                        mode: "print",
                        onError: (error) => {
                            // Pi's unconnected-MCP-server report means the server's tools are outside this child's tool contract, which the child can run without.
                            if (binding && error.event !== "register_mcp_server" && isRequiredSource(error.extensionPath))
                                requiredStartupErrors.push(`${error.extensionPath} (${error.event}): ${error.error}`);
                            launch.onExtensionError?.({ extensionPath: error.extensionPath, event: error.event, error: error.error });
                        },
                    });
                }
                catch (error) {
                    disposeChildSession(session);
                    throw error;
                }
                finally {
                    binding = false;
                }
                if (requiredStartupErrors.length > 0) {
                    // Binding finished, so the other extensions' session_start handlers ran and may hold resources.
                    await shutdownSession(session);
                    throw new Error(`Required child extension failed during startup: ${requiredStartupErrors.join("; ")}`);
                }
                return session;
            };
            const open = async () => {
                const restoreEnv = applyProcessEnv(launch.processEnv);
                try {
                    return await openSession();
                }
                finally {
                    if (launch.restoreProcessEnv)
                        restoreEnv();
                }
            };
            const opened = loading.catch(() => { }).then(open);
            loading = opened;
            const session = await opened;
            let pending;
            const shutdown = () => shutdownSession(session);
            // Outside the launch lock: MCP servers connect after `session_start` without reading the per-launch env.
            if (builtinMcp) {
                const cancel = new AbortController();
                const signal = launch.signal ? AbortSignal.any([cancel.signal, launch.signal]) : cancel.signal;
                if (disposedSinceStart())
                    cancel.abort();
                const ready = (async () => {
                    try {
                        await builtinMcp.waitForTools(signal, () => loader.getExtensions().errors.find(({ path }) => path === "builtin:mcp")?.error);
                        if (disposedSinceStart())
                            throw new Error("The child session factory was disposed while the child waited for its MCP tools.");
                        if (signal.aborted)
                            throw new Error("The child launch was cancelled while waiting for its MCP tools.");
                        const missing = missingBuiltinMcpTools(session, builtinMcpTools.map(({ name }) => name));
                        if (missing.length)
                            throw new Error(`Selected built-in MCP tools did not register in the child session: ${missing.join(", ")}. The MCP server may have failed to connect, or the name belongs to a different tool than the selector names; check it with /mcp.`);
                    }
                    catch (error) {
                        await shutdown();
                        throw error;
                    }
                })();
                mcpWaits.set(cancel, { ready, parent: launch.parentSessionFile });
                try {
                    await ready;
                }
                finally {
                    mcpWaits.delete(cancel);
                }
            }
            let reportCompleted = false;
            const guidanceClosed = "Child completed its acceptance report; resume it for further guidance.";
            const assertAcceptsGuidance = () => { if (reportCompleted)
                throw new Error(guidanceClosed); };
            const rejectQueuedGuidance = () => { session.clearQueue(); throw new Error(guidanceClosed); };
            const child = {
                subscribe: (listener) => session.subscribe((event) => {
                    if (event.type === "message_end" && event.message.role === "assistant" && event.message.stopReason === "stop") {
                        const text = event.message.content.filter((part) => part.type === "text").map((part) => part.text).join("\n");
                        const report = parseAcceptanceReport(text);
                        if (report.report || report.malformed) {
                            reportCompleted = true;
                            session.clearQueue();
                            session.agent.steer = rejectQueuedGuidance;
                            session.agent.followUp = rejectQueuedGuidance;
                        }
                    }
                    listener(event);
                }),
                prompt: (text) => session.prompt(text),
                ...(commands ? { finishCommands: () => commands.finish() } : {}),
                steer: async (text) => { assertAcceptsGuidance(); await session.steer(text); },
                followUp: async (text) => { assertAcceptsGuidance(); await session.followUp(text); },
                abort: () => session.abort(),
                hasQueuedMessages: () => session.agent?.hasQueuedMessages?.() === true,
                dispose: () => {
                    if (!pending) {
                        live.delete(child);
                        const shutdownDone = shutdown();
                        pending = shutdownDone;
                        shutdowns.add(shutdownDone);
                        void shutdownDone.finally(() => shutdowns.delete(shutdownDone));
                    }
                    return pending;
                },
                get messages() { return session.messages; },
                get sessionFile() { return session.sessionFile; },
                get sessionId() { return session.sessionId; },
                get modelId() { return session.model ? `${session.model.provider}/${session.model.id}` : undefined; },
                get inheritedProvider() { return session.model && inheritedProviders.has(session.model.provider) ? session.model.provider : undefined; },
                get claimedProvider() { return session.model && !inheritedProviders.has(session.model.provider) && modelRuntime.getRegisteredProviderIds().includes(session.model.provider) ? session.model.provider : undefined; },
                get virtualModelId() { return session.model?.api === "pi-virtual" ? `${session.model.provider}/${session.model.id}` : undefined; },
                get contextWindow() { return session.model?.contextWindow; },
            };
            live.set(child, launch.parentSessionFile);
            return child;
        },
        async dispose() {
            globalDisposals += 1;
            await disposeMatching(() => true);
        },
        async disposeForParent(parentSessionFile) {
            parentDisposals.set(parentSessionFile, parentDisposalEpoch(parentSessionFile) + 1);
            await disposeMatching((parent) => parent === parentSessionFile);
        },
    };
}
let activeFactory;
let activeFactoryModule;
/** The process-wide factory foreground runs use unless a run passes its own. */
export function childSessionFactory() {
    activeFactory ??= createLazyPlacementFactory(createDefaultChildSessionFactory());
    return activeFactory;
}
function createLazyPlacementFactory(local) {
    let placed;
    const factory = async () => placed ??= (await import("./herdr-placed-run.js")).createPlacementAwareChildSessionFactory(local);
    return {
        async create(launch) { return launch.machine ? (await factory()).create(launch) : local.create(launch); },
        async dispose() { await (placed ?? local).dispose(); },
        async disposeForParent(parentSessionFile) { await (placed ?? local).disposeForParent(parentSessionFile); },
    };
}
/** Default factory including pane-native placement; detached runners use the same boundary. */
export function createPlacementChildSessionFactory(options = {}) {
    return createLazyPlacementFactory(createDefaultChildSessionFactory(options));
}
/**
 * Replace the process-wide factory. Tests install a scripted factory; passing
 * undefined restores the default on next use.
 */
export function setChildSessionFactory(factory) {
    activeFactory = factory;
}
/**
 * Module path the detached background runner imports its child session factory
 * from. Tests point it at a scripted factory; production launches leave it
 * unset and the runner creates real sessions from the installed pi package.
 */
export function childSessionFactoryModule() {
    return activeFactoryModule;
}
export function setChildSessionFactoryModule(modulePath) {
    activeFactoryModule = modulePath;
}
export async function disposeChildSessionsForParent(parentSessionFile) {
    await activeFactory?.disposeForParent(parentSessionFile);
}
