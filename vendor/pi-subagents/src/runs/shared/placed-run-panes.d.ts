import type { PlacementMachineReference } from "../../shared/types.ts";
import type { HerdrRunIdentity } from "./herdr-placed-run.ts";
import type { PlacementMachineAccess, PlacementPaneHost, PlacementSockets } from "./placement-host.ts";
/** A pane a placed run recorded (PlacedRunOwner.journal). */
export interface PlacedRunPaneRecord {
    file: string;
    identity: HerdrRunIdentity;
    machine: PlacementMachineReference;
    sourceRunId: string;
    /** The transcript the pane's Pi writes; every run that resumes it shares this file. */
    sessionFile?: string;
    state: string;
}
/** Which panes to find: those of a run, and those writing a transcript, whichever run opened them. */
interface PlacedRunPaneMatch {
    sourceRunId?: string;
    sessionFile?: string;
}
/**
 * The open panes of a run, or writing a transcript. Throws when the journal cannot be read, so a caller
 * guarding "one Pi per transcript" refuses instead of seeing no panes; a journal that does not exist yet has none.
 */
export declare function openPlacedRunPanes(match: PlacedRunPaneMatch, journalDir?: string): PlacedRunPaneRecord[];
type Host = PlacementPaneHost<PlacementSockets>;
/**
 * After a failed close, whether the host confirms the pane is gone (the user closed it). Rex's close already treats a
 * gone block as closed. Herdr: the session snapshot no longer lists the agent. Herdr Core: the terminal is no longer
 * live, or the server says it does not exist. Anything else, such as a lost connection, is not a confirmation.
 */
export declare function paneConfirmedGone(host: Host, connection: PlacementSockets, record: PlacedRunPaneRecord): Promise<boolean>;
/**
 * Close the still-open panes of a run, or those writing a transcript, keeping the session for a later resume.
 * A pane the user already closed counts as closed. Each closed pane is marked closed in its journal record.
 * Throws when the journal cannot be read.
 */
export declare function closePlacedRunPanes(match: PlacedRunPaneMatch, deps?: {
    journalDir?: string;
    hostFor?: (record: PlacedRunPaneRecord) => Promise<Host>;
    sshAccess?: PlacementMachineAccess;
    confirmGone?: typeof paneConfirmedGone;
}): Promise<{
    closed: number;
    failures: string[];
}>;
export {};
