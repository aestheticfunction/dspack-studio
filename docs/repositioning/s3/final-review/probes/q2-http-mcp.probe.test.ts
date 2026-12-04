/** Diff-only review of the S3 readiness correction (untracked). HTTP and MCP in the local Worker runtime, with a real transition in the directory. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abandonTransition, activateTransition, beginTransition, toolchainState } from "../src/toolchain";
import { boundsOf } from "../test/harness";
import { Agent, ESTIMATE_REFS, execWorld, HOTEL_REFS, hotelResultsV3, pilot, type Pilot, type Protocol } from "../test/s2b";
import { mcp, structured, toolCall } from "../test/s3";
import type { World } from "../test/world";

type Json = Record<string, any>;
const brief = (x: Json) => JSON.stringify({ ready: x.ready, executable: x.executable, code: x.code ?? null, session: x.session === null ? null : `${x.session.references.length} references` });
describe("Q2", () => {
  let w: World, pl: Pilot, noContract: Pilot;
  const creds: Record<string, Agent> = {};
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [...HOTEL_REFS, ...ESTIMATE_REFS]);
    noContract = await pilot(w, [HOTEL_REFS[0]!, { composition: "hotel-results", version: 6, upload: hotelResultsV3(6) }]);
    creds["discover"] = await Agent.issue(pl, ["discover"]);
    creds["discover+session"] = await Agent.issue(pl, ["discover", "session"]);
    creds["discover+session+act"] = await Agent.issue(pl, ["discover", "session", "act"]);
    creds["no contract, full scopes"] = await Agent.issue(noContract, ["discover", "session", "act"]);
    creds["no contract, discover only"] = await Agent.issue(noContract, ["discover"]);
  }, 300_000);
  afterAll(async () => { await w.dispose(); });
  /** The task check by both ways in: the HTTP result, and whether MCP's structured result is the same value. */
  async function both(a: Agent, task: string, protocol: Protocol) {
    const http = await a.call("POST", `tasks/${task}/check`, { protocolVersion: protocol, version: 1 });
    const viaMcp = await mcp(w, a.text, toolCall("check_task", { task, version: 1, protocolVersion: protocol }));
    const m = structured(viaMcp);
    const { interface: _i, authority: _a, ...mcpRest } = m ?? {};
    const { interface: _i2, authority: _a2, ...httpRest } = http.json.result ?? {};
    return { http: http.json.result as Json, same: JSON.stringify(mcpRest) === JSON.stringify(httpRest), isError: viaMcp.json.result?.isError === true, text: JSON.parse(viaMcp.json.result.content[0].text) };
  }
  const row = async (label: string) => {
    const out: string[] = [];
    for (const [name, a] of Object.entries(creds)) for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      const tasks = name.startsWith("no contract") ? ["reserve-hotel"] : ["reserve-hotel", "convert-estimate"];
      for (const t of tasks) {
        const r = await both(a, t, protocol);
        expect(r.same, `${label}/${name}/${t}/${protocol}`).toBe(true);
        expect(r.isError).toBe(false);
        expect(JSON.stringify(r.text)).toBe(JSON.stringify(structured(await mcp(w, a.text, toolCall("check_task", { task: t, version: 1, protocolVersion: protocol })))));
        if (!r.http.executable) expect(r.http.session).toBeNull();
        if (protocol === "0.9.1" && t === "reserve-hotel") out.push(`${name}: ${brief(r.http)}`);
      }
    }
    console.info(`Q2 ${label} (HTTP = MCP in every case, both tasks, both A2UI versions): ${out.join(" | ")}`);
  };
  it("E: steady, pending, abandoned", async () => {
    const db = await w.a.d1();
    const full = creds["discover+session+act"]!;
    await row("steady");
    const body = (await both(full, "reserve-hotel", "1.0")).http.session;
    const begun = await beginTransition(db, "b".repeat(64), boundsOf(), { drainMs: 60_000 });
    try {
      await row("transition pending");
      const list = structured(await mcp(w, full.text, toolCall("list_compositions", { protocolVersion: "1.0" }))).compositions.length;
      const httpList = (await full.call("GET", "compositions")).json.result.compositions.length;
      const tasks = (await creds["discover"]!.call("GET", "tasks")).status;
      const open = await full.call("POST", "sessions", body);
      console.info(`Q2 while pending: MCP list ${list} entries, HTTP list ${httpList}, GET tasks for discover-only ${tasks}, MCP server/discover ${(await mcp(w, full.text, { jsonrpc: "2.0", id: 1, method: "server/discover", params: { _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} } } })).status} | opening the session discovered before: ${open.status} ${JSON.stringify(open.json.refusal)}`);
    } finally {
      await abandonTransition(db, begun.epoch);
    }
    await row("abandoned");
    const again = (await both(full, "reserve-hotel", "1.0")).http;
    const opened = await full.call("POST", "sessions", again.session);
    const est = (await both(full, "convert-estimate", "0.9.1")).http;
    console.info(`Q2 after abandoning: same session body as before the transition: ${JSON.stringify(again.session) === JSON.stringify(body)} | opens: ${opened.status} | estimate session opens: ${(await full.call("POST", "sessions", est.session)).status}`);
    // A completed change of epoch, back to the running build if the directory permits it.
    const state = await toolchainState(db);
    let completed = "";
    try {
      const b2 = await beginTransition(db, (state as Json).build ?? (state as Json).current?.build, boundsOf(), { drainMs: 60_000 });
      await activateTransition(db, b2.epoch, Date.now() + 10 * 60_000);
      const after = (await both(full, "reserve-hotel", "1.0")).http;
      completed = `epoch ${b2.epoch} active: ${brief(after)} | list ${(await full.call("GET", "compositions")).json.result?.compositions?.length} | the earlier session body: ${JSON.stringify((await full.call("POST", "sessions", body)).json.refusal)}`;
    } catch (e) { completed = `not exercised here: ${String((e as Error).message).slice(0, 200)}`; }
    console.info("Q2 completed epoch change:", completed, "| directory state keys:", JSON.stringify(Object.keys(state as Json)));
  }, 180_000);
});
