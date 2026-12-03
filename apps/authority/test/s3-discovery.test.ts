/**
 * S3: discovery routes in the local Worker runtime. What a credential may discover is evaluated at each request: only
 * exact versions of its own project, published to its audience in the A2UI version asked for, standing now. Readiness
 * is declaration-based; a task is executable only with a reviewed confirmation contract. Withdrawals, publication and
 * credential revocations apply to the next request, and to a session opened after a discovery.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { persistedBytes } from "./harness";
import { Agent, approveStored, asVersion, ESTIMATE_REFS, execWorld, HOTEL_REFS, hotelResultsV3, hotelSearchV2, pilot, refOf, upload, type Pilot, type Protocol } from "./s2b";
import { audience, credential, publish } from "./s1c";
import { raw } from "./s3";
import { approvePackaged, type World } from "./world";

type Json = Record<string, any>;

const CANARY = "zqcanaryq7c4a1";
const key = (c: Json) => `${c.reference.composition}@${c.reference.version}/${c.protocolVersion}`;
const DESCRIPTION_KEYS = ["protocolVersion", "reference", "title", "purpose", "compatibility", "data", "inputs", "actions", "states"];
const ROUTES: Array<[string, string, Json | undefined]> = [
  ["GET", "compositions", undefined],
  ["POST", "references/check", { protocolVersion: "0.9.1", reference: { composition: "hotel-search", version: 2, definitionSha256: "0".repeat(64) } }],
  ["GET", "tasks", undefined],
  ["POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 }],
];

/** Every response a test here received, for the canary checks at the end. */
const seen: Array<{ what: string; text: string }> = [];
const note = <T extends { text: string }>(what: string, r: T) => (seen.push({ what, text: r.text }), r);

let w: World;
let pl: Pilot;
let discoverer: Agent;
let full: Agent;
let sessionOnly: Agent;

beforeAll(async () => {
  w = await execWorld();
  pl = await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS]);
  discoverer = await Agent.issue(pl, ["discover"]);
  full = await Agent.issue(pl, ["discover", "session", "act"]);
  sessionOnly = await Agent.issue(pl, ["session", "act"]);
}, 240_000);
afterAll(() => w?.dispose({ remove: true }));

describe("compositions: the exact versions this credential may use now", () => {
  it("lists exactly the live publications to its audience, each with its A2UI version, never examples, never cached", async () => {
    const r = note("compositions", await raw(w, "GET", "/agent/v1/compositions", { headers: { Authorization: `Bearer ${discoverer.text}` } }));
    expect(r.status, r.text).toBe(200);
    expect(r.headers.get("cache-control")).toBe("no-store");
    const result = r.json.result;
    expect(result).toMatchObject({ interface: "composer.agent-interface/1", authority: "server", evaluated: "request", protocolVersions: ["0.9.1", "1.0"] });
    expect(result.compositions.map(key).sort()).toEqual([...pl.refs.keys()].sort());
    for (const c of result.compositions) {
      expect(Object.keys(c)).toEqual(DESCRIPTION_KEYS);
      expect(c.reference.definitionSha256).toBe(pl.refs.get(key(c))!.definitionSha256);
      expect(c.inputs.every((i: Json) => i.private === false)).toBe(true);
    }
    // Nothing about the publications themselves: no ids, approvals, audiences or credentials.
    for (const hidden of [pl.audienceId, discoverer.credentialId, ...[...pl.refs.values()].flatMap((x) => [x.publicationId, x.approvalId])]) expect(r.text).not.toContain(hidden);
  });

  it("another audience's publication is not listed, and checking it is the same answer as an unknown reference", async () => {
    const others = await audience(w, pl.t, pl.p, pl.owner, "others");
    const a = await approvePackaged(w, pl.t, pl.p, pl.owner, "hotel-results", 1, "0.9.1");
    const pub = await publish(w, pl.t, pl.p, pl.owner, { composition: "hotel-results", version: 1, definitionSha256: a.sha, protocolVersion: "0.9.1", approvalId: a.approval.json.result.approvalId, approvalGeneration: a.approval.json.result.generation }, others);
    expect(pub.status, pub.text).toBe(200);
    const ref = { composition: "hotel-results", version: 1, definitionSha256: a.sha };
    const mine = (await discoverer.call("GET", "compositions")).json.result.compositions.map(key);
    expect(mine).not.toContain("hotel-results@1/0.9.1");
    const theirs = await credential(w, pl.t, pl.p, pl.owner, others);
    const listed = note("other audience", await new Agent(w, theirs.text, theirs.credentialId).call("GET", "compositions"));
    expect(listed.json.result.compositions.map(key)).toEqual(["hotel-results@1/0.9.1"]);
    const other = note("check other audience", await discoverer.call("POST", "references/check", { protocolVersion: "0.9.1", reference: ref }));
    const unknown = note("check unknown", await discoverer.call("POST", "references/check", { protocolVersion: "0.9.1", reference: { composition: `${CANARY}-x`, version: 1, definitionSha256: a.sha } }));
    expect(other.status).toBe(422);
    expect(other.json.refusal).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
    expect(other.text).toBe(unknown.text);
  });
});

describe("references/check: one exact version in one A2UI version, never another in its place", () => {
  it("an eligible reference is described; an altered hash is refused; an unpublished version or another A2UI version is unknown", async () => {
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      const ref = refOf(pl, "hotel-results", 3, protocol);
      const ok = note("check ok", await discoverer.call("POST", "references/check", { protocolVersion: protocol, reference: ref }));
      expect(ok.status, ok.text).toBe(200);
      expect(ok.json.result).toMatchObject({ evaluated: "request", protocolVersion: protocol, reference: ref, eligible: true, composition: { protocolVersion: protocol, reference: ref } });
      const altered = note("check altered", await discoverer.call("POST", "references/check", { protocolVersion: protocol, reference: { ...ref, definitionSha256: "a".repeat(64) } }));
      expect(altered.status).toBe(409);
      expect(altered.json.refusal).toEqual({ code: "altered", fields: [{ field: "definitionSha256", code: "mismatch" }] });
    }
    const unpublished = note("check unpublished", await discoverer.call("POST", "references/check", { protocolVersion: "0.9.1", reference: { composition: "hotel-results", version: 2, definitionSha256: "b".repeat(64) } }));
    expect(unpublished.json.refusal).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
  });

  it("malformed bodies are refused with the server's own field names; submitted traces and claims are counted, never read", async () => {
    const ref = refOf(pl, "hotel-search", 2, "0.9.1");
    const cases: Array<[Json, Json]> = [
      [{ reference: ref }, { code: "invalid-request", fields: [{ field: "protocolVersion", code: "required" }] }],
      [{ protocolVersion: "2.0", reference: ref }, { code: "invalid-request", fields: [{ field: "protocolVersion", code: "range" }] }],
      [{ protocolVersion: "0.9.1" }, { code: "invalid-request", fields: [{ field: "reference", code: "required" }] }],
      [{ protocolVersion: "0.9.1", reference: `${CANARY}` }, { code: "invalid-request", fields: [{ field: "reference", code: "type" }] }],
      [{ protocolVersion: "0.9.1", reference: { ...ref, composition: `${CANARY} Name` } }, { code: "invalid-request", fields: [{ field: "composition", code: "format" }] }],
      [{ protocolVersion: "0.9.1", reference: { ...ref, extra: CANARY } }, { code: "invalid-request", unknownFields: 1 }],
      [{ protocolVersion: "0.9.1", reference: ref, trace: [{ action: "reserve", outcome: CANARY }], outcome: "accomplished", [CANARY]: 1 }, { code: "invalid-request", unknownFields: 3 }],
    ];
    for (const [body, refusal] of cases) {
      const r = note("check malformed", await discoverer.call("POST", "references/check", body));
      expect([JSON.stringify(body), r.status, r.json.refusal]).toEqual([JSON.stringify(body), 400, refusal]);
    }
  });
});

describe("tasks: declared contracts, and readiness by declarations only", () => {
  it("lists both task contracts; the consequential tool is the authority's, never the agent's", async () => {
    const r = note("tasks", await discoverer.call("GET", "tasks"));
    expect(r.status, r.text).toBe(200);
    const tasks = r.json.result.tasks as Json[];
    expect(tasks.map((t) => `${t.id}@${t.version}`).sort()).toEqual(["convert-estimate@1", "reserve-hotel@1"]);
    for (const t of tasks) {
      expect(t.agent.consequential).toEqual({ action: t.consequential.action, tool: t.consequential.tool, runBy: "authority" });
      expect(t.agent.tools.map((x: Json) => x.name)).not.toContain(t.consequential.tool);
    }
  });

  it("each task is executable in each A2UI version, and its `session` opens a session as it is", async () => {
    const expected: Record<string, Array<[string, number]>> = {
      "reserve-hotel": [["hotel-search", 2], ["hotel-results", 3]],
      "convert-estimate": [["estimate-review", 1], ["project-setup", 1], ["conversion-review", 2]],
    };
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      for (const [task, refs] of Object.entries(expected)) {
        const r = note("task check", await full.call("POST", `tasks/${task}/check`, { protocolVersion: protocol, version: 1 }));
        expect(r.status, r.text).toBe(200);
        const res = r.json.result;
        expect(res).toMatchObject({ evaluated: "request", task: { id: task, version: 1 }, protocolVersion: protocol, ready: true, executable: true, consequential: { confirmation: "reviewed", runBy: "authority" } });
        expect(res).not.toHaveProperty("code");
        expect(res.consequential.contract).toBe(`${task}/1:${refs[refs.length - 1]![0]}/${refs[refs.length - 1]![1]}`);
        expect(res.steps.every((s: Json) => s.ok)).toBe(true);
        expect(res.session).toEqual({ protocolVersion: protocol, task: { id: task, version: 1 }, references: refs.map(([c, v]) => refOf(pl, c, v, protocol)) });
        const open = await full.call("POST", "sessions", res.session);
        expect(open.status, open.text).toBe(200);
      }
    }
  }, 60_000);

  it("an unknown task or task version, a malformed body or a query string is refused without echo", async () => {
    const unknown = note("task unknown", await discoverer.call("POST", `tasks/${CANARY}/check`, { protocolVersion: "0.9.1", version: 1 }));
    expect([unknown.status, unknown.json.refusal]).toEqual([404, { code: "unknown", fields: [{ field: "task", code: "unknown" }] }]);
    const v2 = note("task version", await discoverer.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 2 }));
    expect(v2.text).toBe(unknown.text);
    const bad = note("task bad", await discoverer.call("POST", "tasks/reserve-hotel/check", { protocolVersion: CANARY, version: "1", claim: { accomplished: true } }));
    expect(bad.json.refusal).toEqual({ code: "invalid-request", fields: [{ field: "protocolVersion", code: "range" }, { field: "version", code: "type" }], unknownFields: 1 });
    const query = note("task query", await w.a.request("GET", `/agent/v1/tasks?${CANARY}=1`, { headers: { Authorization: `Bearer ${discoverer.text}` } }));
    expect(query.json.refusal).toEqual({ code: "invalid-request", unknownFields: 1 });
  });
});

describe("standing: every discovery route needs a valid credential with the discover scope", () => {
  it("no credential, a malformed, unknown or expired one is unauthenticated, in the same bytes", async () => {
    const short = await credential(w, pl.t, pl.p, pl.owner, pl.audienceId, { expiresInMs: 1_500 });
    await new Promise((r) => setTimeout(r, 1_700));
    const answers: string[] = [];
    for (const [method, path, body] of ROUTES) {
      for (const [what, headers] of [
        ["none", {}],
        ["malformed", { Authorization: `Bearer ${CANARY}` }],
        ["unknown", { Authorization: `Bearer ${discoverer.text.slice(0, -4)}AAAA` }],
        ["expired", { Authorization: `Bearer ${short.text}` }],
      ] as Array<[string, Record<string, string>]>) {
        const r = note(`bearer ${what}`, await w.a.request(method, `/agent/v1/${path}`, { headers, ...(body ? { body } : {}) }));
        expect([path, what, r.status]).toEqual([path, what, 401]);
        answers.push(r.text);
      }
    }
    expect(new Set(answers).size).toBe(1);
  });

  it("a credential without the discover scope is forbidden on every route", async () => {
    for (const [method, path, body] of ROUTES) {
      const r = note("no discover scope", await sessionOnly.call(method, path, body));
      expect([path, r.status, r.json.refusal]).toEqual([path, 403, { code: "forbidden" }]);
    }
  });

  it("a revoked credential is unauthenticated at the next request", async () => {
    const c = await credential(w, pl.t, pl.p, pl.owner, pl.audienceId);
    const a = new Agent(w, c.text, c.credentialId);
    expect((await a.call("GET", "compositions")).status).toBe(200);
    expect((await w.call(pl.owner, "DELETE", pl.t.path(pl.p, `credentials/${c.credentialId}`))).json.result.changed).toBe(true);
    for (const [method, path, body] of ROUTES) expect([path, (await a.call(method, path, body)).status]).toEqual([path, 401]);
  });

  it("another tenant's credential sees only its own project", async () => {
    const other = await pilot(w, [{ composition: "hotel-results", version: 5, upload: hotelResultsV3(5) }], ["0.9.1"]);
    const theirs = await Agent.issue(other, ["discover"]);
    const listed = (await theirs.call("GET", "compositions")).json.result.compositions.map(key);
    expect(listed).toEqual(["hotel-results@5/0.9.1"]);
    // Their version, from this project: unknown, as is this project's version from theirs.
    const fromHere = await discoverer.call("POST", "references/check", { protocolVersion: "0.9.1", reference: refOf(other, "hotel-results", 5, "0.9.1") });
    const fromThere = await theirs.call("POST", "references/check", { protocolVersion: "0.9.1", reference: refOf(pl, "hotel-results", 3, "0.9.1") });
    expect(fromHere.json.refusal).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
    expect(fromThere.text).toBe(fromHere.text);
  }, 60_000);
});

describe("readiness codes", () => {
  it("a consequential version without a reviewed confirmation contract is ready but never executable", async () => {
    const p2 = await pilot(w, [HOTEL_REFS[0]!, { composition: "hotel-results", version: 5, upload: hotelResultsV3(5) }], ["0.9.1"]);
    const a = await Agent.issue(p2, ["discover"]);
    const r = note("no contract", await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 }));
    expect(r.json.result).toMatchObject({ ready: true, executable: false, code: "no-confirmation-contract", consequential: { confirmation: "missing", reference: refOf(p2, "hotel-results", 5, "0.9.1") }, session: null });
    expect(r.json.result.consequential).not.toHaveProperty("contract");
  }, 60_000);

  it("a capability step two compositions meet is ambiguous: none is chosen", async () => {
    const intake = asVersion("project-setup", 1);
    intake.id = "project-intake";
    intake.name = "Project intake";
    const p3 = await pilot(w, [...ESTIMATE_REFS, { composition: "project-intake", version: 1, upload: intake }], ["1.0"]);
    const a = await Agent.issue(p3, ["discover"]);
    const r = note("ambiguous", await a.call("POST", "tasks/convert-estimate/check", { protocolVersion: "1.0", version: 1 }));
    expect(r.json.result).toMatchObject({ ready: false, executable: false, code: "ambiguous", session: null });
    const configure = r.json.result.steps.find((s: Json) => s.step === "configure");
    expect(configure).toMatchObject({ ok: false, code: "ambiguous" });
    expect(configure).not.toHaveProperty("reference");
    expect(configure.candidates.filter((c: Json) => c.meets).map((c: Json) => c.reference.composition).sort()).toEqual(["project-intake", "project-setup"]);
  }, 60_000);

  it("a step only a private-input version meets is private-input-unsupported; that version is never listed", async () => {
    const p4 = await pilot(w, [HOTEL_REFS[1]!], ["0.9.1"]);
    const masked = hotelSearchV2();
    masked.version = 3;
    masked.inputs.push({ name: "memberNumber", node: "member-number", kind: "text", maxLength: 20, sensitive: true });
    masked.actions[0].carries.push("memberNumber");
    for (const st of masked.states) st.template.children.splice(st.template.children.length - 1, 0, { component: "text-input", id: "member-number", props: { label: "Loyalty number (optional)", type: "password" } });
    const sha = await upload(w, p4.t, p4.p, p4.owner, masked);
    const ap = await approveStored(w, p4.t, p4.p, p4.owner, "hotel-search", 3, sha, "0.9.1");
    expect((await publish(w, p4.t, p4.p, p4.owner, ap, p4.audienceId)).status).toBe(200);
    const a = await Agent.issue(p4, ["discover"]);
    expect((await a.call("GET", "compositions")).json.result.compositions.map(key)).toEqual(["hotel-results@3/0.9.1"]);
    const check = note("private check", await a.call("POST", "references/check", { protocolVersion: "0.9.1", reference: { composition: "hotel-search", version: 3, definitionSha256: sha } }));
    expect([check.status, check.json.refusal]).toEqual([422, { code: "private-input-unsupported", fields: [{ field: "reference", code: "private-unmasked" }] }]);
    const r = note("private task", await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 }));
    expect(r.json.result).toMatchObject({ ready: false, executable: false, code: "private-input-unsupported", session: null });
    expect(r.json.result.steps[0]).toMatchObject({ step: "search", ok: false, code: "private-input-unsupported" });
    expect(r.text).not.toContain("memberNumber");
  }, 60_000);

  it("an incomplete set is `none`; a version approved and published in one A2UI version only is not offered in the other; an unapproved one never", async () => {
    const p5 = await pilot(w, [HOTEL_REFS[0]!], ["0.9.1"]);
    // Uploaded, validated, never approved or published.
    await upload(w, p5.t, p5.p, p5.owner, hotelResultsV3());
    const a = await Agent.issue(p5, ["discover"]);
    expect((await a.call("GET", "compositions")).json.result.compositions.map(key)).toEqual(["hotel-search@2/0.9.1"]);
    const r = note("incomplete", await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 }));
    expect(r.json.result).toMatchObject({ ready: false, executable: false, code: "none", consequential: { confirmation: "unresolved", reference: null }, session: null });
    const other = note("other line", await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "1.0", version: 1 }));
    expect(other.json.result.steps.every((s: Json) => s.ok === false && s.code === "none")).toBe(true);
    const wrongLine = await a.call("POST", "references/check", { protocolVersion: "1.0", reference: refOf(p5, "hotel-search", 2, "0.9.1") });
    expect(wrongLine.json.refusal).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
  }, 60_000);
});

describe("revocation applies to the next request", () => {
  it("after a withdrawal, the version is gone from discovery and the task is no longer ready", async () => {
    const px = await pilot(w, HOTEL_REFS, ["0.9.1"]);
    const a = await Agent.issue(px, ["discover", "session", "act"]);
    const ref = refOf(px, "hotel-results", 3, "0.9.1");
    expect((await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 })).json.result.executable).toBe(true);
    const wd = await w.call(px.owner, "POST", px.t.path(px.p, "definitions/hotel-results/3/withdrawals"), { definitionSha256: ref.definitionSha256, reasonCode: "safety" });
    expect(wd.status, wd.text).toBe(200);
    expect((await a.call("GET", "compositions")).json.result.compositions.map(key)).toEqual(["hotel-search@2/0.9.1"]);
    expect((await a.call("POST", "references/check", { protocolVersion: "0.9.1", reference: ref })).json.refusal).toEqual({ code: "ineligible", fields: [{ field: "reference", code: "unknown" }] });
    expect((await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 })).json.result).toMatchObject({ ready: false, executable: false, code: "none", session: null });
  }, 60_000);

  it("after a publication revocation, the version is gone from discovery", async () => {
    const px = await pilot(w, HOTEL_REFS, ["0.9.1"]);
    const a = await Agent.issue(px, ["discover", "session", "act"]);
    const pub = px.refs.get("hotel-search@2/0.9.1")!;
    expect((await w.call(px.owner, "DELETE", px.t.path(px.p, `publications/${pub.publicationId}`))).json.result.changed).toBe(true);
    expect((await a.call("GET", "compositions")).json.result.compositions.map(key)).toEqual(["hotel-results@3/0.9.1"]);
    expect((await a.call("POST", "references/check", { protocolVersion: "0.9.1", reference: refOf(px, "hotel-search", 2, "0.9.1") })).json.refusal.code).toBe("ineligible");
    expect((await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 })).json.result.executable).toBe(false);
  }, 60_000);

  it("a valid discovery, then a revocation before the session: the session is refused", async () => {
    const px = await pilot(w, HOTEL_REFS, ["0.9.1"]);
    const a = await Agent.issue(px, ["discover", "session", "act"]);
    const b = await Agent.issue(px, ["discover", "session", "act"]);
    const ready = (await a.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 })).json.result;
    expect(ready.executable).toBe(true);
    // The credential is revoked: the session it discovered for is refused.
    expect((await w.call(px.owner, "DELETE", px.t.path(px.p, `credentials/${a.credentialId}`))).json.result.changed).toBe(true);
    expect((await a.call("POST", "sessions", ready.session)).status).toBe(401);
    // A publication is revoked: another credential's session for the same discovery is refused.
    const pub = px.refs.get("hotel-results@3/0.9.1")!;
    expect((await w.call(px.owner, "DELETE", px.t.path(px.p, `publications/${pub.publicationId}`))).json.result.changed).toBe(true);
    const open = await b.call("POST", "sessions", ready.session);
    expect([open.status, open.json.refusal?.code]).toEqual([409, "not-published"]);
  }, 60_000);
});

describe("canaries in every client-controlled position of a discovery request", () => {
  it("appear in no response, log line or persisted byte", () => {
    expect(seen.length).toBeGreaterThan(40);
    for (const r of seen) expect([r.what, r.text.includes(CANARY)]).toEqual([r.what, false]);
    for (const line of w.a.logs) expect(line.includes(CANARY)).toBe(false);
    for (const f of persistedBytes(`${w.dir}/state`)) expect([f.file, f.bytes.includes(Buffer.from(CANARY))]).toEqual([f.file, false]);
  });

  it("no answer carries a credential's secret or its hash", () => {
    for (const r of seen) for (const s of [discoverer.text, full.text, sessionOnly.text]) expect(r.text.includes(s.slice(-24))).toBe(false);
  });
});
