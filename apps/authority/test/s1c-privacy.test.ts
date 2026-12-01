/**
 * Secrets and canaries (O13, PRIV-1 for S1c). A credential's secret appears exactly once, in the response that issued
 * or rotated it, and nowhere else: not in any later response, log line, audit row, list or persisted byte of either
 * store (databases, journals, anything the runtime wrote). The object stores only its SHA-256.
 *
 * And a canary in every client-controlled S1c position: the bearer header in every malformed and well-formed shape, the
 * credential's id and secret positions, and every S1c body field. It is never echoed, stored or logged.
 *
 * This is local evidence for the code's own handling, not for a production deployment's infrastructure logs.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { secretDigest } from "../src/credential";
import { hex, persistedBytes } from "./harness";
import { agent, approved, audience, credential, publish, publisherProject } from "./s1c";
import { World, type Person, type Tenant } from "./world";

const CANARY = `cnry${hex(16)}`;
/** The canary in the shape of a secret (43 base64url characters), so it passes the format check and reaches the hash. */
const SECRET_CANARY = `${CANARY}${"Q".repeat(43 - CANARY.length)}`;
const ID_CANARY = hex(32);

let w: World;
let t: Tenant;
let p: string;
let owner: Person;
const secrets: string[] = [];
const responses: Array<{ what: string; text: string; shows?: string }> = [];

beforeAll(async () => {
  w = await World.create();
  ({ t, p, owner } = await publisherProject(w, "secret"));
  const aud = await audience(w, t, p, owner, "agents");
  const ok = await approved(w, t, p, owner);
  responses.push({ what: "publish", text: (await publish(w, t, p, owner, ok, aud)).text });
  // Issued, rotated and revoked credentials: each secret is shown once.
  const a = await credential(w, t, p, owner, aud, { scopes: ["discover", "session"] });
  secrets.push(a.text.split(".")[1]!);
  responses.push({ what: "issue a", text: a.response, shows: a.text });
  const rot = await w.call(owner, "POST", t.path(p, `credentials/${a.credentialId}/rotation`), { overlapSeconds: 60 });
  secrets.push((rot.json.result.credential as string).split(".")[1]!);
  responses.push({ what: "rotate a", text: rot.text, shows: rot.json.result.credential });
  const b = await credential(w, t, p, owner, aud);
  secrets.push(b.text.split(".")[1]!);
  responses.push({ what: "issue b", text: b.response, shows: b.text });
  // Everything an agent and a publisher do afterwards.
  for (const text of [a.text, rot.json.result.credential, b.text]) responses.push({ what: "whoami", text: (await agent(w, text)).text });
  responses.push({ what: "list", text: (await w.call(owner, "GET", t.path(p, "credentials"))).text });
  responses.push({ what: "authority", text: (await w.call(owner, "GET", t.path(p, "authority"))).text });
  responses.push({ what: "audit", text: (await w.call(owner, "GET", t.path(p, "audit"))).text });
  responses.push({ what: "revoke b", text: (await w.call(owner, "DELETE", t.path(p, `credentials/${b.credentialId}`))).text });
  responses.push({ what: "whoami revoked", text: (await agent(w, b.text)).text });
  // Canaries in every client-controlled position.
  const [id] = a.text.slice(4).split(".") as [string];
  for (const [what, authorization] of [
    ["bearer canary secret", `Bearer afc_${id}.${SECRET_CANARY}`],
    ["bearer canary id", `Bearer afc_${ID_CANARY}.${secrets[0]!.slice(0, 1)}${SECRET_CANARY.slice(1)}`],
    ["bearer canary malformed", `Bearer ${CANARY}`],
    ["bearer canary scheme", `${CANARY} afc_${id}.${SECRET_CANARY}`],
  ]) responses.push({ what: what!, text: (await w.a.request("GET", "/agent/v1/whoami", { headers: { Authorization: authorization! } })).text });
  for (const [what, method, path, body] of [
    // (A bare canary is a valid slug, which would be legitimate data; these are refused by format, so they test echo.)
    ["issue label", "POST", t.path(p, "credentials"), { label: `${CANARY}!`, audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + 1e6 }],
    ["issue scope", "POST", t.path(p, "credentials"), { label: "ok", audienceId: aud, scopes: [CANARY], expiresAt: Date.now() + 1e6 }],
    ["issue audience", "POST", t.path(p, "credentials"), { label: "ok", audienceId: ID_CANARY, scopes: ["discover"], expiresAt: Date.now() + 1e6 }],
    ["issue extra", "POST", t.path(p, "credentials"), { label: "ok", audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + 1e6, [CANARY]: CANARY }],
    ["rotate overlap", "POST", t.path(p, `credentials/${a.credentialId}/rotation`), { overlapSeconds: CANARY }],
    ["rotate unknown", "POST", t.path(p, `credentials/${ID_CANARY}/rotation`), { overlapSeconds: 0 }],
    ["revoke unknown", "DELETE", t.path(p, `credentials/${ID_CANARY}`), undefined],
    ["audience slug", "POST", t.path(p, "audiences"), { slug: `Bad ${CANARY}` }],
    ["publish approval", "POST", t.path(p, "publications"), { ...ok, approvalId: ID_CANARY, audienceId: aud }],
    ["publish audience", "POST", t.path(p, "publications"), { ...ok, audienceId: ID_CANARY }],
    ["publish extra", "POST", t.path(p, "publications"), { ...ok, audienceId: aud, [CANARY]: 1 }],
    ["unpublish unknown", "DELETE", t.path(p, `publications/${ID_CANARY}`), undefined],
  ] as Array<[string, string, string, unknown]>) responses.push({ what, text: (await w.call(owner, method, path, body)).text });
  await w.dispose();
});
afterAll(() => w.dispose({ remove: true }));

describe("a credential's secret is shown once, and stored only as its hash", () => {
  it("each secret appears only in the response that issued or rotated it", () => {
    for (const s of secrets) {
      const where = responses.filter((r) => r.text.includes(s)).map((r) => r.what);
      expect(where.length).toBe(1);
      expect(["issue a", "rotate a", "issue b"]).toContain(where[0]);
    }
  });

  it("no secret appears in any log line, and the hash is all the object keeps", async () => {
    expect(w.a.logs.length).toBeGreaterThan(20);
    for (const line of w.a.logs) for (const s of secrets) expect(line.includes(s)).toBe(false);
    const files = persistedBytes(`${w.dir}/state`);
    expect(files.some((f) => f.file.includes("/do/"))).toBe(true);
    expect(files.some((f) => f.file.includes("/d1/"))).toBe(true);
    for (const f of files) for (const s of secrets) expect([f.file, f.bytes.includes(Buffer.from(s))]).toEqual([f.file, false]);
    // The hash is in the object's storage, and only there (never in the directory).
    const hash = await secretDigest(secrets[0]!);
    expect(files.filter((f) => f.bytes.includes(Buffer.from(hash))).every((f) => f.file.includes("/do/"))).toBe(true);
    expect(files.some((f) => f.bytes.includes(Buffer.from(hash)))).toBe(true);
  });
});

describe("canaries in every client-controlled S1c position", () => {
  it("were refused, never accepted as data", () => {
    const canaried = responses.filter((r) => r.what.startsWith("bearer canary") || ["issue label", "issue scope", "issue audience", "issue extra", "rotate overlap", "rotate unknown", "revoke unknown", "audience slug", "publish approval", "publish audience", "publish extra", "unpublish unknown"].includes(r.what));
    expect(canaried.length).toBe(16);
    for (const r of canaried) expect([r.what, JSON.parse(r.text).ok]).toEqual([r.what, false]);
  });

  it("appear in no response, log line or persisted byte", () => {
    for (const r of responses) for (const m of [CANARY, ID_CANARY]) expect([r.what, r.text.includes(m)]).toEqual([r.what, false]);
    for (const line of w.a.logs) for (const m of [CANARY, ID_CANARY]) expect(line.includes(m)).toBe(false);
    for (const f of persistedBytes(`${w.dir}/state`)) for (const m of [CANARY, ID_CANARY]) expect([f.file, f.bytes.includes(Buffer.from(m))]).toEqual([f.file, false]);
  });

  it("every unauthenticated agent answer was the same bytes", () => {
    const bearer = responses.filter((r) => r.what.startsWith("bearer canary") || r.what === "whoami revoked");
    expect(new Set(bearer.map((r) => r.text)).size).toBe(1);
  });
});
