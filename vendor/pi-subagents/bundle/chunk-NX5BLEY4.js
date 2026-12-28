// src/shared/completion-owner.ts
import { randomUUID } from "node:crypto";
var COMPLETION_OWNER_KEY = /* @__PURE__ */ Symbol.for("pi-subagents.completion-owner-id");
var OWNING_SESSION_COMPLETION_OWNER = "owning-session";
function currentCompletionOwnerId() {
  const runtime = globalThis;
  runtime[COMPLETION_OWNER_KEY] ??= randomUUID();
  return runtime[COMPLETION_OWNER_KEY];
}

export {
  OWNING_SESSION_COMPLETION_OWNER,
  currentCompletionOwnerId
};
