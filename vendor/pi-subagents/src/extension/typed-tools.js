import { Type } from "typebox";
import { authorityConfirmTitle, managementActionAuthority } from "../policy/authority.js";
import { finalizeToolResult } from "./tool-result.js";
export const str = (description) => Type.Optional(Type.String(description ? { description } : {}));
export const strict = (properties) => Type.Object(properties, { additionalProperties: false });
export const errorResult = (text) => ({ content: [{ type: "text", text }], isError: true, details: { mode: "management", results: [] } });
/** `./` before a script path without a directory, so the executor reads it as a file, not a named workflow. */
export const scriptPath = (file) => /[\\/]/.test(file) ? file : `./${file}`;
/** Drops the fields a call left out. */
const defined = (fields) => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
/**
 * A codemode script has no reply to read a ```js block from and nobody to answer a confirm dialog,
 * and a foreground child would outlive the script. Returns the request a script may run, or why not.
 */
function scriptRequest(label, request, authorityPolicy) {
    if (request.workflow === true && request.workflowScript === undefined) {
        return `${label} reads a \`\`\`js block from the reply, which a codemode script has none of. Pass the script source as script, or a path as file.`;
    }
    const action = request.action?.trim();
    if (action) {
        const authority = managementActionAuthority(action, request.mode, authorityPolicy);
        return authority?.decision === "confirm"
            ? `${label} cannot run from a codemode script: authorityPolicy.${authority.authority} is "confirm", so it would wait for the user to confirm.`
            : request;
    }
    if (request.async === false) {
        return `${label} launches from a codemode script must be async: omit async or pass async:true. A foreground child would block the script until it finished, and be cancelled when the script ends.`;
    }
    return { ...request, async: true };
}
function toolLabel(name) {
    const words = name.split("_");
    return [words[0].charAt(0).toUpperCase() + words[0].slice(1), ...words.slice(1)].join(" ");
}
/** One request per id, one confirm for the whole list, and one reply line per id. */
async function runList(ids, request, call, runOne) {
    const { ctx, signal } = call;
    const action = request.action;
    const confirm = !call.nested && ctx.hasUI === true && managementActionAuthority(action, request.mode, call.authorityPolicy)?.decision === "confirm";
    if (confirm && !await ctx.ui.confirm(authorityConfirmTitle(action, ids), `Authority policy requires confirmation before '${action}'.`)) {
        return { content: [{ type: "text", text: `Action '${action}' canceled; authority was not granted.` }], details: { mode: "management", results: [] } };
    }
    // The list was confirmed once; the executor's own confirm for each id answers yes.
    const prompt = authorityConfirmTitle(action);
    const runCtx = confirm
        ? Object.create(ctx, { ui: { value: Object.assign(Object.create(ctx.ui), {
                    confirm: (...args) => args[0] === prompt ? Promise.resolve(true) : ctx.ui.confirm(...args),
                }) } })
        : ctx;
    const results = [];
    for (const id of ids)
        results.push(signal?.aborted ? errorResult(`${id}: skipped, the call was cancelled.`) : await runOne({ ...request, id }, runCtx));
    const lines = results.map((result, index) => {
        const text = result.content.map((part) => part.type === "text" ? part.text : "").join(" ").replace(/\s*\n\s*/g, " ").trim();
        return text.includes(ids[index]) ? text : `${ids[index]}: ${text}`;
    });
    return { content: [{ type: "text", text: lines.join("\n") }], ...(results.every((result) => result.isError) ? { isError: true } : {}), details: { mode: "management", results: [] } };
}
/** Registers the fronts; returns their names. */
export function registerFronts(pi, fronts, deps) {
    const names = new Set(fronts.map((front) => front.name));
    // Codemode runs a script's tool calls as nested calls of its own; they arrive with a parent call id.
    const nestedCallIds = new Set();
    pi.on("tool_call", (event) => {
        if (names.has(event.toolName) && event.parentToolCallId)
            nestedCallIds.add(event.toolCallId);
    });
    // A refused call depends only on its arguments, so sending it again gets the same refusal; a model
    // that keeps resending it loops until someone aborts (#3542). The same refusal for the very next
    // call ends the turn. Any tool call in between, another extension's too, starts the count again,
    // so each call remembers the top-level call that started before it.
    // Refusals from prepare are not counted: Pi reports them before execute and lets no such result end the turn.
    let lastRefusal;
    let previousCallId;
    const predecessors = new Map();
    pi.on("agent_start", () => { lastRefusal = undefined; });
    pi.on("tool_execution_start", (event) => {
        if (event.parentToolCallId !== undefined)
            return;
        if (names.has(event.toolName))
            predecessors.set(event.toolCallId, previousCallId);
        previousCallId = event.toolCallId;
    });
    pi.on("tool_execution_end", (event) => { predecessors.delete(event.toolCallId); });
    const repeated = (callId, name, args, text) => {
        const key = JSON.stringify([name, args, text]);
        const repeat = lastRefusal?.key === key && predecessors.get(callId) === lastRefusal.callId;
        lastRefusal = { callId, key };
        return repeat;
    };
    const { renderResult, renderCall } = deps;
    for (const front of fronts) {
        const { prepare } = front;
        const tool = {
            name: front.name,
            label: toolLabel(front.name),
            description: front.description,
            parameters: front.parameters,
            exposure: front.exposure,
            ...(front.namespace ? { namespace: front.namespace } : {}),
            ...(front.annotations ? { annotations: front.annotations } : {}),
            ...(front.outputSchema ? { outputSchema: front.outputSchema } : {}),
            ...(front.prepareLoadout ? { prepareLoadout: front.prepareLoadout } : {}),
            ...(prepare ? {
                prepareArguments: (args) => {
                    if (typeof args === "object" && args !== null && !Array.isArray(args))
                        prepare(args);
                    return args;
                },
            } : {}),
            async execute(toolCallId, rawParams, signal, onUpdate, ctx) {
                const nested = nestedCallIds.delete(toolCallId);
                const params = rawParams;
                const op = typeof params.op === "string" ? ` ${params.op}` : "";
                const label = `${front.name}${op}`;
                let request;
                let ids;
                try {
                    const { workflowScript, id, ...call } = front.call(params);
                    ids = Array.isArray(id) ? id : undefined;
                    request = deps.flatten(defined({ ...call, id: ids ? ids[0] : id }));
                    if (workflowScript !== undefined)
                        request = { ...request, workflowScript: workflowScript };
                }
                catch (error) {
                    const text = error instanceof Error ? error.message : String(error);
                    // Pi drops terminate on a codemode script's calls; the script sees the error and decides.
                    if (nested || !repeated(toolCallId, front.name, params, text))
                        return finalizeToolResult(errorResult(text));
                    return { ...errorResult(`${text}\nThis turn stopped: ${front.name} was refused the same call twice in a row, so nothing ran: ${JSON.stringify(params)}. Fix the call as the error says before calling again.`), terminate: true };
                }
                const runOne = async (one, runCtx = ctx) => {
                    try {
                        if (!nested)
                            return await deps.run(toolCallId, one, false, signal, onUpdate, runCtx);
                        const refused = front.scriptRefusal?.(params);
                        const allowed = refused ?? scriptRequest(label, one, deps.authorityPolicy);
                        if (typeof allowed === "string")
                            return errorResult(allowed);
                        if (signal?.aborted)
                            return errorResult(`${label} call was cancelled before it started; nothing ran.`);
                        return await deps.run(toolCallId, allowed, true, signal, onUpdate, ctx);
                    }
                    catch (error) {
                        return errorResult(error instanceof Error ? error.message : String(error));
                    }
                };
                let result = ids
                    ? await runList(ids, request, { nested, signal, ctx, authorityPolicy: deps.authorityPolicy }, runOne)
                    : await runOne(request);
                const facts = result.isError ? front.errorFacts?.(result) ?? [] : deps.facts?.(front.name, request, result, ctx) ?? [];
                if (facts.length)
                    result = { ...result, content: [...result.content, ...facts.map((text) => ({ type: "text", text }))] };
                if (front.structured && !result.isError)
                    result = { ...result, structuredContent: front.structured(result) };
                return finalizeToolResult(result);
            },
            ...(renderResult ? { renderResult: (...args) => renderResult(front.name, ...args) } : {}),
            ...(renderCall ? { renderCall: (args, theme) => renderCall(front.name, args, theme) } : {}),
        };
        pi.registerTool(tool);
    }
    return [...names];
}
