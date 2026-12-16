/**
 * A6.2, step 2 (F7, F8, F9, F19, F23; A6.2-D1, A6.2-D4): the strict validator and its closed code list, over the
 * committed shadcn/ui section changed one way at a time. Written to fail first.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { COMPOSITION_CODES, CONVERSION_CODES, SECTION_CODES, type PackagedReferences, type Refusal } from "./contract";
import { packagedReferences } from "./env";
import { itemHash, portableHash } from "./hash";
import { validateSection, type SectionValidation } from "./validate";
import { binding, clone, readJson, type Json } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const SHADCN = readJson("./fixtures/shadcn.compositions-section.json");
/** Read when a test runs, so that a stub fails the test rather than skipping its file. */
const packaged = (): PackagedReferences => packagedReferences();
const vocabulary = binding("shadcn").contract as Json;
const section = () => clone(SHADCN) as Json;
const item = (s: Json, id = "delete-account") => s.items.find((i: Json) => i.composition === id);
async function rehash(i: Json) {
  for (const v of i.versions) v.contentHash = await portableHash(v.definition);
  i.itemHash = await itemHash(i);
}
const validate = (s: unknown, vocab: Json = vocabulary): Promise<SectionValidation> => validateSection(s, vocab, packaged());
async function sectionCode(s: unknown, vocab?: Json) {
  const r = await validate(s, vocab);
  return r.ok ? null : r.refused[0].code;
}
async function refused(s: Json): Promise<Refusal[]> {
  const r = await validate(s);
  if (!r.ok) throw new Error(`section refused: ${r.refused[0].code}`);
  return r.refused;
}
const deepFreeze = <T,>(v: T): T => {
  if (v && typeof v === "object") {
    for (const k of Object.keys(v)) deepFreeze((v as Json)[k]);
    Object.freeze(v);
  }
  return v;
};

describe("A6.2: the closed code list", () => {
  it("ten section codes, the 22 composition codes of section 8.2 and one more, one conversion code", () => {
    expect(SECTION_CODES).toHaveLength(10);
    expect(COMPOSITION_CODES).toHaveLength(23);
    expect(COMPOSITION_CODES).toContain("number-not-representable");
    expect(CONVERSION_CODES).toEqual(["conversion-malformed"]);
  });
});

describe("A6.2 F7: section-level refusals (A6.2-D4, section 8.1)", () => {
  it("the committed section is accepted, every item valid, nothing refused", async () => {
    const r = await validate(section());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.refused).toEqual([]);
    expect(r.reference).toBe("shadcn");
    expect(r.items.map((i) => i.composition)).toEqual(["delete-account", "guide-steps"]);
  });

  const cases: Array<[string, (s: Json) => unknown, string]> = [
    ["null", () => null, "section-not-object"],
    ["an array", () => [], "section-not-object"],
    ["a string", () => "compositions", "section-not-object"],
    ["{}", () => ({}), "section-missing-field"],
    ["no reference", (s) => (delete s.reference, s), "section-missing-field"],
    ["no baseSha256", (s) => (delete s.baseSha256, s), "section-missing-field"],
    ["no hashForm", (s) => (delete s.hashForm, s), "section-missing-field"],
    ["no items", (s) => (delete s.items, s), "section-missing-field"],
    ["an unknown key (authority)", (s) => ((s.authority = { approved: ["delete-account@1"] }), s), "section-unknown-key"],
    ["an unknown key (approvals)", (s) => ((s.approvals = []), s), "section-unknown-key"],
    ["an unknown reference", (s) => ((s.reference = "material"), s), "reference-unknown"],
    ["a reference that is not a string", (s) => ((s.reference = 1), s), "reference-unknown"],
    ["an unknown hash form", (s) => ((s.hashForm = "sha256:jcs/1"), s), "hash-form-unknown"],
    ["a malformed base digest", (s) => ((s.baseSha256 = "17F6D6"), s), "base-malformed"],
    ["an uppercase base digest", (s) => ((s.baseSha256 = s.baseSha256.toUpperCase()), s), "base-malformed"],
    ["previousBases empty", (s) => ((s.previousBases = []), s), "history-malformed"],
    ["previousBases of nine", (s) => ((s.previousBases = Array.from({ length: 9 }, (_, i) => String(i).repeat(64))), s), "history-malformed"],
    ["previousBases repeating a digest", (s) => ((s.previousBases = ["a".repeat(64), "a".repeat(64)]), s), "history-malformed"],
    ["previousBases not digests", (s) => ((s.previousBases = ["shadcn 3.2.0"]), s), "history-malformed"],
    ["previousBases not a list", (s) => ((s.previousBases = "a".repeat(64)), s), "history-malformed"],
    ["previousBasesIncomplete false", (s) => ((s.previousBasesIncomplete = false), s), "history-malformed"],
    ["previousBasesIncomplete \"true\"", (s) => ((s.previousBasesIncomplete = "true"), s), "history-malformed"],
    ["items not an array", (s) => ((s.items = { "delete-account": {} }), s), "items-not-array"],
  ];
  for (const [label, change, code] of cases) it(`${label}: ${code}`, async () => expect(await sectionCode(change(section()))).toBe(code));

  it("the vocabulary has no name, an empty one or not a string: vocabulary-unnamed", async () => {
    for (const name of [undefined, "", 5]) {
      const vocab = clone(vocabulary);
      if (name === undefined) delete vocab.name;
      else vocab.name = name;
      expect(await sectionCode(section(), vocab)).toBe("vocabulary-unnamed");
    }
  });

  it("F11: the vocabulary names another design system, compared code unit for code unit: vocabulary-other-system", async () => {
    for (const name of ["Astryx", "Acme UI", "Shadcn/UI", "shadcn/ui "]) expect(await sectionCode(section(), { ...clone(vocabulary), name })).toBe("vocabulary-other-system");
    expect(await sectionCode(section(), binding("astryx").contract as Json)).toBe("vocabulary-other-system");
  });

  it("F11: a different upstream version, DSPack format or base digest alone is not a refusal", async () => {
    expect(await sectionCode(section(), { ...clone(vocabulary), version: "3.3.0", dspack: "0.5" })).toBeNull();
    const s = section();
    s.baseSha256 = "992b51b8215792bb71cad38af691bc07a01cacd7a4049e256cd20f11fea01e63";
    s.previousBases = Array.from({ length: 8 }, (_, i) => String(i).repeat(64));
    s.previousBasesIncomplete = true;
    const r = await validate(s);
    expect(r.ok && [r.baseSha256, r.previousBases.length, r.previousBasesIncomplete]).toEqual([s.baseSha256, 8, true]);
  });

  it("items: [] is accepted: a bound section with no composition", async () => {
    const s = section();
    s.items = [];
    const r = await validate(s);
    expect(r.ok && [r.items.length, r.refused.length]).toEqual([0, 0]);
  });
});

describe("A6.2 F8, F9: composition-level refusals (section 8.2); the others are unaffected", () => {
  async function only(change: (s: Json) => void | Promise<void>) {
    const s = section();
    await change(s);
    const r = await validate(s);
    if (!r.ok) throw new Error(`section refused: ${r.refused[0].code}`);
    return { refused: r.refused, valid: r.items.map((i) => i.composition) };
  }
  const cases: Array<[string, (s: Json) => void | Promise<void>, Partial<Refusal>]> = [
    ["an item that is not an object", (s) => void s.items.push("delete-account"), { code: "item-not-object", position: 2 }],
    ["an item with an unknown key (approvals)", (s) => void (item(s).approvals = [{ approvedAt: "2026-12-01T00:00:00Z" }]), { code: "item-unknown-key", composition: "delete-account" }],
    ["an item without itemHash", (s) => void delete item(s).itemHash, { code: "item-missing-field", composition: "delete-account" }],
    ["an item without finalized", (s) => void delete item(s).finalized, { code: "item-missing-field", composition: "delete-account" }],
    ["an id that is not a composition id", (s) => void (item(s).composition = "Delete Account"), { code: "item-id-invalid", position: 0 }],
    ["no versions", (s) => void (item(s).versions = []), { code: "versions-empty", composition: "delete-account" }],
    ["versions not a list", (s) => void (item(s).versions = {}), { code: "versions-empty", composition: "delete-account" }],
    ["a version entry with an unknown key (approvedAt)", (s) => void (item(s).versions[0].approvedAt = "2026-12-01T00:00:00Z"), { code: "version-entry-malformed", composition: "delete-account" }],
    ["a version entry without contentHash", (s) => void delete item(s).versions[0].contentHash, { code: "version-entry-malformed", composition: "delete-account" }],
    ["a definition that is not an object", (s) => void (item(s).versions[0].definition = "delete-account@1"), { code: "version-entry-malformed", composition: "delete-account" }],
    ["a version number that is a string", (s) => void (item(s).versions[0].definition.version = "1"), { code: "version-number-invalid", composition: "delete-account" }],
    ["a version number 0", (s) => void (item(s).versions[0].definition.version = 0), { code: "version-number-invalid", composition: "delete-account" }],
    ["a version number 1.5", (s) => void (item(s).versions[0].definition.version = 1.5), { code: "version-number-invalid", composition: "delete-account" }],
    ["a version number beyond 2^53 (not exactly representable)", (s) => void (item(s).versions[0].definition.version = 2 ** 53), { code: "version-number-invalid", composition: "delete-account" }],
    ["a malformed contentHash", (s) => void (item(s).versions[0].contentHash = "xyz"), { code: "content-hash-malformed", composition: "delete-account", version: 1 }],
    ["a malformed itemHash", (s) => void (item(s).itemHash = item(s).itemHash.toUpperCase()), { code: "item-hash-malformed", composition: "delete-account" }],
    ["finalized holding a string", (s) => void (item(s).finalized = ["1", 2]), { code: "finalized-malformed", composition: "delete-account" }],
    ["finalized not a list", (s) => void (item(s).finalized = "1,2"), { code: "finalized-malformed", composition: "delete-account" }],
    ["finalized holding 2^53 + 2", (s) => void (item(s).finalized = [1, 2 ** 53 + 2]), { code: "finalized-malformed", composition: "delete-account" }],
    ["F5: a definition changed by one character", (s) => void (item(s).versions[1].definition.summary += " "), { code: "content-hash-mismatch", composition: "delete-account", version: 2 }],
    ["the draft's number added to finalized", (s) => void (item(s).finalized = [1, 2, 3]), { code: "item-hash-mismatch", composition: "delete-account" }],
  ];
  for (const [label, change, expected] of cases)
    it(`${label}: ${expected.code}`, async () => {
      const r = await only(change);
      expect(r.refused).toHaveLength(1);
      expect(r.refused[0]).toMatchObject({ scope: "composition", ...expected });
      if (expected.code === "item-id-invalid" || expected.code === "item-not-object") expect(r.refused[0]).not.toHaveProperty("composition");
      // The others are planned.
      expect(r.valid).toEqual(expected.code === "item-not-object" ? ["delete-account", "guide-steps"] : ["guide-steps"]);
    });

  it("F5: every version whose content changed is named", async () => {
    const r = await only((s) => {
      item(s).versions[0].definition.name = "Delete Account";
      item(s).versions[2].definition.name = "Delete account!";
    });
    expect(r.refused.map((x) => [x.code, (x as { version?: number }).version])).toEqual([["content-hash-mismatch", 1], ["content-hash-mismatch", 3]]);
  });

  const rules: Array<[string, (i: Json) => void, Partial<Refusal>]> = [
    ["status present in a travelling definition", (i) => void (i.versions[0].definition.status = "approved"), { code: "definition-status-present", version: 1 }],
    ["a definition's id differs from its item's", (i) => void (i.versions[0].definition.id = "other"), { code: "definition-id-mismatch", version: 1 }],
    ["two versions with one number", (i) => void (i.versions[1].definition.version = 1), { code: "versions-not-ascending" }],
    ["versions listed in another order", (i) => void i.versions.reverse(), { code: "versions-not-ascending" }],
    ["finalized not ascending", (i) => void (i.finalized = [2, 1]), { code: "finalized-malformed" }],
    ["finalized naming a version that is not there", (i) => void (i.finalized = [1, 2, 9]), { code: "finalized-unknown-version", version: 9 }],
    ["two drafts", (i) => void (i.finalized = [1]), { code: "more-than-one-draft" }],
    ["a draft below a finalized version", (i) => void (i.finalized = [2, 3]), { code: "draft-not-highest", version: 1 }],
    ["a key this build's parser does not know (approvedBy)", (i) => void (i.versions[2].definition.approvedBy = "someone"), { code: "definition-unrepresentable", version: 3 }],
    ["a field of a later schema (audience)", (i) => void (i.versions[0].definition.audience = ["agents"]), { code: "definition-unrepresentable", version: 1 }],
    ["an upcastFrom, which no stored record holds", (i) => void (i.versions[0].definition.upcastFrom = { block: "x", version: 1 }), { code: "definition-unrepresentable", version: 1 }],
  ];
  for (const [label, change, expected] of rules)
    it(`hashes recomputed, ${label}: ${expected.code}`, async () => {
      const r = await only(async (s) => {
        change(item(s));
        await rehash(item(s));
      });
      expect(r.refused).toHaveLength(1);
      expect(r.refused[0]).toMatchObject({ scope: "composition", composition: "delete-account", ...expected });
      expect(r.valid).toEqual(["guide-steps"]);
    });

  it("order: a changed file is reported as changed, not as the rule it now breaks", async () => {
    expect((await only((s) => void (item(s).finalized = [1]))).refused[0]!.code).toBe("item-hash-mismatch");
    expect((await only((s) => void (item(s).versions[0].definition.status = "approved"))).refused[0]!.code).toBe("content-hash-mismatch");
    expect((await only((s) => void (item(s).versions[2].definition.approvedBy = "someone"))).refused[0]!.code).toBe("content-hash-mismatch");
  });
});

describe("A6.2 F9: duplicate identities, decided first, refuse every item that shares one", () => {
  it("two items with one id: both refused; nothing is chosen", async () => {
    const s = section();
    s.items.push(clone(item(s)));
    const refusedNow = await refused(s);
    expect(refusedNow.filter((r) => r.code === "duplicate-composition").map((r) => (r as { position: number }).position)).toEqual([0, 2]);
    const r = await validate(s);
    expect(r.ok && r.items.map((i) => i.composition)).toEqual(["guide-steps"]);
  });

  it("three, one of them altered and re-hashed so it alone validates: all three refused", async () => {
    const s = section();
    const altered = clone(item(s));
    altered.versions.pop();
    await rehash(altered);
    s.items.push(clone(item(s)), altered);
    const codes = (await refused(s)).map((r) => `${r.code}#${(r as { position: number }).position}`);
    expect(codes).toEqual(["duplicate-composition#0", "duplicate-composition#2", "duplicate-composition#3"]);
  });

  it("a duplicate whose copy is otherwise malformed is still a duplicate, decided before any hash", async () => {
    const s = section();
    const broken = clone(item(s));
    delete broken.itemHash;
    s.items.push(broken);
    expect((await refused(s)).map((r) => r.code)).toEqual(["duplicate-composition", "duplicate-composition"]);
  });
});

describe("A6.2 F15, F23: promotion and conversion provenance", () => {
  const promotion: Array<[string, (p: Json, i: Json) => void, string]> = [
    ["no block", (p) => void delete p.block, "promotion-malformed"],
    ["an unknown key", (p) => void (p.resolved = true), "promotion-malformed"],
    ["a version that is a string", (p) => void (p.version = "1"), "promotion-malformed"],
    ["a version beyond 2^53", (p) => void (p.version = 2 ** 53 + 2), "promotion-malformed"],
    ["a source with an unknown key", (p) => void (p.source.accepted = true), "promotion-malformed"],
    ["a source whose surface is not an id", (p) => void (p.source.surface = "a surface"), "promotion-malformed"],
    ["a present null", (_p, i) => void (i.promotedFrom = null), "promotion-malformed"],
    ["another design system", (p) => void (p.reference = "Astryx"), "promotion-other-system"],
  ];
  for (const [label, change, code] of promotion)
    it(`a promotion entry with ${label}, hashes recomputed: ${code}, refusing the whole composition`, async () => {
      const s = section();
      const i = item(s, "guide-steps");
      change(i.promotedFrom, i);
      await rehash(i);
      const r = await validate(s);
      expect(r.ok && r.refused).toEqual([{ scope: "composition", code, position: 1, composition: "guide-steps" }]);
      expect(r.ok && r.items.map((x) => x.composition)).toEqual(["delete-account"]);
    });

  it("a malformed promotion entry with finalized versions: the whole composition, finalized versions included, is refused", async () => {
    const s = section();
    const i = item(s, "delete-account");
    i.promotedFrom = { block: "guide-steps", reference: "shadcn/ui" };
    await rehash(i);
    const r = await validate(s);
    expect(r.ok && r.refused.map((x) => x.code)).toEqual(["promotion-malformed"]);
    expect(r.ok && r.items.some((x) => x.composition === "delete-account")).toBe(false);
  });

  it("F34: a well-formed entry naming a block this build does not have is kept as written", async () => {
    const s = section();
    const i = item(s, "guide-steps");
    i.promotedFrom.version = 7;
    await rehash(i);
    const r = await validate(s);
    expect(r.ok && r.refused).toEqual([]);
    expect(r.ok && r.items.find((x) => x.composition === "guide-steps")!.promotedFrom).toEqual({ block: "guide-steps", version: 7, reference: "shadcn/ui", source: { surface: "chat.example-1", expansionDigest: "0ddba11f".repeat(8) } });
  });

  const conversion: Array<[string, (c: Json, i: Json) => void]> = [
    ["a date that is not one", (c) => void (c.at = "yesterday")],
    ["a project id", (c) => void (c.project = "proj-shadcn")],
    ["an unknown key", (c) => void (c.report = { ok: true })],
    ["a surface digest of another form", (c) => void (c.surface.form = "sha256:json-stringify/1")],
    ["a source that is not a source record", (c) => void (c.source = { kind: "copied" })],
    ["a present null", (_c, i) => void (i.convertedFrom = null)],
  ];
  for (const [label, change] of conversion)
    it(`F13: a conversion entry with ${label}, hashes recomputed: the entry is dropped by name, its composition kept`, async () => {
      const s = section();
      const i = item(s);
      change(i.convertedFrom, i);
      await rehash(i);
      const r = await validate(s);
      expect(r.ok && r.refused).toEqual([{ scope: "conversion", code: "conversion-malformed", position: 0, composition: "delete-account" }]);
      const kept = r.ok ? r.items.find((x) => x.composition === "delete-account") : undefined;
      expect(kept?.versions.map((v) => v.version)).toEqual([1, 2, 3]);
      expect(kept).not.toHaveProperty("convertedFrom");
    });

  it("F23: each change to finality or provenance refuses its composition with item-hash-mismatch", async () => {
    const changes: Array<[string, string, (i: Json) => void]> = [
      ["a finalized number removed", "delete-account", (i) => void (i.finalized = [1])],
      ["the draft's number added", "delete-account", (i) => void (i.finalized = [1, 2, 3])],
      ["promotion provenance deleted", "guide-steps", (i) => void delete i.promotedFrom],
      ["promotion provenance substituted", "guide-steps", (i) => void (i.promotedFrom.block = "auth-form")],
      ["promotion provenance re-versioned", "guide-steps", (i) => void (i.promotedFrom.version = 2)],
      ["conversion provenance deleted", "delete-account", (i) => void delete i.convertedFrom],
      ["conversion provenance changed", "delete-account", (i) => void (i.convertedFrom.screen.id = "another-screen")],
      ["a version entry deleted", "delete-account", (i) => void (i.versions.shift(), (i.finalized = [2]))],
      ["the top finalized version and the draft removed", "delete-account", (i) => void (i.versions.pop(), (i.finalized = [1]))],
    ];
    for (const [label, id, change] of changes) {
      const s = section();
      change(item(s, id));
      const r = await validate(s);
      expect(r.ok && r.refused.map((x) => `${x.code} ${(x as { composition?: string }).composition}`), label).toEqual([`item-hash-mismatch ${id}`]);
    }
  });
});

describe("A6.2-D2 qualification: numbers that cannot be written back refuse their composition before any hash", () => {
  it("a definition holding 1e400 (an infinity once parsed): number-not-representable, never hashed as null", async () => {
    const text = JSON.stringify(section()).replace('"data":{}', '"data":{"total":1e400}');
    expect(text).toContain("1e400");
    const s = JSON.parse(text);
    expect(s.items[0].versions[0].definition.scenarios[0].data.total).toBe(Infinity);
    const r = await validate(s);
    expect(r.ok && r.refused).toEqual([{ scope: "composition", code: "number-not-representable", position: 0, composition: "delete-account" }]);
  });

  it("the same with every hash recomputed as JSON.stringify would write it (null): still refused", async () => {
    const s = JSON.parse(JSON.stringify(section()).replace('"data":{}', '"data":{"total":-1e400}'));
    const i = s.items[0];
    for (const v of i.versions) v.contentHash = (await import("node:crypto")).createHash("sha256").update(JSON.stringify(v.definition)).digest("hex");
    expect((await refused(s)).map((r) => r.code)).toEqual(["number-not-representable"]);
  });

  it("a provenance entry holding an infinity refuses its composition too", async () => {
    const s = JSON.parse(JSON.stringify(section()).replace('"version":1,"reference":"shadcn/ui"', '"version":1e400,"reference":"shadcn/ui"'));
    expect(s.items[1].promotedFrom.version).toBe(Infinity);
    expect((await refused(s)).map((r) => `${r.code} ${(r as { composition?: string }).composition}`)).toEqual(["number-not-representable guide-steps"]);
  });
});

describe("A6.2 F19: approval-like content is unknown content, refused at the level it appears", () => {
  it("at the section, an item, a version entry and a definition", async () => {
    const s1 = section();
    s1.authority = { approved: ["delete-account@1"], deviceKey: "sentinel" };
    expect(await sectionCode(s1)).toBe("section-unknown-key");
    const s2 = section();
    item(s2).approvals = [{ composition: "delete-account", version: 1 }];
    expect((await refused(s2)).map((r) => r.code)).toEqual(["item-unknown-key"]);
    const s3 = section();
    item(s3).versions[0].approvedAt = "2026-12-01T00:00:00Z";
    expect((await refused(s3)).map((r) => r.code)).toEqual(["version-entry-malformed"]);
    const s4 = section();
    item(s4).versions[0].definition.approval = { by: "someone" };
    await rehash(item(s4));
    expect((await refused(s4)).map((r) => r.code)).toEqual(["definition-unrepresentable"]);
  });
});

describe("A6.2: what an accepted item is", () => {
  it("definitions parsed by this build's record parser, status put back from finalized; nothing else added", async () => {
    const r = await validate(section());
    if (!r.ok) throw new Error("refused");
    const da = r.items.find((i) => i.composition === "delete-account")!;
    expect(da.versions.map((v) => [v.version, v.finalized, v.definition.status])).toEqual([[1, true, "approved"], [2, true, "approved"], [3, false, "draft"]]);
    expect(da.convertedFrom).toEqual(item(SHADCN).convertedFrom);
    expect(da).not.toHaveProperty("promotedFrom");
    const gs = r.items.find((i) => i.composition === "guide-steps")!;
    expect(gs.versions.map((v) => v.definition.status)).toEqual(["draft"]);
    expect(gs.promotedFrom).toEqual(item(SHADCN, "guide-steps").promotedFrom);
  });

  it("does not change the section it is given", async () => {
    const frozen = deepFreeze(section());
    await expect(validate(frozen)).resolves.toMatchObject({ ok: true });
  });
});
