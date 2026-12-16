/**
 * A6.2, step 5 (F1, F5, F6, F10 to F13, F15, F19, F20, F22, F24, F31, F34; A6.2-D3, A6.2-D4): the stage-zero
 * planner, over complete files assembled as the architecture's fixtures were (the shared exporter's output and a
 * committed section). Written to fail first.
 *
 * Where a test writes the planned records into a store, it is a store in memory that the test made: the planner
 * itself writes nothing (F31 shows it).
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { compositionPins, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { compositionsInFile, parseProjectImport } from "../../app/project-portability";
import { loadLibrary, promotionBlockers } from "../workspace/runtime";
import { readRecord, writeRecord } from "../workspace/storage";
import type { PackagedReferences, ReferenceId } from "./contract";
import { packagedReferences, receivingEnv } from "./env";
import { itemHash, portableHash } from "./hash";
import { planRestore, type PlanEnv, type RestorePlan } from "./plan";
import { binding, BROWSER_GLOBALS, clone, envWith, fileWith, memory, PROJECT_ID, preF2, readJson, scoped, textOf, withGlobalSpies, writeAstryx, writeShadcn, type Json } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const SECTION: Record<ReferenceId, Json> = { astryx: readJson("./fixtures/astryx.compositions-section.json"), shadcn: readJson("./fixtures/shadcn.compositions-section.json") };
/** Read when a test runs, so that a stub fails the test rather than skipping its file. */
const receiving = (): PlanEnv => receivingEnv();
const here = (): PackagedReferences => packagedReferences();

type Planned = Extract<RestorePlan, { ok: true }>;
async function plan(file: Json | string, e: PlanEnv = receiving()): Promise<Planned> {
  const p = await planRestore(typeof file === "string" ? file : textOf(file), e);
  if (!p.ok) throw new Error(`file refused: ${p.error}`);
  return p;
}
const file = (reference: ReferenceId = "shadcn") => fileWith(reference, clone(SECTION[reference]));
const item = (f: Json, id = "delete-account") => f.compositions.items.find((i: Json) => i.composition === id);
async function rehash(i: Json) {
  for (const v of i.versions) v.contentHash = await portableHash(v.definition);
  i.itemHash = await itemHash(i);
}
const versionsOf = (p: Planned) => p.report.compositions.flatMap((c) => c.versions.map((v) => `${c.composition}@${v.version}${v.finalized ? " finalized" : ""}${v.opens ? "" : " opens:false"}`));

describe("A6.2 F1, F2: a saved section plans back to the same definitions and the same runtime identities", () => {
  for (const reference of ["astryx", "shadcn"] as const) {
    it(`${reference}: accepted, bound, nothing refused; each version's runtime identity is the saving side's`, async () => {
      const store = scoped(memory(), PROJECT_ID[reference], reference);
      await (reference === "astryx" ? writeAstryx : writeShadcn)(store);
      const stored = [...readRecord("versions", store).value.approved, ...readRecord("drafts", store).value.drafts];
      const savedIdentity = new Map<string, string>();
      for (const c of stored) savedIdentity.set(`${c.id}@${c.version}`, (await compositionPins(c)).compositionSha256);

      const p = await plan(file(reference));
      expect([p.report.state, p.report.section, p.binding, p.report.refused]).toEqual(["planned", "accepted", { reference }, []]);
      const planned = p.report.compositions.flatMap((c) => c.versions.map((v) => ({ key: `${c.composition}@${v.version}`, ...v })));
      expect(planned).toHaveLength(stored.length);
      for (const v of planned) {
        expect(v.opens, v.key).toBe(true);
        expect(v.identity, v.key).toBe(savedIdentity.get(v.key));
      }
      // The legacy literal is put back from explicit finalization, and the planned definitions are the stored ones.
      expect([...new Set(p.records.versions.map((d) => d.status))]).toEqual(["approved"]);
      expect([...new Set(p.records.drafts.map((d) => d.status))]).toEqual(["draft"]);
      for (const d of [...p.records.versions, ...p.records.drafts]) expect(JSON.stringify(d)).toBe(JSON.stringify(stored.find((c) => c.id === d.id && c.version === d.version)));
    });

    it(`${reference}: the planned records pass the workspace's own record validators, and load`, async () => {
      const p = await plan(file(reference));
      const target = scoped(memory(), "new-project", reference);
      expect(writeRecord("promotions", { promoted: p.records.promotions }, target).ok).toBe(true);
      expect(writeRecord("versions", { approved: p.records.versions, retired: [] }, target).ok).toBe(true);
      expect(writeRecord("drafts", { drafts: p.records.drafts }, target).ok).toBe(true);
      expect(writeRecord("conversions", { converted: p.records.conversions.map((c) => ({ ...c, project: "new-project" })) }, target).ok).toBe(true);
      const loaded = await loadLibrary(target, { binding: binding(reference) });
      expect(loaded.library.entries.map((e) => e.id).sort()).toEqual(p.report.compositions.map((c) => c.composition).sort());
    });
  }

  it("the report says what a restore would do: names, provenance, finality, content hashes as in the file", async () => {
    const p = await plan(file("shadcn"));
    expect(p.report.compositions.map((c) => [c.composition, c.name, c.promoted, c.converted])).toEqual([["delete-account", "Delete account (clearer)", false, true], ["guide-steps", "Step-by-step guide", true, false]]);
    expect(p.report.compositions[0]!.versions.map((v) => [v.version, v.finalized, v.contentHash])).toEqual(item(file()).versions.map((v: Json, i: number) => [v.definition.version, i < 2, v.contentHash]));
    expect(p.report.release).toEqual({ system: "shadcn/ui", packagedVersion: "same", upstreamVersion: "same", dspackFormat: "same", copy: { baseSha256: here().shadcn.baseSha256, version: "3.2.0", dspack: "0.4", previousBases: [], previousBasesIncomplete: false }, here: { baseSha256: here().shadcn.baseSha256, version: "3.2.0", dspack: "0.4" } });
  });

  it("F13, F15: provenance planned as stored; no planned entry names a project; no project id is minted", async () => {
    const p = await plan(file("shadcn"));
    expect(p.records.promotions).toEqual([{ composition: "guide-steps", block: "guide-steps", version: 1, reference: "shadcn/ui", source: { surface: "chat.example-1", expansionDigest: "0ddba11f".repeat(8) } }]);
    expect(p.records.conversions).toEqual([{ composition: "delete-account", screen: { id: "danger-zone", name: "Danger zone" }, at: "2026-12-14T10:02:11.000Z", surface: { form: "sha256:loader-json/1", sha256: "cd".repeat(32) } }]);
    expect(JSON.stringify(p)).not.toContain("proj-");
    expect(p.project).not.toHaveProperty("id");
    expect(Object.keys(p.project).sort()).toEqual(["description", "flows", "name", "vocab"]);
  });
});

describe("A6.2 F5, F6: what changes refuse, and what does not", () => {
  it("F5: one changed character refuses that composition, naming the version; the other is planned", async () => {
    const f = file();
    item(f).versions[1].definition.name = "Delete Account";
    const p = await plan(f);
    expect(p.report.refused).toEqual([{ scope: "composition", code: "content-hash-mismatch", position: 0, composition: "delete-account", version: 2 }]);
    expect(p.report.compositions.map((c) => c.composition)).toEqual(["guide-steps"]);
    expect(p.records.versions).toEqual([]);
    expect(p.records.conversions).toEqual([]);
  });

  it("F6: whitespace, line endings, number and string respellings hold", async () => {
    const text = JSON.stringify(file(), null, "\t")
      .replace(/\n/g, "\r\n")
      .replace(/"version": 1,/g, '"version": 1.0e0,')
      .replace(/"Danger zone"/g, '"\\u0044anger zone"');
    expect(text).toContain("1.0e0");
    const p = await plan(text);
    expect(p.report.refused).toEqual([]);
    expect(versionsOf(p)).toEqual(versionsOf(await plan(file())));
  });

  it("F6: reordered keys at any level, or a reordered array, refuse the composition as changed", async () => {
    const reorder = (o: Json) => Object.fromEntries(Object.entries(o).reverse());
    const changes: Array<[string, (d: Json) => void]> = [
      [
        "the definition's own keys",
        (d) => {
          const entries = Object.entries(d);
          for (const [k] of entries) delete d[k];
          for (const [k, v] of entries.reverse()) d[k] = v;
        },
      ],
      ["a strict object (an action)", (d) => void (d.actions[0] = reorder(d.actions[0]))],
      ["a free-form record (a template)", (d) => void (d.states[0].template = reorder(d.states[0].template))],
      ["an array (a template's children)", (d) => void d.states[0].template.children.reverse()],
    ];
    for (const [label, change] of changes) {
      const f = file();
      change(item(f).versions[0].definition);
      const p = await plan(f);
      expect(p.report.refused.map((r) => r.code), label).toEqual(["content-hash-mismatch"]);
    }
  });
});

describe("A6.2 F10, F25: a definition this build cannot open is planned, kept, never shown as usable", () => {
  it("shadcn/ui content under an Astryx binding: every version planned, opens false, identity null; planned where it fits, it opens", async () => {
    const f = fileWith("astryx", { ...clone(SECTION.shadcn), reference: "astryx", baseSha256: here().astryx.baseSha256, items: [clone(item({ compositions: SECTION.shadcn }))] });
    delete item(f).convertedFrom;
    await rehash(item(f));
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.report.compositions[0]!.versions.map((v) => [v.version, v.opens, v.identity])).toEqual([[1, false, null], [2, false, null], [3, false, null]]);
    expect([p.records.versions.length, p.records.drafts.length]).toEqual([2, 1]);
    const there = await plan(fileWith("shadcn", { ...f.compositions, reference: "shadcn", baseSha256: here().shadcn.baseSha256 }));
    expect(there.report.compositions[0]!.versions.every((v) => v.opens && typeof v.identity === "string")).toBe(true);
  });
});

describe("A6.2 F11, F20: design-system identity and packaged versions (A6.2-D3)", () => {
  it("F20: a copy saved by the pre-F2 build plans in this build: accepted, packaged version different, upstream the same, nothing refused", async () => {
    const old = await preF2();
    const f = fileWith("shadcn", readJson("./fixtures/shadcn-pre-f2.compositions-section.json"), { contract: old.contract, profile: old.profile });
    const p = await plan(f);
    expect([p.report.section, p.binding, p.report.refused]).toEqual(["accepted", { reference: "shadcn" }, []]);
    expect(p.report.release).toMatchObject({ system: "shadcn/ui", packagedVersion: "different", upstreamVersion: "same", dspackFormat: "same" });
    expect([p.report.release!.copy.baseSha256, p.report.release!.here.baseSha256]).toEqual([old.baseSha256, here().shadcn.baseSha256]);
    expect(versionsOf(p)).toEqual(["delete-account@1 finalized", "delete-account@2"]);
  });

  it("F20: this build's copy plans under the pre-F2 build's loader: accepted, both digests in the plan, nothing refused for the difference", async () => {
    const old = await preF2();
    const p = await plan(file("shadcn"), envWith(here(), old.binding));
    expect([p.report.section, p.report.refused]).toEqual(["accepted", []]);
    expect(p.report.release).toMatchObject({ packagedVersion: "different", upstreamVersion: "same", copy: { baseSha256: here().shadcn.baseSha256 }, here: { baseSha256: old.baseSha256 } });
    expect(versionsOf(p)).toEqual(["delete-account@1 finalized", "delete-account@2 finalized", "delete-account@3", "guide-steps@1"]);
  });

  it("F11: a different upstream version or DSPack format alone is reported, not refused; one not stated says so", async () => {
    const change = async (edit: (f: Json) => void) => {
      const f = file();
      edit(f);
      const p = await plan(f);
      return [p.report.section, p.report.release?.upstreamVersion, p.report.release?.dspackFormat];
    };
    expect(await change((f) => void (f.contract.version = "3.3.0"))).toEqual(["accepted", "different", "same"]);
    expect(await change((f) => void delete f.contract.version)).toEqual(["accepted", "not-stated", "same"]);
    expect(await change((f) => void (f.contract.dspack = "0.5"))).toEqual(["accepted", "same", "different"]);
  });

  it("F11: another system's vocabulary, a renamed one or none: the section is refused; the project is planned unbound with its journeys", async () => {
    const cases: Array<[(f: Json) => void, string]> = [
      [(f) => void ((f.contract = binding("astryx").contract), (f.profile = binding("astryx").profile)), "vocabulary-other-system"],
      [(f) => void (f.contract.name = "Acme UI"), "vocabulary-other-system"],
      [(f) => void (f.contract.name = "Shadcn/UI"), "vocabulary-other-system"],
      [(f) => void delete f.contract.name, "vocabulary-unnamed"],
      [(f) => void (f.compositions.reference = "material"), "reference-unknown"],
    ];
    for (const [edit, code] of cases) {
      const f = file();
      edit(f);
      const p = await plan(f);
      expect([p.report.section, p.binding, p.report.release, p.report.refused]).toEqual(["refused", null, null, [{ scope: "section", code }]]);
      expect([p.records.promotions, p.records.versions, p.records.drafts, p.records.conversions]).toEqual([[], [], [], []]);
      expect(p.project.flows[0]!.steps).toHaveLength(12);
    }
  });
});

describe("A6.2-D4: the file level is the shared parser's, unchanged", () => {
  it("a file the shared parser refuses is refused in its words; nothing is planned", async () => {
    const f = file();
    for (const text of ["{", "[]", JSON.stringify({ ...f, composerProjectExport: "0.2" }), JSON.stringify({ ...f, flows: [{ id: 1 }] }), JSON.stringify({ ...f, contract: { ...f.contract, components: undefined } })]) {
      const shared = parseProjectImport(text);
      expect(shared.ok).toBe(false);
      expect(await planRestore(text, receiving())).toEqual({ ok: false, error: (shared as { error: string }).error });
    }
  });

  it("no compositions key: a plain import, unbound, nothing refused", async () => {
    const p = await plan(fileWith("shadcn", undefined));
    expect([p.report.section, p.binding, p.report.release, p.report.refused, p.report.compositions]).toEqual(["absent", null, null, [], []]);
  });

  it("the section is null: refused; the project and its journeys are planned", async () => {
    const p = await plan(fileWith("shadcn", null));
    expect([p.report.section, p.binding, p.report.refused]).toEqual(["refused", null, [{ scope: "section", code: "section-not-object" }]]);
    expect(p.project.flows).toHaveLength(1);
  });

  it("an empty bound project: bound, no composition, nothing refused", async () => {
    const p = await plan(fileWith("astryx", readJson("./fixtures/empty-bound.compositions-section.json")));
    expect([p.report.section, p.binding, p.report.compositions, p.report.refused]).toEqual(["accepted", { reference: "astryx" }, [], []]);
  });

  it("everything in the section refused: the project is still planned, bound, with every refusal listed", async () => {
    const f = file();
    for (const i of f.compositions.items) i.itemHash = "0".repeat(64);
    const p = await plan(f);
    expect([p.report.section, p.binding, p.report.refused.map((r) => r.code), p.report.compositions]).toEqual(["accepted", { reference: "shadcn" }, ["item-hash-mismatch", "item-hash-mismatch"], []]);
  });
});

describe("A6.2 F22, F12: the rest of the project, and the released A6a reader", () => {
  it("F22: a twelve-step journey travels in flows, identical with and without the section", async () => {
    for (const reference of ["astryx", "shadcn"] as const) {
      const p = await plan(file(reference));
      const plain = await plan(fileWith(reference, undefined));
      expect(p.project.flows[0]!.steps).toHaveLength(12);
      expect(JSON.stringify(p.project.flows)).toBe(JSON.stringify(plain.project.flows));
      expect(JSON.stringify(p.project.vocab)).toBe(JSON.stringify(plain.project.vocab));
      const shared = parseProjectImport(textOf(file(reference)));
      expect(shared.ok && [shared.name, shared.description, JSON.stringify(shared.vocab), JSON.stringify(shared.flows)]).toEqual([p.project.name, p.project.description, JSON.stringify(p.project.vocab), JSON.stringify(p.project.flows)]);
    }
  });

  it("block provenance is carried as the file holds it, for the existing import path; kept-screen sources stay in the vocabulary", async () => {
    const provenance = { "ex.review": { surface: "chat.example-1", block: "records-table", sentinel: "carried-unread" } };
    const p = await plan({ ...file(), blockProvenance: provenance });
    expect(p.project.blockProvenance).toEqual(provenance);
    expect((await plan(file())).project).not.toHaveProperty("blockProvenance");
  });

  it("F12: the released A6a reader says present for each saved section and empty for items: []", () => {
    expect(compositionsInFile(file("astryx"))).toBe("present");
    expect(compositionsInFile(file("shadcn"))).toBe("present");
    expect(compositionsInFile(fileWith("astryx", readJson("./fixtures/empty-bound.compositions-section.json")))).toBe("empty");
    for (const s of [null, [], {}]) expect(compositionsInFile(fileWith("astryx", s))).toBe("empty");
    expect(compositionsInFile(fileWith("astryx", undefined))).toBe("absent");
  });
});

describe("A6.2 F13, F15, F34: provenance at planning", () => {
  it("F13: a malformed conversion entry is dropped by name; its composition is planned", async () => {
    const f = file();
    item(f).convertedFrom.project = "proj-shadcn";
    await rehash(item(f));
    const p = await plan(f);
    expect(p.report.refused).toEqual([{ scope: "conversion", code: "conversion-malformed", position: 0, composition: "delete-account" }]);
    expect(p.records.conversions).toEqual([]);
    expect(p.report.compositions.find((c) => c.composition === "delete-account")).toMatchObject({ converted: false });
    expect(p.records.versions.map((d) => `${d.id}@${d.version}`)).toEqual(["delete-account@1", "delete-account@2"]);
  });

  it("F15: a malformed promotion entry refuses the whole composition, finalized versions included: nothing arrives outside its gate", async () => {
    const f = file();
    item(f).promotedFrom = { block: "guide-steps", version: "1", reference: "shadcn/ui" };
    await rehash(item(f));
    const p = await plan(f);
    expect(p.report.refused).toEqual([{ scope: "composition", code: "promotion-malformed", position: 0, composition: "delete-account" }]);
    expect([...p.records.versions, ...p.records.drafts].some((d) => d.id === "delete-account")).toBe(false);
  });

  it("F34: an entry naming a block this build does not have is planned as written; loaded, its gate is closed with the existing sentence", async () => {
    const f = file();
    item(f, "guide-steps").promotedFrom.version = 7;
    await rehash(item(f, "guide-steps"));
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.records.promotions).toEqual([expect.objectContaining({ composition: "guide-steps", block: "guide-steps", version: 7 })]);
    const target = scoped(memory(), "gate", "shadcn");
    expect(writeRecord("promotions", { promoted: p.records.promotions }, target).ok).toBe(true);
    expect(writeRecord("drafts", { drafts: p.records.drafts }, target).ok).toBe(true);
    const loaded = await loadLibrary(target, { binding: binding("shadcn") });
    expect(await promotionBlockers(loaded, loaded.library.get("guide-steps", 1)! as CompositionDefinition)).toEqual(["The block it was promoted from (guide-steps v7) is not available, so its actions cannot be checked."]);
  });
});

describe("A6.2 F19, F24: the file can make a gate applicable, never satisfy one; nothing in it is approval", () => {
  it("F19: fabricated approval and authority records outside the section are never read into the plan", async () => {
    const fabricated = {
      approvals: { records: [{ composition: "delete-account", version: 3, compositionSha256: "f".repeat(64), sentinel: "fabricated-approval" }] },
      authorization: { withdrawn: [], sentinel: "fabricated-authorization" },
      authority: { approved: ["delete-account@3"], deviceKey: "fabricated-authority" },
      checks: { "delete-account@3": "fabricated-check-evidence" },
    };
    const p = await plan({ ...file(), ...fabricated });
    const text = JSON.stringify(p);
    for (const s of ["fabricated-approval", "fabricated-authorization", "fabricated-authority", "fabricated-check-evidence", "f".repeat(64)]) expect(text).not.toContain(s);
    expect(p.records.drafts.map((d) => [d.id, d.version, d.status])).toEqual([["delete-account", 3, "draft"], ["guide-steps", 1, "draft"]]);
    expect(Object.keys(p.records).sort()).toEqual(["conversions", "drafts", "promotions", "versions"]);
  });

  it("F24 (a characterization): a promotion entry removed with the item hash recomputed is accepted and plans no entry; no word says verified", async () => {
    const f = file();
    delete item(f, "guide-steps").promotedFrom;
    await rehash(item(f, "guide-steps"));
    const p = await plan(f);
    expect(p.report.refused).toEqual([]);
    expect(p.records.promotions).toEqual([]);
    expect(JSON.stringify(p.report)).not.toMatch(/verif|authentic|approv/i);
  });
});

describe("A6.2 F31: planning has no side effect", () => {
  it("touches no browser storage, database or network; writes no check evidence; its state is \"planned\"", async () => {
    const text = textOf(file("astryx"));
    const { result: p, touched } = await withGlobalSpies(BROWSER_GLOBALS, () => planRestore(text, receiving()));
    expect(touched).toEqual([]);
    expect(p.ok).toBe(true);
    const state: "planned" = (p as Planned).report.state;
    expect(state).toBe("planned");
  });

  it("the plan is the same each time, and planning twice changes nothing it was given", async () => {
    const f = file();
    const text = textOf(f);
    expect(JSON.stringify(await plan(text))).toBe(JSON.stringify(await plan(text)));
    expect(textOf(f)).toBe(text);
  });
});
