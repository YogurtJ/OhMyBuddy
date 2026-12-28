import type { HerdrCoreMachineReference, PlacementMachineReference } from "../../shared/types.ts";
import { type HerdrRpcClient } from "./herdr-connection.ts";
import type { HerdrRunIdentity } from "./herdr-placed-run.ts";
import { PlacedRunOwner } from "./placed-run-owner.ts";
import type { PlacementEvidenceProof, PlacementMachineAccess, PlacementOwnedPane, PlacementOwnedRun, PlacementPromptOptions, PlacementReconnectCheck, PlacementRunState, PlacementSockets } from "./placement-host.ts";
interface HcTerminal {
    address?: string;
    parent?: string | null;
    state?: string;
    status?: {
        state?: string;
    } | null;
    labels?: Record<string, string>;
}
export interface HerdrCoreConnection extends PlacementSockets {
    client: HerdrRpcClient & Required<Pick<HerdrRpcClient, "subscribeParams">>;
    parentTerminal: string;
    /** Commands on a remote Herdr Core machine, over SSH; unset for `local`. */
    access?: PlacementMachineAccess;
    close(): Promise<void>;
}
export interface HerdrCoreCandidate {
    terminals: HcTerminal[];
}
export declare function reconcileHerdrCoreRun(identity: HerdrRunIdentity, candidate: HerdrCoreCandidate, proveEvidence: () => PlacementEvidenceProof): PlacementReconnectCheck;
declare function eventTerminal(event: unknown): {
    terminalId: unknown;
    paneId: unknown;
    state: PlacementRunState;
} | undefined;
export declare const herdrCoreHost: {
    connect(machine: PlacementMachineReference): Promise<HerdrCoreConnection>;
    sessionOf(): null;
    launch(connection: HerdrCoreConnection, machine: PlacementMachineReference, runId: string, _runtimeDir: string, request: import("./placement-host.ts").PlacementLaunchRequest, onTerminal: (owned: PlacementOwnedPane) => Promise<void>): Promise<{
        owned: {
            workspaceId: string;
            tabId: string;
            paneId: string;
        };
        terminalId: string;
    }>;
    prompt(connection: HerdrCoreConnection, identity: HerdrRunIdentity, text: string, options?: PlacementPromptOptions): Promise<void>;
    subscribe(connection: HerdrCoreConnection, terminalId: string, listener: (event: unknown) => void, onDisconnect: (error: Error) => void): Promise<() => void>;
    paneEvent: typeof eventTerminal;
    panes(connection: HerdrCoreConnection, identity: HerdrRunIdentity): Promise<{
        terminals: HcTerminal[];
    }>;
    reconcile: typeof reconcileHerdrCoreRun;
    closeOwnedPane(connection: HerdrCoreConnection, owned: PlacementOwnedPane, run: PlacementOwnedRun): Promise<void>;
};
export declare class HerdrCorePlacedRunOwner extends PlacedRunOwner<HerdrCoreConnection, HerdrCoreMachineReference> {
    private constructor();
    cleanup(): Promise<void>;
    /** A remote owner's machine carries the physical cwd found over SSH, as for a Rex SSH host; `sshAccess` is a test seam. */
    static create(machine: HerdrCoreMachineReference, runId: string, options?: {
        sshAccess?: PlacementMachineAccess;
    }): Promise<HerdrCorePlacedRunOwner>;
}
export {};
