import {
  DEFAULT_WATCHDOG_CONFIG,
  MainWatchdogRuntime,
  SCRIPT_ONLY_HINT_END,
  WAIT_FRONT,
  WATCHDOG_DIFF_TOOL_NAME,
  captureWatchdogDiffBaseline,
  childSupervisorMetadata,
  createMainWatchdogReview,
  createWaitExecute,
  createWatchdogDiffTool,
  createWatchdogWarningMessage,
  drainOutstandingWork,
  evaluateChildToolDiagnostic,
  formatWatchdogCwdSection,
  registerFronts,
  resolveCurrentSessionId,
  resolveWatchdogReviewModel,
  scriptOnlyTools,
  startWatchdogDiffBaselineCapture
} from "./chunk-K7FTJSHC.js";
import {
  agentStreamOptions,
  opencodeSessionHeaders
} from "./chunk-CXKZJ4QU.js";
import {
  registerNativeSupervisorClient
} from "./chunk-RH4LRWPL.js";
import {
  MODEL_ONLY_TOOL
} from "./chunk-VFKOMH6L.js";
import {
  inheritedNestedRouteOf
} from "./chunk-33FWTT2Z.js";
import {
  CHILD_WATCHDOG_STATUS_EVENT,
  SUBAGENT_WATCHDOG_WARNING_TYPE,
  appendPermissionAudit,
  decodeChildWatchdogConfig,
  getAgentDir,
  permissionArgsPreview,
  permissionDecision,
  shouldBlockToolForBudget,
  toolBudgetBlockedMessage,
  toolBudgetSoftNudge,
  validateAcceptanceReport
} from "./chunk-DSAIDTY3.js";
import {
  INTERCOM_SESSION_IDENTITY_EVENT,
  assertJsonSchemaObject
} from "./chunk-HKXOT7CK.js";
import {
  isSubagentToolName
} from "./chunk-N7WTKJ33.js";

// src/runs/shared/structured-output.ts
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { Compile } from "typebox/compile";
var MISSING_STRUCTURED_OUTPUT_CALL_ERROR = "Missing structured_output call; this step has outputSchema and must finish by calling structured_output.";
var STRUCTURED_OUTPUT_FOLLOW_UP = "You ended without calling `structured_output`. Call it now with your result. Do not repeat the work.";
var MISSING_STRUCTURED_ACCEPTANCE_REPORT_ERROR = 'Missing acceptanceReport in structured_output call; acceptance.report is "on".';
var STRUCTURED_OUTPUT_REJECTION_ERROR = "structured_output was invoked but no valid output was captured.";
var INVALID_STRUCTURED_OUTPUT_SCHEMA_ERROR = "Structured output invocation was rejected: invalid outputSchema.";
var MAX_STRUCTURED_OUTPUT_REJECTION_ERROR_BYTES = 4096;
var MAX_LISTED_ALLOWED_VALUES = 20;
function utf8Prefix(value, maxBytes) {
  if (Buffer.byteLength(value, "utf8") <= maxBytes) return value;
  const suffix = "...";
  const contentLimit = maxBytes - Buffer.byteLength(suffix, "utf8");
  let bytes = 0;
  let result = "";
  for (const character of value) {
    const characterBytes = Buffer.byteLength(character, "utf8");
    if (bytes + characterBytes > contentLimit) break;
    result += character;
    bytes += characterBytes;
  }
  return result + suffix;
}
function messageText(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.filter((part) => Boolean(part) && typeof part === "object" && part.type === "text" && typeof part.text === "string").map((part) => part.text).join("\n");
}
function sanitizeStructuredOutputRejection(text) {
  const withoutControls = text.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
  if (/invalid outputSchema(?:\s*:|$)/i.test(withoutControls)) return INVALID_STRUCTURED_OUTPUT_SCHEMA_ERROR;
  const validationMarker = "Structured output validation failed:";
  const markerIndex = withoutControls.indexOf(validationMarker);
  const diagnostic = markerIndex >= 0 ? withoutControls.slice(markerIndex) : withoutControls;
  const lines = diagnostic.split(/\r?\n/).filter((line) => {
    const trimmed = line.trim();
    return trimmed.length > 0 && !/^at\s/.test(trimmed) && !/^(?:arguments?|parameters?|submitted value|input|outputSchema|schema|stack)\s*:/i.test(trimmed);
  });
  const sanitized = lines.join("\n").replace(/\b(received|actual|got)(?:\s+value)?\s*[:=]\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\{[^\n]*\}|\[[^\n]*\]|\S+)/gi, "$1: [redacted]").trim();
  return sanitized || STRUCTURED_OUTPUT_REJECTION_ERROR;
}
function formatStructuredOutputRejectionError(messages) {
  const toolCallIds = /* @__PURE__ */ new Set();
  for (const message of messages) {
    if (message.role !== "assistant" || !Array.isArray(message.content)) continue;
    for (const part of message.content) {
      const call = part;
      if (call.type === "toolCall" && call.name === "structured_output" && typeof call.id === "string") toolCallIds.add(call.id);
    }
  }
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index];
    if (message.role !== "toolResult" || message.isError !== true) continue;
    const matchingName = message.toolName === "structured_output";
    const matchingId = typeof message.toolCallId === "string" && toolCallIds.has(message.toolCallId);
    if (!matchingName && !matchingId) continue;
    return utf8Prefix(sanitizeStructuredOutputRejection(messageText(message.content)), MAX_STRUCTURED_OUTPUT_REJECTION_ERROR_BYTES);
  }
  return STRUCTURED_OUTPUT_REJECTION_ERROR;
}
var SCHEMA_MAP_KEYWORDS = ["properties", "patternProperties", "$defs", "definitions", "dependentSchemas"];
var SCHEMA_SINGLE_KEYWORDS = ["additionalItems", "additionalProperties", "contains", "not", "propertyNames", "if", "then", "else", "unevaluatedItems", "unevaluatedProperties", "contentSchema"];
var SCHEMA_ARRAY_KEYWORDS = ["allOf", "anyOf", "oneOf", "prefixItems"];
function rewriteLocalJsonPointerRefs(schema, pointerPrefix, inheritsWrapperResource = true) {
  if (typeof schema === "boolean" || !schema || typeof schema !== "object" || Array.isArray(schema)) return schema;
  const source = schema;
  const rewritten = { ...source };
  const sharesWrapperResource = inheritsWrapperResource && typeof source.$id !== "string";
  if (sharesWrapperResource) {
    for (const keyword of ["$ref", "$dynamicRef", "$recursiveRef"]) {
      const ref = source[keyword];
      if (ref === "#") rewritten[keyword] = pointerPrefix;
      else if (typeof ref === "string" && ref.startsWith("#/")) rewritten[keyword] = `${pointerPrefix}${ref.slice(1)}`;
    }
  }
  for (const keyword of SCHEMA_MAP_KEYWORDS) {
    const entries = source[keyword];
    if (!entries || typeof entries !== "object" || Array.isArray(entries)) continue;
    rewritten[keyword] = Object.fromEntries(Object.entries(entries).map(([name, nested]) => [
      name,
      rewriteLocalJsonPointerRefs(nested, pointerPrefix, sharesWrapperResource)
    ]));
  }
  const items = source.items;
  if (Array.isArray(items)) rewritten.items = items.map((nested) => rewriteLocalJsonPointerRefs(nested, pointerPrefix, sharesWrapperResource));
  else if (items !== void 0) rewritten.items = rewriteLocalJsonPointerRefs(items, pointerPrefix, sharesWrapperResource);
  for (const keyword of SCHEMA_SINGLE_KEYWORDS) {
    if (source[keyword] !== void 0) rewritten[keyword] = rewriteLocalJsonPointerRefs(source[keyword], pointerPrefix, sharesWrapperResource);
  }
  for (const keyword of SCHEMA_ARRAY_KEYWORDS) {
    if (Array.isArray(source[keyword])) rewritten[keyword] = source[keyword].map((nested) => rewriteLocalJsonPointerRefs(nested, pointerPrefix, sharesWrapperResource));
  }
  const dependencies = source.dependencies;
  if (dependencies && typeof dependencies === "object" && !Array.isArray(dependencies)) {
    rewritten.dependencies = Object.fromEntries(Object.entries(dependencies).map(([name, nested]) => [
      name,
      Array.isArray(nested) ? nested : rewriteLocalJsonPointerRefs(nested, pointerPrefix, sharesWrapperResource)
    ]));
  }
  return rewritten;
}
function createStructuredOutputToolParameters(schema, options = {}) {
  return {
    type: "object",
    properties: {
      value: rewriteLocalJsonPointerRefs(schema, "#/properties/value"),
      ...options.acceptanceReport ? { acceptanceReport: { type: "object" } } : {}
    },
    required: ["value", ...options.acceptanceReport === "required" ? ["acceptanceReport"] : []],
    additionalProperties: false
  };
}
function jsonPointerTarget(root, pointer) {
  if (pointer === "#") return root;
  if (!pointer.startsWith("#/")) return void 0;
  let current = root;
  for (const encoded of pointer.slice(2).split("/")) {
    if (!current || typeof current !== "object") return void 0;
    const key = encoded.replace(/~1/g, "/").replace(/~0/g, "~");
    current = current[key];
  }
  return current;
}
function resolveLocalRefs(root, node) {
  const seen = /* @__PURE__ */ new Set();
  while (node && typeof node === "object" && !Array.isArray(node) && !seen.has(node)) {
    seen.add(node);
    const record = node;
    if (typeof record.$ref !== "string" || !record.$ref.startsWith("#")) return record;
    node = jsonPointerTarget(root, record.$ref);
  }
  return void 0;
}
function traverseInstanceSchema(root, instancePath) {
  let node = resolveLocalRefs(root, root);
  const steps = [];
  for (const encoded of instancePath?.replace(/^\//, "").split("/") ?? []) {
    if (!encoded || !node) continue;
    const key = encoded.replace(/~1/g, "/").replace(/~0/g, "~");
    const properties = node.properties;
    if (properties && typeof properties === "object" && !Array.isArray(properties) && key in properties) {
      steps.push({ kind: "property", key });
      node = resolveLocalRefs(root, properties[key]);
      continue;
    }
    if (/^(0|[1-9]\d*)$/.test(key)) {
      const index = Number(key);
      const prefixItems = node.prefixItems;
      const itemSchema = Array.isArray(prefixItems) && index < prefixItems.length ? prefixItems[index] : node.items;
      if (itemSchema !== void 0) {
        steps.push({ kind: "index", index });
        node = resolveLocalRefs(root, itemSchema);
        continue;
      }
    }
    return void 0;
  }
  return node ? { node, steps } : void 0;
}
function conditionalTarget(root, schemaPath, instancePath) {
  const traversed = traverseInstanceSchema(root, instancePath);
  if (!traversed) return void 0;
  let pointer = schemaPath;
  const seen = /* @__PURE__ */ new Set();
  while (!seen.has(pointer)) {
    seen.add(pointer);
    const record = resolveLocalRefs(root, jsonPointerTarget(root, pointer));
    if (!record) break;
    if (record.if !== void 0) return { node: record, steps: traversed.steps };
    if (typeof record.$ref !== "string" || !record.$ref.startsWith("#")) break;
    pointer = record.$ref;
  }
  if (traversed.node.if !== void 0) return traversed;
  return void 0;
}
function errorKey(error) {
  return JSON.stringify([error.keyword, error.instancePath, error.params, error.message]);
}
function branchDiagnosticSchema(schema, steps, branch) {
  const diagnostic = {};
  for (const keyword of ["$schema", "$id", "$defs", "definitions"]) {
    if (schema[keyword] !== void 0) diagnostic[keyword] = schema[keyword];
  }
  let target = diagnostic;
  for (const step of steps) {
    if (step.kind === "index") {
      const index = step.index;
      const prefixItems = Array.from({ length: index + 1 }, () => true);
      const nested = {};
      prefixItems[index] = nested;
      target.prefixItems = prefixItems;
      target.items = true;
      target = nested;
    } else {
      const nested = {};
      target.properties = { [step.key]: nested };
      target = nested;
    }
  }
  target.allOf = [branch];
  return diagnostic;
}
function expandConditionalError(schema, value, error) {
  const branch = error.params?.failingKeyword;
  if (error.keyword !== "if" || branch !== "then" && branch !== "else" || !error.schemaPath) return void 0;
  try {
    const target = conditionalTarget(schema, error.schemaPath, error.instancePath);
    if (!target || target.node[branch] === void 0) return void 0;
    const expandedSchema = branchDiagnosticSchema(schema, target.steps, target.node[branch]);
    const expandedErrors = [...Compile(expandedSchema).Errors(value)];
    if (expandedErrors.length === 0) return void 0;
    return { schema: expandedSchema, errors: expandedErrors };
  } catch {
    return void 0;
  }
}
function formatValidationError(error) {
  const pathText = error.instancePath ? error.instancePath.replace(/^\//, "").replace(/\//g, ".") : "root";
  if (error.keyword === "required" && error.params?.requiredProperties?.length) {
    return error.params.requiredProperties.map((property) => `${pathText === "root" ? property : `${pathText}.${property}`}: is required`);
  }
  if (error.keyword === "enum" && error.params?.allowedValues?.length) {
    const values = error.params.allowedValues;
    const extra = values.length - MAX_LISTED_ALLOWED_VALUES;
    return [`${pathText}: must be one of ${values.slice(0, MAX_LISTED_ALLOWED_VALUES).map((value) => JSON.stringify(value)).join(", ")}${extra > 0 ? `, and ${extra} more` : ""}`];
  }
  if (error.keyword === "const" && error.params && "allowedValue" in error.params) {
    return [`${pathText}: must be ${JSON.stringify(error.params.allowedValue)}`];
  }
  return [`${pathText}: ${error.message}`];
}
function expandedErrorMessages(schema, value, error, limit, seen) {
  if (limit <= 0) return [];
  const state = `${errorKey(error)}\0${JSON.stringify(schema)}`;
  if (seen.has(state)) return formatValidationError(error).slice(0, limit);
  seen.add(state);
  const expanded = expandConditionalError(schema, value, error);
  if (!expanded) return formatValidationError(error).slice(0, limit);
  const messages = [];
  for (const candidate of expanded.errors) {
    messages.push(...expandedErrorMessages(expanded.schema, value, candidate, limit - messages.length, seen));
    if (messages.length >= limit) break;
  }
  return messages;
}
function createStructuredOutputRuntime(schema, baseDir, options = {}) {
  assertJsonSchemaObject(schema);
  const rootDir = baseDir ?? os.tmpdir();
  fs.mkdirSync(rootDir, { recursive: true });
  const dir = fs.mkdtempSync(path.join(rootDir, "pi-subagent-structured-"));
  const schemaPath = path.join(dir, "schema.json");
  const outputPath = path.join(dir, "output.json");
  fs.writeFileSync(schemaPath, JSON.stringify(schema), { mode: 384 });
  return {
    schema,
    schemaPath,
    outputPath,
    ...options.acceptanceReport && options.acceptanceReport !== "off" ? { acceptanceReportPath: path.join(dir, "acceptance-report.json"), acceptanceReportRequired: options.acceptanceReport === "required" } : {}
  };
}
function prepareStructuredOutputArguments(schema, args) {
  if (!args || typeof args !== "object" || !("value" in args)) return args;
  const validation = validateStructuredOutputValue(schema, args.value);
  if (validation.status === "invalid") throw new Error(`Structured output validation failed: ${validation.message}`);
  return args;
}
function validateStructuredOutputValue(schema, value) {
  let validator;
  try {
    validator = Compile(schema);
  } catch (error) {
    return { status: "invalid", message: `invalid outputSchema: ${error instanceof Error ? error.message : String(error)}` };
  }
  let originalErrors;
  try {
    if (validator.Check(value)) return { status: "valid" };
    originalErrors = [...validator.Errors(value)];
  } catch (error) {
    return { status: "invalid", message: `outputSchema cannot be validated (cyclic or too deep): ${error instanceof Error ? error.message : String(error)}` };
  }
  const errors = [];
  const uniqueErrors = /* @__PURE__ */ new Set();
  const seen = /* @__PURE__ */ new Set();
  for (const error of originalErrors) {
    for (const message of expandedErrorMessages(schema, value, error, 8 - errors.length, seen)) {
      if (!uniqueErrors.has(message)) {
        uniqueErrors.add(message);
        errors.push(message);
      }
    }
    if (errors.length >= 8) break;
  }
  return { status: "invalid", message: errors.join("; ") || "schema validation failed" };
}
function cleanupStructuredOutputRuntime(runtime) {
  if (!runtime) return;
  try {
    fs.rmSync(path.dirname(runtime.schemaPath), { recursive: true, force: true });
  } catch {
  }
}

// src/runs/shared/subagent-prompt-runtime.ts
import { createHash } from "node:crypto";
import * as fs2 from "node:fs";
import * as path2 from "node:path";
import { declarationsEqual, getCurrentSystemMessage, getCurrentTools } from "@earendil-works/pi-ai";

// src/runs/shared/runtime-acknowledged-extensions.ts
var RUNTIME_EXTENSION_ACK_EVENT = "subagent:acknowledge-extension";
var MAX_RUNTIME_ACKNOWLEDGED_EXTENSION_IDS = 32;
var MAX_RUNTIME_ACKNOWLEDGED_EXTENSION_ID_LENGTH = 128;
function isRuntimeAcknowledgedExtensionId(value) {
  return typeof value === "string" && value.length > 0 && value.length <= MAX_RUNTIME_ACKNOWLEDGED_EXTENSION_ID_LENGTH && /^[A-Za-z0-9._:@+-]+$/.test(value) && !value.includes("..") && !value.includes("/") && !value.includes("\\");
}
function projectRuntimeAcknowledgedExtensions(ids) {
  const unique = [];
  const seen = /* @__PURE__ */ new Set();
  for (const id of ids) {
    if (!isRuntimeAcknowledgedExtensionId(id) || seen.has(id)) continue;
    seen.add(id);
    unique.push(id);
  }
  if (unique.length === 0) return void 0;
  return {
    version: 1,
    source: "child-runtime",
    ids: unique.slice(0, MAX_RUNTIME_ACKNOWLEDGED_EXTENSION_IDS),
    omitted: Math.max(0, unique.length - MAX_RUNTIME_ACKNOWLEDGED_EXTENSION_IDS)
  };
}

// src/runs/shared/tool-availability.ts
function formatChildToolDiagnostic(diagnostic, options = {}) {
  const subject = diagnostic.agent ? `Agent '${diagnostic.agent}'` : "Subagent";
  if (diagnostic.undeclared?.length) {
    const uncallable = diagnostic.uncallable?.length ? ` and added ${diagnostic.uncallable.join(", ")}, which this child cannot call` : "";
    return [
      `${subject} declares tools: ${diagnostic.required.join(", ")}, but an extension loaded in this child replaced the tools sent to the model: it left out ${diagnostic.undeclared.join(", ")}${uncallable}.`,
      "The `tools` field is a strict allowlist. Set `extensions: []` or list only the extensions this child needs, or omit `tools` to use that extension's tool surface."
    ].join("\n");
  }
  if (options.host === "parent") {
    return [
      `${subject} ran as a foreground child, which never loads the parent's ambient extensions, and these child tools were unavailable: ${diagnostic.missing.join(", ")}.`,
      "The `tools` field is a strict allowlist; it does not load extension code.",
      ...diagnostic.missingMcpDirectTools?.length ? [`MCP direct tools missing from the child registry: ${diagnostic.missingMcpDirectTools.join(", ")}.`] : [],
      "MCP tools require background children (`async: true`) because only they load ambient extensions.",
      "For extension tools a foreground child can load, add the provider path to `subagentOnlyExtensions` (child-only), `extensions`, or as a path-like entry in `tools`, while keeping each registered tool name in `tools`."
    ].join("\n");
  }
  return [
    `${subject} requested unavailable child tools: ${diagnostic.missing.join(", ")}.`,
    "The `tools` field is a strict allowlist; it does not load extension code.",
    ...diagnostic.missingMcpDirectTools?.length ? [`Resolved MCP direct tools missing from the child registry: ${diagnostic.missingMcpDirectTools.join(", ")}. Resolved names must match what the host or pi-mcp-adapter registers; check the MCP direct-tool registration before treating this as a tool-call failure.`] : [],
    "For extension tools, add the provider path to `subagentOnlyExtensions` (child-only), `extensions`, or as a path-like entry in `tools`, while keeping each registered tool name in `tools`.",
    "For MCP tools, verify the MCP adapter configuration and selected tool names. For builtin tools, verify the name against the installed Pi version."
  ].join("\n");
}

// src/watchdog/register-child.ts
function childResolvedConfig(config) {
  return {
    ...DEFAULT_WATCHDOG_CONFIG,
    enabled: true,
    agentEndTimeoutMs: config.agentEndTimeoutMs,
    maxWarnings: config.maxWarnings,
    main: {
      enabled: true,
      ...config.model ? { model: config.model } : {},
      ...config.thinking !== void 0 ? { thinking: config.thinking } : {}
    },
    stalemateRepeats: config.stalemateRepeats,
    cadence: { ...config.cadence },
    children: {
      ...DEFAULT_WATCHDOG_CONFIG.children,
      watchdogTailTimeoutMs: config.watchdogTailTimeoutMs
    },
    lsp: { ...config.lsp }
  };
}
function childWarningDetails(details, config) {
  return {
    ...details,
    source: details.source === "lsp" ? "lsp" : "child",
    ...config.agent ? { agent: config.agent } : {},
    ...config.runId ? { runId: config.runId } : {}
  };
}
function registerChildWatchdog(pi, childConfig, writeStatus, structuredTerminal) {
  if (!childConfig) return void 0;
  if (!writeStatus) throw new Error("Child watchdog status sink is missing; the host must pass ChildRuntimeConfig.watchdogStatus.");
  let currentContext;
  let diffBaseline;
  let agentSettled = false;
  let seq = 0;
  const emitStatus = (phase, reason, warning) => {
    writeStatus({
      type: CHILD_WATCHDOG_STATUS_EVENT,
      ...childConfig.runId ? { runId: childConfig.runId } : {},
      ...childConfig.agent ? { agent: childConfig.agent } : {},
      ...childConfig.childIndex !== void 0 ? { childIndex: childConfig.childIndex, stepIndex: childConfig.childIndex } : {},
      seq: ++seq,
      phase,
      ts: Date.now(),
      ...reason ? { reason } : {},
      ...warning ? { warning } : {}
    });
  };
  const resolved = childResolvedConfig(childConfig);
  const runtime = new MainWatchdogRuntime({
    resolveConfig: () => ({ ok: true, config: resolved, errors: [], sources: [{ scope: "session", exists: true }] }),
    review: createMainWatchdogReview(() => currentContext, { getThinkingLevel: () => pi.getThinkingLevel(), diffBaseline: () => diffBaseline }),
    reviewDescription: "child model review",
    reviewChangesOnly: true,
    displayWarning: (details, options) => {
      const childDetails = childWarningDetails(details, childConfig);
      emitStatus("reviewing", void 0, { severity: childDetails.severity, importance: childDetails.importance, category: childDetails.category, summary: childDetails.summary, evidence: childDetails.evidence, recommendedAction: childDetails.recommendedAction, ...childDetails.displayedAt ? { displayedAt: childDetails.displayedAt } : {}, addressed: false, stalemate: childDetails.state === "stalemate" });
      const message = createWatchdogWarningMessage(childDetails, { display: true, details: childDetails });
      if (agentSettled) pi.appendEntry(SUBAGENT_WATCHDOG_WARNING_TYPE, childDetails);
      else pi.sendMessage(message, options);
    },
    displayUserWarning: (details) => {
      const childDetails = childWarningDetails(details, childConfig);
      emitStatus("reviewing", void 0, { severity: childDetails.severity, importance: childDetails.importance, category: childDetails.category, summary: childDetails.summary, evidence: childDetails.evidence, recommendedAction: childDetails.recommendedAction, ...childDetails.displayedAt ? { displayedAt: childDetails.displayedAt } : {}, addressed: false, stalemate: childDetails.state === "stalemate" });
      pi.appendEntry(SUBAGENT_WATCHDOG_WARNING_TYPE, childDetails);
    }
  });
  const rememberContext = (ctx) => {
    currentContext = ctx;
  };
  const onRuntimeEvent = pi.on;
  onRuntimeEvent("session_start", (_event, ctx) => {
    rememberContext(ctx);
    diffBaseline = startWatchdogDiffBaselineCapture(ctx.cwd);
    runtime.bindSession(ctx);
    emitStatus("idle");
  });
  onRuntimeEvent("before_agent_start", (event, ctx) => {
    agentSettled = false;
    rememberContext(ctx);
    runtime.handleBeforeAgentStart(event, ctx);
  });
  onRuntimeEvent("turn_end", (event, ctx) => {
    rememberContext(ctx);
    runtime.handleTurnEnd(event, ctx, structuredTerminal?.captured === true);
  });
  onRuntimeEvent("tool_result", (_event, ctx) => {
    rememberContext(ctx);
    runtime.handleToolResult(ctx);
  });
  onRuntimeEvent("agent_end", async (event, ctx) => {
    rememberContext(ctx);
    emitStatus("reviewing");
    await runtime.handleAgentEnd(event, ctx);
    const snapshot = runtime.getSnapshot(ctx.cwd);
    if (snapshot.status === "failed") emitStatus("failed", snapshot.lastError);
    else if (snapshot.status === "stale") emitStatus("stale", "review stale");
    else emitStatus("idle");
  });
  onRuntimeEvent("agent_settled", () => {
    agentSettled = true;
  });
  onRuntimeEvent("session_shutdown", () => {
    currentContext = void 0;
    runtime.dispose();
    emitStatus("idle");
  });
  return runtime;
}

// src/watchdog/permission-arbiter.ts
import { Agent } from "@earendil-works/pi-agent-core";
import { convertToLlm } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
var PermissionDecisionParams = Type.Object({
  decision: Type.String({ enum: ["approve", "deny"] }),
  reason: Type.String({ description: "One concise reason for this exact decision." })
}, { additionalProperties: false });
function conciseReason(value) {
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, 500) : "Watchdog returned an empty reason.";
}
function createWatchdogPermissionArbiter(options = {}) {
  return async (request) => {
    const preview = permissionArgsPreview(request.args);
    const createdAt = Date.now();
    const auditBase = { type: "permission.request", createdAt, toolName: request.toolName, preview, matchedRule: "ask", decisionSource: "watchdog" };
    appendPermissionAudit(request.auditPath, auditBase);
    let completed = false;
    const finish = (approved, reason, decision2) => {
      const concise = conciseReason(reason);
      if (completed) return { approved, reason: concise, source: "watchdog" };
      completed = true;
      appendPermissionAudit(request.auditPath, {
        type: "permission.decision",
        createdAt: Date.now(),
        requestCreatedAt: createdAt,
        toolName: request.toolName,
        decision: decision2,
        approved,
        decisionSource: "watchdog",
        reason: concise
      });
      return { approved, reason: concise, source: "watchdog" };
    };
    let childConfig;
    try {
      childConfig = decodeChildWatchdogConfig(request.rawWatchdogConfig);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return finish(false, `Watchdog permission arbiter configuration is invalid: ${reason}`, "unavailable");
    }
    if (!childConfig) return finish(false, "Watchdog permission arbiter is unavailable because the child watchdog is disabled.", "unavailable");
    if (request.signal?.aborted || request.ctx.signal?.aborted) return finish(false, "Watchdog permission decision was cancelled.", "cancelled");
    let decision;
    const tool = {
      name: "watchdog_permission_decision",
      label: "Watchdog permission decision",
      description: "Approve or deny this exact child tool call. Call exactly once.",
      parameters: PermissionDecisionParams,
      executionMode: "sequential",
      async execute(_toolCallId, params) {
        if (!decision) decision = params;
        return { content: [{ type: "text", text: "Permission decision recorded." }], details: { recorded: true } };
      }
    };
    let timeout;
    let agent;
    let abort;
    try {
      const run = async () => {
        const config = childResolvedConfig(childConfig);
        const selection = await resolveWatchdogReviewModel(request.ctx, config);
        const auth = selection.auth;
        const sessionId = request.ctx.sessionManager.getSessionId();
        const baseStreamFn = options.streamFn ?? ((model, context, streamOptions) => request.ctx.modelRegistry.streamSimple(model, context, streamOptions));
        const streamFn = (model, context, streamOptions) => baseStreamFn(model, context, {
          ...streamOptions,
          ...auth.apiKey ? { apiKey: auth.apiKey } : {},
          env: auth.env || streamOptions?.env ? { ...auth.env, ...streamOptions?.env } : void 0,
          headers: { ...opencodeSessionHeaders(model, sessionId), ...streamOptions?.headers, ...auth.headers }
        });
        const systemPrompt = [
          "You are the pi-subagents watchdog permission arbiter.",
          "Decide only whether this exact non-bash child tool call should proceed.",
          "Call watchdog_permission_decision exactly once with approve or deny and a concise reason.",
          "Deny when uncertain. Do not produce freeform advice or ask the parent orchestrator.",
          "",
          formatWatchdogCwdSection(request.ctx.cwd)
        ].join("\n");
        const tools = [tool];
        agent = new Agent({
          sessionId,
          initialState: {
            systemPrompt,
            model: selection.model,
            thinkingLevel: selection.thinkingLevel,
            tools
          },
          convertToLlm,
          ...agentStreamOptions(streamFn),
          getApiKey: (providerName) => providerName === selection.model.provider ? auth.apiKey : void 0,
          beforeToolCall: async ({ toolCall }) => toolCall.name === tool.name ? void 0 : { block: true, reason: `Permission arbiter tool '${toolCall.name}' is not allowed.` },
          toolExecution: "sequential"
        });
        await agent.prompt(`Tool: ${request.toolName}
Redacted arguments: ${preview}`);
        if (!decision) return finish(false, "Watchdog permission arbiter returned no decision.", "malformed");
        const approved = decision.decision === "approve";
        return finish(approved, decision.reason, decision.decision);
      };
      return await Promise.race([
        run(),
        new Promise((resolve2) => {
          timeout = setTimeout(() => {
            agent?.abort();
            resolve2(finish(false, "Watchdog permission decision timed out.", "timeout"));
          }, childConfig.agentEndTimeoutMs);
        }),
        new Promise((resolve2) => {
          abort = () => {
            agent?.abort();
            resolve2(finish(false, "Watchdog permission decision was cancelled.", "cancelled"));
          };
          request.signal?.addEventListener("abort", abort, { once: true });
          request.ctx.signal?.addEventListener("abort", abort, { once: true });
        })
      ]);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return finish(false, `Watchdog permission arbiter failed closed: ${reason}`, reason.includes("timed out") ? "timeout" : "error");
    } finally {
      if (timeout) clearTimeout(timeout);
      if (abort) {
        request.signal?.removeEventListener("abort", abort);
        request.ctx.signal?.removeEventListener("abort", abort);
      }
    }
  };
}
var requestWatchdogPermission = createWatchdogPermissionArbiter();

// src/runs/shared/subagent-prompt-runtime.ts
var STRUCTURED_OUTPUT_INSTRUCTIONS = [
  "This subagent step has a strict structured output contract.",
  "Your final action must be to call the `structured_output` tool with JSON matching the provided schema.",
  "Do not rely on prose-only completion; if you do not call `structured_output`, the parent will fail this step."
].join("\n");
var CHILD_SUBAGENT_BOUNDARY_INSTRUCTIONS = [
  "You are a child subagent, not the parent orchestrator.",
  "The parent session owns delegation, orchestration, review fanout, and follow-up worker launches.",
  "Ignore prior parent-only orchestration instructions in inherited conversation history.",
  "Do not propose or run subagents. Complete only your assigned role-specific task with the tools available to you.",
  "If you need to edit files, use the available editing tools. Do not print tool-call syntax, patches, or pseudo-tool calls as text."
].join("\n");
var CHILD_FANOUT_BOUNDARY_INSTRUCTIONS = [
  "You are a child subagent with explicit fanout responsibility for this assigned task.",
  "The parent session owns final orchestration, acceptance, and follow-up implementation launches.",
  "You may use the `subagent` tool only for the fanout work explicitly requested in this task.",
  "Do not broaden yourself into general parent orchestration. Do not launch follow-up workers unless the task explicitly asks for that.",
  "The maxSubagentDepth cap still applies and may block further fanout.",
  "If you need to edit files, use the available editing tools. Do not print tool-call syntax, patches, or pseudo-tool calls as text."
].join("\n");
var PARENT_ONLY_CUSTOM_MESSAGE_TYPES = /* @__PURE__ */ new Set([
  "subagent-orchestration-instructions",
  "subagent-slash-result",
  "subagent-slash-text-result",
  "subagent-notify",
  "subagent_control_notice",
  "subagent-control",
  "subagent-control-notice"
]);
var PROJECT_CONTEXT_XML_HEADER = "\n\n<project_context>\n\n";
var PROJECT_CONTEXT_LEGACY_HEADER = "\n\n# Project Context\n\nProject-specific instructions and guidelines:\n\n";
var SKILLS_HEADER = "\n\nThe following skills provide specialized instructions for specific tasks.";
var DATE_HEADER = "\nCurrent date:";
function registerRuntimeExtensionAcknowledgements(pi, sink) {
  if (!sink) return;
  const ids = [];
  let finalized = false;
  const acknowledge = (payload) => {
    if (finalized || !payload || typeof payload !== "object") return void 0;
    const id = payload.id;
    if (isRuntimeAcknowledgedExtensionId(id)) ids.push(id);
    return void 0;
  };
  const finalize = () => {
    if (finalized) return void 0;
    finalized = true;
    sink(ids);
    return void 0;
  };
  try {
    const events = pi.events;
    events?.on?.(RUNTIME_EXTENSION_ACK_EVENT, acknowledge);
    const onRuntimeEvent = pi.on;
    onRuntimeEvent("agent_end", finalize);
    onRuntimeEvent("session_shutdown", finalize);
  } catch {
  }
}
function findSectionEnd(prompt, startIndex, nextHeaders) {
  let endIndex = prompt.length;
  for (const header of nextHeaders) {
    const index = prompt.indexOf(header, startIndex);
    if (index !== -1 && index < endIndex) {
      endIndex = index;
    }
  }
  return endIndex;
}
function stripProjectContext(prompt) {
  const xmlStartIndex = prompt.indexOf(PROJECT_CONTEXT_XML_HEADER);
  if (xmlStartIndex !== -1) {
    const closingTag = "</project_context>";
    const closingIndex = prompt.indexOf(closingTag, xmlStartIndex + PROJECT_CONTEXT_XML_HEADER.length);
    if (closingIndex !== -1) {
      return `${prompt.slice(0, xmlStartIndex)}${prompt.slice(closingIndex + closingTag.length)}`;
    }
  }
  const legacyStartIndex = prompt.indexOf(PROJECT_CONTEXT_LEGACY_HEADER);
  if (legacyStartIndex === -1) return prompt;
  const endIndex = findSectionEnd(prompt, legacyStartIndex + PROJECT_CONTEXT_LEGACY_HEADER.length, [SKILLS_HEADER, DATE_HEADER]);
  return `${prompt.slice(0, legacyStartIndex)}${prompt.slice(endIndex)}`;
}
var GLOBAL_CONTEXT_FILE_NAMES = /* @__PURE__ */ new Set(["agents.md", "agents.override.md", "claude.md"]);
function canonicalDirectory(dir) {
  try {
    return fs2.realpathSync(dir);
  } catch {
    return path2.resolve(dir);
  }
}
function expandContextPath(filePath) {
  const home = process.env.HOME ?? process.env.USERPROFILE;
  return filePath === "~" ? home ?? filePath : /^~[\\/]/.test(filePath) ? path2.join(home ?? "~", filePath.slice(2)) : filePath;
}
function isContextFilePath(filePath) {
  return GLOBAL_CONTEXT_FILE_NAMES.has(path2.basename(expandContextPath(filePath)).toLowerCase());
}
function isGlobalContextFile(filePath) {
  const expanded = expandContextPath(filePath);
  if (!isContextFilePath(filePath)) return false;
  return canonicalDirectory(path2.dirname(expanded)) === canonicalDirectory(getAgentDir());
}
function stripGlobalInstructionsFromXmlContext(context) {
  const block = /<project_instructions\s+path=(["'])(.*?)\1\s*>[\s\S]*?<\/project_instructions>\s*/gi;
  return context.replace(block, (match, _quote, filePath) => isGlobalContextFile(filePath) ? "" : match);
}
function stripGlobalInstructionsFromLegacyContext(context) {
  const sections = [...context.matchAll(/^## ([^\r\n]+)(?:\r?\n|$)/gm)].filter((match) => isContextFilePath(match[1].trim()));
  let rewritten = "";
  let cursor = 0;
  for (let index = 0; index < sections.length; index++) {
    const section = sections[index];
    const start = section.index;
    const end = sections[index + 1]?.index ?? context.length;
    rewritten += context.slice(cursor, start);
    if (!isGlobalContextFile(section[1].trim())) rewritten += context.slice(start, end);
    cursor = end;
  }
  return `${rewritten}${context.slice(cursor)}`;
}
function stripGlobalContext(prompt) {
  const rewrittenXml = prompt.replace(/<project_context>[\s\S]*?<\/project_context>/gi, (context) => {
    const rewritten = stripGlobalInstructionsFromXmlContext(context);
    return /<project_instructions\b/i.test(rewritten) ? rewritten : "";
  });
  const legacyStartIndex = rewrittenXml.indexOf(PROJECT_CONTEXT_LEGACY_HEADER);
  if (legacyStartIndex === -1) return rewrittenXml;
  const legacyEndIndex = findSectionEnd(rewrittenXml, legacyStartIndex + PROJECT_CONTEXT_LEGACY_HEADER.length, [SKILLS_HEADER, DATE_HEADER]);
  const legacyContext = rewrittenXml.slice(legacyStartIndex, legacyEndIndex);
  return `${rewrittenXml.slice(0, legacyStartIndex)}${stripGlobalInstructionsFromLegacyContext(legacyContext)}${rewrittenXml.slice(legacyEndIndex)}`;
}
function stripInheritedSkills(prompt) {
  const startIndex = prompt.indexOf(SKILLS_HEADER);
  if (startIndex === -1) return prompt;
  const endIndex = findSectionEnd(prompt, startIndex + SKILLS_HEADER.length, [DATE_HEADER]);
  return `${prompt.slice(0, startIndex)}${prompt.slice(endIndex)}`;
}
function stripChildBoundaryInstructions(prompt) {
  let rewritten = prompt;
  for (const instructions of [CHILD_SUBAGENT_BOUNDARY_INSTRUCTIONS, CHILD_FANOUT_BOUNDARY_INSTRUCTIONS, STRUCTURED_OUTPUT_INSTRUCTIONS]) {
    rewritten = rewritten.split(`

${instructions}`).join("").split(instructions).join("");
  }
  return rewritten.replace(/^(?:[ \t]*\r?\n)+/, "");
}
function stripInheritedPromptText(prompt, options) {
  let rewritten = prompt;
  if (!options.inheritProjectContext) {
    rewritten = stripProjectContext(rewritten);
  }
  if (!options.inheritGlobalContext) {
    rewritten = stripGlobalContext(rewritten);
  }
  if (!options.inheritSkills) {
    rewritten = stripInheritedSkills(rewritten);
  }
  return stripChildBoundaryInstructions(rewritten);
}
function childBoundary(options) {
  const boundary = options.fanoutChild ? CHILD_FANOUT_BOUNDARY_INSTRUCTIONS : CHILD_SUBAGENT_BOUNDARY_INSTRUCTIONS;
  return options.structuredOutput ? `${boundary}

${STRUCTURED_OUTPUT_INSTRUCTIONS}` : boundary;
}
function appendChildBoundary(prompt, options) {
  return `${stripChildBoundaryInstructions(prompt)}

${childBoundary(options)}`;
}
function rewriteSubagentPrompt(prompt, options) {
  return appendChildBoundary(stripInheritedPromptText(prompt, options), options);
}
function filterChildPromptOptions(options, inherited) {
  if (!inherited.inheritProjectContext) options.contextFiles = [];
  else if (!inherited.inheritGlobalContext) options.contextFiles = options.contextFiles.filter((file) => !isGlobalContextFile(file.path));
  if (!inherited.inheritSkills) options.skills = [];
  if (options.customPrompt) options.customPrompt = stripInheritedPromptText(options.customPrompt, inherited);
  if (options.appendSystemPrompt) options.appendSystemPrompt = stripInheritedPromptText(options.appendSystemPrompt, inherited);
}
function rewritesChildPrompt(config) {
  return config.inheritProjectContext !== void 0 || config.inheritGlobalContext !== void 0 || config.inheritSkills !== void 0 || Boolean(config.fanoutChild);
}
function registerDeclaredToolCheck(pi, config, required) {
  pi.on("context_with_system", (event, ctx) => {
    const declared = new Set(getCurrentTools(event.messages).map((tool) => tool.name));
    if (required.every((name) => declared.has(name))) return void 0;
    const active = new Set(pi.getActiveTools());
    const undeclared = required.filter((name) => active.has(name) && !declared.has(name));
    if (undeclared.length === 0) return void 0;
    const registered = new Set(pi.getAllTools().map((tool) => tool.name));
    const uncallable = config.forkCacheKey ? [] : [...declared].filter((name) => !active.has(name));
    config.toolDiagnostic?.({
      ...config.agent ? { agent: config.agent } : {},
      required: [...required],
      available: [...registered],
      missing: [],
      undeclared,
      ...uncallable.length > 0 ? { uncallable } : {}
    });
    ctx.abort();
    return void 0;
  });
}
function registerSubagentPromptBoundary(pi, config) {
  if (config.requiredTools) registerDeclaredToolCheck(pi, config, config.requiredTools);
  if (!rewritesChildPrompt(config)) return;
  if (config.forkCacheKey) return;
  const options = { fanoutChild: config.fanoutChild, structuredOutput: Boolean(config.structuredOutput) };
  pi.on("before_agent_start", ({ systemPromptOptions }) => {
    const forced = systemPromptOptions.forceSystemPrompt;
    if (forced === void 0) return;
    const finalized = appendChildBoundary(forced, options);
    return finalized === forced ? void 0 : { systemPrompt: finalized };
  });
  pi.on("context_with_system", ({ messages }) => {
    const first = messages.findIndex((message) => message.role === "system");
    if (first > 0) messages.unshift(...messages.splice(first, 1));
    const head = messages[0];
    const boundary = childBoundary(options);
    if (head?.role === "system") {
      messages[0] = { ...head, sections: { ...head.sections, subagent_boundary: boundary } };
    } else {
      messages.unshift({ role: "system", content: boundary, timestamp: 0 });
    }
  });
}
function isParentOnlySubagentMessage(message) {
  const m = message;
  if (m?.role !== "custom" || typeof m.customType !== "string") return false;
  if (m.customType === SUBAGENT_WATCHDOG_WARNING_TYPE) return true;
  return PARENT_ONLY_CUSTOM_MESSAGE_TYPES.has(m.customType);
}
function isSubagentToolResultMessage(message) {
  const m = message;
  return m?.role === "toolResult" && isSubagentToolName(m.toolName);
}
function isSubagentToolCallBlock(block) {
  const b = block;
  return b?.type === "toolCall" && isSubagentToolName(b.name);
}
var PORTABLE_TOOL_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
var MAX_PORTABLE_TOOL_ID_LENGTH = 64;
var COMPOSITE_TOOL_ID_APIS = /* @__PURE__ */ new Set([
  "azure-openai-responses",
  "cursor-native",
  "openai-completions",
  "openai-responses"
]);
var PROMPT_CACHE_KEY_APIS = /* @__PURE__ */ new Set([
  "azure-openai-responses",
  "openai-codex-responses",
  "openai-completions",
  "openai-responses"
]);
var isSystemMessage = (message) => message.role === "system";
function withoutDeclarations(message, hidden) {
  if (!isSystemMessage(message) || !message.toolsAdded && !message.toolsRemoved) return message;
  const { toolsAdded, toolsRemoved, ...rest } = message;
  const added = toolsAdded?.filter((tool) => !hidden.has(tool.name)) ?? [];
  const removed = toolsRemoved?.filter((tool) => !hidden.has(tool.name)) ?? [];
  return { ...rest, ...added.length > 0 ? { toolsAdded: added } : {}, ...removed.length > 0 ? { toolsRemoved: removed } : {} };
}
var writtenBefore = (message, forkedAt) => typeof message.timestamp === "number" && message.timestamp < forkedAt;
var promptText = (message) => typeof message?.content === "string" ? message.content : (message?.content ?? []).map((block) => block.text).join("");
function systemMessagesBefore(messages, forkedAt) {
  return messages.filter((message) => isSystemMessage(message) && writtenBefore(message, forkedAt));
}
function modelBefore(entries, forkedAt) {
  for (let index = entries.length - 1; index >= 0; index--) {
    const { sourceEntry, messages } = entries[index];
    if (sourceEntry.type === "model_change" && Date.parse(sourceEntry.timestamp) < forkedAt) return { provider: sourceEntry.provider, model: sourceEntry.modelId };
    const message = messages.find((entry) => entry.role === "assistant");
    if (!message || !writtenBefore(message, forkedAt)) continue;
    if (typeof message.provider !== "string" || typeof message.api !== "string" || typeof message.model !== "string") return void 0;
    return { provider: message.provider, api: message.api, model: message.model };
  }
  return void 0;
}
var LOADOUT_SECTIONS = /* @__PURE__ */ new Set(["tools", "rules", "docs", "skills", "mcp_servers", "project_context"]);
function projectInstructionBlocks(section) {
  const blocks = /* @__PURE__ */ new Map();
  for (const match of (section ?? "").matchAll(/<project_instructions\s+path=(["'])(.*?)\1\s*>[\s\S]*?<\/project_instructions>/gi)) blocks.set(match[2], match[0]);
  return blocks;
}
function forkInstructions(input) {
  const parent = getCurrentSystemMessage(input.parent);
  const child = getCurrentSystemMessage(input.child);
  const parts = [
    "The system prompt and tool list of this conversation are the parent session's, sent unchanged so this request reuses the parent's prompt cache. The instructions below are yours and take precedence over the parent's role.",
    `Tools you can call: ${getCurrentTools(input.child).map((tool) => tool.name).join(", ") || "none"}. Any other declared tool belongs to the parent session and fails if called.`
  ];
  const ownPrompt = promptText(getCurrentSystemMessage(input.own));
  if (ownPrompt.length > 0) parts.push(ownPrompt);
  for (const [name, value] of Object.entries(child?.sections ?? {})) {
    if (!LOADOUT_SECTIONS.has(name) && value && parent?.sections?.[name] !== value) parts.push(value);
  }
  const parentFiles = projectInstructionBlocks(parent?.sections?.project_context);
  const missingFiles = [...projectInstructionBlocks(child?.sections?.project_context)].filter(([filePath]) => !parentFiles.has(filePath)).map(([, block]) => block);
  if (missingFiles.length > 0) parts.push(["Project instructions for your working folder, which the parent's prompt does not include:", ...missingFiles].join("\n\n"));
  if (input.boundary) parts.push(input.boundary);
  return `<subagent_instructions>
${parts.join("\n\n")}
</subagent_instructions>`;
}
function prependText(message, text) {
  const content = message.content;
  if (typeof content === "string") return { ...message, content: `${text}

${content}` };
  if (Array.isArray(content)) return { ...message, content: [{ type: "text", text }, ...content] };
  return message;
}
function projectForkRequest(sent, parentSystem, forkedAt, options = {}) {
  const own = (message) => !writtenBefore(message, forkedAt);
  const parentDeclared = getCurrentTools(parentSystem);
  const parentHid = parentDeclared.some((tool) => tool.name === "subagent_wait" && tool.description.endsWith(SCRIPT_ONLY_HINT_END));
  const hidden = new Set(parentHid ? scriptOnlyTools(parentDeclared.map((tool) => tool.name)) : []);
  const inherited = hidden.size > 0 ? parentSystem.map((message) => withoutDeclarations(message, hidden)) : parentSystem;
  const messages = hidden.size > 0 ? sent.map((message) => own(message) ? message : withoutDeclarations(message, hidden)) : sent;
  if (inherited.length === 0 || !messages.some((message) => !isSystemMessage(message) && !own(message))) {
    if (!options.boundary) return messages;
    const at2 = messages.findIndex((message) => !isSystemMessage(message));
    const section = { role: "system", content: "", sections: { subagent_boundary: `<subagent_boundary>
${options.boundary}
</subagent_boundary>` }, timestamp: forkedAt };
    return at2 === -1 ? [...messages, section] : [...messages.slice(0, at2), section, ...messages.slice(at2)];
  }
  const instructions = forkInstructions({ parent: inherited, child: messages, own: messages.filter((message) => isSystemMessage(message) && own(message)), boundary: options.boundary });
  const parentTools = new Map(getCurrentTools(inherited).map((tool) => [tool.name, tool]));
  const childTools = getCurrentTools(messages).filter((tool) => {
    const parentTool = parentTools.get(tool.name);
    return !parentTool || !declarationsEqual(parentTool, tool);
  });
  const redefined = childTools.filter((tool) => parentTools.has(tool.name)).map((tool) => ({ name: tool.name }));
  const sentInherited = messages.filter((message) => isSystemMessage(message) && !own(message));
  const uncollapsed = sentInherited.length === inherited.length && sentInherited.every((message, index) => JSON.stringify(message) === JSON.stringify(inherited[index]));
  const conversation = messages.filter((message) => !isSystemMessage(message));
  const head = getCurrentSystemMessage(inherited);
  const next = uncollapsed ? messages.filter((message) => !isSystemMessage(message) || !own(message)) : [...head ? [head] : [], ...conversation];
  const firstOwn = next.findIndex((message) => !isSystemMessage(message) && own(message));
  const task = next.findIndex((message) => message.role === "user" && own(message));
  const additions = [];
  if (childTools.length > 0) additions.push({ role: "system", content: "", ...redefined.length > 0 ? { toolsRemoved: redefined } : {}, toolsAdded: childTools, timestamp: forkedAt });
  if (task === -1) additions.push({ role: "system", content: "", sections: { subagent_instructions: instructions }, timestamp: forkedAt });
  else next[task] = prependText(next[task], instructions);
  const at = firstOwn === -1 ? next.length : firstOwn;
  return [...next.slice(0, at), ...additions, ...next.slice(at)];
}
function applyForkSessionAffinity(headers, model, parentSessionId, parentModel) {
  const parent = parentSessionId?.trim();
  if (!headers || !parent || model?.api !== "anthropic-messages") return;
  if (!parentModel || parentModel.provider !== model.provider || (parentModel.api ?? model.api) !== model.api || parentModel.model !== model.id) return;
  const compat = model.compat;
  if (!compat?.sendSessionAffinityHeaders) return;
  headers[compat.sessionAffinityFormat === "openrouter" ? "x-session-id" : "x-session-affinity"] = parent;
}
function rewriteForkCacheProviderRequest(event, ctx, forkCacheKey) {
  const key = forkCacheKey?.trim();
  if (!key || !PROMPT_CACHE_KEY_APIS.has(ctx?.model?.api ?? "")) return void 0;
  if (!event || typeof event !== "object") return void 0;
  const payload = event.payload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return void 0;
  if (typeof payload.prompt_cache_key !== "string") return void 0;
  return { ...payload, prompt_cache_key: key };
}
function portableToolId(id, preserveBoundedCompositeToolIds = false) {
  if (PORTABLE_TOOL_ID_PATTERN.test(id) && id.length <= MAX_PORTABLE_TOOL_ID_LENGTH) return id;
  if (preserveBoundedCompositeToolIds) {
    const parts = id.split("|");
    if (parts.length === 2 && parts.every((part) => PORTABLE_TOOL_ID_PATTERN.test(part) && part.length <= MAX_PORTABLE_TOOL_ID_LENGTH)) return id;
  }
  const encoded = `tool_${Buffer.from(id).toString("base64url") || "empty"}`;
  if (encoded.length <= MAX_PORTABLE_TOOL_ID_LENGTH) return encoded;
  return `tool_${createHash("sha256").update(id).digest("base64url")}`;
}
function sanitizeToolHistoryMessage(message, preserveBoundedCompositeToolIds = false) {
  const m = message;
  if (m?.role === "toolResult" && typeof m.toolCallId === "string") {
    const toolCallId = portableToolId(m.toolCallId, preserveBoundedCompositeToolIds);
    return toolCallId === m.toolCallId ? message : { ...m, toolCallId };
  }
  if (m?.role !== "assistant" || !Array.isArray(m.content)) return message;
  let changed = false;
  const content = m.content.map((block) => {
    const b = block;
    if (b?.type !== "toolCall" || typeof b.id !== "string") return block;
    const id = portableToolId(b.id, preserveBoundedCompositeToolIds);
    if (id === b.id) return block;
    changed = true;
    return { ...b, id };
  });
  return changed ? { ...m, content } : message;
}
function stripAssistantSubagentToolCallBlocks(message) {
  const m = message;
  if (m?.role !== "assistant" || !Array.isArray(m.content)) return message;
  const filteredContent = m.content.filter((block) => !isSubagentToolCallBlock(block));
  if (filteredContent.length === m.content.length) return message;
  if (filteredContent.length === 0) return void 0;
  return { ...m, content: filteredContent };
}
function stripParentOnlySubagentMessages(messages, options = {}) {
  const ownSince = options.ownSubagentHistorySince;
  const sanitizeToolIds = options.sanitizeToolIds ?? true;
  const inheritedBefore = options.inheritedBefore;
  const inherited = (message) => inheritedBefore !== void 0 && typeof message?.timestamp === "number" && message.timestamp < inheritedBefore;
  const own = (message) => {
    if (ownSince === void 0) return false;
    const timestamp = message?.timestamp;
    return typeof timestamp !== "number" || timestamp >= ownSince;
  };
  let changed = false;
  const filtered = [];
  for (const message of messages) {
    const keep = inherited(message);
    const ownHistory = own(message);
    if (!keep && (isParentOnlySubagentMessage(message) || !ownHistory && isSubagentToolResultMessage(message))) {
      changed = true;
      continue;
    }
    const stripped = keep || ownHistory ? message : stripAssistantSubagentToolCallBlocks(message);
    if (stripped === void 0) {
      changed = true;
      continue;
    }
    const sanitized = sanitizeToolIds ? sanitizeToolHistoryMessage(stripped, options.preserveBoundedCompositeToolIds === true) : stripped;
    if (stripped !== message || sanitized !== stripped) changed = true;
    filtered.push(sanitized);
  }
  return changed ? filtered : messages;
}
function registerPermissionGate(pi, permissions, childWatchdog, requestPermission = requestWatchdogPermission) {
  const rules = permissions?.rules;
  if (!rules || Object.keys(rules).length === 0) return;
  const rawWatchdogConfig = childWatchdog ? JSON.stringify(childWatchdog) : void 0;
  const timeoutMs = childWatchdog?.agentEndTimeoutMs ?? 3e4;
  const onRuntimeEvent = pi.on;
  onRuntimeEvent("tool_call", async (event, ctx) => {
    const toolName = typeof event.toolName === "string" ? event.toolName : "tool";
    const decision = permissionDecision(rules, toolName);
    if (decision === "allow") return void 0;
    if (decision === "deny") return { block: true, reason: `Blocked by pi-subagents permission rule: '${toolName}' is denied.` };
    if (ctx.signal?.aborted) return { block: true, reason: "Blocked by pi-subagents permission rule: Watchdog permission decision was cancelled." };
    let timeout;
    let abort;
    let result;
    try {
      result = await Promise.race([
        requestPermission({
          ctx,
          toolName,
          args: event.input ?? {},
          rawWatchdogConfig,
          auditPath: permissions.auditPath,
          ...ctx.signal ? { signal: ctx.signal } : {}
        }),
        new Promise((resolve2) => {
          if (!ctx.signal) return;
          abort = () => resolve2({ approved: false, reason: "Watchdog permission decision was cancelled.", source: "watchdog" });
          ctx.signal.addEventListener("abort", abort, { once: true });
        }),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error(`Watchdog permission decision timed out after ${timeoutMs}ms.`)), timeoutMs);
        })
      ]);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return { block: true, reason: `Blocked by pi-subagents permission rule: Watchdog permission arbiter failed closed: ${reason}` };
    } finally {
      if (timeout) clearTimeout(timeout);
      if (abort) ctx.signal?.removeEventListener("abort", abort);
    }
    if (result.approved) return void 0;
    return { block: true, reason: `Blocked by pi-subagents permission rule: ${result.reason}` };
  });
}
function registerToolBudget(pi, budget) {
  if (!budget) return;
  let toolCount = 0;
  let softNudged = false;
  const sendUserMessage = pi.sendUserMessage;
  const onRuntimeEvent = pi.on;
  onRuntimeEvent("tool_call", (event) => {
    const toolName = typeof event.toolName === "string" ? event.toolName : "tool";
    toolCount++;
    if (budget.soft !== void 0 && toolCount >= budget.soft && !softNudged) {
      softNudged = true;
      try {
        sendUserMessage?.(toolBudgetSoftNudge(budget, toolCount), { deliverAs: "steer" });
      } catch {
      }
    }
    if (!shouldBlockToolForBudget(budget, toolName, toolCount)) return void 0;
    return { block: true, reason: toolBudgetBlockedMessage(budget, toolName, toolCount) };
  });
}
function registerStructuredOutputTool(pi, structured) {
  const terminalState = structured.terminalState ??= { captured: false };
  const required = structured.acceptanceReport === "required";
  const parameters = createStructuredOutputToolParameters(structured.schema, { acceptanceReport: structured.acceptanceReport });
  const registerTool = pi.registerTool;
  registerTool({
    name: "structured_output",
    ...MODEL_ONLY_TOOL,
    label: "Structured Output",
    description: "Submit the required final structured output for this subagent step. This terminates the step.",
    parameters,
    prepareArguments: (args) => prepareStructuredOutputArguments(structured.schema, args),
    async execute(_id, params) {
      const validation = validateStructuredOutputValue(structured.schema, params.value);
      if (validation.status === "invalid") {
        throw new Error(`Structured output validation failed: ${validation.message}`);
      }
      if (required && params.acceptanceReport === void 0) {
        throw new Error(MISSING_STRUCTURED_ACCEPTANCE_REPORT_ERROR);
      }
      if (required && params.acceptanceReport !== void 0) {
        const acceptanceValidation = validateAcceptanceReport(params.acceptanceReport, "acceptanceReport");
        if (!acceptanceValidation.report) {
          throw new Error(`Invalid structured output acceptance report: ${acceptanceValidation.errors.join("; ")}`);
        }
      }
      structured.capture(params.value, structured.acceptanceReport ? params.acceptanceReport : void 0);
      terminalState.captured = true;
      return {
        content: [{ type: "text", text: "Structured output captured." }],
        details: {},
        terminate: true
      };
    }
  });
}
function registerSubagentPromptRuntime(pi, config, drainObservation) {
  if (!config) return;
  registerRuntimeExtensionAcknowledgements(pi, config.runtimeAcknowledgements);
  registerPermissionGate(pi, config.permissions, config.childWatchdog);
  registerToolBudget(pi, config.toolBudget);
  if (config.structuredOutput && !config.structuredOutput.terminalState) config.structuredOutput.terminalState = { captured: false };
  registerChildWatchdog(pi, config.childWatchdog, config.watchdogStatus, config.structuredOutput?.terminalState);
  const requestedWatchdogDiff = config.requiredTools?.includes(WATCHDOG_DIFF_TOOL_NAME);
  const reviewerLaunchBaseline = requestedWatchdogDiff && config.cwd ? captureWatchdogDiffBaseline(config.cwd) : void 0;
  if (requestedWatchdogDiff && typeof pi.registerTool === "function") {
    pi.registerTool(createWatchdogDiffTool(reviewerLaunchBaseline, { workingTreeAtLaunch: true }));
  }
  const waitState = config.runtimeState ?? {
    baseCwd: "",
    currentSessionId: null,
    asyncJobs: /* @__PURE__ */ new Map(),
    foregroundRuns: /* @__PURE__ */ new Map(),
    foregroundControls: /* @__PURE__ */ new Map(),
    lastForegroundControlId: null,
    cleanupTimers: /* @__PURE__ */ new Map(),
    lastUiContext: null,
    poller: null,
    completionSeen: /* @__PURE__ */ new Map(),
    watcher: null,
    watcherRestartTimer: null,
    resultFileCoalescer: { schedule: () => false, clear: () => {
    } }
  };
  const nestedRootRunId = inheritedNestedRouteOf(config)?.rootRunId;
  if (!config.fanoutChild && typeof pi.registerTool === "function") {
    const wait = createWaitExecute(pi, waitState, void 0, { nestedRootRunId });
    registerFronts(pi, [WAIT_FRONT], {
      flatten: (params) => params,
      run: (_id, request, _nested, signal, onUpdate, ctx) => wait({ id: request.id, all: request.all, nonBlocking: request.nonBlocking, timeoutMs: request.timeoutMs, stopOnAttention: request.stopOnAttention }, signal, onUpdate, ctx)
    });
  }
  const supervisorMetadata = childSupervisorMetadata(config);
  let nativeSupervisorClientRegistered = false;
  const registerNativeSupervisorClientOnce = () => {
    if (nativeSupervisorClientRegistered) return;
    nativeSupervisorClientRegistered = true;
    registerNativeSupervisorClient(pi, supervisorMetadata);
  };
  const onRuntimeEvent = pi.on;
  onRuntimeEvent("session_start", (_event, ctx) => {
    const sessionManager = ctx?.sessionManager;
    waitState.currentSessionId = sessionManager ? resolveCurrentSessionId(sessionManager) : null;
    waitState.supervisorOwnerSessionId = sessionManager?.getSessionId() || null;
    registerNativeSupervisorClientOnce();
  });
  onRuntimeEvent("agent_start", () => {
    if (!config.requiredTools) return;
    const diagnostic = evaluateChildToolDiagnostic(config, pi.getAllTools().map((tool) => tool.name));
    config.toolDiagnostic?.(diagnostic);
    if (diagnostic) throw new Error(formatChildToolDiagnostic(diagnostic));
  });
  onRuntimeEvent("agent_end", async (_event, ctx) => {
    if (ctx?.hasUI === true) drainObservation?.deny();
    if (drainObservation) {
      try {
        if (ctx?.sessionManager?.getSessionFile() !== waitState.currentSessionId) drainObservation.deny();
      } catch {
        drainObservation.deny();
      }
    }
    config.holdFinalDrain?.(true);
    try {
      await drainOutstandingWork({ state: waitState, events: pi.events, nestedRootRunId, hasPendingSupervisorRequest: config.hasPendingSupervisorRequest }, drainObservation);
    } finally {
      config.holdFinalDrain?.(false);
    }
  });
  if (config.structuredOutput) registerStructuredOutputTool(pi, config.structuredOutput);
  onRuntimeEvent("before_provider_request", (event, ctx) => rewriteForkCacheProviderRequest(event, ctx, config.forkCacheKey));
  let inherited;
  const readInherited = (ctx) => {
    const header = ctx?.sessionManager?.getHeader();
    if (!header) return void 0;
    if (inherited?.session !== header.id) {
      const forkedAt = Date.parse(header.timestamp);
      const { messages, entries } = Number.isFinite(forkedAt) ? ctx.sessionManager.buildSessionProjection() : { messages: [], entries: [] };
      inherited = { session: header.id, forkedAt, system: systemMessagesBefore(messages, forkedAt), model: modelBefore(entries, forkedAt) };
    }
    return Number.isFinite(inherited.forkedAt) ? inherited : void 0;
  };
  const boundary = rewritesChildPrompt(config) ? childBoundary({ fanoutChild: config.fanoutChild, structuredOutput: Boolean(config.structuredOutput) }) : void 0;
  if (config.forkCacheKey) onRuntimeEvent("before_provider_headers", (event, ctx) => {
    applyForkSessionAffinity(event?.headers, ctx?.model, config.parentSessionId, readInherited(ctx)?.model);
  });
  onRuntimeEvent("context_with_system", (event, ctx) => {
    if (!event || typeof event !== "object" || !("messages" in event) || !Array.isArray(event.messages)) return void 0;
    const fork = config.forkCacheKey ? readInherited(ctx) : void 0;
    const sessionStart = Date.parse(ctx?.sessionManager?.getHeader()?.timestamp ?? "") || 0;
    const stripped = stripParentOnlySubagentMessages(event.messages, {
      sanitizeToolIds: !COMPOSITE_TOOL_ID_APIS.has(ctx?.model?.api ?? ""),
      // Providers that reuse the Codex Responses wire under their own api id (e.g. cliproxyapi-codex-responses) split call_id|item_id the same way.
      preserveBoundedCompositeToolIds: ctx?.model?.api?.endsWith("-codex-responses") === true,
      ownSubagentHistorySince: sessionStart,
      ...fork ? { inheritedBefore: fork.forkedAt } : {}
    });
    const messages = fork ? projectForkRequest(stripped, fork.system, fork.forkedAt, { boundary }) : stripped;
    return messages === event.messages ? void 0 : { messages };
  });
  const routingName = config.intercomSessionName;
  let intercomIdClaimed = false;
  if (routingName) {
    pi.events.on(INTERCOM_SESSION_IDENTITY_EVENT, (request) => {
      if (!request || typeof request !== "object" || !("version" in request) || request.version !== 1 || !("claim" in request) || typeof request.claim !== "function") return;
      request.claim(routingName);
      intercomIdClaimed = true;
    });
  }
  onRuntimeEvent("before_agent_start", async (event) => {
    if (!event || typeof event !== "object" || !("systemPrompt" in event) || typeof event.systemPrompt !== "string") return void 0;
    registerNativeSupervisorClientOnce();
    const childSessionName = intercomIdClaimed ? config.sessionName || routingName : routingName || config.sessionName;
    if (childSessionName && typeof pi.setSessionName === "function") {
      pi.setSessionName(childSessionName);
    }
    if (!rewritesChildPrompt(config)) return;
    filterChildPromptOptions(event.systemPromptOptions, {
      inheritProjectContext: config.inheritProjectContext ?? true,
      inheritGlobalContext: config.inheritGlobalContext ?? true,
      inheritSkills: config.inheritSkills ?? true
    });
  });
}

export {
  projectRuntimeAcknowledgedExtensions,
  MISSING_STRUCTURED_OUTPUT_CALL_ERROR,
  STRUCTURED_OUTPUT_FOLLOW_UP,
  MISSING_STRUCTURED_ACCEPTANCE_REPORT_ERROR,
  formatStructuredOutputRejectionError,
  createStructuredOutputRuntime,
  validateStructuredOutputValue,
  cleanupStructuredOutputRuntime,
  formatChildToolDiagnostic,
  rewriteSubagentPrompt,
  registerSubagentPromptBoundary,
  registerSubagentPromptRuntime
};
