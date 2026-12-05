/**
 * The runner's own API on the product origin, and the one authority route each entry maps to (PUBLICATION.md §6,
 * boundary 2). Nothing else is forwarded: no path prefix, no credential route, no agent route, no tenant
 * administration. A request matches an entry by method and exact segments; each path parameter and each body field
 * is checked against the authority's own formats, and a body may hold only the fields its entry names.
 *
 * Pure: no network, no state. The server (server.ts) applies it before anything is sent to the authority.
 */
import { COMPOSITION_ID, OPAQUE_ID, PROTOCOLS, WITHDRAWAL_REASONS } from "../../authority/src/schema";

type Json = Record<string, unknown>;
export type Method = "GET" | "POST" | "DELETE";

const SHA = /^[0-9a-f]{64}$/;
const SLUG = /^[a-z][a-z0-9-]{1,39}$/;
const isString = (re: RegExp) => (v: unknown) => typeof v === "string" && re.test(v);
const oneOf = (list: readonly string[]) => (v: unknown) => typeof v === "string" && list.includes(v);
const nat = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;
const object = (v: unknown) => typeof v === "object" && v !== null && !Array.isArray(v);
const ids = (v: unknown) => Array.isArray(v) && v.length >= 1 && v.length <= 64 && v.every((x) => typeof x === "string" && OPAQUE_ID.test(x));

type Field = (v: unknown) => boolean;

/** Where an entry goes: an authority admin route in the demonstration's project, or the runner itself. */
export type Target = { kind: "admin"; method: Method; path: (p: Record<string, string>) => string } | { kind: "runner"; op: "session" | "observe" };

export interface Entry {
  name: string;
  method: Method;
  /** Exact segments after /runner/v1/; `:x` is a parameter checked by PARAMS. */
  path: string[];
  /** The body's fields, all required (GET and DELETE take none). */
  body?: Record<string, Field>;
  /** The largest body accepted, in bytes. */
  limit?: number;
  write: boolean;
  target: Target;
}

const PARAMS: Record<string, Field> = {
  composition: isString(COMPOSITION_ID),
  version: (v) => typeof v === "string" && /^[1-9][0-9]{0,5}$/.test(v),
  publication: isString(OPAQUE_ID),
};

const SMALL = 4_096;

export const ENTRIES: readonly Entry[] = Object.freeze<Entry[]>([
  { name: "session", method: "GET", path: ["session"], write: false, target: { kind: "runner", op: "session" } },
  { name: "definitions", method: "GET", path: ["definitions"], write: false, target: { kind: "admin", method: "GET", path: () => "definitions" } },
  { name: "authority", method: "GET", path: ["authority"], write: false, target: { kind: "admin", method: "GET", path: () => "authority" } },
  { name: "publications", method: "GET", path: ["publications"], write: false, target: { kind: "admin", method: "GET", path: () => "publications" } },
  // Send for approval, first call: the final definition. The runner adds the pinned sidecar fields itself.
  { name: "send", method: "POST", path: ["candidates"], body: { definition: object }, limit: 262_144, write: true, target: { kind: "admin", method: "POST", path: () => "candidates" } },
  {
    name: "validate",
    method: "POST",
    path: ["definitions", ":composition", ":version", "validations"],
    body: { definitionSha256: isString(SHA), protocolVersion: oneOf(PROTOCOLS) },
    write: true,
    target: { kind: "admin", method: "POST", path: (p) => `definitions/${p.composition}/${p.version}/validations` },
  },
  {
    name: "approve",
    method: "POST",
    path: ["definitions", ":composition", ":version", "approvals"],
    body: { definitionSha256: isString(SHA), protocolVersion: oneOf(PROTOCOLS), validationId: isString(OPAQUE_ID), expectedGeneration: nat },
    write: true,
    target: { kind: "admin", method: "POST", path: (p) => `definitions/${p.composition}/${p.version}/approvals` },
  },
  {
    name: "withdraw",
    method: "POST",
    path: ["definitions", ":composition", ":version", "withdrawals"],
    body: { definitionSha256: isString(SHA), reasonCode: oneOf(WITHDRAWAL_REASONS) },
    write: true,
    target: { kind: "admin", method: "POST", path: (p) => `definitions/${p.composition}/${p.version}/withdrawals` },
  },
  {
    name: "restore",
    method: "POST",
    path: ["definitions", ":composition", ":version", "restorations"],
    body: { definitionSha256: isString(SHA), protocolVersion: oneOf(PROTOCOLS), validationId: isString(OPAQUE_ID), withdrawalIds: ids },
    write: true,
    target: { kind: "admin", method: "POST", path: (p) => `definitions/${p.composition}/${p.version}/restorations` },
  },
  {
    name: "publish",
    method: "POST",
    path: ["publications"],
    body: { composition: isString(COMPOSITION_ID), version: (v) => Number.isSafeInteger(v) && (v as number) >= 1, definitionSha256: isString(SHA), protocolVersion: oneOf(PROTOCOLS), approvalId: isString(OPAQUE_ID), approvalGeneration: nat, audienceId: isString(OPAQUE_ID) },
    write: true,
    target: { kind: "admin", method: "POST", path: () => "publications" },
  },
  { name: "stop-publishing", method: "DELETE", path: ["publications", ":publication"], write: true, target: { kind: "admin", method: "DELETE", path: (p) => `publications/${p.publication}` } },
  // What agents get: asked by the runner with a key it holds (boundary 3). Never forwarded as an agent route.
  { name: "observe", method: "POST", path: ["observations"], body: { protocolVersion: oneOf(PROTOCOLS), group: isString(SLUG), key: oneOf(["full", "find-only"]) }, write: false, target: { kind: "runner", op: "observe" } },
] as Entry[]);

export type Match = { ok: true; entry: Entry; params: Record<string, string> } | { ok: false; status: 404 | 405 };

/** The entry for a method and a path under /runner/v1/, with its parameters checked. */
export function match(method: string, pathname: string): Match {
  if (!pathname.startsWith("/runner/v1/")) return { ok: false, status: 404 };
  const segments = pathname.slice("/runner/v1/".length).split("/");
  let pathMatched = false;
  for (const entry of ENTRIES) {
    if (entry.path.length !== segments.length) continue;
    const params: Record<string, string> = {};
    let ok = true;
    for (let i = 0; i < segments.length; i++) {
      const want = entry.path[i]!;
      const got = segments[i]!;
      if (want.startsWith(":")) {
        const name = want.slice(1);
        if (!PARAMS[name]!(got)) ok = false;
        else params[name] = got;
      } else if (want !== got) ok = false;
      if (!ok) break;
    }
    if (!ok) continue;
    pathMatched = true;
    if (entry.method === method) return { ok: true, entry, params };
  }
  return { ok: false, status: pathMatched ? 405 : 404 };
}

/** The body, if it holds exactly the entry's fields, each valid. Never echoes what was sent. */
export function readBody(entry: Entry, text: string): { ok: true; body: Json | undefined } | { ok: false } {
  if (!entry.body) return text.length === 0 ? { ok: true, body: undefined } : { ok: false };
  if (text.length > (entry.limit ?? SMALL)) return { ok: false };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false };
  }
  if (!object(parsed)) return { ok: false };
  const body = parsed as Json;
  const keys = Object.keys(body);
  if (keys.length !== Object.keys(entry.body).length) return { ok: false };
  for (const [k, check] of Object.entries(entry.body)) if (!Object.hasOwn(body, k) || !check(body[k])) return { ok: false };
  if (Object.getPrototypeOf(body) !== Object.prototype) return { ok: false };
  return { ok: true, body };
}
