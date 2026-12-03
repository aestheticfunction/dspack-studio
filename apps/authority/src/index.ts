/**
 * The authority Worker (S1b, S1c). Stateless: it verifies a person's Access token (auth.ts), resolves them in the
 * directory (directory.ts), and routes by resolved ids to the project's object (project.ts), which decides. An agent's
 * request carries a project credential instead (credential.ts): the Worker checks
 * its format, hashes its secret, finds its project from the directory's locator, and the object decides. An agent's
 * credential reaches no administration route, and a person's token reaches no agent route (ID-7). S2b adds S0's
 * agent execution routes (sessions, surfaces, tools, actions, commitments, completeness) and a person's view and
 * settlement of commitments; with `Accept: text/event-stream`, the surface and action routes answer as one short
 * AG-UI run (names and codes, never values).
 *
 * Every request, in order: configuration (missing or malformed refuses everything, ID-6); the route, from a closed
 * table; for writes, the custom request header and the origin; the token; the path's ids (they select, never grant,
 * ID-2); the body (JSON only, size-limited, the API's schema version, then field by field); the directory; the
 * object. Nothing about a request is logged but closed codes and server ids (log.ts), and no refusal repeats a value.
 */
import { a2uiDeliveryEvents, createSseEncoder, EventType, STUDIO_EVENT, type BaseEvent } from "@dspack-studio/agui-bridge/server";
import artifact from "../generated/prepared-gates.json";
import lock from "../prepared-gates.lock.json";
import { accessConfig, verifyPerson, type AccessEnv, type Identity } from "./auth";
import { SOURCE_SHA256 } from "./build";
import { credentialText, newSecret, parseBearer, secretDigest } from "./credential";
import { agentRoute, createProject, disablePerson, enablePerson, fencesDelivered, grantee, invitePerson, newId, projectPrincipal, readToolchain, revokeTenantAdmin, tenantPerson, whoami, type AgentPrincipal, type TenantPerson } from "./directory";
import { createEngine } from "./engine";
import { BARRIER_OPS, callProject, principalLimits, projectStub, type InternalRequest, type InternalResponse, type Op, type ProjectEnv } from "./internal";
import { errorClass, log } from "./log";
import { projectAuthority } from "./project-object";
import { allowedDetail, HTTP_STATUS, Refusal, refusalBody } from "./refusals";
import { COMMITMENT_KEY } from "./execution";
import { check, COMPOSITION_ID, opaque, PROTOCOLS, read, ROLES, SCHEMA } from "./schema";
import { TOOL_NAMES } from "./tasks";
import { TASK_IDS } from "./agent/discovery";
import { handleMcp } from "./agent/mcp";

// Startup: the engine, from the build-time gate preparation verified against its lock. No fallback.
const engine = await createEngine(artifact, lock, SOURCE_SHA256);

export const ProjectAuthority = projectAuthority(() => engine);
export { SyntheticAdapter } from "./adapter-object";

export interface Env extends ProjectEnv, AccessEnv {
  /** Origins a browser may send writes from, comma-separated. Unset: a write that names any origin is refused. */
  ALLOWED_ORIGINS?: string;
}

export const LIMITS = { candidate: 64 * 1024, other: 16 * 1024 } as const;

type Route = {
  name: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string[];
  /** A project operation, or a tenant-level one handled against the directory. */
  op?: Op;
  limit?: number;
  /** The body is the renderer's own message, unmodified: JSON, size-limited, no schema field (S0 5, action acceptance). */
  raw?: true;
  /** May answer as one AG-UI run (`Accept: text/event-stream`). */
  sse?: "surface" | "action";
};

/** The closed route table. `:x` is a path parameter. */
const ROUTES: Route[] = [
  { name: "whoami", method: "GET", path: ["whoami"] },
  { name: "project.create", method: "POST", path: ["t", ":tenant", "projects"] },
  { name: "person.invite", method: "POST", path: ["t", ":tenant", "people"] },
  { name: "person.disable", method: "POST", path: ["t", ":tenant", "people", ":person", "disable"] },
  { name: "person.enable", method: "POST", path: ["t", ":tenant", "people", ":person", "enable"] },
  { name: "admin.revoke", method: "DELETE", path: ["t", ":tenant", "admins", ":person"] },
  { name: "role.grant", method: "PUT", path: ["t", ":tenant", "p", ":project", "members", ":person"], op: "grant-role" },
  { name: "role.revoke", method: "DELETE", path: ["t", ":tenant", "p", ":project", "members", ":person", ":role"], op: "revoke-role" },
  { name: "candidate.submit", method: "POST", path: ["t", ":tenant", "p", ":project", "candidates"], op: "submit", limit: LIMITS.candidate },
  { name: "candidate.packaged", method: "POST", path: ["t", ":tenant", "p", ":project", "candidates", "packaged"], op: "submit-packaged" },
  { name: "definition.validate", method: "POST", path: ["t", ":tenant", "p", ":project", "definitions", ":composition", ":version", "validations"], op: "validate" },
  { name: "definition.approve", method: "POST", path: ["t", ":tenant", "p", ":project", "definitions", ":composition", ":version", "approvals"], op: "approve" },
  { name: "definition.withdraw", method: "POST", path: ["t", ":tenant", "p", ":project", "definitions", ":composition", ":version", "withdrawals"], op: "withdraw" },
  { name: "definition.restore", method: "POST", path: ["t", ":tenant", "p", ":project", "definitions", ":composition", ":version", "restorations"], op: "restore" },
  { name: "read.definitions", method: "GET", path: ["t", ":tenant", "p", ":project", "definitions"], op: "definitions" },
  { name: "read.authority", method: "GET", path: ["t", ":tenant", "p", ":project", "authority"], op: "authority" },
  { name: "read.audit", method: "GET", path: ["t", ":tenant", "p", ":project", "audit"], op: "audit" },
  // S1c: publication and credentials (publishers)
  { name: "audience.create", method: "POST", path: ["t", ":tenant", "p", ":project", "audiences"], op: "audience-create" },
  { name: "publication.create", method: "POST", path: ["t", ":tenant", "p", ":project", "publications"], op: "publish" },
  { name: "publication.revoke", method: "DELETE", path: ["t", ":tenant", "p", ":project", "publications", ":publication"], op: "unpublish" },
  { name: "read.publications", method: "GET", path: ["t", ":tenant", "p", ":project", "publications"], op: "publications" },
  { name: "credential.issue", method: "POST", path: ["t", ":tenant", "p", ":project", "credentials"], op: "credential-issue" },
  { name: "credential.rotate", method: "POST", path: ["t", ":tenant", "p", ":project", "credentials", ":credential", "rotation"], op: "credential-rotate" },
  { name: "credential.revoke", method: "DELETE", path: ["t", ":tenant", "p", ":project", "credentials", ":credential"], op: "credential-revoke" },
  { name: "read.credentials", method: "GET", path: ["t", ":tenant", "p", ":project", "credentials"], op: "credentials" },
  // S2b: unknown outcomes, read and settled by an approver
  { name: "read.commitments", method: "GET", path: ["t", ":tenant", "p", ":project", "commitments"], op: "commitments" },
  { name: "commitment.settle", method: "POST", path: ["t", ":tenant", "p", ":project", "commitments", ":key", "settlement"], op: "commitment-settle" },
];

/**
 * The agent routes: S1c's whoami, S0's S2b execution routes, and S3's discovery routes. The project comes from the
 * credential, so no path names it. The MCP endpoint (`/agent/v1/mcp`) is its own transport (agent/mcp.ts), delegating
 * to the discovery and completeness operations below.
 */
const AGENT_ROUTES: Route[] = [
  { name: "agent.whoami", method: "GET", path: ["whoami"], op: "agent-whoami" },
  { name: "agent.versions", method: "GET", path: ["versions"], op: "agent-versions" },
  { name: "agent.catalog", method: "GET", path: ["catalogs", ":protocol"], op: "agent-catalog" },
  { name: "session.open", method: "POST", path: ["sessions"], op: "session-open" },
  { name: "session.end", method: "DELETE", path: ["sessions", ":session"], op: "session-end" },
  { name: "surface.issue", method: "POST", path: ["sessions", ":session", "surfaces"], op: "surface-issue", sse: "surface" },
  { name: "tool.call", method: "POST", path: ["sessions", ":session", "tools", ":tool"], op: "tool-call" },
  { name: "action.submit", method: "POST", path: ["sessions", ":session", "actions"], op: "action-submit", raw: true, sse: "action" },
  { name: "commitment.read", method: "GET", path: ["sessions", ":session", "commitments", ":key"], op: "commitment-read" },
  { name: "completeness.read", method: "GET", path: ["sessions", ":session", "completeness"], op: "completeness-read" },
  // S3: discovery (the discover scope), evaluated in the request
  { name: "discovery.compositions", method: "GET", path: ["compositions"], op: "discovery-compositions" },
  { name: "discovery.reference", method: "POST", path: ["references", "check"], op: "discovery-reference" },
  { name: "discovery.tasks", method: "GET", path: ["tasks"], op: "discovery-tasks" },
  { name: "discovery.task", method: "POST", path: ["tasks", ":task", "check"], op: "discovery-task" },
];

function match(method: string, pathname: string): { route: Route; params: Record<string, string>; agent: boolean } | null {
  const agent = pathname.startsWith("/agent/v1/");
  if (!agent && !pathname.startsWith("/admin/v1/")) return null;
  const segments = pathname.slice((agent ? "/agent/v1/" : "/admin/v1/").length).split("/");
  for (const route of agent ? AGENT_ROUTES : ROUTES) {
    if (route.method !== method || route.path.length !== segments.length) continue;
    const params: Record<string, string> = {};
    if (route.path.every((p, i) => (p.startsWith(":") ? ((params[p.slice(1)] = segments[i]!), segments[i] !== "") : p === segments[i]))) return { route, params, agent };
  }
  return null;
}

const HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };

function answer(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify({ schema: SCHEMA, ...body }), { status, headers: HEADERS });
}

/** The body, if any: JSON only, at most `limit` bytes (counted as read, whatever the headers say). */
async function body(request: Request, limit: number, raw = false): Promise<unknown> {
  const declared = request.headers.get("content-length");
  if (declared !== null && (!/^\d{1,12}$/.test(declared) || Number(declared) > limit)) throw new Refusal("too-large");
  if (!request.body) return undefined;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Refusal("too-large");
    }
    chunks.push(value);
  }
  if (size === 0) return undefined;
  const type = request.headers.get("content-type") ?? "";
  if (!/^application\/json(\s*;\s*charset=utf-8)?$/i.test(type.trim())) throw new Refusal("unsupported-media-type");
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(bytes));
  } catch {
    throw new Refusal("invalid-request");
  }
  // The renderer's own message is passed on as it is; the shared rules read it (composer-core parseActionMessage).
  if (raw) return parsed;
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Refusal("invalid-request");
  // Every body carries the API's schema version (S0 5); it is checked here and not passed on.
  const { schema, ...rest } = parsed as Record<string, unknown>;
  if (schema !== SCHEMA) throw new Refusal("unsupported-version", [{ field: "schema", code: schema === undefined ? "required" : "range" }]);
  return rest;
}

/** A route's body must be absent or carry no fields at all. */
function empty(b: unknown): void {
  if (b !== undefined) read(b, {});
}

function requireAdmin(person: TenantPerson): void {
  if (!person.tenantAdmin) throw new Refusal("forbidden");
}

/**
 * Deliver a reduction's fences to each project's object, directly. Each object records the fence (with every other
 * fence still outstanding for it) before it decides anything else; a delivered fence leaves the outbox. A project
 * whose object cannot be reached keeps its fence in the outbox, carried by the next request to that project.
 */
async function fanOut(env: Env, actor: TenantPerson, projects: Array<{ projectId: string }>): Promise<{ fenced: number; of: number; complete: boolean }> {
  let fenced = 0;
  // A fence needs no particular toolchain (it only refuses), so it is delivered whatever the toolchain state.
  const toolchain = (await readToolchain(env.DIRECTORY)) ?? { epoch: 0, build: "", transition: false, lifetimeMs: 0, toleranceMs: 0 };
  await Promise.all(
    projects.map(async ({ projectId }) => {
      try {
        const { results } = await env.DIRECTORY.prepare(`SELECT person_id, epoch FROM fence_outbox WHERE project_id = ?1`).bind(projectId).all<{ person_id: string; epoch: number }>();
        const fences = results.map((f) => ({ personId: f.person_id, epoch: f.epoch }));
        if (fences.length === 0) {
          fenced++;
          return;
        }
        const r = await callProject(projectStub(env, actor.tenantId, projectId), { principal: { kind: "person", ...actor, projectId, fences, readAt: Date.now(), toolchain }, op: "fence", params: {}, body: undefined });
        if (r.fenced) {
          await fencesDelivered(env.DIRECTORY, projectId, fences);
          fenced++;
        }
      } catch (error) {
        log("error", { op: "fence", projectId, errorClass: errorClass(error) });
      }
    }),
  );
  log("fence.fanout", { tenantId: actor.tenantId, personId: actor.personId, fenced, of: projects.length });
  return { fenced, of: projects.length, complete: fenced === projects.length };
}

async function tenantOperation(name: string, env: Env, identity: Identity, params: Record<string, string>, b: unknown): Promise<unknown> {
  if (name === "whoami") {
    empty(b);
    return { people: await whoami(env.DIRECTORY, identity) };
  }
  const tenantId = opaque(params.tenant);
  const actor = await tenantPerson(env.DIRECTORY, tenantId, identity);
  requireAdmin(actor);
  switch (name) {
    // Raising standing, or creating anything, is this build's only if the active toolchain epoch names it (S1c).
    case "project.create":
      return createProject(env.DIRECTORY, actor, read<{ slug: string }>(b, { slug: check.slug }).slug, engine.build);
    case "person.invite":
      return invitePerson(env.DIRECTORY, actor, read<{ email: string }>(b, { email: check.email }).email, engine.build);
    case "person.enable":
      empty(b);
      return enablePerson(env.DIRECTORY, actor, opaque(params.person), engine.build);
    case "person.disable":
    case "admin.revoke": {
      empty(b);
      const target = opaque(params.person);
      const reduced = name === "person.disable" ? await disablePerson(env.DIRECTORY, actor, target) : await revokeTenantAdmin(env.DIRECTORY, actor, target);
      // A reduction that changed nothing (it had already happened) still resumes any outstanding delivery.
      const delivery = await fanOut(env, actor, reduced.fences);
      return { outcome: reduced.outcome, changed: reduced.changed, epoch: reduced.epoch, ...delivery };
    }
  }
  throw new Refusal("invalid-request");
}

async function projectOperation(route: Route, env: Env, identity: Identity, params: Record<string, string>, b: unknown, url: URL): Promise<InternalResponse> {
  const tenantId = opaque(params.tenant);
  const projectId = opaque(params.project);
  const internal: InternalRequest["params"] = {};
  if (params.person !== undefined) internal.person = opaque(params.person);
  if (params.role !== undefined) {
    if (!(ROLES as readonly string[]).includes(params.role)) throw new Refusal("invalid-request", [{ field: "role", code: "range" }]);
    internal.role = params.role;
  }
  if (params.composition !== undefined) {
    if (!COMPOSITION_ID.test(params.composition) || params.composition.length > 100 || !/^[1-9]\d{0,5}$/.test(params.version ?? "")) throw new Refusal("unknown");
    internal.composition = params.composition;
    internal.version = Number(params.version);
  }
  // A publication's or credential's id selects within the project; a malformed one selects nothing.
  for (const k of ["publication", "credential"] as const) {
    if (params[k] === undefined) continue;
    if (!/^[0-9a-f]{32}$/.test(params[k])) throw new Refusal("unknown");
    internal[k] = params[k];
  }
  if (params.key !== undefined) internal.key = commitmentKey(params.key);
  if (route.op === "commitments") {
    const status = url.searchParams.get("status");
    const keys = [...url.searchParams.keys()];
    const bad = status !== null && !["pending", "succeeded", "failed", "unknown"].includes(status);
    if (keys.some((k) => k !== "status") || bad) throw new Refusal("invalid-request", bad ? [{ field: "status", code: "range" }] : [], keys.filter((k) => k !== "status").length);
    if (status !== null) internal.status = status as InternalRequest["params"]["status"];
  } else if (route.op === "audit") {
    const after = url.searchParams.get("after");
    const keys = [...url.searchParams.keys()];
    if (keys.some((k) => k !== "after") || (after !== null && !/^\d{1,15}$/.test(after))) throw new Refusal("invalid-request", after !== null && !/^\d{1,15}$/.test(after) ? [{ field: "after", code: "format" }] : [], keys.filter((k) => k !== "after").length);
    if (after !== null) internal.after = Number(after);
  } else if (url.search !== "") {
    throw new Refusal("invalid-request", [], [...url.searchParams.keys()].length);
  }
  if (route.method === "GET" || route.method === "DELETE") empty(b);
  const principal = await projectPrincipal(env.DIRECTORY, tenantId, projectId, identity, principalLimits(env)!);
  // B1: only the build the directory's active toolchain epoch names may serve a project, and nothing that can create
  // authority runs while a transition is pending. The object checks both again, in its commit.
  if (principal.toolchain.build !== engine.build || (principal.toolchain.transition && BARRIER_OPS.includes(route.op!))) throw new Refusal("authority-unavailable");
  let target: InternalRequest["target"];
  if (route.op === "grant-role") {
    // Tenant admins only; the object checks it again, with the fences, in the commit that grants.
    if (!principal.tenantAdmin) throw new Refusal("forbidden");
    const g = await grantee(env.DIRECTORY, tenantId, internal.person!);
    if (!g) throw new Refusal("unknown");
    target = g;
  }
  // Issuance and rotation (O13): the secret is generated here, from the cryptographic random source, and only its hash
  // goes to the object. The plaintext is returned to the publisher once, in this response, and nowhere else.
  let secret: string | undefined;
  let issued: InternalRequest["issued"];
  if (route.op === "credential-issue" || route.op === "credential-rotate") {
    secret = newSecret();
    issued = { credentialId: route.op === "credential-issue" ? newId() : internal.credential!, secretSha256: await secretDigest(secret) };
  }
  const r = await callProject(projectStub(env, tenantId, projectId), { principal, op: route.op!, params: internal, target, body: b, ...(issued ? { issued } : {}) });
  if (r.fenced) await fencesDelivered(env.DIRECTORY, projectId, principal.fences);
  if (r.ok && secret !== undefined && issued && (r.result as { changed?: boolean })?.changed === true) {
    r.result = { ...(r.result as Record<string, unknown>), credential: credentialText(issued.credentialId, secret) };
  }
  return r;
}

/**
 * An agent's request (S1c). Anything but the exact credential format is `unauthenticated`. So is a credential the
 * directory cannot route (unknown, or revoked in the index), and any credential the object refuses: one identical
 * answer for each. The toolchain is read in the same batch as the locator and checked first, so an unavailable
 * authority answers the same whatever credential is presented.
 */
/** A commitment key from a path segment: percent-encoded (it holds slashes), then exactly the server's own format. */
function commitmentKey(segment: string): string {
  let key: string;
  try {
    key = decodeURIComponent(segment);
  } catch {
    throw new Refusal("unknown-key");
  }
  if (!COMMITMENT_KEY.test(key)) throw new Refusal("unknown-key");
  return key;
}

async function agentOperation(route: Route, request: Request, env: Env, url: URL, params: Record<string, string>): Promise<InternalResponse> {
  const presented = parseBearer(request.headers.get("Authorization"));
  if (!presented) throw new Refusal("unauthenticated");
  let b: unknown;
  if (route.method === "POST") b = await body(request, LIMITS.other, route.raw === true);
  else empty(await body(request, LIMITS.other));
  if (url.search !== "") throw new Refusal("invalid-request", [], [...url.searchParams.keys()].length);
  // The path's ids select within the credential's own project; a malformed one selects nothing.
  const internal: InternalRequest["params"] = {};
  if (params.session !== undefined) {
    if (!/^[0-9a-f]{32}$/.test(params.session)) throw new Refusal("unknown", [{ field: "session", code: "unknown" }]);
    internal.session = params.session;
  }
  if (params.tool !== undefined) {
    if (!TOOL_NAMES.includes(params.tool)) throw new Refusal("unknown", [{ field: "tool", code: "unknown" }]);
    internal.tool = params.tool;
  }
  if (params.task !== undefined) {
    if (!TASK_IDS.includes(params.task)) throw new Refusal("unknown", [{ field: "task", code: "unknown" }]);
    internal.task = params.task;
  }
  if (params.protocol !== undefined) {
    if (!(PROTOCOLS as readonly string[]).includes(params.protocol)) throw new Refusal("unknown", [{ field: "protocolVersion", code: "unknown" }]);
    internal.protocol = params.protocol as InternalRequest["params"]["protocol"];
  }
  if (params.key !== undefined) internal.key = commitmentKey(params.key);
  return callAgent(env, presented, route.op!, internal, b);
}

/** One agent operation for a presented credential: the directory routes it to its project's object, which decides. */
async function callAgent(env: Env, presented: { credentialId: string; secret: string }, op: Op, params: InternalRequest["params"], b: unknown): Promise<InternalResponse> {
  const secretSha256 = await secretDigest(presented.secret);
  const routed = await agentRoute(env.DIRECTORY, presented.credentialId, principalLimits(env)!);
  if (routed.toolchain.build !== engine.build) throw new Refusal("authority-unavailable");
  if (!routed.locator) throw new Refusal("unauthenticated");
  const principal: AgentPrincipal = { kind: "agent", tenantId: routed.locator.tenantId, projectId: routed.locator.projectId, credentialId: presented.credentialId, secretSha256, readAt: routed.readAt, toolchain: routed.toolchain };
  return callProject(projectStub(env, principal.tenantId, principal.projectId), { principal, op, params, body: b });
}

/** The MCP endpoint (S3): the transport is agent/mcp.ts; each tool is one agent operation, called as a route calls it. */
function mcp(request: Request, env: Env) {
  return handleMcp(request, {
    allowedOrigins: (env.ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
    presented: (r) => parseBearer(r.headers.get("Authorization")) !== null,
    readBody: (r) => body(r, LIMITS.other, true),
    async call(r, c) {
      try {
        return await callAgent(env, parseBearer(r.headers.get("Authorization"))!, c.op, c.params, c.body);
      } catch (error) {
        if (error instanceof Refusal) return { status: HTTP_STATUS[error.code], ok: false, refusal: refusalBody(error) as InternalResponse["refusal"], fenced: false };
        throw error;
      }
    },
  });
}

/**
 * One short AG-UI run for a surface or an action (S0 5, AG-UI): RUN_STARTED; the A2UI batch as a `generate_a2ui` tool
 * result, or the action's outcome as `studio.action.*` events; RUN_FINISHED (or RUN_ERROR for a surface the object
 * refused). Names, ids and codes only: never a value, never a reason. A refused action carries what the JSON answer
 * carries, read again against the closed detail vocabulary (allowedDetail): so a client that lost an answer and retries
 * learns its own commitment key and status (the duplicate's detail), which is also the event's actionId, as it was for
 * the accepted and pending events it missed. Another session's key is never in it (the project adds none).
 */
function aguiRun(route: Route, request: Request, r: InternalResponse, params: Record<string, string>): Response {
  const encoder = createSseEncoder(request.headers.get("Accept") ?? undefined);
  const threadId = params.session ?? "session";
  const runId = newId();
  const result = (r.result ?? {}) as Record<string, any>;
  const custom = (name: string, value: Record<string, unknown>) => ({ type: EventType.CUSTOM, name, value }) as BaseEvent;
  const events: BaseEvent[] = [{ type: EventType.RUN_STARTED, threadId, runId } as BaseEvent];
  if (route.sse === "surface") {
    if (r.ok) events.push(...a2uiDeliveryEvents(result.messages as Array<Record<string, unknown>>, `${result.surfaceId as string}-a2ui`));
    else events.push({ type: EventType.RUN_ERROR, message: r.refusal?.code ?? "refused", code: r.refusal?.code } as BaseEvent);
  } else if (r.ok) {
    const actionId = (result.commitment?.key as string | undefined) ?? runId;
    events.push(custom(STUDIO_EVENT.actionAccepted, { actionId, name: result.action, consequential: result.consequential === true }));
    if (result.commitment) events.push(custom(STUDIO_EVENT.actionPending, { actionId, name: result.action, status: result.commitment.status }));
  } else {
    const detail = allowedDetail(r.refusal?.detail, COMMITMENT_KEY);
    events.push(custom(STUDIO_EVENT.actionRejected, { actionId: detail?.key ?? runId, code: r.refusal?.code ?? "refused", ...(detail ?? {}) }));
  }
  if (!(route.sse === "surface" && !r.ok)) events.push({ type: EventType.RUN_FINISHED, threadId, runId } as BaseEvent);
  return new Response(events.map((e) => encoder.encode(e)).join(""), { status: 200, headers: { "content-type": encoder.contentType, "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

async function handle(request: Request, env: Env): Promise<{ status: number; body: Record<string, unknown>; route: string; code?: string; response?: Response }> {
  const config = accessConfig(env);
  if (!config || !env.DIRECTORY || !env.PROJECTS || !env.ADAPTERS || !principalLimits(env)) throw Object.assign(new Refusal("authority-unavailable"), { route: "none" });
  const url = new URL(request.url);
  if (url.pathname === "/agent/v1/mcp") {
    // ID-7: the MCP endpoint reads only the credential, like every agent route.
    try {
      if (url.search !== "") return { status: 400, body: {}, route: "mcp", code: "invalid-request", response: new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32600, message: "Invalid Request" } }), { status: 400, headers: HEADERS }) };
      const m = await mcp(request, env);
      return { status: m.response.status, body: {}, route: "mcp", ...(m.code ? { code: m.code } : {}), response: m.response };
    } catch (error) {
      throw Object.assign(error instanceof Error ? error : new Error("unknown"), { route: "mcp" });
    }
  }
  const found = match(request.method, url.pathname);
  if (!found) throw Object.assign(new Refusal("invalid-request"), { route: "none" });
  const { route, params, agent } = found;
  try {
    if (agent) {
      // ID-7: the agent routes read only the credential; an Access token here is not looked at.
      const r = await agentOperation(route, request, env, url, params);
      if (route.sse && (request.headers.get("Accept") ?? "").includes("text/event-stream") && r.refusal?.code !== "unauthenticated") return { status: 200, body: {}, route: route.name, ...(r.ok ? {} : { code: r.refusal?.code }), response: aguiRun(route, request, r, params) };
      if (!r.ok) return { status: r.status, body: { ok: false, refusal: r.refusal?.code === "unauthenticated" ? { code: "unauthenticated" } : r.refusal }, route: route.name, code: r.refusal?.code };
      return { status: 200, body: { ok: true, result: r.result, authority: r.authority }, route: route.name };
    }
    if (route.method !== "GET") {
      // A write needs the API's own header, which a cross-site form cannot send, and an allowed origin if any.
      if (request.headers.get("X-Composer-Request") !== "1") throw new Refusal("forbidden");
      const origin = request.headers.get("Origin");
      const allowed = (env.ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean);
      if (origin !== null && !allowed.includes(origin)) throw new Refusal("forbidden");
    }
    const identity = await verifyPerson(request, config);
    if (!identity) throw new Refusal("unauthenticated");
    const b = await body(request, route.limit ?? LIMITS.other);
    if (!route.op) return { status: 200, body: { ok: true, result: await tenantOperation(route.name, env, identity, params, b) }, route: route.name };
    const r = await projectOperation(route, env, identity, params, b, url);
    if (!r.ok) return { status: r.status, body: { ok: false, refusal: r.refusal }, route: route.name, code: r.refusal?.code };
    return { status: 200, body: { ok: true, result: r.result, authority: r.authority }, route: route.name };
  } catch (error) {
    throw Object.assign(error instanceof Error ? error : new Error("unknown"), { route: route.name });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const requestId = newId();
    try {
      const { status, body, route, code, response } = await handle(request, env);
      log("request", { requestId, route, status, ...(code ? { code } : {}) });
      return response ?? answer(status, body);
    } catch (error) {
      const route = (error as { route?: string }).route ?? "none";
      if (error instanceof Refusal) {
        const status = HTTP_STATUS[error.code];
        log("request", { requestId, route, status, code: error.code });
        return answer(status, { ok: false, refusal: refusalBody(error) });
      }
      log("error", { requestId, route, errorClass: errorClass(error) });
      return answer(503, { ok: false, refusal: { code: "authority-unavailable" } });
    }
  },
};
