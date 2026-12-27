/** The nine tools a session uses to launch and manage child agents. */
const CORE_TOOL_NAMES = ["subagent", "subagent_agents", "subagent_status", "subagent_steer", "subagent_resume", "subagent_stop", "subagent_wait", "subagent_reply", "subagent_workflow"];
export const SUBAGENT_TOOL_NAMES = new Set(CORE_TOOL_NAMES);
export function isSubagentToolName(name) {
    return typeof name === "string" && SUBAGENT_TOOL_NAMES.has(name);
}
/** A field the model fills in itself, written as shorthand: `{message}`. */
export const FILL_IN = Symbol("fill-in");
/** The one written shape of a tool call in any text: `subagent_status({id:"a1b2c3d4"})`. Undefined fields are left out. */
export function toolCall(name, fields = {}) {
    const parts = Object.entries(fields).flatMap(([key, value]) => {
        if (value === undefined)
            return [];
        return [value === FILL_IN ? key : `${key}:${JSON.stringify(value)}`];
    });
    return `${name}({${parts.join(", ")}})`;
}
