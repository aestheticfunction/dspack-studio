/**
 * S1c independent review probes (untracked): publication and credentials through the Worker's routes, in workerd.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { secretDigest } from "../src/credential";
import { indexCredential, indexRole } from "../src/directory";
import { hex, persistedBytes } from "../test/harness";
import { agent, approved, audience, credential, issue, publications, publish, publisherProject, stateOf, DAY } from "../test/s1c";
import { approvePackaged, standing, World, type Person, type Tenant } from "../test/world";

type Json = Record<string, any>;
let w: World;
beforeAll(async () => {
  w = await World.create();
});
afterAll(() => w.dispose({ remove: true }));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const codeOf = (r: { status: number; json: any }) => (r.status === 200 ? "ok" : `${r.status}:${r.json?.refusal?.code}`);
const raw = async (method: string, path: string, headers: Record<string, string>, body?: string) => {
  const res = await w.a.mf.dispatchFetch(`http://authority.local${path}`, { method, headers, body });
  return { status: res.status, headers: Object.fromEntries([...res.headers.entries()].filter(([k]) => !["date", "content-length"].includes(k)).sort()), text: await res.text() };
};

describe("AUTH-11: what a publication needs, each alone", () => {
  it("every wrong or missing binding is refused with its own code, and writes no publication", async () => {
    const { t, p, owner } = await publisherProject(w, "pubm");
    const other = await publisherProject(w, "pubo");
    const aud = await audience(w, t, p, owner, "partners");
    const otherAud = await audience(w, other.t, other.p, other.owner, "partners");
    const what = await approved(w, t, p, owner); // hotel-results v1, 0.9.1
    const otherApproval = await approved(w, other.t, other.p, other.owner);
    // The same definition approved in 1.0 as well: a different approval id for the other protocol.
    const v10 = await approvePackaged(w, t, p, owner, "hotel-results", 1, "1.0");
    const approval10 = v10.approval.json.result.approvalId as string;
    // A definition that is stored and validated but not approved, and the unsafe one.
    const sub = await w.call(owner, "POST", t.path(p, "candidates/packaged"), { composition: "hotel-results", version: 2 });
    const unapproved = { composition: "hotel-results", version: 2, definitionSha256: sub.json.result.definitionSha256 as string, protocolVersion: "0.9.1", approvalId: what.approvalId, approvalGeneration: 0 };
    const unsafeSub = await w.call(owner, "POST", t.path(p, "candidates/packaged"), { composition: "hotel-search", version: 1 });
    const tries: Record<string, string> = {
      missingApproval: codeOf(await publish(w, t, p, owner, unapproved, aud)),
      wrongHash: codeOf(await publish(w, t, p, owner, { ...what, definitionSha256: "0".repeat(64) }, aud)),
      unknownDefinition: codeOf(await publish(w, t, p, owner, { ...what, version: 77 }, aud)),
      otherProtocol: codeOf(await publish(w, t, p, owner, { ...what, protocolVersion: "1.0" }, aud)), // names the 0.9.1 approval for 1.0
      otherProtocolsApproval: codeOf(await publish(w, t, p, owner, { ...what, approvalId: approval10 }, aud)),
      randomApproval: codeOf(await publish(w, t, p, owner, { ...what, approvalId: hex() }, aud)),
      otherProjectsApproval: codeOf(await publish(w, t, p, owner, { ...what, approvalId: otherApproval.approvalId }, aud)),
      wrongGeneration: codeOf(await publish(w, t, p, owner, { ...what, approvalGeneration: what.approvalGeneration + 1 }, aud)),
      randomAudience: codeOf(await publish(w, t, p, owner, what, hex())),
      otherProjectsAudience: codeOf(await publish(w, t, p, owner, what, otherAud)),
      unsafe: codeOf(await publish(w, t, p, owner, { composition: "hotel-search", version: 1, definitionSha256: unsafeSub.json.result.definitionSha256, protocolVersion: "0.9.1", approvalId: what.approvalId, approvalGeneration: 0 }, aud)),
      extraField: codeOf(await publish(w, t, p, owner, what, aud, { approved: true })),
    };
    console.info("publication refusals:", JSON.stringify(tries));
    expect(tries).toEqual({ missingApproval: "422:ineligible", wrongHash: "409:altered", unknownDefinition: "404:unknown", otherProtocol: "422:ineligible", otherProtocolsApproval: "422:ineligible", randomApproval: "422:ineligible", otherProjectsApproval: "422:ineligible", wrongGeneration: "409:conflict", randomAudience: "404:unknown", otherProjectsAudience: "404:unknown", unsafe: "422:unsafe", extraField: "400:invalid-request" });
    expect((await publications(w, t, p, owner)).publications).toEqual([]);
    // Publishing approved nothing: the unapproved definition still has no standing.
    expect((await standing(w, t, p, owner, "hotel-results", 2)).protocols["0.9.1"]).toEqual({ state: "none" });
  });

  it("roles: only a publisher publishes; a tenant admin may only stop; a role revoked stops at the next request", async () => {
    const t = await w.tenant("pubr");
    const p = await t.project("pubr");
    const mk = async (name: string, roles: string[]) => {
      const who = await t.person(name);
      for (const r of roles) await t.grant(p, who, r);
      return who;
    };
    const pub = await mk("pub", ["viewer", "author", "approver", "publisher"]);
    const approver = await mk("approver", ["viewer", "author", "approver"]);
    const viewer = await mk("viewer", ["viewer"]);
    const aud = await audience(w, t, p, pub, "partners");
    const what = await approved(w, t, p, pub);
    const got = {
      approver: codeOf(await publish(w, t, p, approver, what, aud)),
      viewer: codeOf(await publish(w, t, p, viewer, what, aud)),
      adminNoRole: codeOf(await publish(w, t, p, t.admin, what, aud)),
      adminAudience: codeOf(await w.call(t.admin, "POST", t.path(p, "audiences"), { slug: "admins" })),
      adminIssue: codeOf(await issue(w, t, p, t.admin, { label: "x1", audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + DAY })),
      approverIssue: codeOf(await issue(w, t, p, approver, { label: "x2", audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + DAY })),
      adminReadsPublications: codeOf(await w.call(t.admin, "GET", t.path(p, "publications"))),
      viewerReadsCredentials: codeOf(await w.call(viewer, "GET", t.path(p, "credentials"))),
    };
    const made = await publish(w, t, p, pub, what, aud);
    const cred = await credential(w, t, p, pub, aud);
    const more = {
      publisher: codeOf(made),
      adminRotate: codeOf(await w.call(t.admin, "POST", t.path(p, `credentials/${cred.credentialId}/rotation`), { overlapSeconds: 0 })),
      approverRevokeCredential: codeOf(await w.call(approver, "DELETE", t.path(p, `credentials/${cred.credentialId}`))),
      approverUnpublish: codeOf(await w.call(approver, "DELETE", t.path(p, `publications/${made.json.result.publicationId}`))),
      adminListsCredentials: codeOf(await w.call(t.admin, "GET", t.path(p, "credentials"))),
    };
    // The publisher loses the role: they can no longer publish, issue, rotate or revoke; their credential still works.
    await w.call(t.admin, "DELETE", t.path(p, `members/${pub.personId}/publisher`));
    const after = {
      exPublisherIssue: codeOf(await issue(w, t, p, pub, { label: "x3", audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + DAY })),
      exPublisherRotate: codeOf(await w.call(pub, "POST", t.path(p, `credentials/${cred.credentialId}/rotation`), { overlapSeconds: 0 })),
      exPublisherRevoke: codeOf(await w.call(pub, "DELETE", t.path(p, `credentials/${cred.credentialId}`))),
      credentialStillAuthenticates: (await agent(w, cred.text)).status,
      adminUnpublish: codeOf(await w.call(t.admin, "DELETE", t.path(p, `publications/${made.json.result.publicationId}`))),
      adminRevokeCredential: codeOf(await w.call(t.admin, "DELETE", t.path(p, `credentials/${cred.credentialId}`))),
      credentialAfterAdminRevocation: (await agent(w, cred.text)).status,
    };
    console.info("roles:", JSON.stringify({ got, more, after }));
    expect(got).toEqual({ approver: "403:forbidden", viewer: "403:forbidden", adminNoRole: "403:forbidden", adminAudience: "403:forbidden", adminIssue: "403:forbidden", approverIssue: "403:forbidden", adminReadsPublications: "403:forbidden", viewerReadsCredentials: "403:forbidden" });
    expect(more).toEqual({ publisher: "ok", adminRotate: "403:forbidden", approverRevokeCredential: "403:forbidden", approverUnpublish: "403:forbidden", adminListsCredentials: "ok" });
    expect(after).toEqual({ exPublisherIssue: "403:forbidden", exPublisherRotate: "403:forbidden", exPublisherRevoke: "403:forbidden", credentialStillAuthenticates: 200, adminUnpublish: "ok", adminRevokeCredential: "ok", credentialAfterAdminRevocation: 401 });
  });

  it("lifecycle: idempotent, ended by withdrawal in the same step, never revived by restoration or reapproval; history kept", async () => {
    const { t, p, owner } = await publisherProject(w, "publ");
    const aud = await audience(w, t, p, owner, "partners");
    const aud2 = await audience(w, t, p, owner, "internal");
    const what = await approved(w, t, p, owner);
    const first = await publish(w, t, p, owner, what, aud);
    const again = await publish(w, t, p, owner, what, aud);
    const second = await publish(w, t, p, owner, what, aud2);
    expect(first.json.result.changed).toBe(true);
    expect(again.json.result).toMatchObject({ changed: false, publicationId: first.json.result.publicationId });
    expect(second.json.result.publicationId).not.toBe(first.json.result.publicationId);
    const wd = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/withdrawals"), { definitionSha256: what.definitionSha256, reasonCode: "safety" });
    expect(wd.json.result).toMatchObject({ changed: true, publicationsEnded: 2 });
    expect((await stateOf(w, t, p, owner, first.json.result.publicationId))).toMatchObject({ state: "revoked", revokeReason: "withdrawn" });
    expect(codeOf(await publish(w, t, p, owner, what, aud))).toBe("409:withdrawn");
    // Restoration: a new approval with a new id. The old publication stays ended; naming the old approval is refused.
    const v = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/validations"), { definitionSha256: what.definitionSha256, protocolVersion: "0.9.1" });
    const rs = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/restorations"), { definitionSha256: what.definitionSha256, protocolVersion: "0.9.1", validationId: v.json.result.validationId, withdrawalIds: [wd.json.result.withdrawalId] });
    expect(rs.status).toBe(200);
    expect((await stateOf(w, t, p, owner, first.json.result.publicationId))!.state).toBe("revoked");
    expect(codeOf(await publish(w, t, p, owner, what, aud))).toBe("422:ineligible");
    expect(codeOf(await publish(w, t, p, owner, { ...what, approvalId: rs.json.result.approvalId }, aud))).toBe("409:conflict"); // the old generation
    const fresh = await publish(w, t, p, owner, { ...what, approvalId: rs.json.result.approvalId, approvalGeneration: rs.json.result.generation }, aud);
    expect(fresh.json.result.changed).toBe(true);
    expect(fresh.json.result.publicationId).not.toBe(first.json.result.publicationId);
    // Revocation: durable, once; a repeat changes nothing; an unknown id is unknown.
    const un = await w.call(owner, "DELETE", t.path(p, `publications/${fresh.json.result.publicationId}`));
    const un2 = await w.call(owner, "DELETE", t.path(p, `publications/${fresh.json.result.publicationId}`));
    expect([un.json.result.changed, un2.json.result.changed, un2.json.result.revokedSeq === un.json.result.revokedSeq]).toEqual([true, false, true]);
    expect(codeOf(await w.call(owner, "DELETE", t.path(p, `publications/${hex()}`)))).toBe("404:unknown");
    // After a revocation, the same approval may be published again only as a new, explicit publication.
    const third = await publish(w, t, p, owner, { ...what, approvalId: rs.json.result.approvalId, approvalGeneration: rs.json.result.generation }, aud);
    expect(third.json.result.changed).toBe(true);
    const all = (await publications(w, t, p, owner)).publications.map((x) => `${x.state}:${x.revokeReason}`);
    console.info("publication history:", all.join(" | "));
    expect(all).toEqual(["revoked:withdrawn", "revoked:withdrawn", "revoked:revoked", "live:null"]);
    // Persistence: the same after a restart.
    await w.restart();
    expect((await publications(w, t, p, owner)).publications.map((x) => `${x.state}:${x.revokeReason}`)).toEqual(all);
  });
});

describe("credentials through the routes", () => {
  it("every unauthenticated agent request gets the same status, headers and bytes; credential-bearing answers are not cacheable", async () => {
    const { t, p, owner } = await publisherProject(w, "creda");
    const other = await publisherProject(w, "credb");
    const aud = await audience(w, t, p, owner, "partners");
    const live = await credential(w, t, p, owner, aud);
    const [id, secret] = live.text.slice(4).split(".") as [string, string];
    const revoked = await credential(w, t, p, owner, aud, { label: "revoked" });
    await w.call(owner, "DELETE", t.path(p, `credentials/${revoked.credentialId}`));
    const rotated = await credential(w, t, p, owner, aud, { label: "rotated" });
    const rot = await w.call(owner, "POST", t.path(p, `credentials/${rotated.credentialId}/rotation`), { overlapSeconds: 0 });
    const expiring = await credential(w, t, p, owner, aud, { label: "expiring", expiresInMs: 1200 });
    const foreign = await credential(w, other.t, other.p, other.owner, await audience(w, other.t, other.p, other.owner, "partners"));
    const [fid, fsecret] = foreign.text.slice(4).split(".") as [string, string];
    await sleep(1300);
    const person = await owner.token();
    const cases: Record<string, Record<string, string>> = {
      none: {},
      empty: { Authorization: "" },
      lowerScheme: { Authorization: `bearer ${live.text}` },
      twoSpaces: { Authorization: `Bearer  ${live.text}` },
      basic: { Authorization: `Basic ${live.text}` },
      noPrefix: { Authorization: `Bearer ${id}.${secret}` },
      shortSecret: { Authorization: `Bearer afc_${id}.${secret.slice(1)}` },
      upperId: { Authorization: `Bearer afc_${id.toUpperCase()}.${secret}` },
      unknownId: { Authorization: `Bearer afc_${hex()}.${secret}` },
      wrongSecret: { Authorization: `Bearer afc_${id}.${"A".repeat(43)}` },
      otherCredentialsSecret: { Authorization: `Bearer afc_${id}.${fsecret}` },
      otherProjectsIdOurSecret: { Authorization: `Bearer afc_${fid}.${secret}` },
      revoked: { Authorization: `Bearer ${revoked.text}` },
      rotatedOut: { Authorization: `Bearer ${rotated.text}` },
      expired: { Authorization: `Bearer ${expiring.text}` },
      personTokenAsBearer: { Authorization: `Bearer ${person}` },
      personTokenOnly: { "Cf-Access-Jwt-Assertion": person },
    };
    const answers: Record<string, string> = {};
    for (const [name, headers] of Object.entries(cases)) answers[name] = JSON.stringify(await raw("GET", "/agent/v1/whoami", headers));
    const distinct = new Set(Object.values(answers));
    const groups: Record<string, string[]> = {};
    for (const [n, v] of Object.entries(answers)) (groups[v] ??= []).push(n);
    console.info("answer groups:", JSON.stringify(Object.entries(groups).map(([v, names]) => ({ names, answer: v.slice(0, 400) }))));
    console.info("unauthenticated answers:", Object.keys(cases).length, "distinct:", distinct.size, [...distinct][0]);
    expect(distinct.size).toBe(1);
    expect(JSON.parse([...distinct][0]!).status).toBe(401);
    // Optional whitespace around a header value is removed by HTTP itself before the Worker sees it (Fetch normalizes
    // header values), so a trailing space is the exact credential; parseBearer itself refuses one (unit probe).
    expect((await raw("GET", "/agent/v1/whoami", { Authorization: `Bearer ${live.text} ` })).status).toBe(200);
    // Controls: the live credentials answer, and an Access token beside a credential is not looked at.
    const ok = await raw("GET", "/agent/v1/whoami", { Authorization: `Bearer ${live.text}`, "Cf-Access-Jwt-Assertion": "garbage" });
    expect(ok.status).toBe(200);
    expect(JSON.parse(ok.text).result).toEqual({ kind: "agent", credentialId: id, tenantId: t.tenantId, projectId: p, audienceId: aud, scopes: ["discover"], expiresAt: live.result.expiresAt });
    expect((await agent(w, rot.json.result.credential)).status).toBe(200);
    expect((await agent(w, foreign.text)).json.result.projectId).toBe(other.p);
    // Cache headers on the answers that carry a secret, and on every agent answer.
    const issued = await raw("POST", t.path(p, "credentials"), { "Cf-Access-Jwt-Assertion": await owner.token(), "X-Composer-Request": "1", "content-type": "application/json" }, JSON.stringify({ schema: "composer.authority/1", label: "hdr", audienceId: aud, scopes: ["act"], expiresAt: Date.now() + DAY }));
    expect(issued.status).toBe(200);
    expect(issued.headers["cache-control"]).toBe("no-store");
    expect(ok.headers["cache-control"]).toBe("no-store");
    // The closed agent surface.
    const closed = {
      post: (await raw("POST", "/agent/v1/whoami", { Authorization: `Bearer ${live.text}` })).status,
      other: (await raw("GET", "/agent/v1/compositions", { Authorization: `Bearer ${live.text}` })).status,
      deeper: (await raw("GET", "/agent/v1/whoami/x", { Authorization: `Bearer ${live.text}` })).status,
      adminWhoami: (await raw("GET", "/admin/v1/whoami", { Authorization: `Bearer ${live.text}` })).status,
      adminWithCredentialAsToken: (await raw("GET", t.path(p, "credentials"), { "Cf-Access-Jwt-Assertion": live.text, Authorization: `Bearer ${live.text}` })).status,
      adminWriteWithCredential: (await raw("DELETE", t.path(p, `credentials/${id}`), { Authorization: `Bearer ${live.text}`, "X-Composer-Request": "1" })).status,
    };
    console.info("closed surface:", JSON.stringify(closed));
    expect(closed).toEqual({ post: 400, other: 400, deeper: 400, adminWhoami: 401, adminWithCredentialAsToken: 401, adminWriteWithCredential: 401 });
    expect((await agent(w, live.text)).status).toBe(200);
  });

  it("limits through the routes: expiry, scopes, overlap, two live secrets, no extension; a lost answer needs no secret kept", async () => {
    const { t, p, owner } = await publisherProject(w, "credl");
    const aud = await audience(w, t, p, owner, "partners");
    const base = { label: "agent", audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + DAY };
    const lim = {
      past: codeOf(await issue(w, t, p, owner, { ...base, expiresAt: Date.now() - 1 })),
      tooFar: codeOf(await issue(w, t, p, owner, { ...base, expiresAt: Date.now() + 90 * DAY + 60_000 })),
      wildcard: codeOf(await issue(w, t, p, owner, { ...base, scopes: ["*"] })),
      noScopes: codeOf(await issue(w, t, p, owner, { ...base, scopes: [] })),
      duplicateScopes: codeOf(await issue(w, t, p, owner, { ...base, scopes: ["act", "act"] })),
      unknownScope: codeOf(await issue(w, t, p, owner, { ...base, scopes: ["discover", "admin"] })),
      twoAudiences: codeOf(await issue(w, t, p, owner, { ...base, audienceId: [aud, aud] })),
      clientSecret: codeOf(await issue(w, t, p, owner, { ...base, secret: "A".repeat(43) })),
      clientId: codeOf(await issue(w, t, p, owner, { ...base, credentialId: hex() })),
      ok: codeOf(await issue(w, t, p, owner, { ...base, scopes: ["act", "discover", "session"], expiresAt: Date.now() + 90 * DAY - 60_000 })),
    };
    console.info("issuance limits:", JSON.stringify(lim));
    expect(lim).toEqual({ past: "400:invalid-request", tooFar: "400:invalid-request", wildcard: "400:invalid-request", noScopes: "400:invalid-request", duplicateScopes: "400:invalid-request", unknownScope: "400:invalid-request", twoAudiences: "400:invalid-request", clientSecret: "400:invalid-request", clientId: "400:invalid-request", ok: "ok" });
    // Rotation.
    const c = await credential(w, t, p, owner, aud, { expiresInMs: 2 * DAY });
    const R = (overlapSeconds: unknown) => w.call(owner, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds });
    expect(codeOf(await R(7 * 86_400 + 1))).toBe("400:invalid-request");
    expect(codeOf(await R(-1))).toBe("400:invalid-request");
    expect(codeOf(await R(1.5))).toBe("400:invalid-request");
    const r1 = await R(7 * 86_400);
    expect(r1.status).toBe(200);
    // Seven days asked, two days left: the old secret ends with the credential, whose expiry did not move.
    expect([r1.json.result.previousSecretNotAfter, r1.json.result.expiresAt]).toEqual([c.result.expiresAt, c.result.expiresAt]);
    // Twenty rotations at once during the overlap: none passes; there are still exactly two secrets.
    const burst = await Promise.all(Array.from({ length: 20 }, () => R(0)));
    expect(new Set(burst.map(codeOf))).toEqual(new Set(["409:conflict"]));
    const list = (await w.call(owner, "GET", t.path(p, "credentials"))).json.result.credentials.find((x: Json) => x.credentialId === c.credentialId);
    expect(list.secrets.map((s: Json) => s.live)).toEqual([true, true]);
    expect([(await agent(w, c.text)).status, (await agent(w, r1.json.result.credential)).status]).toEqual([200, 200]);
    // A lost rotation answer: the publisher never saw the new secret. Nothing can show it again; revoking stops both.
    const listText = (await w.call(owner, "GET", t.path(p, "credentials"))).text;
    const auditText = (await w.call(owner, "GET", t.path(p, "audit"))).text;
    const newSecret = (r1.json.result.credential as string).split(".")[1]!;
    for (const text of [listText, auditText]) for (const needle of [newSecret, await secretDigest(newSecret), c.text.split(".")[1]!, await secretDigest(c.text.split(".")[1]!)]) expect(text.includes(needle)).toBe(false);
    const rv = await w.call(owner, "DELETE", t.path(p, `credentials/${c.credentialId}`));
    expect(rv.json.result.changed).toBe(true);
    expect([(await agent(w, c.text)).status, (await agent(w, r1.json.result.credential)).status]).toEqual([401, 401]);
    expect(codeOf(await R(0))).toBe("422:ineligible");
  });

  it("authentication against revocation, in both orders, through the Worker", async () => {
    const { t, p, owner } = await publisherProject(w, "credo");
    const aud = await audience(w, t, p, owner, "partners");
    const c = await credential(w, t, p, owner, aud);
    const before = await agent(w, c.text);
    const calls = [...Array.from({ length: 15 }, () => agent(w, c.text)), w.call(owner, "DELETE", t.path(p, `credentials/${c.credentialId}`)), ...Array.from({ length: 15 }, () => agent(w, c.text))];
    const results = await Promise.all(calls);
    const revocation = results[15]!;
    const auths = results.filter((_, i) => i !== 15);
    const okSeqs = auths.filter((r) => r.status === 200).map((r) => r.json.authority.sequence as number);
    console.info("auth vs revocation: accepted", okSeqs.length, "refused", auths.length - okSeqs.length, "revokedSeq", revocation.json.result.revokedSeq);
    expect(before.status).toBe(200);
    expect(revocation.json.result.changed).toBe(true);
    for (const s of okSeqs) expect(s).toBeLessThan(revocation.json.result.revokedSeq);
    expect(new Set(auths.map((r) => r.status)).size).toBeLessThanOrEqual(2);
    expect((await agent(w, c.text)).status).toBe(401);
    await w.restart();
    expect((await agent(w, c.text)).status).toBe(401);
  });
});

describe("the directory's indexes only route: stale, wrong or forged index rows never grant", () => {
  it("a locator forced live after a revocation, moved to another project, or tombstoned early", async () => {
    const { t, p, owner } = await publisherProject(w, "idxa");
    const other = await publisherProject(w, "idxb");
    const aud = await audience(w, t, p, owner, "partners");
    const db = await w.a.d1();
    const loc = (id: string) => db.prepare(`SELECT tenant_id, project_id, authz_seq, live FROM credential_locators WHERE credential_id = ?1`).bind(id).first<Json>();
    // 1. Revoked in the object; the index is then (wrongly) marked live again with a newer sequence.
    const a = await credential(w, t, p, owner, aud, { label: "cred-a" });
    await w.call(owner, "DELETE", t.path(p, `credentials/${a.credentialId}`));
    expect((await loc(a.credentialId))!.live).toBe(0);
    await indexCredential(db, t.tenantId, p, a.credentialId, 9_999, true);
    expect((await loc(a.credentialId))!.live).toBe(1);
    const forcedLive = (await agent(w, a.text)).status;
    // 2. A live credential whose locator is tombstoned although the object still holds it live: delayed, not granted elsewhere.
    const b = await credential(w, t, p, owner, aud, { label: "cred-b" });
    await indexCredential(db, t.tenantId, p, b.credentialId, 9_999, false);
    const tombstonedEarly = (await agent(w, b.text)).status;
    // 3. Delivery out of order and duplicated: older writes after newer ones change nothing.
    const c = await credential(w, t, p, owner, aud, { label: "cred-c" });
    const seq = (await loc(c.credentialId))!.authz_seq as number;
    await indexCredential(db, t.tenantId, p, c.credentialId, seq + 5, false);
    await indexCredential(db, t.tenantId, p, c.credentialId, seq + 2, true);
    await indexCredential(db, t.tenantId, p, c.credentialId, seq + 5, true);
    await indexCredential(db, t.tenantId, p, c.credentialId, seq, true);
    const afterDisorder = await loc(c.credentialId);
    // 4. A write naming another project for an existing locator changes nothing; a raw rewrite of its project is refused.
    const d = await credential(w, t, p, owner, aud, { label: "cred-d" });
    await indexCredential(db, other.t.tenantId, other.p, d.credentialId, 99_999, true);
    const kept = await loc(d.credentialId);
    const sql = async (q: string, ...b: unknown[]) => db.prepare(q).bind(...b).run().then(() => "accepted", (e) => String(e.message).replace(/^D1_ERROR: /, "").slice(0, 48));
    const rewrites = {
      updateProject: await sql(`UPDATE credential_locators SET project_id = ?2, tenant_id = ?3, authz_seq = authz_seq + 1 WHERE credential_id = ?1`, d.credentialId, other.p, other.t.tenantId),
      backwards: await sql(`UPDATE credential_locators SET live = 1, authz_seq = authz_seq - 1 WHERE credential_id = ?1`, d.credentialId),
      delete: await sql(`DELETE FROM credential_locators WHERE credential_id = ?1`, d.credentialId),
      replace: await sql(`INSERT OR REPLACE INTO credential_locators (credential_id, tenant_id, project_id, authz_seq, live) VALUES (?1, ?2, ?3, 1, 1)`, d.credentialId, other.t.tenantId, other.p),
    };
    const afterReplace = await loc(d.credentialId);
    const movedElsewhere = (await agent(w, d.text)).status;
    console.info("index:", JSON.stringify({ forcedLive, tombstonedEarly, afterDisorder, keptProject: kept!.project_id === p, rewrites, locatorNowAtOtherProject: afterReplace!.project_id === other.p, movedElsewhere }));
    expect(forcedLive).toBe(401); // the object refuses whatever the index says
    expect(tombstonedEarly).toBe(401); // the index can delay or deny, never grant
    expect(afterDisorder).toMatchObject({ authz_seq: seq + 5, live: 0 });
    expect(kept!.project_id).toBe(p);
    expect(rewrites.updateProject).not.toBe("accepted");
    expect(rewrites.backwards).not.toBe("accepted");
    expect(rewrites.delete).not.toBe("accepted");
    // Whatever a raw replacement did to the locator, the credential authenticates nowhere it does not live.
    if (afterReplace!.project_id === other.p) expect(movedElsewhere).toBe(401);
  });

  it("the role index: every order of grant and revocation ends as the newest write; a raw backward write is refused", async () => {
    const { t, p, owner } = await publisherProject(w, "idxr");
    const z = await t.person("z");
    const db = await w.a.d1();
    const row = () => db.prepare(`SELECT authz_seq, live FROM membership_index WHERE project_id = ?1 AND person_id = ?2 AND role = 'viewer'`).bind(p, z.personId).first<Json>();
    const orders = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]];
    const outcomes: string[] = [];
    let base = 1000;
    for (const order of orders) {
      base += 100;
      for (const k of order) await indexRole(db, p, z.personId, "viewer", base + k, k !== 2); // 1 grant, 2 revoke, 3 grant
      await indexRole(db, p, z.personId, "viewer", base + 2, false); // a duplicate of the revocation, late
      outcomes.push(`${(await row())!.authz_seq - base}:${(await row())!.live}`);
    }
    expect(new Set(outcomes)).toEqual(new Set(["3:1"]));
    const back = await db.prepare(`UPDATE membership_index SET live = 0, authz_seq = authz_seq - 1 WHERE project_id = ?1 AND person_id = ?2`).bind(p, z.personId).run().then(() => "accepted", () => "refused");
    expect(back).toBe("refused");
    // And the index never grants: z, listed live in the index with no role in the object, reads nothing.
    expect((await w.call(z, "GET", t.path(p, "definitions"))).status).toBe(403);
    void owner;
  });
});

describe("privacy and isolation on the S1c routes", () => {
  it("secrets and hashes are nowhere but where they belong; refused input is echoed nowhere; other tenants learn nothing", async () => {
    const x = await World.create();
    try {
      const { t, p, owner } = await publisherProject(x, "priv");
      const stranger = await publisherProject(x, "strg");
      const M = `cnr${hex(16)}`;
      const MHEX = hex(32);
      const aud = await audience(x, t, p, owner, "partners");
      const legitLabel = `lbl-${hex(8)}`;
      const c = await credential(x, t, p, owner, aud, { label: legitLabel });
      const rot = await x.call(owner, "POST", t.path(p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 60 });
      const secrets = [c.text.split(".")[1]!, (rot.json.result.credential as string).split(".")[1]!];
      const hashes = await Promise.all(secrets.map(secretDigest));
      const what = await approved(x, t, p, owner);
      const responses: Array<{ what: string; status: number; text: string }> = [];
      const send = async (name: string, f: Promise<{ status: number; text: string }>) => responses.push({ what: name, ...(await f.then((r) => ({ status: r.status, text: r.text }))) });
      const P = (rest: string) => t.path(p, rest);
      await send("audience slug", x.call(owner, "POST", P("audiences"), { slug: `${M}!` }));
      await send("audience unknown key", x.call(owner, "POST", P("audiences"), { slug: "fine-slug", [M]: M }));
      await send("label", x.call(owner, "POST", P("credentials"), { label: `${M} !`, audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + DAY }));
      await send("scope", x.call(owner, "POST", P("credentials"), { label: "ok-label", audienceId: aud, scopes: [M], expiresAt: Date.now() + DAY }));
      await send("audience id", x.call(owner, "POST", P("credentials"), { label: "ok-label", audienceId: MHEX, scopes: ["discover"], expiresAt: Date.now() + DAY }));
      await send("expiresAt", x.call(owner, "POST", P("credentials"), { label: "ok-label", audienceId: aud, scopes: ["discover"], expiresAt: M }));
      await send("overlap", x.call(owner, "POST", P(`credentials/${c.credentialId}/rotation`), { overlapSeconds: M }));
      await send("credential path", x.call(owner, "POST", P(`credentials/${MHEX}/rotation`), { overlapSeconds: 0 }));
      await send("credential path malformed", x.call(owner, "DELETE", P(`credentials/${M}`)));
      await send("publication path", x.call(owner, "DELETE", P(`publications/${MHEX}`)));
      await send("publication body", x.call(owner, "DELETE", P(`publications/${MHEX}`), { [M]: M }));
      await send("publish composition", publish(x, t, p, owner, { ...what, composition: M }, aud));
      await send("publish approval", publish(x, t, p, owner, { ...what, approvalId: MHEX }, aud));
      await send("publish audience", publish(x, t, p, owner, what, MHEX));
      await send("publish hash", publish(x, t, p, owner, { ...what, definitionSha256: MHEX + MHEX }, aud));
      await send("publish generation", publish(x, t, p, owner, { ...what, approvalGeneration: M }, aud));
      await send("agent bearer id", x.a.request("GET", "/agent/v1/whoami", { headers: { Authorization: `Bearer afc_${MHEX}.${"B".repeat(43)}` } }));
      await send("agent bearer garbage", x.a.request("GET", "/agent/v1/whoami", { headers: { Authorization: `Bearer ${M}` } }));
      await send("agent query", x.a.request("GET", `/agent/v1/whoami?${M}=${M}`, { headers: { Authorization: `Bearer ${c.text}` } }));
      await send("agent headers", x.a.request("GET", "/agent/v1/whoami", { headers: { Authorization: `Bearer afc_${MHEX}.${"B".repeat(43)}`, "User-Agent": M, "X-Echo": M } }));
      // Another tenant's person on every S1c route: refused exactly as for ids that do not exist.
      const iso: Record<string, string> = {};
      for (const [name, method, path, body] of [
        ["audiences", "POST", P("audiences"), { slug: "theirs" }],
        ["publish", "POST", P("publications"), { ...what, audienceId: aud }],
        ["unpublish", "DELETE", P(`publications/${hex()}`), undefined],
        ["readPublications", "GET", P("publications"), undefined],
        ["issue", "POST", P("credentials"), { label: "theirs", audienceId: aud, scopes: ["act"], expiresAt: Date.now() + DAY }],
        ["rotate", "POST", P(`credentials/${c.credentialId}/rotation`), { overlapSeconds: 0 }],
        ["revoke", "DELETE", P(`credentials/${c.credentialId}`), undefined],
        ["readCredentials", "GET", P("credentials"), undefined],
      ] as Array<[string, string, string, unknown]>) {
        const real = await x.call(stranger.owner, method, path, body);
        const ghost = await x.call(stranger.owner, method, path.replace(p, hex()), body);
        iso[name] = `${real.status}:${real.text === ghost.text}`;
      }
      // Same tenant's other project: this project's credential and audience ids select nothing there.
      const crossProject = { rotate: codeOf(await x.call(stranger.owner, "POST", stranger.t.path(stranger.p, `credentials/${c.credentialId}/rotation`), { overlapSeconds: 0 })), revoke: codeOf(await x.call(stranger.owner, "DELETE", stranger.t.path(stranger.p, `credentials/${c.credentialId}`))) };
      const listed = await x.call(owner, "GET", P("credentials"));
      const audit = await x.call(owner, "GET", P("audit"));
      const authority = await x.call(owner, "GET", P("authority"));
      const who = await agent(x, c.text);
      await x.dispose();
      console.info("S1c canary statuses:", responses.map((r) => `${r.what}=${r.status}`).join(", "));
      console.info("isolation:", JSON.stringify(iso), JSON.stringify(crossProject));
      for (const r of responses) expect([r.what, r.status >= 400]).toEqual([r.what, true]);
      for (const r of responses) for (const m of [M, MHEX]) expect([r.what, r.text.includes(m)]).toEqual([r.what, false]);
      expect(new Set(Object.values(iso))).toEqual(new Set(["403:true"]));
      expect(crossProject).toEqual({ rotate: "404:unknown", revoke: "404:unknown" });
      // Secrets: in exactly the answers that issued them. Hashes: in no answer at all.
      for (const text of [listed.text, audit.text, authority.text, who.text, ...responses.map((r) => r.text)]) for (const needle of [...secrets, ...hashes]) expect(text.includes(needle)).toBe(false);
      expect(c.response.includes(secrets[0]!) && rot.text.includes(secrets[1]!)).toBe(true);
      expect(c.response.includes(hashes[0]!) || rot.text.includes(hashes[1]!)).toBe(false);
      // Logs: no marker, no secret, no hash; only closed keys.
      const keys = new Set<string>();
      for (const line of x.a.logs) {
        for (const needle of [M, MHEX, ...secrets, ...hashes, legitLabel]) expect(line.includes(needle)).toBe(false);
        for (const k of Object.keys(JSON.parse(line))) keys.add(k);
      }
      console.info("log lines:", x.a.logs.length, "keys:", [...keys].sort().join(","));
      // Persisted bytes: markers and plaintext secrets nowhere; hashes only in the object's storage; the label only there.
      const files = persistedBytes(`${x.dir}/state`);
      const holders = (needle: string) => [...new Set(files.filter((f) => f.bytes.includes(Buffer.from(needle))).map((f) => (f.file.includes("/do/") ? "do" : f.file.includes("/d1/") ? "d1" : "other")))];
      for (const m of [M, MHEX, ...secrets]) expect([m.slice(0, 6), holders(m)]).toEqual([m.slice(0, 6), []]);
      for (const h of hashes) expect(holders(h)).toEqual(["do"]);
      expect(holders(legitLabel)).toEqual(["do"]);
    } finally {
      await x.dispose({ remove: true });
    }
  }, 120_000);
});
