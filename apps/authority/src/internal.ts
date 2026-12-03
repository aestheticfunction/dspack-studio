/**
 * The Worker's call to a project's object. Only the Worker holds the object binding, so only it can make this call;
 * the principal in it is built from the directory, never from the request (ID-2), and the object checks it against
 * its own identity (ID-5), its fences, and its own roles (ID-3).
 */
import type { AgentPrincipal, Principal } from "./directory";
import type { ExecutionEnv } from "./execution";

export const OPS = [
  "grant-role", "revoke-role", "submit", "submit-packaged", "validate", "approve", "withdraw", "restore", "definitions", "authority", "audit", "fence",
  // S1c: publication and credentials (publishers), and the one agent operation
  "audience-create", "publish", "unpublish", "publications", "credential-issue", "credential-rotate", "credential-revoke", "credentials", "agent-whoami",
  // S2b: the agent's execution routes, and a person's view and settlement of commitments
  "agent-versions", "agent-catalog", "session-open", "session-end", "surface-issue", "tool-call", "action-submit", "commitment-read", "completeness-read",
  "commitments", "commitment-settle",
  // S3: discovery (the HTTP routes and the MCP endpoint's tools, one operation each), and what MCP adds
  "discovery-compositions", "discovery-reference", "discovery-tasks", "discovery-task", "mcp-standing", "mcp-completeness",
] as const;
export type Op = (typeof OPS)[number];

/**
 * How long a principal may be used, and how far in the future its stamp may be (B2). The lifetime bounds how long a
 * request that read the directory before a tenant-level reduction can still be decided under the old standing where
 * the reduction's fence has not reached that object yet (directory.ts). Both are checked inside the object's commit.
 *
 * Configurable for the synthetic pilot (`PRINCIPAL_TTL_MS`, `PRINCIPAL_FUTURE_TOLERANCE_MS`), within fixed limits; a
 * value that is not a whole number in range refuses everything (ID-6). The lifetime counts from a stamp taken before
 * the directory read, on the Worker's clock, and is checked on the object's clock: the bound holds only as far as
 * those clocks agree (README, section 4).
 */
export const PRINCIPAL_LIMITS = { lifetimeMs: { default: 10_000, min: 1_000, max: 10_000 }, futureToleranceMs: { default: 1_000, min: 0, max: 2_000 } } as const;

export interface PrincipalLimits {
  lifetimeMs: number;
  futureToleranceMs: number;
}

export function principalLimits(env: { PRINCIPAL_TTL_MS?: string; PRINCIPAL_FUTURE_TOLERANCE_MS?: string }): PrincipalLimits | null {
  const one = (raw: string | undefined, spec: { default: number; min: number; max: number }) => {
    if (raw === undefined) return spec.default;
    if (typeof raw !== "string" || !/^\d{1,6}$/.test(raw)) return null;
    const n = Number(raw);
    return n >= spec.min && n <= spec.max ? n : null;
  };
  const lifetimeMs = one(env.PRINCIPAL_TTL_MS, PRINCIPAL_LIMITS.lifetimeMs);
  const futureToleranceMs = one(env.PRINCIPAL_FUTURE_TOLERANCE_MS, PRINCIPAL_LIMITS.futureToleranceMs);
  return lifetimeMs === null || futureToleranceMs === null ? null : { lifetimeMs, futureToleranceMs };
}

/** An epoch's principal bounds: what any Worker of its build may be configured with, at most. */
export interface PrincipalBounds {
  lifetimeMs: number;
  toleranceMs: number;
}

/** Bounds within the code's own limits. */
export function validBounds(b: PrincipalBounds): boolean {
  const L = PRINCIPAL_LIMITS;
  return Number.isSafeInteger(b?.lifetimeMs) && Number.isSafeInteger(b?.toleranceMs) && b.lifetimeMs >= L.lifetimeMs.min && b.lifetimeMs <= L.lifetimeMs.max && b.toleranceMs >= L.futureToleranceMs.min && b.toleranceMs <= L.futureToleranceMs.max;
}

/** An epoch recorded before bounds existed counts as the code's maxima: the widest any build could have served. */
export const recordedBounds = (row: { lifetime_ms?: number | null; tolerance_ms?: number | null }): PrincipalBounds => ({
  lifetimeMs: row.lifetime_ms ?? PRINCIPAL_LIMITS.lifetimeMs.max,
  toleranceMs: row.tolerance_ms ?? PRINCIPAL_LIMITS.futureToleranceMs.max,
});

/**
 * Operations the maintenance barrier stops while a toolchain transition is pending (toolchain.ts): those that can
 * create authority. S1c adds publication, credential issuance and credential rotation. Stopping is never barred:
 * withdrawals, publication and credential revocations, role revocations and reads continue. So do creating an
 * audience (it grants nothing by itself) and granting a role (a role binds no toolchain epoch).
 */
export const BARRIER_OPS: readonly Op[] = ["submit", "submit-packaged", "validate", "approve", "restore", "publish", "credential-issue", "credential-rotate"];

/**
 * The only operations an agent's credential reaches (ID-7). Every other operation needs a person. S2b adds S0's
 * execution routes; each checks its own scope in the commit that uses it (decision 183). A pending transition stops
 * opening sessions, issuing surfaces and consequential acceptance, in the object (execution.ts); ending a session,
 * reads, tool calls and recovery continue.
 */
export const AGENT_OPS: readonly Op[] = ["agent-whoami", "agent-versions", "agent-catalog", "session-open", "session-end", "surface-issue", "tool-call", "action-submit", "commitment-read", "completeness-read", "discovery-compositions", "discovery-reference", "discovery-tasks", "discovery-task", "mcp-standing", "mcp-completeness"];

export interface InternalRequest {
  principal: Principal | AgentPrincipal;
  op: Op;
  params: { composition?: string; version?: number; person?: string; role?: string; after?: number; publication?: string; credential?: string; session?: string; tool?: string; key?: string; task?: string; protocol?: "0.9.1" | "1.0"; status?: "pending" | "succeeded" | "failed" | "unknown" };
  /** For a role grant: the person granted, as the directory has them now. */
  target?: { personId: string; epoch: number; status: string };
  /**
   * For credential issuance and rotation: the secret the Worker generated, as its SHA-256 only (and, for issuance, the
   * credential's new id). The plaintext never reaches the object; the Worker returns it to the publisher once.
   */
  issued?: { credentialId: string; secretSha256: string };
  body: unknown;
}

export interface InternalResponse {
  status: number;
  ok: boolean;
  result?: unknown;
  refusal?: { code: string; fields?: Array<{ field: string; code: string }>; unknownFields?: number; detail?: Record<string, unknown> };
  authority?: { generation: number; sequence: number };
  /** The object recorded the fences this request carried (they can leave the directory's outbox). */
  fenced: boolean;
}

export interface ProjectEnv extends ExecutionEnv {
  PROJECTS: DurableObjectNamespace;
  DIRECTORY: D1Database;
  PRINCIPAL_TTL_MS?: string;
  PRINCIPAL_FUTURE_TOLERANCE_MS?: string;
}

export const projectName = (tenantId: string, projectId: string) => `${tenantId}:${projectId}`;

export function projectStub(env: ProjectEnv, tenantId: string, projectId: string): DurableObjectStub {
  return env.PROJECTS.get(env.PROJECTS.idFromName(projectName(tenantId, projectId)));
}

export async function callProject(stub: { fetch(input: string, init?: RequestInit): Promise<Response> }, request: InternalRequest): Promise<InternalResponse> {
  const response = await stub.fetch("https://project.internal/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(request) });
  const body = (await response.json()) as Omit<InternalResponse, "status">;
  return { status: response.status, ...body };
}
