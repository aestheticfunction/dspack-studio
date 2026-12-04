/** Independent S3 review (untracked), Node core: a change that overtakes discovery's preparation, at each prepared version; a pending transition. */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { realEngine } from "../test/core";
import { project, type Project } from "../test/s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => { vi.spyOn(console, "log").mockImplementation(() => {}); real = await realEngine(); });
/** An engine whose n-th currentPins call (from when armed) waits; `reached` resolves when it is waiting. */
function holding(realEngine: Engine) {
  let at = 0, count = 0, signal = () => {}, held: Promise<void> | null = null, release = () => {};
  const engine: Engine = { ...realEngine, currentPins: async (d, p) => { if (at > 0 && ++count === at) { at = 0; signal(); await held; } return realEngine.currentPins(d, p); } };
  return { engine, hold(n: number) { count = 0; at = n; held = new Promise<void>((r) => (release = r)); const reached = new Promise<void>((r) => (signal = r)); return { reached, release: () => release() }; } };
}
type Cred = Awaited<ReturnType<Project["credential"]>>;
const ops = {
  list: (s: Project, c: Cred) => s.call(c.principal(), "discovery-compositions", undefined, { params: { protocol: "0.9.1" } }),
  reference: (s: Project, c: Cred) => s.call(c.principal(), "discovery-reference", { protocolVersion: "0.9.1", reference: s.refs["hotel-results"] }),
  task: (s: Project, c: Cred) => s.call(c.principal(), "discovery-task", { protocolVersion: "0.9.1", version: 1 }, { params: { task: "reserve-hotel" } }),
};
const changes: Record<string, (s: Project, c: Cred) => Promise<unknown> | unknown> = {
  "withdrawal of hotel-results": (s) => s.call(s.owner, "withdraw", { definitionSha256: s.refs["hotel-results"].definitionSha256, reasonCode: "safety" }, { params: { composition: "hotel-results", version: 3 } }),
  "publication of hotel-results revoked": (s) => s.call(s.owner, "unpublish", undefined, { params: { publication: s.publications["hotel-results"] } }),
  "credential revoked": (s, c) => s.call(s.owner, "credential-revoke", undefined, { params: { credential: c.credentialId } }),
  // The object learns of a new epoch from the first request that carries it: here another credential's read.
  "toolchain epoch superseded (and observed through another request)": async (s) => { s.setEpoch(2); const other = await s.credential(["discover"]); await s.call(other.principal(), "discovery-tasks", undefined); },
};
const summary = (r: any) => (r.ok ? JSON.stringify(r.result.compositions ? (r.result.compositions as Json[]).map((x) => `${x.reference.composition}@${x.reference.version}`) : r.result.eligible !== undefined ? { eligible: r.result.eligible } : { ready: r.result.ready, executable: r.result.executable, code: r.result.code, session: r.result.session ? "present" : null }) : JSON.stringify(r.refusal));

describe("N1", () => {
  it("each change, made while each operation is preparing (held at the first and at the last prepared version)", async () => {
    for (const [opName, op] of Object.entries(ops)) {
      for (const [what, change] of Object.entries(changes)) {
        const row: string[] = [];
        for (const n of opName === "reference" ? [1] : [1, 2]) {
          const g = holding(real);
          const s = await project(g.engine);
          const c = await s.credential(["discover", "session"]);
          const baseline = summary(await op(s, c));
          const h = g.hold(n);
          const pending = op(s, c);
          await h.reached;
          await change(s, c);
          h.release();
          const overtaken = summary(await pending);
          const next = summary(await op(s, c));
          row.push(`held at version ${n}: before ${baseline} -> overtaken ${overtaken} -> next ${next}`);
          if (!what.startsWith("toolchain")) expect(overtaken, `${opName}/${what}`).toBe(next); else expect(overtaken).toBe('{"code":"authority-unavailable"}');
          expect(overtaken).not.toBe(baseline);
        }
        console.info(`N1 ${opName} / ${what}: ${row.join(" || ")}`);
      }
    }
  }, 120_000);

  it("a pending toolchain transition: what readiness says, and what the session route then does", async () => {
    const s = await project(real);
    const c = await s.credential(["discover", "session", "act"]);
    s.setTransition(true);
    const r = await ops.task(s, c);
    const x = r.result as Json;
    const open = await s.call(c.principal(), "session-open", x.session);
    const standing = await s.call(c.principal(), "mcp-standing", undefined);
    console.info("N1 transition pending: task check =", JSON.stringify({ ready: x.ready, executable: x.executable, code: x.code ?? null, session: x.session ? "present" : null, keys: Object.keys(x) }), "| any word of a transition in the answer:", /transition|unavailable|barred/i.test(JSON.stringify(r)), "| list:", summary(await ops.list(s, c)), "| session-open with that body:", JSON.stringify(open.refusal ?? "ok"), "| mcp standing:", standing.ok);
    s.setTransition(false);
    console.info("N1 transition ended: session-open:", JSON.stringify((await s.call(c.principal(), "session-open", x.session)).refusal ?? "ok"));
  });

  it("the audit of discovery and MCP operations holds codes only", async () => {
    const s = await project(real);
    const c = await s.credential(["discover", "session"]);
    const none = await s.credential(["session"]);
    await ops.list(s, c); await ops.task(s, c); await ops.reference(s, c);
    await s.call(c.principal(), "discovery-reference", { protocolVersion: "0.9.1", reference: { composition: "canary-composition-zzz", version: 77, definitionSha256: "c".repeat(64) } });
    await s.call(c.principal(), "discovery-reference", { protocolVersion: "0.9.1", reference: s.refs["hotel-results"], canaryField: "canary-value-zzz" });
    await s.call(none.principal(), "discovery-compositions", undefined, { params: { protocol: "0.9.1" } });
    await s.call(c.principal(), "mcp-standing", undefined);
    await s.call(c.principal(), "mcp-completeness", undefined, { params: { session: "f".repeat(32) } });
    const rows = s.sqlite.prepare(`SELECT op, session_id, subject_id, outcome_code FROM agent_audit ORDER BY seq`).all() as Json[];
    console.info("N1 audit:", JSON.stringify(rows.map((r) => `${r.op}:${r.outcome_code}${r.subject_id ? `:${r.subject_id}` : ""}`)));
    const all = JSON.stringify(s.sqlite.prepare(`SELECT * FROM agent_audit`).all());
    expect(all).not.toMatch(/canary|cccccccc/);
  });
});
