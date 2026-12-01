/**
 * Independent review probes for authentication and PRIV-1 (untracked; not part of the PR).
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CompactSign, exportJWK, generateKeyPair, SignJWT } from "jose";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
// @ts-expect-error plain ES module
import { bundle, RUNTIME } from "../scripts/bundle.mjs";
import { AUD, ISSUER, hex, makeKeys, migrateDirectory, bootstrap, persistedBytes, proposedConfig, token } from "../test/harness";
import { World, type Person, type Tenant } from "../test/world";

type Json = Record<string, any>;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("AUTH: token shapes the suite does not already send", () => {
  let w: World;
  let t: Tenant;
  let p: string;
  let alice: Person;
  beforeAll(async () => {
    w = await World.create();
    t = await w.tenant("auth");
    p = await t.project("auth");
    alice = await t.person("alice");
    await t.grant(p, alice, "viewer");
  });
  afterAll(() => w.dispose({ remove: true }));
  const get = (headers: Record<string, string>) => w.a.request("GET", t.path(p, "definitions"), { headers });
  const now = () => Math.floor(Date.now() / 1000);
  const sign = (claims: Json, header: Json = {}, key = w.keys.privateKey) =>
    new SignJWT({ email: alice.email, type: "app", ...claims }).setProtectedHeader({ alg: "RS256", kid: w.keys.jwk.kid, ...header }).setIssuer(ISSUER).setAudience(claims.aud ?? AUD).setSubject(claims.sub ?? alice.sub).setIssuedAt(now()).setExpirationTime(now() + 600).sign(key);

  it("control", async () => {
    expect((await get({ "Cf-Access-Jwt-Assertion": await sign({}) })).status).toBe(200);
  });
  it("not yet valid (nbf in the future)", async () => {
    expect((await get({ "Cf-Access-Jwt-Assertion": await sign({ nbf: now() + 300 }) })).status).toBe(401);
  });
  it("the token only in the Access cookie, or in Authorization, is not read", async () => {
    const tok = await sign({});
    expect((await get({ Cookie: `CF_Authorization=${tok}` })).status).toBe(401);
    expect((await get({ Authorization: `Bearer ${tok}` })).status).toBe(401);
  });
  it("a token carrying its own key (jwk header) and signed by it, or PS256 by the real key's kid, is refused", async () => {
    const other = await generateKeyPair("RS256", { extractable: true });
    const jwk = await exportJWK(other.publicKey);
    expect((await get({ "Cf-Access-Jwt-Assertion": await sign({}, { jwk }, other.privateKey) })).status).toBe(401);
    const ps = await generateKeyPair("PS256", { extractable: true });
    const tok = await new SignJWT({ email: alice.email, type: "app" }).setProtectedHeader({ alg: "PS256", kid: w.keys.jwk.kid }).setIssuer(ISSUER).setAudience(AUD).setSubject(alice.sub).setIssuedAt(now()).setExpirationTime(now() + 600).sign(ps.privateKey);
    expect((await get({ "Cf-Access-Jwt-Assertion": tok })).status).toBe(401);
  });
  it("no exp, no iat, an empty common_name, a non-JSON payload", async () => {
    const base = { email: alice.email, type: "app", iss: ISSUER, aud: AUD, sub: alice.sub };
    const raw = (payload: Json | string) => new CompactSign(new TextEncoder().encode(typeof payload === "string" ? payload : JSON.stringify(payload))).setProtectedHeader({ alg: "RS256", kid: w.keys.jwk.kid }).sign(w.keys.privateKey);
    expect((await get({ "Cf-Access-Jwt-Assertion": await raw({ ...base, iat: now() }) })).status).toBe(401);
    expect((await get({ "Cf-Access-Jwt-Assertion": await raw({ ...base, exp: now() + 600 }) })).status).toBe(401);
    expect((await get({ "Cf-Access-Jwt-Assertion": await raw({ ...base, iat: now(), exp: now() + 600, common_name: "" }) })).status).toBe(401);
    expect((await get({ "Cf-Access-Jwt-Assertion": await raw("not json") })).status).toBe(401);
    expect((await get({ "Cf-Access-Jwt-Assertion": await raw({ ...base, iat: now(), exp: now() + 600 }) })).status).toBe(200);
  });
  it("an audience list that includes ours is accepted (as Access issues them); one that does not is refused", async () => {
    expect((await get({ "Cf-Access-Jwt-Assertion": await sign({ aud: [AUD, "b".repeat(64)] }) })).status).toBe(200);
    expect((await get({ "Cf-Access-Jwt-Assertion": await sign({ aud: ["b".repeat(64)] }) })).status).toBe(401);
  });
  it("a person's email claim changing after binding changes nothing; another subject with the bound email has no standing", async () => {
    expect((await get({ "Cf-Access-Jwt-Assertion": await sign({ email: "someone.else@example.test" }) })).status).toBe(200);
    expect((await get({ "Cf-Access-Jwt-Assertion": await sign({ sub: "another-subject" }) })).status).toBe(403);
  });
  it("a disabled invitee cannot be bound by a first sign-in; re-enabled, they bind once and a second subject cannot take the invitation", async () => {
    const invited = w.stranger("late");
    const r = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people`, { email: invited.email });
    const personId = r.json.result.personId as string;
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${personId}/disable`)).json.result.changed).toBe(true);
    expect((await w.call(invited, "GET", "/admin/v1/whoami")).json.result.people).toEqual([]);
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${personId}/enable`)).json.result.changed).toBe(true);
    const twin: Person = { ...invited, sub: "twin-subject", token: () => token(w.keys, { sub: "twin-subject", email: invited.email }) };
    const both = await Promise.all([w.call(invited, "GET", "/admin/v1/whoami"), w.call(twin, "GET", "/admin/v1/whoami")]);
    const bound = both.map((x) => (x.json.result.people as any[]).length);
    console.info("AUTH concurrent first sign-in, tenants seen by each subject:", bound);
    expect(bound.sort()).toEqual([0, 1]);
  });
});

describe("AUTH: the deployment key path (remote JWKS), locally, with a mocked issuer", () => {
  it("fetches the issuer's keys once, caches them, fails closed when they cannot be fetched, and follows a rotation after jose's cooldown", async () => {
    const dir = mkdtempSync(join(tmpdir(), "probe-jwks-"));
    const file = (await bundle("src/index.ts", join(dir, "authority.mjs"))).outfile;
    const k1 = await makeKeys("k1");
    const k2 = await makeKeys("k2");
    let served: string | null = k1.jwks;
    const fetched: string[] = [];
    const config = proposedConfig();
    const mf = new Miniflare(
      convertV4MiniflareOptions({
        modules: [{ type: "ESModule", path: "authority.mjs", contents: readFileSync(file, "utf8") }],
        compatibilityDate: RUNTIME.compatibilityDate,
        compatibilityFlags: RUNTIME.compatibilityFlags,
        durableObjects: { [config.durable_objects.bindings[0].name]: { className: config.durable_objects.bindings[0].class_name, useSQLite: true } },
        d1Databases: { [config.d1_databases[0].binding]: "directory" },
        // No ACCESS_JWKS: the code path a deployment takes.
        bindings: { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD },
        outboundService: (request: Request) => {
          fetched.push(new URL(request.url).href);
          return served === null ? new Response("down", { status: 503 }) : new Response(served, { headers: { "content-type": "application/json" } });
        },
        handleStructuredLogs: () => {},
      } as never),
    );
    try {
      await mf.ready;
      const db = (await mf.getD1Database("DIRECTORY")) as unknown as D1Database;
      await migrateDirectory(db);
      const email = "remote.admin@example.test";
      await bootstrap(db, email);
      const who = async (keys: typeof k1) => {
        const r = await mf.dispatchFetch("http://authority.local/admin/v1/whoami", { headers: { "Cf-Access-Jwt-Assertion": await token(keys, { sub: "remote-sub", email }) } });
        const body = (await r.json()) as Json;
        return r.status === 200 ? `200:${body.result.people.length}` : String(r.status);
      };
      expect(await who(k1)).toBe("200:1");
      expect(await who(k1)).toBe("200:1");
      expect(await who(k1)).toBe("200:1");
      console.info("JWKS fetches after three verified requests:", fetched);
      expect(fetched).toEqual([`${ISSUER}/cdn-cgi/access/certs`]);
      // Rotation: the issuer now publishes only k2.
      served = k2.jwks;
      const immediately = await who(k2);
      const oldStill = await who(k1);
      await sleep(31_000);
      const afterCooldown = await who(k2);
      const oldAfter = await who(k1);
      console.info("rotation:", { newKeyImmediately: immediately, oldKeyFromCache: oldStill, newKeyAfterCooldown: afterCooldown, oldKeyAfterRefetch: oldAfter, fetches: fetched.length });
      expect(afterCooldown).toBe("200:1");
      expect(oldAfter).toBe("401");
    } finally {
      await mf.dispose();
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);

  it("fails closed when the issuer's keys cannot be fetched at all", async () => {
    const dir = mkdtempSync(join(tmpdir(), "probe-jwks2-"));
    const file = (await bundle("src/index.ts", join(dir, "authority.mjs"))).outfile;
    const k1 = await makeKeys("k1");
    const config = proposedConfig();
    const mf = new Miniflare(
      convertV4MiniflareOptions({
        modules: [{ type: "ESModule", path: "authority.mjs", contents: readFileSync(file, "utf8") }],
        compatibilityDate: RUNTIME.compatibilityDate,
        durableObjects: { [config.durable_objects.bindings[0].name]: { className: config.durable_objects.bindings[0].class_name, useSQLite: true } },
        d1Databases: { [config.d1_databases[0].binding]: "directory" },
        bindings: { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD },
        outboundService: () => new Response("down", { status: 503 }),
        handleStructuredLogs: () => {},
      } as never),
    );
    try {
      await mf.ready;
      const r = await mf.dispatchFetch("http://authority.local/admin/v1/whoami", { headers: { "Cf-Access-Jwt-Assertion": await token(k1, { sub: "s", email: "a@example.test" }) } });
      expect(r.status).toBe(401);
    } finally {
      await mf.dispose();
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});

describe("PRIV-1: canary positions beyond the suite's", () => {
  const M = `prb${hex(16)}`;
  const MHEX = hex(32);
  let w: World;
  const responses: Array<{ what: string; status: number; text: string }> = [];
  beforeAll(async () => {
    w = await World.create();
    const t = await w.tenant("canary2");
    const p = await t.project("canary2");
    const owner = await t.person("owner");
    for (const role of ["viewer", "author", "approver"]) await t.grant(p, owner, role);
    const P = (rest: string) => t.path(p, rest);
    const tok = await owner.token();
    const send = async (what: string, method: string, path: string, init: { raw?: string; headers?: Record<string, string>; body?: unknown; token?: string | null } = {}) => {
      const r = await w.a.request(method, path, { token: init.token === null ? undefined : (init.token ?? tok), raw: init.raw, body: init.body, headers: init.headers });
      responses.push({ what, status: r.status, text: r.text });
    };
    const pk = (id: string) => structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === id && c.version === 1));
    const cand = (definition: Json, extra: Json = {}) => ({ sidecarVersion: "0.2", reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition, ...extra });
    await send("malformed body", "POST", P("candidates/packaged"), { raw: `{"schema":"composer.authority/1","composition":"${M}",`, headers: { "content-type": "application/json" } });
    await send("non-object body", "POST", P("candidates/packaged"), { raw: JSON.stringify([M]), headers: { "content-type": "application/json" } });
    await send("invalid utf-8 + marker", "POST", P("candidates/packaged"), { raw: `\ud800${M}`, headers: { "content-type": "application/json" } });
    await send("content-type", "POST", P("candidates/packaged"), { raw: JSON.stringify({ schema: "composer.authority/1", composition: "hotel-results", version: 1 }), headers: { "content-type": `text/${M}` } });
    await send("request header value", "POST", P("candidates/packaged"), { body: { composition: "hotel-results", version: 1 }, headers: { "X-Composer-Request": M } });
    await send("cookie", "GET", P("definitions"), { headers: { Cookie: `CF_Authorization=${M}; ${M}=1` }, token: null });
    await send("identity headers", "GET", P("definitions"), { headers: { "Cf-Access-Authenticated-User-Email": `${M}@example.test`, "X-Forwarded-For": M, "CF-Connecting-IP": M }, token: null });
    await send("version segment", "POST", P(`definitions/hotel-results/${M}/validations`), { body: { definitionSha256: "0".repeat(64), protocolVersion: "0.9.1" } });
    await send("role segment", "DELETE", P(`members/${owner.personId}/${M}`));
    await send("extra segment", "GET", P(`definitions/${M}/${M}/${M}`));
    await send("encoded path", "GET", `/admin/v1/t/${t.tenantId}/p/${p}/definitions%2F${M}`);
    await send("method", "PATCH", P(`definitions/${M}`), { body: { [M]: M } });
    await send("sidecarVersion", "POST", P("candidates"), { body: cand({ ...pk("project-setup"), status: "approved" }, { sidecarVersion: M }) });
    await send("baseSha256", "POST", P("candidates"), { body: cand({ ...pk("project-setup"), status: "approved" }, { baseSha256: MHEX + MHEX }) });
    await send("expectedSha256", "POST", P("candidates"), { body: cand({ ...pk("project-setup"), status: "approved" }, { expectedSha256: MHEX + MHEX }) });
    await send("definition id", "POST", P("candidates"), { body: cand({ ...pk("project-setup"), status: "approved", id: M }) });
    await send("definition deep unknown key", "POST", P("candidates"), { body: cand({ ...pk("project-setup"), status: "approved", [M]: { [M]: [M] } }) });
    await send("definition status", "POST", P("candidates"), { body: cand({ ...pk("project-setup"), status: M }) });
    await send("oversized", "POST", P("candidates"), { body: cand({ ...pk("project-setup"), status: "approved", summary: M.repeat(4000) }) });
    await send("approve: every field", "POST", P("definitions/hotel-results/1/approvals"), { body: { definitionSha256: M, protocolVersion: M, validationId: M, expectedGeneration: M, approved: M, checks: [M] } });
    await send("restore: ids", "POST", P("definitions/hotel-results/1/restorations"), { body: { definitionSha256: MHEX + MHEX, protocolVersion: "1.0", validationId: MHEX, withdrawalIds: [M, MHEX] } });
    await send("whoami body", "GET", "/admin/v1/whoami", { raw: JSON.stringify({ schema: "composer.authority/1", [M]: M }), headers: { "content-type": "application/json" } });
    // Tokens: verified ones carrying the marker in claims that are read, and unverified ones.
    const keys = w.keys;
    const now = Math.floor(Date.now() / 1000);
    const mk = (claims: Json, sub = owner.sub) => new SignJWT({ email: owner.email, type: "app", ...claims }).setProtectedHeader({ alg: "RS256", kid: keys.jwk.kid }).setIssuer(claims.iss ?? ISSUER).setAudience(AUD).setSubject(sub).setIssuedAt(now).setExpirationTime(now + 600).sign(keys.privateKey);
    await send("token type", "GET", P("definitions"), { token: await mk({ type: M }) });
    await send("token common_name", "GET", P("definitions"), { token: await mk({ common_name: M }) });
    await send("token issuer", "GET", P("definitions"), { token: await mk({ iss: `https://${M}.example` }) });
    await send("token email non-string", "GET", P("definitions"), { token: await mk({ email: { [M]: M } }) });
    await send("token subject, known email", "GET", P("definitions"), { token: await mk({}, M) });
    await send("token garbage", "GET", P("definitions"), { token: `${M}.${M}.${M}` });
    await w.dispose();
  });
  afterAll(() => w.dispose({ remove: true }));

  it("none is accepted as data, and the marker is in no response, no log line and no persisted byte", () => {
    console.info("canary statuses:", responses.map((r) => `${r.what}=${r.status}`).join(", "));
    for (const r of responses) expect([r.what, r.status >= 400 || r.what === "whoami body"]).toEqual([r.what, true]);
    for (const r of responses) for (const m of [M, MHEX]) expect([r.what, r.text.includes(m)]).toEqual([r.what, false]);
    expect(w.a.logs.length).toBeGreaterThan(25);
    for (const line of w.a.logs) for (const m of [M, MHEX]) expect(line.includes(m)).toBe(false);
    const files = persistedBytes(`${w.dir}/state`);
    for (const f of files) for (const m of [M, MHEX]) expect([f.file, f.bytes.includes(Buffer.from(m))]).toEqual([f.file, false]);
    // And the log lines are only the closed shapes.
    const keys = new Set<string>();
    for (const line of w.a.logs) for (const k of Object.keys(JSON.parse(line))) keys.add(k);
    console.info("log keys seen:", [...keys].sort().join(","));
  });
});
