// Pi 1.5 keeps runtime-owned stream identity in a WeakMap for summary auth.
// This internal export is intentionally guarded by the reviewed host version.
import { loadRuntimeStream } from './pi-host-internals.mjs';

const { markRuntimeStreamFunction } = await loadRuntimeStream();

// Call only for sessions created by the native SDK factory: their original
// stream already resolves credentials through this same ModelRuntime.
export function markManagedRuntimeStream(session, stream) {
    if (!session.modelRuntime || typeof stream !== 'function') throw new Error('Managed runtime stream is unavailable');
    markRuntimeStreamFunction(stream, session.modelRuntime);
}
