/** Independent S3 review (untracked). Withdrawal, restoration and republication; publication revocation and republication. */
import { afterAll, beforeAll, describe, it } from "vitest";
import { publish, standing } from "../test/s1c";
import { Agent, execWorld, pilot, refOf, HOTEL_REFS, type Pilot } from "../test/s2b";
import type { World } from "../test/world";

type Json = Record<string, any>;
const brief = (r: any) => (r.status === 200 ? "ok" : `${r.status} ${JSON.stringify(r.json?.refusal ?? {})}`);
describe("D2", () => {
  let w: World, pl: Pilot, a: Agent;
  beforeAll(async () => { w = await execWorld(); pl = await pilot(w, HOTEL_REFS, ["0.9.1"]); a = await Agent.issue(pl, ["discover", "session"]); }, 300_000);
  afterAll(async () => { await w.dispose(); });
  it("L1", async () => {
    const { t, p, owner } = pl;
    const ref = refOf(pl, "hotel-results", 3, "0.9.1");
    const offered = async () => ((await a.call("GET", "compositions")).json.result.compositions as Json[]).map((c) => `${c.reference.composition}@${c.reference.version}`).join(",");
    const exec = async () => (await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 })).json.result;
    const check = async () => brief(await a.call("POST", "references/check", { protocolVersion: "0.9.1", reference: ref }));
    const first = await exec();
    console.info("L1 start:", await offered(), "| executable", first.executable);
    await w.call(owner, "POST", t.path(p, "definitions/hotel-results/3/withdrawals"), { definitionSha256: ref.definitionSha256, reasonCode: "safety" });
    console.info("L1 withdrawn:", await offered(), "| check", await check(), "| task", (await exec()).code);
    const st = await standing(w, t, p, owner, "hotel-results", 3);
    const withdrawalIds = st.withdrawals.filter((x: Json) => x.composition === "hotel-results" && x.restoredGeneration === null).map((x: Json) => x.withdrawalId);
    const v = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/3/validations"), { definitionSha256: ref.definitionSha256, protocolVersion: "0.9.1" });
    const r = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/3/restorations"), { definitionSha256: ref.definitionSha256, protocolVersion: "0.9.1", validationId: v.json.result.validationId, withdrawalIds });
    console.info("L1 restored (a new approval), the old publication untouched:", brief(r), "|", await offered(), "| check", await check(), "| task", (await exec()).code, "| the session discovered before the withdrawal:", brief(await a.call("POST", "sessions", first.session)));
    const pub = await publish(w, t, p, owner, { composition: "hotel-results", version: 3, definitionSha256: ref.definitionSha256, protocolVersion: "0.9.1", approvalId: r.json.result.approvalId, approvalGeneration: r.json.result.generation }, pl.audienceId);
    const again = await exec();
    console.info("L1 published under the new approval:", brief(pub), "|", await offered(), "| check", await check(), "| executable", again.executable, "| same reference as before:", JSON.stringify(again.session.references) === JSON.stringify(first.session.references), "| session:", brief(await a.call("POST", "sessions", again.session)));
    const old = pl.refs.get("hotel-search@2/0.9.1")!;
    await w.call(owner, "DELETE", t.path(p, `publications/${old.publicationId}`));
    console.info("L1 hotel-search publication revoked:", await offered(), "| task", (await exec()).code);
    const pub2 = await publish(w, t, p, owner, { composition: "hotel-search", version: 2, definitionSha256: old.definitionSha256, protocolVersion: "0.9.1", approvalId: old.approvalId, approvalGeneration: (await standing(w, t, p, owner, "hotel-search", 2)).protocols["0.9.1"]!.approvalGeneration ?? 0 }, pl.audienceId);
    console.info("L1 published again:", brief(pub2), "|", await offered(), "| executable", (await exec()).executable);
  }, 120_000);
});
