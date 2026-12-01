/**
 * Strict request schemas. A body is read field by field against the server's own list of fields; anything else is
 * counted as unknown and never named, and no value is ever repeated back. Every identifier has a fixed format.
 */
import { Refusal, type FieldCode, type FieldIssue } from "./refusals";

type Json = Record<string, unknown>;

export const SCHEMA = "composer.authority/1";
export const PROTOCOLS = ["0.9.1", "1.0"] as const;
export type Protocol = (typeof PROTOCOLS)[number];
export const ROLES = ["viewer", "author", "approver", "publisher"] as const;
export type Role = (typeof ROLES)[number];
export const WITHDRAWAL_REASONS = ["safety", "incorrect", "superseded", "requested", "other"] as const;
/** An agent credential's scopes (O13): closed, and never a wildcard. */
export const SCOPES = ["discover", "session", "act"] as const;
export type Scope = (typeof SCOPES)[number];
/** Credential limits (O13): at most 90 days, and a rotation overlap of at most seven days. */
export const CREDENTIAL_LIMITS = { maxLifetimeMs: 90 * 86_400_000, maxOverlapSeconds: 7 * 86_400 } as const;

/** Opaque server identifiers (tenant, project, person, validation, approval, withdrawal). */
export const OPAQUE_ID = /^[0-9a-f]{32}$/;
/** A composition's own id, as composer-core's loader accepts it. */
export const COMPOSITION_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const SHA = /^[0-9a-f]{64}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}$/;
const SLUG = /^[a-z][a-z0-9-]{1,39}$/;

type Check = (value: unknown) => FieldCode | null;

const str = (re: RegExp): Check => (v) => (typeof v !== "string" ? "type" : re.test(v) ? null : "format");
const oneOf = (list: readonly string[]): Check => (v) => (typeof v !== "string" ? "type" : list.includes(v) ? null : "range");
const nat: Check = (v) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= Number.MAX_SAFE_INTEGER ? null : "type");
const obj: Check = (v) => (typeof v === "object" && v !== null && !Array.isArray(v) ? null : "type");
const ids: Check = (v) => (!Array.isArray(v) ? "type" : v.length < 1 || v.length > 64 ? "range" : v.every((x) => typeof x === "string" && OPAQUE_ID.test(x)) ? null : "format");
/** One or more distinct scopes from the closed set. */
const scopes: Check = (v) => (!Array.isArray(v) ? "type" : v.length < 1 || v.length > SCOPES.length || new Set(v).size !== v.length ? "range" : v.every((x) => typeof x === "string" && (SCOPES as readonly string[]).includes(x)) ? null : "range");
const version: Check = (v) => (Number.isSafeInteger(v) && (v as number) >= 1 && (v as number) <= 999_999 ? null : "type");
const overlap: Check = (v) => (!Number.isSafeInteger(v) ? "type" : (v as number) < 0 || (v as number) > CREDENTIAL_LIMITS.maxOverlapSeconds ? "range" : null);

export const check = { sha: str(SHA), id: str(OPAQUE_ID), protocol: oneOf(PROTOCOLS), role: oneOf(ROLES), email: str(EMAIL), slug: str(SLUG), reason: oneOf(WITHDRAWAL_REASONS), nat, obj, ids, composition: str(COMPOSITION_ID), scopes, version, overlap };

/**
 * Read a body against its fields: every required field present and valid, every optional one valid if present.
 * Refuses with the server's own field names and codes, and a count of fields it does not know.
 */
export function read<T>(body: unknown, required: Record<string, Check>, optional: Record<string, Check> = {}): T {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Refusal("invalid-request");
  const b = body as Json;
  const fields: FieldIssue[] = [];
  for (const [name, c] of Object.entries(required)) {
    if (!(name in b)) fields.push({ field: name, code: "required" });
    else {
      const code = c(b[name]);
      if (code) fields.push({ field: name, code });
    }
  }
  for (const [name, c] of Object.entries(optional)) {
    if (name in b && b[name] !== undefined) {
      const code = c(b[name]);
      if (code) fields.push({ field: name, code });
    }
  }
  const known = new Set([...Object.keys(required), ...Object.keys(optional)]);
  const unknown = Object.keys(b).filter((k) => !known.has(k)).length;
  if (fields.length > 0 || unknown > 0) throw new Refusal("invalid-request", fields, unknown);
  return b as T;
}

/** A path segment that must be an opaque server id, or the request selects nothing. */
export function opaque(segment: string | undefined): string {
  if (!segment || !OPAQUE_ID.test(segment)) throw new Refusal("forbidden");
  return segment;
}
