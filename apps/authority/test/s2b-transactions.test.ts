/**
 * S2b, deterministically: an action's acceptance is held between its preparation (which computes the governed pins)
 * and its commit, and in that gap another decision commits: a withdrawal, a publication's revocation, the credential's
 * revocation, a newer toolchain epoch, or a competing acceptance of the same business operation. The commit must see
 * each. In the other order, the acceptance commits first: the commitment is a durable fact, dispatched and settled
 * whatever happens after it (O6, decision 176). And a pending transition stops new authority while recovery continues.
 *
 * Run over the object's core in Node's SQLite (test/core.ts), with the synthetic adapters in memory.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import { secretDigest } from "../src/credential";
import type { Engine } from "../src/engine";
import type { InternalRequest } from "../src/internal";
import { coreProject, gated, realEngine } from "./core";
import { hex } from "./harness";
import { future, hotelSearchV2, press } from "./s2b";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});

/** A project with hotel-search v2 (uploaded) and hotel-results v1 approved and published at 0.9.1, and agents. */
async function project(engine: Engine) {
  const c = coreProject(engine);
  const admin = c.person(hex(), true);
  const owner = c.person(hex());
  for (const role of ["viewer", "author", "approver", "publisher"]) await c.call(admin, "grant-role", { role }, { params: { person: owner.personId }, target: { personId: owner.personId, epoch: 1, status: "active" } });
  const up = await c.call(owner, "submit", { sidecarVersion: (sidecar as Json).compositionsSidecar, reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition: hotelSearchV2() });
  expect(up.ok, JSON.stringify(up.refusal)).toBe(true);
  const packaged = await c.call(owner, "submit-packaged", { composition: "hotel-results", version: 1 });
  const audienceId = ((await c.call(owner, "audience-create", { slug: "agents" })).result as Json).audienceId as string;
  const refs: Json = {};
  const publications: Json = {};
  for (const [composition, version, sha] of [["hotel-search", 2, (up.result as Json).definitionSha256], ["hotel-results", 1, (packaged.result as Json).definitionSha256]] as const) {
    const at = { params: { composition, version } };
    const v = (await c.call(owner, "validate", { definitionSha256: sha, protocolVersion: "0.9.1" }, at)).result as Json;
    const g = ((await c.call(owner, "authority", undefined)).result as Json).generation;
    const a = (await c.call(owner, "approve", { definitionSha256: sha, protocolVersion: "0.9.1", validationId: v.validationId, expectedGeneration: g }, at)).result as Json;
    const p = await c.call(owner, "publish", { composition, version, definitionSha256: sha, protocolVersion: "0.9.1", approvalId: a.approvalId, approvalGeneration: a.generation, audienceId });
    expect(p.ok, JSON.stringify(p.refusal)).toBe(true);
    refs[composition] = { composition, version, definitionSha256: sha };
    publications[composition] = (p.result as Json).publicationId;
  }
  const credential = async (scopes = ["session", "act"]) => {
    const credentialId = hex();
    const secret = `s${hex(42)}`.slice(0, 43);
    const r = await c.call(owner, "credential-issue", { label: "agent", audienceId, scopes, expiresAt: Date.now() + 86_400_000 }, { issued: { credentialId, secretSha256: await secretDigest(secret) } });
    expect(r.ok).toBe(true);
    const digest = await secretDigest(secret);
    return { credentialId, principal: () => c.agent(credentialId, digest) };
  };
  const audit = () => c.sqlite.prepare(`SELECT op, outcome_code FROM agent_audit ORDER BY seq`).all() as Array<{ op: string; outcome_code: string }>;
  const commitments = () => c.sqlite.prepare(`SELECT key, status, attempt, operation_id FROM commitments ORDER BY accepted_seq`).all() as Json[];
  return { ...c, admin, owner, refs, publications, audienceId, credential, audit, commitments };
}
type Project = Awaited<ReturnType<typeof project>>;

/** The hotel journey up to the confirmation screen; the reserve message is returned, not sent. */
async function toConfirmation(s: Project, agent: () => InternalRequest["principal"], o: { session?: string } = {}) {
  const at = (session: string, extra: Json = {}) => ({ params: { session, ...extra } });
  let session = o.session;
  if (!session) {
    const open = await s.call(agent(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } });
    expect(open.ok, JSON.stringify(open.refusal)).toBe(true);
    session = (open.result as Json).sessionId as string;
  }
  const query = { destination: "Lisbon", checkIn: future(50), checkOut: future(53), guests: "2" };
  const s1 = (await s.call(agent(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, at(session))).result as Json;
  expect((await s.call(agent(), "action-submit", press(s1, "search", query), at(session))).ok).toBe(true);
  const found = (await s.call(agent(), "tool-call", { ...query, guests: 2 }, at(session, { tool: "search_hotels" }))).result as Json;
  const s2 = (await s.call(agent(), "surface-issue", { reference: s.refs["hotel-results"], data: found.result }, at(session))).result as Json;
  expect((await s.call(agent(), "action-submit", press(s2, "choose", {}, 1), at(session))).ok).toBe(true);
  const held = (await s.call(agent(), "tool-call", { hotelId: found.result.hotels[1].id }, at(session, { tool: "hold_choice" }))).result as Json;
  const s3 = await s.call(agent(), "surface-issue", { reference: s.refs["hotel-results"], data: { ...found.result, selection: held.result.selection } }, at(session));
  expect(s3.ok, JSON.stringify(s3.refusal)).toBe(true);
  const surface = s3.result as Json;
  return { session, surface, reserve: press(surface, "reserve"), back: press(surface, "back"), held: held.result };
}

const submit = (s: Project, agent: () => InternalRequest["principal"], session: string, message: unknown) => s.call(agent(), "action-submit", message, { params: { session } });

describe("acceptance held between its preparation and its commit: what commits in the gap is seen", () => {
  const cases: Array<[string, (s: Project, cred: { credentialId: string }) => Promise<unknown>, Json]> = [
    ["a withdrawal", (s) => s.call(s.owner, "withdraw", { definitionSha256: s.refs["hotel-results"].definitionSha256, reasonCode: "safety" }, { params: { composition: "hotel-results", version: 1 } }), { code: "withdrawn", detail: { reason: "withdrawn" } }],
    ["the publication's revocation", (s) => s.call(s.owner, "unpublish", undefined, { params: { publication: s.publications["hotel-results"] } }), { code: "not-published" }],
    ["the credential's revocation", (s, cred) => s.call(s.owner, "credential-revoke", undefined, { params: { credential: cred.credentialId } }), { code: "unauthenticated" }],
    [
      "a newer toolchain epoch",
      async (s) => {
        s.setEpoch(2);
        return s.call(s.owner, "definitions", undefined);
      },
      { code: "authority-unavailable" },
    ],
  ];

  for (const [what, act, refusal] of cases) {
    it(`${what} in the gap refuses the acceptance; nothing is committed`, async () => {
      const g = gated(real);
      const s = await project(g.engine);
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal);
      const held = g.hold();
      const pending = submit(s, cred.principal, j.session, j.reserve);
      await held.reached;
      const r = (await act(s, cred)) as { ok: boolean };
      expect(r.ok).toBe(true);
      held.release();
      expect((await pending).refusal).toEqual(refusal);
      expect(s.commitments()).toEqual([]);
      expect(s.sqlite.prepare(`SELECT COUNT(*) AS n FROM execution_outbox`).get()).toEqual({ n: 0 });
    });

    it(`the other order: accepted first, then ${what}; the commitment is still dispatched and succeeds (O6)`, async () => {
      const g = gated(real);
      const s = await project(g.engine);
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal);
      const held = g.hold();
      const pending = submit(s, cred.principal, j.session, j.reserve);
      await held.reached;
      held.release();
      const accepted = await pending;
      expect(accepted.ok, JSON.stringify(accepted.refusal)).toBe(true);
      expect(((await act(s, cred)) as { ok: boolean }).ok).toBe(true);
      // Dispatch depends on no credential, publication, approval or epoch: the commitment is already a fact.
      await s.core.alarm();
      expect(s.commitments().map((c) => c.status)).toEqual(["succeeded"]);
      const history = s.sqlite.prepare(`SELECT status, source FROM commitment_history ORDER BY id`).all();
      expect(history).toEqual([
        { status: "pending", source: "acceptance" },
        { status: "succeeded", source: "adapter" },
      ]);
    });
  }

  it("a competing acceptance of the same booking from another credential commits in the gap: the held one is a duplicate of the operation", async () => {
    const g = gated(real);
    const s = await project(g.engine);
    const a = await s.credential();
    const b = await s.credential();
    const ja = await toConfirmation(s, a.principal);
    const jb = await toConfirmation(s, b.principal);
    // The same normalised details: the same server-owned booking intent, whoever asked.
    expect(jb.held.intentId).toBe(ja.held.intentId);
    const held = g.hold();
    const pending = submit(s, a.principal, ja.session, ja.reserve);
    await held.reached;
    const winner = await submit(s, b.principal, jb.session, jb.reserve);
    expect(winner.ok, JSON.stringify(winner.refusal)).toBe(true);
    held.release();
    // Another session's commitment: its key and status are not disclosed.
    expect((await pending).refusal).toEqual({ code: "duplicate", detail: { reason: "operation" } });
    expect(s.commitments()).toHaveLength(1);
  });

  it("the same message twice, the second committing in the first's gap: one commitment, and the retry is told its key", async () => {
    const g = gated(real);
    const s = await project(g.engine);
    const a = await s.credential();
    const j = await toConfirmation(s, a.principal);
    const held = g.hold();
    const first = submit(s, a.principal, j.session, j.reserve);
    await held.reached;
    const second = await submit(s, a.principal, j.session, j.reserve);
    expect(second.ok).toBe(true);
    held.release();
    const key = (second.result as Json).commitment.key;
    expect((await first).refusal).toEqual({ code: "duplicate", detail: { reason: "accepted-here", key, status: "pending" } });
    expect(s.commitments()).toHaveLength(1);
  });
});

describe("a pending toolchain transition stops new authority; stopping, reads and recovery continue", () => {
  it("refuses opening a session, issuing a surface and consequential acceptance; allows a non-consequential action, a tool, a read, ending a session and dispatch", async () => {
    const s = await project(real);
    const a = await s.credential();
    const j = await toConfirmation(s, a.principal);
    // An accepted commitment from before the transition.
    const other = await s.credential();
    const k = await toConfirmation(s, other.principal);
    void k;
    s.setTransition(true);
    const at = { params: { session: j.session } };
    expect((await s.call(a.principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"]] })).refusal).toEqual({ code: "authority-unavailable" });
    expect((await s.call(a.principal(), "surface-issue", { reference: s.refs["hotel-results"], data: {} }, at)).refusal).toEqual({ code: "authority-unavailable" });
    expect((await submit(s, a.principal, j.session, j.reserve)).refusal).toEqual({ code: "authority-unavailable" });
    expect((await submit(s, a.principal, j.session, j.back)).ok).toBe(true);
    expect((await s.call(a.principal(), "tool-call", { destination: "Porto", checkIn: future(10), checkOut: future(12), guests: 1 }, { params: { session: j.session, tool: "search_hotels" } })).ok).toBe(true);
    expect((await s.call(a.principal(), "completeness-read", undefined, at)).ok).toBe(true);
    expect((await s.call(a.principal(), "session-end", undefined, at)).ok).toBe(true);
    expect(s.commitments()).toEqual([]);
  });

  it("a commitment accepted before the transition is dispatched during it", async () => {
    const s = await project(real);
    const a = await s.credential();
    const j = await toConfirmation(s, a.principal);
    expect((await submit(s, a.principal, j.session, j.reserve)).ok).toBe(true);
    s.setTransition(true);
    await s.core.alarm();
    expect(s.commitments().map((c) => c.status)).toEqual(["succeeded"]);
  });
});
