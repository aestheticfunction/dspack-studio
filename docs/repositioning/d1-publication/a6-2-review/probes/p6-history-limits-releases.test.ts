/**
 * A6.2 independent review, probe 6: release history (A6.2-D6), the accepted integrity limitations, the genuine
 * pre-F2 and post-F2 shadcn/ui releases in both receiving directions, and the existing project content the plan
 * carries for A6.3.
 *
 * Expected history values are written out by hand from the accepted rules (architecture section 6, decisions
 * A6.2-D6), not computed by a second implementation of the candidate's function.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { convertScreen } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../lib/toolchain.mjs";
import { parseProjectImport } from "../app/project-portability";
import { packagedReferences, receivingEnv } from "../experimental/portability/env";
import { historyForSave, type RestoredHistory } from "../experimental/portability/history";
import { planRestore, type PlanEnv } from "../experimental/portability/plan";
import { buildCompositionsSection } from "../experimental/portability/save";
import { definitionIssues } from "../experimental/workspace/runtime";
import { astryxWorld, binding, clone, convertedExamples, dangerZone, fourReader, mem, preF2, projectFile, put, rehash, scoped, sha256, shadcnWorld, Table, text, twelveSteps, type Json, type Ref } from "./review-world";

/** A digest of a value's JSON, so that a row comparing whole contracts stays one line long. */
const dj = (v: unknown): string => `sha256 of its JSON ${sha256(JSON.stringify(v))}`;

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const D = (c: string) => c.repeat(64);
const [A, B, C, E, F, G, HH, I, J, K, L] = ["a", "b", "c", "e", "f", "1", "2", "3", "4", "5", "6"].map(D);

/** A lineage: each build saves the project it restored from the previous build's file. Returns every file's history. */
function lineage(builds: string[], first: RestoredHistory = null): Array<{ base: string; previous: string[]; incomplete: boolean }> {
  const files: Array<{ base: string; previous: string[]; incomplete: boolean }> = [];
  let restored: RestoredHistory = first;
  for (const base of builds) {
    const h = historyForSave(base, restored);
    files.push({ base, previous: h.previousBases, incomplete: h.incomplete });
    restored = { file: base, previous: h.previousBases, incomplete: h.incomplete };
  }
  return files;
}
const short = (d: string) => d[0]!.toUpperCase();
const show = (f: { base: string; previous: string[]; incomplete: boolean }) => `${short(f.base)} [${f.previous.map(short).join(", ")}]${f.incomplete ? " incomplete" : ""}`;

async function savedWorld(ref: Ref) {
  const m = mem();
  const s = scoped(m, "prj", ref);
  await (ref === "astryx" ? astryxWorld : shadcnWorld)(s, "prj");
  const r = await buildCompositionsSection({ reference: ref, baseSha256: packagedReferences()[ref].baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(s), packaged: packagedReferences(), vocabulary: binding(ref).contract as Json });
  if (!r.ok) throw new Error("did not save");
  return r.section as unknown as Json;
}

describe("probe 6", () => {
  it("A: release history, sequence by sequence", async () => {
    const t = new Table("probe 6a: historyForSave over lineages (letters are digests; `X [..]` is a file saved under X with that previousBases)");
    t.row("A → B → C → A", ["A []", "B [A]", "C [A, B]", "A [A, B, C]"], lineage([A, B, C, A]).map(show));
    t.row("A → B → A → B → A (returning adds nothing)", ["A []", "B [A]", "A [A, B]", "B [A, B]", "A [A, B]"], lineage([A, B, A, B, A]).map(show));
    t.row("repeated saves under one digest", ["A []", "A []", "A []", "A []"], lineage([A, A, A, A]).map(show));
    t.row("A → A → B → B → B (repeats on either side)", ["A []", "A []", "B [A]", "B [A]", "B [A]"], lineage([A, A, B, B, B]).map(show));
    t.row("A → B → C → B (returning to an earlier digest that is not the first)", ["A []", "B [A]", "C [A, B]", "B [A, B, C]"], lineage([A, B, C, B]).map(show));
    // Nine distinct earlier digests at the tenth save: the first and the latest seven, and the flag.
    const ten = lineage([A, B, C, E, F, G, HH, I, J, K]);
    t.row("eight earlier digests at the ninth save: all eight, no flag", ["A", "B", "C", "E", "F", "1", "2", "3"].join(), ten[8]!.previous.map(short).join());
    t.row("…no flag", false, ten[8]!.incomplete);
    t.row("nine earlier digests at the tenth save: the first and the latest seven", ["A", "C", "E", "F", "1", "2", "3", "4"].join(), ten[9]!.previous.map(short).join());
    t.row("…and the flag is set", true, ten[9]!.incomplete);
    const eleven = lineage([A, B, C, E, F, G, HH, I, J, K, L]);
    t.row("an eleventh: the first is still kept, the latest seven move on", ["A", "E", "F", "1", "2", "3", "4", "5"].join(), eleven[10]!.previous.map(short).join());
    t.row("…the flag is carried", true, eleven[10]!.incomplete);
    // After truncation, coming back to the same builds: the flag never clears.
    const after = lineage([L, L, A], { file: K, previous: ten[9]!.previous, incomplete: true });
    t.row("the flag, once set, is carried by every later save", [true, true, true], after.map((f) => f.incomplete));
    t.row("never more than eight entries anywhere in a twenty-build lineage over sixteen digests", true, lineage(Array.from({ length: 20 }, (_, i) => (i % 16).toString(16).repeat(64))).every((f) => f.previous.length <= 8));
    // Unreadable history.
    t.row("unreadable history: no entries, and the flag; never a guess", { previousBases: [], incomplete: true }, historyForSave(A, "unreadable"));
    t.row("…and the save after it carries the flag with the one entry it does know", ["A [] incomplete", "B [A] incomplete", "B [A] incomplete"], lineage([A, B, B], "unreadable").map(show));
    t.row("never restored: nothing", { previousBases: [], incomplete: false }, historyForSave(A, null));
    // A carried flag with short history.
    t.row("carried-forward incompleteness with a short history", { previousBases: [B, C], incomplete: true }, historyForSave(A, { file: C, previous: [B], incomplete: true }));
    // Inputs with repeats (a hand-made or older file): collapsed, first appearance.
    t.row("a restored history that itself repeats: collapsed in order of first appearance", [B, C, E], historyForSave(A, { file: E, previous: [B, C, B, C], incomplete: false }).previousBases);
    t.row("the file's own digest already listed: not listed twice", [B, C], historyForSave(A, { file: B, previous: [B, C], incomplete: false }).previousBases);
    // Purity.
    const frozen = Object.freeze({ file: C, previous: Object.freeze([A, B]) as readonly string[], incomplete: false });
    const out = historyForSave(E, frozen);
    out.previousBases.push("mutated");
    t.row("the input is not mutated, and the output is a fresh array", [[A, B], [A, B, C]], [[...frozen.previous], historyForSave(E, frozen).previousBases]);
    // The earliest recorded digest survives any length of lineage.
    const long = lineage([A, B, C, E, F, G, HH, I, J, K, L, B, C, E, F, G]);
    t.row("the earliest recorded digest is still first after sixteen saves", true, long.every((f, i) => i === 0 || f.previous[0] === A));

    // Through the saver and the planner: the copy's history is reported as the copy states it; no hash covers it.
    const section = await savedWorld("shadcn");
    const withHistory = { ...section, previousBases: ten[9]!.previous, previousBasesIncomplete: true };
    const ordered = Object.fromEntries(["reference", "baseSha256", "previousBases", "previousBasesIncomplete", "hashForm", "items"].map((k) => [k, (withHistory as Json)[k]]));
    const p = await planRestore(text(projectFile("shadcn", ordered)), receivingEnv());
    t.row("planned: the release report repeats the copy's history and flag, under `copy`", [ten[9]!.previous, true], p.ok ? [p.report.release?.copy.previousBases, p.report.release?.copy.previousBasesIncomplete] : null);
    t.row("…nothing was refused for it", 0, p.ok ? p.report.refused.length : -1);
    t.write("p6a-release-history.txt");
    expect(t.failed).toBe(0);
  });

  it("B: the accepted integrity limitations, characterized (each with its control)", async () => {
    const t = new Table("probe 6b: accepted limitations of A6.2-D1 (per-definition and item hashes, no section hash, nothing signed)");
    t.note("These are accepted limitations (decisions A6.2-D1, architecture section 4.3). A row marked `limitation` records that the change is accepted; the paired control shows what IS detected.");
    for (const ref of ["astryx", "shadcn"] as const) {
      const section = await savedWorld(ref);
      const env = receivingEnv();
      const plan = async (s: Json) => (await planRestore(text(projectFile(ref, s)), env)) as Json;
      const base = await plan(section);
      const ids = (p: Json) => p.report.compositions.map((c: Json) => c.composition).sort();
      t.row(`${ref}: control: the saved section plans with nothing refused`, [true, 0], [base.ok, base.report.refused.length]);

      // 1. Whole-item deletion.
      const fewer = clone(section);
      const removed = fewer.items.shift().composition;
      const p1 = await plan(fewer);
      t.row(`${ref}: limitation: a whole item deleted: accepted, one composition fewer, nothing refused, nothing said about it`, [true, 0, ids(base).filter((i: string) => i !== removed), false], [p1.ok, p1.report.refused.length, ids(p1), JSON.stringify(p1.report).includes(removed)]);
      const none = clone(section);
      none.items = [];
      const p1b = await plan(none);
      t.row(`${ref}: limitation: every item deleted: an empty bound project, accepted`, [true, "accepted", 0, 0, ref], [p1b.ok, p1b.report.section, p1b.report.refused.length, p1b.report.compositions.length, p1b.binding?.reference]);
      const cut = text(projectFile(ref, section)).slice(0, -40);
      const p1c = (await planRestore(cut, env)) as Json;
      t.row(`${ref}: control: a file cut short is refused whole, in the shared parser's words`, [false, (parseProjectImport(cut) as Json).error], [p1c.ok, p1c.error]);

      // 2. Valid-looking section metadata.
      const meta = clone(section);
      meta.baseSha256 = D("7");
      const p2 = await plan(meta);
      t.row(`${ref}: limitation: another valid base digest: accepted; reported as the copy states it, and as different from here`, [true, 0, D("7"), "different"], [p2.ok, p2.report.refused.length, p2.report.release.copy.baseSha256, p2.report.release.packagedVersion]);
      const hist = Object.fromEntries(Object.entries({ reference: section.reference, baseSha256: section.baseSha256, previousBases: [D("8"), D("9")], hashForm: section.hashForm, items: section.items }));
      const p2b = await plan(hist);
      t.row(`${ref}: limitation: history invented: accepted, reported under copy`, [true, 0, [D("8"), D("9")]], [p2b.ok, p2b.report.refused.length, p2b.report.release.copy.previousBases]);
      const flag = { ...clone(section), previousBasesIncomplete: true };
      const p2c = await plan(flag);
      t.row(`${ref}: limitation: the incompleteness flag added: accepted`, [true, 0, true], [p2c.ok, p2c.report.refused.length, p2c.report.release.copy.previousBasesIncomplete]);
      t.row(`${ref}: …and in each case the planned records are byte-identical to the unaltered file's`, [true, true, true], [p2, p2b, p2c].map((p) => JSON.stringify(p.records) === JSON.stringify(base.records)));
      const badMeta = clone(section);
      badMeta.baseSha256 = "7".repeat(63);
      const p2d = await plan(badMeta);
      t.row(`${ref}: control: metadata that is not valid-looking refuses the section, and the project is planned unbound`, ["refused", null, 0], [p2d.report.section, p2d.binding, p2d.records.versions.length + p2d.records.drafts.length]);

      // 3. Item reordering.
      const reordered = clone(section);
      reordered.items.reverse();
      const p3 = await plan(reordered);
      const sortRecords = (r: Json) => JSON.stringify({ versions: [...r.versions].map((d: Json) => JSON.stringify(d)).sort(), drafts: [...r.drafts].map((d: Json) => JSON.stringify(d)).sort(), promotions: [...r.promotions].map((d: Json) => JSON.stringify(d)).sort(), conversions: [...r.conversions].map((d: Json) => JSON.stringify(d)).sort() });
      t.row(`${ref}: limitation: the items in another order: accepted; the same records are planned`, [true, 0, true], [p3.ok, p3.report.refused.length, sortRecords(p3.records) === sortRecords(base.records)]);
      const multi = section.items.findIndex((i: Json) => i.versions.length > 1);
      const swapped = clone(section);
      swapped.items[multi].versions.reverse();
      const p3b = await plan(swapped);
      t.row(`${ref}: control: the VERSIONS of an item in another order (no recomputation): that composition is refused`, [1, swapped.items[multi].composition], [p3b.report.refused.length, p3b.report.refused[0]?.composition]);
      t.seen(`${ref}: …with`, p3b.report.refused.map((r: Json) => r.code).join());

      // 4. Content altered and both hashes recomputed.
      const altered = clone(section);
      altered.items[multi].versions[0].definition.name = "Altered on the way";
      const p4control = await plan(altered);
      t.row(`${ref}: control: a definition altered with no recomputation: refused, naming the version`, ["content-hash-mismatch"], p4control.report.refused.map((r: Json) => r.code));
      rehash(altered.items[multi]);
      const p4 = await plan(altered);
      const all = (p: Json) => [...p.records.versions, ...p.records.drafts];
      t.row(`${ref}: limitation: altered, both hashes recomputed: accepted, planned with the altered content`, [true, 0, true], [p4.ok, p4.report.refused.length, all(p4).some((d: Json) => d.name === "Altered on the way")]);
      const half = clone(section);
      half.items[multi].versions[0].definition.name = "Altered on the way";
      half.items[multi].versions[0].contentHash = rehash(clone(half.items[multi])).versions[0].contentHash;
      const p4b = await plan(half);
      t.row(`${ref}: control: altered with only the content hash recomputed: refused by the item hash`, ["item-hash-mismatch"], p4b.report.refused.map((r: Json) => r.code));

      // 5. Promotion provenance removed and the item hash recomputed.
      const pi = section.items.findIndex((i: Json) => i.promotedFrom);
      const stripped = clone(section);
      delete stripped.items[pi].promotedFrom;
      const p5control = await plan(stripped);
      t.row(`${ref}: control: promotion provenance removed with no recomputation: the composition is refused`, ["item-hash-mismatch"], p5control.report.refused.map((r: Json) => r.code));
      rehash(stripped.items[pi]);
      const p5 = await plan(stripped);
      t.row(`${ref}: limitation: removed and recomputed: accepted, no promotion entry planned for it`, [true, 0, false, base.records.promotions.length - 1], [p5.ok, p5.report.refused.length, p5.records.promotions.some((x: Json) => x.composition === stripped.items[pi].composition), p5.records.promotions.length]);
      const subst = clone(section);
      subst.items[pi].promotedFrom.block = "another-block";
      const p5c = await plan(subst);
      t.row(`${ref}: control: promotion provenance substituted with no recomputation: refused`, ["item-hash-mismatch"], p5c.report.refused.map((r: Json) => r.code));
      const ci = section.items.findIndex((i: Json) => i.convertedFrom);
      const noConv = clone(section);
      delete noConv.items[ci].convertedFrom;
      t.row(`${ref}: control: conversion provenance removed with no recomputation: refused`, ["item-hash-mismatch"], (await plan(noConv)).report.refused.map((r: Json) => r.code));
      const convSub = clone(section);
      convSub.items[ci].convertedFrom.screen.name = "Another screen";
      t.row(`${ref}: control: conversion provenance substituted with no recomputation: refused`, ["item-hash-mismatch"], (await plan(convSub)).report.refused.map((r: Json) => r.code));
      // Finality.
      const fin = clone(section);
      const draftItem = fin.items.find((i: Json) => i.versions.length > i.finalized.length);
      draftItem.finalized = draftItem.versions.map((v: Json) => v.definition.version);
      t.row(`${ref}: control: a draft marked finalized with no recomputation: refused`, ["item-hash-mismatch"], (await plan(fin)).report.refused.map((r: Json) => r.code));
      rehash(draftItem);
      const pf = await plan(fin);
      t.row(`${ref}: limitation: marked finalized and recomputed: accepted, it is planned as content-final (approval remains the receiving device's own act)`, [true, 0], [pf.ok, pf.report.refused.length]);

      // Nothing in any of these plans claims more than "planned".
      for (const [label, p] of [["deleted", p1], ["metadata", p2], ["reordered", p3], ["altered", p4], ["promotion removed", p5]] as const) {
        const outside = JSON.stringify({ binding: p.binding, report: { ...p.report, compositions: p.report.compositions.map((c: Json) => ({ ...c, name: "" })) } });
        t.row(`${ref}: ${label}: the report's state is "planned" and it holds no word of verification, authenticity, approval, completeness or signature`, ["planned", []], [p.report.state, outside.match(/verif|authentic|approv|(?<!in)complete|signed|trusted|genuine|intact|untampered/gi) ?? []]);
      }
    }
    // The seven modules' own vocabulary: every such word in their source, for inspection.
    const dir = new URL("../experimental/portability/", import.meta.url);
    for (const f of readdirSync(dir).filter((n) => /^(contract|hash|validate|history|save|plan|env)\.ts$/.test(n))) {
      const code = readFileSync(new URL(f, dir), "utf8").split("\n");
      const literal = code.filter((l) => !/^\s*(\*|\/\*|\/\/)/.test(l)).join("\n");
      t.row(`${f}: outside comments, no string or identifier says verified, authentic, trusted, signed, genuine or untampered`, [], literal.match(/verified|authentic|trusted|\bsigned\b|genuine|untampered/gi) ?? []);
      t.seen(`${f}: "approv" outside comments (expected only the legacy status the record parser needs)`, [...new Set(literal.match(/[A-Za-z"'.]*approv[A-Za-z"']*/gi) ?? [])].join(" "));
    }
    t.write("p6b-accepted-integrity-limits.txt");
    expect(t.failed).toBe(0);
  });

  it("C: the genuine pre-F2 and post-F2 shadcn/ui releases, in both receiving directions", async () => {
    const t = new Table("probe 6c: shadcn/ui before and after F2 (commit 92eac91), real files from git on both sides");
    const old = preF2();
    const now = binding("shadcn");
    const here = packagedReferences();
    t.row("the pre-F2 packaged base digest (from the pre-F2 blocks sidecar) is the one the architecture names", "992b51b8215792bb71cad38af691bc07a01cacd7a4049e256cd20f11fea01e63", old.blocks.baseSha256);
    t.row("the two releases state the same name, version and DSPack label; only content differs", [true, true, true, false], [old.contract.name === (now.contract as Json).name, old.contract.version === (now.contract as Json).version, old.contract.dspack === (now.contract as Json).dspack, JSON.stringify(old.contract) === JSON.stringify(now.contract)]);
    t.row("what F2 added that a composition can use: alert-dialog's actionVariant", [false, true], ["actionVariant" in old.contract.components["alert-dialog"].props, "actionVariant" in (now.contract as Json).components["alert-dialog"].props]);

    // The pre-F2 build, as a receiving and a saving environment: the same loader, the genuine older contract.
    const oldBinding = { ...now, contract: old.contract, profile: old.profile, blocks: old.blocks, baseSha256: old.blocks.baseSha256, reference: old.blocks.reference } as typeof now;
    const oldPackaged = { ...here, shadcn: { ...here.shadcn, baseSha256: old.blocks.baseSha256, version: old.contract.version, dspack: old.contract.dspack } };
    const oldEnv: PlanEnv = { packaged: oldPackaged, opens: async (definition, reference) => (await definitionIssues(definition, reference === "shadcn" ? oldBinding : binding("astryx"))).length === 0 };
    const convertAll = (contract: Json): Json[] => {
      const out: Json[] = [];
      const taken = new Set<string>();
      const names = new Set<string>();
      for (const e of contract.examples as Json[]) {
        const r = convertScreen({ id: String(e.id), name: String(e.name ?? e.id), intent: String(e.intent ?? e.name ?? e.id), surface: e.surface }, { contract, taken, names, rules: { ok: true }, block: null, sends: [], wireframed: [], undrawn: [] } as never);
        if (r.made) {
          out.push(r.definition as unknown as Json);
          taken.add(r.definition.id);
          names.add(r.definition.name);
        }
      }
      return out;
    };
    const saveWith = async (defs: Json[], packaged: typeof here, contract: Json) => {
      const s = scoped(mem(), "prj", "shadcn");
      put("drafts", { drafts: defs.filter((d) => d.status === "draft") }, s);
      put("versions", { approved: defs.filter((d) => d.status === "approved"), retired: [] }, s);
      return buildCompositionsSection({ reference: "shadcn", baseSha256: packaged.shadcn.baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(s), packaged, vocabulary: contract });
    };

    // Direction 1: a copy saved by the pre-F2 build, received by this (post-F2) build.
    {
      const defs = [...convertAll(old.contract), dangerZone("close-workspace", 1, "approved", false), dangerZone("close-workspace", 2, "draft", false, "Close workspace (two)")];
      const saved = await saveWith(defs, oldPackaged, old.contract);
      t.row("pre-F2 → post-F2: the pre-F2 build saves its compositions", [true, defs.length], [saved.ok, saved.ok ? saved.counts.versions : -1]);
      if (saved.ok) {
        t.row("pre-F2 → post-F2: the section states the pre-F2 digest", old.blocks.baseSha256, saved.section.baseSha256);
        const p = (await planRestore(text(projectFile("shadcn", saved.section, { contract: old.contract, profile: old.profile })), receivingEnv())) as Json;
        t.row("pre-F2 → post-F2: accepted, nothing refused, bound to shadcn/ui", [true, "accepted", 0, "shadcn"], [p.ok, p.report.section, p.report.refused.length, p.binding?.reference]);
        t.row("pre-F2 → post-F2: the release is reported as a different packaged version, the same stated version and label", ["different", "same", "same"], [p.report.release.packagedVersion, p.report.release.upstreamVersion, p.report.release.dspackFormat]);
        t.row("pre-F2 → post-F2: every version is planned", defs.length, p.records.versions.length + p.records.drafts.length);
        const opens = p.report.compositions.flatMap((c: Json) => c.versions.map((v: Json) => [c.composition, v.version, v.opens]));
        t.seen("pre-F2 → post-F2: versions that open here", `${opens.filter((o: unknown[]) => o[2]).length} of ${opens.length}; not opening: ${JSON.stringify(opens.filter((o: unknown[]) => !o[2]).map((o: unknown[]) => `${o[0]}@${o[1]}`))}`);
        t.row("pre-F2 → post-F2: the reviewer's pre-F2 composition (no actionVariant) opens here", [true, true], opens.filter((o: unknown[]) => o[0] === "close-workspace").map((o: unknown[]) => o[2]));
        t.row("pre-F2 → post-F2: the planned vocabulary is the copy's (pre-F2), not this build's", [dj(old.contract), false], [dj(p.project.vocab.contract), JSON.stringify(p.project.vocab.contract) === JSON.stringify(now.contract)]);
      }
    }
    // Direction 2: a copy saved by this (post-F2) build, received by the pre-F2 build.
    {
      const defs = [...(convertedExamples("shadcn") as unknown as Json[]), dangerZone("close-workspace", 1, "approved", false), dangerZone("close-workspace", 2, "approved", true), dangerZone("close-workspace", 3, "draft", true, "Close workspace (three)")];
      const saved = await saveWith(defs, here, now.contract as Json);
      t.row("post-F2 → pre-F2: this build saves its compositions", [true, defs.length], [saved.ok, saved.ok ? saved.counts.versions : -1]);
      if (saved.ok) {
        const body = text(projectFile("shadcn", saved.section));
        const p = (await planRestore(body, oldEnv)) as Json;
        t.row("post-F2 → pre-F2: accepted, nothing refused, bound to shadcn/ui", [true, "accepted", 0, "shadcn"], [p.ok, p.report.section, p.report.refused.length, p.binding?.reference]);
        t.row("post-F2 → pre-F2: reported as a different packaged version, the same stated version and label", ["different", "same", "same"], [p.report.release.packagedVersion, p.report.release.upstreamVersion, p.report.release.dspackFormat]);
        t.row("post-F2 → pre-F2: every version is planned, whether or not it opens there", defs.length, p.records.versions.length + p.records.drafts.length);
        const versions = p.report.compositions.flatMap((c: Json) => c.versions.map((v: Json) => ({ key: `${c.composition}@${v.version}`, opens: v.opens, identity: v.identity })));
        const closed = versions.filter((v: Json) => !v.opens);
        t.seen("post-F2 → pre-F2: versions that do not open under the pre-F2 contract", JSON.stringify(closed.map((v: Json) => v.key)));
        // The reviewer expected the versions that use F2's actionVariant not to open under the pre-F2 contract. They do:
        // the existing loader (`definitionIssues`, unchanged) does not judge a template's props against the contract;
        // that is the design check's job, which the planner must not run. Recorded as found, not as a defect of A6.2.
        t.seen("post-F2 → pre-F2: `opens` for close-workspace v1 (no actionVariant), v2 and v3 (with it), under the pre-F2 contract", JSON.stringify(["close-workspace@1", "close-workspace@2", "close-workspace@3"].map((k) => versions.find((v: Json) => v.key === k)?.opens)));
        t.row("post-F2 → pre-F2: the version without F2's prop opens there", true, versions.find((v: Json) => v.key === "close-workspace@1")?.opens);
        t.row("post-F2 → pre-F2: every version, F2's included, is still in the planned records", true, ["close-workspace@1", "close-workspace@2", "close-workspace@3"].every((k) => [...p.records.versions, ...p.records.drafts].some((d: Json) => `${d.id}@${d.version}` === k)));
        t.row("post-F2 → pre-F2: a version that does not open carries no identity", true, closed.every((v: Json) => v.identity === null));
        // A version that truly cannot be opened there (an intent the older contract lacks) is kept, unopened.
        const lacking = clone(saved.section) as unknown as Json;
        const target = lacking.items.find((i: Json) => i.composition === "close-workspace");
        target.versions[2].definition.states[0].purpose = "an-intent-neither-release-has";
        rehash(target);
        const q = (await planRestore(text(projectFile("shadcn", lacking)), oldEnv)) as Json;
        const v3 = q.report.compositions.find((c: Json) => c.composition === "close-workspace").versions.find((v: Json) => v.version === 3);
        t.row("post-F2 → pre-F2: a version the older build's loader cannot open is planned and kept: opens false, no identity, in the records", [0, false, null, true], [q.report.refused.length, v3.opens, v3.identity, q.records.drafts.some((d: Json) => d.id === "close-workspace" && d.version === 3)]);
        t.row("post-F2 → pre-F2: its content is byte-identical to what was saved (nothing rewritten to fit the older contract)", JSON.stringify(defs.find((d) => d.version === 2 && d.id === "close-workspace")), JSON.stringify(p.records.versions.find((d: Json) => d.id === "close-workspace" && d.version === 2)));
        // The same file on this build: all open.
        const same = (await planRestore(body, receivingEnv())) as Json;
        t.row("control: the same file on the build that saved it: same packaged version, everything opens", ["same", true], [same.report.release.packagedVersion, same.report.compositions.every((c: Json) => c.versions.every((v: Json) => v.opens))]);
      }
    }
    // A matching name is all a vocabulary needs to be read as that system: it does not establish authenticity.
    {
      const fake = clone(now.contract as Json);
      fake.description = "Not the packaged system at all.";
      fake.components = { card: fake.components.card };
      const saved = await saveWith([dangerZone("close-workspace", 1, "approved", true)], here, now.contract as Json);
      if (saved.ok) {
        const p = (await planRestore(text(projectFile("shadcn", saved.section, { contract: fake, profile: now.profile as Json })), receivingEnv())) as Json;
        t.seen("a vocabulary that only shares the name `shadcn/ui` (one component left)", p.ok ? `planned: section ${p.report.section}, binding ${JSON.stringify(p.binding)}, refused ${JSON.stringify(p.report.refused.map((r: Json) => r.code))}` : `refused: ${p.error}`);
        if (p.ok && p.report.section === "accepted") {
          t.row("…its compositions are judged against THIS build's packaged contract, not the travelling vocabulary (they open)", true, p.report.compositions.every((c: Json) => c.versions.every((v: Json) => v.opens)));
          t.row("…and nothing in the report calls the vocabulary the packaged system, verified or authentic", [], JSON.stringify(p.report).match(/verif|authentic|genuine|official/gi) ?? []);
        }
        const renamed = clone(now.contract as Json);
        renamed.name = "shadcn/ui (fork)";
        const q = (await planRestore(text(projectFile("shadcn", saved.section, { contract: renamed, profile: now.profile as Json })), receivingEnv())) as Json;
        t.row("control: a vocabulary with another name: the section is refused and the project is planned unbound with its vocabulary", ["refused", null, "shadcn/ui (fork)"], q.ok ? [q.report.section, q.binding, q.project.vocab.contract.name] : null);
        t.seen("…with", q.ok ? q.report.refused.map((r: Json) => r.code).join() : q.error);
      }
    }
    t.write("p6c-pre-and-post-f2.txt");
    expect(t.failed).toBe(0);
  });

  it("D: existing project content is carried for A6.3 as the existing import reads it", async () => {
    const t = new Table("probe 6d: vocabulary and profile, kept screens and their sources, preview registry, the twelve-step journey, block provenance");
    for (const ref of ["astryx", "shadcn"] as const) {
      const section = await savedWorld(ref);
      const contract = clone(binding(ref).contract as Json);
      // A kept screen with a recorded source, as an example in the travelling vocabulary.
      const kept = { ...clone(contract.examples[0]), id: "kept.review-screen", name: "A kept screen (ünï)", source: { kind: "example-replay", example: { id: contract.examples[0].id, name: contract.examples[0].name }, system: { name: contract.name } } };
      contract.examples.push(kept);
      const blockProvenance = { "kept.review-screen": { block: "records-table", version: 1, surface: "build.surface-7", expansionDigest: "c".repeat(64) } };
      const file = projectFile(ref, section, { contract, profile: binding(ref).profile as Json }, { blockProvenance });
      const body = text(file);
      const parsed = parseProjectImport(body) as Json;
      const p = (await planRestore(body, receivingEnv())) as Json;
      t.row(`${ref}: the shared parser accepts the file; so does the planner`, [true, true], [parsed.ok, p.ok]);
      t.row(`${ref}: name and description are the shared parser's`, [parsed.name, parsed.description], [p.project.name, p.project.description]);
      t.row(`${ref}: the vocabulary is the shared parser's, whole (contract, profile, preview registry)`, dj(parsed.vocab), dj(p.project.vocab));
      t.row(`${ref}: …which is the file's contract and profile, unchanged`, [dj(file.contract), dj(file.profile), file.previewRegistry], [dj(p.project.vocab.contract), dj(p.project.vocab.profile), p.project.vocab.previewRegistry]);
      t.row(`${ref}: the kept screen and its recorded source are in the planned vocabulary`, JSON.stringify(kept), JSON.stringify(p.project.vocab.contract.examples.find((e: Json) => e.id === "kept.review-screen")));
      t.row(`${ref}: the twelve-step journey is the shared parser's, all twelve steps in order`, [dj(parsed.flows), 12, JSON.stringify(twelveSteps(contract)[0]!.steps.map((s: Json) => s.id))], [dj(p.project.flows), p.project.flows[0].steps.length, JSON.stringify(p.project.flows[0].steps.map((s: Json) => s.id))]);
      t.row(`${ref}: block provenance is carried exactly as the file holds it`, JSON.stringify(blockProvenance), JSON.stringify(p.project.blockProvenance));
      // The same content when the section is refused or absent: nothing of the project is lost with it.
      const refusedFile = clone(file);
      refusedFile.compositions.hashForm = "sha256:other/1";
      const r = (await planRestore(text(refusedFile), receivingEnv())) as Json;
      t.row(`${ref}: with the section refused, the project content is still all carried, unbound`, ["refused", null, dj(p.project)], [r.report.section, r.binding, dj(r.project)]);
      const absent = clone(file);
      delete absent.compositions;
      const a = (await planRestore(text(absent), receivingEnv())) as Json;
      t.row(`${ref}: with no section, the same`, ["absent", null, dj(p.project)], [a.report.section, a.binding, dj(a.project)]);
      // What block provenance is NOT: validated here. The existing import's own test is `raw && typeof raw === "object"`.
      for (const [label, value] of [["an array", [1, 2]], ["a string", "text"], ["null", null], ["a number", 7], ["an object with anything in it", { anything: { at: "all" } }]] as const) {
        const f = clone(file);
        f.blockProvenance = value;
        const q = (await planRestore(text(f), receivingEnv())) as Json;
        t.row(`${ref}: blockProvenance given as ${label}: carried exactly when the existing import's own test (truthy and typeof object) holds`, !!value && typeof value === "object" ? JSON.stringify(value) : undefined, q.ok ? (q.project.blockProvenance === undefined ? undefined : JSON.stringify(q.project.blockProvenance)) : "refused");
      }
    }
    t.note("Block provenance is carried, not validated: its validation stays with the existing experimental import path (app/block-provenance.ts via app/state.tsx). This probe does not claim new validation of the outer project format.");
    t.write("p6d-project-content-carried.txt");
    expect(t.failed).toBe(0);
  });
});
