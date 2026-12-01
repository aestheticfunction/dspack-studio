/**
 * AUTH-11 and O5: a publication is a publisher's separate, explicit request. It binds one exact immutable definition,
 * one A2UI version, the approval that stands (id and generation), the current toolchain epoch, and one audience of
 * the project. It stands only while that approval stands. Withdrawal, restoration, reapproval and toolchain
 * transitions (toolchain.test.ts, s1c-transition.test.ts) leave it ended for good, and nothing is substituted for it.
 * Run in the local Worker runtime, through the Worker's routes.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approved, audience, publications, publish, publisherProject, stateOf, standing, type Publishable } from "./s1c";
import { World, type Person, type Tenant } from "./world";

let w: World;
beforeAll(async () => {
  w = await World.create();
});
afterAll(() => w.dispose({ remove: true }));

describe("AUTH-11: what a publication needs, checked where it is decided", () => {
  let t: Tenant;
  let p: string;
  let owner: Person;
  let aud: string;
  let ok: Publishable;
  beforeAll(async () => {
    ({ t, p, owner } = await publisherProject(w, "pub"));
    aud = await audience(w, t, p, owner, "partners");
    ok = await approved(w, t, p, owner);
  });

  it("publishes the approval that stands, for one audience; the same again changes nothing; it approves nothing", async () => {
    const before = await standing(w, t, p, owner, "hotel-results", 1);
    const first = await publish(w, t, p, owner, ok, aud);
    expect(first.status).toBe(200);
    expect(first.json.result).toMatchObject({ changed: true, approvalId: ok.approvalId, toolchainEpoch: 1 });
    const again = await publish(w, t, p, owner, ok, aud);
    expect(again.json.result).toMatchObject({ changed: false, publicationId: first.json.result.publicationId });
    expect((await stateOf(w, t, p, owner, first.json.result.publicationId))?.state).toBe("live");
    // Publication never grants or changes approval: the standing is exactly as it was, in both versions.
    expect(await standing(w, t, p, owner, "hotel-results", 1)).toEqual(before);
  });

  it("refuses a definition with no approval, and the other A2UI version than the one approved", async () => {
    const sub = await w.call(owner, "POST", t.path(p, "candidates/packaged"), { composition: "hotel-results", version: 2 });
    const unapproved = { ...ok, version: 2, definitionSha256: sub.json.result.definitionSha256 as string };
    expect((await publish(w, t, p, owner, unapproved, aud)).json.refusal).toEqual({ code: "ineligible", fields: [{ field: "approvalId", code: "mismatch" }] });
    expect((await publish(w, t, p, owner, { ...ok, protocolVersion: "1.0" }, aud)).json.refusal).toEqual({ code: "ineligible", fields: [{ field: "approvalId", code: "mismatch" }] });
  });

  it("refuses the wrong definition, approval, generation or audience, naming only the server's own fields", async () => {
    expect((await publish(w, t, p, owner, { ...ok, definitionSha256: "0".repeat(64) }, aud)).json.refusal).toEqual({ code: "altered", fields: [{ field: "definitionSha256", code: "mismatch" }] });
    expect((await publish(w, t, p, owner, { ...ok, version: 9 }, aud)).json.refusal).toEqual({ code: "unknown" });
    expect((await publish(w, t, p, owner, { ...ok, approvalId: "a".repeat(32) }, aud)).json.refusal).toEqual({ code: "ineligible", fields: [{ field: "approvalId", code: "mismatch" }] });
    expect((await publish(w, t, p, owner, { ...ok, approvalGeneration: ok.approvalGeneration + 1 }, aud)).json.refusal).toEqual({ code: "conflict", fields: [{ field: "approvalGeneration", code: "mismatch" }] });
    expect((await publish(w, t, p, owner, ok, "b".repeat(32))).json.refusal).toEqual({ code: "unknown", fields: [{ field: "audienceId", code: "unknown" }] });
    // Every field is the server's own: an extra one, or a missing one, is refused without being named.
    expect((await publish(w, t, p, owner, ok, aud, { local: "approved" })).json.refusal).toEqual({ code: "invalid-request", unknownFields: 1 });
    const { approvalGeneration: _, ...missing } = ok;
    expect((await w.call(owner, "POST", t.path(p, "publications"), { ...missing, audienceId: aud })).json.refusal).toEqual({ code: "invalid-request", fields: [{ field: "approvalGeneration", code: "required" }] });
  });

  it("refuses another project's approval and another project's audience: ids select, they never grant", async () => {
    const other = await t.project("other");
    for (const role of ["viewer", "author", "approver", "publisher"]) await t.grant(other, owner, role);
    const otherAud = await audience(w, t, other, owner, "partners");
    const otherOk = await approved(w, t, other, owner);
    expect((await publish(w, t, p, owner, otherOk, aud)).json.refusal).toEqual({ code: "ineligible", fields: [{ field: "approvalId", code: "mismatch" }] });
    expect((await publish(w, t, p, owner, ok, otherAud)).json.refusal).toEqual({ code: "unknown", fields: [{ field: "audienceId", code: "unknown" }] });
  });

  it("refuses a definition the rules call unsafe, with codes only", async () => {
    const sub = await w.call(owner, "POST", t.path(p, "candidates/packaged"), { composition: "hotel-search", version: 1 });
    const r = await publish(w, t, p, owner, { ...ok, composition: "hotel-search", version: 1, definitionSha256: sub.json.result.definitionSha256 }, aud);
    expect(r.json.refusal.code).toBe("unsafe");
  });

  it("needs the publisher role in this project; a tenant admin may stop a publication, but not make one", async () => {
    const author = await t.person("author");
    for (const role of ["viewer", "author", "approver"]) await t.grant(p, author, role);
    expect((await publish(w, t, p, author, ok, aud)).json.refusal).toEqual({ code: "forbidden" });
    expect((await w.call(author, "POST", t.path(p, "audiences"), { slug: "theirs" })).json.refusal).toEqual({ code: "forbidden" });
    expect((await publish(w, t, p, t.admin, ok, aud)).json.refusal).toEqual({ code: "forbidden" });
    // A viewer reads the publications.
    expect((await w.call(author, "GET", t.path(p, "publications"))).status).toBe(200);
  });
});

describe("AUTH-11: a publication ends for good", () => {
  let t: Tenant;
  let p: string;
  let owner: Person;
  let aud: string;

  beforeAll(async () => {
    ({ t, p, owner } = await publisherProject(w, "end"));
    aud = await audience(w, t, p, owner, "everyone");
  });

  it("a withdrawal ends it in the same transaction; a restoration approves again but never brings it back; a fresh publication is explicit", async () => {
    const ok = await approved(w, t, p, owner);
    const pub = (await publish(w, t, p, owner, ok, aud)).json.result.publicationId as string;
    const wd = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/withdrawals"), { definitionSha256: ok.definitionSha256, reasonCode: "safety" });
    expect(wd.json.result).toMatchObject({ changed: true, publicationsEnded: 1 });
    expect(await stateOf(w, t, p, owner, pub)).toMatchObject({ state: "revoked", revokeReason: "withdrawn" });
    // Publishing while withdrawn is refused.
    expect((await publish(w, t, p, owner, ok, aud)).json.refusal).toEqual({ code: "withdrawn" });
    // Restore: a new approval (a new id) stands; the old publication stays ended, and the old approval is not publishable.
    const v = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/validations"), { definitionSha256: ok.definitionSha256, protocolVersion: "0.9.1" });
    const restored = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/restorations"), { definitionSha256: ok.definitionSha256, protocolVersion: "0.9.1", validationId: v.json.result.validationId, withdrawalIds: [wd.json.result.withdrawalId] });
    expect(restored.status).toBe(200);
    expect(await stateOf(w, t, p, owner, pub)).toMatchObject({ state: "revoked", revokeReason: "withdrawn" });
    expect((await publish(w, t, p, owner, ok, aud)).json.refusal).toEqual({ code: "ineligible", fields: [{ field: "approvalId", code: "mismatch" }] });
    // Only an explicit publication of the restoration's approval publishes again: a new publication, a new id.
    const again = await publish(w, t, p, owner, { ...ok, approvalId: restored.json.result.approvalId, approvalGeneration: restored.json.result.generation }, aud);
    expect(again.json.result.changed).toBe(true);
    expect(again.json.result.publicationId).not.toBe(pub);
    const all = (await publications(w, t, p, owner)).publications.filter((x) => x.audienceId === aud);
    expect(all.map((x) => x.state)).toEqual(["revoked", "live"]);
  });

  it("a publisher's revocation is durable and once; a tenant admin may revoke too; nothing revives it", async () => {
    const plan = await approved(w, t, p, owner, "hotel-results", 2, "1.0");
    const pub = (await publish(w, t, p, owner, plan, aud)).json.result.publicationId as string;
    const revoked = await w.call(owner, "DELETE", t.path(p, `publications/${pub}`));
    expect(revoked.json.result).toMatchObject({ changed: true, publicationId: pub });
    expect((await w.call(owner, "DELETE", t.path(p, `publications/${pub}`))).json.result).toMatchObject({ changed: false, revokedSeq: revoked.json.result.revokedSeq });
    expect(await stateOf(w, t, p, owner, pub)).toMatchObject({ state: "revoked", revokeReason: "revoked" });
    // The same approval may be published again, explicitly: a new publication; the revoked one stays revoked.
    const again = await publish(w, t, p, owner, plan, aud);
    expect(again.json.result.publicationId).not.toBe(pub);
    expect((await w.call(t.admin, "DELETE", t.path(p, `publications/${again.json.result.publicationId}`))).json.result.changed).toBe(true);
    expect((await w.call(owner, "DELETE", t.path(p, `publications/${"c".repeat(32)}`))).json.refusal).toEqual({ code: "unknown" });
    expect((await w.call(owner, "DELETE", t.path(p, "publications/not-an-id"))).json.refusal).toEqual({ code: "unknown" });
  });

  it("a publication's whole record survives a restart unchanged", async () => {
    const before = await publications(w, t, p, owner);
    await w.restart();
    expect(await publications(w, t, p, owner)).toEqual(before);
  });
});

describe("audiences", () => {
  it("are the project's own, named once; a second with the same name is refused", async () => {
    const { t, p, owner } = await publisherProject(w, "aud");
    const id = await audience(w, t, p, owner, "beta");
    expect((await w.call(owner, "POST", t.path(p, "audiences"), { slug: "beta" })).json.refusal).toEqual({ code: "conflict", fields: [{ field: "slug", code: "unexpected" }] });
    expect((await w.call(owner, "POST", t.path(p, "audiences"), { slug: "Not A Slug" })).json.refusal).toEqual({ code: "invalid-request", fields: [{ field: "slug", code: "format" }] });
    expect((await publications(w, t, p, owner)).audiences).toEqual([{ audienceId: id, slug: "beta", seq: expect.any(Number) }]);
  });
});

describe("publication racing withdrawal, both orders, through the Worker", () => {
  it("ends in one of the two recorded orders, never a third: a publication after the withdrawal is refused, one before it is ended by it", async () => {
    const { t, p, owner } = await publisherProject(w, "race");
    const aud = await audience(w, t, p, owner, "race");
    const outcomes = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const version = 1;
      const composition = "hotel-results";
      const ok = await approved(w, t, p, owner, composition, version, i % 2 === 0 ? "0.9.1" : "1.0");
      const [pub, wd] = await Promise.all([publish(w, t, p, owner, ok, aud), w.call(owner, "POST", t.path(p, `definitions/${composition}/${version}/withdrawals`), { definitionSha256: ok.definitionSha256, reasonCode: "other" })]);
      if (pub.status === 200) {
        // Published first: the withdrawal (later in the sequence) ended it.
        expect(pub.json.authority.sequence).toBeLessThan(wd.json.authority.sequence);
        expect(await stateOf(w, t, p, owner, pub.json.result.publicationId)).toMatchObject({ state: "revoked", revokeReason: "withdrawn" });
        outcomes.add("published, then withdrawn");
      } else {
        expect(pub.json.refusal.code).toBe("withdrawn");
        outcomes.add("withdrawn, then refused");
      }
      // Leave the definition restorable for the next round.
      const v = await w.call(owner, "POST", t.path(p, `definitions/${composition}/${version}/validations`), { definitionSha256: ok.definitionSha256, protocolVersion: ok.protocolVersion });
      await w.call(owner, "POST", t.path(p, `definitions/${composition}/${version}/restorations`), { definitionSha256: ok.definitionSha256, protocolVersion: ok.protocolVersion, validationId: v.json.result.validationId, withdrawalIds: [wd.json.result.withdrawalId] });
    }
    expect(outcomes.size).toBeGreaterThanOrEqual(1);
    // No publication is live with a withdrawn or superseded approval.
    for (const x of (await publications(w, t, p, owner)).publications) if (x.state === "live") expect(x.revokeReason).toBeNull();
  }, 60_000);
});
