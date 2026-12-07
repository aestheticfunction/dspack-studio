/**
 * The local harness: the bundled authority in the local Worker runtime (workerd, through miniflare), with the
 * bindings the proposed configuration declares (wrangler.jsonc), persisted to a temporary directory so that the
 * stored bytes can be inspected and a restart keeps the state. Nothing is sent to Cloudflare.
 *
 * Identity: the tests generate their own RSA signing key and publish its public half at the issuer's own key address,
 * through the local runtime's outbound handler (`issuer` below), so tokens are verified by the same code and library a
 * deployment would use. There is no bypass.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { buildIdentity } from "../src/build";
import { join } from "node:path";
import { ReadableStream } from "node:stream/web";
import { exportJWK, generateKeyPair, SignJWT, type CryptoKey, type JWK } from "jose";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
// @ts-expect-error: a plain ES module shared with the scripts
import { RUNTIME, ROOT } from "../scripts/bundle.mjs";

export const ISSUER = "https://synthetic-team.cloudflareaccess.com";
export const AUD = "a".repeat(64);
export const SCHEMA = "composer.authority/1";

export interface Keys {
  privateKey: CryptoKey;
  jwk: JWK;
  jwks: string;
}

export async function makeKeys(kid = "test-key"): Promise<Keys> {
  const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
  const jwk = { ...(await exportJWK(publicKey)), kid, alg: "RS256", use: "sig" };
  return { privateKey, jwk, jwks: JSON.stringify({ keys: [jwk] }) };
}

export interface TokenOptions {
  sub: string;
  email: string;
  iss?: string;
  aud?: string;
  type?: string;
  expiresIn?: number;
  issuedAt?: number;
  extra?: Record<string, unknown>;
  kid?: string;
}

/** An Access-shaped application token, signed with the given key. */
export async function token(keys: Keys, o: TokenOptions): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ email: o.email, type: o.type ?? "app", ...(o.extra ?? {}) })
    .setProtectedHeader({ alg: "RS256", kid: o.kid ?? keys.jwk.kid })
    .setIssuer(o.iss ?? ISSUER)
    .setAudience(o.aud ?? AUD)
    .setSubject(o.sub)
    .setIssuedAt(o.issuedAt ?? now)
    .setExpirationTime((o.issuedAt ?? now) + (o.expiresIn ?? 600))
    .sign(keys.privateKey);
}

export interface Authority {
  mf: Miniflare;
  logs: string[];
  dir: string;
  /** `unread`: a body the server must refuse from its declared length without reading it (see `send`). */
  request(method: string, path: string, init?: { token?: string; body?: unknown; raw?: string; headers?: Record<string, string>; unread?: boolean }): Promise<{ status: number; json: any; text: string }>;
  d1(): Promise<D1Database>;
  stub(tenantId: string, projectId: string): Promise<DurableObjectStub>;
  dispose(): Promise<void>;
}

/** The proposed configuration, with its comments removed. */
export function proposedConfig(): any {
  const text = readFileSync(join(ROOT, "wrangler.jsonc"), "utf8");
  return JSON.parse(text.replace(/^\s*\/\/.*$/gm, ""));
}

/**
 * The test trust root (N1): the issuer's key address, answered by the local runtime's outbound handler with keys the
 * test generated. The Worker fetches and verifies exactly as it would from Access; nothing in the bundle changes, and
 * no configuration can supply a key. `serve` returns the key set to publish now (null: the issuer is unreachable).
 */
export function issuer(serve: () => string | null) {
  const fetched: string[] = [];
  const outboundService = (request: Request) => {
    fetched.push(new URL(request.url).href);
    const body = new URL(request.url).href === `${ISSUER}/cdn-cgi/access/certs` ? serve() : null;
    return body === null ? new Response("unavailable", { status: 503 }) : new Response(body, { headers: { "content-type": "application/json" } });
  };
  return { outboundService, fetched };
}

export const PRINCIPAL_ENV = { PRINCIPAL_TTL_MS: "10000", PRINCIPAL_FUTURE_TOLERANCE_MS: "1000" };

export interface Answer {
  status: number;
  headers: Headers;
  json: any;
  text: string;
}

/** How long a body held back waits for its refusal: a refusal takes milliseconds, and a test's timeout is 60 s. */
const UNREAD_WAIT_MS = 20_000;

/**
 * One request to the local runtime, its answer read to the end.
 *
 * `unread` is for a body the server must refuse from its declared length alone (413 `too-large`), before reading any
 * of it. The local runtime sends that refusal as soon as the headers arrive and then closes the connection, so a client
 * still writing the body can meet a write error (EPIPE) before it reads the answer: sent whole, an oversized body races
 * its own refusal, and the request can fail instead of answering. So the length declared is the body's own, but only
 * its first byte is sent (the HTTP client writes no headers without one); the rest is held back until the answer has
 * been read, and is then dropped. Nothing is being written when the connection closes. A server that waited for the body
 * instead of refusing it unread would never answer: after UNREAD_WAIT_MS the request is aborted and fails with that
 * reason, rather than passing or hanging until the test's timeout. (The stream is node:stream/web's, the type the
 * runtime's fetch takes, whichever library a package type-checks this file with.)
 */
export async function send(mf: Miniflare, method: string, path: string, init: { headers?: Record<string, string>; body?: string; unread?: boolean } = {}): Promise<Answer> {
  const headers = { ...(init.headers ?? {}) };
  let body: string | ReadableStream<Uint8Array> | undefined = init.body;
  let answered = () => {};
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (init.unread) {
    const bytes = new TextEncoder().encode(init.body ?? "");
    if (bytes.byteLength < 2) throw new Error("an unread request needs a body to hold back");
    const read = new Promise<void>((resolve) => (answered = resolve));
    headers["content-length"] = String(bytes.byteLength);
    body = new ReadableStream<Uint8Array>({ start: (c) => c.enqueue(bytes.subarray(0, 1)), pull: (c) => read.then(() => c.close()) }, { highWaterMark: 0 });
    timer = setTimeout(() => abort.abort(), UNREAD_WAIT_MS);
  }
  try {
    const response = await mf.dispatchFetch(`http://authority.local${path}`, { method, headers, ...(body === undefined ? {} : { body, duplex: "half" }), ...(timer === undefined ? {} : { signal: abort.signal }) });
    const text = await response.text();
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    return { status: response.status, headers: response.headers as unknown as Headers, json, text };
  } catch (error) {
    if (abort.signal.aborted) throw new Error(`no answer within ${UNREAD_WAIT_MS} ms while the body was held back: the server waited for a body it should refuse unread`);
    throw error;
  } finally {
    clearTimeout(timer);
    answered();
  }
}

export async function startAuthority(o: { file: string; dir: string; env?: Record<string, string>; keys?: Keys; omit?: "DIRECTORY" | "PROJECTS" | "ADAPTERS"; serve?: () => string | null }): Promise<Authority> {
  const logs: string[] = [];
  const config = proposedConfig();
  const env = o.env ?? { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, ...PRINCIPAL_ENV };
  const { outboundService } = issuer(o.serve ?? (() => o.keys?.jwks ?? null));
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: [{ type: "ESModule", path: "authority.mjs", contents: readFileSync(o.file, "utf8") }],
      compatibilityDate: RUNTIME.compatibilityDate,
      compatibilityFlags: RUNTIME.compatibilityFlags,
      durableObjects: Object.fromEntries((config.durable_objects.bindings as Array<{ name: string; class_name: string }>).filter((b) => b.name !== o.omit).map((b) => [b.name, { className: b.class_name, useSQLite: true }])),
      d1Databases: o.omit === "DIRECTORY" ? {} : { [config.d1_databases[0].binding]: "directory" },
      bindings: env,
      outboundService,
      resourcePersistencePath: join(o.dir, "state"),
      handleStructuredLogs: (entry: { message: string }) => logs.push(entry.message),
    } as never),
  );
  await mf.ready;
  const authority: Authority = {
    mf,
    logs,
    dir: o.dir,
    async request(method, path, init = {}) {
      const headers: Record<string, string> = { ...(init.headers ?? {}) };
      if (init.token) headers["Cf-Access-Jwt-Assertion"] = init.token;
      if (method !== "GET" && headers["X-Composer-Request"] === undefined) headers["X-Composer-Request"] = "1";
      let body: string | undefined = init.raw;
      if (init.body !== undefined) {
        body = JSON.stringify({ schema: SCHEMA, ...(init.body as object) });
      }
      if (body !== undefined && headers["content-type"] === undefined) headers["content-type"] = "application/json";
      return send(mf, method, path, { headers, body, unread: init.unread });
    },
    d1: () => mf.getD1Database("DIRECTORY") as unknown as Promise<D1Database>,
    async stub(tenantId, projectId) {
      const ns = (await mf.getDurableObjectNamespace("PROJECTS")) as unknown as DurableObjectNamespace;
      return ns.get(ns.idFromName(`${tenantId}:${projectId}`));
    },
    dispose: () => mf.dispose(),
  };
  return authority;
}

/** The directory migrations, in order, statement by statement (each is on one line). */
export async function migrateDirectory(db: D1Database): Promise<void> {
  for (const file of readdirSync(join(ROOT, "migrations/d1")).filter((f) => f.endsWith(".sql")).sort()) {
    const sql = readFileSync(join(ROOT, "migrations/d1", file), "utf8");
    for (const line of sql.split("\n")) if (line.trim() && !line.startsWith("--")) await db.prepare(line).run();
  }
}

/** A bundle's build identity, as a deployment preflight computes it: its source digest and its lock (build.ts). */
export const buildOf = (lockJson: unknown, sourceSha256: string) => buildIdentity(lockJson, sourceSha256);

/** The principal bounds an epoch records for Workers configured with `env` (S1c): exactly their configured limits. */
export const boundsOf = (env: Record<string, string> = PRINCIPAL_ENV) => ({ lifetimeMs: Number(env.PRINCIPAL_TTL_MS ?? 10_000), toleranceMs: Number(env.PRINCIPAL_FUTURE_TOLERANCE_MS ?? 1_000) });

export const hex = (n = 32) => [...crypto.getRandomValues(new Uint8Array(n / 2))].map((b) => b.toString(16).padStart(2, "0")).join("");

/**
 * The documented bootstrap (S0 4.7): the account owner creates the first tenant and its first tenant admin with a
 * directory statement. The admin is invited by email; their first verified sign-in binds their subject.
 */
export async function bootstrap(db: D1Database, adminEmail: string): Promise<{ tenantId: string; adminId: string }> {
  const tenantId = hex();
  const adminId = hex();
  const at = new Date().toISOString();
  await db.batch([
    db.prepare(`INSERT INTO tenants (tenant_id, slug, status, created_at) VALUES (?1, ?2, 'active', ?3)`).bind(tenantId, `t${tenantId.slice(0, 8)}`, at),
    db.prepare(`INSERT INTO people (person_id, tenant_id, email_lower, status, created_at) VALUES (?1, ?2, ?3, 'invited', ?4)`).bind(adminId, tenantId, adminEmail, at),
    db.prepare(`INSERT INTO tenant_admins (tenant_id, person_id, granted_at) VALUES (?1, ?2, ?3)`).bind(tenantId, adminId, at),
  ]);
  return { tenantId, adminId };
}

/** Every file under a directory, as bytes (the persisted SQLite databases, their journals and anything else). */
export function persistedBytes(dir: string): Array<{ file: string; bytes: Buffer }> {
  const out: Array<{ file: string; bytes: Buffer }> = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else out.push({ file: p, bytes: readFileSync(p) });
    }
  };
  walk(dir);
  return out;
}
