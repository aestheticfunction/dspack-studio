/**
 * S3: discovery over the object's core in Node's SQLite (test/core.ts), where a toolchain epoch and a preparation's
 * timing can be controlled. A version published under an earlier epoch is never offered; a withdrawal, publication
 * revocation or credential revocation that overtakes discovery's preparation applies to that same request.
 *
 * S3 remediation: a task check answers `executable` only as the execution routes would let this credential carry the
 * task out now. A pending toolchain transition or a missing session or act scope leaves the task ready (its steps
 * resolve) but not executable, with no session to open. A publication record that exists but no longer stands is never
 * offered.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import type { InternalResponse } from "../src/internal";
import { gated, realEngine } from "./core";
import { future, press } from "./s2b";
import { project, type Project } from "./s2b-core";

type Json = Record<string, any>;

let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});

type Cred = Awaited<ReturnType<Project["credential"]>>;
const list = (s: Project, c: Cred) => s.call(c.principal(), "discovery-compositions", undefined, { params: { protocol: "0.9.1" } });
const check = (s: Project, c: Cred, ref: Json) => s.call(c.principal(), "discovery-reference", { protocolVersion: "0.9.1", reference: ref });
const task = (s: Project, c: Cred) => s.call(c.principal(), "discovery-task", { protocolVersion: "0.9.1", version: 1 }, { params: { task: "reserve-hotel" } });
const keys = (r: InternalResponse) => {
  expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
  return ((r.result as Json).compositions as Json[]).map((c) => `${c.reference.composition}@${c.reference.version}`);
};

const FULL = ["discover", "session", "act"];
const sessionBody = (s: Project) => ({ protocolVersion: "0.9.1", task: { id: "reserve-hotel", version: 1 }, references: [s.refs["hotel-search"], s.refs["hotel-results"]] });

describe("a superseded toolchain", () => {
  it("a new epoch offers nothing published under the old one; no task is ready; nothing is refused for it", async () => {
    const s = await project(real);
    const c = await s.credential(FULL);
    expect(keys(await list(s, c))).toEqual(["hotel-results@3", "hotel-search@2"]);
    expect(((await task(s, c)).result as Json).executable).toBe(true);
    s.setEpoch(2);
    expect(keys(await list(s, c))).toEqual([]);
    expect((await check(s, c, s.refs["hotel-search"])).refusal).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
    expect((await task(s, c)).result).toMatchObject({ ready: false, executable: false, code: "none", session: null });
  });

  it("while a transition is pending, discovery reads on (reads are never barred), the task is ready but not executable, and session opening stays barred", async () => {
    const s = await project(real);
    const c = await s.credential(FULL);
    s.setTransition(true);
    expect(keys(await list(s, c))).toEqual(["hotel-results@3", "hotel-search@2"]);
    const ready = (await task(s, c)).result as Json;
    expect(ready).toMatchObject({ ready: true, executable: false, code: "authority-unavailable", session: null, consequential: { confirmation: "reviewed" } });
    expect(ready.steps.every((x: Json) => x.ok)).toBe(true);
    expect((await s.call(c.principal(), "session-open", sessionBody(s))).refusal?.code).toBe("authority-unavailable");
  });
});

describe("readiness is what this credential may carry out now (S3 remediation)", () => {
  it("a fully scoped credential with no pending transition: executable, and its `session` opens a session", async () => {
    const s = await project(real);
    const c = await s.credential(FULL);
    const r = (await task(s, c)).result as Json;
    expect(r).toMatchObject({ ready: true, executable: true, session: sessionBody(s) });
    expect(r).not.toHaveProperty("code");
    expect((await s.call(c.principal(), "session-open", r.session)).ok).toBe(true);
  });

  it("a discover-only credential: ready, not executable, `forbidden`, no session; its declarations stay readable and the session route refuses it", async () => {
    const s = await project(real);
    const c = await s.credential(["discover"]);
    const r = (await task(s, c)).result as Json;
    expect(r).toMatchObject({ ready: true, executable: false, code: "forbidden", session: null, consequential: { confirmation: "reviewed", reference: s.refs["hotel-results"] } });
    expect(r.steps.map((x: Json) => x.reference)).toEqual([s.refs["hotel-search"], s.refs["hotel-results"]]);
    expect(keys(await list(s, c))).toEqual(["hotel-results@3", "hotel-search@2"]);
    expect((await check(s, c, s.refs["hotel-results"])).ok).toBe(true);
    expect((await s.call(c.principal(), "session-open", sessionBody(s))).refusal).toEqual({ code: "forbidden" });
  });

  it("a credential that can open a session but not relay actions: ready, not executable, `forbidden`; the action route refuses it", async () => {
    const s = await project(real);
    const c = await s.credential(["discover", "session"]);
    const r = (await task(s, c)).result as Json;
    expect(r).toMatchObject({ ready: true, executable: false, code: "forbidden", session: null });
    const open = await s.call(c.principal(), "session-open", sessionBody(s));
    expect(open.ok, JSON.stringify(open.refusal)).toBe(true);
    const session = (open.result as Json).sessionId as string;
    const surface = (await s.call(c.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, { params: { session } })).result as Json;
    const query = { destination: "Lisbon", checkIn: future(50), checkOut: future(53), guests: "2" };
    expect((await s.call(c.principal(), "action-submit", press(surface, "search", query), { params: { session } })).refusal).toEqual({ code: "forbidden" });
  });

  it("precedence: a missing scope is named before a pending transition", async () => {
    const s = await project(real);
    const c = await s.credential(["discover"]);
    s.setTransition(true);
    expect((await task(s, c)).result).toMatchObject({ ready: true, executable: false, code: "forbidden", session: null });
  });

  it("an abandoned transition restores eligibility where the existing authority still stands, and only there", async () => {
    const s = await project(real);
    const c = await s.credential(FULL);
    s.setTransition(true);
    expect((await task(s, c)).result).toMatchObject({ ready: true, executable: false, code: "authority-unavailable", session: null });
    // A withdrawal during the transition: abandoning the transition does not bring that version back.
    expect((await s.call(s.owner, "withdraw", { definitionSha256: s.refs["hotel-results"].definitionSha256, reasonCode: "safety" }, { params: { composition: "hotel-results", version: 3 } })).ok).toBe(true);
    s.setTransition(false);
    expect((await task(s, c)).result).toMatchObject({ ready: false, executable: false, code: "none", session: null });
    // Another project whose authority stood throughout: executable again, and its session opens.
    const t = await project(real);
    const d = await t.credential(FULL);
    t.setTransition(true);
    expect(((await task(t, d)).result as Json).executable).toBe(false);
    t.setTransition(false);
    const r = (await task(t, d)).result as Json;
    expect(r).toMatchObject({ ready: true, executable: true, session: sessionBody(t) });
    expect((await t.call(d.principal(), "session-open", r.session)).ok).toBe(true);
  });

  it("activating a new toolchain epoch revives nothing published under the earlier one", async () => {
    const s = await project(real);
    const c = await s.credential(FULL);
    s.setTransition(true);
    expect((await task(s, c)).result).toMatchObject({ ready: true, executable: false, code: "authority-unavailable" });
    s.setEpoch(2);
    s.setTransition(false);
    expect((await task(s, c)).result).toMatchObject({ ready: false, executable: false, code: "none", session: null, consequential: { reference: null, confirmation: "unresolved" } });
    expect(keys(await list(s, c))).toEqual([]);
    expect((await check(s, c, s.refs["hotel-results"])).refusal).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
    expect((await s.call(c.principal(), "session-open", sessionBody(s))).ok).toBe(false);
  });

  it("current credential revocation and publication standing: a revoked credential gets no answer; a revoked publication leaves the task not ready", async () => {
    const s = await project(real);
    const c = await s.credential(FULL);
    expect(((await task(s, c)).result as Json).executable).toBe(true);
    expect((await s.call(s.owner, "unpublish", undefined, { params: { publication: s.publications["hotel-search"] } })).ok).toBe(true);
    expect((await task(s, c)).result).toMatchObject({ ready: false, executable: false, code: "none", session: null });
    expect((await s.call(s.owner, "credential-revoke", undefined, { params: { credential: c.credentialId } })).ok).toBe(true);
    expect((await task(s, c)).refusal).toEqual({ code: "unauthenticated" });
  });
});

describe("publication standing, not a record's existence", () => {
  // Each damage leaves hotel-results' publication record in place, unrevoked, to this audience, in this A2UI version,
  // but no longer standing by the derived rules (publicationState). No route produces either state; storage refuses the
  // change until its guard is dropped. The first is the independent review's own probe (n2-void).
  const damages: Array<[string, (s: Project) => void]> = [
    ["stamped with another toolchain epoch", (s) => s.sqlite.prepare(`UPDATE publications SET toolchain_epoch = 0 WHERE publication_id = ?`).run(s.publications["hotel-results"])],
    [
      "citing an approval that is not the one standing for its definition",
      (s) => {
        const other = (s.sqlite.prepare(`SELECT approval_id FROM publications WHERE publication_id = ?`).get(s.publications["hotel-search"]) as Json).approval_id;
        s.sqlite.prepare(`UPDATE publications SET approval_id = ? WHERE publication_id = ?`).run(other, s.publications["hotel-results"]);
      },
    ],
  ];
  for (const [what, damage] of damages) {
    it(`a publication record that still exists, unrevoked, but ${what}, is never offered`, async () => {
      const s = await project(real);
      const c = await s.credential(FULL);
      expect(((await task(s, c)).result as Json).executable).toBe(true);
      s.sqlite.exec(`DROP TRIGGER publications_revoke_once`);
      damage(s);
      expect(s.sqlite.prepare(`SELECT COUNT(*) AS n FROM publications WHERE publication_id = ? AND revoked_seq IS NULL`).get(s.publications["hotel-results"])).toEqual({ n: 1 });
      expect(keys(await list(s, c))).toEqual(["hotel-search@2"]);
      expect((await check(s, c, s.refs["hotel-results"])).refusal).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
      expect((await task(s, c)).result).toMatchObject({ ready: false, executable: false, code: "none", session: null });
    });
  }
});

describe("discovery re-checks in its commit what its preparation read", () => {
  const overtaken: Array<[string, (s: Project) => Promise<InternalResponse>, string[]]> = [
    ["a withdrawal", (s) => s.call(s.owner, "withdraw", { definitionSha256: s.refs["hotel-results"].definitionSha256, reasonCode: "safety" }, { params: { composition: "hotel-results", version: 3 } }), ["hotel-search@2"]],
    ["a publication revocation", (s) => s.call(s.owner, "unpublish", undefined, { params: { publication: s.publications["hotel-search"] } }), ["hotel-results@3"]],
  ];
  for (const [what, change, left] of overtaken) {
    it(`${what} made while the list was being prepared applies to that list`, async () => {
      const g = gated(real);
      const s = await project(g.engine);
      const c = await s.credential(["discover"]);
      const held = g.hold();
      const pending = list(s, c);
      await held.reached;
      expect((await change(s)).ok).toBe(true);
      held.release();
      expect(keys(await pending)).toEqual(left);
    });

    it(`${what} made while a task check was being prepared makes that answer not executable`, async () => {
      const g = gated(real);
      const s = await project(g.engine);
      const c = await s.credential(["discover"]);
      const held = g.hold();
      const pending = task(s, c);
      await held.reached;
      expect((await change(s)).ok).toBe(true);
      held.release();
      expect((await pending).result).toMatchObject({ ready: false, executable: false, code: "none", session: null });
    });
  }

  it("a credential revoked while the list was being prepared is unauthenticated for that list", async () => {
    const g = gated(real);
    const s = await project(g.engine);
    const c = await s.credential(["discover"]);
    const held = g.hold();
    const pending = list(s, c);
    await held.reached;
    expect((await s.call(s.owner, "credential-revoke", undefined, { params: { credential: c.credentialId } })).ok).toBe(true);
    held.release();
    expect((await pending).refusal).toEqual({ code: "unauthenticated" });
  });

  it("the audit records each discovery operation, refused or not, without any value", async () => {
    const s = await project(real);
    const c = await s.credential(["discover"]);
    await list(s, c);
    await check(s, c, { ...s.refs["hotel-search"], definitionSha256: "d".repeat(64) });
    await task(s, c);
    const ops = s.audit().filter((r) => r.op.startsWith("discovery."));
    expect(ops).toEqual([
      { op: "discovery.compositions", outcome_code: "ok" },
      { op: "discovery.reference", outcome_code: "altered" },
      { op: "discovery.task", outcome_code: "ok" },
    ]);
  });
});
