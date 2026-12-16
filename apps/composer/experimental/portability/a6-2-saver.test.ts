/**
 * A6.2, step 4 (F2, F3, F4, F14, F16, F17, F18, F25 to F29; A6.2-D5): the saver over the project's four stored
 * records, read through the workspace's own `readRecord`, with its last self-check. Written to fail first.
 *
 * Every record is written through the workspace's own validators into stores in memory (test-world.ts), except the
 * states older builds and other tabs leave behind, which are written as stored text.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { KEYS, NAMESPACE, readRecord, type KeyValueStore } from "../workspace/storage";
import type { PackagedReferences, ReferenceId } from "./contract";
import { packagedReferences } from "./env";
import { buildCompositionsSection, type SaveInput, type SaveResult } from "./save";
import { validateSection } from "./validate";
import { astryxPackaged, binding, BROWSER_GLOBALS, clone, deleteAccount, fourKeys, memory, PROJECT_ID, plantSentinels, raw, readJson, reader, scoped, SENTINEL, withGlobalSpies, write, writeAstryx, writeShadcn, type Json, type Memory } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
/** Read when a test runs, so that a stub fails the test rather than skipping its file. */
const packaged = (): PackagedReferences => packagedReferences();

const NONE = { previousBases: [] as string[], incomplete: false };
function save(store: KeyValueStore | null, reference: ReferenceId, over: Partial<SaveInput> = {}): Promise<SaveResult> {
  return buildCompositionsSection({ reference, baseSha256: binding(reference).baseSha256, history: NONE, read: reader(store), packaged: packaged(), vocabulary: binding(reference).contract as Json, ...over });
}
async function saved(store: KeyValueStore | null, reference: ReferenceId, over: Partial<SaveInput> = {}) {
  const r = await save(store, reference, over);
  if (!r.ok) throw new Error(`stopped: ${JSON.stringify(r.stops)}`);
  return r;
}
async function stops(store: KeyValueStore | null, reference: ReferenceId = "astryx") {
  const r = await save(store, reference);
  if (r.ok) throw new Error("saved");
  return r.stops;
}
const fresh = (id: string, reference: ReferenceId = "astryx") => {
  const base = memory();
  return { base, store: scoped(base, id, reference) };
};
const search = () => ({ ...astryxPackaged("hotel-search", 1), status: "approved" }) as Json;
const without = (d: Json) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "status"));
const snapshot = (base: Memory) => new Map(base.data);

describe("A6.2 F2: both packaged design systems save, and the section is the committed one", () => {
  for (const reference of ["astryx", "shadcn"] as const) {
    it(`${reference}: the saved section equals fixtures/${reference}.compositions-section.json`, async () => {
      const { store } = fresh(PROJECT_ID[reference], reference);
      await (reference === "astryx" ? writeAstryx : writeShadcn)(store);
      const r = await saved(store, reference);
      expect(r.section).toEqual(readJson(`./fixtures/${reference}.compositions-section.json`));
      expect(r.qualifications).toEqual([]);
      expect(r.notes).toEqual([]);
    });
  }

  it("the counts the result carries, so A6.3 can show how many compositions it wrote", async () => {
    const { store } = fresh(PROJECT_ID.astryx);
    await writeAstryx(store);
    expect((await saved(store, "astryx")).counts).toEqual({ compositions: 4, versions: 6, finalized: 3, drafts: 3, promoted: 1, converted: 1 });
  });

  it("an empty bound project: items [] and the other required fields", async () => {
    const r = await saved(fresh("proj-empty").store, "astryx");
    expect(r.section).toEqual(readJson("./fixtures/empty-bound.compositions-section.json"));
    expect(r.counts.compositions).toBe(0);
  });
});

describe("A6.2 F3, F4, F14, F18: what travels", () => {
  /** Saved once, when the first test asks, so that a stub fails each test rather than skipping them. */
  let once: Promise<{ section: Json; stored: { approved: Json[]; drafts: Json[] } }> | undefined;
  const world = () =>
    (once ??= (async () => {
      const { store } = fresh(PROJECT_ID.astryx);
      await writeAstryx(store);
      const stored = { approved: readRecord("versions", store).value.approved as unknown as Json[], drafts: readRecord("drafts", store).value.drafts as unknown as Json[] };
      return { stored, section: (await saved(store, "astryx")).section as unknown as Json };
    })());

  it("F3: several finalized versions and one draft; finalized lists exactly the finalized numbers", async () => {
    const { section } = await world();
    const hr = section.items.find((i: Json) => i.composition === "hotel-results");
    expect(hr.versions.map((v: Json) => v.definition.version)).toEqual([1, 2, 3]);
    expect(hr.finalized).toEqual([1, 2]);
  });

  it("F4: no travelling definition has a top-level status; no level has a key outside the schema", async () => {
    const { section } = await world();
    expect(Object.keys(section)).toEqual(["reference", "baseSha256", "hashForm", "items"]);
    for (const item of section.items) {
      expect(Object.keys(item).every((k) => ["composition", "versions", "finalized", "promotedFrom", "convertedFrom", "itemHash"].includes(k))).toBe(true);
      for (const v of item.versions) {
        expect(Object.keys(v)).toEqual(["definition", "contentHash"]);
        expect(v.definition).not.toHaveProperty("status");
      }
      if (item.promotedFrom) expect(Object.keys(item.promotedFrom).every((k) => ["block", "version", "reference", "source"].includes(k))).toBe(true);
      if (item.convertedFrom) expect(Object.keys(item.convertedFrom).every((k) => ["screen", "at", "surface", "source"].includes(k))).toBe(true);
    }
  });

  it("F14: each travelling definition is the stored definition exactly, without its top-level status", async () => {
    const { section, stored } = await world();
    for (const d of [...stored.approved, ...stored.drafts]) {
      const travelled = section.items.find((i: Json) => i.composition === d.id).versions.find((v: Json) => v.definition.version === d.version).definition;
      expect(JSON.stringify(travelled)).toBe(JSON.stringify(without(d)));
    }
  });

  it("F18: designer fields named status, approval and value, and example data saying \"approved\", travel and are not refused", async () => {
    const { section } = await world();
    const text = JSON.stringify(section);
    for (const s of ['"name":"status"', '"name":"approval"', '"name":"value"', '"status":"approved","approval":"pending","value":"42"']) expect(text).toContain(s);
    const r = await validateSection(section, binding("astryx").contract as Json, packaged());
    expect(r.ok && r.refused).toEqual([]);
  });

  it("F13: conversion provenance travels without a project id; promotion provenance field by field", async () => {
    const { section } = await world();
    const cr = section.items.find((i: Json) => i.composition === "conversion-review");
    expect(cr.convertedFrom).toEqual({ screen: { id: "ex.review", name: "Review the conversion" }, at: "2026-12-14T10:02:11.000Z", surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } });
    expect(JSON.stringify(section)).not.toContain(PROJECT_ID.astryx);
    const rt = section.items.find((i: Json) => i.composition === "records-table");
    expect(rt.promotedFrom).toEqual({ block: "records-table", version: 1, reference: "Astryx" });
  });

  it("items are written by id, versions and finalized ascending", async () => {
    const { section } = await world();
    expect(section.items.map((i: Json) => i.composition)).toEqual(["conversion-review", "hotel-results", "hotel-search", "records-table"]);
  });
});

describe("A6.2 F16, F17, F28: the saver reads four records and nothing else (structural privacy)", () => {
  async function plantedProject(reference: ReferenceId) {
    const { base, store } = fresh(PROJECT_ID[reference], reference);
    await (reference === "astryx" ? writeAstryx : writeShadcn)(store);
    plantSentinels(base, PROJECT_ID[reference], reference);
    base.reads.splice(0);
    base.writes.splice(0);
    return { base, store };
  }

  for (const reference of ["astryx", "shadcn"] as const)
    it(`F16 (${reference}): with every forbidden record present, the keys read are exactly the project's four, each once`, async () => {
      const { base, store } = await plantedProject(reference);
      await saved(store, reference);
      expect([...base.reads].sort()).toEqual(fourKeys(PROJECT_ID[reference]).sort());
    });

  it("F16 negative control: a reader that also opens the approvals record is caught by the same check", async () => {
    const { base, store } = await plantedProject("astryx");
    const leaky = (kind: "versions" | "drafts" | "promotions" | "conversions") => (readRecord("approvals", store), readRecord(kind, store));
    await save(store, "astryx", { read: leaky });
    const outside = base.reads.filter((k) => !fourKeys(PROJECT_ID.astryx).includes(k));
    expect(outside).toEqual(Array(4).fill(`${NAMESPACE}project.${PROJECT_ID.astryx}.approvals`));
  });

  for (const reference of ["astryx", "shadcn"] as const)
    it(`F17 (${reference}): no sentinel from any forbidden record, and no project id, is in the section`, async () => {
      const { store } = await plantedProject(reference);
      const text = JSON.stringify((await saved(store, reference)).section);
      for (const s of [...Object.values(SENTINEL), PROJECT_ID.astryx, PROJECT_ID.shadcn, "proj-other", "withdrawn", "compositionSha256", "toolchainSha256", "pins", "retired"]) expect(text, s).not.toContain(s);
    });

  it("F17 negative control: the same search finds a sentinel that a leaky saver would have copied", async () => {
    const { store } = await plantedProject("astryx");
    const r = await saved(store, "astryx");
    const leaked = JSON.stringify({ ...r.section, retired: readRecord("versions", store).value.retired });
    expect(leaked).toContain(SENTINEL.retired);
  });

  it("F28: a finalized version whose approval was withdrawn is saved as finalized; the authorization record is never read", async () => {
    const { base, store } = fresh("withdrawn");
    write("versions", { approved: [search()], retired: [] }, store);
    write("authorization", { withdrawn: [{ composition: "hotel-search", version: 1, compositionSha256: SENTINEL.withdrawal, origin: "device" }] }, store);
    base.reads.splice(0);
    const r = await saved(store, "astryx");
    expect(r.section.items.map((i) => [i.composition, i.finalized])).toEqual([["hotel-search", [1]]]);
    expect(base.reads.some((k) => k.endsWith(".authorization"))).toBe(false);
    expect(JSON.stringify(r.section)).not.toContain(SENTINEL.withdrawal);
  });

  it("the saver writes nothing and touches no browser storage, database or network", async () => {
    const { base, store } = await plantedProject("astryx");
    const before = snapshot(base);
    const { touched } = await withGlobalSpies(BROWSER_GLOBALS, () => saved(store, "astryx"));
    expect(touched).toEqual([]);
    expect(base.writes).toEqual([]);
    expect(snapshot(base)).toEqual(before);
  });
});

describe("A6.2 F25: definitions this build cannot open are saved like any other", () => {
  it("a shadcn/ui finalized version and draft stored in an Astryx project are saved, with the openable one beside them", async () => {
    const { store } = fresh("unopenable");
    write("versions", { approved: [search(), deleteAccount(1, "approved")], retired: [] }, store);
    write("drafts", { drafts: [deleteAccount(2, "draft")] }, store);
    const r = await saved(store, "astryx");
    expect(r.section.items.map((i) => [i.composition, i.versions.map((v) => v.definition.version), i.finalized])).toEqual([["delete-account", [1, 2], [1]], ["hotel-search", [1], [1]]]);
    expect(r.notes).toEqual([]);
  });
});

describe("A6.2 F26: duplicates and conflicts; the stored records are never changed", () => {
  it("identical historical duplicates are written once, with a note", async () => {
    const { base, store } = fresh("dup-identical");
    raw(store, "versions", { approved: [search(), search()], retired: [] });
    expect(readRecord("versions", store).status).toBe("ok");
    const before = snapshot(base);
    const r = await saved(store, "astryx");
    expect(r.section.items.map((i) => i.versions.length)).toEqual([1]);
    expect(r.notes).toEqual([{ code: "identical-duplicate", record: "versions", composition: "hotel-search", version: 1 }]);
    expect(snapshot(base)).toEqual(before);
    expect(JSON.parse(store.getItem(KEYS.versions)!).data.approved).toHaveLength(2);
  });

  it("identical duplicate drafts are written once, with a note", async () => {
    const { store } = fresh("dup-drafts");
    const draft = { ...search(), version: 2, status: "draft" };
    write("versions", { approved: [search()], retired: [] }, store);
    raw(store, "drafts", { drafts: [draft, clone(draft)] });
    const r = await saved(store, "astryx");
    expect(r.notes).toEqual([{ code: "identical-duplicate", record: "drafts", composition: "hotel-search", version: 2 }]);
    expect(r.section.items[0]!.versions.map((v) => v.definition.version)).toEqual([1, 2]);
  });

  it("a draft copy an approval left behind (the same content) is written as the finalized version, with a note", async () => {
    const { store } = fresh("leftover");
    write("versions", { approved: [search()], retired: [] }, store);
    write("drafts", { drafts: [{ ...search(), status: "draft" }] }, store);
    const r = await saved(store, "astryx");
    expect(r.section.items.map((i) => [i.versions.length, i.finalized])).toEqual([[1, [1]]]);
    expect(r.notes).toEqual([{ code: "leftover-draft-copy", composition: "hotel-search", version: 1 }]);
  });

  it("differing definitions under one key stop the save, naming the composition and version; no winner is chosen", async () => {
    const two = fresh("conflict");
    raw(two.store, "versions", { approved: [search(), { ...search(), name: "Hotel search (other)" }], retired: [] });
    expect(await stops(two.store)).toEqual([{ code: "conflicting-definitions", composition: "hotel-search", version: 1 }]);
    const draft = fresh("conflict-draft");
    write("versions", { approved: [search()], retired: [] }, draft.store);
    write("drafts", { drafts: [{ ...search(), status: "draft", name: "Hotel search (edited elsewhere)" }] }, draft.store);
    expect(await stops(draft.store)).toEqual([{ code: "conflicting-definitions", composition: "hotel-search", version: 1 }]);
    const drafts = fresh("conflict-drafts");
    raw(drafts.store, "drafts", { drafts: [{ ...search(), status: "draft" }, { ...search(), status: "draft", name: "Other" }] });
    expect(await stops(drafts.store)).toEqual([{ code: "conflicting-definitions", composition: "hotel-search", version: 1 }]);
  });

  it("broken version rules stop the save: a draft below a finalized version; two drafts", async () => {
    const below = fresh("rules-below");
    write("versions", { approved: [{ ...search(), version: 2 }], retired: [] }, below.store);
    write("drafts", { drafts: [{ ...search(), status: "draft", version: 1, name: "older draft" }] }, below.store);
    expect(await stops(below.store)).toEqual([{ code: "version-rules", composition: "hotel-search", rule: "draft-not-highest" }]);
    const two = fresh("rules-two");
    write("versions", { approved: [search()], retired: [] }, two.store);
    write("drafts", { drafts: [{ ...search(), status: "draft", version: 3 }, { ...search(), status: "draft", version: 4 }] }, two.store);
    expect(await stops(two.store)).toEqual([{ code: "version-rules", composition: "hotel-search", rule: "more-than-one-draft" }]);
  });

  it("no save, stopped or not, changes a stored record", async () => {
    for (const setup of [
      (s: KeyValueStore) => raw(s, "versions", { approved: [search(), search()], retired: [] }),
      (s: KeyValueStore) => raw(s, "versions", { approved: [search(), { ...search(), name: "Other" }], retired: [] }),
      (s: KeyValueStore) => s.setItem(KEYS.promotions, "{not json"),
      (s: KeyValueStore) => s.setItem(KEYS.conversions, "{not json"),
    ]) {
      const { base, store } = fresh("unchanged");
      write("versions", { approved: [search()], retired: [] }, store);
      setup(store);
      const before = snapshot(base);
      base.writes.splice(0);
      await save(store, "astryx");
      expect(base.writes).toEqual([]);
      expect(snapshot(base)).toEqual(before);
    }
  });
});

describe("A6.2 F27: unreadable records", () => {
  const envelope = (kind: string, version: number, data: unknown) => JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version, data });
  const cases: Array<[string, "versions" | "drafts" | "promotions", string, string]> = [
    ["versions not JSON", "versions", "{oops", "malformed"],
    ["versions of another envelope version", "versions", envelope("versions", 2, {}), "incompatible"],
    ["drafts not JSON", "drafts", "{oops", "malformed"],
    ["drafts holding a definition this build's parser refuses", "drafts", envelope("drafts", 1, { drafts: [{ ...search(), status: "draft", audience: ["agents"] }] }), "malformed"],
    ["promotions not JSON", "promotions", "{oops", "malformed"],
    ["promotions of another envelope version", "promotions", envelope("promotions", 2, { promoted: [] }), "incompatible"],
  ];
  for (const [label, kind, text, status] of cases)
    it(`${label} (reads ${status}): the save stops, naming the record`, async () => {
      const { store } = fresh("unreadable");
      if (kind !== "versions") write("versions", { approved: [search()], retired: [] }, store);
      store.setItem(KEYS[kind], text);
      expect(readRecord(kind, store).status).toBe(status);
      expect(await stops(store)).toEqual([kind === "promotions" ? { code: "promotions-unreadable", status } : { code: "content-unreadable", record: kind, status }]);
    });

  it("storage that cannot be read at all: every authored record named", async () => {
    expect(await stops(null)).toEqual([
      { code: "content-unreadable", record: "versions", status: "unavailable" },
      { code: "content-unreadable", record: "drafts", status: "unavailable" },
      { code: "promotions-unreadable", status: "unavailable" },
    ]);
    const throwing = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect((await stops(throwing)).map((s) => s.code)).toEqual(["content-unreadable", "content-unreadable", "promotions-unreadable"]);
  });

  for (const [label, text] of [
    ["not JSON", "{oops"],
    ["naming another project", envelope("conversions", 1, { converted: [{ composition: "hotel-search", screen: { id: "x", name: "X" }, project: "someone-else", at: "2026-12-14T10:02:11.000Z", surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } }] })],
    ["of another envelope version", envelope("conversions", 2, { converted: [] })],
  ] as const)
    it(`conversions ${label}: a qualified save, without conversion provenance, the qualification stated`, async () => {
      const { store } = fresh("conv");
      write("versions", { approved: [search()], retired: [] }, store);
      store.setItem(KEYS.conversions, text);
      const status = readRecord("conversions", store).status;
      expect(status === "malformed" || status === "incompatible").toBe(true);
      const r = await saved(store, "astryx");
      expect(r.qualifications).toEqual([{ code: "conversions-not-included", status }]);
      expect(r.section.items.every((i) => !("convertedFrom" in i))).toBe(true);
    });

  it("missing promotions and conversions records: no entries, nothing noted", async () => {
    const { store } = fresh("missing");
    write("versions", { approved: [search()], retired: [] }, store);
    const r = await saved(store, "astryx");
    expect([r.qualifications, r.notes, r.counts.promoted, r.counts.converted]).toEqual([[], [], 0, 0]);
  });

  it("a promotion or conversion entry whose composition is not stored is left out, with a note", async () => {
    const { store } = fresh("orphans");
    write("versions", { approved: [search()], retired: [] }, store);
    write("promotions", { promoted: [{ composition: "gone", block: "records-table", version: 1, reference: "Astryx" }] }, store);
    write("conversions", { converted: [{ composition: "also-gone", screen: { id: "x", name: "X" }, project: "orphans", at: "2026-12-14T10:02:11.000Z", surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } }] }, store);
    const r = await saved(store, "astryx");
    expect(r.notes).toEqual([
      { code: "provenance-without-composition", record: "promotions", composition: "gone" },
      { code: "provenance-without-composition", record: "conversions", composition: "also-gone" },
    ]);
    expect(JSON.stringify(r.section)).not.toContain("gone");
  });
});

describe("A6.2-D2 and D5: content that cannot be faithfully written stops the save", () => {
  it("a stored definition holding 1e400 (an infinity once read): content-unrepresentable, naming it", async () => {
    const { store } = fresh("overflow");
    store.setItem(KEYS.versions, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [search()], retired: [] } }).replace(/"data":\{\}/, '"data":{"rooms":1e400}'));
    const record = readRecord("versions", store);
    expect(record.status).toBe("ok");
    expect(JSON.stringify(record.value)).toContain("null");
    expect(await stops(store)).toEqual([{ code: "content-unrepresentable", composition: "hotel-search", version: 1 }]);
  });

  it("a stored version number beyond 2^53 (the record parser accepts it): content-unrepresentable", async () => {
    const { store } = fresh("unsafe");
    store.setItem(KEYS.versions, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [search()], retired: [] } }).replace('"version":1,"status"', '"version":9007199254740993,"status"'));
    expect(readRecord("versions", store).status).toBe("ok");
    expect(await stops(store)).toEqual([{ code: "content-unrepresentable", composition: "hotel-search", version: 2 ** 53 }]);
  });

  it("a stored promotion the format cannot hold (a version beyond 2^53; another design system): promotion-unrepresentable", async () => {
    for (const entry of [{ composition: "hotel-search", block: "records-table", version: 2 ** 53 + 2, reference: "Astryx" }, { composition: "hotel-search", block: "guide-steps", version: 1, reference: "shadcn/ui" }]) {
      const { store } = fresh("promotion");
      write("versions", { approved: [search()], retired: [] }, store);
      write("promotions", { promoted: [entry] }, store);
      expect(await stops(store)).toEqual([{ code: "promotion-unrepresentable", composition: "hotel-search" }]);
    }
  });
});

describe("A6.2 F29, A6.2-D6: the last self-check, and history in the section", () => {
  it("every section the saver returns passes the strict validator, with the vocabulary it was given", async () => {
    for (const reference of ["astryx", "shadcn"] as const) {
      const { store } = fresh(PROJECT_ID[reference], reference);
      await (reference === "astryx" ? writeAstryx : writeShadcn)(store);
      const r = await saved(store, reference, { history: { previousBases: ["9".repeat(64)], incomplete: true } });
      const v = await validateSection(r.section, binding(reference).contract as Json, packaged());
      expect(v.ok && v.refused).toEqual([]);
    }
  });

  it("a saver made to write a section its validator refuses stops: another system's vocabulary, a malformed history, a malformed digest", async () => {
    const { store } = fresh(PROJECT_ID.shadcn, "shadcn");
    await writeShadcn(store);
    const code = async (over: Partial<SaveInput>) => {
      const r = await save(store, "shadcn", over);
      return r.ok ? "saved" : r.stops.map((s) => (s.code === "self-check" ? `self-check: ${s.refused.map((x) => x.code).join(",")}` : s.code)).join(";");
    };
    expect(await code({ vocabulary: binding("astryx").contract as Json })).toBe("self-check: vocabulary-other-system");
    expect(await code({ history: { previousBases: ["not a digest"], incomplete: false } })).toBe("self-check: history-malformed");
    expect(await code({ baseSha256: "17F6" })).toBe("self-check: base-malformed");
  });

  it("history: previousBases written when there are any, the flag only when set, with a qualification", async () => {
    const { store } = fresh("history");
    write("versions", { approved: [search()], retired: [] }, store);
    const plain = await saved(store, "astryx");
    expect(plain.section).not.toHaveProperty("previousBases");
    expect(plain.section).not.toHaveProperty("previousBasesIncomplete");
    const h = await saved(store, "astryx", { history: { previousBases: ["1".repeat(64), "2".repeat(64)], incomplete: true } });
    expect([h.section.previousBases, h.section.previousBasesIncomplete]).toEqual([["1".repeat(64), "2".repeat(64)], true]);
    expect(Object.keys(h.section)).toEqual(["reference", "baseSha256", "previousBases", "previousBasesIncomplete", "hashForm", "items"]);
    expect(h.qualifications).toEqual([{ code: "history-incomplete" }]);
    const unreadable = await saved(store, "astryx", { history: { previousBases: [], incomplete: true } });
    expect(unreadable.section).not.toHaveProperty("previousBases");
    expect(unreadable.section.previousBasesIncomplete).toBe(true);
  });
});
