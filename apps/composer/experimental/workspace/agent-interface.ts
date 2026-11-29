/**
 * A local, read-only agent interface (experimental, synthetic): how an independently implemented agent could obtain
 * Composer's machine-readable capabilities, shaped as Model Context Protocol tools over JSON-RPC 2.0, following the
 * stateless MCP revision 2026-07-28: no initialize handshake; server/discover; the protocol version in each request's
 * _meta; resultType on every result; ttlMs and cacheScope on list results.
 *
 * It is a function, not an endpoint. It takes one JSON-RPC message as text and returns one as text; nothing is
 * listened on, published, authenticated or sent anywhere. It reuses the existing interfaces and adds no authority:
 * - the catalog is `discover` then `agentCatalog`: eligible exact versions only, evaluated against the local authority
 *   at each request (browser-local approvals: never server authorization, and said so in every answer);
 * - an exact reference is checked by `authorizeReference`: unknown, altered or ineligible references are refused,
 *   and no other version is ever offered in their place;
 * - task contracts are `contractOf` (declarations only); a task's steps are checked by `selectFor` (fixed or by
 *   declared capability, never by meaning);
 * - completeness is `PlaygroundSession.completeness()` for runs this process holds. A caller can never submit a trace
 *   or a claim to be evaluated: completeness evidence is only what the governed session itself recorded.
 *
 * Nothing here renders a surface, accepts an action or settles a commitment: A2UI surfaces and AG-UI events are a
 * separate path (docs/repositioning/protocol-check/p0/README.md, "Roles").
 */
import { agentCatalog, authorizeReference, discover, type CompositionReference, type DiscoveryContext } from "./discovery";
import { contractOf, selectFor, type ScriptedTask } from "./simulator";
import type { PlaygroundSession } from "./session";

type Json = Record<string, any>;

export const AGENT_INTERFACE_SCHEMA = "composer.local-agent-interface/1";
/** The MCP revision the message shapes follow (its LATEST_PROTOCOL_VERSION at the pinned specification commit). */
export const MCP_PROTOCOL_VERSION = "2026-07-28";
const AUTHORITY = "local-browser: approvals on this device only; never server authorization (decision 90)";

export interface AgentInterfaceContext {
  /** Read at every request, so a withdrawal applies to the next call. */
  discovery: () => DiscoveryContext;
  tasks: ScriptedTask[];
  /** Runs this process holds, by run id (the governed session's id). */
  runs: Map<string, PlaygroundSession>;
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const reference = {
  type: "object",
  required: ["composition", "version", "definitionSha256"],
  additionalProperties: false,
  properties: { composition: { type: "string" }, version: { type: "integer", minimum: 1 }, definitionSha256: { type: "string", pattern: "^[0-9a-f]{64}$" } },
};
/** Every answer is either the tool's result or a refusal saying why; the declared output describes both. */
const envelope = (required: string[]) => ({
  type: "object",
  required: ["schema", "authority"],
  anyOf: [{ required }, { required: ["refused"], properties: { refused: { type: "object", required: ["code", "reason"] } } }],
});

export const TOOLS = [
  {
    name: "list_compositions",
    title: "Eligible compositions",
    description: "The exact composition versions an agent may use now, with their declared data, inputs (names and privacy, never values), actions and states. Evaluated at this request.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    outputSchema: envelope(["authorizationGeneration", "compositions"]),
    annotations: READ_ONLY,
  },
  {
    name: "get_composition",
    title: "One exact composition version",
    description: "The declaration of one exact version, only if it is that definition and eligible now. Never another version in its place.",
    inputSchema: { type: "object", required: ["reference"], additionalProperties: false, properties: { reference } },
    outputSchema: envelope(["composition"]),
    annotations: READ_ONLY,
  },
  {
    name: "list_tasks",
    title: "Task contracts",
    description: "The declared tasks: steps and what each needs, tools, the consequential action, recovery and completion requirements. Declarations only, no behaviour.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    outputSchema: envelope(["tasks"]),
    annotations: READ_ONLY,
  },
  {
    name: "check_task",
    title: "Which exact versions a task's steps would use",
    description: "For each step: fixed (a named composition) or by declared capability (exactly one eligible composition meets the step). Ambiguity or no match is a refusal, never a substitute. Matching is by declarations, not meaning.",
    inputSchema: { type: "object", required: ["task"], additionalProperties: false, properties: { task: { type: "string" } } },
    outputSchema: envelope(["task", "steps"]),
    annotations: READ_ONLY,
  },
  {
    name: "get_task_completeness",
    title: "A run's task completeness",
    description: "Whether a run this process holds accomplished its task, judged only from the run's own governed trace. Takes a run id; never a submitted trace or claim.",
    inputSchema: { type: "object", required: ["run"], additionalProperties: false, properties: { run: { type: "string" } } },
    outputSchema: envelope(["completeness"]),
    annotations: READ_ONLY,
  },
] as const;

const SERVER_INFO = { name: "composer-local-agent-interface", version: "0.1.0" };
/** Authorization is evaluated at every request, so nothing may be cached: a withdrawal applies to the next call. */
const NO_CACHE = { ttlMs: 0, cacheScope: "private" };
const ok = (id: unknown, result: Json) => ({ jsonrpc: "2.0", id, result: { resultType: "complete", ...result, _meta: { "io.modelcontextprotocol/serverInfo": SERVER_INFO } } });
const rpcError = (id: unknown, code: number, message: string, data?: Json) => ({ jsonrpc: "2.0", id, error: { code, message, ...(data ? { data } : {}) } });
const toolResult = (structured: Json, isError = false) => ({ content: [{ type: "text", text: JSON.stringify(structured) }], structuredContent: structured, ...(isError ? { isError: true } : {}) });
const answer = (extra: Json) => ({ schema: AGENT_INTERFACE_SCHEMA, authority: AUTHORITY, ...extra });

/** Arguments are checked against the tool's own input schema: the declared properties, required and nothing else. */
function argumentProblem(tool: (typeof TOOLS)[number], args: Json): string | null {
  const schema = tool.inputSchema as Json;
  for (const k of Object.keys(args)) if (!(k in (schema.properties ?? {}))) return `unknown argument “${k}”`;
  for (const k of schema.required ?? []) if (!(k in args)) return `missing argument “${k}”`;
  if (tool.name === "get_composition") {
    const r = args.reference as Json;
    if (!r || typeof r !== "object") return "reference must be an object";
    for (const k of Object.keys(r)) if (!["composition", "version", "definitionSha256"].includes(k)) return `unknown reference field “${k}”`;
    if (typeof r.composition !== "string" || !Number.isInteger(r.version) || r.version < 1 || typeof r.definitionSha256 !== "string" || !/^[0-9a-f]{64}$/.test(r.definitionSha256)) return "reference must be { composition, version, definitionSha256 }";
  }
  for (const k of ["task", "run"]) if (k in args && typeof args[k] !== "string") return `${k} must be a string`;
  return null;
}

async function call(ctx: AgentInterfaceContext, name: string, args: Json): Promise<{ structured: Json; isError?: boolean }> {
  const d = ctx.discovery();
  switch (name) {
    case "list_compositions": {
      const catalog = agentCatalog(await discover(d));
      return { structured: answer({ authorizationGeneration: catalog.authorizationGeneration, scope: catalog.scope, published: false, compositions: catalog.compositions }) };
    }
    case "get_composition": {
      const ref = args.reference as CompositionReference;
      const auth = await authorizeReference(d, ref);
      if (!auth.ok) return { isError: true, structured: answer({ refused: { code: auth.code, reason: auth.reason, ...(auth.reasons ? { reasons: auth.reasons.map((x) => x.text) } : {}) } }) };
      const found = agentCatalog(await discover(d)).compositions.find((c) => c.reference.composition === ref.composition && c.reference.version === ref.version && c.reference.definitionSha256 === ref.definitionSha256);
      if (!found) return { isError: true, structured: answer({ refused: { code: "ineligible", reason: "not in the agent catalog at this request" } }) };
      return { structured: answer({ composition: found }) };
    }
    case "list_tasks":
      return { structured: answer({ tasks: ctx.tasks.map((t) => contractOf(t)) }) };
    case "check_task": {
      const task = ctx.tasks.find((t) => t.id === args.task);
      if (!task) return { isError: true, structured: answer({ refused: { code: "unknown-task", reason: `no declared task “${String(args.task)}”` } }) };
      const catalog = agentCatalog(await discover(d));
      const steps = Object.entries(task.steps).map(([id, req]) => {
        const s = selectFor(catalog, req, req.title);
        return s.ok
          ? { step: id, mode: s.mode, ok: true, chosen: s.chosen.reference, why: s.why, candidates: s.candidates.map((c) => ({ reference: c.reference, meets: c.meets, unmet: c.unmet })) }
          : { step: id, mode: s.mode, ok: false, refused: s.reason, candidates: s.candidates.map((c) => ({ reference: c.reference, meets: c.meets, unmet: c.unmet })) };
      });
      return { structured: answer({ task: { id: task.id, version: task.version }, authorizationGeneration: catalog.authorizationGeneration, steps }) };
    }
    case "get_task_completeness": {
      const run = ctx.runs.get(String(args.run));
      const c = run?.completeness();
      if (!run || !c) return { isError: true, structured: answer({ refused: { code: "unknown-run", reason: "no run with that id is held here; completeness is never evaluated from a submitted trace" } }) };
      return { structured: answer({ run: String(args.run), completeness: c }) };
    }
  }
  return { isError: true, structured: answer({ refused: { code: "unknown-tool", reason: name } }) };
}

/** One JSON-RPC 2.0 message in, one out (both as text). Notifications get no answer (null). */
export function createAgentInterface(ctx: AgentInterfaceContext) {
  return {
    async handle(text: string): Promise<string | null> {
      let msg: Json;
      try {
        msg = JSON.parse(text);
      } catch {
        return JSON.stringify(rpcError(null, -32700, "Parse error"));
      }
      if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return JSON.stringify(rpcError(msg?.id ?? null, -32600, "Invalid Request"));
      if (!("id" in msg)) return null;
      const id = msg.id;
      // Stateless MCP: every request but server/discover names its protocol version in _meta.
      if (msg.method !== "server/discover") {
        const requested = msg.params?._meta?.["io.modelcontextprotocol/protocolVersion"];
        if (requested !== MCP_PROTOCOL_VERSION) return JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32022, message: "Unsupported protocol version", data: { requested: String(requested ?? ""), supported: [MCP_PROTOCOL_VERSION] } } });
      }
      switch (msg.method) {
        case "server/discover":
          return JSON.stringify(ok(id, { supportedVersions: [MCP_PROTOCOL_VERSION], capabilities: { tools: { listChanged: false } }, ...NO_CACHE, instructions: "Read-only and local. Approvals here are browser-local, never server authorization. Nothing is rendered, acted on or committed through this interface." }));
        case "tools/list":
          return JSON.stringify(ok(id, { tools: TOOLS, ...NO_CACHE }));
        case "tools/call": {
          const name = msg.params?.name;
          const tool = TOOLS.find((t) => t.name === name);
          if (!tool) return JSON.stringify(rpcError(id, -32602, `Unknown tool: ${String(name)}`));
          const args = (msg.params?.arguments ?? {}) as Json;
          const problem = argumentProblem(tool, args);
          if (problem) return JSON.stringify(rpcError(id, -32602, `Invalid arguments for ${tool.name}: ${problem}`));
          const r = await call(ctx, tool.name, args);
          return JSON.stringify(ok(id, toolResult(r.structured, r.isError)));
        }
        default:
          return JSON.stringify(rpcError(id, -32601, `Method not found: ${msg.method}`));
      }
    },
  };
}
