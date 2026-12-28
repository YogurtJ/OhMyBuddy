import {
  splitKnownThinkingSuffix
} from "./chunk-DSAIDTY3.js";

// src/shared/child-strict-thinking.ts
function assertChildThinkingApplied(input) {
  const { requested, session } = input;
  if (!requested || (input.env ?? process.env).PI_SUBAGENT_STRICT_THINKING !== "1" || session.thinkingLevel === requested) return;
  const model = session.model ? `${session.model.provider}/${session.model.id}` : "the child model";
  throw new Error(`Model '${model}' does not support thinking level '${requested}' (supported: ${session.getAvailableThinkingLevels().join(", ")}). PI_SUBAGENT_STRICT_THINKING is set, so the child was not started at '${session.thinkingLevel}' instead.`);
}
function assertPlacedChildThinkingApplied(input) {
  if (!input.model || (input.env ?? process.env).PI_SUBAGENT_STRICT_THINKING !== "1") return;
  const requested = splitKnownThinkingSuffix(input.model).thinkingSuffix.slice(1);
  if (!requested || input.applied === requested) return;
  const outcome = typeof input.applied === "string" ? `ran at thinking level '${input.applied}'` : "did not report its thinking level";
  throw new Error(`Remote Pi model '${input.model}' ${outcome}. PI_SUBAGENT_STRICT_THINKING is set, so the child was not started.`);
}

export {
  assertChildThinkingApplied,
  assertPlacedChildThinkingApplied
};
