/**
 * The read-only MCP endpoint (S3): `POST /agent/v1/mcp`, MCP's Streamable HTTP transport at the stateless revision
 * 2026-07-28 (docs/repositioning/s3, upstream pins). A thin transport: it checks the HTTP request and the JSON-RPC
 * message, then each tool delegates to the same project operation as its HTTP route (agent/discovery.ts, and the
 * completeness operation of execution.ts), under the same gates. There is no MCP-specific authorization.
 *
 * Five read-only tools, the local interface's names with server schemas: list_compositions, get_composition,
 * list_tasks, check_task and get_task_completeness. None accepts an action, dispatches, settles, issues a credential
 * or changes a publication; none takes a trace or a claim. The endpoint needs the discover scope; completeness needs
 * the session scope too, and the session must be the credential's own.
 *
 * The transport, as the revision has it: one POST per message, answered as `application/json`; GET and DELETE are 405;
 * `MCP-Protocol-Version` and `Mcp-Method` on every request (and `Mcp-Name` on tools/call, Base64 sentinel decoded)
 * must match the body, or 400 with HeaderMismatch (-32020); the per-request `_meta` must carry the protocol version and
 * client capabilities, or 400 with -32602; an unsupported version is 400 with -32022 and the supported list; an unknown
 * method is 404 with -32601; a notification is refused with 400 (the revision defines none a client sends over HTTP);
 * an `Origin` that is present and not allowed is 403. `Mcp-Session-Id` and `Last-Event-ID` are ignored.
 *
 * Authentication is the authority's own project credential (`Authorization: Bearer`), not MCP's optional OAuth
 * authorization: a missing or refused credential is 401 with `WWW-Authenticate: Bearer` and a JSON-RPC error whose
 * code is this server's own (outside the reserved range). Nothing an answer says repeats a name or value a client sent:
 * messages are fixed text, refusals are closed codes and the server's own argument names, and unknown arguments are
 * counted, never named. Every answer is marked not to be cached (`ttlMs: 0`, `cacheScope: "private"`, `no-store`).
 */
import type { InternalResponse, Op } from "../internal";
import { PROTOCOLS } from "../schema";
import { AGENT_INTERFACE, SERVER_AUTHORITY, TASK_IDS } from "./discovery";

type Json = Record<string, any>;

export const MCP_PROTOCOL_VERSION = "2026-07-28";
export const MCP_SUPPORTED_VERSIONS: readonly string[] = [MCP_PROTOCOL_VERSION];
export const MCP_SERVER_INFO = { name: "composer-authority", version: "0.1.0" } as const;
/** Authorization is evaluated at every request: nothing may be cached, by anyone. */
const NO_CACHE = { ttlMs: 0, cacheScope: "private" as const };

/** This server's own JSON-RPC error codes, outside the range JSON-RPC and MCP reserve (-32768 to -32000). */
export const MCP_ERRORS = { unauthenticated: -31001, forbidden: -31003, unavailable: -31005 } as const;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const protocolVersion = { type: "string", enum: [...PROTOCOLS], description: "The A2UI version discovery is evaluated in." };
const sha = { type: "string", pattern: "^[0-9a-f]{64}$" };
const referenceSchema = {
  type: "object",
  required: ["composition", "version", "definitionSha256"],
  additionalProperties: false,
  properties: { composition: { type: "string", pattern: "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$", maxLength: 100 }, version: { type: "integer", minimum: 1, maximum: 999999 }, definitionSha256: sha },
};
const head = { interface: { const: AGENT_INTERFACE }, authority: { const: SERVER_AUTHORITY } };
const refused = {
  type: "object",
  required: ["code"],
  additionalProperties: false,
  properties: {
    code: { type: "string" },
    fields: { type: "array", items: { type: "object", required: ["field", "code"], additionalProperties: false, properties: { field: { type: "string" }, code: { type: "string" } } } },
    unknownFields: { type: "integer", minimum: 1 },
    detail: { type: "object" },
  },
};
/** Every answer is the tool's result or a refusal with a closed code; the declared output describes both. */
const output = (required: string[]) => ({
  type: "object",
  required: ["interface", "authority"],
  properties: { ...head, refused },
  anyOf: [{ required }, { required: ["refused"] }],
});

/** The five tools. Each names the project operation it is, exactly as the HTTP route is. */
export const MCP_TOOLS = [
  {
    name: "list_compositions",
    title: "Compositions this credential may use",
    description: "The exact composition versions published to this credential's audience and standing now in one A2UI version, with their declared data, inputs (names and privacy, never values), actions, states and compatibility pins. Evaluated at this request by the server authority; never cached.",
    inputSchema: { type: "object", required: ["protocolVersion"], additionalProperties: false, properties: { protocolVersion } },
    outputSchema: output(["protocolVersion", "compositions"]),
    annotations: READ_ONLY,
  },
  {
    name: "get_composition",
    title: "One exact composition version",
    description: "One exact version (composition, version, definition hash) in one A2UI version, only if this credential may use it now. Anything else is refused with a closed code; no other version is offered in its place.",
    inputSchema: { type: "object", required: ["protocolVersion", "reference"], additionalProperties: false, properties: { protocolVersion, reference: referenceSchema } },
    outputSchema: output(["protocolVersion", "reference", "composition"]),
    annotations: READ_ONLY,
  },
  {
    name: "list_tasks",
    title: "Task contracts",
    description: "The declared tasks: steps and what each needs, tools, the consequential action (run only by the authority), recovery and completion requirements, and the tools an agent may call. Declarations only.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    outputSchema: output(["tasks"]),
    annotations: READ_ONLY,
  },
  {
    name: "check_task",
    title: "Whether a task can run now",
    description: "For each step of a task, in one A2UI version: the exact version it would use (fixed, or the one composition whose declarations meet it), or a closed code (none, ambiguous, private-input-unsupported). Executable only if every step resolves and the consequential step's version has a reviewed confirmation contract; then `session` is what opens a session for it. Matching is by declarations, never by meaning.",
    inputSchema: { type: "object", required: ["task", "version", "protocolVersion"], additionalProperties: false, properties: { task: { type: "string", enum: [...TASK_IDS] }, version: { type: "integer", minimum: 1, maximum: 999999 }, protocolVersion } },
    outputSchema: output(["task", "protocolVersion", "ready", "executable", "steps"]),
    annotations: READ_ONLY,
  },
  {
    name: "get_task_completeness",
    title: "A session's task completeness",
    description: "Whether one of this credential's own sessions accomplished its task, judged only from the server's records of that session. Needs the session scope too. Takes a session id; never a submitted trace or claim.",
    inputSchema: { type: "object", required: ["session"], additionalProperties: false, properties: { session: { type: "string", pattern: "^[0-9a-f]{32}$" } } },
    outputSchema: output(["sessionId", "task", "completeness"]),
    annotations: READ_ONLY,
  },
] as const;

type ToolName = (typeof MCP_TOOLS)[number]["name"];

/** A tool call as the project operation it is. */
export interface McpCall {
  op: Op;
  params: { protocol?: (typeof PROTOCOLS)[number]; task?: string; session?: string };
  body?: unknown;
}

type ArgIssue = { field: string; code: "required" | "type" | "format" | "range" };
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** A tool's arguments, checked against its own input schema: declared properties, required, typed, nothing else. */
export function toolCall(name: ToolName, args: Json): { call: McpCall } | { issues: ArgIssue[]; unknown: number } {
  const tool = MCP_TOOLS.find((t) => t.name === name)!;
  const props = tool.inputSchema.properties as Json;
  const issues: ArgIssue[] = [];
  const unknown = Object.keys(args).filter((k) => !(k in props)).length;
  for (const k of ((tool.inputSchema as Json).required ?? []) as string[]) if (!(k in args)) issues.push({ field: k, code: "required" });
  const protocol = args.protocolVersion;
  if ("protocolVersion" in args && !(PROTOCOLS as readonly unknown[]).includes(protocol)) issues.push({ field: "protocolVersion", code: typeof protocol === "string" ? "range" : "type" });
  if ("reference" in args) {
    const r = args.reference;
    if (!isObject(r)) issues.push({ field: "reference", code: "type" });
    else if (Object.keys(r).some((k) => !["composition", "version", "definitionSha256"].includes(k)) || typeof r.composition !== "string" || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(r.composition) || r.composition.length > 100 || !Number.isSafeInteger(r.version) || r.version < 1 || r.version > 999_999 || typeof r.definitionSha256 !== "string" || !/^[0-9a-f]{64}$/.test(r.definitionSha256)) issues.push({ field: "reference", code: "format" });
  }
  if ("task" in args && !(typeof args.task === "string" && TASK_IDS.includes(args.task))) issues.push({ field: "task", code: typeof args.task === "string" ? "range" : "type" });
  if ("version" in args && !(Number.isSafeInteger(args.version) && args.version >= 1 && args.version <= 999_999)) issues.push({ field: "version", code: "type" });
  if ("session" in args && !(typeof args.session === "string" && /^[0-9a-f]{32}$/.test(args.session))) issues.push({ field: "session", code: typeof args.session === "string" ? "format" : "type" });
  if (issues.length > 0 || unknown > 0) return { issues, unknown };
  switch (name) {
    case "list_compositions":
      return { call: { op: "discovery-compositions", params: { protocol } } };
    case "get_composition":
      return { call: { op: "discovery-reference", params: {}, body: { protocolVersion: protocol, reference: args.reference } } };
    case "list_tasks":
      return { call: { op: "discovery-tasks", params: {} } };
    case "check_task":
      return { call: { op: "discovery-task", params: { task: args.task }, body: { protocolVersion: protocol, version: args.version } } };
    case "get_task_completeness":
      return { call: { op: "mcp-completeness", params: { session: args.session } } };
  }
}

// ---- The transport -----------------------------------------------------------------------------------------

export interface McpContext {
  allowedOrigins: string[];
  /** The body, read as the agent routes read one: JSON only, size-limited, unmodified. Throws a refusal. */
  readBody(request: Request): Promise<unknown>;
  /** Whether the request carries a credential in the exact format (nothing is looked up). */
  presented(request: Request): boolean;
  /** One project operation for this request's credential, through the directory and the object, as an HTTP route. */
  call(request: Request, call: McpCall): Promise<InternalResponse>;
}

const HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };

function json(status: number, body: Json, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });
}
/** A JSON-RPC error. `id` only when the request had a usable one; `message` is always this server's fixed text. */
function rpcError(status: number, id: unknown, code: number, message: string, data?: Json, extra?: Record<string, string>): Response {
  return json(status, { jsonrpc: "2.0", ...(id !== undefined ? { id } : {}), error: { code, message, ...(data ? { data } : {}) } }, extra);
}
const ok = (id: unknown, result: Json) => json(200, { jsonrpc: "2.0", id, result: { resultType: "complete", ...result, _meta: { "io.modelcontextprotocol/serverInfo": MCP_SERVER_INFO } } });

/** The answer to a refusal the gates gave before the operation itself: the transport's, not the tool's. */
function gateRefusal(id: unknown, code: string | undefined): Response | null {
  if (code === "unauthenticated") return rpcError(401, id, MCP_ERRORS.unauthenticated, "Unauthenticated", { code: "unauthenticated" }, { "www-authenticate": 'Bearer realm="composer-authority"' });
  if (code === "forbidden") return rpcError(403, id, MCP_ERRORS.forbidden, "Forbidden", { code: "forbidden" });
  if (code === "authority-unavailable") return rpcError(503, id, MCP_ERRORS.unavailable, "Authority unavailable", { code: "authority-unavailable" });
  return null;
}

/** An `Mcp-Name` value: plain, or the Base64 sentinel `=?base64?…?=` decoded as UTF-8. Null when malformed. */
export function headerValue(raw: string): string | null {
  const m = raw.match(/^=\?base64\?([A-Za-z0-9+/]*={0,2})\?=$/);
  if (!m) return /^[\x21-\x7e](?:[\x20-\x7e]*[\x21-\x7e])?$/.test(raw) ? raw : null;
  try {
    const bytes = Uint8Array.from(atob(m[1]!), (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(bytes);
  } catch {
    return null;
  }
}

/**
 * A request id JSON-RPC requires the response to repeat: so only a plain token or a whole number is accepted, never
 * free text. (`requested` in an unsupported-version error, which the schema requires, is always empty for the same
 * reason: no answer repeats what a client sent.)
 */
const validId = (id: unknown) => (typeof id === "string" && /^[A-Za-z0-9._:-]{1,64}$/.test(id)) || (Number.isSafeInteger(id) as boolean);

/** One MCP request. Every refusal is one of the transport's own answers or a tool result with a closed code. */
export async function handleMcp(request: Request, ctx: McpContext): Promise<{ response: Response; code?: string }> {
  // DNS rebinding: an Origin that is present must be one this server allows.
  const origin = request.headers.get("Origin");
  if (origin !== null && !ctx.allowedOrigins.includes(origin)) return { response: rpcError(403, undefined, MCP_ERRORS.forbidden, "Origin not allowed", { code: "forbidden" }), code: "forbidden" };
  if (request.method !== "POST") return { response: new Response(null, { status: 405, headers: { allow: "POST", "cache-control": "no-store" } }), code: "method" };
  if (!ctx.presented(request)) return { response: gateRefusal(undefined, "unauthenticated")!, code: "unauthenticated" };
  let msg: unknown;
  try {
    msg = await ctx.readBody(request);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "too-large") return { response: rpcError(413, undefined, -32600, "Request too large"), code };
    if (code === "unsupported-media-type") return { response: rpcError(415, undefined, -32600, "Unsupported media type"), code };
    return { response: rpcError(400, undefined, -32700, "Parse error"), code: "parse" };
  }
  if (!isObject(msg) || msg.jsonrpc !== "2.0" || typeof msg.method !== "string" || "result" in msg || "error" in msg) return { response: rpcError(400, undefined, -32600, "Invalid Request"), code: "invalid" };
  if (!("id" in msg)) return { response: rpcError(400, undefined, -32600, "Notifications are not accepted"), code: "notification" };
  if (!validId(msg.id)) return { response: rpcError(400, undefined, -32600, "Invalid Request"), code: "invalid" };
  const id = msg.id;
  const method = msg.method;
  // The request metadata headers mirror the body; each must be present and match it.
  const methodHeader = request.headers.get("Mcp-Method");
  const versionHeader = request.headers.get("MCP-Protocol-Version");
  if (methodHeader === null || versionHeader === null || methodHeader !== method) return { response: rpcError(400, id, -32020, "Header mismatch"), code: "header" };
  if (!["server/discover", "tools/list", "tools/call"].includes(method)) return { response: rpcError(404, id, -32601, "Method not found"), code: "method" };
  const params = msg.params;
  const meta = isObject(params) ? params._meta : undefined;
  const requested = isObject(meta) ? meta["io.modelcontextprotocol/protocolVersion"] : undefined;
  if (!isObject(meta) || typeof requested !== "string" || !isObject(meta["io.modelcontextprotocol/clientCapabilities"])) return { response: rpcError(400, id, -32602, "Invalid params"), code: "params" };
  if (versionHeader !== requested) return { response: rpcError(400, id, -32020, "Header mismatch"), code: "header" };
  if (!MCP_SUPPORTED_VERSIONS.includes(requested)) return { response: rpcError(400, id, -32022, "Unsupported protocol version", { requested: "", supported: [...MCP_SUPPORTED_VERSIONS] }), code: "version" };

  if (method === "server/discover" || method === "tools/list") {
    const r = await ctx.call(request, { op: "mcp-standing", params: {} });
    if (!r.ok) return { response: gateRefusal(id, r.refusal?.code) ?? rpcError(400, id, -32602, "Invalid params"), code: r.refusal?.code };
    if (method === "tools/list") return { response: ok(id, { tools: MCP_TOOLS, ...NO_CACHE }) };
    return {
      response: ok(id, {
        supportedVersions: [...MCP_SUPPORTED_VERSIONS],
        capabilities: { tools: { listChanged: false } },
        ...NO_CACHE,
        instructions: "Read-only discovery from the server authority (composer.agent-interface/1). Every answer is evaluated at its request for this credential and must not be cached. Sessions, surfaces, tools and actions are separate HTTP routes; nothing here renders, acts or commits.",
      }),
    };
  }

  // tools/call: the name must match its header, name a declared tool, and the arguments its input schema.
  const name = (params as Json).name;
  const nameHeader = request.headers.get("Mcp-Name");
  const known = new Set(["_meta", "name", "arguments", "inputResponses", "requestState"]);
  if (typeof name !== "string" || Object.keys(params as Json).some((k) => !known.has(k)) || ("arguments" in (params as Json) && !isObject((params as Json).arguments))) return { response: rpcError(400, id, -32602, "Invalid params"), code: "params" };
  if (nameHeader === null || headerValue(nameHeader) !== name) return { response: rpcError(400, id, -32020, "Header mismatch"), code: "header" };
  const tool = MCP_TOOLS.find((t) => t.name === name);
  if (!tool) return { response: rpcError(400, id, -32602, "Unknown tool"), code: "unknown-tool" };
  const checked = toolCall(tool.name, ((params as Json).arguments ?? {}) as Json);
  if ("issues" in checked) {
    const refusal = { code: "invalid-request", ...(checked.issues.length > 0 ? { fields: checked.issues } : {}), ...(checked.unknown > 0 ? { unknownFields: checked.unknown } : {}) };
    return { response: ok(id, toolResult({ interface: AGENT_INTERFACE, authority: SERVER_AUTHORITY, refused: refusal }, true)), code: "invalid-request" };
  }
  const r = await ctx.call(request, checked.call);
  if (!r.ok) {
    const gate = gateRefusal(id, r.refusal?.code);
    if (gate) return { response: gate, code: r.refusal?.code };
    const { code, fields, unknownFields, detail } = r.refusal ?? { code: "invalid-request" };
    const refusal = { code, ...(fields && fields.length > 0 ? { fields } : {}), ...(unknownFields ? { unknownFields } : {}), ...(detail && Object.keys(detail).length > 0 ? { detail } : {}) };
    return { response: ok(id, toolResult({ interface: AGENT_INTERFACE, authority: SERVER_AUTHORITY, refused: refusal }, true)), code };
  }
  const result = r.result as Json;
  return { response: ok(id, toolResult({ interface: AGENT_INTERFACE, authority: SERVER_AUTHORITY, ...result })) };
}

function toolResult(structured: Json, isError = false) {
  return { content: [{ type: "text", text: JSON.stringify(structured) }], structuredContent: structured, ...(isError ? { isError: true } : {}) };
}
