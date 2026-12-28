import { declarationsEqual, getCurrentSystemMessage, toToolDeclaration } from "@earendil-works/pi-ai";
const pinsByApi = new WeakMap();
/**
 * A recorded description without the text a host appends to each declared tool, such as Pi's
 * codemode note on script-callable tools. The host decorates whatever is registered, so reusing a
 * decorated description would add the note again on every session start (#2889). Drops a repeated
 * trailing paragraph, then a trailing paragraph added after the current description.
 */
function undecorated(recorded, current) {
    const paragraphs = recorded.split("\n\n");
    while (paragraphs.length > 1 && paragraphs.at(-1) === paragraphs.at(-2))
        paragraphs.pop();
    const stripped = paragraphs.join("\n\n");
    return stripped.startsWith(`${current}\n\n`) ? current : stripped;
}
function pinnedDefinition(tool, declared) {
    const { constrainedSampling, ...rest } = tool;
    // An unchanged declaration keeps the registered schema object rather than its JSON copy.
    const recorded = declared ? { ...declared, description: undecorated(declared.description, rest.description) } : undefined;
    const declaration = recorded && !declarationsEqual(recorded, tool) ? recorded : undefined;
    const definition = { ...rest, description: declaration?.description ?? rest.description, parameters: declaration?.parameters ?? rest.parameters };
    const sampling = declaration ? declaration.constrainedSampling : constrainedSampling;
    if (sampling !== undefined)
        definition.constrainedSampling = sampling;
    return definition;
}
function register(pi, pins, name) {
    const definition = pinnedDefinition(pins.current.get(name), pins.declared.get(name));
    const key = JSON.stringify(toToolDeclaration(definition));
    if (pins.registered.get(name) === key)
        return;
    pins.registered.set(name, key);
    pi.registerTool(definition);
}
function recordedSystemMessage(ctx) {
    // SAFETY: Pi's session manager exposes buildSessionContext, but its read-only extension type omits it.
    const sessionManager = ctx?.sessionManager;
    // A host without a readable transcript, such as a test double, declares nothing to keep.
    if (typeof sessionManager?.buildSessionContext !== "function")
        return undefined;
    return getCurrentSystemMessage(sessionManager.buildSessionContext().messages);
}
function pinsFor(pi) {
    const existing = pinsByApi.get(pi);
    if (existing)
        return existing;
    const pins = { current: new Map(), declared: new Map(), registered: new Map(), pinned: true };
    pinsByApi.set(pi, pins);
    // Pi restores the transcript's active tools before both events, so handler order does not matter.
    const refresh = (ctx) => {
        const system = pins.pinned ? recordedSystemMessage(ctx) : undefined;
        pins.declared = new Map((system?.toolsAdded ?? []).map((declaration) => [declaration.name, declaration]));
        for (const name of pins.current.keys())
            register(pi, pins, name);
    };
    pi.on("session_start", (_event, ctx) => refresh(ctx));
    pi.on("session_tree", (_event, ctx) => refresh(ctx));
    return pins;
}
/**
 * Register a pi-subagents tool so a session keeps the definition its transcript already declared.
 * Only a session that never declared the tool gets this definition.
 */
export function registerPinnedTool(pi, tool) {
    const pins = pinsFor(pi);
    // SAFETY: Pinning reads only model-facing fields and re-registers every runtime field unchanged.
    pins.current.set(tool.name, tool);
    pins.registered.delete(tool.name);
    register(pi, pins, tool.name);
}
/**
 * Choose whether this session keeps the pi-subagents definitions its transcript declared (the
 * default) or gets the current ones. Call before registering any pinned tool.
 */
export function setDeclarationPinning(pi, pinned) {
    pinsFor(pi).pinned = pinned;
}
