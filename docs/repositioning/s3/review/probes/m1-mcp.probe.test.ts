/** Independent S3 review (untracked). The MCP endpoint in the local Worker runtime: credentials, scopes, transport, canaries. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { persistedBytes } from "../test/harness";
import { credential } from "../test/s1c";
import { Agent, execWorld, hotelJourney, pilot, refOf, HOTEL_REFS, ESTIMATE_REFS, type Pilot } from "../test/s2b";
import { mcp, META, MCP_VERSION, raw, rpc, structured, toolCall } from "../test/s3";
import type { World } from "../test/world";

type Json = Record<string, any>;
const CANARY = "zzREVIEW5canary9q";
const seen: Array<{ what: string; text: string }> = [];
const show = (r: any) => `${r.status} ${r.text.length > 260 ? r.text.slice(0, 260) + "…" : r.text}${r.headers.get("www-authenticate") ? ` [WWW-Authenticate: ${r.headers.get("www-authenticate")}]` : ""}`;
const short = (r: any) => `${r.status}${r.json?.error ? ` ${r.json.error.code} "${r.json.error.message}"${r.json.error.data ? " " + JSON.stringify(r.json.error.data) : ""}${"id" in r.json ? ` id=${JSON.stringify(r.json.id)}` : ""}` : r.json?.result ? (r.json.result.isError ? ` tool-error ${JSON.stringify(r.json.result.structuredContent?.refused)}` : " result") : ""}`;

describe("M1", () => {
  let w: World, pl: Pilot, other: Pilot;
  let full: Agent, discoverOnly: Agent, sessionOnly: Agent, revoked: Agent, foreign: Agent, second: Agent;
  const keep = async (what: string, p: Promise<any>) => { const r = await p; seen.push({ what, text: `${r.text} ${[...r.headers.entries()].map(([k, v]: [string, string]) => `${k}: ${v}`).join(" ")}` }); return r; };
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [...HOTEL_REFS, ...ESTIMATE_REFS]);
    other = await pilot(w, HOTEL_REFS);
    full = await Agent.issue(pl, ["discover", "session", "act"]);
    second = await Agent.issue(pl, ["discover", "session", "act"]);
    discoverOnly = await Agent.issue(pl, ["discover"]);
    sessionOnly = await Agent.issue(pl, ["session", "act"]);
    revoked = await Agent.issue(pl, ["discover", "session"]);
    await w.call(pl.owner, "DELETE", pl.t.path(pl.p, `credentials/${revoked.credentialId}`));
    foreign = await Agent.issue(other, ["discover", "session", "act"]);
  }, 300_000);
  afterAll(async () => { await w.dispose(); });

  it("C1 credentials: every failure, on a valid request and on an invalid one", async () => {
    const unknown = `afc_${"0".repeat(32)}.${"A".repeat(43)}`;
    const creds: Record<string, string | null> = { "no Authorization": null, "malformed bearer": "not-a-credential", "well-formed, unknown": unknown, "revoked": revoked.text, "secret altered": full.text.slice(0, -4) + "AAAA" };
    const valid: string[] = [], rows: string[] = [];
    for (const [name, c] of Object.entries(creds)) {
      const a = await keep(name, mcp(w, c, rpc("server/discover")));
      const b = await keep(name, mcp(w, c, toolCall("list_compositions", { protocolVersion: "0.9.1" })));
      valid.push(a.text + a.status + a.headers.get("www-authenticate"), b.text + b.status + b.headers.get("www-authenticate"));
      // The same credential failure, on requests the transport itself would refuse or answer without the project.
      const badArgs = await keep(name, mcp(w, c, toolCall("list_compositions", { protocolVersion: "9.9" })));
      const unknownTool = await keep(name, mcp(w, c, toolCall("open_session", {})));
      const method = await keep(name, mcp(w, c, rpc("initialize")));
      const version = await keep(name, mcp(w, c, { jsonrpc: "2.0", id: 1, method: "tools/list", params: { _meta: { ...META, "io.modelcontextprotocol/protocolVersion": "2025-06-18" } } }, { headers: { "MCP-Protocol-Version": "2025-06-18" } }));
      rows.push(`C1 ${name}: valid server/discover -> ${short(a)} | valid tools/call -> ${short(b)} | invalid arguments -> ${short(badArgs)} | unknown tool -> ${short(unknownTool)} | initialize -> ${short(method)} | unsupported revision -> ${short(version)}`);
    }
    for (const r of rows) console.info(r);
    console.info("C1 valid requests with a failed credential: distinct answers", new Set(valid).size, "| example:", show(await mcp(w, null, rpc("server/discover"))));
    expect(new Set(valid).size).toBe(1);
  }, 120_000);

  it("C2 scopes, ownership and isolation", async () => {
    const j = await hotelJourney(full, pl, "0.9.1");
    const session = j.session;
    const fj = await hotelJourney(foreign, other, "0.9.1");
    const out: Json = {};
    out["no discover scope: server/discover"] = short(await keep("s", mcp(w, sessionOnly.text, rpc("server/discover"))));
    out["no discover scope: tools/list"] = short(await keep("s", mcp(w, sessionOnly.text, rpc("tools/list"))));
    out["no discover scope: list_tasks"] = short(await keep("s", mcp(w, sessionOnly.text, toolCall("list_tasks"))));
    out["no discover scope: completeness of an own-project session"] = short(await keep("s", mcp(w, sessionOnly.text, toolCall("get_task_completeness", { session }))));
    out["discover only: completeness"] = short(await keep("s", mcp(w, discoverOnly.text, toolCall("get_task_completeness", { session }))));
    const own = await keep("s", mcp(w, full.text, toolCall("get_task_completeness", { session })));
    out["own session"] = `${short(own)} ${JSON.stringify({ status: structured(own)?.completeness?.status, sessionId: structured(own)?.sessionId === session })}`;
    const http = await full.completeness(session);
    out["own session equals the HTTP route"] = JSON.stringify(structured(own)?.completeness) === JSON.stringify(http.json.result.completeness);
    const a = await keep("s", mcp(w, second.text, toolCall("get_task_completeness", { session })));
    const b = await keep("s", mcp(w, second.text, toolCall("get_task_completeness", { session: "f".repeat(32) })));
    const c = await keep("s", mcp(w, full.text, toolCall("get_task_completeness", { session: fj.session })));
    out["another credential's session (same project)"] = short(a);
    out["a session id that does not exist"] = short(b);
    out["another tenant's session"] = short(c);
    out["those three are the same answer"] = a.text === b.text && b.text === c.text;
    const mine = structured(await mcp(w, full.text, toolCall("list_compositions", { protocolVersion: "1.0" }))).compositions.length;
    const theirs = structured(await mcp(w, foreign.text, toolCall("list_compositions", { protocolVersion: "1.0" }))).compositions.length;
    out["list sizes (this project, the other tenant's)"] = `${mine}, ${theirs}`;
    const ref = refOf(pl, "conversion-review", 2, "1.0");
    out["the other tenant asking for this project's conversion-review v2"] = short(await keep("s", mcp(w, foreign.text, toolCall("get_composition", { protocolVersion: "1.0", reference: ref }))));
    for (const [k, v] of Object.entries(out)) console.info(`C2 ${k}: ${v}`);
  }, 120_000);

  it("C3 the transport: headers, revisions, JSON-RPC shapes, Origin, methods, tools that do not exist", async () => {
    const t = full.text;
    const list = rpc("tools/list");
    const call = toolCall("list_tasks");
    const cases: Record<string, () => Promise<any>> = {
      "GET": () => mcp(w, t, null, { method: "GET" }),
      "DELETE": () => mcp(w, t, null, { method: "DELETE" }),
      "PUT": () => raw(w, "PUT", "/agent/v1/mcp", { headers: { Authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify(list) }),
      "query string": () => raw(w, "POST", `/agent/v1/mcp?x=${CANARY}`, { headers: { Authorization: `Bearer ${t}`, "content-type": "application/json", "MCP-Protocol-Version": MCP_VERSION, "Mcp-Method": "tools/list" }, body: JSON.stringify(list) }),
      "Origin not allowed": () => mcp(w, t, list, { headers: { Origin: `https://${CANARY}.example` } }),
      "Origin null": () => mcp(w, t, list, { headers: { Origin: "null" } }),
      "not JSON": () => mcp(w, t, null, { body: `{${CANARY}`, headers: { "Mcp-Method": "tools/list" } }),
      "text/plain": () => mcp(w, t, list, { headers: { "content-type": "text/plain" } }),
      "a batch": () => mcp(w, t, null, { body: JSON.stringify([list, list]), headers: { "Mcp-Method": "tools/list" } }),
      "a response object": () => mcp(w, t, null, { body: JSON.stringify({ jsonrpc: "2.0", id: 1, result: {} }), headers: { "Mcp-Method": "tools/list" } }),
      "a notification": () => mcp(w, t, null, { body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/cancelled", params: { _meta: META } }), headers: { "Mcp-Method": "notifications/cancelled" } }),
      "jsonrpc 1.0": () => mcp(w, t, { ...list, jsonrpc: "1.0" }),
      "id null": () => mcp(w, t, { ...list, id: null }),
      "id an object": () => mcp(w, t, { ...list, id: { x: CANARY } }),
      "id free text": () => mcp(w, t, { ...list, id: `${CANARY} with spaces <b>` }),
      "id 65 characters": () => mcp(w, t, { ...list, id: "a".repeat(65) }),
      "id a fraction": () => mcp(w, t, { ...list, id: 1.5 }),
      "id a token": () => mcp(w, t, { ...list, id: "req-7.a:b_c" }),
      "no MCP-Protocol-Version header": () => mcp(w, t, list, { headers: { "MCP-Protocol-Version": null } }),
      "no Mcp-Method header": () => mcp(w, t, list, { headers: { "Mcp-Method": null } }),
      "Mcp-Method differs": () => mcp(w, t, list, { headers: { "Mcp-Method": "tools/call" } }),
      "header and body revisions differ": () => mcp(w, t, list, { headers: { "MCP-Protocol-Version": "2025-11-25" } }),
      "unsupported revision (header and body agree)": () => mcp(w, t, { ...list, params: { _meta: { ...META, "io.modelcontextprotocol/protocolVersion": `2099-${CANARY}` } } }, { headers: { "MCP-Protocol-Version": `2099-${CANARY}` } }),
      "no _meta": () => mcp(w, t, { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      "no client capabilities": () => mcp(w, t, { jsonrpc: "2.0", id: 1, method: "tools/list", params: { _meta: { "io.modelcontextprotocol/protocolVersion": MCP_VERSION } } }),
      "no Mcp-Name on tools/call": () => mcp(w, t, call, { headers: { "Mcp-Name": null } }),
      "Mcp-Name differs": () => mcp(w, t, call, { headers: { "Mcp-Name": "check_task" } }),
      "Mcp-Name Base64 sentinel": () => mcp(w, t, call, { headers: { "Mcp-Name": `=?base64?${Buffer.from("list_tasks").toString("base64")}?=` } }),
      "Mcp-Name Base64 of another name": () => mcp(w, t, call, { headers: { "Mcp-Name": `=?base64?${Buffer.from(CANARY).toString("base64")}?=` } }),
      "initialize": () => mcp(w, t, rpc("initialize", { clientInfo: { name: CANARY } })),
      "resources/list": () => mcp(w, t, rpc("resources/list")),
      "a method with a canary name": () => mcp(w, t, rpc(`x/${CANARY}`)),
      "tools/call extra param": () => mcp(w, t, rpc("tools/call", { name: "list_tasks", arguments: {}, [CANARY]: 1 })),
      "tools/call arguments not an object": () => mcp(w, t, rpc("tools/call", { name: "list_tasks", arguments: [CANARY] })),
      "Mcp-Session-Id and Last-Event-ID present": () => mcp(w, t, list, { headers: { "Mcp-Session-Id": CANARY, "Last-Event-ID": CANARY } }),
      "valid tools/list": () => mcp(w, t, list),
    };
    for (const [name, run] of Object.entries(cases)) { const r = await keep(name, run()); console.info(`C3 ${name}: ${short(r)}${r.status === 405 ? ` allow=${r.headers.get("allow")}` : ""} cache-control=${r.headers.get("cache-control")}`); }
    const names = ["open_session", "create_session", "submit_action", "accept_action", "issue_surface", "call_tool", "settle_commitment", "dispatch", "issue_credential", "publish", "approve", "hold_choice", "reserve", CANARY];
    const answers = new Set<string>();
    for (const n of names) answers.add(short(await keep(n, mcp(w, t, toolCall(n, { session: "a".repeat(32) })))));
    const tools = (await mcp(w, t, list)).json.result.tools as Json[];
    console.info(`C3 ${names.length} tool names that would act: answers`, JSON.stringify([...answers]), "| tools listed:", tools.map((x) => `${x.name}${x.annotations.readOnlyHint ? "(read-only)" : "(!)"}`).join(", "), "| ttlMs/cacheScope:", (await mcp(w, t, list)).json.result.ttlMs, (await mcp(w, t, list)).json.result.cacheScope);
  }, 120_000);

  it("C4 tool arguments and canaries: what a refusal repeats", async () => {
    const t = full.text;
    const args: Record<string, [string, Json]> = {
      "unknown argument name": ["list_tasks", { [CANARY]: CANARY }],
      "protocolVersion a canary": ["list_compositions", { protocolVersion: CANARY }],
      "protocolVersion a number": ["list_compositions", { protocolVersion: 1 }],
      "reference with a canary composition": ["get_composition", { protocolVersion: "1.0", reference: { composition: CANARY, version: 1, definitionSha256: "0".repeat(64) } }],
      "reference with an extra member": ["get_composition", { protocolVersion: "1.0", reference: { composition: "hotel-results", version: 3, definitionSha256: "0".repeat(64), [CANARY]: 1 } }],
      "task a canary": ["check_task", { task: CANARY, version: 1, protocolVersion: "1.0" }],
      "task version 2": ["check_task", { task: "reserve-hotel", version: 2, protocolVersion: "1.0" }],
      "session a canary": ["get_task_completeness", { session: CANARY }],
      "a submitted trace beside the session": ["get_task_completeness", { session: "a".repeat(32), trace: [{ kind: "commitment", status: "succeeded" }], claim: "completed" }],
      "audience named in arguments": ["list_compositions", { protocolVersion: "1.0", audienceId: other.audienceId, tenant: other.t.tenantId }],
    };
    for (const [name, [tool, a]] of Object.entries(args)) console.info(`C4 ${name}: ${short(await keep(name, mcp(w, t, toolCall(tool, a))))}`);
    // HTTP discovery with canaries too.
    await keep("http", raw(w, "POST", "/agent/v1/references/check", { headers: { Authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify({ schema: "composer.authority/1", protocolVersion: "1.0", reference: { composition: CANARY, version: 1, definitionSha256: "0".repeat(64) }, [CANARY]: CANARY }) }));
    await keep("http", raw(w, "POST", `/agent/v1/tasks/${CANARY}/check`, { headers: { Authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify({ schema: "composer.authority/1", protocolVersion: "1.0", version: 1 }) }));
    const inResponses = seen.filter((r) => r.text.includes(CANARY)).map((r) => r.what);
    const inLogs = w.a.logs.filter((l) => l.includes(CANARY)).length;
    const inStorage = persistedBytes(`${w.dir}/state`).filter((f) => f.bytes.includes(Buffer.from(CANARY))).map((f) => f.file.split("/").slice(-2).join("/"));
    const secrets = [full.text, second.text, discoverOnly.text, sessionOnly.text, revoked.text, foreign.text].map((x) => x.split(".").pop()!);
    const secretInResponses = seen.filter((r) => secrets.some((s) => r.text.includes(s))).length;
    const secretInLogs = w.a.logs.filter((l) => secrets.some((s) => l.includes(s))).length;
    const hidden = [pl.audienceId, other.audienceId, ...[...pl.refs.values()].flatMap((r) => [r.publicationId, r.approvalId])];
    const all = seen.map((r) => r.text).join("\n");
    console.info(`C4 responses kept: ${seen.length} | with the canary: ${JSON.stringify(inResponses)} | log lines with the canary: ${inLogs} of ${w.a.logs.length} | persisted files with the canary: ${JSON.stringify(inStorage)} | responses with a credential secret: ${secretInResponses} | log lines with one: ${secretInLogs} | audience, publication or approval ids in any response: ${hidden.filter((h) => all.includes(h)).length}`);
    console.info("C4 a log line for an MCP request:", w.a.logs.filter((l) => l.includes('"route":"mcp"')).slice(-1)[0]?.slice(0, 400));
    expect(inResponses).toEqual([]); expect(inLogs).toBe(0); expect(inStorage).toEqual([]); expect(secretInResponses).toBe(0); expect(secretInLogs).toBe(0);
  }, 120_000);
});
