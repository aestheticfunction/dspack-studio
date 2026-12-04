/** Diff-only review of the S3 readiness correction (untracked), Node core. */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { scopesFor } from "../src/execution";
import { SERVER_TASKS } from "../src/tasks";
import { realEngine } from "../test/core";
import { future, press } from "../test/s2b";
import { project, submit, toConfirmation, type Project } from "../test/s2b-core";

type Json = Record<string, any>;
const mode = vi.hoisted(() => ({ noContract: false }));
vi.mock("../src/confirmation-contracts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/confirmation-contracts")>();
  return { ...actual, contractFor: (...args: Parameters<typeof actual.contractFor>) => (mode.noContract ? null : actual.contractFor(...args)) };
});
let real: Engine;
beforeAll(async () => { vi.spyOn(console, "log").mockImplementation(() => {}); real = await realEngine(); });
type Cred = Awaited<ReturnType<Project["credential"]>>;
const task = async (s: Project, c: Cred) => { const r = await s.call(c.principal(), "discovery-task", { protocolVersion: "0.9.1", version: 1 }, { params: { task: "reserve-hotel" } }); return r.ok ? (r.result as Json) : { refusal: r.refusal }; };
const brief = (x: Json) => (x.refusal ? JSON.stringify(x.refusal) : JSON.stringify({ ready: x.ready, executable: x.executable, code: x.code ?? null, session: x.session === null ? null : "present", steps: x.steps.map((s: Json) => (s.ok ? `${s.reference.composition}@${s.reference.version}` : s.code)).join(",") }));
const list = async (s: Project, c: Cred) => { const r = await s.call(c.principal(), "discovery-compositions", undefined, { params: { protocol: "0.9.1" } }); return r.ok ? ((r.result as Json).compositions as Json[]).map((x) => `${x.reference.composition}@${x.reference.version}`).join(",") : JSON.stringify(r.refusal); };
const open = async (s: Project, c: Cred, body: Json | null) => { const r = await s.call(c.principal(), "session-open", body ?? { protocolVersion: "0.9.1", task: { id: "reserve-hotel", version: 1 }, references: [s.refs["hotel-search"], s.refs["hotel-results"]] }); return r.ok ? "opened" : JSON.stringify(r.refusal); };

describe("Q1", () => {
  it("scopesFor against the tasks", () => {
    console.info("Q1 scopesFor:", JSON.stringify(Object.fromEntries(Object.entries(SERVER_TASKS).map(([k, t]) => [k, scopesFor(t)]))));
  });

  it("T: a pending transition, abandoned, and completed", async () => {
    const s = await project(real);
    const full = await s.credential(["discover", "session", "act"]);
    const before = await task(s, full);
    s.setTransition(true);
    const during = await task(s, full);
    const reads = { list: await list(s, full), tasks: (await s.call(full.principal(), "discovery-tasks", undefined)).ok, reference: (await s.call(full.principal(), "discovery-reference", { protocolVersion: "0.9.1", reference: s.refs["hotel-results"] })).ok, standing: (await s.call(full.principal(), "mcp-standing", undefined)).ok };
    console.info(`Q1 T before: ${brief(before)} | pending: ${brief(during)} | keys ${JSON.stringify(Object.keys(during))} | reads while pending: ${JSON.stringify(reads)} | session with the earlier body: ${await open(s, full, before.session)}`);
    expect(during).toMatchObject({ ready: true, executable: false, code: "authority-unavailable", session: null });
    s.setTransition(false);
    const after = await task(s, full);
    console.info(`Q1 T abandoned: ${brief(after)} | same session body as before: ${JSON.stringify(after.session) === JSON.stringify(before.session)} | opens: ${await open(s, full, after.session)}`);
    // A transition during which a publication is revoked, then abandoned: eligibility returns only where authority still stands.
    s.setTransition(true);
    const revoked = await s.call(s.owner, "unpublish", undefined, { params: { publication: s.publications["hotel-results"] } });
    const mid = await task(s, full);
    s.setTransition(false);
    console.info(`Q1 T publication revoked while pending: revoke ${revoked.ok ? "ok" : JSON.stringify(revoked.refusal)} | pending: ${brief(mid)} | abandoned: ${brief(await task(s, full))} | list: ${await list(s, full)}`);
    // A completed epoch change: nothing published under the earlier epoch is revived.
    const s2 = await project(real);
    const c2 = await s2.credential(["discover", "session", "act"]);
    s2.setTransition(true);
    const pending = await task(s2, c2);
    s2.setEpoch(2); s2.setTransition(false);
    const done = await task(s2, c2);
    console.info(`Q1 T completed epoch change: pending ${brief(pending)} | after activation ${brief(done)} | list: "${await list(s2, c2)}" | session with the earlier references: ${await open(s2, c2, null)}`);
    expect(done).toMatchObject({ ready: false, executable: false, code: "none", session: null });
  });

  it("S: the credential's scopes, and what each credential can then actually do", async () => {
    const s = await project(real);
    const rows: string[] = [];
    for (const scopes of [["discover"], ["discover", "session"], ["discover", "act"], ["discover", "session", "act"]]) {
      const c = await s.credential(scopes);
      const x = await task(s, c);
      const tasks = await s.call(c.principal(), "discovery-tasks", undefined);
      const opened = await s.call(c.principal(), "session-open", { protocolVersion: "0.9.1", task: { id: "reserve-hotel", version: 1 }, references: [s.refs["hotel-search"], s.refs["hotel-results"]] });
      let action = "-";
      if (scopes.includes("session") && scopes.includes("act")) { const j = await toConfirmation(s, c.principal); const r = await submit(s, c.principal, j.session, j.reserve); action = r.ok ? "accepted" : JSON.stringify(r.refusal); }
      else if (scopes.includes("session")) {
        // Without `act`: the session's first surface is issued, and its first (non-consequential) action is relayed.
        const session = (opened.result as Json).sessionId;
        const s1 = await s.call(c.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, { params: { session } });
        const r = await submit(s, c.principal, session, press(s1.result as Json, "search", { destination: "Lisbon", checkIn: future(50), checkOut: future(53), guests: "2" }));
        action = `surface ${s1.ok ? "issued" : JSON.stringify(s1.refusal)}, first action ${r.ok ? "accepted" : JSON.stringify(r.refusal)}`;
      }
      rows.push(`${scopes.join("+")}: ${brief(x)} | list ${await list(s, c)} | task declarations ${tasks.ok} | opening a session by hand: ${opened.ok ? "opened" : JSON.stringify(opened.refusal)} | relaying the consequential action: ${action}`);
      expect(x.executable).toBe(scopes.length === 3);
      if (scopes.length < 3) expect(x).toMatchObject({ ready: true, code: "forbidden", session: null });
    }
    for (const r of rows) console.info("Q1 S", r);
  });

  it("P: precedence over every combination; a non-executable answer never carries a session body", async () => {
    const out: string[] = [];
    for (const structural of [false, true]) for (const noContract of [false, true]) for (const scopes of [["discover", "session", "act"], ["discover"]]) for (const transition of [false, true]) {
      const s = await project(real);
      const c = await s.credential(scopes);
      if (structural) await s.call(s.owner, "unpublish", undefined, { params: { publication: s.publications["hotel-search"] } });
      mode.noContract = noContract; s.setTransition(transition);
      const x = await task(s, c);
      mode.noContract = false;
      const expected = structural ? "none" : noContract ? "no-confirmation-contract" : scopes.length < 3 ? "forbidden" : transition ? "authority-unavailable" : null;
      out.push(`${structural ? "step-fails" : "steps-ok"}/${noContract ? "no-contract" : "contract"}/${scopes.length < 3 ? "discover-only" : "full"}/${transition ? "pending" : "steady"} -> ${x.code ?? "executable"}${x.session ? " +session" : ""}`);
      expect(x.code ?? null, out.at(-1)).toBe(expected);
      expect(x.executable).toBe(expected === null);
      expect(x.session === null).toBe(expected !== null);
      expect(x.ready).toBe(!structural);
    }
    console.info("Q1 P", out.join(" | "));
  });

  it("R: the credential's standing is read in the decision: revoked while the check prepares", async () => {
    let at = 0, signal = () => {}, held: Promise<void> | null = null, release = () => {};
    const engine: Engine = { ...real, currentPins: async (d, p) => { if (at === 1) { at = 0; signal(); await held; } return real.currentPins(d, p); } };
    const s = await project(engine);
    const c = await s.credential(["discover", "session", "act"]);
    held = new Promise<void>((r) => (release = r)); const reached = new Promise<void>((r) => (signal = r)); at = 1;
    const pending = task(s, c);
    await reached;
    await s.call(s.owner, "credential-revoke", undefined, { params: { credential: c.credentialId } });
    release();
    console.info("Q1 R credential revoked during preparation:", brief(await pending));
    // The transition is read from the request's own principal, as the session route reads it.
    const s2 = await project(real);
    const c2 = await s2.credential(["discover", "session", "act"]);
    const p = c2.principal();
    s2.setTransition(true);
    const stale = await s2.call(p, "discovery-task", { protocolVersion: "0.9.1", version: 1 }, { params: { task: "reserve-hotel" } });
    const staleOpen = await s2.call(p, "session-open", (stale.result as Json).session ?? { protocolVersion: "0.9.1", task: { id: "reserve-hotel", version: 1 }, references: [s2.refs["hotel-search"], s2.refs["hotel-results"]] });
    console.info("Q1 R a request routed before the transition began (its principal says none): check", brief(stale.result as Json), "| the session route for the same principal:", staleOpen.ok ? "opened" : JSON.stringify(staleOpen.refusal));
  });
});
