import type { Message } from "@earendil-works/pi-ai";
/** Pi reports an unknown tool as a failed toolResult. It is not a retryable provider error. */
export declare function unavailableToolName(message: Message): string | undefined;
/**
 * Feed every message of a child's turn loop. Returns the stop error once `UNAVAILABLE_TOOL_LIMIT` turns in a row
 * got only unavailable-tool results.
 */
export declare function unavailableToolStreak(): (message: Message) => string | undefined;
