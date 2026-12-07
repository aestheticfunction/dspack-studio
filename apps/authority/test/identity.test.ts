/**
 * Identity and request discipline (ID-1, ID-6, acceptance criteria 2 and 9): only a verified Access token for a
 * person counts; anything else, and a Worker without its configuration or bindings, is refused.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { base64url, SignJWT, UnsecuredJWT } from "jose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AUD, ISSUER, makeKeys, migrateDirectory, startAuthority, token } from "./harness";
import { World, type Person, type Tenant } from "./world";

let w: World;
let t: Tenant;
let projectId: string;
let alice: Person;

beforeAll(async () => {
  w = await World.create();
  t = await w.tenant("ident");
  projectId = await t.project("pilot");
  alice = await t.person("alice");
  await t.grant(projectId, alice, "viewer");
});
afterAll(() => w.dispose({ remove: true }));

const read = (tok: string | undefined, headers?: Record<string, string>) => w.a.request("GET", t.path(projectId, "definitions"), { token: tok, headers });

describe("ID-1: identity is a verified signature", () => {
  it("a valid token for a person with a role is accepted (the control)", async () => {
    const r = await read(await alice.token());
    expect(r.status).toBe(200);
  });

  it("no token, and identity headers alone, are refused", async () => {
    for (const headers of <Array<Record<string, string>>>[{}, { "Cf-Access-Authenticated-User-Email": alice.email }, { "X-Forwarded-User": alice.sub }, { Cookie: `CF_Authorization=${await alice.token()}` }]) {
      const r = await read(undefined, headers);
      expect(r.status).toBe(401);
      expect(r.json.refusal).toEqual({ code: "unauthenticated" });
    }
  });

  it("a token signed by another key, even with the right key id, is refused", async () => {
    const other = await makeKeys("test-key");
    expect((await read(await token(other, { sub: alice.sub, email: alice.email }))).status).toBe(401);
  });

  it("an expired token is refused", async () => {
    const past = Math.floor(Date.now() / 1000) - 3600;
    expect((await read(await token(w.keys, { sub: alice.sub, email: alice.email, issuedAt: past, expiresIn: 60 }))).status).toBe(401);
  });

  it("a token for another audience or from another issuer is refused", async () => {
    expect((await read(await token(w.keys, { sub: alice.sub, email: alice.email, aud: "b".repeat(64) }))).status).toBe(401);
    expect((await read(await token(w.keys, { sub: alice.sub, email: alice.email, iss: "https://other-team.cloudflareaccess.com" }))).status).toBe(401);
  });

  it("an unsigned token, and one signed with HS256 using the public key as the secret, are refused", async () => {
    const now = Math.floor(Date.now() / 1000);
    const unsigned = new UnsecuredJWT({ email: alice.email, type: "app" }).setIssuer(ISSUER).setAudience(AUD).setSubject(alice.sub).setIssuedAt(now).setExpirationTime(now + 600).encode();
    expect((await read(unsigned)).status).toBe(401);
    const secret = new TextEncoder().encode(JSON.stringify(w.keys.jwk));
    const hs = await new SignJWT({ email: alice.email, type: "app" }).setProtectedHeader({ alg: "HS256", kid: "test-key" }).setIssuer(ISSUER).setAudience(AUD).setSubject(alice.sub).setIssuedAt(now).setExpirationTime(now + 600).sign(secret);
    expect((await read(hs)).status).toBe(401);
  });

  it("a token whose payload was edited after signing is refused", async () => {
    const [h, , s] = (await alice.token()).split(".");
    const now = Math.floor(Date.now() / 1000);
    const forged = base64url.encode(JSON.stringify({ iss: ISSUER, aud: AUD, sub: t.admin.sub, email: t.admin.email, type: "app", iat: now, exp: now + 600 }));
    expect((await read(`${h}.${forged}.${s}`)).status).toBe(401);
  });

  it("a service token (common_name), a non-application token, and one without a subject or email are refused", async () => {
    expect((await read(await token(w.keys, { sub: alice.sub, email: alice.email, extra: { common_name: "svc.access" } }))).status).toBe(401);
    expect((await read(await token(w.keys, { sub: alice.sub, email: alice.email, type: "org" }))).status).toBe(401);
    expect((await read(await token(w.keys, { sub: "", email: alice.email }))).status).toBe(401);
    expect((await read(await token(w.keys, { sub: alice.sub, email: "" }))).status).toBe(401);
  });

  it("a token with an unknown key id is refused", async () => {
    expect((await read(await token(w.keys, { sub: alice.sub, email: alice.email, kid: "another-key" }))).status).toBe(401);
  });

  it("a verified person the directory does not know has no standing (criterion 2)", async () => {
    const stranger = w.stranger("stranger");
    expect((await w.call(stranger, "GET", t.path(projectId, "definitions"))).status).toBe(403);
    const who = await w.call(stranger, "GET", "/admin/v1/whoami");
    expect(who.json.result.people).toEqual([]);
  });

  it("an invited person is bound by subject at first sign-in; afterwards the email alone is not enough", async () => {
    const bob = await t.person("bob");
    await t.grant(projectId, bob, "viewer");
    expect((await w.call(bob, "GET", t.path(projectId, "definitions"))).status).toBe(200);
    // The same email under another subject (a new Access identity) has no standing until an admin binds it.
    const impostor = await token(w.keys, { sub: `${bob.sub}-other`, email: bob.email });
    expect((await read(impostor)).status).toBe(403);
  });
});

describe("request discipline", () => {
  const write = (headers: Record<string, string>, body: unknown = { slug: "x-project" }) => w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/projects`, body, headers);

  it("a write without the API's own header, or from an origin not allowed, is refused", async () => {
    expect((await write({ "X-Composer-Request": "" })).status).toBe(403);
    expect((await write({ Origin: "https://elsewhere.example" })).status).toBe(403);
  });

  it("JSON only, the API's schema version, size limits, and no unknown fields", async () => {
    const tok = await t.admin.token();
    const raw = (body: string, headers: Record<string, string> = {}) => w.a.request("POST", `/admin/v1/t/${t.tenantId}/projects`, { token: tok, raw: body, headers: { "content-type": "application/json", ...headers } });
    expect((await raw(JSON.stringify({ schema: "composer.authority/1", slug: "ok-slug" }), { "content-type": "text/plain" })).status).toBe(415);
    expect((await raw(JSON.stringify({ slug: "ok-slug" }))).json.refusal).toEqual({ code: "unsupported-version", fields: [{ field: "schema", code: "required" }] });
    expect((await raw(JSON.stringify({ schema: "composer.authority/2", slug: "ok-slug" }))).json.refusal.code).toBe("unsupported-version");
    expect((await raw("{not json")).json.refusal).toEqual({ code: "invalid-request" });
    // Refused from its declared length, unread: the harness holds the body back (harness.ts `send`).
    const tooLarge = await w.a.request("POST", `/admin/v1/t/${t.tenantId}/projects`, { token: tok, raw: JSON.stringify({ schema: "composer.authority/1", slug: "x".repeat(17 * 1024) }), unread: true });
    expect(tooLarge.status).toBe(413);
    expect(tooLarge.json.refusal).toEqual({ code: "too-large" });
    const unknown = await raw(JSON.stringify({ schema: "composer.authority/1", slug: "ok-slug-2", extra: 1, more: 2 }));
    expect(unknown.json.refusal).toEqual({ code: "invalid-request", unknownFields: 2 });
  });

  it("an unknown route is refused without detail", async () => {
    const r = await w.call(t.admin, "GET", "/admin/v1/nowhere");
    expect(r.status).toBe(400);
    expect(r.json.refusal).toEqual({ code: "invalid-request" });
  });
});

describe("ID-6: missing or malformed configuration, or a missing binding, refuses everything", () => {
  const cases: Array<[string, Record<string, string>]> = [
    ["nothing configured", {}],
    ["no audience", { ACCESS_ISSUER: ISSUER }],
    ["an audience of the wrong shape", { ACCESS_ISSUER: ISSUER, ACCESS_AUD: "not-an-audience" }],
    ["an issuer that is not https", { ACCESS_ISSUER: "http://synthetic-team.cloudflareaccess.com", ACCESS_AUD: AUD }],
    ["a principal lifetime beyond its limit", { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PRINCIPAL_TTL_MS: "20000" }],
    ["a principal lifetime that is not a number", { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PRINCIPAL_TTL_MS: "10s" }],
    ["a future tolerance beyond its limit", { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PRINCIPAL_FUTURE_TOLERANCE_MS: "5000" }],
  ];
  for (const omit of ["DIRECTORY", "PROJECTS"] as const) {
    it(`no ${omit} binding`, async () => {
      const dir = mkdtempSync(join(tmpdir(), "authority-unbound-"));
      const a = await startAuthority({ file: w.file, dir, keys: w.keys, omit });
      try {
        const r = await a.request("GET", "/admin/v1/whoami", { token: await alice.token() });
        expect(r.status).toBe(503);
        expect(r.json.refusal).toEqual({ code: "authority-unavailable" });
      } finally {
        await a.dispose();
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }
  for (const [name, env] of cases) {
    it(name, async () => {
      const dir = mkdtempSync(join(tmpdir(), "authority-unconfigured-"));
      const a = await startAuthority({ file: w.file, dir, env });
      try {
        for (const [method, path] of [["GET", "/admin/v1/whoami"], ["GET", t.path(projectId, "definitions")], ["POST", `/admin/v1/t/${t.tenantId}/projects`], ["GET", "/admin/v1/nowhere"]] as const) {
          const r = await a.request(method, path, { token: await alice.token(), body: method === "POST" ? { slug: "x-y" } : undefined });
          expect(r.status).toBe(503);
          expect(r.json.refusal).toEqual({ code: "authority-unavailable" });
        }
      } finally {
        await a.dispose();
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }
});

describe("N1: the trust root is the issuer's published keys, and nothing else", () => {
  async function started(o: { env?: Record<string, string>; serve: () => string | null }) {
    const dir = mkdtempSync(join(tmpdir(), "authority-n1-"));
    const a = await startAuthority({ file: w.file, dir, env: o.env, serve: o.serve });
    await migrateDirectory(await a.d1());
    return { a, done: async () => (await a.dispose(), rmSync(dir, { recursive: true, force: true })) };
  }
  const who = async (a: Awaited<ReturnType<typeof started>>["a"], tok: string) => (await a.request("GET", "/admin/v1/whoami", { token: tok })).status;

  it("negative control: a key set supplied by configuration is not a trust root; a token signed by it is refused", async () => {
    const attacker = await makeKeys("attacker-key");
    const { a, done } = await started({ env: { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, ACCESS_JWKS: attacker.jwks }, serve: () => w.keys.jwks });
    try {
      expect(await who(a, await token(attacker, { sub: alice.sub, email: alice.email }))).toBe(401);
      expect(await who(a, await token(w.keys, { sub: alice.sub, email: alice.email }))).toBe(200);
    } finally {
      await done();
    }
  });

  it("the bundle has no way to take keys from configuration", () => {
    const text = readFileSync(w.file, "utf8");
    expect(text.includes("ACCESS_JWKS")).toBe(false);
    expect(text.includes("/cdn-cgi/access/certs")).toBe(true);
    // The authority's own code builds no key set; jose's remote key set is the only one (it caches with a local one).
    const auth = readFileSync(new URL("../src/auth.ts", import.meta.url), "utf8");
    expect(/createLocalJWKSet|importJWK|importSPKI|importX509/.test(auth)).toBe(false);
  });

  it("fetches the issuer's keys once and keeps them; refuses every token when they cannot be fetched or read", async () => {
    let fetches = 0;
    const ok = await started({ serve: () => (fetches++, w.keys.jwks) });
    try {
      for (let i = 0; i < 3; i++) expect(await who(ok.a, await alice.token())).toBe(200);
      expect(fetches).toBe(1);
    } finally {
      await ok.done();
    }
    for (const [name, serve] of [["unreachable", () => null], ["an empty key set", () => '{"keys":[]}'], ["not JSON", () => "keys"]] as const) {
      const down = await started({ serve });
      try {
        expect([name, await who(down.a, await alice.token())]).toEqual([name, 401]);
      } finally {
        await down.done();
      }
    }
  });
});
