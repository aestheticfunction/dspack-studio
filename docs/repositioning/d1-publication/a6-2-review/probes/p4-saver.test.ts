/**
 * A6.2 independent review, probe 4: the saver (A6.2-D5) and its structural privacy.
 *
 * Every save here goes through the REAL scoped record reader (`readRecord` over `scopedStore`) on the reviewer's own
 * instrumented store in memory. Stored states the real writer refuses (the ones older builds and other tabs leave
 * behind) are written past it as text. Sentinels are the reviewer's own.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../lib/toolchain.mjs";
import { packagedReferences, receivingEnv } from "../experimental/portability/env";
import { planRestore } from "../experimental/portability/plan";
import { buildCompositionsSection, type FourKindReader, type SaveResult } from "../experimental/portability/save";
import { validateSection } from "../experimental/portability/validate";
import { historyForSave } from "../experimental/portability/history";
import { KEYS, readRecord, type KeyValueStore } from "../experimental/workspace/storage";
import { astryxWorld, binding, clone, dangerZone, DIGEST, AT, fourReader, H, manifestOf, mem, projectFile, projectKey, put, putRaw, scoped, sha256, shadcnWorld, Table, text, type Json, type Mem, type Ref } from "./review-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const NONE = { previousBases: [], incomplete: false };
const save = (read: FourKindReader, ref: Ref, history = NONE): Promise<SaveResult> =>
  buildCompositionsSection({ reference: ref, baseSha256: packagedReferences()[ref].baseSha256, history, read, packaged: packagedReferences(), vocabulary: binding(ref).contract as Json });
const snapshot = (m: Mem) => JSON.stringify([...m.data.entries()].sort());
const FOUR = (id: string) => ["versions", "drafts", "promotions", "conversions"].map((k) => projectKey(id, k)).sort();
/** The reviewer's independent check of every hash in a section. */
const hashesHold = (section: Json): boolean => (section.items as Json[]).every((i) => i.itemHash === sha256(manifestOf(i)) && (i.versions as Json[]).every((v) => v.contentHash === H(v.definition)));
const unopenable = (d: Json): Json => {
  const c = clone(d);
  c.states[0].purpose = "an-intent-this-contract-lacks";
  return c;
};
const dz = (version: number, status: "draft" | "approved", name?: string) => dangerZone("close-workspace", version, status, true, name);
const promo = (composition: string, extra: Json = {}) => ({ composition, block: "records-table", version: 1, reference: binding("shadcn").label, ...extra });
const conv = (composition: string, project: string, extra: Json = {}) => ({ composition, screen: { id: "kept.one", name: "Kept" }, project, at: AT, surface: { form: "sha256:loader-json/1", sha256: DIGEST("ab") }, ...extra });

interface Case {
  label: string;
  /** Build the stored state. */
  build: (s: KeyValueStore, m: Mem) => void;
  /** What the save must be. */
  expect: (r: SaveResult, t: Table, label: string) => void;
  reader?: (s: KeyValueStore) => FourKindReader;
}
const stopCodes = (r: SaveResult) => (r.ok ? "saved" : r.stops.map((s) => s.code + ("record" in s ? `:${s.record}` : "") + ("status" in s ? `:${s.status}` : "") + ("rule" in s ? `:${s.rule}` : "")).join(","));
const noteCodes = (r: SaveResult) => (r.ok ? r.notes.map((n) => n.code + ("record" in n ? `:${n.record}` : "") + `:${n.composition}`).join(",") : "stopped");
const qualCodes = (r: SaveResult) => (r.ok ? r.qualifications.map((q) => q.code + ("status" in q ? `:${q.status}` : "")).join(",") : "stopped");
const item = (r: SaveResult, id: string): Json | undefined => (r.ok ? (r.section.items as unknown as Json[]).find((i) => i.composition === id) : undefined);

describe("probe 4: the saver through the real scoped reader", () => {
  it("A: the disposition of every stored state the brief names", async () => {
    const t = new Table("probe 4a: the saver's disposition, stored state by stored state (shadcn/ui project `prj`, real scoped reader)");
    const P = "prj";
    const cases: Case[] = [
      {
        label: "nothing stored at all (four missing records)",
        build: () => {},
        expect: (r, t, l) => {
          t.row(`${l}: saved, empty`, ["saved", 0, "", ""], [stopCodes(r), r.ok ? r.section.items.length : -1, qualCodes(r), noteCodes(r)]);
        },
      },
      {
        label: "two finalized versions and one draft above them",
        build: (s) => {
          put("versions", { approved: [dz(1, "approved"), dz(2, "approved")], retired: [] }, s);
          put("drafts", { drafts: [dz(3, "draft", "Third")] }, s);
        },
        expect: (r, t, l) => {
          const i = item(r, "close-workspace");
          t.row(`${l}: versions and finality`, [[1, 2, 3], [1, 2]], [i?.versions.map((v: Json) => v.definition.version), i?.finalized]);
          t.row(`${l}: no travelling definition has a top-level status`, true, i?.versions.every((v: Json) => !("status" in v.definition)));
          t.row(`${l}: counts`, { compositions: 1, versions: 3, finalized: 2, drafts: 1, promoted: 0, converted: 0 }, r.ok ? r.counts : null);
        },
      },
      {
        label: "stored out of order (v2 before v1; the draft record first written)",
        build: (s) => {
          putRaw(s, "versions", { approved: [dz(2, "approved"), dz(1, "approved")], retired: [] });
          put("drafts", { drafts: [dz(3, "draft")] }, s);
        },
        expect: (r, t, l) => t.row(`${l}: written ascending`, [[1, 2, 3], [1, 2]], [item(r, "close-workspace")?.versions.map((v: Json) => v.definition.version), item(r, "close-workspace")?.finalized]),
      },
      {
        label: "an unopenable finalized version and an unopenable draft",
        build: (s) => {
          put("versions", { approved: [unopenable(dz(1, "approved"))], retired: [] }, s);
          put("drafts", { drafts: [unopenable(dz(2, "draft"))] }, s);
        },
        expect: (r, t, l) => {
          t.row(`${l}: both travel`, ["saved", [1, 2], [1]], [stopCodes(r), item(r, "close-workspace")?.versions.map((v: Json) => v.definition.version), item(r, "close-workspace")?.finalized]);
          t.row(`${l}: no stop, qualification or note for them`, ["", ""], [qualCodes(r), noteCodes(r)]);
        },
      },
      {
        label: "a historical identical duplicate in the versions record",
        build: (s) => putRaw(s, "versions", { approved: [dz(1, "approved"), dz(1, "approved")], retired: [] }),
        expect: (r, t, l) => t.row(`${l}: written once, and noted`, ["saved", [1], "identical-duplicate:versions:close-workspace"], [stopCodes(r), item(r, "close-workspace")?.versions.map((v: Json) => v.definition.version), noteCodes(r)]),
      },
      {
        label: "a historical identical duplicate in the drafts record",
        build: (s) => putRaw(s, "drafts", { drafts: [dz(1, "draft"), dz(1, "draft")] }),
        expect: (r, t, l) => t.row(`${l}: written once, and noted`, ["saved", [1], [], "identical-duplicate:drafts:close-workspace"], [stopCodes(r), item(r, "close-workspace")?.versions.map((v: Json) => v.definition.version), item(r, "close-workspace")?.finalized, noteCodes(r)]),
      },
      {
        label: "an identical leftover draft beside its finalized copy",
        build: (s) => {
          put("versions", { approved: [dz(1, "approved")], retired: [] }, s);
          put("drafts", { drafts: [dz(1, "draft")] }, s);
        },
        expect: (r, t, l) => t.row(`${l}: written once as finalized, and noted`, ["saved", [1], [1], "leftover-draft-copy:close-workspace"], [stopCodes(r), item(r, "close-workspace")?.versions.map((v: Json) => v.definition.version), item(r, "close-workspace")?.finalized, noteCodes(r)]),
      },
      {
        label: "a leftover draft that differs from its finalized copy only in its name",
        build: (s) => {
          put("versions", { approved: [dz(1, "approved")], retired: [] }, s);
          put("drafts", { drafts: [dz(1, "draft", "Close workspace!")] }, s);
        },
        expect: (r, t, l) => t.row(`${l}: stops, choosing neither`, "conflicting-definitions", stopCodes(r)),
      },
      {
        label: "two finalized copies that differ in one template text",
        build: (s) => {
          const other = dz(1, "approved");
          other.states[0].template.children[0].children[0].text = "Workspace.";
          putRaw(s, "versions", { approved: [dz(1, "approved"), other], retired: [] });
        },
        expect: (r, t, l) => t.row(`${l}: stops`, "conflicting-definitions", stopCodes(r)),
      },
      {
        label: "three copies under one key, two alike and one different",
        build: (s) => {
          putRaw(s, "versions", { approved: [dz(1, "approved"), dz(1, "approved"), dz(1, "approved", "Other")], retired: [] });
        },
        expect: (r, t, l) => t.row(`${l}: stops, once`, "conflicting-definitions", stopCodes(r)),
      },
      {
        label: "two copies that differ only in member order of a free-form record (the same content)",
        build: (s) => {
          const other = dz(1, "approved");
          other.states[0].template = Object.fromEntries(Object.entries(other.states[0].template).reverse());
          putRaw(s, "versions", { approved: [dz(1, "approved"), other], retired: [] });
        },
        expect: (r, t, l) => t.seen(`${l}: the saver`, `${stopCodes(r)} (a stop here is the conservative answer: the two serialize differently)`),
      },
      {
        label: "two drafts of one composition",
        build: (s) => {
          put("versions", { approved: [dz(1, "approved")], retired: [] }, s);
          putRaw(s, "drafts", { drafts: [dz(2, "draft"), dz(3, "draft")] });
        },
        expect: (r, t, l) => t.row(`${l}: stops`, "version-rules:more-than-one-draft", stopCodes(r)),
      },
      {
        label: "a draft below a finalized version",
        build: (s) => {
          put("versions", { approved: [dz(2, "approved")], retired: [] }, s);
          putRaw(s, "drafts", { drafts: [dz(1, "draft")] });
        },
        expect: (r, t, l) => t.row(`${l}: stops`, "version-rules:draft-not-highest", stopCodes(r)),
      },
      {
        label: "finalized versions with a gap (v1 and v5), no draft",
        build: (s) => put("versions", { approved: [dz(1, "approved"), dz(5, "approved")], retired: [] }, s),
        expect: (r, t, l) => t.row(`${l}: saved as stored`, ["saved", [1, 5], [1, 5]], [stopCodes(r), item(r, "close-workspace")?.versions.map((v: Json) => v.definition.version), item(r, "close-workspace")?.finalized]),
      },
      // Unreadable authored content: every way a record can be unreadable.
      { label: "versions: not JSON", build: (s) => s.setItem(KEYS.versions, "{not json"), expect: (r, t, l) => t.row(`${l}: stops`, "content-unreadable:versions:malformed", stopCodes(r)) },
      { label: "versions: another shape", build: (s) => putRaw(s, "versions", { approved: "none", retired: [] }), expect: (r, t, l) => t.row(`${l}: stops`, "content-unreadable:versions:malformed", stopCodes(r)) },
      { label: "versions: a draft kept among the finalized", build: (s) => putRaw(s, "versions", { approved: [dz(1, "draft")], retired: [] }), expect: (r, t, l) => t.row(`${l}: stops`, "content-unreadable:versions:malformed", stopCodes(r)) },
      { label: "versions: a later schema version", build: (s) => putRaw(s, "versions", { approved: [dz(1, "approved")], retired: [] }, 2), expect: (r, t, l) => t.row(`${l}: stops`, "content-unreadable:versions:incompatible", stopCodes(r)) },
      { label: "drafts: not JSON", build: (s) => s.setItem(KEYS.drafts, "[[["), expect: (r, t, l) => t.row(`${l}: stops`, "content-unreadable:drafts:malformed", stopCodes(r)) },
      { label: "drafts: a definition the parser refuses (an unknown key)", build: (s) => putRaw(s, "drafts", { drafts: [{ ...dz(1, "draft"), extra: 1 }] }), expect: (r, t, l) => t.row(`${l}: stops`, "content-unreadable:drafts:malformed", stopCodes(r)) },
      { label: "drafts: a later schema version", build: (s) => putRaw(s, "drafts", { drafts: [] }, 9), expect: (r, t, l) => t.row(`${l}: stops`, "content-unreadable:drafts:incompatible", stopCodes(r)) },
      {
        label: "versions and drafts both unreadable",
        build: (s) => {
          s.setItem(KEYS.versions, "x");
          s.setItem(KEYS.drafts, "x");
        },
        expect: (r, t, l) => t.row(`${l}: both named`, "content-unreadable:versions:malformed,content-unreadable:drafts:malformed", stopCodes(r)),
      },
      { label: "no store at all (unavailable)", build: () => {}, reader: () => fourReader(null), expect: (r, t, l) => t.row(`${l}: stops for content and promotions`, "content-unreadable:versions:unavailable,content-unreadable:drafts:unavailable,promotions-unreadable:unavailable", stopCodes(r)) },
      {
        label: "a store whose reads throw (unavailable)",
        build: () => {},
        reader: () =>
          fourReader({
            getItem: () => {
              throw new Error("SecurityError");
            },
            setItem: () => {},
          }),
        expect: (r, t, l) => t.row(`${l}: stops`, "content-unreadable:versions:unavailable,content-unreadable:drafts:unavailable,promotions-unreadable:unavailable", stopCodes(r)),
      },
      // Unreadable promotions.
      {
        label: "promotions: not JSON, with readable content",
        build: (s) => {
          put("drafts", { drafts: [dz(1, "draft")] }, s);
          s.setItem(KEYS.promotions, "nope");
        },
        expect: (r, t, l) => t.row(`${l}: stops`, "promotions-unreadable:malformed", stopCodes(r)),
      },
      {
        label: "promotions: two entries for one composition",
        build: (s) => {
          put("drafts", { drafts: [dz(1, "draft")] }, s);
          putRaw(s, "promotions", { promoted: [promo("close-workspace"), promo("close-workspace", { version: 2 })] });
        },
        expect: (r, t, l) => t.row(`${l}: stops`, "promotions-unreadable:malformed", stopCodes(r)),
      },
      {
        label: "promotions: an entry with an unknown field",
        build: (s) => {
          put("drafts", { drafts: [dz(1, "draft")] }, s);
          putRaw(s, "promotions", { promoted: [promo("close-workspace", { approvedBy: "someone" })] });
        },
        expect: (r, t, l) => t.row(`${l}: stops`, "promotions-unreadable:malformed", stopCodes(r)),
      },
      {
        label: "promotions: a later schema version",
        build: (s) => {
          put("drafts", { drafts: [dz(1, "draft")] }, s);
          putRaw(s, "promotions", { promoted: [] }, 3);
        },
        expect: (r, t, l) => t.row(`${l}: stops`, "promotions-unreadable:incompatible", stopCodes(r)),
      },
      {
        label: "promotions: readable, but the entry names another design system's label",
        build: (s) => {
          put("drafts", { drafts: [dz(1, "draft")] }, s);
          putRaw(s, "promotions", { promoted: [promo("close-workspace", { reference: "Some other system 9.9" })] });
        },
        expect: (r, t, l) => t.row(`${l}: stops (the format cannot hold it)`, "promotion-unrepresentable", stopCodes(r)),
      },
      {
        label: "promotions: readable, but a block version of 2^53",
        build: (s) => {
          put("drafts", { drafts: [dz(1, "draft")] }, s);
          putRaw(s, "promotions", { promoted: [promo("close-workspace", { version: 2 ** 53 })] });
        },
        expect: (r, t, l) => t.row(`${l}: stops`, "promotion-unrepresentable", stopCodes(r)),
      },
      // Unreadable conversions: optional metadata.
      {
        label: "conversions: not JSON, with readable content and a promotion",
        build: (s) => {
          put("versions", { approved: [dz(1, "approved")], retired: [] }, s);
          put("promotions", { promoted: [promo("close-workspace")] }, s);
          s.setItem(KEYS.conversions, "{{");
        },
        expect: (r, t, l) => {
          t.row(`${l}: saved with the qualification`, ["saved", "conversions-not-included:malformed"], [stopCodes(r), qualCodes(r)]);
          t.row(`${l}: no item carries convertedFrom; the promotion still travels`, [false, true], [r.ok && r.section.items.some((i) => "convertedFrom" in i), !!item(r, "close-workspace")?.promotedFrom]);
        },
      },
      {
        label: "conversions: an entry that names another project",
        build: (s) => {
          put("versions", { approved: [dz(1, "approved")], retired: [] }, s);
          putRaw(s, "conversions", { converted: [conv("close-workspace", "someone-elses-project")] });
        },
        expect: (r, t, l) => t.row(`${l}: saved with the qualification, the entry not written`, ["saved", "conversions-not-included:malformed", false], [stopCodes(r), qualCodes(r), !!item(r, "close-workspace")?.convertedFrom]),
      },
      {
        label: "conversions: a later schema version",
        build: (s) => {
          put("versions", { approved: [dz(1, "approved")], retired: [] }, s);
          putRaw(s, "conversions", { converted: [] }, 2);
        },
        expect: (r, t, l) => t.row(`${l}: saved with the qualification`, ["saved", "conversions-not-included:incompatible"], [stopCodes(r), qualCodes(r)]),
      },
      {
        label: "conversions: missing (never written)",
        build: (s) => put("versions", { approved: [dz(1, "approved")], retired: [] }, s),
        expect: (r, t, l) => t.row(`${l}: saved, no qualification`, ["saved", ""], [stopCodes(r), qualCodes(r)]),
      },
      // Orphan provenance.
      {
        label: "a promotion entry and a conversion entry for compositions that are not stored",
        build: (s) => {
          put("versions", { approved: [dz(1, "approved")], retired: [] }, s);
          put("promotions", { promoted: [promo("gone-one")] }, s);
          put("conversions", { converted: [conv("gone-two", "prj")] }, s);
        },
        expect: (r, t, l) => {
          t.row(`${l}: saved; both noted`, ["saved", "provenance-without-composition:promotions:gone-one,provenance-without-composition:conversions:gone-two"], [stopCodes(r), noteCodes(r)]);
          t.row(`${l}: neither name is anywhere in the section`, false, r.ok && /gone-one|gone-two/.test(JSON.stringify(r.section)));
        },
      },
      {
        label: "an orphan promotion entry whose label is another system's (not representable, but for nothing stored)",
        build: (s) => {
          put("versions", { approved: [dz(1, "approved")], retired: [] }, s);
          putRaw(s, "promotions", { promoted: [promo("gone-one", { reference: "Other 1" })] });
        },
        expect: (r, t, l) => t.seen(`${l}: the saver`, `${stopCodes(r)} / notes: ${noteCodes(r)}`),
      },
    ];
    for (const c of cases) {
      const m = mem();
      const s = scoped(m, P, "shadcn");
      c.build(s, m);
      const before = snapshot(m);
      m.reads.length = 0;
      m.writes.length = 0;
      const r = await save((c.reader ?? fourReader)(s), "shadcn");
      c.expect(r, t, c.label);
      t.row(`${c.label}: the stored records are byte-identical afterwards, and nothing was written`, [true, 0], [snapshot(m) === before, m.writes.length]);
      if (!c.reader) t.row(`${c.label}: exactly the project's four records were read, once each`, FOUR(P), [...m.reads].sort());
      if (!r.ok) t.row(`${c.label}: a stopped save returns no section`, false, "section" in r);
      else {
        // The saver never returns a section its own validator refuses; checked here independently of its self-check.
        const v = await validateSection(r.section, binding("shadcn").contract as Json, packagedReferences());
        t.row(`${c.label}: the returned section passes the validator whole, and every hash is the reviewer's`, [true, 0, r.section.items.length, true], [v.ok, v.ok ? v.refused.length : -1, v.ok ? v.items.length : -1, hashesHold(r.section as unknown as Json)]);
        const p = await planRestore(text(projectFile("shadcn", r.section)), receivingEnv());
        t.row(`${c.label}: and plans with nothing refused`, [true, 0], [p.ok, p.ok ? p.report.refused.length : -1]);
      }
    }
    t.write("p4a-saver-dispositions.txt");
    expect(t.failed).toBe(0);
  });

  it("B: numbers the hash form cannot write back, in stored text", async () => {
    const t = new Table("probe 4b: stored text holding a number that parses to Infinity, or a version beyond 2^53");
    const P = "prj";
    for (const [label, edit] of [
      ["1e400 in a scenario's data", (raw: string) => raw.replace('"data":{}', '"data":{"n":1e400}')],
      ["-1e400 in a template's props", (raw: string) => raw.replace('"variant":"destructive"', '"variant":"destructive","n":-1e400')],
    ] as const) {
      const m = mem();
      const s = scoped(m, P, "shadcn");
      putRaw(s, "drafts", { drafts: [dz(1, "draft")] });
      const key = projectKey(P, "drafts");
      const edited = edit(m.data.get(key)!);
      t.row(`${label}: the stored text was edited`, true, edited !== m.data.get(key));
      m.data.set(key, edited);
      t.seen(`${label}: the existing reader's status for the record`, readRecord("drafts", s).status);
      const r = await save(fourReader(s), "shadcn");
      t.row(`${label}: the save stops; it does not write null for it`, false, r.ok);
      t.seen(`${label}: stops`, stopCodes(r));
    }
    {
      const m = mem();
      const s = scoped(m, P, "shadcn");
      putRaw(s, "versions", { approved: [dz(2 ** 53, "approved")], retired: [] });
      t.seen("a stored version of 2^53: the existing reader's status", readRecord("versions", s).status);
      const r = await save(fourReader(s), "shadcn");
      t.row("a stored version of 2^53: the save stops", false, r.ok);
      t.seen("a stored version of 2^53: stops", stopCodes(r));
    }
    t.write("p4b-saver-numbers.txt");
    expect(t.failed).toBe(0);
  });

  it("C: structural privacy: what is read and what can reach the section (both worlds, the reviewer's sentinels)", async () => {
    const t = new Table("probe 4c: structural privacy with an instrumented real scoped store");
    const SENTINELS = {
      approvals: "ZQ7-APPROVAL-RECORD-SENTINEL",
      authorization: "ZQ7-WITHDRAWAL-SENTINEL",
      library: "ZQ7-LIBRARY-PREFS-SENTINEL",
      onboarding: "ZQ7-ONBOARDING-SENTINEL",
      buildIntro: "ZQ7-BUILDINTRO-SENTINEL",
      view: "ZQ7-VIEW-SENTINEL",
      appearance: "ZQ7-APPEARANCE-SENTINEL",
      context: "ZQ7-CONTEXT-SENTINEL",
      journeyPlace: "ZQ7-JOURNEYPLACE-SENTINEL",
    } as const;
    const RETIRED = "zq7-retired-packaged-draft@7";
    const PROJECT = "ZQ7_project_id_sentinel";
    const OTHER = "ZQ7_other_project";
    for (const ref of ["astryx", "shadcn"] as const) {
      const m = mem();
      const s = scoped(m, PROJECT, ref);
      await (ref === "astryx" ? astryxWorld : shadcnWorld)(s, PROJECT);
      // Retired packaged-draft state inside the versions record the saver does read.
      const versions = readRecord("versions", s).value;
      put("versions", { approved: versions.approved, retired: [RETIRED] }, s);
      // Every other record: in the project's scope, in the Sample's (unscoped), in another project's, and preserved copies.
      for (const [kind, sentinel] of Object.entries(SENTINELS)) {
        m.data.set(projectKey(PROJECT, kind), JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version: 1, data: { sentinel: `${sentinel}-project` } }));
        m.data.set(KEYS[kind as keyof typeof KEYS], JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version: 1, data: { sentinel: `${sentinel}-sample` } }));
      }
      for (const kind of Object.keys(KEYS)) m.data.set(projectKey(OTHER, kind), JSON.stringify({ sentinel: `ZQ7-OTHER-PROJECT-${kind}` }));
      for (const kind of ["versions", "drafts", "promotions", "conversions"]) {
        m.data.set(KEYS[kind as keyof typeof KEYS], JSON.stringify({ sentinel: `ZQ7-SAMPLE-${kind}` }));
        m.data.set(`${projectKey(PROJECT, kind)}.preserved`, JSON.stringify({ sentinel: `ZQ7-PRESERVED-${kind}` }));
      }
      m.data.set("composer.projects", JSON.stringify({ sentinel: "ZQ7-REGISTRY" }));
      m.data.set("composer.experimental.workspace.check-evidence", JSON.stringify({ sentinel: "ZQ7-CHECK-EVIDENCE" }));
      m.data.set("composer.experimental.runtime.sessions", JSON.stringify({ sentinel: "ZQ7-RUNTIME-SESSION" }));
      m.data.set("composer.experimental.commitments", JSON.stringify({ sentinel: "ZQ7-COMMITMENT" }));
      const before = snapshot(m);
      m.reads.length = 0;
      m.writes.length = 0;
      const r = await save(fourReader(s), ref);
      t.row(`${ref}: saved, with no stop, qualification or note`, ["saved", "", ""], [stopCodes(r), qualCodes(r), noteCodes(r)]);
      t.row(`${ref}: keys read, sorted: exactly the project's four`, FOUR(PROJECT), [...m.reads].sort());
      t.row(`${ref}: keys written or removed`, [], m.writes);
      t.row(`${ref}: the store is byte-identical afterwards`, true, snapshot(m) === before);
      const out = JSON.stringify(r);
      t.row(`${ref}: no ZQ7 sentinel anywhere in the result (records never read, the Sample, another project, preserved copies)`, [], out.match(/ZQ7[-_A-Za-z0-9]*/g) ?? []);
      t.row(`${ref}: the retired packaged-draft entry is not in the result, though its record was read`, [true, false], [m.data.get(projectKey(PROJECT, "versions"))!.includes(RETIRED), out.includes("zq7-retired") || out.includes('"retired"')]);
      t.row(`${ref}: the project id is not in the result, though every stored conversion entry names it`, [true, false], [m.data.get(projectKey(PROJECT, "conversions"))!.includes(PROJECT), out.includes(PROJECT)]);
      if (r.ok) {
        t.row(`${ref}: no item or version carries a key the format does not have`, [], [...new Set((r.section.items as unknown as Json[]).flatMap((i) => [...Object.keys(i).filter((k) => !["composition", "versions", "finalized", "promotedFrom", "convertedFrom", "itemHash"].includes(k)), ...i.versions.flatMap((v: Json) => Object.keys(v).filter((k) => !["definition", "contentHash"].includes(k)))]))]);
        t.row(`${ref}: the section's own keys`, ["baseSha256", "hashForm", "items", "reference"], Object.keys(r.section).sort());
        t.row(`${ref}: every hash is the reviewer's`, true, hashesHold(r.section as unknown as Json));
      }
      if (ref === "astryx" && r.ok) {
        // Designer-authored fields named status, approval and value are authored content, and travel.
        const authored = item(r, "project-setup")!.versions[0].definition;
        const props = authored.data[0].props.map((p: Json) => p.name);
        t.row("astryx: the authored data fields named status, approval and value travel", [true, true, true], ["status", "approval", "value"].map((n) => props.includes(n)));
        const scenario = authored.scenarios.find((sc: Json) => sc.data?.estimate)?.data.estimate;
        t.row("astryx: and so do their example values", ["approved", "withdrawn", "review-value-ünï"], [scenario?.status, scenario?.approval, scenario?.value]);
        t.row("astryx: while no definition has a top-level status", true, (r.section.items as unknown as Json[]).every((i) => i.versions.every((v: Json) => !("status" in v.definition))));
      }
      // Withdrawn finalized content travels as finalized: the authorization record is never read.
      if (ref === "shadcn" && r.ok) {
        const m2 = mem();
        const s2 = scoped(m2, PROJECT, ref);
        await shadcnWorld(s2, PROJECT);
        put("authorization", { withdrawn: [{ composition: "close-workspace", version: 2, compositionSha256: DIGEST("d4"), origin: "device" }] } as never, s2);
        m2.reads.length = 0;
        const withdrawn = await save(fourReader(s2), ref);
        t.row("shadcn: with v2 withdrawn on the device, the section is byte-identical to the one saved without the withdrawal", JSON.stringify(r.section), withdrawn.ok ? JSON.stringify(withdrawn.section) : "stopped");
        t.row("shadcn: and the authorization record was not read", false, m2.reads.includes(projectKey(PROJECT, "authorization")));
      }
      // Round trip of the world: what is planned is what was stored.
      if (r.ok) {
        const p = await planRestore(text(projectFile(ref, r.section)), receivingEnv());
        if (!p.ok) t.row(`${ref}: plans`, true, false);
        else {
          const stored = { versions: readRecord("versions", s).value.approved, drafts: readRecord("drafts", s).value.drafts, promotions: readRecord("promotions", s).value.promoted, conversions: readRecord("conversions", s).value.converted };
          const byKey = (a: Json, b: Json) => `${a.id}@${String(a.version).padStart(9, "0")}`.localeCompare(`${b.id}@${String(b.version).padStart(9, "0")}`);
          const byComposition = (a: Json, b: Json) => String(a.composition).localeCompare(String(b.composition));
          const sortKeys = (v: unknown): unknown => (Array.isArray(v) ? v.map(sortKeys) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v as Json).sort().map((k) => [k, sortKeys((v as Json)[k])])) : v);
          t.row(`${ref}: planned finalized definitions are the stored ones, byte for byte`, JSON.stringify([...stored.versions].sort(byKey)), JSON.stringify([...p.records.versions].sort(byKey)));
          t.row(`${ref}: planned drafts are the stored ones, byte for byte`, JSON.stringify([...stored.drafts].sort(byKey)), JSON.stringify([...p.records.drafts].sort(byKey)));
          t.row(`${ref}: planned promotion entries are the stored ones`, JSON.stringify(sortKeys([...stored.promotions].sort(byComposition))), JSON.stringify(sortKeys([...p.records.promotions].sort(byComposition))));
          t.row(`${ref}: planned conversion entries are the stored ones without their project`, JSON.stringify(sortKeys([...stored.conversions].sort(byComposition).map(({ project: _p, ...rest }) => rest))), JSON.stringify(sortKeys([...p.records.conversions].sort(byComposition))));
          t.row(`${ref}: nothing refused, state planned, nothing in the plan names the project`, [0, "planned", false], [p.report.refused.length, p.report.state, JSON.stringify(p).includes(PROJECT)]);
        }
      }
    }
    t.write("p4c-structural-privacy.txt");
    expect(t.failed).toBe(0);
  });

  it("D: negative controls: the instrumentation above detects what it is there to detect", async () => {
    const t = new Table("probe 4d: negative controls for probe 4 (each row shows the detector firing on a deliberate violation made by the reviewer, not by the candidate)");
    const P = "prj";
    const m = mem();
    const s = scoped(m, P, "shadcn");
    await shadcnWorld(s, P);
    m.data.set(projectKey(P, "approvals"), JSON.stringify({ schema: "composer.experimental.workspace/approvals", version: 1, data: { records: [], sentinel: "ZQ7-APPROVAL" } }));
    const versions = readRecord("versions", s).value;
    put("versions", { approved: versions.approved, retired: ["zq7-retired@7"] }, s);
    // 1. A reader that also reads approvals: the key log shows a fifth key.
    m.reads.length = 0;
    const nosy: FourKindReader = (kind) => {
      readRecord("approvals", s);
      return readRecord(kind, s);
    };
    await save(nosy, "shadcn");
    t.row("a reader that also reads approvals: the read log is no longer exactly the four", false, JSON.stringify([...new Set(m.reads)].sort()) === JSON.stringify(FOUR(P)));
    t.row("…and it names the approvals key", true, m.reads.includes(projectKey(P, "approvals")));
    // 2. A reader that writes: the write log shows it and the snapshot differs.
    const before = snapshot(m);
    m.writes.length = 0;
    const writer: FourKindReader = (kind) => {
      s.setItem(KEYS.view, "touched");
      return readRecord(kind, s);
    };
    await save(writer, "shadcn");
    t.row("a reader that writes: the write log is not empty and the snapshot differs", [true, true], [m.writes.length > 0, snapshot(m) !== before]);
    // 3. A result that copied the retired list, the project id or an approval: the scans fire.
    const good = await save(fourReader(s), "shadcn");
    const leaky = JSON.stringify({ ...good, retired: readRecord("versions", s).value.retired, project: "ZQ7_project", approvals: m.data.get(projectKey(P, "approvals")) });
    t.row("a result that copied the retired list: the retired scan fires", true, leaky.includes("zq7-retired") || leaky.includes('"retired"'));
    t.row("a result that copied an approvals record: the sentinel scan fires", true, (leaky.match(/ZQ7[-_A-Za-z0-9]*/g) ?? []).length > 0);
    // 4. A section with one wrong hash: the reviewer's independent hash check fires.
    if (good.ok) {
      const bent = clone(good.section) as unknown as Json;
      bent.items[0].versions[0].definition.name += " ";
      t.row("a section with an altered definition: the reviewer's hash check fires", false, hashesHold(bent));
      const v = await validateSection(bent, binding("shadcn").contract as Json, packagedReferences());
      t.row("…and the validator refuses that item", true, v.ok && v.refused.length > 0);
    }
    t.write("p4d-negative-controls.txt");
    expect(t.failed).toBe(0);
  });

  it("E: determinism, history in the section, and the save qualifications", async () => {
    const t = new Table("probe 4e: determinism and the section's history fields");
    const P = "prj";
    const m = mem();
    const s = scoped(m, P, "astryx");
    await astryxWorld(s, P);
    const a = await save(fourReader(s), "astryx");
    const b = await save(fourReader(s), "astryx");
    t.row("two saves of the same stored state are byte-identical", JSON.stringify(a), JSON.stringify(b));
    // The same content stored in another order.
    const m2 = mem();
    const s2 = scoped(m2, P, "astryx");
    await astryxWorld(s2, P);
    const v = readRecord("versions", s2).value;
    const d = readRecord("drafts", s2).value;
    put("versions", { approved: [...v.approved].reverse(), retired: [] }, s2);
    put("drafts", { drafts: [...d.drafts].reverse() }, s2);
    put("promotions", { promoted: [...readRecord("promotions", s2).value.promoted].reverse() }, s2);
    put("conversions", { converted: [...readRecord("conversions", s2).value.converted].reverse() }, s2);
    const c = await save(fourReader(s2), "astryx");
    t.row("the same content stored in reverse order saves to the byte-identical section", JSON.stringify(a.ok && a.section), JSON.stringify(c.ok && c.section));
    // History fields.
    const here = packagedReferences().astryx.baseSha256;
    const h1 = await save(fourReader(s), "astryx", historyForSave(here, { file: DIGEST("a1"), previous: [DIGEST("b2")], incomplete: false }));
    t.row("with history: previousBases written, no flag, no qualification", [[DIGEST("b2"), DIGEST("a1")], false, ""], [h1.ok && h1.section.previousBases, h1.ok && "previousBasesIncomplete" in h1.section, qualCodes(h1)]);
    const h2 = await save(fourReader(s), "astryx", historyForSave(here, "unreadable"));
    t.row("with unreadable history: no entries, the flag, and the qualification", [false, true, "history-incomplete"], [h2.ok && "previousBases" in h2.section, h2.ok && h2.section.previousBasesIncomplete, qualCodes(h2)]);
    const h3 = await save(fourReader(s), "astryx", historyForSave(here, null));
    t.row("never restored: neither field", [false, false, ""], [h3.ok && "previousBases" in h3.section, h3.ok && "previousBasesIncomplete" in h3.section, qualCodes(h3)]);
    t.row("history is not covered by any hash: the items are byte-identical across the three", [true, true], [h1.ok && h2.ok && JSON.stringify(h1.section.items) === JSON.stringify(h2.section.items), h2.ok && h3.ok && JSON.stringify(h2.section.items) === JSON.stringify(h3.section.items)]);
    // Both qualifications together.
    s.setItem(KEYS.conversions, "x");
    const both = await save(fourReader(s), "astryx", historyForSave(here, "unreadable"));
    t.row("unreadable conversions and unreadable history: both qualifications, in one result, for A6.3 to disclose", ["saved", "conversions-not-included:malformed,history-incomplete"], [stopCodes(both), qualCodes(both)]);
    t.write("p4e-determinism-and-history-fields.txt");
    expect(t.failed).toBe(0);
  });
});
