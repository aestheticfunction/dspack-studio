/**
 * A6.3b: the sentences (A6.3-ARCHITECTURE.md sections 6 and 11; A6.3-D10, D11). Written before the implementation
 * (failing first).
 *
 * Rows: N21 (every qualification and note code has a sentence), N23 (What arrived's sections appear exactly when their
 * conditions hold, built only from the record), N30 (no derived sentence claims verification or completeness; `opens` is
 * never worded as a passed check), and A6.3-D10's wording rules.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { RestoreRecord } from "../workspace/storage";
import { COMPOSITION_CODES, CONVERSION_CODES, SECTION_CODES, type Refusal } from "./contract";
import type { FinishOutcome, RecoveryRow, RemoveOutcome, RestoreOutcome } from "./restore";
import type { SaveNote, SaveQualification, SaveStop } from "./save";
import { arrivedOf, compositionsLine, finishSentence, noteSentence, qualificationSentence, refusalSentence, removeSentence, restoreSentence, rowSentence, stopSentence } from "./words";

const NAMES = { "hotel-results": "Hotel results", "delete-account": "Delete account" };
const H = (n: number) => String(n % 10).repeat(64);

const QUALIFICATIONS: SaveQualification[] = [{ code: "conversions-not-included", status: "malformed" }, { code: "history-incomplete" }];
const NOTES: SaveNote[] = [
  { code: "identical-duplicate", record: "versions", composition: "hotel-results", version: 2 },
  { code: "leftover-draft-copy", composition: "hotel-results", version: 2 },
  { code: "provenance-without-composition", record: "promotions", composition: "gone" },
  { code: "provenance-without-composition", record: "conversions", composition: "gone" },
];
const STOPS: SaveStop[] = [
  { code: "content-unreadable", record: "versions", status: "malformed" },
  { code: "content-unreadable", record: "drafts", status: "unavailable" },
  { code: "promotions-unreadable", status: "incompatible" },
  { code: "conflicting-definitions", composition: "hotel-results", version: 2 },
  { code: "version-rules", composition: "hotel-results", rule: "more-than-one-draft" },
  { code: "version-rules", composition: "hotel-results", rule: "draft-not-highest" },
  { code: "content-unrepresentable", composition: "hotel-results", version: 2 },
  { code: "promotion-unrepresentable", composition: "hotel-results" },
  { code: "self-check", refused: [{ scope: "section", code: "base-malformed" }] },
];

/** Every code literal the saver's types declare, read from its source: a new code without a sentence fails here. */
function declared(type: string): string[] {
  const src = readFileSync(new URL("./save.ts", import.meta.url), "utf8");
  const start = src.indexOf(`export type ${type} =`);
  const body = src.slice(start, src.indexOf(";\n", start));
  return [...new Set([...body.matchAll(/code: "([a-z-]+)"/g)].map((m) => m[1]!))].sort();
}

const sentence = (s: string) => {
  expect(s.length).toBeGreaterThan(10);
  expect(s.trim()).toBe(s);
  expect(/[.?”]$/.test(s), s).toBe(true);
};

describe("A6.3b N21: every qualification, note and stop the saver can return has a sentence in this build's words", () => {
  it("the samples cover every declared code", () => {
    expect([...new Set(QUALIFICATIONS.map((q) => q.code))].sort()).toEqual(declared("SaveQualification"));
    expect([...new Set(NOTES.map((q) => q.code))].sort()).toEqual(declared("SaveNote"));
    expect([...new Set(STOPS.map((q) => q.code))].sort()).toEqual(declared("SaveStop"));
  });
  for (const q of QUALIFICATIONS) it(`qualification ${q.code}`, () => (sentence(qualificationSentence(q, NAMES)), expect(qualificationSentence(q, NAMES)).not.toContain(q.code)));
  for (const n of NOTES) it(`note ${n.code} (${"record" in n ? n.record : ""})`, () => (sentence(noteSentence(n, NAMES)), expect(noteSentence(n, NAMES)).not.toContain(n.code)));
  for (const s of STOPS) it(`stop ${s.code}`, () => (sentence(stopSentence(s, NAMES)), expect(stopSentence(s, NAMES)).not.toContain(s.code)));

  it("the architecture's own sentences", () => {
    expect(qualificationSentence(QUALIFICATIONS[0]!, NAMES)).toBe("Which screen each composition was made from could not be read on this device, so this copy does not say. The compositions themselves are included.");
    expect(qualificationSentence(QUALIFICATIONS[1]!, NAMES)).toBe("The list of earlier design-system releases this project has passed through is incomplete in this copy.");
    // O-2: conflicting definitions are not said to differ in content, which the saver has not established.
    expect(stopSentence(STOPS[3]!, NAMES)).toBe("“Hotel results” v2 is stored twice on this device in two forms, and Composer will not choose one for you.");
  });

  it("a composition without a known name is named by its id", () => {
    expect(stopSentence({ code: "conflicting-definitions", composition: "nameless", version: 1 }, {})).toContain("“nameless” v1");
  });
});

describe("A6.3b: refusals, restore outcomes and recovery, each in plain words", () => {
  const refusals: Refusal[] = [
    ...SECTION_CODES.map((code) => ({ scope: "section", code }) as Refusal),
    ...COMPOSITION_CODES.map((code) => ({ scope: "composition", code, position: 0, composition: "hotel-results", version: 2 }) as Refusal),
    ...CONVERSION_CODES.map((code) => ({ scope: "conversion", code, position: 0, composition: "hotel-results" }) as Refusal),
  ];
  for (const r of refusals) it(`refusal ${r.scope} ${r.code}`, () => (sentence(refusalSentence(r)), expect(refusalSentence(r)).not.toContain(r.code)));

  it("A6.3-D10: an integrity mismatch is not described as proof that the file was changed after saving", () => {
    for (const code of ["content-hash-mismatch", "item-hash-mismatch"] as const) {
      const s = refusalSentence({ scope: "composition", code, position: 0, composition: "hotel-results" });
      expect(s).not.toMatch(/changed|edited|tamper|after (it was )?sav/i);
    }
  });

  it("a composition refusal with no valid id is named by its place in the file", () => {
    expect(refusalSentence({ scope: "composition", code: "item-not-object", position: 3 })).toContain("4");
  });

  const outcomes: RestoreOutcome[] = [
    { kind: "refused-file", error: "That file isn’t valid JSON." },
    { kind: "refused-file", error: "Unrecognized project format (found “9.9”). This build reads composerProjectExport 0.1." },
    ...(["no-locks", "storage", "registry-unreadable", "quota", "write", "changed"] as const).flatMap((reason) => [false, true].map((leftover) => ({ kind: "not-restored", name: "Pilot", reason, leftover }) as RestoreOutcome)),
    { kind: "unconfirmed", id: "x", name: "Pilot" },
    { kind: "did-not-finish", id: "x", name: "Pilot" },
    { kind: "content-missing", id: "x", name: "Pilot" },
  ];
  for (const o of outcomes) it(`restore outcome ${o.kind} ${"reason" in o ? `${o.reason}${o.leftover ? " leftover" : ""}` : ""}`, () => sentence(restoreSentence(o).text));

  it("the matrix's sentences (X1, X3, X5, X7, X10, X11, X15)", () => {
    expect(restoreSentence(outcomes[0]!).text).toBe("That file isn’t a Composer project copy. Nothing was added to your projects.");
    expect(restoreSentence(outcomes[1]!).text).toBe("Unrecognized project format (found “9.9”). This build reads composerProjectExport 0.1. Nothing was added to your projects.");
    expect(restoreSentence({ kind: "not-restored", name: "Pilot", reason: "registry-unreadable", leftover: false }).text).toBe("Composer could not read your project list, so it did not start restoring. Nothing was changed.");
    expect(restoreSentence({ kind: "not-restored", name: "Pilot", reason: "quota", leftover: false }).text).toBe("“Pilot” was not restored: this browser’s storage for Composer is full. Nothing was added to your projects, and what had been copied was removed.");
    expect(restoreSentence({ kind: "not-restored", name: "Pilot", reason: "quota", leftover: true }).text).toBe("“Pilot” was not restored: this browser’s storage for Composer is full. Nothing was added to your projects. Part of what had been copied could not be removed yet; Composer will remove it when it next can.");
    expect(restoreSentence({ kind: "unconfirmed", id: "x", name: "Pilot" }).text).toBe("Composer could not confirm that “Pilot” was added to your projects. Nothing has been removed.");
    expect(restoreSentence({ kind: "did-not-finish", id: "x", name: "Pilot" }).text).toBe("A restore of “Pilot” did not finish. Everything in the file was copied to this browser, but the project was not added to your list.");
    expect(restoreSentence({ kind: "content-missing", id: "x", name: "Pilot" }).text).toBe("“Pilot” was added to your projects, but this browser’s storage for Composer was cleared while it was being restored, so the project is empty.");
    // "Storage is full" only for the quota error.
    for (const reason of ["write", "changed", "storage"] as const) expect(restoreSentence({ kind: "not-restored", name: "Pilot", reason, leftover: false }).text).not.toMatch(/full/);
  });

  const rows: RecoveryRow[] = [
    { kind: "did-not-finish", id: "x", name: "Pilot", actions: true },
    { kind: "did-not-finish", id: "x", name: "Pilot", actions: false },
    { kind: "unconfirmed", id: "x", name: "Pilot" },
    { kind: "unreadable-journal", id: "x", removable: true },
    { kind: "registry-unreadable" },
    { kind: "orphan", id: "x", name: "Pilot" },
    { kind: "orphan", id: "x", name: "" },
    { kind: "content-missing", id: "x", name: "Pilot" },
  ];
  for (const r of rows) it(`recovery row ${r.kind}${"actions" in r ? ` actions:${r.actions}` : ""}`, () => sentence(rowSentence(r)));

  const finishes: FinishOutcome[] = [
    { kind: "restored", id: "x", name: "Pilot" },
    { kind: "did-not-finish", id: "x", name: "Pilot" },
    { kind: "unconfirmed", id: "x", name: "Pilot" },
    { kind: "not-added", id: "x", name: "Pilot", reason: "quota" },
    { kind: "not-added", id: "x", name: "Pilot", reason: "write" },
    ...(["no-locks", "busy", "listed", "registry-unreadable", "journal-unreadable", "content-changed", "content-unreadable"] as const).map((why) => ({ kind: "refused", id: "x", why }) as FinishOutcome),
  ];
  for (const f of finishes) it(`finish ${f.kind}${"why" in f ? ` ${f.why}` : ""}`, () => sentence(finishSentence(f, "Pilot")));
  const removes: RemoveOutcome[] = [
    { kind: "removed", id: "x", leftover: false },
    { kind: "removed", id: "x", leftover: true },
    ...(["no-locks", "busy", "listed", "registry-unreadable"] as const).map((why) => ({ kind: "refused", id: "x", why }) as RemoveOutcome),
  ];
  for (const r of removes) it(`remove ${r.kind}${"why" in r ? ` ${r.why}` : r.leftover ? " leftover" : ""}`, () => sentence(removeSentence(r, "Pilot")));
});

/* ------------------------------------------------------------------ What arrived */

const RECORD = (over: Partial<RestoreRecord> = {}): RestoreRecord => ({
  at: "2026-12-18T12:00:00.000Z",
  name: "Pilot",
  reference: "shadcn",
  section: "restored",
  base: { file: H(1), here: H(1), previous: [], incomplete: false },
  release: { packagedVersion: "same", upstreamVersion: "same", dspackFormat: "same" },
  counts: { screens: 3, journeys: 1, blockRecords: 0, compositions: 2, finalized: 2, drafts: 1, promoted: 0, converted: 0 },
  compositions: [
    { composition: "delete-account", name: "Delete account", promoted: false, converted: false, versions: [{ version: 1, finalized: true, contentHash: H(2), identity: H(3), opens: true }, { version: 2, finalized: true, contentHash: H(4), identity: H(5), opens: true }] },
    { composition: "guide-steps", name: "Guide steps", promoted: false, converted: false, versions: [{ version: 1, finalized: false, contentHash: H(6), identity: H(7), opens: true }] },
  ],
  refused: [],
  ...over,
});

describe("A6.3b N23: What arrived's sections appear exactly when their conditions hold, from the record alone", () => {
  it("a whole restore: arrived and before-agents; nothing kept aside, nothing refused, no release note; details closed", () => {
    const a = arrivedOf(RECORD(), "shadcn/ui", "18 December 2026");
    expect(a.title).toBe("What arrived in “Pilot”");
    expect(a.lead).toBe("This project was made from a copy. The copy was not changed, and no other project was.");
    expect(a.arrived).toEqual(["3 screens", "1 journey", "2 compositions: 2 finalized versions and 1 draft"]);
    expect(a.beforeAgents).toEqual(["Nothing is approved on this device yet. A copy never carries approval: run the checks here and approve each version you want agents to use."]);
    expect([a.kept, a.didNotArrive, a.designSystem, a.partial]).toEqual([null, null, null, false]);
  });

  it("a composition made from a block is named among what is needed before an agent can use it", () => {
    const r = RECORD();
    r.compositions[1]!.promoted = true;
    expect(arrivedOf(r, "shadcn/ui", "d").beforeAgents).toContain("“Guide steps” came from a block and has block items to resolve before it can be approved.");
  });

  it("a version this build cannot open is kept aside, with no promise about a later save (A6.3-D10)", () => {
    const r = RECORD();
    r.compositions[0]!.versions[1]!.opens = false;
    const kept = arrivedOf(r, "shadcn/ui", "d").kept!;
    expect(kept).toEqual(["“Delete account” v2 is kept exactly as it was saved. This build’s shadcn/ui cannot open it, so it is not shown."]);
    expect(kept.join(" ")).not.toMatch(/next copy|will be (in|saved)|checked|passed/i);
  });

  it("refusals: did not arrive, by name, with the file still holding it; the lead says part did not arrive; details open", () => {
    const a = arrivedOf(RECORD({ refused: [{ scope: "composition", code: "content-hash-mismatch", position: 1, composition: "hotel-results", version: 2 }] }), "shadcn/ui", "d");
    expect(a.partial).toBe(true);
    expect(a.lead).toBe("This project was made from a copy. Part of the copy did not arrive; the copy was not changed, and no other project was.");
    expect(a.didNotArrive).toHaveLength(1);
    expect(a.didNotArrive![0]).toMatch(/^“hotel-results” did not arrive: .+\. The file you chose still has it\.$/);
  });

  it("a whole section refused: the project is unbound; the report says the compositions did not arrive and the file has them", () => {
    const a = arrivedOf(RECORD({ section: "refused", reference: null, base: null, release: null, compositions: [], counts: { ...RECORD().counts, compositions: 0, finalized: 0, drafts: 0 }, refused: [{ scope: "section", code: "reference-unknown" }] }), null, "d");
    expect(a.beforeAgents).toBeNull();
    expect(a.didNotArrive![0]).toMatch(/^The compositions in this copy were not restored: .+\. The file still has them\.$/);
    expect(a.arrived).toEqual(["3 screens", "1 journey"]);
  });

  it("a different packaged release is said, and the comparison values not stated are kept as such (A6.3-D14)", () => {
    const a = arrivedOf(RECORD({ release: { packagedVersion: "different", upstreamVersion: "not-stated", dspackFormat: "same" }, base: { file: H(8), here: H(1), previous: [H(9)], incomplete: true } }), "shadcn/ui", "d");
    expect(a.designSystem).toBe("This copy was saved by a build with a different packaged release of shadcn/ui. Everything here is checked and drawn with this build’s release.");
    const details = a.details.join("\n");
    expect(details).toContain(H(8));
    expect(details).toContain(H(9));
    expect(details).toMatch(/as recorded in the copy/);
    expect(details).toMatch(/incomplete/);
    expect(details).toMatch(/not stated/);
  });

  it("no compositions at all: no before-agents section", () => {
    expect(arrivedOf(RECORD({ section: "absent", reference: null, base: null, release: null, compositions: [], counts: { ...RECORD().counts, compositions: 0, finalized: 0, drafts: 0 } }), null, "d").beforeAgents).toBeNull();
  });
});

describe("A6.3b N30: no sentence derived from the record claims verification or completeness, or calls opening a check", () => {
  const FORBIDDEN = /\b(verified|verify|authentic|authenticated|complete|completed|passed)\b/i;
  const records = [
    RECORD(),
    RECORD({ refused: [{ scope: "composition", code: "item-hash-mismatch", position: 0, composition: "a" }, { scope: "conversion", code: "conversion-malformed", position: 0, composition: "b" }] }),
    RECORD({ release: { packagedVersion: "different", upstreamVersion: "different", dspackFormat: "not-stated" } }),
  ];
  records[0]!.compositions[0]!.versions[0]!.opens = false;
  records[0]!.compositions[1]!.promoted = true;
  it("What arrived and the Compositions line", () => {
    for (const r of records) {
      const a = arrivedOf(r, "shadcn/ui", "18 December 2026");
      const all = [a.title, a.lead, ...a.arrived, ...(a.beforeAgents ?? []), ...(a.kept ?? []), ...(a.didNotArrive ?? []), a.designSystem ?? "", ...a.details, compositionsLine(r, 0, "18 December 2026"), compositionsLine(r, 1, "18 December 2026")];
      for (const s of all) expect(s, s).not.toMatch(FORBIDDEN);
      // "approved" only to say what is not yet approved here, or what this device's authority says now.
      for (const s of all.filter((x) => /approved/.test(x))) expect(s, s).toMatch(/Nothing is approved|none is approved|approved on this device|before it can be approved|you want agents to use/);
    }
  });
  it("the Compositions line: its count of approved versions is the one it is given, from this device's authority", () => {
    expect(compositionsLine(RECORD(), 0, "18 December 2026")).toBe("Restored from a copy on 18 December 2026. 2 compositions arrived; none is approved on this device yet.");
    expect(compositionsLine(RECORD(), 1, "18 December 2026")).toBe("Restored from a copy on 18 December 2026. 2 compositions arrived; 1 has a version approved on this device.");
  });
  it("the Compositions line: when this device's approvals cannot be read, it claims no count either way", () => {
    const s = compositionsLine(RECORD(), null, "18 December 2026");
    expect(s).toBe("Restored from a copy on 18 December 2026. 2 compositions arrived; whether any is approved on this device cannot be read right now.");
    expect(s).not.toMatch(/none is approved|has a version approved/);
  });
});
