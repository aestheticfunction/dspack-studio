/**
 * S2b review, the related corrections (Node core, test/core.ts):
 *
 * - A refused scope is audited. The review found the audit row written and then rolled back by the refusal's throw
 *   (0 rows, p3-core); the refusal is now returned from the commit and thrown after it.
 * - A tool's audit row records what happened: a tool that answered a failure is not recorded as "ok".
 * - A task tool needs what a surface needs: each publication the session was opened under, standing now. The review
 *   observed tool calls continuing after a revocation, and hold_choice recording a new booking intent. Reading a
 *   commitment or completeness, ending the session and a person's settlement do not depend on it.
 * - During a pending toolchain transition tools continue (as the review's K2 recorded): a tool creates no effect, and
 *   the acceptance that could is refused until the transition ends.
 *
 * The AG-UI refusal detail (a lost answer retried) is in s2b-corrections-runtime.test.ts; what the stream may carry,
 * read again against the closed vocabulary, is checked here.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { COMMITMENT_KEY } from "../src/execution";
import { allowedDetail } from "../src/refusals";
import { realEngine } from "./core";
import { future, press } from "./s2b";
import { project, submit, toConfirmation, type Project } from "./s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});
const at = (session: string, extra: Json = {}) => ({ params: { session, ...extra } });
const count = (s: Project, table: string) => (s.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
const open = async (s: Project, agent: () => any) => {
  const r = await s.call(agent(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } });
  expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
  return (r.result as Json).sessionId as string;
};
const query = (days = 70) => ({ destination: "Lisbon", checkIn: future(days), checkOut: future(days + 2), guests: 2 });

describe("a refused scope is audited, and the refusal still reaches the caller", () => {
  it("a credential without 'act' submitting an action: forbidden, one action.submit/forbidden row; nothing else written", async () => {
    const s = await project(real);
    const c = await s.credential(["session"]);
    const session = await open(s, c.principal);
    const s1 = (await s.call(c.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, at(session))).result as Json;
    const before = s.audit().length;
    const r = await submit(s, c.principal, session, press(s1, "search", { destination: "Lisbon", checkIn: future(70), checkOut: future(72), guests: "2" }));
    expect(r.refusal).toEqual({ code: "forbidden" });
    expect(s.audit().slice(before)).toEqual([{ op: "action.submit", outcome_code: "forbidden" }]);
    expect(count(s, "action_records")).toBe(0);
  });

  it("a credential without 'session' opening a session: forbidden, one session.open/forbidden row, no session", async () => {
    const s = await project(real);
    const c = await s.credential(["act"]);
    const r = await s.call(c.principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"]] });
    expect(r.refusal).toEqual({ code: "forbidden" });
    expect(s.audit()).toEqual([{ op: "session.open", outcome_code: "forbidden" }]);
    expect(count(s, "sessions")).toBe(0);
    // The row names the credential that was refused.
    expect(s.sqlite.prepare(`SELECT credential_id FROM agent_audit`).all()).toEqual([{ credential_id: c.credentialId }]);
  });

  it("a principal without standing still writes nothing (negative control)", async () => {
    const s = await project(real);
    const c = await s.credential(["session"]);
    const r = await s.call(s.agent(c.credentialId, "0".repeat(64)), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"]] });
    expect(r.refusal).toEqual({ code: "unauthenticated" });
    expect(s.audit()).toEqual([]);
  });
});

describe("a tool's audit row records the tool's own outcome", () => {
  it("hold_choice with no search is recorded as no-search, a hold for a hotel not in the results as not-in-results, a successful one as ok", async () => {
    const s = await project(real);
    const c = await s.credential();
    const session = await open(s, c.principal);
    const tool = (name: string, input: Json) => s.call(c.principal(), "tool-call", input, at(session, { tool: name }));
    expect((await tool("hold_choice", { hotelId: "h-101" })).result).toEqual({ tool: "hold_choice", ok: false, code: "no-search" });
    const found = ((await tool("search_hotels", query())).result as Json).result;
    expect((await tool("hold_choice", { hotelId: "h-999" })).result).toEqual({ tool: "hold_choice", ok: false, code: "not-in-results" });
    expect((await tool("hold_choice", { hotelId: found.hotels[0].id })).result).toMatchObject({ ok: true });
    const tools = s.sqlite.prepare(`SELECT subject_id, outcome_code FROM agent_audit WHERE op = 'tool.call' ORDER BY seq`).all();
    expect(tools).toEqual([
      { subject_id: "hold_choice", outcome_code: "no-search" },
      { subject_id: "search_hotels", outcome_code: "ok" },
      { subject_id: "hold_choice", outcome_code: "not-in-results" },
      { subject_id: "hold_choice", outcome_code: "ok" },
    ]);
  });
});

describe("a task tool needs the session's publications standing now", () => {
  it("after a revocation: search and hold are refused not-published and write nothing; reading, completeness, ending and a person's settlement continue", async () => {
    const s = await project(real);
    const c = await s.credential();
    const j = await toConfirmation(s, c.principal, { days: 80 });
    const key = ((await submit(s, c.principal, j.session, j.reserve)).result as Json).commitment.key as string;
    expect((await s.call(s.owner, "unpublish", undefined, { params: { publication: s.publications["hotel-results"] } })).ok).toBe(true);
    const intents = count(s, "booking_intents");
    const records = count(s, "tool_records");
    const tool = (name: string, input: Json) => s.call(c.principal(), "tool-call", input, at(j.session, { tool: name }));
    expect((await tool("search_hotels", query(90))).refusal).toEqual({ code: "not-published" });
    expect((await tool("hold_choice", { hotelId: j.held.selection.id, newReservation: true })).refusal).toEqual({ code: "not-published" });
    expect(count(s, "booking_intents")).toBe(intents);
    expect(count(s, "tool_records")).toBe(records);
    const audited = s.sqlite.prepare(`SELECT outcome_code FROM agent_audit WHERE op = 'tool.call' ORDER BY seq DESC LIMIT 2`).all();
    expect(audited).toEqual([{ outcome_code: "not-published" }, { outcome_code: "not-published" }]);
    // Recovery and settlement do not depend on the publication.
    expect((await s.call(c.principal(), "commitment-read", undefined, at(j.session, { key }))).ok).toBe(true);
    expect((await s.call(c.principal(), "completeness-read", undefined, at(j.session))).ok).toBe(true);
    const settled = await s.call(s.owner, "commitment-settle", { status: "failed", expectedStatus: "pending" }, { params: { key } });
    expect(settled.ok, JSON.stringify(settled.refusal)).toBe(true);
    expect((await s.call(c.principal(), "session-end", undefined, at(j.session))).ok).toBe(true);
  });

  it("revoking either of the session's publications is enough: hotel-search alone refuses a search", async () => {
    const s = await project(real);
    const c = await s.credential();
    const session = await open(s, c.principal);
    expect((await s.call(c.principal(), "tool-call", query(), at(session, { tool: "search_hotels" }))).ok).toBe(true);
    // Revoking hotel-search, not hotel-results: any of the session's publications is enough to refuse.
    expect((await s.call(s.owner, "unpublish", undefined, { params: { publication: s.publications["hotel-search"] } })).ok).toBe(true);
    expect((await s.call(c.principal(), "tool-call", query(), at(session, { tool: "search_hotels" }))).refusal).toEqual({ code: "not-published" });
  });

  it("a withdrawal of a version the session uses refuses its tools the same way", async () => {
    const s = await project(real);
    const c = await s.credential();
    const session = await open(s, c.principal);
    expect((await s.call(s.owner, "withdraw", { definitionSha256: s.refs["hotel-results"].definitionSha256, reasonCode: "safety" }, { params: { composition: "hotel-results", version: 3 } })).ok).toBe(true);
    const r = await s.call(c.principal(), "tool-call", query(), at(session, { tool: "search_hotels" }));
    expect(r.refusal).toEqual({ code: "not-published" });
    expect(count(s, "tool_records")).toBe(0);
  });

  it("during a pending toolchain transition tools continue (they create no effect); the acceptance that would is refused until it ends", async () => {
    const s = await project(real);
    const c = await s.credential();
    const j = await toConfirmation(s, c.principal, { days: 100 });
    const other = await open(s, c.principal);
    s.setTransition(true);
    expect((await s.call(c.principal(), "tool-call", query(110), at(other, { tool: "search_hotels" }))).ok).toBe(true);
    const refused = await submit(s, c.principal, j.session, j.reserve);
    expect(refused.refusal).toEqual({ code: "authority-unavailable" });
    expect(s.commitments()).toEqual([]);
    s.setTransition(false);
    expect((await submit(s, c.principal, j.session, j.reserve)).ok).toBe(true);
    expect(s.commitments()).toHaveLength(1);
  });
});

describe("what an AG-UI refusal may carry: the closed detail vocabulary, read again", () => {
  const key = `surface-${"a".repeat(32)}/reserve/reserve`;
  it("keeps the vocabulary's members and a key of the commitment form", () => {
    expect(allowedDetail({ reason: "operation", key, status: "pending" }, COMMITMENT_KEY)).toEqual({ reason: "operation", key, status: "pending" });
    expect(allowedDetail({ reason: "confirmation" }, COMMITMENT_KEY)).toEqual({ reason: "confirmation" });
    expect(allowedDetail({ inputs: [{ input: "guests", code: "out-of-range", maximum: 8 }] }, COMMITMENT_KEY)).toEqual({ inputs: [{ input: "guests", code: "out-of-range", maximum: 8 }] });
  });
  it("drops anything else: unknown members, a reason or status outside the vocabulary, a key of another form, a value in an input's place", () => {
    expect(allowedDetail({ reason: "operation", value: "CANARY", note: "x" }, COMMITMENT_KEY)).toEqual({ reason: "operation" });
    expect(allowedDetail({ reason: "CANARY", status: "CANARY", key: "CANARY" }, COMMITMENT_KEY)).toBeUndefined();
    expect(allowedDetail({ key: `${key} CANARY` }, COMMITMENT_KEY)).toBeUndefined();
    expect(allowedDetail({ inputs: [{ input: "CANARY value with spaces", code: "out-of-range" }, { input: "guests", code: "CANARY" }] }, COMMITMENT_KEY)).toBeUndefined();
    expect(allowedDetail("CANARY", COMMITMENT_KEY)).toBeUndefined();
    expect(allowedDetail([{ reason: "operation" }], COMMITMENT_KEY)).toBeUndefined();
  });
});
