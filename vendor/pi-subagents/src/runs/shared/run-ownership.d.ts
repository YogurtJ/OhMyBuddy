/** The sessions whose runs sessionId owns: itself and the sessions this process replaced on the way to it. */
export declare function ownerSessionIds(sessionId: string): ReadonlySet<string | undefined>;
export declare function ownsRun(currentSessionId: string | null | undefined, runSessionId: string | undefined): boolean;
/**
 * Like ownsRun, but a replaced session's run started after this process replaced it is not inherited:
 * another Pi process has that session open again and launched it. A run launched in this process
 * was launched before the switch, even when its runner recorded a later start.
 */
export declare function ownsRunStartedBeforeReplacement(currentSessionId: string | null | undefined, run: {
    sessionId?: string;
    startedAt?: number;
    completionOwnerId?: string;
} | null | undefined): boolean;
