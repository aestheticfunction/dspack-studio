/** Independent S3 review (untracked). A publication that is not revoked and no longer stands (its approval was superseded by a reapproval). */
import { afterAll, beforeAll, describe, it } from "vitest";
import { publications } from "../test/s1c";
import { Agent, approveStored, execWorld, hotelResultsV3, pilot, refOf, upload, HOTEL_REFS, type Pilot } from "../test/s2b";
import { mcp, structured, toolCall } from "../test/s3";
import type { World } from "../test/world";

type Json = Record<string, any>;
const TAG = process.env.TAG ?? "REVIEWED";
const brief = (r: any) => (r.status === 200 ? "ok" : `${r.status} ${JSON.stringify(r.json?.refusal ?? {})}`);
describe("D3", () => {
  let w: World, pl: Pilot, a: Agent;
  beforeAll(async () => { w = await execWorld(); pl = await pilot(w, HOTEL_REFS, ["0.9.1"]); a = await Agent.issue(pl, ["discover", "session"]); }, 300_000);
  afterAll(async () => { await w.dispose(); });
  it("V1", async () => {
    const { t, p, owner } = pl;
    const ref = refOf(pl, "hotel-results", 3, "0.9.1");
    const offered = async () => ((await a.call("GET", "compositions")).json.result.compositions as Json[]).map((c) => `${c.reference.composition}@${c.reference.version}`).join(",");
    const task = async () => { const x = (await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 })).json.result; return { executable: x.executable, code: x.code ?? null, session: x.session }; };
    const before = await task();
    // Another definition is approved first, so the project's generation has moved since v3's approval.
    const sha6 = await upload(w, t, p, owner, hotelResultsV3(6));
    await approveStored(w, t, p, owner, "hotel-results", 6, sha6, "1.0");
    let reapproved = "";
    try { const again = await approveStored(w, t, p, owner, "hotel-results", 3, ref.definitionSha256, "0.9.1"); reapproved = `a new approval ${again.approvalId !== pl.refs.get("hotel-results@3/0.9.1")!.approvalId}`; } catch (e) { reapproved = `refused: ${String((e as Error).message).slice(0, 160)}`; }
    const pubs = (await publications(w, t, p, owner)).publications.map((x: Json) => `${x.state}${x.revokeReason ? `(${x.revokeReason})` : ""}`);
    const now = await task();
    const viaMcp = structured(await mcp(w, a.text, toolCall("list_compositions", { protocolVersion: "0.9.1" }))).compositions.map((c: Json) => `${c.reference.composition}@${c.reference.version}`).join(",");
    console.info(`D3 ${TAG}: reapproval of hotel-results v3: ${reapproved} | publications as a person sees them: ${JSON.stringify(pubs)} | discovery offers: ${await offered()} | over MCP: ${viaMcp} | reference check: ${brief(await a.call("POST", "references/check", { protocolVersion: "0.9.1", reference: ref }))} | task: ${JSON.stringify({ executable: now.executable, code: now.code })} | opening the session discovered before: ${brief(await a.call("POST", "sessions", before.session))}${now.session ? ` | opening the session discovery names now: ${brief(await a.call("POST", "sessions", now.session))}` : ""}`);
  }, 120_000);
});
