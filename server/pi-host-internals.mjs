// Pi internals used by SDK hosts. Keep imports lazy so inspecting saved MCP
// settings never initializes extensions, the theme, networking or RPC output.
import { readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import reviewed from './pi-reviewed-host.js';

const packageName = '@earendil-works/pi-coding-agent';
export const hostRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../node_modules', packageName);
const metadata = JSON.parse(readFileSync(path.join(hostRoot, 'package.json'), 'utf8'));
if (metadata.name !== packageName || metadata.version !== reviewed.REVIEWED_PI_VERSION) {
    throw new Error(`Pi internal APIs require the reviewed ${packageName} ${reviewed.REVIEWED_PI_VERSION} host package`);
}
// Stream registration and RPC output depend on the SDK and adapter sharing
// module identity. Never fall back to another installation in a parent folder.
const sdkEntry = fileURLToPath(import.meta.resolve(packageName));
if (realpathSync(sdkEntry) !== realpathSync(path.join(hostRoot, 'dist/index.js'))) {
    throw new Error('Pi SDK entry does not match the reviewed host installation');
}

// Only the named loaders below select files. Return just the reviewed exports.
function functions(file, ...names) {
    return async () => {
        const module = await import(pathToFileURL(path.join(hostRoot, file)).href);
        const api = {};
        for (const name of names) {
            if (typeof module[name] !== 'function') throw new Error(`Pi ${metadata.version} missing function ${file}#${name}`);
            api[name] = module[name];
        }
        return api;
    };
}

// Buddy's synchronous approval hook must check the exact spellings used by Pi.
const requireHost = createRequire(import.meta.url);
export function loadFilePaths() {
    const { resolveToCwd, readCandidates } = requireHost(path.join(hostRoot, 'dist/core/tools/path-utils.js'));
    if (typeof resolveToCwd !== 'function' || typeof readCandidates !== 'function') throw Error('Pi file path helpers unavailable');
    return { resolveToCwd, readCandidates };
}

export const loadHttpDispatcher = functions('dist/core/http-dispatcher.js', 'applyHttpProxySettings', 'configureHttpDispatcher');
export const loadOutputGuard = functions('dist/core/output-guard.js', 'writeRawStdout');
export const loadRuntimeStream = functions('dist/core/agent-session.js', 'markRuntimeStreamFunction');
export const loadModelResolver = functions('dist/core/model-resolver.js', 'findInitialModel');
export const loadMcpServers = functions('dist/core/mcp-servers.js', 'validateMcpServerConfig', 'createToolNameMatcher');
export const loadMcpConfig = functions('dist/extensions/mcp/config.js', 'loadMcpConfig');
export const loadToolModifiers = functions('dist/core/settings-manager.js', 'applyToolModifiers');
export const loadTheme = functions('dist/modes/interactive/theme/theme.js', 'setThemeJsonValidator');
export const loadThemeSchema = functions('dist/modes/interactive/theme/theme-schema.js', 'validateThemeJson');

export async function loadBuiltinExtensions() {
    const { builtInExtensions } = await import(pathToFileURL(path.join(hostRoot, 'dist/extensions/index.js')).href);
    if (!Array.isArray(builtInExtensions)) throw new Error(`Pi ${metadata.version} missing builtInExtensions`);
    return builtInExtensions;
}
