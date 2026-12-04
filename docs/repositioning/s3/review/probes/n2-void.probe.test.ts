/** Independent S3 review (untracked), Node core: a publication row that is not revoked and does not stand (a state the routes do not produce). */
import { beforeAll, describe, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { realEngine } from "../test/core";
import { project } from "../test/s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => { vi.spyOn(console, "log").mockImplementation(() => {}); real = await realEngine(); });
describe("N2", () => {
  it("void", async () => {
    const s = await project(real);
    const c = await s.credential(["discover", "session"]);
    const list = async () => { const r = await s.call(c.principal(), "discovery-compositions", undefined, { params: { protocol: "0.9.1" } }); return ((r.result as Json).compositions as Json[]).map((x) => `${x.reference.composition}@${x.reference.version}`).join(","); };
    const task = async () => (await s.call(c.principal(), "discovery-task", { protocolVersion: "0.9.1", version: 1 }, { params: { task: "reserve-hotel" } })).result as Json;
    const before = await list();
    let guarded = "";
    try { s.sqlite.prepare(`UPDATE publications SET toolchain_epoch = 0 WHERE composition = 'hotel-results'`).run(); } catch (e) { guarded = String((e as Error).message); }
    for (const t of s.sqlite.prepare(`SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'publications'`).all() as Json[]) s.sqlite.exec(`DROP TRIGGER ${t.name}`);
    s.sqlite.prepare(`UPDATE publications SET toolchain_epoch = 0 WHERE composition = 'hotel-results'`).run();
    const row = s.sqlite.prepare(`SELECT revoked_seq FROM publications WHERE composition = 'hotel-results'`).get() as Json;
    const x = await task();
    const open = await s.call(c.principal(), "session-open", { protocolVersion: "0.9.1", task: { id: "reserve-hotel", version: 1 }, references: [s.refs["hotel-search"], s.refs["hotel-results"]] });
    console.info(`N2 ${process.env.TAG ?? "REVIEWED"}: before ${before} | storage refuses the change: "${guarded}" | with the guard dropped, the row unrevoked (revoked_seq ${row.revoked_seq}) and of another epoch: discovery offers ${await list()} | task ${JSON.stringify({ executable: x.executable, code: x.code ?? null })} | the session route: ${JSON.stringify(open.refusal ?? "ok")}`);
  });
});
