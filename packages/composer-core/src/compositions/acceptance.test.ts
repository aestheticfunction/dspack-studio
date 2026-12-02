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
 *
 * The same table then runs against the pure functions (acceptance.ts), with the state supplied as data: the surface the
 * host shows, the definition, the open commitment, whether the approval is withdrawn, the approval's and the governed
 * pins, and the commitments. Each answer must agree with the host's.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import type { Governor } from "./governance";
import { idempotencyKey, inputIssue, judgeAction, judgeSettle, type ActionJudgment, type ActionState, type IssuedSurface, type SettleJudgment } from "./acceptance";
import { deepFreeze } from "./governance";
import { actionOfMessage, actionReason, createHost, inputIssueText, inputValueIssue, recheck, settleReason, type ActionEvent, type ActResult, type Approval, type CommitmentJournal, type Host, type Outcome, type PersistedCommitment, type SettleResult } from "./host";
import { compositionPins, pinsFor, type Instance } from "./instantiate";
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

/** Each case's host session is named after the case, so a case added to the table changes no other case's ids. */
let naming = "boundary";
const sessionOf = (name: string) => `s2a${name.replace(/[^a-z0-9]/g, "")}`.padEnd(16, "0").slice(0, 64);
async function world(options: { journal?: CommitmentJournal; pending?: PersistedCommitment[] } = {}): Promise<World> {
  const session = sessionOf(naming);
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

/** A person withdraws the composition's approval: the surface shown now was shown before it. */
function withdraw(w: World, id: string) {
  w.host.withdraw(id);
  w.facts.approval[id] = null;
  if (w.host.current()?.composition === id) w.facts.shownBeforeWithdrawal = true;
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
  { id: "accept-after-restore-fresh-surface", covers: "withdrawn", setup: async () => { const w = await world(); await results(w); withdraw(w, "hotel-results"); const fresh = (await recheck(g, cs["hotel-results"]!)).approval!; w.host.restore("hotel-results", fresh); w.facts.approval["hotel-results"] = fresh; const r = await results(w); return { w, step: { act: press(r, "choose") } }; } },

  // Malformed (the message itself; actionOfMessage, unchanged by S2a).
  { id: "malformed-not-object", covers: "malformed", setup: async () => { const w = await world(); await results(w); return { w, step: { message: "choose" } }; } },
  { id: "malformed-extra-field", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { message: { version: "v0.9", action: { ...press(r, "choose"), timestamp: "2026-12-01T00:00:00Z", userMessage: "x" } } } }; } },
  { id: "malformed-wrong-version", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { message: { version: "1.0", action: { ...press(r, "choose"), timestamp: "2026-12-01T00:00:00Z" } } } }; } },
  { id: "message-accepted", covers: "successful", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { message: { version: "v0.9", action: { ...press(r, "choose"), timestamp: "2026-12-01T00:00:00Z" } } } }; } },

  // Stale.
  { id: "stale-nothing-shown", covers: "stale", setup: async () => { const w = await world(); return { w, step: { act: { name: "choose", surfaceId: "hotel-results-nothing-1", sourceComponentId: "x", context: {} } } }; } },
  { id: "stale-replaced", covers: "stale", setup: async () => { const w = await world(); const first = await results(w); await show(w, "hotel-results", { data: ds.two }); return { w, step: { act: press(first, "choose") } }; } },
  { id: "stale-before-duplicate", covers: "stale", setup: async () => { const w = await world(); const { c } = await reserved(w); return { w, step: { act: { ...press(c, "reserve"), surfaceId: `${c.surfaceId}0` } } }; } },
  { id: "stale-before-withdrawn", covers: "stale", setup: async () => { const w = await world(); const first = await results(w); await results(w); withdraw(w, "hotel-results"); return { w, step: { act: press(first, "choose") } }; } },

  // Duplicate, locked, pending and unknown.
  { id: "duplicate-same-surface-pending", covers: "duplicate", setup: async () => { const w = await world(); const { c } = await reserved(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-same-surface-unknown", covers: "unknown", setup: async () => { const w = await world(); const { c, key } = await reserved(w); w.host.settle(key, "unknown"); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-same-surface-succeeded", covers: "duplicate", setup: async () => { const w = await world(); const { c, key } = await reserved(w); w.host.settle(key, "succeeded"); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "locked-pending", covers: "pending", setup: async () => { const w = await world(); const { c } = await reserved(w); return { w, step: { act: press(c, "back") } }; } },
  { id: "locked-failed", covers: "failed", setup: async () => { const w = await world(); const { c, key } = await reserved(w); w.host.settle(key, "failed"); return { w, step: { act: press(c, "back") } }; } },
  { id: "duplicate-before-withdrawn", covers: "duplicate", setup: async () => { const w = await world(); const { c } = await reserved(w); withdraw(w, "hotel-results"); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-earlier-pending", covers: "pending", setup: async () => { const w = await world({ pending: [await persisted("hotel-results", "pending", "hotel-results-earlier00000000000-9/reserve/reserve")] }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-earlier-unknown", covers: "unknown", setup: async () => { const w = await world({ pending: [await persisted("hotel-results", "unknown", "hotel-results-earlier00000000000-9/reserve/reserve")] }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "earlier-succeeded-not-blocking", covers: "successful", setup: async () => { const w = await world({ pending: [await persisted("hotel-results", "succeeded", "hotel-results-earlier00000000000-9/reserve/reserve")] }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "duplicate-journal", covers: "duplicate", setup: async () => { const w = await world({ journal: journal({ duplicate: "hotel-results-othertab000000000000-3/reserve/reserve" }) }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "unrecorded-journal", covers: "failed", setup: async () => { const w = await world({ journal: journal(false) }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },
  { id: "accepted-journal-kept", covers: "successful", setup: async () => { const w = await world({ journal: journal(true) }); const c = await confirm(w); return { w, step: { act: press(c, "reserve") } }; } },

  // Withdrawn.
  { id: "withdrawn-now", covers: "withdrawn", setup: async () => { const w = await world(); const r = await results(w); withdraw(w, "hotel-results"); return { w, step: { act: press(r, "choose") } }; } },
  { id: "withdrawn-shown-before-restore", covers: "withdrawn", setup: async () => { const w = await world(); const r = await results(w); withdraw(w, "hotel-results"); const fresh = (await recheck(g, cs["hotel-results"]!)).approval!; w.host.restore("hotel-results", fresh); w.facts.approval["hotel-results"] = fresh; return { w, step: { act: press(r, "choose") } }; } },
  { id: "withdrawn-before-needs-recheck", covers: "withdrawn", setup: async () => { const w = await world(); const r = await results(w); withdraw(w, "hotel-results"); const edited = contract(); edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").rationale += " (edited)"; w.facts.governor = await governorFor(edited); w.host.setGovernor(w.facts.governor); return { w, step: { act: press(r, "choose") } }; } },

  // Needs re-check.
  { id: "needs-recheck-rules-changed", covers: "stale", setup: async () => { const w = await world(); const r = await results(w); const edited = contract(); edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").requiredSubComponents[0].min = 4; w.facts.governor = await governorFor(edited); w.host.setGovernor(w.facts.governor); return { w, step: { act: press(r, "choose") } }; } },
  { id: "needs-recheck-surface-pins", covers: "stale", setup: async () => { const w = await world(); const r = await results(w); const edited = contract(); edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").rationale += " (edited)"; w.facts.governor = await governorFor(edited); w.host.setGovernor(w.facts.governor); const again = (await recheck(w.facts.governor, cs["hotel-results"]!)).approval!; w.host.approve("hotel-results", again); w.facts.approval["hotel-results"] = again; return { w, step: { act: press(r, "choose") } }; } },
  { id: "needs-recheck-approval-before-surface", covers: "stale", setup: async () => { const w = await world(); const r = await results(w); const edited = contract(); edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").rationale += " (edited)"; const g2 = await governorFor(edited); w.host.setGovernor(g2); const again = (await recheck(g2, cs["hotel-results"]!)).approval!; w.host.approve("hotel-results", again); w.facts.approval["hotel-results"] = again; w.host.setGovernor(g); return { w, step: { act: press(r, "choose") } }; } },
  { id: "needs-recheck-before-confirmation", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); const edited = contract(); edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").requiredSubComponents[0].min = 4; w.facts.governor = await governorFor(edited); w.host.setGovernor(w.facts.governor); return { w, step: { act: { name: "reserve", surfaceId: r.surfaceId, sourceComponentId: "reserve", context: {} } } }; } },

  // Needs confirmation, unauthorized.
  { id: "needs-confirmation", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { act: { name: "reserve", surfaceId: r.surfaceId, sourceComponentId: "reserve", context: { hotelId: "h-101" } } } }; } },
  { id: "unauthorized-undeclared", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { act: { name: "delete_everything", surfaceId: r.surfaceId, sourceComponentId: "root", context: {} } } }; } },
  { id: "unauthorized-other-component", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); const e = press(r, "choose"); return { w, step: { act: { ...e, sourceComponentId: `${e.sourceComponentId}-forged` } } }; } },
  { id: "unauthorized-before-payload", covers: "unauthorized", setup: async () => { const w = await world(); const r = await results(w); return { w, step: { act: { name: "delete_everything", surfaceId: r.surfaceId, sourceComponentId: "root", context: { injected: "<script>" } } } }; } },

  // Payload mismatch.
  { id: "payload-extra-key", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); const e = press(r, "choose"); return { w, step: { act: { ...e, context: { ...e.context, injected: "x" } } } }; } },
  { id: "payload-extra-keys", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); const e = press(r, "choose"); return { w, step: { act: { ...e, context: { ...e.context, b_key: 1, a_key: "<b>" } } } }; } },
  { id: "payload-extra-before-value", covers: "malformed", setup: async () => { const w = await world(); const r = await results(w); const e = press(r, "choose"); return { w, step: { act: { ...e, context: { hotelId: "h-999", injected: "x" } } } }; } },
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
  { id: "settle-unknown-key-before-invalid", covers: "cancelled", setup: async () => { const w = await world(); await reserved(w); return { w, step: { settle: ["hotel-results-nosuchkey000000000-1/reserve/reserve", "cancelled"] } }; } },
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

/** The state the host holds before the step, as plain data: what the pure functions are given. */
async function stateOf(w: World): Promise<{ surface: IssuedSurface | null; state: ActionState | null }> {
  const current = w.host.current();
  if (!current) return { surface: null, state: null };
  const c = cs[current.composition]!;
  const plain = <T>(x: T): T => deepFreeze(structuredClone(x));
  return {
    surface: plain({ surfaceId: current.surfaceId, composition: current.composition, pins: current.pins, actions: current.actions }),
    state: plain({
      definition: c,
      open: w.host.commitment(),
      withdrawn: w.host.isWithdrawn(c.id),
      shownBeforeWithdrawal: w.facts.shownBeforeWithdrawal,
      approval: w.facts.approval[c.id]?.pins ?? null,
      governed: await pinsFor(w.facts.governor, c),
      commitments: w.host.commitments(),
    }),
  };
}

/** The pure functions' answer to the same step, in the host's terms. */
function pureAnswer(step: Step, data: Awaited<ReturnType<typeof stateOf>>, current: Instance | null, history: ReadonlyArray<{ key: string; status: Outcome }>) {
  if ("settle" in step) {
    const [key, outcome] = step.settle;
    const judged: SettleJudgment = judgeSettle(history.find((h) => h.key === key) ?? null, outcome);
    return { judged, result: judged.ok ? { ok: true, changes: judged.changes, status: judged.status } : { ok: false, code: judged.refusal.code, reason: settleReason(judged.refusal, outcome) } };
  }
  let event: ActionEvent;
  if ("message" in step) {
    const parsed = actionOfMessage(step.message, current);
    if (!parsed.ok) return { judged: null, result: { accepted: false, code: parsed.code, reason: parsed.reason } };
    event = parsed.event;
  } else event = step.act;
  const judged: ActionJudgment = judgeAction(data.surface, data.state, event);
  if (judged.accepted) return { judged, event, result: { accepted: true, action: judged.action.name, componentId: judged.action.componentId, values: judged.values, ...(judged.commitment ? { key: judged.commitment.key } : {}) } };
  const r = judged.refusal;
  if (r.code === "invalid-input") {
    const fields = Object.fromEntries(r.issues.map((i) => [i.input, inputIssueText(i)]));
    return { judged, event, result: { accepted: false, code: r.code, reason: Object.values(fields).join("; "), fields } };
  }
  return { judged, event, result: { accepted: false, code: r.code, reason: actionReason(r, event), ...(r.code === "duplicate" || r.code === "locked" ? { key: r.key } : {}) } };
}

/** The host's answer in the same terms (a commitment's key, not the whole commitment). */
function hostAnswer(r: ActResult | SettleResult) {
  if ("accepted" in r) {
    if (!r.accepted) return { accepted: false, code: r.code, reason: r.reason, ...(r.fields ? { fields: r.fields } : {}), ...(r.key ? { key: r.key } : {}) };
    return { accepted: true, action: r.action.name, componentId: r.action.componentId, values: r.values, ...(r.commitment ? { key: r.commitment.key } : {}) };
  }
  return r.ok ? { ok: true } : { ok: false, code: r.code, reason: r.reason };
}

/** Cases where the rules accept and the host's journal then refuses: a persistence outcome, not a rule (S2b's commit). */
const JOURNAL_REFUSES = new Set(["duplicate-journal", "unrecorded-journal", "settle-journal-conflict", "settle-journal-unrecorded"]);

export async function runCase(c: Case) {
  naming = c.id;
  const { w, step, next } = await c.setup();
  const data = await stateOf(w);
  const pure = pureAnswer(step, data, w.host.current(), w.host.commitments());
  const before = w.host.log().length;
  const result = "act" in step ? w.host.act(step.act) : "message" in step ? w.host.actMessage(step.message) : w.host.settle(step.settle[0] as string, step.settle[1] as Outcome);
  const log = w.host.log().slice(before);
  const after = next ? await next(w) : undefined;
  return { w, step, result, pure, data, observed: { result: observe(result), log, ...(after !== undefined ? { after } : {}), open: w.host.commitment()?.key ?? null } };
}

describe("S2a: the host's answers, case by case, are exactly those recorded before the extraction", () => {
  const golden: Record<string, unknown> = RECORD ? {} : JSON.parse(readFileSync(GOLDEN, "utf8"));

  it("the table covers every refusal code and every settlement code, and each case once", () => {
    expect(new Set(CASES.map((c) => c.id)).size).toBe(CASES.length);
    expect(new Set(CASES.map((c) => sessionOf(c.id))).size).toBe(CASES.length);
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

describe("S2a: the host and the pure functions agree on every case of the table, with the state supplied as data", () => {
  for (const c of CASES) {
    it(`${c.id} (${c.covers})`, async () => {
      const { result, pure, data, step } = await runCase(c);
      const host = hostAnswer(result);
      const p = pure.result as Record<string, unknown>;
      if (JOURNAL_REFUSES.has(c.id)) {
        // The rules accept; the host's journal then refuses what it could not keep: a persistence outcome, after the rules.
        if ("settle" in step) {
          expect(p).toMatchObject({ ok: true, changes: true });
          expect(host).toMatchObject({ ok: false, code: expect.stringMatching(/^(conflict|unrecorded)$/) });
        } else {
          expect(p).toMatchObject({ accepted: true, key: idempotencyKey(data.surface!.surfaceId, "reserve", "reserve") });
          expect(host).toMatchObject({ accepted: false, code: expect.stringMatching(/^(duplicate|unrecorded)$/) });
        }
        return;
      }
      if ("settle" in step) expect(p.ok ? { ok: true } : { ok: false, code: p.code, reason: p.reason }).toEqual(host);
      else expect(p).toEqual(host);
    });
  }
});

// ---- The boundary of the pure functions ---------------------------------------------------------------------------

/** The rules as they were in host.ts before the extraction, copied verbatim, to compare against over a grid. */
function legacyInputValueIssue(spec: CompositionDefinition["inputs"][number], value: unknown): string | null {
  if (typeof value !== "string") return `${spec.name} is not text`;
  if (value.length > spec.maxLength) return `${spec.name} is longer than ${spec.maxLength} characters`;
  if (value.trim() === "") return spec.required ? `${spec.name} is required` : null;
  if (spec.minLength !== undefined && value.trim().length < spec.minLength) return `${spec.name} needs at least ${spec.minLength} characters`;
  if (spec.kind === "date") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (!m) return `${spec.name} is not a date in the form YYYY-MM-DD`;
    const d = new Date(`${value.trim()}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value.trim()) return `${spec.name} is not a real date`;
  }
  if (spec.kind === "integer") {
    if (!/^\d+$/.test(value.trim())) return `${spec.name} is not a whole number`;
    const n = Number(value.trim());
    if (n < (spec.minimum ?? -Infinity) || n > (spec.maximum ?? Infinity)) return `${spec.name} must be between ${spec.minimum} and ${spec.maximum}`;
  }
  return null;
}
const LEGACY_NEXT: Record<Outcome, readonly Outcome[]> = { pending: ["succeeded", "failed", "unknown"], unknown: ["succeeded", "failed", "unknown"], succeeded: ["succeeded"], failed: ["failed"] };
function legacySettle(c: { status: Outcome } | null, outcome: any): string {
  if (!c) return "unknown-key: no commitment has that key";
  if (!["succeeded", "failed", "unknown"].includes(outcome)) return `invalid-outcome: '${String(outcome)}' is not an outcome a commitment can move to`;
  if (!LEGACY_NEXT[c.status].includes(outcome)) return `conflict: the outcome is already ${c.status}, which is final`;
  if (c.status === outcome) return "ok: unchanged";
  return `ok: ${outcome}`;
}

const CANARY = "zqcanary";

describe("S2a: what the pure functions read, return and never trust", () => {
  it("inputIssue gives the pre-extraction reason for every declared kind and limit, over a grid of values", () => {
    const specs = [...Object.values(cs).flatMap((c) => c.inputs), { name: "n", kind: "integer", required: false, maxLength: 4 } as CompositionDefinition["inputs"][number], { name: "t", kind: "text", required: true, maxLength: 5, minLength: 3 } as CompositionDefinition["inputs"][number]];
    const values: unknown[] = [undefined, null, 0, 42, true, [], {}, "", " ", "  \t", "a", "ab", "abc", " abc ", "L".repeat(79), "L".repeat(80), "L".repeat(81), "2026-02-28", "2026-02-29", "2028-02-29", "2026-13-01", "2026-1-01", " 2026-03-10", "2026-03-10 ", "10/03/2026", "0", "1", "8", "9", "08", "-1", "1.", "2.5", "１", "99", "1e2", CANARY];
    let n = 0;
    for (const spec of specs)
      for (const v of values) {
        const issue = inputIssue(spec, v);
        expect([spec.name, v, issue ? inputIssueText(issue) : null]).toEqual([spec.name, v, legacyInputValueIssue(spec, v)]);
        expect(inputValueIssue(spec, v)).toBe(legacyInputValueIssue(spec, v));
        if (issue) expect(JSON.stringify(issue)).not.toContain(CANARY);
        n++;
      }
    expect(n).toBe(specs.length * values.length);
    expect(n).toBeGreaterThan(250);
  });

  it("judgeSettle gives the pre-extraction answer for every status and every reported value", () => {
    for (const status of [null, "pending", "unknown", "succeeded", "failed"] as const)
      for (const outcome of ["succeeded", "failed", "unknown", "pending", "cancelled", "", null, undefined, 42, { status: "succeeded" }]) {
        const c = status === null ? null : { status };
        const judged = judgeSettle(c, outcome);
        const got = judged.ok ? (judged.changes ? `ok: ${judged.status}` : "ok: unchanged") : `${judged.refusal.code}: ${settleReason(judged.refusal, outcome)}`;
        expect([status, outcome, got]).toEqual([status, outcome, legacySettle(c, outcome)]);
      }
  });

  it("a refusal's detail never carries a value or a field name the client sent", async () => {
    // Each event is judged against the surface it was pressed on, and must reach the refusal it is written for:
    // a canary that never reaches its check proves nothing.
    const w = await world();
    const r = await results(w);
    const atResults = await stateOf(w);
    const s = await search(w);
    const atSearch = await stateOf(w);
    const choose = press(r, "choose");
    const search0 = press(s, "search", 0, { ...VALID });
    const cases: Array<[ActionEvent, typeof atResults, string]> = [
      [{ ...choose, surfaceId: `${CANARY}-surface` }, atResults, "stale"],
      [{ ...choose, name: CANARY }, atResults, "unauthorized"],
      [{ ...choose, sourceComponentId: CANARY }, atResults, "unauthorized"],
      [{ name: "reserve", surfaceId: r.surfaceId, sourceComponentId: CANARY, context: { [CANARY]: CANARY } }, atResults, "needs-confirmation"],
      [{ ...choose, context: { ...choose.context, [CANARY]: CANARY } }, atResults, "payload-mismatch:unexpected-keys"],
      [{ ...choose, context: { ...choose.context, [`${CANARY}-a`]: 1, [`${CANARY}-b`]: [CANARY] } }, atResults, "payload-mismatch:unexpected-keys"],
      [{ ...choose, context: { hotelId: CANARY } }, atResults, "payload-mismatch:payload-value"],
      [{ ...choose, context: { hotelId: { [CANARY]: [CANARY] } } }, atResults, "payload-mismatch:payload-value"],
      [{ ...search0, context: { ...search0.context, [CANARY]: CANARY } }, atSearch, "payload-mismatch:unexpected-keys"],
    ];
    for (const field of ["destination", "checkIn", "checkOut", "guests", "memberNumber"]) {
      cases.push([{ ...search0, context: { ...search0.context, [field]: CANARY.repeat(11) } }, atSearch, "invalid-input"]);
      if (field !== "memberNumber") cases.push([{ ...search0, context: { ...search0.context, [field]: CANARY.slice(0, 1) } }, atSearch, "invalid-input"]);
    }
    for (const [e, at, want] of cases) {
      const judged = judgeAction(at.surface, at.state, e);
      const got = judged.accepted ? "accepted" : `${judged.refusal.code}${"reason" in judged.refusal && judged.refusal.code === "payload-mismatch" ? `:${judged.refusal.reason}` : ""}`;
      expect([e.name, got]).toEqual([e.name, want]);
      expect(JSON.stringify(judged).toLowerCase()).not.toContain(CANARY);
      for (const name of judged.inputsRead) expect(cs["hotel-search"]!.inputs.map((i) => i.name)).toContain(name);
    }
    expect(cases.length).toBe(18);
  });

  it("authorization evidence a client sends is never read: extra event fields change nothing, and in the context they are refused", async () => {
    const w = await world();
    const r = await results(w);
    const data = await stateOf(w);
    const e = press(r, "choose");
    const forged = { ...e, approval: data.state!.governed, approved: true, withdrawn: false, pins: data.state!.governed, key: "k", generation: 99 } as ActionEvent;
    expect(judgeAction(data.surface, data.state, forged)).toEqual(judgeAction(data.surface, data.state, e));
    // Under a stale approval, the same evidence in the context is an unexpected key, never an approval.
    const stale = { ...data.state!, approval: null };
    expect(judgeAction(data.surface, stale, forged)).toMatchObject({ accepted: false, refusal: { code: "needs-recheck" } });
    expect(judgeAction(data.surface, data.state, { ...e, context: { ...e.context, approval: "granted" } })).toMatchObject({ accepted: false, refusal: { code: "payload-mismatch", reason: "unexpected-keys" } });
  });

  it("pure: frozen inputs are never written, the same inputs give the same judgment, and nothing of the host changes", async () => {
    const w = await world();
    const c = await confirm(w);
    const data = await stateOf(w);
    const e = deepFreeze(structuredClone(press(c, "reserve")));
    const log = w.host.log();
    const first = judgeAction(data.surface, data.state, e);
    expect(first).toMatchObject({ accepted: true, commitment: { key: idempotencyKey(c.surfaceId, "reserve", "reserve") } });
    expect(judgeAction(data.surface, data.state, e)).toEqual(first);
    // A judged commitment is not a commitment: the host opened none and logged nothing.
    expect([w.host.commitment(), w.host.commitments(), w.host.log()]).toEqual([null, [], log]);
  });

  it("a favourable judgment reflects only the state supplied: it is not authorization (N8)", async () => {
    const w = await world();
    const r = await results(w);
    withdraw(w, "hotel-results");
    const truth = await stateOf(w);
    const e = press(r, "choose");
    expect(w.host.act(e)).toMatchObject({ accepted: false, code: "withdrawn" });
    expect(judgeAction(truth.surface, truth.state, e)).toMatchObject({ accepted: false, refusal: { code: "withdrawn" } });
    // Told otherwise, the function judges what it is told. Authority is the caller's state, never this judgment.
    expect(judgeAction(truth.surface, { ...truth.state!, withdrawn: false, shownBeforeWithdrawal: false, approval: truth.state!.governed }, e)).toMatchObject({ accepted: true });
    expect(w.host.act(e)).toMatchObject({ accepted: false, code: "withdrawn" });
  });

  it("acceptance.ts imports no runtime state: no approval registry, no storage, no clock, no randomness, no network", () => {
    const source = readFileSync(new URL("./acceptance.ts", import.meta.url), "utf8");
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    const runtimeImports = [...code.matchAll(/^import\s+(?!type\b)[^;]*?from\s+"([^"]+)"/gm)].map((m) => m[1]);
    expect(runtimeImports).toEqual(["./instantiate"]);
    // Identifiers only: string literals (an error message may say "issued") are left out.
    const identifiers = code.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/`(?:[^`\\]|\\.)*`/g, "``");
    for (const word of ["issued", "issuedAt", "issueSeq", "WeakSet", "WeakMap", "localStorage", "sessionStorage", "indexedDB", "globalThis", "window", "document", "Math", "fetch", "crypto", "process", "performance"]) expect([word, new RegExp(`\\b${word}\\b`).test(identifiers)]).toEqual([word, false]);
    // A date is parsed from the value given (an input's own text), never read from the clock.
    // The one Date built is from a template of the value (its string emptied above to ``).
    expect([/\bDate\.now\b/.test(identifiers), [...identifiers.matchAll(/new Date\(([^)]*)\)/g)].map((m) => m[1])]).toEqual([false, ["``"]]);
    expect(code).not.toMatch(/\blet\s+\w+\s*=|^\s*var\s/m);
  });
});
