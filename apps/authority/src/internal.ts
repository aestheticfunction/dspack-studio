/**
 * The Worker's call to a project's object. Only the Worker holds the object binding, so only it can make this call;
 * the principal in it is built from the directory, never from the request (ID-2), and the object checks it against
 * its own identity (ID-5), its fences, and its own roles (ID-3).
 */
import type { Principal } from "./directory";

export const OPS = ["grant-role", "revoke-role", "submit", "submit-packaged", "validate", "approve", "withdraw", "restore", "definitions", "authority", "audit", "fence"] as const;
export type Op = (typeof OPS)[number];

/**
 * How long a principal the Worker read from the directory may be used by an object. It bounds how long a request
 * that read the directory before a tenant-level reduction can still be decided under the old standing, even where
 * the reduction's fence has not reached that object (directory.ts). Checked inside the object's commit.
 */
export const PRINCIPAL_TTL_MS = 10_000;

export interface InternalRequest {
  principal: Principal & { readAt: number };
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
