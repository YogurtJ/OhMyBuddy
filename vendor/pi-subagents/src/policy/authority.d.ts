export declare const AUTHORITY_ACTIONS: readonly ["discardWorktree", "destructiveCleanup", "spawnBudgetGrant", "scheduleCreate", "stopRun", "steerRun", "inspectorOpen", "projectOpen"];
export type AuthorityAction = typeof AUTHORITY_ACTIONS[number];
export type AuthorityDecision = "auto" | "confirm" | "forbid";
export type AuthorityPolicyConfig = Partial<Record<AuthorityAction, AuthorityDecision>>;
export declare function resolveAuthorityDecision(input: {
    action: AuthorityAction;
    policy?: AuthorityPolicyConfig;
}): AuthorityDecision;
export declare function authorityConfirmTitle(action: string, targets?: readonly string[]): string;
/** The authority a `subagent` management action needs and its decision; `worktree.cleanup` needs one only with mode "apply". */
export declare function managementActionAuthority(action: string, mode: unknown, policy: AuthorityPolicyConfig | undefined): {
    authority: AuthorityAction;
    decision: AuthorityDecision;
} | undefined;
export declare function validateAuthorityPolicy(value: unknown, label?: string): AuthorityPolicyConfig | undefined;
