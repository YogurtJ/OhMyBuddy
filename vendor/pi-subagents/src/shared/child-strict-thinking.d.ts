export declare function assertChildThinkingApplied(input: {
    requested: string | undefined;
    session: {
        readonly thinkingLevel: string;
        readonly model?: {
            provider: string;
            id: string;
        };
        getAvailableThinkingLevels(): readonly string[];
    };
    env?: NodeJS.ProcessEnv;
}): void;
export declare function assertPlacedChildThinkingApplied(input: {
    model: string | undefined;
    applied: unknown;
    env?: NodeJS.ProcessEnv;
}): void;
