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
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { receivingEnv } from "./env";
import { itemHash, portableHash } from "./hash";
import { planRestore, type PlanEnv, type RestorePlan } from "./plan";
import { clone, fileWith, readJson, textOf, type Json } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
/** Read when a test runs, so that a stub fails the test rather than skipping its file. */
const env = (): PlanEnv => receivingEnv();

type Planned = Extract<RestorePlan, { ok: true }>;
const SECTION = readJson("./fixtures/shadcn.compositions-section.json");
const file = () => fileWith("shadcn", clone(SECTION));
const item = (f: Json, id = "delete-account") => f.compositions.items.find((i: Json) => i.composition === id);
async function plan(f: Json): Promise<Planned> {
  const p = await planRestore(textOf(f), env());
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

describe("A6.2-D2: what is planned is the record parser's reading, as storage would hold it", () => {
  it("an own __proto__ member in a free-form record (only a hand-made file, hashes recomputed, can hold one) is covered by the hash and dropped by the parser, as storage drops it", async () => {
    const f = file();
    const i = item(f);
    i.versions[0].definition = JSON.parse(JSON.stringify(i.versions[0].definition).replace('"data":{}', '"data":{"__proto__":{"x":1},"kept":"yes"}'));
    await rehash(i);
    expect(textOf(f)).toContain('"__proto__"');
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    const planned = p.records.versions.find((d) => d.id === "delete-account" && d.version === 1)!;
    expect(JSON.stringify(planned.scenarios[0]!.data)).toBe('{"kept":"yes"}');
  });

  it("a definition the saver writes is a fixed point: planned, it serializes (without status) exactly as the file holds it", async () => {
    const f = file();
    const p = await plan(f);
    for (const d of [...p.records.versions, ...p.records.drafts]) {
      const inFile = f.compositions.items.find((x: Json) => x.composition === d.id).versions.find((v: Json) => v.definition.version === d.version).definition;
      expect(JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k]) => k !== "status")))).toBe(JSON.stringify(inFile));
    }
  });
});
