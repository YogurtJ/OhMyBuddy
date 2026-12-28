import type { HerdrMachineReference } from "../../shared/types.ts";
import type { PlacementCommandResult, PlacementMachineAccess } from "./placement-host.ts";
export declare const HERDR_REMOTE_PATH = "$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin";
export declare const HERDR_SSH_BASE: readonly ["-T", "-o", "BatchMode=yes", "-o", "NumberOfPasswordPrompts=0", "-o", "StrictHostKeyChecking=yes", "-o", "ConnectTimeout=10", "-o", "ConnectionAttempts=1", "-o", "ForwardAgent=no", "-o", "ExitOnForwardFailure=yes", "-o", "ServerAliveInterval=15", "-o", "ServerAliveCountMax=4", "-o", "SendEnv=-*", "-o", "SetEnv=PI_SUBAGENTS_SSH_GUARD="];
export declare function hardenedSshEnv(source?: NodeJS.ProcessEnv): NodeJS.ProcessEnv;
export declare function herdrSshArgs(source?: NodeJS.ProcessEnv): string[];
export interface HerdrEndpoint {
    socket: string;
    session: string | null;
    version: string;
    protocol: number;
    compatible: boolean;
    running: boolean;
}
export interface HerdrRpcClient {
    call<T>(method: string, params?: Record<string, unknown>, timeoutMs?: number): Promise<T>;
    subscribe(subscriptions: unknown[], listener: (event: unknown) => void, onDisconnect?: (error: Error) => void): Promise<() => void>;
    subscribeParams?(params: Record<string, unknown>, listener: (event: unknown) => void, onDisconnect?: (error: Error) => void, acceptsResult?: (result: unknown) => boolean): Promise<() => void>;
}
export declare class HerdrRpcError extends Error {
    readonly code?: string;
    readonly requestId: string;
    constructor(message: string, requestId: string, code?: string);
}
export declare class HerdrTransportError extends Error {
    constructor(message: string, options?: ErrorOptions);
}
export interface HerdrForwardedConnection {
    endpoint: HerdrEndpoint;
    socketPath: string;
    client: HerdrRpcClient;
    forwardRemoteSocket(remotePath: string, name: string): Promise<{
        socketPath: string;
        close(): Promise<void>;
    }>;
    close(): Promise<void>;
}
type SshTarget = Pick<HerdrMachineReference, "target">;
export declare function decodeHerdrJsonLine(line: Buffer): unknown;
export declare function shellQuoteRemote(value: string): string;
export declare function shellScriptCommand(script: string, args?: string[]): string;
export declare function remoteShellCommand(script: string, args?: string[]): string;
/**
 * Points herdr at a recorded local server only: the calling process's own pane selectors (a background runner started from
 * another pane) never choose it. A named session's server reports its name only when HERDR_SESSION says it (herdr 0.9.5).
 */
export declare function herdrLocalEnv(socket: string, session: string | null | undefined, source: NodeJS.ProcessEnv): NodeJS.ProcessEnv;
export declare function runHerdrRemoteCommand(machine: SshTarget, command: string, options?: {
    sshBin?: string;
    env?: NodeJS.ProcessEnv;
    timeout?: number;
    maxBuffer?: number;
}): import("child_process").SpawnSyncReturns<string>;
export declare function runHerdrRemoteCommandAsync(machine: SshTarget, command: string, options?: {
    sshBin?: string;
    env?: NodeJS.ProcessEnv;
    timeout?: number;
    maxBuffer?: number;
}): Promise<PlacementCommandResult>;
/** Spawns one process with bounded output and a SIGTERM-then-SIGKILL timeout; never rejects. */
export declare function runBoundedCommand(file: string, args: string[], options: {
    env: NodeJS.ProcessEnv;
    timeout?: number;
    maxBuffer?: number;
}): Promise<PlacementCommandResult>;
export declare function parseHerdrEndpoint(value: string, expectedSession?: string): HerdrEndpoint;
export declare function discoverHerdrEndpoint(machine: HerdrMachineReference, options?: {
    sshBin?: string;
    env?: NodeJS.ProcessEnv;
}): Promise<HerdrEndpoint>;
export declare class SocketRpcClient implements HerdrRpcClient {
    #private;
    constructor(socketPath: string, subscriptionAckTimeoutMs?: number);
    call<T>(method: string, params?: Record<string, unknown>, timeoutMs?: number): Promise<T>;
    subscribe(subscriptions: unknown[], listener: (event: unknown) => void, onDisconnect?: (error: Error) => void): Promise<() => void>;
    subscribeParams(params: Record<string, unknown>, listener: (event: unknown) => void, onDisconnect?: (error: Error) => void, acceptsResult?: (result: unknown) => boolean): Promise<() => void>;
}
/** SSH machine access: hardened ssh commands and StreamLocal forwards that share one private local directory per socket scope. */
export declare function sshMachineAccess(machine: SshTarget, options?: {
    sshBin?: string;
    env?: NodeJS.ProcessEnv;
}): PlacementMachineAccess;
export declare function connectHerdrMachine(machine: HerdrMachineReference, options?: {
    sshBin?: string;
    env?: NodeJS.ProcessEnv;
}): Promise<HerdrForwardedConnection>;
export {};
