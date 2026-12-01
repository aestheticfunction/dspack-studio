/**
 * The Worker's call to a project's object. Only the Worker holds the object binding, so only it can make this call;
 * the principal in it is built from the directory, never from the request (ID-2), and the object checks it against
 * its own identity (ID-5), its fences, and its own roles (ID-3).
 */
import type { Principal } from "./directory";

export const OPS = ["grant-role", "revoke-role", "submit", "submit-packaged", "validate", "approve", "withdraw", "restore", "definitions", "authority", "audit", "fence"] as const;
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

/** Operations the maintenance barrier stops while a toolchain transition is pending (toolchain.ts): those that can create authority. */
export const BARRIER_OPS: readonly Op[] = ["submit", "submit-packaged", "validate", "approve", "restore"];

export interface InternalRequest {
  principal: Principal;
  op: Op;
  params: { composition?: string; version?: number; person?: string; role?: string; after?: number };
  /** For a role grant: the person granted, as the directory has them now. */
  target?: { personId: string; epoch: number; status: string };
  body: unknown;
}

export interface InternalResponse {
  status: number;
  ok: boolean;
  result?: unknown;
  refusal?: { code: string; fields?: Array<{ field: string; code: string }>; unknownFields?: number };
  authority?: { generation: number; sequence: number };
  /** The object recorded the fences this request carried (they can leave the directory's outbox). */
  fenced: boolean;
}

export interface ProjectEnv {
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
