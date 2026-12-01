/**
 * ID-4 for S1c, deterministically: the check and the change it authorizes are one synchronous commit. A publication is
 * held between its preparation (which computes the current pins) and its commit, and in that gap a withdrawal, a
 * revocation of the publisher's role, or a newer toolchain epoch is decided. The commit must see each.
 *
 * And, on a clock the test controls: credential authentication against revocation, rotation and expiry at their
 * exact boundaries, and the index outbox's bounded retries (N4). Run over the object's core in Node's SQLite
 * (test/core.ts).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { secretDigest } from "../src/credential";
import type { Engine } from "../src/engine";
import type { InternalRequest } from "../src/internal";
import { backoffMs, INDEX_RETRY } from "../src/project";
import { coreProject, gated, realEngine } from "./core";
import { hex } from "./harness";

let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});
afterEach(() => vi.useRealTimers());

type Json = Record<string, any>;

/** A project with one person holding every role (and the admin who granted them), an approved definition and an audience. */
async function project(engine: Engine) {
  const c = coreProject(engine);
  const admin = c.person(hex(), true);
  const owner = c.person(hex());
  for (const role of ["viewer", "author", "approver", "publisher"]) {
    const r = await c.call(admin, "grant-role", { role }, { params: { person: owner.personId }, target: { personId: owner.personId, epoch: 1, status: "active" } });
    expect(r.ok).toBe(true);
  }
  const sha = ((await c.call(owner, "submit-packaged", { composition: "hotel-results", version: 1 })).result as Json).definitionSha256 as string;
  const at = { params: { composition: "hotel-results", version: 1 } };
  const v = (await c.call(owner, "validate", { definitionSha256: sha, protocolVersion: "0.9.1" }, at)).result as Json;
  const g = ((await c.call(owner, "authority", undefined)).result as Json).generation;
  const a = (await c.call(owner, "approve", { definitionSha256: sha, protocolVersion: "0.9.1", validationId: v.validationId, expectedGeneration: g }, at)).result as Json;
  const audienceId = ((await c.call(owner, "audience-create", { slug: "partners" })).result as Json).audienceId as string;
  const body = { composition: "hotel-results", version: 1, definitionSha256: sha, protocolVersion: "0.9.1", approvalId: a.approvalId, approvalGeneration: a.generation, audienceId };
  const publish = () => c.call(owner, "publish", body);
  const audit = async () => (((await c.call(owner, "audit", undefined)).result as Json).audit as Array<{ op: string; outcome_code: string }>).map((x) => `${x.op}:${x.outcome_code}`);
  return { ...c, admin, owner, sha, at, publish, audit };
}

describe("ID-4: a publication's checks are in its commit", () => {
  it("a withdrawal decided between the publication's preparation and its commit refuses it", async () => {
    const g = gated(real);
    const s = await project(g.engine);
    const held = g.hold();
    const pending = s.publish();
    await held.reached;
    expect((await s.call(s.owner, "withdraw", { definitionSha256: s.sha, reasonCode: "safety" }, s.at)).ok).toBe(true);
    held.release();
    expect((await pending).refusal).toEqual({ code: "withdrawn" });
    expect((await s.audit()).slice(-2)).toEqual(["definition.withdraw:ok", "publication.create:withdrawn"]);
  });

  it("the other order: published first, then the withdrawal ends it in its own transaction", async () => {
    const g = gated(real);
    const s = await project(g.engine);
    const held = g.hold();
    const pending = s.publish();
    await held.reached;
    held.release();
    expect((await pending).ok).toBe(true);
    const wd = await s.call(s.owner, "withdraw", { definitionSha256: s.sha, reasonCode: "safety" }, s.at);
    expect((wd.result as Json).publicationsEnded).toBe(1);
    expect((await s.audit()).slice(-3)).toEqual(["publication.create:ok", "publication.revoke:withdrawn", "definition.withdraw:ok"]);
  });

  it("the publisher's role revoked in the gap refuses the publication", async () => {
    const g = gated(real);
    const s = await project(g.engine);
    const held = g.hold();
    const pending = s.publish();
    await held.reached;
    expect((await s.call(s.admin, "revoke-role", undefined, { params: { person: s.owner.personId, role: "publisher" } })).ok).toBe(true);
    held.release();
    expect((await pending).refusal).toEqual({ code: "forbidden" });
  });

  it("a newer toolchain epoch observed in the gap refuses the publication prepared under the older one", async () => {
    const g = gated(real);
    const s = await project(g.engine);
    const held = g.hold();
    const pending = s.publish();
    await held.reached;
    s.setEpoch(2);
    expect((await s.call(s.owner, "definitions", undefined)).ok).toBe(true);
    held.release();
    // The held request carries the epoch it read (1); the object now holds 2.
    const r = await pending;
    expect(r.refusal).toEqual({ code: "authority-unavailable" });
  });
});

describe("credentials on a controlled clock: every boundary is exact", () => {
  async function issued(s: Awaited<ReturnType<typeof project>>, expiresAt: number) {
    const audienceId = ((await s.call(s.owner, "audience-create", { slug: `a${hex(8)}` })).result as Json).audienceId;
    const credentialId = hex();
    const secret = `s${hex(42)}`.slice(0, 43);
    const r = await s.call(s.owner, "credential-issue", { label: "agent", audienceId, scopes: ["discover"], expiresAt }, { issued: { credentialId, secretSha256: await secretDigest(secret) } });
    expect(r.ok).toBe(true);
    return { credentialId, secret };
  }
  const ask = async (s: Awaited<ReturnType<typeof project>>, credentialId: string, secret: string) =>
    s.call({ kind: "agent", tenantId: s.tenantId, projectId: s.projectId, credentialId, secretSha256: await secretDigest(secret), readAt: Date.now(), toolchain: { epoch: 1, build: real.build, transition: false, lifetimeMs: 10_000, toleranceMs: 1_000 } } as InternalRequest["principal"], "agent-whoami", undefined);

  it("revocation and authentication, in both orders: before the revocation it stands, after it every secret fails", async () => {
    const s = await project(real);
    const c = await issued(s, Date.now() + 60_000);
    const before = await ask(s, c.credentialId, c.secret);
    expect(before.ok).toBe(true);
    const revoked = await s.call(s.owner, "credential-revoke", undefined, { params: { credential: c.credentialId } });
    expect(before.authority!.sequence).toBeLessThan((revoked.result as Json).revokedSeq);
    expect((await ask(s, c.credentialId, c.secret)).refusal).toEqual({ code: "unauthenticated" });
  });

  it("expiry: valid until the millisecond before, refused at it", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const T = Date.UTC(2026, 11, 1, 12);
    vi.setSystemTime(T);
    const s = await project(real);
    const c = await issued(s, T + 20_000);
    vi.setSystemTime(T + 19_999);
    expect((await ask(s, c.credentialId, c.secret)).ok).toBe(true);
    vi.setSystemTime(T + 20_000);
    expect((await ask(s, c.credentialId, c.secret)).refusal).toEqual({ code: "unauthenticated" });
  });

  it("rotation overlap: the old secret until the millisecond before its deadline; never past the credential's expiry", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const T = Date.UTC(2026, 11, 1, 12);
    vi.setSystemTime(T);
    const s = await project(real);
    const c = await issued(s, T + 30_000);
    const next = `n${hex(42)}`.slice(0, 43);
    const rot = await s.call(s.owner, "credential-rotate", { overlapSeconds: 10 }, { params: { credential: c.credentialId }, issued: { credentialId: c.credentialId, secretSha256: await secretDigest(next) } });
    expect(rot.result).toMatchObject({ previousSecretNotAfter: T + 10_000, expiresAt: T + 30_000 });
    vi.setSystemTime(T + 9_999);
    expect((await ask(s, c.credentialId, c.secret)).ok).toBe(true);
    vi.setSystemTime(T + 10_000);
    expect((await ask(s, c.credentialId, c.secret)).refusal).toEqual({ code: "unauthenticated" });
    expect((await ask(s, c.credentialId, next)).ok).toBe(true);
    // A second rotation with an overlap reaching past the expiry ends with the expiry.
    const third = `t${hex(42)}`.slice(0, 43);
    const again = await s.call(s.owner, "credential-rotate", { overlapSeconds: 3_600 }, { params: { credential: c.credentialId }, issued: { credentialId: c.credentialId, secretSha256: await secretDigest(third) } });
    expect((again.result as Json).previousSecretNotAfter).toBe(T + 30_000);
    vi.setSystemTime(T + 30_000);
    expect((await ask(s, c.credentialId, next)).refusal).toEqual({ code: "unauthenticated" });
    expect((await ask(s, c.credentialId, third)).refusal).toEqual({ code: "unauthenticated" });
  });
});

describe("N4: the index outbox retries a bounded number of times, then records what is unresolved", () => {
  it("backs off between attempts, exhausts after its limit with an audit row of server ids and codes only, and still decides locally", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    let now = Date.UTC(2026, 11, 1, 12);
    vi.setSystemTime(now);
    const s = await project(real);
    s.dir.state.failing = true;
    const late = hex();
    const grant = await s.call(s.admin, "grant-role", { role: "viewer" }, { params: { person: late }, target: { personId: late, epoch: 1, status: "active" } });
    expect(grant.ok).toBe(true);
    // A request before the retry is due does not attempt it.
    for (let attempt = 1; attempt < INDEX_RETRY.attempts; attempt++) {
      now += backoffMs(attempt) - 1;
      vi.setSystemTime(now);
      await s.call(s.owner, "definitions", undefined);
      const row = s.sqlite.prepare(`SELECT attempts, state FROM index_outbox WHERE subject = ?`).get(late) as { attempts: number; state: string };
      expect(row).toEqual({ attempts: attempt, state: "pending" });
      now += 1;
      vi.setSystemTime(now);
      await s.call(s.owner, "definitions", undefined);
    }
    const row = s.sqlite.prepare(`SELECT attempts, state FROM index_outbox WHERE subject = ?`).get(late) as { attempts: number; state: string };
    expect(row).toEqual({ attempts: INDEX_RETRY.attempts, state: "exhausted" });
    expect((await s.audit()).filter((a) => a.startsWith("index.exhausted"))).toEqual(["index.exhausted:exhausted"]);
    expect(((await s.call(s.owner, "authority", undefined)).result as Json).directoryIndex).toEqual({ pending: 0, exhausted: 1 });
    // The object still decides: the role it granted works, though the index never learned it.
    expect((await s.call(s.person(late), "definitions", undefined)).ok).toBe(true);
    // An exhausted row is not retried; a later change is delivered once the directory is back.
    s.dir.state.failing = false;
    const sent = s.dir.writes.length;
    await s.call(s.admin, "revoke-role", undefined, { params: { person: late, role: "viewer" } });
    expect(s.dir.writes.slice(sent).map((x) => x.args.slice(-2))).toEqual([[expect.any(Number), 0]]);
  });

  it("a delivered write is not sent again; the writes carry their sequences, so the directory can order them", async () => {
    const s = await project(real);
    const n = s.dir.writes.length;
    const p1 = hex();
    for (const role of ["viewer", "author"]) await s.call(s.admin, "grant-role", { role }, { params: { person: p1 }, target: { personId: p1, epoch: 1, status: "active" } });
    await s.call(s.admin, "revoke-role", undefined, { params: { person: p1, role: "viewer" } });
    await s.call(s.owner, "definitions", undefined);
    const mine = s.dir.writes.slice(n);
    expect(mine.length).toBe(3);
    const seqs = mine.map((x) => x.args[3] as number);
    expect([...seqs].sort((a, b) => a - b)).toEqual(seqs);
    expect(new Set(seqs).size).toBe(3);
  });
});
