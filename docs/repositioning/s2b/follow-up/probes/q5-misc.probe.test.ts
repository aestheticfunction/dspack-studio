/** Follow-up review, Node core: the surface-epoch check under damaged state (M10), and a failed tool's audit row. */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { realEngine } from "../test/core";
import { project, submit, toConfirmation } from "../test/s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => { vi.spyOn(console, "log").mockImplementation(() => {}); real = await realEngine(); });

describe("Q5", () => {
  it("M10: a surface row whose epoch differs from its session's exists only as damaged state; what the acceptance then does", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const rows = s.sqlite.prepare(`SELECT u.toolchain_epoch AS surface, e.toolchain_epoch AS session FROM surfaces u JOIN sessions e ON e.session_id = u.session_id`).all() as Json[];
    const differing = rows.filter((r) => r.surface !== r.session).length;
    let guarded = "";
    try { s.sqlite.prepare(`UPDATE surfaces SET toolchain_epoch = toolchain_epoch - 1 WHERE surface_id = ?`).run(j.surface.surfaceId); } catch (e) { guarded = String((e as Error).message); }
    s.sqlite.exec(`DROP TRIGGER surfaces_replace_once`);
    s.sqlite.prepare(`UPDATE surfaces SET toolchain_epoch = toolchain_epoch - 1 WHERE surface_id = ?`).run(j.surface.surfaceId);
    const r = await submit(s, cred.principal, j.session, j.reserve);
    console.info(`M10 surfaces issued: ${rows.length}, with an epoch other than their session's: ${differing} | a direct update is refused by storage: "${guarded}" | with the guard dropped and the row damaged, the reserve answers: ${JSON.stringify(r.refusal ?? "ACCEPTED")}`);
    expect(differing).toBe(0);
  });
  it("a tool that fails is audited with its own outcome; a refused scope is audited", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const open = await s.call(cred.principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } });
    const session = (open.result as Json).sessionId;
    const hold = await s.call(cred.principal(), "tool-call", { hotelId: "h-101" }, { params: { session, tool: "hold_choice" } });
    const noAct = await s.credential(["session"]);
    const refused = await s.call(noAct.principal(), "action-submit", { version: "v0.9", action: { name: "x", surfaceId: "y", sourceComponentId: "z", timestamp: new Date().toISOString(), context: {} } }, { params: { session } });
    console.info("tool:", JSON.stringify(hold.result ?? hold.refusal).slice(0, 160), "| scope:", JSON.stringify(refused.refusal), "| agent audit:", JSON.stringify(s.audit().slice(-3)));
  });
});
