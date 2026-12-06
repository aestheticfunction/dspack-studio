/**
 * S3: the read-only MCP endpoint in the local Worker runtime, at the pinned revision (2026-07-28). Each tool is the
 * same operation as its HTTP route, under the same gates; the transport refuses what the revision says it must, and no
 * answer repeats a value a client sent.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abandonTransition, beginTransition } from "../src/toolchain";
import { boundsOf, persistedBytes } from "./harness";
import { Agent, ESTIMATE_REFS, execWorld, HOTEL_REFS, hotelJourney, hotelResultsV3, pilot, refOf, type Pilot, type Protocol } from "./s2b";
import { credential } from "./s1c";
import { mcp, MCP_VERSION, rpc, structured, toolCall, type Raw } from "./s3";
import type { World } from "./world";

type Json = Record<string, any>;

const CANARY = "zqmcpcanaryq9b2";
const TOOLS = ["list_compositions", "get_composition", "list_tasks", "check_task", "get_task_completeness"];
const seen: Array<{ what: string; text: string }> = [];
const note = (what: string, r: Raw) => (seen.push({ what, text: r.text }), r);
const without = (o: Json, ...keys: string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

let w: World;
let pl: Pilot;
let discoverer: Agent;
let full: Agent;
let otherFull: Agent;
let sessionOnly: Agent;

beforeAll(async () => {
  w = await execWorld();
  pl = await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS]);
  discoverer = await Agent.issue(pl, ["discover"]);
  full = await Agent.issue(pl, ["discover", "session", "act"]);
  otherFull = await Agent.issue(pl, ["discover", "session", "act"]);
  sessionOnly = await Agent.issue(pl, ["session", "act"]);
}, 240_000);
afterAll(() => w?.dispose({ remove: true }));

/** Every answer the transport gives is JSON-RPC 2.0, marked not to be cached. */
function wellFormed(r: Raw) {
  expect(r.headers.get("cache-control")).toBe("no-store");
  if (r.status === 405) return;
  expect(r.headers.get("content-type")).toMatch(/^application\/json/);
  expect(r.json.jsonrpc).toBe("2.0");
}

describe("discover and list", () => {
  it("server/discover names the one supported revision and says nothing may be cached", async () => {
    const r = note("discover", await mcp(w, discoverer.text, rpc("server/discover", {}, "d-1")));
    wellFormed(r);
    expect(r.status, r.text).toBe(200);
    expect(r.json.id).toBe("d-1");
    expect(r.json.result).toMatchObject({ resultType: "complete", supportedVersions: [MCP_VERSION], capabilities: { tools: { listChanged: false } }, ttlMs: 0, cacheScope: "private", _meta: { "io.modelcontextprotocol/serverInfo": { name: "composer-authority" } } });
  });

  it("tools/list: five read-only tools, none of which acts, dispatches, settles, issues or publishes", async () => {
    const r = note("tools/list", await mcp(w, discoverer.text, rpc("tools/list", {}, 2)));
    wellFormed(r);
    expect(r.json.id).toBe(2);
    expect(r.json.result).toMatchObject({ resultType: "complete", ttlMs: 0, cacheScope: "private" });
    const tools = r.json.result.tools as Json[];
    expect(tools.map((t) => t.name)).toEqual(TOOLS);
    for (const t of tools) {
      expect(t.annotations).toEqual({ readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });
      expect(t.inputSchema).toMatchObject({ type: "object", additionalProperties: false });
      expect(t.outputSchema.required).toEqual(["interface", "authority"]);
      expect(Object.keys(t.inputSchema.properties)).not.toEqual(expect.arrayContaining(["trace", "claim", "outcome", "action", "message"]));
    }
    const versioned = tools.filter((t) => ["list_compositions", "get_composition", "check_task"].includes(t.name));
    for (const t of versioned) expect(t.inputSchema.required).toContain("protocolVersion");
  });

  it("an Mcp-Name in the Base64 sentinel form is decoded", async () => {
    const r = note("base64 name", await mcp(w, discoverer.text, toolCall("list_tasks"), { headers: { "Mcp-Name": `=?base64?${Buffer.from("list_tasks").toString("base64")}?=` } }));
    expect(r.status, r.text).toBe(200);
    expect(structured(r).tasks).toHaveLength(2);
  });
});

describe("each tool is the HTTP route's operation", () => {
  it("list_compositions, get_composition, list_tasks and check_task answer as the routes do, in each A2UI version", async () => {
    const http = (await discoverer.call("GET", "compositions")).json.result;
    const tasks = (await discoverer.call("GET", "tasks")).json.result;
    const lt = note("list_tasks", await mcp(w, discoverer.text, toolCall("list_tasks")));
    expect(without(structured(lt), "interface", "authority")).toEqual(without(tasks, "interface", "authority"));
    expect(JSON.parse(lt.json.result.content[0].text)).toEqual(structured(lt));
    expect(lt.json.result).not.toHaveProperty("isError");
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      const lc = note("list_compositions", await mcp(w, discoverer.text, toolCall("list_compositions", { protocolVersion: protocol })));
      expect(structured(lc)).toMatchObject({ interface: "composer.agent-interface/1", authority: "server", evaluated: "request", protocolVersion: protocol });
      expect(structured(lc).compositions).toEqual(http.compositions.filter((c: Json) => c.protocolVersion === protocol));
      const ref = refOf(pl, "conversion-review", 2, protocol);
      const gc = note("get_composition", await mcp(w, discoverer.text, toolCall("get_composition", { protocolVersion: protocol, reference: ref })));
      expect(structured(gc)).toEqual((await discoverer.call("POST", "references/check", { protocolVersion: protocol, reference: ref })).json.result);
      for (const task of ["reserve-hotel", "convert-estimate"]) {
        // The same answer by either way in, for each standing: a discover-only credential's task is ready, not
        // executable (S3 remediation); a fully scoped one's is executable.
        for (const [agent, executable] of [[discoverer, false], [full, true]] as const) {
          const ct = note("check_task", await mcp(w, agent.text, toolCall("check_task", { task, version: 1, protocolVersion: protocol })));
          const route = (await agent.call("POST", `tasks/${task}/check`, { protocolVersion: protocol, version: 1 })).json.result;
          expect(structured(ct)).toEqual(route);
          expect(structured(ct)).toMatchObject({ ready: true, executable, ...(executable ? {} : { code: "forbidden", session: null }) });
        }
      }
    }
  });

  it("a tool's refusal is a tool result with the route's closed code, never a value sent", async () => {
    const ref = refOf(pl, "hotel-results", 3, "0.9.1");
    const altered = note("altered", await mcp(w, discoverer.text, toolCall("get_composition", { protocolVersion: "0.9.1", reference: { ...ref, definitionSha256: "c".repeat(64) } })));
    expect(altered.status).toBe(200);
    expect(altered.json.result.isError).toBe(true);
    expect(structured(altered)).toEqual({ interface: "composer.agent-interface/1", authority: "server", refused: { code: "altered", fields: [{ field: "definitionSha256", code: "mismatch" }] } });
    const unknown = note("unknown ref", await mcp(w, discoverer.text, toolCall("get_composition", { protocolVersion: "0.9.1", reference: { ...ref, composition: `${CANARY}-x` } })));
    expect(structured(unknown).refused).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
  });

  it("invalid arguments are a tool result naming the server's own fields; unknown arguments are counted", async () => {
    const cases: Array<[string, Json, Json]> = [
      ["list_compositions", {}, { code: "invalid-request", fields: [{ field: "protocolVersion", code: "required" }] }],
      ["list_compositions", { protocolVersion: CANARY }, { code: "invalid-request", fields: [{ field: "protocolVersion", code: "range" }] }],
      ["list_compositions", { protocolVersion: "1.0", [CANARY]: CANARY, trace: [] }, { code: "invalid-request", unknownFields: 2 }],
      ["get_composition", { protocolVersion: "1.0", reference: CANARY }, { code: "invalid-request", fields: [{ field: "reference", code: "type" }] }],
      ["get_composition", { protocolVersion: "1.0", reference: { composition: CANARY.toUpperCase(), version: 1, definitionSha256: "0".repeat(64) } }, { code: "invalid-request", fields: [{ field: "reference", code: "format" }] }],
      ["check_task", { task: CANARY, version: 1, protocolVersion: "1.0" }, { code: "invalid-request", fields: [{ field: "task", code: "range" }] }],
      ["check_task", { task: "reserve-hotel", version: "1", protocolVersion: "1.0", claim: { accomplished: true } }, { code: "invalid-request", fields: [{ field: "version", code: "type" }], unknownFields: 1 }],
      ["get_task_completeness", { session: CANARY }, { code: "invalid-request", fields: [{ field: "session", code: "format" }] }],
      ["get_task_completeness", { session: "0".repeat(32), trace: [{ outcome: "accomplished" }] }, { code: "invalid-request", unknownFields: 1 }],
    ];
    for (const [name, args, refused] of cases) {
      const r = note(`args ${name}`, await mcp(w, discoverer.text, toolCall(name, args)));
      expect([name, r.status, r.json.result?.isError, structured(r)?.refused]).toEqual([name, 200, true, refused]);
    }
  });

  it("get_task_completeness: the credential's own session, with the discover and session scopes", async () => {
    const j = await hotelJourney(full, pl, "1.0", { hotel: 1 });
    expect(j.reserve.status, j.reserve.text).toBe(200);
    const http = (await full.completeness(j.session)).json.result;
    const r = note("completeness", await mcp(w, full.text, toolCall("get_task_completeness", { session: j.session })));
    expect(r.status, r.text).toBe(200);
    expect(without(structured(r), "interface", "authority")).toEqual(http);
    // Another credential, even of the same audience: the session is unknown to it.
    const other = note("completeness other", await mcp(w, otherFull.text, toolCall("get_task_completeness", { session: j.session })));
    expect(structured(other).refused).toEqual({ code: "unknown", fields: [{ field: "session", code: "unknown" }] });
    const unknown = note("completeness unknown", await mcp(w, full.text, toolCall("get_task_completeness", { session: "f".repeat(32) })));
    expect(unknown.text).toBe(other.text);
    // Without the session scope, or without the discover scope: forbidden, at the transport.
    for (const [who, a] of [["discover only", discoverer], ["session only", sessionOnly]] as Array<[string, Agent]>) {
      const f = note(`completeness ${who}`, await mcp(w, a.text, toolCall("get_task_completeness", { session: j.session })));
      expect([who, f.status, f.json.error]).toEqual([who, 403, { code: -31003, message: "Forbidden", data: { code: "forbidden" } }]);
    }
  }, 60_000);
});

describe("standing at the transport", () => {
  it("no credential, a malformed, unknown, expired or revoked one is 401 with WWW-Authenticate, in the same bytes", async () => {
    const short = await credential(w, pl.t, pl.p, pl.owner, pl.audienceId, { expiresInMs: 1_500 });
    const revoked = await credential(w, pl.t, pl.p, pl.owner, pl.audienceId);
    await w.call(pl.owner, "DELETE", pl.t.path(pl.p, `credentials/${revoked.credentialId}`));
    await new Promise((r) => setTimeout(r, 1_700));
    const texts: string[] = [];
    for (const message of [rpc("server/discover"), rpc("tools/list"), toolCall("list_tasks")]) {
      for (const [what, bearer] of [
        ["none", null],
        ["malformed", CANARY],
        ["unknown", `${discoverer.text.slice(0, -4)}AAAA`],
        ["expired", short.text],
        ["revoked", revoked.text],
      ] as Array<[string, string | null]>) {
        const r = note(`bearer ${what}`, await mcp(w, bearer, message));
        wellFormed(r);
        expect([what, r.status, r.headers.get("www-authenticate"), r.json.error.code]).toEqual([what, 401, 'Bearer realm="composer-authority"', -31001]);
        texts.push(JSON.stringify(r.json.error));
      }
    }
    expect(new Set(texts).size).toBe(1);
  });

  it("a credential without the discover scope is forbidden for every method", async () => {
    for (const message of [rpc("server/discover"), rpc("tools/list"), toolCall("list_tasks"), toolCall("list_compositions", { protocolVersion: "1.0" })]) {
      const r = note("no discover", await mcp(w, sessionOnly.text, message));
      expect([message.method, r.status, r.json.error?.code]).toEqual([message.method, 403, -31003]);
    }
  });
});

describe("the transport refuses what the revision says it must", () => {
  const ok = () => toolCall("list_tasks", {}, 7);
  const cases: Array<{ what: string; send: () => Promise<Raw>; status: number; code?: number; data?: Json }> = [
    { what: "GET", send: () => mcp(w, discoverer.text, null, { method: "GET" }), status: 405 },
    { what: "DELETE", send: () => mcp(w, discoverer.text, null, { method: "DELETE" }), status: 405 },
    { what: "Origin not allowed", send: () => mcp(w, discoverer.text, ok(), { headers: { Origin: `https://${CANARY}.example` } }), status: 403, code: -31003 },
    { what: "parse error", send: () => mcp(w, discoverer.text, ok(), { body: `{"jsonrpc":"2.0","id":1,"method":"${CANARY}"` }), status: 400, code: -32700 },
    { what: "not JSON", send: () => mcp(w, discoverer.text, ok(), { headers: { "content-type": "text/plain" } }), status: 415, code: -32600 },
    { what: "too large", send: () => mcp(w, discoverer.text, ok(), { body: JSON.stringify({ ...ok(), pad: "x".repeat(70_000) }), unread: true }), status: 413, code: -32600 },
    { what: "batch", send: () => mcp(w, discoverer.text, ok(), { body: JSON.stringify([ok(), ok()]) }), status: 400, code: -32600 },
    { what: "response object", send: () => mcp(w, discoverer.text, ok(), { body: JSON.stringify({ jsonrpc: "2.0", id: 1, result: {} }) }), status: 400, code: -32600 },
    { what: "jsonrpc 1.0", send: () => mcp(w, discoverer.text, ok(), { body: JSON.stringify({ ...ok(), jsonrpc: "1.0" }) }), status: 400, code: -32600 },
    { what: "notification", send: () => mcp(w, discoverer.text, ok(), { body: JSON.stringify(without(ok(), "id")) }), status: 400, code: -32600 },
    { what: "free-text id", send: () => mcp(w, discoverer.text, { ...ok(), id: `${CANARY} id` }), status: 400, code: -32600 },
    { what: "no Mcp-Method", send: () => mcp(w, discoverer.text, ok(), { headers: { "Mcp-Method": null } }), status: 400, code: -32020 },
    { what: "Mcp-Method differs", send: () => mcp(w, discoverer.text, ok(), { headers: { "Mcp-Method": "tools/list" } }), status: 400, code: -32020 },
    { what: "no MCP-Protocol-Version", send: () => mcp(w, discoverer.text, ok(), { headers: { "MCP-Protocol-Version": null } }), status: 400, code: -32020 },
    { what: "version header differs", send: () => mcp(w, discoverer.text, ok(), { headers: { "MCP-Protocol-Version": "2025-11-25" } }), status: 400, code: -32020 },
    { what: "no _meta", send: () => mcp(w, discoverer.text, { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "list_tasks", arguments: {} } }), status: 400, code: -32602 },
    { what: "no client capabilities", send: () => mcp(w, discoverer.text, { jsonrpc: "2.0", id: 7, method: "tools/list", params: { _meta: { "io.modelcontextprotocol/protocolVersion": MCP_VERSION } } }), status: 400, code: -32602 },
    {
      what: "unsupported revision",
      send: () => mcp(w, discoverer.text, { jsonrpc: "2.0", id: 7, method: "tools/list", params: { _meta: { "io.modelcontextprotocol/protocolVersion": "2025-06-18", "io.modelcontextprotocol/clientCapabilities": {} } } }, { headers: { "MCP-Protocol-Version": "2025-06-18" } }),
      status: 400,
      code: -32022,
      data: { requested: "", supported: [MCP_VERSION] },
    },
    { what: "unknown method", send: () => mcp(w, discoverer.text, rpc("resources/list", {}, 7)), status: 404, code: -32601 },
    { what: "initialize", send: () => mcp(w, discoverer.text, rpc("initialize", {}, 7)), status: 404, code: -32601 },
    { what: "no Mcp-Name", send: () => mcp(w, discoverer.text, ok(), { headers: { "Mcp-Name": null } }), status: 400, code: -32020 },
    { what: "Mcp-Name differs", send: () => mcp(w, discoverer.text, ok(), { headers: { "Mcp-Name": "list_compositions" } }), status: 400, code: -32020 },
    { what: "malformed Base64 name", send: () => mcp(w, discoverer.text, ok(), { headers: { "Mcp-Name": "=?base64?!!?=" } }), status: 400, code: -32020 },
    { what: "unknown tool", send: () => mcp(w, discoverer.text, toolCall(`reserve_${CANARY}`, {}, 7)), status: 400, code: -32602 },
    { what: "consequential tool name", send: () => mcp(w, discoverer.text, toolCall("reserve_hotel", {}, 7)), status: 400, code: -32602 },
    { what: "extra params", send: () => mcp(w, discoverer.text, { ...ok(), params: { ...ok().params, trace: [CANARY] } }), status: 400, code: -32602 },
    { what: "arguments not an object", send: () => mcp(w, discoverer.text, { ...ok(), params: { ...ok().params, arguments: [CANARY] } }), status: 400, code: -32602 },
  ];

  for (const c of cases) {
    it(c.what, async () => {
      const r = note(c.what, await c.send());
      wellFormed(r);
      expect(r.status, r.text).toBe(c.status);
      if (c.status === 405) {
        expect(r.headers.get("allow")).toBe("POST");
        return;
      }
      expect(r.json.error.code).toBe(c.code);
      if (c.data) expect(r.json.error.data).toEqual(c.data);
      expect(r.json).not.toHaveProperty("result");
    });
  }

  it("a query string is refused", async () => {
    const r = note("query", await w.a.mf.dispatchFetch(`http://authority.local/agent/v1/mcp?${CANARY}=1`, { method: "POST", headers: { "content-type": "application/json", Authorization: `Bearer ${discoverer.text}`, "Mcp-Method": "tools/list", "MCP-Protocol-Version": MCP_VERSION }, body: JSON.stringify(rpc("tools/list")) }).then(async (x) => ({ status: x.status, headers: x.headers as unknown as Headers, text: await x.text(), json: undefined as any })));
    expect(r.status).toBe(400);
    expect(JSON.parse(r.text).error.code).toBe(-32600);
  });
});

describe("revocation applies to the next MCP request", () => {
  it("a withdrawn version leaves list_compositions and check_task at the next call", async () => {
    const px = await pilot(w, HOTEL_REFS, ["0.9.1"]);
    const a = await Agent.issue(px, ["discover", "session", "act"]);
    const before = await mcp(w, a.text, toolCall("check_task", { task: "reserve-hotel", version: 1, protocolVersion: "0.9.1" }));
    expect(structured(before).executable).toBe(true);
    const ref = refOf(px, "hotel-search", 2, "0.9.1");
    expect((await w.call(px.owner, "POST", px.t.path(px.p, "definitions/hotel-search/2/withdrawals"), { definitionSha256: ref.definitionSha256, reasonCode: "incorrect" })).status).toBe(200);
    const listed = await mcp(w, a.text, toolCall("list_compositions", { protocolVersion: "0.9.1" }));
    expect(structured(listed).compositions.map((c: Json) => c.reference.composition)).toEqual(["hotel-results"]);
    const after = await mcp(w, a.text, toolCall("check_task", { task: "reserve-hotel", version: 1, protocolVersion: "0.9.1" }));
    expect(structured(after)).toMatchObject({ ready: false, executable: false, code: "none", session: null });
  }, 60_000);
});

describe("task readiness is current execution eligibility, the same over HTTP and MCP (S3 remediation)", () => {
  const body = { protocolVersion: "0.9.1", version: 1 };
  /** The task check by both ways in, which must agree; the HTTP answer. */
  async function both(agent: Agent, task = "reserve-hotel"): Promise<Json> {
    const http = await agent.call("POST", `tasks/${task}/check`, body);
    seen.push({ what: "task check", text: http.text });
    expect(http.status, http.text).toBe(200);
    const viaMcp = note("check_task", await mcp(w, agent.text, toolCall("check_task", { task, ...body })));
    expect(viaMcp.json.result).not.toHaveProperty("isError");
    expect(structured(viaMcp)).toEqual(http.json.result);
    return http.json.result;
  }

  it("each standing, outside a transition: discover-only and session-without-act are `forbidden`; full scopes are executable", async () => {
    const noAct = await Agent.issue(pl, ["discover", "session"]);
    for (const agent of [discoverer, noAct]) expect(await both(agent)).toMatchObject({ ready: true, executable: false, code: "forbidden", session: null, consequential: { confirmation: "reviewed" } });
    const r = await both(full);
    expect(r).toMatchObject({ ready: true, executable: true });
    expect(r).not.toHaveProperty("code");
    expect(r.session).toEqual({ protocolVersion: "0.9.1", task: { id: "reserve-hotel", version: 1 }, references: [refOf(pl, "hotel-search", 2, "0.9.1"), refOf(pl, "hotel-results", 3, "0.9.1")] });
  });

  it("during a real pending transition: ready, not executable, `authority-unavailable`, no session; reads go on; the session barrier stands; abandoning it restores eligibility", async () => {
    const session = (await both(full)).session;
    const begun = await beginTransition(await w.a.d1(), "b".repeat(64), boundsOf(), { drainMs: 60_000 });
    try {
      expect(await both(full)).toMatchObject({ ready: true, executable: false, code: "authority-unavailable", session: null, consequential: { confirmation: "reviewed" } });
      // A missing scope is named first (the documented precedence).
      expect(await both(discoverer)).toMatchObject({ ready: true, executable: false, code: "forbidden", session: null });
      const listed = note("list_compositions", await mcp(w, full.text, toolCall("list_compositions", { protocolVersion: "0.9.1" })));
      expect(structured(listed).compositions.length).toBeGreaterThan(0);
      expect((await full.call("POST", "sessions", session)).json.refusal).toEqual({ code: "authority-unavailable" });
    } finally {
      await abandonTransition(await w.a.d1(), begun.epoch);
    }
    expect(await both(full)).toMatchObject({ ready: true, executable: true, session });
    expect((await full.call("POST", "sessions", session)).status).toBe(200);
  }, 60_000);

  it("precedence: a missing confirmation contract is named before a missing scope or a pending transition", async () => {
    const p2 = await pilot(w, [HOTEL_REFS[0]!, { composition: "hotel-results", version: 5, upload: hotelResultsV3(5) }], ["0.9.1"]);
    const agents = [await Agent.issue(p2, ["discover"]), await Agent.issue(p2, ["discover", "session", "act"])];
    for (const a of agents) expect(await both(a)).toMatchObject({ ready: true, executable: false, code: "no-confirmation-contract", session: null });
    const begun = await beginTransition(await w.a.d1(), "b".repeat(64), boundsOf(), { drainMs: 60_000 });
    try {
      for (const a of agents) expect(await both(a)).toMatchObject({ ready: true, executable: false, code: "no-confirmation-contract", session: null });
    } finally {
      await abandonTransition(await w.a.d1(), begun.epoch);
    }
  }, 60_000);
});

describe("canaries in every client-controlled position of an MCP request", () => {
  it("appear in no response, log line or persisted byte", () => {
    expect(seen.length).toBeGreaterThan(60);
    for (const r of seen) expect([r.what, r.text.includes(CANARY)]).toEqual([r.what, false]);
    for (const line of w.a.logs) expect(line.includes(CANARY)).toBe(false);
    for (const f of persistedBytes(`${w.dir}/state`)) expect([f.file, f.bytes.includes(Buffer.from(CANARY))]).toEqual([f.file, false]);
  });
});
