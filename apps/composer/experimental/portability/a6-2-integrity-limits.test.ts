/**
 * A6.2 characterizations (CH) of the accepted integrity boundary (A6.2-D1, as the owner qualified it). These tests
 * assert what the two hashes do NOT detect, so that the limitation is stated by the code and not only by the record.
 * No third hash is introduced: the owner chose not to have one.
 *
 * - A whole item removed from a file that still parses is not detected. It may be accidental (a hand edit, a merge,
 *   a tool), not only deliberate.
 * - The section's metadata (its base digest, its history) is covered by no hash: a valid change is accepted and
 *   reported as the copy states it.
 * - Anyone who can edit the file can recompute every hash in it: a deliberate alteration with recomputed hashes is
 *   accepted. The hashes establish that serialized content matches within their coverage, not authenticity, approval,
 *   verified provenance or that the file is complete.
 *
 * SF-1 (the owner's targeted correction): an altered file is accepted only AS ALTERED. A definition the receiving
 * record parser would change (a member it drops, whitespace it trims, a default it supplies, members it reorders) is
 * refused by name, so that every planned definition is what its content hash covers. The focused tests and their
 * positive controls are at the end of this file.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { parseCompositionsSidecar } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { readRecord, writeRecord, type KeyValueStore } from "../workspace/storage";
import type { ReferenceId } from "./contract";
import { packagedReferences, receivingEnv } from "./env";
import { itemHash, portableHash, serialize } from "./hash";
import { planRestore, type PlanEnv, type RestorePlan } from "./plan";
import { buildCompositionsSection } from "./save";
import { ARCHITECTURE_EVIDENCE, astryxPackaged, binding, clone, deleteAccount, envWith, fileWith, memory, preF2, PROJECT_ID, raw, readJson, readText, reader, scoped, textOf, write, writeAstryx, writeShadcn, type Json } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
/** Read when a test runs, so that a stub fails the test rather than skipping its file. */
const env = (): PlanEnv => receivingEnv();

type Planned = Extract<RestorePlan, { ok: true }>;
const SECTION = readJson("./fixtures/shadcn.compositions-section.json");
const file = () => fileWith("shadcn", clone(SECTION));
const item = (f: Json, id = "delete-account") => f.compositions.items.find((i: Json) => i.composition === id);
async function plan(f: Json | string, e: PlanEnv = env()): Promise<Planned> {
  const p = await planRestore(typeof f === "string" ? f : textOf(f), e);
  if (!p.ok) throw new Error(p.error);
  return p;
}
async function rehash(i: Json) {
  for (const v of i.versions) v.contentHash = await portableHash(v.definition);
  i.itemHash = await itemHash(i);
}

describe("A6.2-D1 limitation: whole-item deletion is not detected (it may be accidental)", () => {
  it("an item removed from a file that still parses: one composition fewer, nothing refused, nothing said", async () => {
    const f = file();
    f.compositions.items = f.compositions.items.filter((i: Json) => i.composition !== "guide-steps");
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.report.compositions.map((c) => c.composition)).toEqual(["delete-account"]);
    expect(p.records.promotions).toEqual([]);
  });

  it("every item removed: an empty bound project, accepted", async () => {
    const f = file();
    f.compositions.items = [];
    const p = await plan(f);
    expect([p.report.section, p.binding, p.report.compositions, p.report.refused]).toEqual(["accepted", { reference: "shadcn" }, [], []]);
  });

  it("by contrast, a file cut short does not parse and is refused whole by the shared parser", async () => {
    const text = textOf(file());
    const p = await planRestore(text.slice(0, Math.floor(text.length / 2)), env());
    expect(p.ok).toBe(false);
  });
});

describe("A6.2-D1 limitation: section metadata is covered by no hash", () => {
  it("a different valid base digest is accepted, and reported as the copy states it", async () => {
    const f = file();
    f.compositions.baseSha256 = "992b51b8215792bb71cad38af691bc07a01cacd7a4049e256cd20f11fea01e63";
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.report.release).toMatchObject({ packagedVersion: "different", copy: { baseSha256: f.compositions.baseSha256 } });
  });

  it("history added, changed or its flag added or removed: accepted, reported as recorded in the copy", async () => {
    const f = file();
    f.compositions.previousBases = ["1".repeat(64), "2".repeat(64)];
    f.compositions.previousBasesIncomplete = true;
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.report.release!.copy).toMatchObject({ previousBases: ["1".repeat(64), "2".repeat(64)], previousBasesIncomplete: true });
    delete f.compositions.previousBasesIncomplete;
    expect((await plan(f)).report.release!.copy.previousBasesIncomplete).toBe(false);
  });

  it("the items in another order: accepted; order means nothing", async () => {
    const f = file();
    f.compositions.items.reverse();
    expect((await plan(f)).report.refused).toEqual([]);
  });
});

describe("A6.2-D1 limitation: an unsigned file; anyone who edits it can recompute its hashes", () => {
  it("a definition altered and both hashes recomputed: accepted, planned with the altered content", async () => {
    const f = file();
    item(f).versions[0].definition.summary = "Altered after it was saved.";
    await rehash(item(f));
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.records.versions.find((d) => d.version === 1)!.summary).toBe("Altered after it was saved.");
  });

  it("the draft's number added to finalized and the item hash recomputed: the draft arrives finalized (content final; approval is still this device's)", async () => {
    const f = file();
    item(f).finalized = [1, 2, 3];
    await rehash(item(f));
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.records.versions.filter((d) => d.id === "delete-account").map((d) => [d.version, d.status])).toEqual([[1, "approved"], [2, "approved"], [3, "approved"]]);
    // Nothing in the plan is approval: no record of checks, approvals or authority exists in it.
    expect(Object.keys(p.records).sort()).toEqual(["conversions", "drafts", "promotions", "versions"]);
  });

  it("promotion provenance deliberately removed with the item hash recomputed: accepted, no entry; the gate no longer applies (F24)", async () => {
    const f = file();
    delete item(f, "guide-steps").promotedFrom;
    await rehash(item(f, "guide-steps"));
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.records.promotions).toEqual([]);
    expect(p.report.compositions.find((c) => c.composition === "guide-steps")!.promoted).toBe(false);
  });

  it("the report never says verified, authentic or approved", async () => {
    const p = await plan(file());
    expect(JSON.stringify(p.report)).not.toMatch(/verif|authentic|approv|signed/i);
  });
});

describe("A6.2-D2: what the saver writes is what the record parser holds (kept unchanged from 22996f4)", () => {
  it("a definition the saver writes is a fixed point: planned, it serializes (without status) exactly as the file holds it", async () => {
    const f = file();
    const p = await plan(f);
    for (const d of [...p.records.versions, ...p.records.drafts]) {
      const inFile = f.compositions.items.find((x: Json) => x.composition === d.id).versions.find((v: Json) => v.definition.version === d.version).definition;
      expect(JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k]) => k !== "status")))).toBe(JSON.stringify(inFile));
    }
  });
});

/* ------------------------------------------------------------------ the fixed-point requirement (SF-1) */

/**
 * The owner's fixed-point requirement (A6-DECISIONS.md, A6.2-D4 as qualified for SF-1): a travelling definition must
 * be representable by the receiving record parser without changing its serialized travelling content. After the
 * parser accepts it, the parsed definition without its top-level `status` is serialized with `serialize` (the hash
 * form's own) and compared with what the file's definition serializes to; a difference refuses the whole
 * composition, by name, with `definition-unrepresentable`. The file is not changed and the parser is not changed.
 *
 * Each case below is made from a valid fixture, its hashes recomputed so that they match the altered file: only a
 * hand-made file (or another tool's) can hold one. The candidate reviewed at 22996f4 accepted every one of them and
 * planned the parser's reading, which differs from what the content hash covers (the review's probe 3a; SF-1).
 */
const ASTRYX = readJson("./fixtures/astryx.compositions-section.json");
const fileOf = (reference: ReferenceId) => fileWith(reference, clone(reference === "astryx" ? ASTRYX : SECTION));
const definitionIn = (f: Json, id: string, version: number): Json => item(f, id).versions.find((v: Json) => v.definition.version === version).definition;
/** The travelling form of a planned definition: everything but its top-level `status`, in order. */
const travelling = (d: object): Json => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "status"));
/** An own member named `__proto__`, as JSON.parse makes one (an assignment would set the prototype instead). */
const ownProto = (target: Json, value: unknown = { x: 1 }) => Object.defineProperty(target, "__proto__", { value, enumerable: true, writable: true, configurable: true });
/** The definition's members in another order, every value unchanged. */
const reorder = (o: Json, first: string[]): Json => {
  const out: Json = {};
  for (const k of first) out[k] = o[k];
  for (const k of Object.keys(o)) if (!first.includes(k)) out[k] = o[k];
  return out;
};

/** The record parser alone (composer-core, unchanged), on one definition: its reading, serialized without status. */
function parserReading(definition: Json, status: "approved" | "draft"): string | null {
  const r = parseCompositionsSidecar({ compositionsSidecar: "0.3", status, reference: { name: "t", dspack: "0", version: "0" }, baseSha256: "0".repeat(64), blocks: [], compositions: [{ ...definition, status }] });
  return r.ok ? serialize(travelling(r.sidecar.compositions[0]!)) : null;
}

interface Case {
  name: string;
  reference: ReferenceId;
  composition: string;
  version: number;
  /** Another composition of the same file, unaltered: it must still be planned. */
  unrelated: string;
  alter: (d: Json) => Json | void;
}
const CASES: Case[] = [
  // An own __proto__ member at the top of a free-form record: the parser drops it and everything under it.
  { name: "an own __proto__ at the top of a scenario's data (finalized)", reference: "shadcn", composition: "delete-account", version: 1, unrelated: "guide-steps", alter: (d) => void ownProto(d.scenarios[0].data) },
  { name: "an own __proto__ at the top of a scenario's data (draft)", reference: "shadcn", composition: "delete-account", version: 3, unrelated: "guide-steps", alter: (d) => void ownProto(d.scenarios[0].data) },
  { name: "an own __proto__ at the top of a state's template (finalized)", reference: "shadcn", composition: "delete-account", version: 2, unrelated: "guide-steps", alter: (d) => void ownProto(d.states[0].template) },
  { name: "an own __proto__ at the top of a data spec (draft, A4-authored data)", reference: "astryx", composition: "conversion-review", version: 1, unrelated: "hotel-search", alter: (d) => void ownProto(d.data[0]) },
  { name: "an own __proto__ at the top of a parameter spec (finalized)", reference: "astryx", composition: "hotel-search", version: 1, unrelated: "hotel-results", alter: (d) => void ownProto(d.parameters[0]) },
  { name: "an own __proto__ in an action's payload (finalized)", reference: "astryx", composition: "hotel-results", version: 2, unrelated: "hotel-search", alter: (d) => void ownProto(d.actions[0].payload, "kept") },
  // Surrounding whitespace in the three fields the parser trims.
  { name: "a state's title with surrounding spaces (finalized)", reference: "shadcn", composition: "delete-account", version: 1, unrelated: "guide-steps", alter: (d) => void (d.states[0] = reorder({ ...d.states[0], title: "  Danger zone  " }, ["id", "title"])) },
  { name: "a state's title with surrounding spaces (draft, promoted)", reference: "shadcn", composition: "guide-steps", version: 1, unrelated: "delete-account", alter: (d) => void (d.states[0] = reorder({ ...d.states[0], title: " Steps " }, ["id", "title"])) },
  { name: "a state's description with a trailing newline (finalized)", reference: "shadcn", composition: "delete-account", version: 2, unrelated: "guide-steps", alter: (d) => void (d.states[0] = reorder({ ...d.states[0], description: "Delete the account.\n" }, ["id", "description"])) },
  { name: "a state's description with surrounding spaces (draft)", reference: "shadcn", composition: "delete-account", version: 3, unrelated: "guide-steps", alter: (d) => void (d.states[0] = reorder({ ...d.states[0], description: " Delete the account. " }, ["id", "description"])) },
  { name: "a scenario's title with surrounding tabs (finalized)", reference: "astryx", composition: "hotel-results", version: 2, unrelated: "hotel-search", alter: (d) => void (d.scenarios[0].title = `\t${d.scenarios[0].title}\t`) },
  { name: "a scenario's title with surrounding spaces (draft)", reference: "astryx", composition: "hotel-results", version: 3, unrelated: "hotel-search", alter: (d) => void (d.scenarios[1].title = ` ${d.scenarios[1].title} `) },
  // A defaulted member omitted: the parser supplies it.
  { name: "`inputs` omitted, a defaulted member (finalized)", reference: "shadcn", composition: "delete-account", version: 1, unrelated: "guide-steps", alter: (d) => void delete d.inputs },
  { name: "`parameters`, `data` and `inputs` omitted, defaulted members (draft)", reference: "shadcn", composition: "delete-account", version: 3, unrelated: "guide-steps", alter: (d) => void (delete d.parameters, delete d.data, delete d.inputs) },
  // Strict-object members in another order: the parser rebuilds them in its schema's order.
  { name: "the definition's own members in another order (finalized)", reference: "shadcn", composition: "delete-account", version: 2, unrelated: "guide-steps", alter: (d) => reorder(d, ["summary", "name"]) },
  { name: "a state's members in another order (draft)", reference: "shadcn", composition: "delete-account", version: 3, unrelated: "guide-steps", alter: (d) => void (d.states[0] = reorder(d.states[0], ["template", "guard"])) },
  { name: "an action's members in another order (finalized)", reference: "astryx", composition: "hotel-results", version: 1, unrelated: "hotel-search", alter: (d) => void (d.actions[0] = reorder(d.actions[0], ["states", "node", "name"])) },
];

/** The file with the case applied and every hash of the item recomputed, so that its hashes match what it holds. */
async function altered(c: Case): Promise<Json> {
  const f = fileOf(c.reference);
  const i = item(f, c.composition);
  const v = i.versions.find((x: Json) => x.definition.version === c.version);
  const replaced = c.alter(v.definition);
  if (replaced) v.definition = replaced;
  // Through text and back, as a file is read: the own __proto__ members survive as JSON.parse makes them.
  const rebuilt = JSON.parse(textOf(f));
  await rehash(item(rebuilt, c.composition));
  return rebuilt;
}

describe("SF-1: the owner's fixed-point requirement; a definition the record parser would change is refused by name", () => {
  for (const c of CASES) {
    it(`${c.reference} ${c.composition}@${c.version}: ${c.name}`, async () => {
      const f = await altered(c);
      const inFile = definitionIn(f, c.composition, c.version);
      const finalized = item(f, c.composition).finalized.includes(c.version);
      // The case is real: the file's hashes match what it holds, the parser accepts the definition, and its reading
      // serializes differently from the file's definition.
      expect(item(f, c.composition).versions.find((v: Json) => v.definition.version === c.version).contentHash).toBe(await portableHash(inFile));
      const reading = parserReading(inFile, finalized ? "approved" : "draft");
      expect(reading).not.toBeNull();
      expect(reading).not.toBe(serialize(inFile));

      const p = await plan(f);
      const planned = [...p.records.versions, ...p.records.drafts].filter((d) => d.id === c.composition);
      const observed = {
        refused: p.report.refused.map((r) => ({ code: r.code, composition: "composition" in r ? r.composition : undefined, version: "version" in r ? r.version : undefined })),
        planned: planned.map((d) => `${d.version}: ${serialize(travelling(d)) === serialize(definitionIn(f, c.composition, d.version)) ? "as the file holds it" : "DIFFERENT from what its content hash covers"}`),
        reported: p.report.compositions.some((x) => x.composition === c.composition),
      };
      expect(observed).toEqual({ refused: [{ code: "definition-unrepresentable", composition: c.composition, version: c.version }], planned: [], reported: false });
      // The whole composition is refused, its provenance with it; every other composition is planned.
      expect(p.records.promotions.some((x) => x.composition === c.composition)).toBe(false);
      expect(p.records.conversions.some((x) => x.composition === c.composition)).toBe(false);
      const others = f.compositions.items.filter((x: Json) => x.composition !== c.composition).map((x: Json) => x.composition).sort();
      expect(p.report.compositions.map((x) => x.composition).sort()).toEqual(others);
      expect(others).toContain(c.unrelated);
      // The file is not changed by planning.
      expect(definitionIn(f, c.composition, c.version)).toEqual(inFile);
    });
  }

  it("C12, converted: an own __proto__ in a free-form record (scenario data) is refused by name, not planned without it", async () => {
    const f = file();
    const i = item(f);
    i.versions[0].definition = JSON.parse(JSON.stringify(i.versions[0].definition).replace('"data":{}', '"data":{"__proto__":{"x":1},"kept":"yes"}'));
    await rehash(i);
    expect(textOf(f)).toContain('"__proto__"');
    const p = await plan(f);
    // At 22996f4 this was accepted, nothing refused, and planned as {"kept":"yes"} (the original characterization is
    // preserved in a6-2-evidence/corrections/).
    expect(p.report.refused).toEqual([{ scope: "composition", code: "definition-unrepresentable", position: 0, composition: "delete-account", version: 1 }]);
    expect(p.records.versions.concat(p.records.drafts).filter((d) => d.id === "delete-account")).toEqual([]);
    expect(p.records.conversions).toEqual([]);
    expect(p.report.compositions.map((c) => c.composition)).toEqual(["guide-steps"]);
  });

  it("several compositions altered in one file: each is refused by name; the rest are planned", async () => {
    const f = fileOf("astryx");
    ownProto(definitionIn(f, "hotel-search", 1).parameters[0]);
    const results = definitionIn(f, "hotel-results", 3);
    results.scenarios[0].title = ` ${results.scenarios[0].title}`;
    const rebuilt = JSON.parse(textOf(f));
    await rehash(item(rebuilt, "hotel-search"));
    await rehash(item(rebuilt, "hotel-results"));
    const p = await plan(rebuilt);
    expect(p.report.refused.map((r) => [r.code, "composition" in r ? r.composition : null, "version" in r ? r.version : null])).toEqual([
      ["definition-unrepresentable", "hotel-results", 3],
      ["definition-unrepresentable", "hotel-search", 1],
    ]);
    expect(p.report.compositions.map((c) => c.composition).sort()).toEqual(["conversion-review", "records-table"]);
  });

  it("the order of checks is unchanged: hashes before rules before the parser; a stale hash is still content-hash-mismatch", async () => {
    const f = fileOf("shadcn");
    definitionIn(f, "delete-account", 1).states[0].title = " Danger zone ";
    const p = await plan(JSON.parse(textOf(f)));
    expect(p.report.refused.map((r) => r.code)).toEqual(["content-hash-mismatch"]);
  });
});

/* ------------------------------------------------------------------ positive controls */

/** Every accepted version: its planned definition serializes, without status, to the file's, and hashes to its contentHash. */
async function everyPlannedIsTheFiles(f: Json, p: Planned): Promise<number> {
  let n = 0;
  for (const c of p.report.compositions) {
    for (const v of c.versions) {
      const planned = [...p.records.versions, ...p.records.drafts].find((d) => d.id === c.composition && d.version === v.version)!;
      const inFile = definitionIn(f, c.composition, v.version);
      expect(serialize(travelling(planned)), `${c.composition}@${v.version}`).toBe(serialize(inFile));
      expect(await portableHash(travelling(planned)), `${c.composition}@${v.version}`).toBe(v.contentHash);
      expect(planned.status).toBe(v.finalized ? "approved" : "draft");
      n++;
    }
  }
  return n;
}
const versionCount = (f: Json) => f.compositions.items.reduce((n: number, i: Json) => n + i.versions.length, 0);

describe("SF-1 positive controls: legitimate copies are still accepted, and arrive as the file holds them", () => {
  it("every committed architecture fixture: accepted whole, nothing refused, every version a fixed point", async () => {
    for (const reference of ["astryx", "shadcn"] as const) {
      const text = readText(`${ARCHITECTURE_EVIDENCE}fixtures/${reference}.composerproject.json`);
      const f = JSON.parse(text);
      const p = await planRestore(text, env());
      if (!p.ok) throw new Error(p.error);
      expect([p.report.section, p.report.refused]).toEqual(["accepted", []]);
      expect(await everyPlannedIsTheFiles(f, p)).toBe(versionCount(f));
    }
    const sections = { astryx: 6, shadcn: 4, "empty-bound": 0 } as const;
    for (const [name, n] of Object.entries(sections)) {
      const section = readJson(`${ARCHITECTURE_EVIDENCE}fixtures/${name}.compositions-section.json`);
      const f = fileWith(name === "shadcn" ? "shadcn" : "astryx", section);
      const p = await plan(f);
      expect([p.report.section, p.report.refused]).toEqual(["accepted", []]);
      expect(await everyPlannedIsTheFiles(f, p)).toBe(n);
    }
  });

  it("multiple finalized versions and a draft, A3 conversion provenance and promotion provenance: all planned, as saved", async () => {
    const f = file();
    const p = await plan(f);
    expect(p.report.compositions.map((c) => [c.composition, c.versions.map((v) => `${v.version}${v.finalized ? "f" : "d"}`), c.promoted, c.converted])).toEqual([
      ["delete-account", ["1f", "2f", "3d"], false, true],
      ["guide-steps", ["1d"], true, false],
    ]);
    expect(p.records.conversions).toEqual([item(f).convertedFrom].map((c) => ({ composition: "delete-account", ...c })));
    expect(await everyPlannedIsTheFiles(f, p)).toBe(4);
  });

  it("A4-authored data and examples (members named status, approval and value): planned as the file holds them", async () => {
    const f = fileOf("astryx");
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    const review = p.records.drafts.find((d) => d.id === "conversion-review")!;
    expect(review.scenarios[0]!.data.estimate).toMatchObject({ status: "approved", approval: "pending", value: "42" });
    expect(review.data[0]!.props).toEqual(expect.arrayContaining([expect.objectContaining({ name: "status" }), expect.objectContaining({ name: "approval" }), expect.objectContaining({ name: "value" })]));
    expect(await everyPlannedIsTheFiles(f, p)).toBe(6);
  });

  it("the pre-F2 copy (two versions in one item) under this build, and this build's copy under the pre-F2 loader: accepted, fixed points", async () => {
    const old = await preF2();
    const pre = fileWith("shadcn", readJson("./fixtures/shadcn-pre-f2.compositions-section.json"), { contract: old.contract, profile: old.profile });
    const p = await plan(pre);
    expect([p.report.refused, p.report.release!.packagedVersion]).toEqual([[], "different"]);
    expect(await everyPlannedIsTheFiles(pre, p)).toBe(2);
    const now = file();
    const q = await plan(now, envWith(packagedReferences(), old.binding));
    expect([q.report.refused, q.report.release!.packagedVersion]).toEqual([[], "different"]);
    expect(await everyPlannedIsTheFiles(now, q)).toBe(4);
  });

  it("unopenable but representable: shadcn/ui finalized versions and a draft under an Astryx binding are planned, opens false, as the file holds them", async () => {
    const f = fileWith("astryx", { ...clone(SECTION), reference: "astryx", baseSha256: packagedReferences().astryx.baseSha256, items: [clone(item({ compositions: SECTION }))] });
    delete item(f).convertedFrom;
    await rehash(item(f));
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.report.compositions[0]!.versions.map((v) => [v.version, v.finalized, v.opens])).toEqual([[1, true, false], [2, true, false], [3, false, false]]);
    expect(await everyPlannedIsTheFiles(f, p)).toBe(3);
  });

  it("the empty bound project: accepted, bound, nothing planned, nothing refused", async () => {
    const f = fileWith("astryx", readJson("./fixtures/empty-bound.compositions-section.json"));
    const p = await plan(f);
    expect([p.report.section, p.binding, p.report.compositions, p.report.refused]).toEqual(["accepted", { reference: "astryx" }, [], []]);
  });

  it("respellings the hash form does not see: indentation, escapes and number spellings outside and inside string values; planned the same", async () => {
    const original = textOf(file());
    const baseline = await plan(original);
    const respelled = [
      JSON.stringify(JSON.parse(original)),
      JSON.stringify(JSON.parse(original), null, "\t"),
      original.replace(/"Danger zone"/g, '"\\u0044anger zone"').replace(/"Cancel"/g, '"\\u0043ancel"'),
      original.replace(/"version": (\d+)/g, '"version": $1.0').replace(/"version": (\d+)\.0,/, '"version": $1e0,'),
      original.replace(/"Delete your account\?"/g, '"Delete your account\\u003f"').replace(/"\/"/g, '"\\/"'),
    ];
    for (const text of respelled) {
      expect(text).not.toBe(original);
      const p = await plan(text);
      expect(p.report.refused).toEqual([]);
      expect(JSON.stringify(p.records)).toBe(JSON.stringify(baseline.records));
      expect(await everyPlannedIsTheFiles(JSON.parse(text), p)).toBe(4);
    }
  });

  it("designer-authored members the parser keeps (hand-made, hashes recomputed): accepted, as the file holds them", async () => {
    const f = fileOf("astryx");
    const d = definitionIn(f, "hotel-results", 3);
    // A __proto__ member below the top of a free-form record, which the parser keeps.
    ownProto(d.scenarios[0].data.hotels[0], { note: "kept" });
    ownProto((d.states[0].template.children ??= [])[0] ?? d.states[0].template, { kept: true });
    // Integer-like keys, negative zero, a respelled number, a lone surrogate, NFD text, nested arrays, null and booleans.
    Object.assign(d.scenarios[1].data, { "10": "ten", "2": "two", zero: -0, quarter: 2.5e1, lone: "\ud800", nfd: "é", nested: [[1, [2, null]], true, false] });
    // Free-form members in another order.
    d.scenarios[2].data = reorder(d.scenarios[2].data, ["hotels", "nights"]);
    // The two fields beside the trimmed ones that the parser does not trim.
    d.name = "  Hotel results (wider)  ";
    d.summary = ` ${d.summary} `;
    const rebuilt = JSON.parse(textOf(f));
    await rehash(item(rebuilt, "hotel-results"));
    expect(JSON.stringify(definitionIn(rebuilt, "hotel-results", 3))).toContain('"__proto__"');
    const p = await plan(rebuilt);
    expect(p.report.refused).toEqual([]);
    expect(await everyPlannedIsTheFiles(rebuilt, p)).toBe(6);
  });

  it("titles and descriptions with no surrounding whitespace, a defaulted member present as its default: accepted", async () => {
    const f = fileOf("shadcn");
    const d = definitionIn(f, "delete-account", 3);
    d.states[0] = reorder({ ...d.states[0], title: "Danger zone", description: "Delete the account, with care." }, ["id", "title", "description"]);
    d.scenarios[0].title = "Inner  spaces\tkept";
    const rebuilt = JSON.parse(textOf(f));
    await rehash(item(rebuilt));
    const p = await plan(rebuilt);
    expect(p.report.refused).toEqual([]);
    expect(await everyPlannedIsTheFiles(rebuilt, p)).toBe(4);
  });
});

describe("SF-1 positive controls: what the saver writes, beyond the fixtures, its own validator and the planner accept", () => {
  const NONE = { previousBases: [] as string[], incomplete: false };
  async function savedFile(reference: ReferenceId, fill: (store: KeyValueStore) => Promise<void> | void): Promise<Json> {
    const store = scoped(memory(), PROJECT_ID[reference], reference);
    await fill(store);
    const r = await buildCompositionsSection({ reference, baseSha256: binding(reference).baseSha256, history: NONE, read: reader(store), packaged: packagedReferences(), vocabulary: binding(reference).contract as Json });
    if (!r.ok) throw new Error(`stopped: ${JSON.stringify(r.stops)}`);
    // The saver's last step is its own strict validator: a section it returns passed it.
    return fileWith(reference, JSON.parse(JSON.stringify(r.section)));
  }

  it("both packaged systems' stored projects, saved again: every definition a fixed point", async () => {
    for (const [reference, fill, n] of [["astryx", writeAstryx, 6], ["shadcn", writeShadcn, 4]] as const) {
      const f = await savedFile(reference, fill);
      const p = await plan(f);
      expect(p.report.refused).toEqual([]);
      expect(await everyPlannedIsTheFiles(f, p)).toBe(n);
    }
  });

  it("stored definitions with titles, descriptions, nested __proto__, text escapes and numbers, and an unopenable one: saved, accepted, fixed points", async () => {
    const f = await savedFile("astryx", (store) => {
      const search = astryxPackaged("hotel-search", 1);
      search.states[0] = { ...search.states[0], title: "Search", description: "Find a hotel for the nights you need." };
      const results = astryxPackaged("hotel-results", 1);
      results.scenarios[0].title = "Three \"quoted\" hotels — Ünïcödé ";
      // Written through the workspace's own validator; JSON.parse gives an own __proto__ below a record's top.
      results.scenarios[1].data = JSON.parse('{"destination":"Lisbon","nights":2.5e0,"hotels":[{"__proto__":{"stars":5},"id":"h-1","10":"ten"}],"zero":-0}');
      write("versions", { approved: [{ ...search, status: "approved" }, { ...results, status: "approved" }, deleteAccount(1, "approved")], retired: [] }, store);
      write("drafts", { drafts: [{ ...astryxPackaged("hotel-results", 2), version: 2, status: "draft" }, deleteAccount(2, "draft")] }, store);
    });
    expect(textOf(f)).toContain('"__proto__"');
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.report.compositions.find((c) => c.composition === "delete-account")!.versions.map((v) => v.opens)).toEqual([false, false]);
    expect(await everyPlannedIsTheFiles(f, p)).toBe(5);
  });

  it("stored text in another form (members reordered, defaults omitted, trimmed fields padded, a top-level __proto__): the reader's reading is saved, and is a fixed point", async () => {
    const f = await savedFile("shadcn", (store) => {
      const v1 = deleteAccount(1, "approved");
      const odd = { summary: v1.summary, status: "approved", name: v1.name, version: 1, id: "delete-account", actions: v1.actions, scenarios: [{ expect: "ok", data: JSON.parse('{"__proto__":{"x":1},"kept":"yes"}'), id: "example", title: "  Example  " }], states: [{ template: v1.states[0].template, guard: v1.states[0].guard, purpose: v1.states[0].purpose, id: "start", title: " Danger zone ", description: "Delete the account.\n" }] };
      raw(store, "versions", { approved: [odd], retired: [] });
      expect(readRecord("versions", store).status).toBe("ok");
    });
    const d = definitionIn(f, "delete-account", 1);
    expect([Object.keys(d)[0], d.states[0].title, d.states[0].description, d.scenarios[0].title, d.scenarios[0].data, d.inputs]).toEqual(["id", "Danger zone", "Delete the account.", "Example", { kept: "yes" }, []]);
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(await everyPlannedIsTheFiles(f, p)).toBe(1);
  });

  it("the planned records pass the workspace's own record validators and read back unchanged", async () => {
    const f = await savedFile("shadcn", writeShadcn);
    const p = await plan(f);
    const target = scoped(memory(), "new-project", "shadcn");
    expect(writeRecord("versions", { approved: p.records.versions, retired: [] }, target).ok).toBe(true);
    expect(writeRecord("drafts", { drafts: p.records.drafts }, target).ok).toBe(true);
    const back = [...readRecord("versions", target).value.approved, ...readRecord("drafts", target).value.drafts];
    expect(JSON.stringify(back)).toBe(JSON.stringify([...p.records.versions, ...p.records.drafts]));
  });
});
