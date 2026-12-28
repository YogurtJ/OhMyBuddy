import { waitForSubagents } from "./subagent-wait.js";
import { finalizeToolResult } from "../../extension/tool-result.js";
export function createWaitExecute(pi, state, subscriptions, child, hasPendingSupervisorRequest) {
    // Messages typed while the agent is busy (steer or follow-up) end open waits so they reach the model.
    const userInputWaits = new Set();
    const usageDelivered = new Map();
    pi.on("input", (event) => {
        if (event.source === "extension" || !event.streamingBehavior)
            return;
        for (const controller of userInputWaits)
            controller.abort();
    });
    return async (params, signal, onUpdate, ctx) => {
        const userInput = new AbortController();
        userInputWaits.add(userInput);
        try {
            return finalizeToolResult(await waitForSubagents(params, signal, {
                state,
                nestedRootRunId: child?.nestedRootRunId,
                events: pi.events,
                hasPendingSupervisorRequest,
                userInputSignal: userInput.signal,
                usageDelivered,
                // SAFETY: Pi 1.10 adds appendUsage to ExtensionAPI; the 1.2 dev types lack it, so it stays optional.
                usageRecorder: pi,
                onUpdate,
                ...(subscriptions && ctx?.hasUI ? { subscribe: (input) => subscriptions.arm(input) } : {}),
            }));
        }
        finally {
            userInputWaits.delete(userInput);
        }
    };
}
