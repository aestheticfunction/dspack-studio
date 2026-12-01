/**
 * S2a: the host's acceptance and settlement behaviour, as a table (docs/repositioning/s2a/README.md).
 *
 * Each case drives a real host into one state and sends one action or one outcome. It records what the host answered:
 * the code, the exact reason string, the fields, the key, the values, the commitment, the host's log, and (for an
 * invalid input) what the next screen of the same composition carries.
 *
 * The golden file was recorded from the host as it was before the extraction (S2A_RECORD=1). Every later run must
 * reproduce it exactly: one character of one reason string, one check moved in the order, one entry more or less in
 * the log, and this test fails.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import type { Governor } from "./governance";
import { createHost, recheck, type ActionEvent, type ActResult, type Approval, type CommitmentJournal, type Host, type Outcome, type PersistedCommitment, type SettleResult } from "./host";
import { compositionPins, type Instance } from "./instantiate";
import type { CompositionDefinition } from "./schema";
import { compositions, contract, datasets, governorFor } from "./spike/fixtures";

const GOLDEN = new URL("./acceptance.golden.json", import.meta.url);
const RECORD = process.env.S2A_RECORD === "1";

let g: Governor;
let cs: Record<string, CompositionDefinition>;
let ds: Record<string, any>;
let approvals: Record<string, Approval>;
beforeAll(async () => {
  g = await governorFor();
  cs = await compositions();
  ds = datasets();
  approvals = {};
  for (const c of Object.values(cs)) {
    const r = await recheck(g, c);
    expect(r.ok, JSON.stringify(r.scenarios)).toBe(true);
    approvals[c.id] = r.approval!;
  }
});

// ---- The world a case runs in --------------------------------------------------------------------------------------

/** Plain facts a case knows about the state it built, beside what the host shows. The pure judgment reads these. */
interface Facts {
  governor: Governor;
  /** The approval each composition holds on the host, as last given to it. */
  approval: Record<string, Approval | null>;
  /** The current surface was shown before its composition's latest withdrawal. */
  shownBeforeWithdrawal: boolean;
}

interface World {
  host: Host;
  facts: Facts;
}

let sessions = 0;
async function world(options: { journal?: CommitmentJournal; pending?: PersistedCommitment[] } = {}): Promise<World> {
  const session = `s2acase${String(++sessions).padStart(12, "0")}`;
  const host = await createHost({ session, governor: g, compositions: Object.values(cs), ...(options.journal ? { journal: options.journal } : {}), ...(options.pending ? { pending: options.pending } : {}) });
  for (const [id, a] of Object.entries(approvals)) host.approve(id, a);
  return { host, facts: { governor: g, approval: { ...approvals }, shownBeforeWithdrawal: false } };
}

async function show(w: World, id: string, input: { data?: any; state?: string }): Promise<Instance> {
  const r = await w.host.show(id, input);
  if (!r.ok) throw new Error(`refused: ${r.refusal.reason}`);
  w.facts.shownBeforeWithdrawal = false;
  return r.instance;
}

/** The event a renderer sends for a bound action, its context resolved from the values given. */
function press(instance: Instance, name: string, k = 0, values: Record<string, unknown> = {}): ActionEvent {
  const action = instance.actions.filter((a) => a.name === name)[k]!;
  return {
    name,
    surfaceId: instance.surfaceId,
    sourceComponentId: action.componentId,
    context: { ...action.payload, ...Object.fromEntries(action.carries.map((c) => [c, values[c] ?? ""])) },
  };
}

const VALID = { destination: "Lisbon", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2" };
const MEMBER = "SYNTHETIC-0001";

async function persisted(id: string, status: Outcome, key: string): Promise<PersistedCommitment> {
  const c = cs[id]!;
  return { key, composition: id, version: c.version, compositionSha256: (await compositionPins(c)).compositionSha256, action: "reserve", componentId: "reserve", status };
}

/** A journal that answers as told. */
const journal = (accept: ReturnType<CommitmentJournal["accept"]>, settle: ReturnType<CommitmentJournal["settle"]> = true): CommitmentJournal => ({ accept: () => accept, settle: () => settle });

// ---- The table ----------------------------------------------------------------------------------------------------

type Step = { act: ActionEvent } | { message: unknown } | { settle: [key: unknown, outcome: unknown] };

export interface Case {
  id: string;
  /** What the case covers: a successful, malformed, stale, withdrawn, unauthorized, duplicate, pending, unknown or failed case. */
  covers: string;
  setup(): Promise<{ w: World; step: Step; next?: (w: World) => Promise<unknown> }>;
}

/** A surface of hotel-search, ready for a search. */
const search = async (w: World) => show(w, "hotel-search", { data: {} });
const results = async (w: World) => show(w, "hotel-results", { data: ds.three });
const confirm = async (w: World) => show(w, "hotel-results", { data: ds.confirm });
/** After an invalid input, the next screen of the same composition: what it carries and drops. */
const nextSearch = async (w: World) => {
  const r = await w.host.show("hotel-search", { data: { errors: ["Check the fields."] } });
  return r.ok ? { carried: r.carried, dropped: r.dropped } : { refused: r.refusal.stage };
};
const reserved = async (w: World) => {
  const c = await confirm(w);
  const r = w.host.act(press(c, "reserve"));
  if (!r.accepted) throw new Error(r.reason);
  return { c, key: r.commitment!.key };
};

export const CASES: Case[] = [
  // Successful.
  { id: "accept-search", covers: "successful", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, memberNumber: MEMBER }) }, next: nextSearch }; } },
  { id: "accept-search-trimmed", covers: "successful", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { destination: "  Porto ", checkIn: "2026-04-01", checkOut: "2026-04-03", guests: "3 " }) }, next: nextSearch }; } },
  { id: "accept-choose", covers: "successful", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { act: press(r, "choose", 1) } }; } },
  { id: "accept-reserve", covers: "successful", setup: async () => { const w = await world(); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "accept-after-failed", covers: "failed", setup: async () => { const w = await world(); const { key } = await reserved(w); w.host.settle(key, "failed"); const again = await confirm(w); return { w, step: { act: press(again, "reserve") } }; } },
  { id: "accept-after-restore-fresh-surface", covers: "withdrawn", setup: async () => { const w = await world(); await results(w); w.host.withdraw("hotel-results"); const fresh = (await recheck(g, cs["hotel-results"]!)).approval!; w.host.restore("hotel-results", fresh); w.facts.approval["hotel-results"] = fresh; const r = await results(w); return { w, step: { act: press(r, "choose") } }; } },

  // Malformed (the message itself; actionOfMessage, unchanged by S2a).
  { id: "malformed-not-object", covers: "malformed", setup: async () => { const w = await world(); await results(w); return { w, step: { message: "choose" } }; } },
  { id: "malformed-extra-field", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { message: { version: "v0.9", action: { ...press(r, "choose"), timestamp: "2026-12-01T00:00:00Z", userMessage: "x" } } } }; } },
  { id: "malformed-wrong-version", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { message: { version: "1.0", action: { ...press(r, "choose"), timestamp: "2026-12-01T00:00:00Z" } } } }; } },
  { id: "message-accepted", covers: "successful", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { message: { version: "v0.9", action: { ...press(r, "choose"), timestamp: "2026-12-01T00:00:00Z" } } } }; } },

  // Stale.
  { id: "stale-nothing-shown", covers: "stale", setup: async () => { const w = await world(); return { w, step: { act: { name: "choose", surfaceId: "hotel-results-nothing-1", sourceComponentId: "x", context: {} } } }; } },
  { id: "stale-replaced", covers: "stale", setup: async () => { const w = await world(); const first = await results(w); await show(w, "hotel-results", { data: ds.two }); return { w, step: { act: press(first, "choose") } }; } },
  { id: "stale-before-withdrawn", covers: "stale", setup: async () => { const w = await world(); const first = await results(w); await results(w); w.host.withdraw("hotel-results"); return { w, step: { act: press(first, "choose") } }; } },

  // Duplicate, locked, pending and unknown.
  { id: "duplicate-same-surface-pending", covers: "duplicate", setup: async () => { const w = await world(); const { c } = await reserved(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-same-surface-unknown", covers: "unknown", setup: async () => { const w = await world(); const { c, key } = await reserved(w); w.host.settle(key, "unknown"); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-same-surface-succeeded", covers: "duplicate", setup: async () => { const w = await world(); const { c, key } = await reserved(w); w.host.settle(key, "succeeded"); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "locked-pending", covers: "pending", setup: async () => { const w = await world(); const { c } = await reserved(w); return { w, step: { act: press(c, "back") } }; } },
  { id: "locked-failed", covers: "failed", setup: async () => { const w = await world(); const { c, key } = await reserved(w); w.host.settle(key, "failed"); return { w, step: { act: press(c, "back") } }; } },
  { id: "duplicate-before-withdrawn", covers: "duplicate", setup: async () => { const w = await world(); const { c } = await reserved(w); w.host.withdraw("hotel-results"); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-earlier-pending", covers: "pending", setup: async () => { const w = await world({ pending: [await persisted("hotel-results", "pending", "hotel-results-earlier00000000000-9/reserve/reserve")] }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-earlier-unknown", covers: "unknown", setup: async () => { const w = await world({ pending: [await persisted("hotel-results", "unknown", "hotel-results-earlier00000000000-9/reserve/reserve")] }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "earlier-succeeded-not-blocking", covers: "successful", setup: async () => { const w = await world({ pending: [await persisted("hotel-results", "succeeded", "hotel-results-earlier00000000000-9/reserve/reserve")] }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-journal", covers: "duplicate", setup: async () => { const w = await world({ journal: journal({ duplicate: "hotel-results-othertab000000000000-3/reserve/reserve" }) }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "unrecorded-journal", covers: "failed", setup: async () => { const w = await world({ journal: journal(false) }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "accepted-journal-kept", covers: "successful", setup: async () => { const w = await world({ journal: journal(true) }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },

  // Withdrawn.
  { id: "withdrawn-now", covers: "withdrawn", setup: async () => { const w = await world(); const r = await results(w); w.host.withdraw("hotel-results"); w.facts.approval["hotel-results"] = null; return { w, step: { act: press(r, "choose") } }; } },
  { id: "withdrawn-shown-before-restore", covers: "withdrawn", setup: async () => { const w = await world(); const r = await results(w); w.host.withdraw("hotel-results"); const fresh = (await recheck(g, cs["hotel-results"]!)).approval!; w.host.restore("hotel-results", fresh); w.facts.approval["hotel-results"] = fresh; w.facts.shownBeforeWithdrawal = true; return { w, step: { act: press(r, "choose") } }; } },
  { id: "withdrawn-before-needs-recheck", covers: "withdrawn", setup: async () => { const w = await world(); const r = await results(w); w.host.withdraw("hotel-results"); w.facts.approval["hotel-results"] = null; const edited = contract(); edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").rationale += " (edited)"; w.facts.governor = await governorFor(edited); w.host.setGovernor(w.facts.governor); return { w, step: { act: press(r, "choose") } }; } },

  // Needs re-check.
  { id: "needs-recheck-rules-changed", covers: "stale", setup: async () => { const w = await world(); const r = await results(w); const edited = contract(); edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").requiredSubComponents[0].min = 4; w.facts.governor = await governorFor(edited); w.host.setGovernor(w.facts.governor); return { w, step: { act: press(r, "choose") } }; } },
  { id: "needs-recheck-surface-pins", covers: "stale", setup: async () => { const w = await world(); const r = await results(w); const edited = contract(); edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").rationale += " (edited)"; w.facts.governor = await governorFor(edited); w.host.setGovernor(w.facts.governor); const again = (await recheck(w.facts.governor, cs["hotel-results"]!)).approval!; w.host.approve("hotel-results", again); w.facts.approval["hotel-results"] = again; return { w, step: { act: press(r, "choose") } }; } },
  { id: "needs-recheck-before-confirmation", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); const edited = contract(); edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").requiredSubComponents[0].min = 4; w.facts.governor = await governorFor(edited); w.host.setGovernor(w.facts.governor); return { w, step: { act: { name: "reserve", surfaceId: r.surfaceId, sourceComponentId: "reserve", context: {} } } }; } },

  // Needs confirmation, unauthorized.
  { id: "needs-confirmation", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { act: { name: "reserve", surfaceId: r.surfaceId, sourceComponentId: "reserve", context: { hotelId: "h-101" } } } }; } },
  { id: "unauthorized-undeclared", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { act: { name: "delete_everything", surfaceId: r.surfaceId, sourceComponentId: "root", context: {} } } }; } },
  { id: "unauthorized-other-component", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); const e = press(r, "choose"); return { w, step: { act: { ...e, sourceComponentId: `${e.sourceComponentId}-forged` } } }; } },
  { id: "unauthorized-before-payload", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { act: { name: "delete_everything", surfaceId: r.surfaceId, sourceComponentId: "root", context: { injected: "<script>" } } } }; } },

  // Payload mismatch.
  { id: "payload-extra-key", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); const e = press(r, "choose"); return { w, step: { act: { ...e, context: { ...e.context, injected: "x" } } } }; } },
  { id: "payload-extra-keys", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); const e = press(r, "choose"); return { w, step: { act: { ...e, context: { ...e.context, b_key: 1, a_key: "<b>" } } } }; } },
  { id: "payload-value", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); const e = press(r, "choose"); return { w, step: { act: { ...e, context: { ...e.context, hotelId: "h-999" } } } }; } },
  { id: "payload-missing", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { act: { ...press(r, "choose"), context: {} } } }; } },
  { id: "payload-before-input", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); const e = press(s, "search", 0, { ...VALID, guests: "99" }); return { w, step: { act: { ...e, context: { ...e.context, extra: "1" } } }, next: nextSearch }; } },

  // Invalid input: every issue, then what the next screen carries.
  { id: "input-not-text", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, destination: 42 }) }, next: nextSearch }; } },
  { id: "input-too-long", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, destination: "L".repeat(81) }) }, next: nextSearch }; } },
  { id: "input-required", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, destination: "   " }) }, next: nextSearch }; } },
  { id: "input-too-short", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, destination: " L " }) }, next: nextSearch }; } },
  { id: "input-not-a-date", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, checkIn: "10/03/2026" }) }, next: nextSearch }; } },
  { id: "input-not-a-real-date", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, checkIn: "2026-02-30" }) }, next: nextSearch }; } },
  { id: "input-not-whole", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, guests: "1." }) }, next: nextSearch }; } },
  { id: "input-length-before-kind", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, guests: "2.5" }) }, next: nextSearch }; } },
  { id: "input-whitespace-counts-for-length", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { destination: "  Porto ", checkIn: " 2026-04-01", checkOut: "2026-04-03 ", guests: " 3 " }) }, next: nextSearch }; } },
  { id: "input-out-of-range", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, guests: "99" }) }, next: nextSearch }; } },
  { id: "input-several-and-private", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { destination: "", checkIn: "2026-13-01", checkOut: 7, guests: "0", memberNumber: "M".repeat(21) }) }, next: nextSearch }; } },
  { id: "input-private-valid-others-not", covers: "malformed", setup: async () => { const w = await world(); const s = await search(w); return { w, step: { act: press(s, "search", 0, { ...VALID, checkOut: "2026-03-1", memberNumber: MEMBER }) }, next: nextSearch }; } },

  // Settlement.
  { id: "settle-succeeded", covers: "successful", setup: async () => { const w = await world(); const { key } = await reserved(w); return { w, step: { settle: [key, "succeeded"] } }; } },
  { id: "settle-unknown-then-failed", covers: "unknown", setup: async () => { const w = await world(); const { key } = await reserved(w); w.host.settle(key, "unknown"); return { w, step: { settle: [key, "failed"] } }; } },
  { id: "settle-unknown-again", covers: "unknown", setup: async () => { const w = await world(); const { key } = await reserved(w); w.host.settle(key, "unknown"); return { w, step: { settle: [key, "unknown"] } }; } },
  { id: "settle-same-final", covers: "duplicate", setup: async () => { const w = await world(); const { key } = await reserved(w); w.host.settle(key, "succeeded"); return { w, step: { settle: [key, "succeeded"] } }; } },
  { id: "settle-conflict", covers: "failed", setup: async () => { const w = await world(); const { key } = await reserved(w); w.host.settle(key, "failed"); return { w, step: { settle: [key, "succeeded"] } }; } },
  { id: "settle-unknown-key", covers: "unknown", setup: async () => { const w = await world(); await reserved(w); return { w, step: { settle: ["hotel-results-nosuchkey000000000-1/reserve/reserve", "succeeded"] } }; } },
  { id: "settle-not-a-key", covers: "malformed", setup: async () => { const w = await world(); await reserved(w); return { w, step: { settle: [42, "succeeded"] } }; } },
  { id: "settle-pending", covers: "pending", setup: async () => { const w = await world(); const { key } = await reserved(w); return { w, step: { settle: [key, "pending"] } }; } },
  { id: "settle-cancelled", covers: "cancelled", setup: async () => { const w = await world(); const { key } = await reserved(w); return { w, step: { settle: [key, "cancelled"] } }; } },
  { id: "settle-invalid-before-conflict", covers: "malformed", setup: async () => { const w = await world(); const { key } = await reserved(w); w.host.settle(key, "succeeded"); return { w, step: { settle: [key, "cancelled"] } }; } },
  { id: "settle-reattached", covers: "unknown", setup: async () => { const key = "hotel-results-earlier00000000000-9/reserve/reserve"; const w = await world({ pending: [await persisted("hotel-results", "unknown", key)] }); return { w, step: { settle: [key, "succeeded"] } }; } },
  { id: "settle-journal-conflict", covers: "failed", setup: async () => { const w = await world({ journal: journal(true, "conflict") }); const { key } = await reserved(w); return { w, step: { settle: [key, "failed"] } }; } },
  { id: "settle-journal-unrecorded", covers: "failed", setup: async () => { const w = await world({ journal: journal(true, false) }); const { key } = await reserved(w); return { w, step: { settle: [key, "succeeded"] } }; } },
  { id: "settle-after-replacement", covers: "successful", setup: async () => { const w = await world(); const { key } = await reserved(w); w.host.settle(key, "failed"); await confirm(w); return { w, step: { settle: [key, "failed"] } }; } },
];

// ---- What a host answered -----------------------------------------------------------------------------------------

/** The host's observable answer to one step, in a stable shape. */
function observe(r: ActResult | SettleResult) {
  if ("accepted" in r) {
    if (!r.accepted) return { accepted: false, code: r.code, reason: r.reason, ...(r.fields ? { fields: r.fields } : {}), ...(r.key ? { key: r.key } : {}) };
    return { accepted: true, action: r.action.name, componentId: r.action.componentId, values: r.values, surfaceId: r.instance.surfaceId, ...(r.commitment ? { commitment: commitmentOf(r.commitment) } : {}) };
  }
  return r.ok ? { ok: true, commitment: commitmentOf(r.commitment) } : { ok: false, code: r.code, reason: r.reason };
}

function commitmentOf(c: NonNullable<Extract<ActResult, { accepted: true }>["commitment"]>) {
  const { approvalIssue, ...rest } = c;
  // The issue order is a process-wide counter: recorded as whether the commitment names an issued approval.
  return { ...rest, approvalIssued: approvalIssue > 0 };
}

export async function runCase(c: Case) {
  const { w, step, next } = await c.setup();
  const before = w.host.log().length;
  const result = "act" in step ? w.host.act(step.act) : "message" in step ? w.host.actMessage(step.message) : w.host.settle(step.settle[0] as string, step.settle[1] as Outcome);
  const log = w.host.log().slice(before);
  const after = next ? await next(w) : undefined;
  return { w, step, result, observed: { result: observe(result), log, ...(after !== undefined ? { after } : {}), open: w.host.commitment()?.key ?? null } };
}

describe("S2a: the host's answers, case by case, are exactly those recorded before the extraction", () => {
  const golden: Record<string, unknown> = RECORD ? {} : JSON.parse(readFileSync(GOLDEN, "utf8"));

  it("the table covers every refusal code and every settlement code, and each case once", () => {
    expect(new Set(CASES.map((c) => c.id)).size).toBe(CASES.length);
    if (!RECORD) expect(Object.keys(golden).sort()).toEqual(CASES.map((c) => c.id).sort());
  });

  for (const c of CASES) {
    it(`${c.id} (${c.covers})`, async () => {
      const { observed } = await runCase(c);
      if (RECORD) golden[c.id] = observed;
      else expect(observed).toEqual(golden[c.id]);
    });
  }

  it("every code is reached", () => {
    const codes = new Set(Object.values(golden).map((o: any) => o.result.code ?? (o.result.accepted || o.result.ok ? "ok" : "?")));
    expect([...codes].sort()).toEqual(["conflict", "duplicate", "invalid-input", "invalid-outcome", "locked", "malformed", "needs-confirmation", "needs-recheck", "ok", "payload-mismatch", "stale", "unauthorized", "unknown-key", "unrecorded", "withdrawn", "wrong-version"]);
    if (RECORD) writeFileSync(GOLDEN, `${JSON.stringify(golden, null, 2)}\n`);
  });
});
