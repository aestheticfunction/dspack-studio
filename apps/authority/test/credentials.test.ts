/**
 * O13, ID-4 and ID-7: agent credentials. Issued, rotated and revoked by a publisher, held by the project's object
 * (D1 only routes), presented as `Authorization: Bearer afc_<id>.<secret>` to the one agent route, which proves
 * authentication and grants nothing. Every failure is the same `unauthenticated`. Run in the local Worker runtime.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callProject, type InternalRequest } from "../src/internal";
import { secretDigest } from "../src/credential";
import { agent, audience, credential, DAY, issue, publisherProject } from "./s1c";
import { World, type Person, type Tenant } from "./world";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let w: World;
let t: Tenant;
let p: string;
let owner: Person;
let aud: string;
beforeAll(async () => {
  w = await World.create();
  ({ t, p, owner } = await publisherProject(w, "cred"));
  aud = await audience(w, t, p, owner, "agents");
});
afterAll(() => w.dispose({ remove: true }));

/** The exact answer every unauthenticated agent request gets: status, headers and body, byte for byte. */
async function answer(credentialText: string | null, headers: Record<string, string> = {}) {
  const r = await agent(w, credentialText, headers);
  return { status: r.status, text: r.text };
}
let UNAUTHENTICATED: { status: number; text: string };

describe("issuance (O13)", () => {
  it("returns the credential once, in its exact format; whoami proves it and says what it is for, never its secret", async () => {
    const c = await credential(w, t, p, owner, aud, { scopes: ["act", "discover"] });
    expect(c.text).toMatch(/^afc_[0-9a-f]{32}\.[A-Za-z0-9_-]{43}$/);
    expect(c.result).toMatchObject({ changed: true, credentialId: c.credentialId, audienceId: aud, scopes: ["discover", "act"], label: "agent" });
    const who = await agent(w, c.text);
    expect(who.status).toBe(200);
    expect(who.json.result).toEqual({ kind: "agent", credentialId: c.credentialId, tenantId: t.tenantId, projectId: p, audienceId: aud, scopes: ["discover", "act"], expiresAt: c.result.expiresAt });
    expect(who.text).not.toContain(c.text.split(".")[1]);
    // The list shows the credential, never a secret or its hash.
    const list = await w.call(owner, "GET", t.path(p, "credentials"));
    const listed = list.json.result.credentials.find((x: { credentialId: string }) => x.credentialId === c.credentialId);
    expect(listed).toMatchObject({ state: "live", scopes: ["discover", "act"], secrets: [{ slot: 1, notAfter: null, live: true }] });
    expect(list.text).not.toContain(c.text.split(".")[1]);
    expect(list.text).not.toContain(await secretDigest(c.text.split(".")[1]!));
  });

  it("needs an expiry within 90 days, closed explicit scopes, and one of the project's audiences", async () => {
    const base = { label: "ci-agent", audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + DAY };
    expect((await issue(w, t, p, owner, { ...base, expiresAt: Date.now() + 91 * DAY })).json.refusal).toEqual({ code: "invalid-request", fields: [{ field: "expiresAt", code: "range" }] });
    expect((await issue(w, t, p, owner, { ...base, expiresAt: Date.now() - 1 })).json.refusal).toEqual({ code: "invalid-request", fields: [{ field: "expiresAt", code: "range" }] });
    for (const scopes of [["*"], [], ["discover", "discover"], ["admin"], "discover"]) expect((await issue(w, t, p, owner, { ...base, scopes })).json.refusal.code).toBe("invalid-request");
    expect((await issue(w, t, p, owner, { ...base, audienceId: "d".repeat(32) })).json.refusal).toEqual({ code: "unknown", fields: [{ field: "audienceId", code: "unknown" }] });
    const { expiresAt: _, ...noExpiry } = base;
    expect((await issue(w, t, p, owner, noExpiry)).json.refusal).toEqual({ code: "invalid-request", fields: [{ field: "expiresAt", code: "required" }] });
    expect((await issue(w, t, p, owner, { ...base, secret: "chosen" })).json.refusal).toEqual({ code: "invalid-request", unknownFields: 1 });
  });

  it("needs the publisher role; a tenant admin may list and revoke, but not issue or rotate", async () => {
    const approver = await t.person("approver");
    for (const role of ["viewer", "author", "approver"]) await t.grant(p, approver, role);
    const body = { label: "ci-agent", audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + DAY };
    expect((await issue(w, t, p, approver, body)).json.refusal).toEqual({ code: "forbidden" });
    expect((await issue(w, t, p, t.admin, body)).json.refusal).toEqual({ code: "forbidden" });
    expect((await w.call(approver, "GET", t.path(p, "credentials"))).json.refusal).toEqual({ code: "forbidden" });
    const c = await credential(w, t, p, owner, aud);
    expect((await w.call(t.admin, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 0 })).json.refusal).toEqual({ code: "forbidden" });
    expect((await w.call(t.admin, "GET", t.path(p, "credentials"))).status).toBe(200);
    expect((await w.call(t.admin, "DELETE", t.path(p, `credentials/${c.credentialId}`))).json.result.changed).toBe(true);
    expect((await agent(w, c.text)).status).toBe(401);
  });
});

describe("one answer for every unauthenticated agent request", () => {
  it("malformed, unknown, wrong secret, wrong id, a person's token, and no credential: byte-identical", async () => {
    const c = await credential(w, t, p, owner, aud);
    const [id, secret] = c.text.slice(4).split(".") as [string, string];
    UNAUTHENTICATED = await answer(null);
    expect(UNAUTHENTICATED.status).toBe(401);
    expect(JSON.parse(UNAUTHENTICATED.text)).toEqual({ schema: "composer.authority/1", ok: false, refusal: { code: "unauthenticated" } });
    const flip = (s: string) => (s[0] === "A" ? "B" : "A") + s.slice(1);
    const cases: Array<[string, string | null, Record<string, string>?]> = [
      ["wrong secret", `afc_${id}.${flip(secret)}`],
      ["unknown id", `afc_${"e".repeat(32)}.${secret}`],
      ["another id with this secret", `afc_${flip(id.replace(/^[a-f]/, "0"))}.${secret}`],
      ["short secret", `afc_${id}.${secret.slice(1)}`],
      ["upper-case id", `afc_${id.toUpperCase()}.${secret}`],
      ["no prefix", `${id}.${secret}`],
      ["padded secret", `afc_${id}.${secret}=`],
    ];
    for (const [name, text] of cases) expect([name, await answer(text)]).toEqual([name, UNAUTHENTICATED]);
    const raw = (authorization: string) => answer(null, { Authorization: authorization });
    // (Whitespace around a header's value is not part of it in HTTP; inside the value, the format is exact.)
    for (const a of [`bearer ${c.text}`, `Bearer  ${c.text}`, `Bearer\t${c.text}`, `Basic ${c.text}`, `Bearer ${c.text}, Bearer ${c.text}`, `Bearer ${c.text}.x`, "Bearer"]) expect([a.slice(0, 12), await raw(a)]).toEqual([a.slice(0, 12), UNAUTHENTICATED]);
    // A person's Access token on the agent route is not looked at (ID-7).
    expect(await answer(null, { "Cf-Access-Jwt-Assertion": await owner.token() })).toEqual(UNAUTHENTICATED);
    // The control: the right credential, with a person's token beside it, is decided by the credential alone.
    expect((await agent(w, c.text, { "Cf-Access-Jwt-Assertion": await owner.token() })).status).toBe(200);
  });

  it("expired, revoked and rotated-out credentials get the same answer, at the next request", async () => {
    const short = await credential(w, t, p, owner, aud, { expiresInMs: 1_500 });
    expect((await agent(w, short.text)).status).toBe(200);
    await sleep(1_700);
    expect(await answer(short.text)).toEqual(UNAUTHENTICATED);
    const revoked = await credential(w, t, p, owner, aud);
    expect((await agent(w, revoked.text)).status).toBe(200);
    await w.call(owner, "DELETE", t.path(p, `credentials/${revoked.credentialId}`));
    expect(await answer(revoked.text)).toEqual(UNAUTHENTICATED);
    const rotated = await credential(w, t, p, owner, aud);
    const r = await w.call(owner, "POST", t.path(p, `credentials/${rotated.credentialId}/rotation`), { overlapSeconds: 0 });
    expect(await answer(rotated.text)).toEqual(UNAUTHENTICATED);
    expect((await agent(w, r.json.result.credential)).status).toBe(200);
  });
});

describe("rotation (O13): an overlap of at most seven days, never past the credential's expiry", () => {
  it("the new secret works at once; the old one until its deadline, then never; the expiry does not move", async () => {
    const c = await credential(w, t, p, owner, aud, { expiresInMs: 20 * DAY });
    const r = await w.call(owner, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 2 });
    expect(r.json.result).toMatchObject({ changed: true, credentialId: c.credentialId, expiresAt: c.result.expiresAt });
    const next = r.json.result.credential as string;
    expect(next.startsWith(`afc_${c.credentialId}.`)).toBe(true);
    expect(next).not.toBe(c.text);
    expect((await agent(w, next)).status).toBe(200);
    expect((await agent(w, c.text)).status).toBe(200);
    // Another rotation during the overlap is refused: at most two secrets are live.
    expect((await w.call(owner, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 0 })).json.refusal).toEqual({ code: "conflict" });
    await sleep(2_200);
    expect(await answer(c.text)).toEqual(UNAUTHENTICATED);
    expect((await agent(w, next)).json.result.expiresAt).toBe(c.result.expiresAt);
    const list = (await w.call(owner, "GET", t.path(p, "credentials"))).json.result.credentials.find((x: { credentialId: string }) => x.credentialId === c.credentialId);
    expect(list.expiresAt).toBe(c.result.expiresAt);
    expect(list.secrets.map((s: { slot: number; live: boolean }) => `${s.slot}:${s.live}`)).toEqual(["1:false", "2:true"]);
  });

  it("an overlap longer than the credential has left ends with the credential; more than seven days is refused", async () => {
    const c = await credential(w, t, p, owner, aud, { expiresInMs: 1_500 });
    const r = await w.call(owner, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 7 * 86_400 });
    expect(r.json.result.previousSecretNotAfter).toBe(c.result.expiresAt);
    expect((await w.call(owner, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 7 * 86_400 + 1 })).json.refusal).toEqual({ code: "invalid-request", fields: [{ field: "overlapSeconds", code: "range" }] });
    await sleep(1_700);
    expect(await answer(c.text)).toEqual(UNAUTHENTICATED);
    expect(await answer(r.json.result.credential)).toEqual(UNAUTHENTICATED);
    // An expired or revoked credential is not rotated.
    expect((await w.call(owner, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 0 })).json.refusal).toEqual({ code: "ineligible" });
  });
});

describe("revocation", () => {
  it("invalidates every secret at the next request; a repeat changes nothing; an unknown credential is unknown", async () => {
    const c = await credential(w, t, p, owner, aud);
    const r = await w.call(owner, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 3_600 });
    expect((await agent(w, c.text)).status).toBe(200);
    expect((await agent(w, r.json.result.credential)).status).toBe(200);
    const revoked = await w.call(owner, "DELETE", t.path(p, `credentials/${c.credentialId}`));
    expect(revoked.json.result).toMatchObject({ changed: true });
    expect(await answer(c.text)).toEqual(UNAUTHENTICATED);
    expect(await answer(r.json.result.credential)).toEqual(UNAUTHENTICATED);
    expect((await w.call(owner, "DELETE", t.path(p, `credentials/${c.credentialId}`))).json.result).toMatchObject({ changed: false, revokedSeq: revoked.json.result.revokedSeq });
    expect((await w.call(owner, "DELETE", t.path(p, `credentials/${"f".repeat(32)}`))).json.refusal).toEqual({ code: "unknown" });
    expect((await w.call(owner, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 0 })).json.refusal).toEqual({ code: "ineligible" });
  });

  it("racing authentication, both orders: an answer decided before the revocation stands, every one after it is refused", async () => {
    for (let round = 0; round < 4; round++) {
      const c = await credential(w, t, p, owner, aud);
      const asks = Array.from({ length: 6 }, () => agent(w, c.text));
      const revoke = w.call(owner, "DELETE", t.path(p, `credentials/${c.credentialId}`));
      const more = Array.from({ length: 6 }, () => agent(w, c.text));
      const [r, ...answers] = await Promise.all([revoke, ...asks, ...more]);
      const at = r.json.result.revokedSeq as number;
      for (const a of answers) {
        if (a.status === 200) expect(a.json.authority.sequence).toBeLessThan(at);
        else expect(a.text).toBe(UNAUTHENTICATED.text);
      }
      expect(await answer(c.text)).toEqual(UNAUTHENTICATED);
    }
  });
});

describe("ID-7: no credential reaches a human route, and nothing else is an agent route", () => {
  it("every administration route refuses a request that carries only a credential", async () => {
    const c = await credential(w, t, p, owner, aud);
    const routes: Array<[string, string]> = [
      ["GET", "/admin/v1/whoami"],
      ["POST", `/admin/v1/t/${t.tenantId}/projects`],
      ["POST", `/admin/v1/t/${t.tenantId}/people`],
      ["PUT", t.path(p, `members/${owner.personId}`)],
      ["GET", t.path(p, "definitions")],
      ["GET", t.path(p, "authority")],
      ["POST", t.path(p, "audiences")],
      ["POST", t.path(p, "publications")],
      ["GET", t.path(p, "credentials")],
      ["POST", t.path(p, "credentials")],
      ["POST", t.path(p, `credentials/${c.credentialId}/rotation`)],
      ["DELETE", t.path(p, `credentials/${c.credentialId}`)],
    ];
    for (const [method, path] of routes) {
      const r = await w.a.request(method, path, { headers: { Authorization: `Bearer ${c.text}` }, ...(method === "GET" || method === "DELETE" ? {} : { body: {} }) });
      expect([method, path, r.status, r.json?.refusal]).toEqual([method, path, 401, { code: "unauthenticated" }]);
    }
    // It still works where it belongs, and was not revoked or rotated by any of that.
    expect((await agent(w, c.text)).status).toBe(200);
  });

  it("the agent routes are closed: anything that is not an agent route is refused, before any credential is looked at", async () => {
    const c = await credential(w, t, p, owner, aud);
    // S3 made GET compositions a route; these are still none (GET sessions, a path under a route, an undeclared name).
    for (const path of ["/agent/v1/composition", "/agent/v1/compositions/x", "/agent/v1/sessions", "/agent/v1/whoami/x", "/agent/v1/plans", "/agent/v1/mcp/x"]) {
      const r = await w.a.request("GET", path, { headers: { Authorization: `Bearer ${c.text}` } });
      expect([path, r.status, r.json.refusal]).toEqual([path, 400, { code: "invalid-request" }]);
    }
    // The MCP endpoint answers only POST (S3): GET is 405, before any credential is looked at.
    expect((await w.a.request("GET", "/agent/v1/mcp", { headers: { Authorization: `Bearer ${c.text}` } })).status).toBe(405);
    expect((await w.a.request("POST", "/agent/v1/whoami", { headers: { Authorization: `Bearer ${c.text}` } })).status).toBe(400);
    expect((await w.a.request("GET", "/agent/v1/whoami?x=1", { headers: { Authorization: `Bearer ${c.text}` } })).json.refusal).toEqual({ code: "invalid-request", unknownFields: 1 });
  });

  it("the object refuses an agent's principal for a person's operation, and a person's for the agent operation", async () => {
    const c = await credential(w, t, p, owner, aud);
    const stub = await w.a.stub(t.tenantId, p);
    const toolchain = { epoch: 1, build: w.build, transition: false, lifetimeMs: 10_000, toleranceMs: 1_000 };
    const agentPrincipal = { kind: "agent", tenantId: t.tenantId, projectId: p, credentialId: c.credentialId, secretSha256: await secretDigest(c.text.split(".")[1]!), readAt: Date.now(), toolchain };
    expect((await callProject(stub as never, { principal: agentPrincipal, op: "agent-whoami", params: {}, body: undefined } as unknown as InternalRequest)).ok).toBe(true);
    for (const op of ["definitions", "credentials", "credential-revoke", "publish", "grant-role"]) {
      const r = await callProject(stub as never, { principal: { ...agentPrincipal, readAt: Date.now() }, op, params: { credential: c.credentialId }, body: {} } as unknown as InternalRequest);
      expect([op, r.refusal]).toEqual([op, { code: "forbidden" }]);
    }
    const person = { kind: "person", tenantId: t.tenantId, projectId: p, personId: owner.personId, epoch: 2, tenantAdmin: false, fences: [], readAt: Date.now(), toolchain };
    expect((await callProject(stub as never, { principal: person, op: "agent-whoami", params: {}, body: undefined } as unknown as InternalRequest)).refusal).toEqual({ code: "forbidden" });
  });
});

describe("the directory only routes: a delayed, failed or inconsistent locator delays, never grants", () => {
  it("a credential whose locator has not been written cannot be used until it is; its revocation needs no locator at all", async () => {
    const db = await w.a.d1();
    await db.prepare(`ALTER TABLE credential_locators RENAME TO credential_locators_away`).run();
    let c: Awaited<ReturnType<typeof credential>>;
    try {
      c = await credential(w, t, p, owner, aud);
    } finally {
      await db.prepare(`ALTER TABLE credential_locators_away RENAME TO credential_locators`).run();
    }
    // Issued (the object holds it), but not yet routable.
    expect(await answer(c.text)).toEqual(UNAUTHENTICATED);
    expect((await w.call(owner, "GET", t.path(p, "authority"))).json.result.directoryIndex.pending).toBeGreaterThan(0);
    await sleep(1_200);
    await w.call(owner, "GET", t.path(p, "definitions"));
    expect((await agent(w, c.text)).status).toBe(200);
    // Revocation with the directory unwritable: the object refuses at once; the locator catches up later.
    await db.prepare(`ALTER TABLE credential_locators RENAME TO credential_locators_away`).run();
    try {
      expect((await w.call(owner, "DELETE", t.path(p, `credentials/${c.credentialId}`))).json.result.changed).toBe(true);
    } finally {
      await db.prepare(`ALTER TABLE credential_locators_away RENAME TO credential_locators`).run();
    }
    expect((await db.prepare(`SELECT live FROM credential_locators WHERE credential_id = ?1`).bind(c.credentialId).first<{ live: number }>())!.live).toBe(1);
    expect(await answer(c.text)).toEqual(UNAUTHENTICATED);
  });

  it("a locator naming another project (an inconsistent index) authenticates nothing there", async () => {
    const db = await w.a.d1();
    const other = await t.project("other");
    for (const role of ["viewer", "publisher"]) await t.grant(other, owner, role);
    const c = await credential(w, t, p, owner, aud);
    // Simulate an index that disagrees with the object: point a fresh copy of the credential's locator at the other project.
    const forged = `afc_${"9".repeat(32)}.${c.text.split(".")[1]}`;
    await db.prepare(`INSERT INTO credential_locators (credential_id, tenant_id, project_id, authz_seq, live) VALUES (?1, ?2, ?3, 1, 1)`).bind("9".repeat(32), t.tenantId, other).run();
    expect(await answer(forged)).toEqual(UNAUTHENTICATED);
    // And the locator cannot be moved to another project, deleted, or rewound.
    await expect(db.prepare(`UPDATE credential_locators SET project_id = ?2, authz_seq = authz_seq + 1 WHERE credential_id = ?1`).bind(c.credentialId, other).run()).rejects.toThrow(/only moves forward/);
    await expect(db.prepare(`DELETE FROM credential_locators WHERE credential_id = ?1`).bind(c.credentialId).run()).rejects.toThrow(/never deleted/);
    await expect(db.prepare(`UPDATE credential_locators SET authz_seq = 0 WHERE credential_id = ?1`).bind(c.credentialId).run()).rejects.toThrow(/only moves forward/);
  });
});

describe("restart persistence", () => {
  it("a live credential still authenticates after a restart; a revoked one stays revoked", async () => {
    const live = await credential(w, t, p, owner, aud);
    const gone = await credential(w, t, p, owner, aud);
    await w.call(owner, "DELETE", t.path(p, `credentials/${gone.credentialId}`));
    await w.restart();
    expect((await agent(w, live.text)).status).toBe(200);
    expect(await answer(gone.text)).toEqual(UNAUTHENTICATED);
  });
});
