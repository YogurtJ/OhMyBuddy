type TimerApi = {
    setTimeout(handler: () => void, delayMs: number): unknown;
    clearTimeout(handle: unknown): void;
};
export type CapacityResilientJsonWriterOptions = {
    /** It must be atomic for each target path. */
    write?: (filePath: string, payload: object) => void;
    /** Replaces `write` for deferred retries, so a timer tick can skip blocking lock waits. */
    retryWrite?: (filePath: string, payload: object) => void;
    /** Keep retry timers referenced by the event loop (needed by child runners). */
    keepAlive?: boolean;
    retryDelayMs?: number;
    timerApi?: TimerApi;
    onError?: (error: unknown, filePath: string) => void;
    onSuccess?: (filePath: string, payload: object) => void;
    /** Decides which failures keep the newest payload for retry. Default: storage-capacity errors. */
    shouldDefer?: (error: unknown, filePath: string) => boolean;
};
export type CapacityResilientJsonWriter = {
    write(filePath: string, payload: object, writeOperation?: (filePath: string, payload: object) => void): void;
    pendingCount(): number;
    dispose(): void;
};
/**
 * Defers storage-capacity failures (or those `shouldDefer` accepts), retaining the
 * newest payload per path. Initial/ordinary writes remain synchronous and preserve
 * their throwing contract; only deferred failures enter the guarded retry loop.
 */
export declare function createCapacityResilientJsonWriter(options?: CapacityResilientJsonWriterOptions): CapacityResilientJsonWriter;
export {};
