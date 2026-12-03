/**
 * S3: discovery over the object's core in Node's SQLite (test/core.ts), where a toolchain epoch and a preparation's
 * timing can be controlled. A version published under an earlier epoch is never offered; a withdrawal, publication
 * revocation or credential revocation that overtakes discovery's preparation applies to that same request.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import type { InternalResponse } from "../src/internal";
import { gated, realEngine } from "./core";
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

describe("a superseded toolchain", () => {
  it("a new epoch offers nothing published under the old one; no task is ready; nothing is refused for it", async () => {
    const s = await project(real);
    const c = await s.credential(["discover", "session"]);
    expect(keys(await list(s, c))).toEqual(["hotel-results@3", "hotel-search@2"]);
    expect(((await task(s, c)).result as Json).executable).toBe(true);
    s.setEpoch(2);
    expect(keys(await list(s, c))).toEqual([]);
    expect((await check(s, c, s.refs["hotel-search"])).refusal).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
    expect((await task(s, c)).result).toMatchObject({ ready: false, executable: false, code: "none", session: null });
  });

  it("while a transition is pending, discovery reads on (reads are never barred) and session opening stays barred", async () => {
    const s = await project(real);
    const c = await s.credential(["discover", "session"]);
    s.setTransition(true);
    const ready = (await task(s, c)).result as Json;
    expect(ready.executable).toBe(true);
    expect((await s.call(c.principal(), "session-open", ready.session)).refusal?.code).toBe("authority-unavailable");
  });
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
