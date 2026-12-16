/**
 * A6.2 independent review, probe 2 (D3, D4): the complete disposition matrix of A6.2-ARCHITECTURE.md section 8,
 * exercised through `planRestore` with the DEFAULT receiving environment (`receivingEnv()`), the real unchanged shared
 * project parser, and files built by the real exporter around sections the candidate's saver wrote from the reviewer's
 * own stored worlds. Every edited file's hashes are recomputed with the reviewer's independent hashing (review-world.ts),
 * never with hash.ts.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../lib/toolchain.mjs";
import { compositionsInFile, parseProjectImport } from "../app/project-portability";
import { loadLibrary, promotionBlockers } from "../experimental/workspace/runtime";
import { writeRecord } from "../experimental/workspace/storage";
import { packagedReferences, receivingEnv } from "../experimental/portability/env";
import { planRestore } from "../experimental/portability/plan";
import { buildCompositionsSection } from "../experimental/portability/save";
import { astryxWorld, binding, clone, fourReader, H, mem, projectFile, rehash, scoped, shadcnWorld, Table, text, type Json, type Ref } from "./review-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const sections: Partial<Record<Ref, Json>> = {};
async function section(ref: Ref): Promise<Json> {
  if (!sections[ref]) {
    const store = scoped(mem(), `review-${ref}`, ref);
    await (ref === "astryx" ? astryxWorld : shadcnWorld)(store, `review-${ref}`);
    const packaged = packagedReferences();
    const r = await buildCompositionsSection({ reference: ref, baseSha256: packaged[ref].baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(store), packaged, vocabulary: binding(ref).contract as Json });
    if (!r.ok) throw new Error(`save stopped: ${JSON.stringify(r.stops)}`);
    sections[ref] = r.section as unknown as Json;
  }
  return clone(sections[ref]!);
}
const fileOf = async (ref: Ref) => projectFile(ref, await section(ref));
/** The composition under test in each system (three finalized and a draft; two finalized and a draft), and the others. */
const TARGET: Record<Ref, string> = { astryx: "hotel-results", shadcn: "close-workspace" };
const item = (f: Json, id: string): Json => f.compositions.items.find((i: Json) => i.composition === id);
const pos = (f: Json, id: string): number => f.compositions.items.findIndex((i: Json) => i.composition === id);

type Summary = { ok: boolean; error?: string; section?: string; binding?: unknown; refused?: unknown[]; planned?: string[]; flows?: number; promotions?: number; conversions?: number };
async function summarize(t: string): Promise<Summary> {
  const p = await planRestore(t, receivingEnv());
  if (!p.ok) return { ok: false, error: p.error };
  return {
    ok: true,
    section: p.report.section,
    binding: p.binding,
    refused: p.report.refused,
    planned: p.report.compositions.map((c) => c.composition).sort(),
    flows: p.project.flows[0]?.steps.length ?? 0,
    promotions: p.records.promotions.length,
    conversions: p.records.conversions.length,
  };
}

describe("probe 2: the disposition matrix (section 8)", () => {
  it("8.1 file level: the shared parser's refusal, in its words; nothing planned", async () => {
    const t = new Table("probe 2a: file level (section 8.1): planRestore against parseProjectImport, the real shared parser");
    const f = await fileOf("shadcn");
    const cases: Array<[string, string]> = [
      ["not JSON", "{ not json"],
      ["a truncated file", text(f).slice(0, Math.floor(text(f).length / 2))],
      ["an array", "[]"],
      ["a string", '"x"'],
      ["null", "null"],
      ["another format version", JSON.stringify({ ...f, composerProjectExport: "0.2" })],
      ["no format marker", JSON.stringify({ ...f, composerProjectExport: undefined })],
      ["no contract", JSON.stringify({ ...f, contract: undefined })],
      ["no profile", JSON.stringify({ ...f, profile: undefined })],
      ["no components", JSON.stringify({ ...f, contract: { ...f.contract, components: undefined } })],
      ["an invalid profile", JSON.stringify({ ...f, profile: { nonsense: true } })],
      ["flows not a list", JSON.stringify({ ...f, flows: {} })],
      ["a malformed flow", JSON.stringify({ ...f, flows: [{ id: 1 }] })],
    ];
    for (const [label, body] of cases) {
      const shared = parseProjectImport(body);
      t.row(`${label}: the shared parser refuses`, false, shared.ok);
      t.row(`${label}: planRestore returns exactly that refusal and nothing else`, { ok: false, error: (shared as { error: string }).error }, await planRestore(body, receivingEnv()));
    }
    t.write("p2a-file-level.txt");
    expect(t.failed).toBe(0);
  });

  it("8.1 section level: the section refused, the project planned unbound with its journeys", async () => {
    const t = new Table("probe 2b: section level (section 8.1), shadcn/ui and Astryx");
    for (const ref of ["shadcn", "astryx"] as const) {
      const all = (await section(ref)).items.map((i: Json) => i.composition).sort();
      const refusedSection = (code: string): Summary => ({ ok: true, section: "refused", binding: null, refused: [{ scope: "section", code }], planned: [], flows: 12, promotions: 0, conversions: 0 });
      const saved = await section(ref);
      const counts = { promotions: saved.items.filter((i: Json) => i.promotedFrom).length, conversions: saved.items.filter((i: Json) => i.convertedFrom).length };
      const accepted = (planned: string[] = all, extra: Partial<Summary> = {}): Summary => ({ ok: true, section: "accepted", binding: { reference: ref }, refused: [], planned, flows: 12, ...counts, ...extra });
      const rows: Array<[string, (f: Json) => void | Json, Summary]> = [
        ["the saver's own section", () => {}, accepted()],
        ["no compositions key", (f) => void delete f.compositions, { ok: true, section: "absent", binding: null, refused: [], planned: [], flows: 12, promotions: 0, conversions: 0 }],
        ["section null", (f) => void (f.compositions = null), refusedSection("section-not-object")],
        ["section an array", (f) => void (f.compositions = []), refusedSection("section-not-object")],
        ["section a non-empty array", (f) => void (f.compositions = [f.compositions]), refusedSection("section-not-object")],
        ["section a string", (f) => void (f.compositions = "x"), refusedSection("section-not-object")],
        ["section a number", (f) => void (f.compositions = 7), refusedSection("section-not-object")],
        ["section true", (f) => void (f.compositions = true), refusedSection("section-not-object")],
        ["section {}", (f) => void (f.compositions = {}), refusedSection("section-missing-field")],
        ["no reference", (f) => void delete f.compositions.reference, refusedSection("section-missing-field")],
        ["no baseSha256", (f) => void delete f.compositions.baseSha256, refusedSection("section-missing-field")],
        ["no hashForm", (f) => void delete f.compositions.hashForm, refusedSection("section-missing-field")],
        ["no items", (f) => void delete f.compositions.items, refusedSection("section-missing-field")],
        ["unknown key: authority", (f) => void (f.compositions.authority = { approved: ["x@1"] }), refusedSection("section-unknown-key")],
        ["unknown key: approvals", (f) => void (f.compositions.approvals = []), refusedSection("section-unknown-key")],
        ["unknown key: sectionHash", (f) => void (f.compositions.sectionHash = "0".repeat(64)), refusedSection("section-unknown-key")],
        ["reference unknown: material", (f) => void (f.compositions.reference = "material"), refusedSection("reference-unknown")],
        ["reference unknown: the label instead of the id", (f) => void (f.compositions.reference = ref === "shadcn" ? "shadcn/ui" : "Astryx"), refusedSection("reference-unknown")],
        ["reference not a string", (f) => void (f.compositions.reference = 1), refusedSection("reference-unknown")],
        ["hashForm unknown: /2", (f) => void (f.compositions.hashForm = "sha256:json-stringify/2"), refusedSection("hash-form-unknown")],
        ["hashForm unknown: canonical", (f) => void (f.compositions.hashForm = "sha256:jcs/1"), refusedSection("hash-form-unknown")],
        ["base digest uppercase", (f) => void (f.compositions.baseSha256 = f.compositions.baseSha256.toUpperCase().replace(/[0-9]/g, "A")), refusedSection("base-malformed")],
        ["base digest 63 characters", (f) => void (f.compositions.baseSha256 = "a".repeat(63)), refusedSection("base-malformed")],
        ["base digest a number", (f) => void (f.compositions.baseSha256 = 1), refusedSection("base-malformed")],
        ["previousBases empty", (f) => void (f.compositions.previousBases = []), refusedSection("history-malformed")],
        ["previousBases nine", (f) => void (f.compositions.previousBases = Array.from({ length: 9 }, (_, i) => String(i).repeat(64))), refusedSection("history-malformed")],
        ["previousBases repeated", (f) => void (f.compositions.previousBases = ["a".repeat(64), "a".repeat(64)]), refusedSection("history-malformed")],
        ["previousBases not hex", (f) => void (f.compositions.previousBases = ["g".repeat(64)]), refusedSection("history-malformed")],
        ["previousBases a string", (f) => void (f.compositions.previousBases = "a".repeat(64)), refusedSection("history-malformed")],
        ["previousBases null", (f) => void (f.compositions.previousBases = null), refusedSection("history-malformed")],
        ["flag false", (f) => void (f.compositions.previousBasesIncomplete = false), refusedSection("history-malformed")],
        ["flag a string", (f) => void (f.compositions.previousBasesIncomplete = "true"), refusedSection("history-malformed")],
        ["flag 1", (f) => void (f.compositions.previousBasesIncomplete = 1), refusedSection("history-malformed")],
        ["items an object", (f) => void (f.compositions.items = {}), refusedSection("items-not-array")],
        ["items null", (f) => void (f.compositions.items = null), refusedSection("items-not-array")],
        ["vocabulary has no name", (f) => void delete f.contract.name, refusedSection("vocabulary-unnamed")],
        ["vocabulary name empty", (f) => void (f.contract.name = ""), refusedSection("vocabulary-unnamed")],
        ["vocabulary name a number", (f) => void (f.contract.name = 5), refusedSection("vocabulary-unnamed")],
        ["vocabulary renamed", (f) => void (f.contract.name = "Acme"), refusedSection("vocabulary-other-system")],
        ["vocabulary name in another case", (f) => void (f.contract.name = String(f.contract.name).toUpperCase()), refusedSection("vocabulary-other-system")],
        ["vocabulary name with a trailing space", (f) => void (f.contract.name = `${f.contract.name} `), refusedSection("vocabulary-other-system")],
        ["the other system's reference with this vocabulary", (f) => void (f.compositions.reference = ref === "shadcn" ? "astryx" : "shadcn"), refusedSection("vocabulary-other-system")],
        ["the other system's whole vocabulary", (f) => void ((f.contract = clone(binding(ref === "shadcn" ? "astryx" : "shadcn").contract)), (f.profile = clone(binding(ref === "shadcn" ? "astryx" : "shadcn").profile))), refusedSection("vocabulary-other-system")],
        ["items empty", (f) => void (f.compositions.items = []), accepted([], { promotions: 0, conversions: 0 })],
        ["a different valid base digest", (f) => void (f.compositions.baseSha256 = "d".repeat(64)), accepted()],
        ["a different upstream version", (f) => void (f.contract.version = "99.0.0"), accepted()],
        ["no upstream version stated", (f) => void delete f.contract.version, accepted()],
        ["a different DSPack format label", (f) => void (f.contract.dspack = "0.9"), accepted()],
        ["no DSPack format label", (f) => void delete f.contract.dspack, accepted()],
        ["version, format and digest all different", (f) => void ((f.contract.version = "1.0.0"), (f.contract.dspack = "1.0"), (f.compositions.baseSha256 = "e".repeat(64))), accepted()],
        ["a valid history and flag", (f) => void ((f.compositions.previousBases = ["a".repeat(64), "b".repeat(64)]), (f.compositions.previousBasesIncomplete = true)), accepted()],
      ];
      for (const [label, edit, expected] of rows) {
        const f = await fileOf(ref);
        edit(f);
        t.row(`${ref}: ${label}`, expected, await summarize(text(f)));
      }
      // What the report says of a release difference, and that it never refuses for it.
      const f = await fileOf(ref);
      f.contract.version = "99.0.0";
      f.contract.dspack = "0.9";
      f.compositions.baseSha256 = "d".repeat(64);
      const p = await planRestore(text(f), receivingEnv());
      t.row(`${ref}: the three differences are reported, none refused`, ["different", "different", "different", 0], p.ok ? [p.report.release?.packagedVersion, p.report.release?.upstreamVersion, p.report.release?.dspackFormat, p.report.refused.length] : "refused");
    }
    t.write("p2b-section-level.txt");
    expect(t.failed).toBe(0);
  });

  it("8.2 composition level: that item refused by name, every other planned", async () => {
    const t = new Table("probe 2c: composition level (section 8.2), shadcn/ui and Astryx. Recomputed hashes are the reviewer's own.");
    for (const ref of ["shadcn", "astryx"] as const) {
      const id = TARGET[ref];
      const base = await fileOf(ref);
      const all: string[] = base.compositions.items.map((i: Json) => i.composition).sort();
      const others = all.filter((c) => c !== id);
      const at = pos(base, id);
      const vs: number[] = item(base, id).versions.map((v: Json) => v.definition.version);
      const top = vs[vs.length - 1]!; // the draft
      const fin: number[] = item(base, id).finalized;
      const label = ref === "shadcn" ? "shadcn/ui" : "Astryx";
      const other = ref === "shadcn" ? "Astryx" : "shadcn/ui";
      const R = (code: string, extra: Json = {}) => [{ scope: "composition", code, position: at, composition: id, ...extra }];
      const anon = (code: string) => [{ scope: "composition", code, position: at }];
      type Row = [string, (i: Json, f: Json) => void, unknown[], boolean?];
      const rows: Row[] = [
        // shape
        ["item null", (_i, f) => void (f.compositions.items[at] = null), anon("item-not-object")],
        ["item a string", (_i, f) => void (f.compositions.items[at] = "x"), anon("item-not-object")],
        ["item an array", (_i, f) => void (f.compositions.items[at] = [f.compositions.items[at]]), anon("item-not-object")],
        ["unknown key: approvals", (i) => void (i.approvals = [{ version: 1 }]), R("item-unknown-key")],
        ["unknown key: approvedAt", (i) => void (i.approvedAt = "2026-01-01"), R("item-unknown-key")],
        ["unknown key: authority", (i) => void (i.authority = {}), R("item-unknown-key")],
        ["unknown key: withdrawn", (i) => void (i.withdrawn = false), R("item-unknown-key")],
        ["missing: itemHash", (i) => void delete i.itemHash, R("item-missing-field")],
        ["missing: finalized", (i) => void delete i.finalized, R("item-missing-field")],
        ["missing: versions", (i) => void delete i.versions, R("item-missing-field")],
        ["missing: composition", (i) => void delete i.composition, anon("item-missing-field")],
        ["id not a composition id", (i) => void (i.composition = "Not An Id"), anon("item-id-invalid")],
        ["id a number", (i) => void (i.composition = 7), anon("item-id-invalid")],
        ["versions empty", (i) => void (i.versions = []), R("versions-empty")],
        ["versions not a list", (i) => void (i.versions = {}), R("versions-empty")],
        ["version entry: unknown key approvedAt", (i) => void (i.versions[0].approvedAt = "now"), R("version-entry-malformed")],
        ["version entry: unknown key status", (i) => void (i.versions[0].status = "approved"), R("version-entry-malformed")],
        ["version entry: no contentHash", (i) => void delete i.versions[0].contentHash, R("version-entry-malformed")],
        ["version entry: no definition", (i) => void delete i.versions[0].definition, R("version-entry-malformed")],
        ["version entry: definition an array", (i) => void (i.versions[0].definition = []), R("version-entry-malformed")],
        ["version entry: definition null", (i) => void (i.versions[0].definition = null), R("version-entry-malformed")],
        ["version entry: a string", (i) => void (i.versions[0] = "x"), R("version-entry-malformed")],
        ["version number 0", (i) => void (i.versions[0].definition.version = 0), R("version-number-invalid")],
        ["version number -1", (i) => void (i.versions[0].definition.version = -1), R("version-number-invalid")],
        ["version number 1.5", (i) => void (i.versions[0].definition.version = 1.5), R("version-number-invalid")],
        ['version number "1"', (i) => void (i.versions[0].definition.version = "1"), R("version-number-invalid")],
        ["version number absent", (i) => void delete i.versions[0].definition.version, R("version-number-invalid")],
        ["version number 2^53 (unsafe)", (i) => void (i.versions[i.versions.length - 1].definition.version = 2 ** 53), R("version-number-invalid")],
        ["version number 2^53 + 2 (unsafe)", (i) => void (i.versions[i.versions.length - 1].definition.version = 2 ** 53 + 2), R("version-number-invalid")],
        ["contentHash uppercase", (i) => void (i.versions[1].contentHash = "A".repeat(64)), R("content-hash-malformed", { version: vs[1] })],
        ["contentHash short", (i) => void (i.versions[0].contentHash = "ab"), R("content-hash-malformed", { version: vs[0] })],
        ["contentHash a number", (i) => void (i.versions[0].contentHash = 1), R("content-hash-malformed", { version: vs[0] })],
        ["itemHash malformed", (i) => void (i.itemHash = "xyz"), R("item-hash-malformed")],
        ["itemHash null", (i) => void (i.itemHash = null), R("item-hash-malformed")],
        ["finalized not a list", (i) => void (i.finalized = "1"), R("finalized-malformed")],
        ["finalized holds a string", (i) => void (i.finalized = ["1"]), R("finalized-malformed")],
        ["finalized holds 0", (i) => void (i.finalized = [0]), R("finalized-malformed")],
        ["finalized holds 1.5", (i) => void (i.finalized = [1.5]), R("finalized-malformed")],
        ["finalized holds 2^53 (unsafe)", (i) => void (i.finalized = [2 ** 53]), R("finalized-malformed")],
        // damage: the hashes speak first
        ["one character of a definition changed", (i) => void (i.versions[1].definition.summary += "."), R("content-hash-mismatch", { version: vs[1] })],
        ["a version's number changed inside its definition", (i) => void (i.versions[1].definition.version = 77), R("content-hash-mismatch", { version: 77 })],
        ["a definition's keys reordered", (i) => void (i.versions[0].definition = Object.fromEntries(Object.entries(i.versions[0].definition).reverse())), R("content-hash-mismatch", { version: vs[0] })],
        ["a free-form record's keys reordered", (i) => void (i.versions[0].definition.states[0].template = Object.fromEntries(Object.entries(i.versions[0].definition.states[0].template).reverse())), R("content-hash-mismatch", { version: vs[0] })],
        ["a defaulted field removed", (i) => void delete i.versions[0].definition.inputs, R("content-hash-mismatch", { version: vs[0] })],
        ["the item's id changed (hashes untouched)", (i) => void (i.composition = "renamed-item"), [{ scope: "composition", code: "item-hash-mismatch", position: at, composition: "renamed-item" }]],
        ["a finalized number removed", (i) => void i.finalized.pop(), R("item-hash-mismatch")],
        ["the draft's number added to finalized", (i) => void i.finalized.push(top), R("item-hash-mismatch")],
        ["finalized emptied", (i) => void (i.finalized = []), R("item-hash-mismatch")],
        ["finalized reordered", (i) => void i.finalized.reverse(), R("item-hash-mismatch")],
        ["the draft's version entry deleted", (i) => void i.versions.pop(), R("item-hash-mismatch")],
        ["the first version entry deleted", (i) => void i.versions.shift(), R("item-hash-mismatch")],
        ["version entries reordered", (i) => void i.versions.reverse(), R("item-hash-mismatch")],
        ["conversion provenance deleted", (i) => void delete i.convertedFrom, R("item-hash-mismatch")],
        ["conversion provenance changed", (i) => void (i.convertedFrom.screen.name += "!"), R("item-hash-mismatch")],
        ["promotion provenance added", (i) => void (i.promotedFrom = { block: "b", version: 1, reference: label }), R("item-hash-mismatch")],
        ["a contentHash swapped for another valid one", (i) => void (i.versions[0].contentHash = i.versions[1].contentHash), R("content-hash-mismatch", { version: vs[0] })],
        // rules, reached only with both hashes recomputed
        ["status present in a travelling definition (draft)", (i) => void ((i.versions[i.versions.length - 1].definition.status = "draft"), rehash(i)), R("definition-status-present", { version: top })],
        ["status approved present in a travelling definition", (i) => void ((i.versions[0].definition.status = "approved"), rehash(i)), R("definition-status-present", { version: vs[0] })],
        ["a definition's id differs from its item's", (i) => void ((i.versions[0].definition.id = "someone-else"), rehash(i)), R("definition-id-mismatch", { version: vs[0] })],
        ["two versions with one number", (i) => void ((i.versions[1].definition.version = vs[0]), rehash(i)), R("versions-not-ascending")],
        ["versions descending", (i) => void (i.versions.reverse(), rehash(i)), R("versions-not-ascending")],
        ["finalized descending", (i) => void (i.finalized.reverse(), rehash(i)), R("finalized-malformed")],
        ["finalized repeats a number", (i) => void (i.finalized.push(i.finalized[i.finalized.length - 1]), rehash(i)), R("finalized-malformed")],
        ["finalized names a version that is not there", (i) => void (i.finalized.push(top + 40), rehash(i)), R("finalized-unknown-version", { version: top + 40 })],
        ["two versions not finalized", (i) => void (i.finalized.pop(), rehash(i)), R("more-than-one-draft")],
        ["a draft below a finalized version", (i) => void ((i.finalized = i.versions.map((v: Json) => v.definition.version).filter((n: number) => n !== vs[0])), rehash(i)), R("draft-not-highest", { version: vs[0] })],
        ["a definition with an unknown key", (i) => void ((i.versions[0].definition.approvedAt = "2026"), rehash(i)), R("definition-unrepresentable", { version: vs[0] })],
        ["a definition with a field of a later schema", (i) => void ((i.versions[0].definition.states[0].transition = { to: "x" }), rehash(i)), R("definition-unrepresentable", { version: vs[0] })],
        ["a definition missing a required field", (i) => void (delete i.versions[0].definition.summary, rehash(i)), R("definition-unrepresentable", { version: vs[0] })],
        ["a definition with upcastFrom", (i) => void ((i.versions[0].definition.upcastFrom = { block: "x", version: 1 }), rehash(i)), R("definition-unrepresentable", { version: vs[0] })],
        // promotion entries: the whole composition, finalized versions included
        ["promotion entry: version a string", (i) => void ((i.promotedFrom = { block: "b", version: "1", reference: label }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: version 0", (i) => void ((i.promotedFrom = { block: "b", version: 0, reference: label }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: version 2^53 (unsafe)", (i) => void ((i.promotedFrom = { block: "b", version: 2 ** 53, reference: label }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: unknown key", (i) => void ((i.promotedFrom = { block: "b", version: 1, reference: label, resolved: true }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: unknown key composition", (i) => void ((i.promotedFrom = { composition: i.composition, block: "b", version: 1, reference: label }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: no block", (i) => void ((i.promotedFrom = { version: 1, reference: label }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: block a number", (i) => void ((i.promotedFrom = { block: 5, version: 1, reference: label }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: no reference", (i) => void ((i.promotedFrom = { block: "b", version: 1 }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: null", (i) => void ((i.promotedFrom = null), rehash(i)), R("promotion-malformed")],
        ["promotion entry: an array", (i) => void ((i.promotedFrom = []), rehash(i)), R("promotion-malformed")],
        ["promotion entry: a string", (i) => void ((i.promotedFrom = "b@1"), rehash(i)), R("promotion-malformed")],
        ["promotion entry: source null", (i) => void ((i.promotedFrom = { block: "b", version: 1, reference: label, source: null }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: source with a bad digest", (i) => void ((i.promotedFrom = { block: "b", version: 1, reference: label, source: { surface: "s", expansionDigest: "zz" } }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: source with a bad surface id", (i) => void ((i.promotedFrom = { block: "b", version: 1, reference: label, source: { surface: "a b", expansionDigest: "1".repeat(64) } }), rehash(i)), R("promotion-malformed")],
        ["promotion entry: source with an unknown key", (i) => void ((i.promotedFrom = { block: "b", version: 1, reference: label, source: { surface: "s", expansionDigest: "1".repeat(64), approved: true } }), rehash(i)), R("promotion-malformed")],
        ["promotion entry naming the other design system", (i) => void ((i.promotedFrom = { block: "b", version: 1, reference: other }), rehash(i)), R("promotion-other-system")],
        ["promotion entry naming the reference id, not its label", (i) => void ((i.promotedFrom = { block: "b", version: 1, reference: ref }), rehash(i)), R("promotion-other-system")],
      ];
      for (const [name, edit, refused] of rows) {
        const f = clone(base);
        edit(item(f, id) ?? f.compositions.items[at], f);
        const got = await summarize(text(f));
        t.row(`${ref}: ${name}`, { section: "accepted", bound: { reference: ref }, refused, planned: others }, { section: got.section, bound: got.binding, refused: got.refused, planned: got.planned });
      }

      // Several changed versions: each is named.
      const many = clone(base);
      item(many, id).versions[0].definition.name += "x";
      item(many, id).versions[1].definition.name += "y";
      t.row(`${ref}: two changed versions are each named`, [...R("content-hash-mismatch", { version: vs[0] }), ...R("content-hash-mismatch", { version: vs[1] })], (await summarize(text(many))).refused);

      // A promotion entry that refuses: no version of the composition, finalized or draft, is planned.
      const gate = clone(base);
      item(gate, id).promotedFrom = { block: "b", version: "1", reference: label };
      rehash(item(gate, id));
      const pg = await planRestore(text(gate), receivingEnv());
      t.row(`${ref}: a malformed promotion entry: none of its ${fin.length} finalized versions or its draft is planned`, [0, 0, 0], pg.ok ? [pg.records.versions.filter((d) => d.id === id).length, pg.records.drafts.filter((d) => d.id === id).length, pg.records.promotions.filter((p) => p.composition === id).length] : "refused");
      t.row(`${ref}: and no conversion entry of it is planned`, 0, pg.ok ? pg.records.conversions.filter((c) => c.composition === id).length : "refused");
    }
    t.write("p2c-composition-level.txt");
    expect(t.failed).toBe(0);
  });

  it("8.2 duplicates: every item sharing an id is refused, whichever is valid, before anything is read of them", async () => {
    const t = new Table("probe 2d: duplicate composition items (A6-D9, A6.2-D4)");
    for (const ref of ["shadcn", "astryx"] as const) {
      const id = TARGET[ref];
      const base = await fileOf(ref);
      const others = base.compositions.items.map((i: Json) => i.composition).filter((c: string) => c !== id).sort();
      const dup = (n: number) => ({ scope: "composition", code: "duplicate-composition", position: n, composition: id });
      const valid = () => clone(item(base, id));
      const arrangements: Array<[string, (f: Json) => void]> = [
        ["two identical valid copies", (f) => void f.compositions.items.push(valid())],
        ["valid first, a damaged copy last", (f) => void f.compositions.items.push({ ...valid(), itemHash: "0".repeat(64) })],
        ["a damaged copy first, valid last", (f) => void (f.compositions.items.unshift({ ...valid(), itemHash: "0".repeat(64) }))],
        ["valid and a copy that is only an id", (f) => void f.compositions.items.push({ composition: id })],
        ["valid and a copy with an unknown key", (f) => void f.compositions.items.push({ ...valid(), approvals: [] })],
        ["valid and a copy without its promotion-relevant content (a different, recomputed item)", (f) => void f.compositions.items.push(rehash({ composition: id, versions: [valid().versions[0]], finalized: [] }))],
        ["three copies, one altered", (f) => void f.compositions.items.push(valid(), { ...valid(), finalized: [] })],
      ];
      for (const [label, arrange] of arrangements) {
        const f = clone(base);
        arrange(f);
        const positions = f.compositions.items.map((i: Json, n: number) => (i && i.composition === id ? n : -1)).filter((n: number) => n >= 0);
        const got = await summarize(text(f));
        t.row(`${ref}: ${label}`, { refused: positions.map(dup), planned: others }, { refused: got.refused, planned: got.planned });
        const p = await planRestore(text(f), receivingEnv());
        t.row(`${ref}: ${label}: no record of it is planned`, 0, p.ok ? [...p.records.versions, ...p.records.drafts].filter((d) => d.id === id).length + p.records.conversions.filter((c) => c.composition === id).length + p.records.promotions.filter((x) => x.composition === id).length : "refused");
      }
    }
    t.write("p2d-duplicates.txt");
    expect(t.failed).toBe(0);
  });

  it("D2: numbers the form cannot write back, and unsafe integers, in a file's text", async () => {
    const t = new Table("probe 2e: non-finite and unsafe numbers in the file text (A6.2-D2's qualification)");
    for (const ref of ["shadcn", "astryx"] as const) {
      const id = TARGET[ref];
      const base = await fileOf(ref);
      const at = pos(base, id);
      const others = base.compositions.items.map((i: Json) => i.composition).filter((c: string) => c !== id).sort();
      const MARK = 8642097531;
      const inject = (edit: (i: Json) => void, literal: string, recompute = true): string => {
        const f = clone(base);
        edit(item(f, id));
        if (recompute) rehash(item(f, id));
        const body = text(f);
        if (!body.includes(String(MARK))) throw new Error("marker not placed");
        return body.replace(new RegExp(String(MARK), "g"), literal);
      };
      const R = (code: string) => [{ scope: "composition", code, position: at, composition: id }];
      const cases: Array<[string, string, unknown[]]> = [
        ["1e400 in a template's free-form props", inject((i) => void (i.versions[0].definition.states[0].template.reviewNumber = MARK), "1e400"), R("number-not-representable")],
        ["-1e400 in a scenario's data", inject((i) => void (i.versions[0].definition.scenarios[0].data.n = MARK), "-1e400"), R("number-not-representable")],
        ["2e308 deep in a nested array", inject((i) => void (i.versions[0].definition.scenarios[0].data.deep = [[{ n: MARK }]]), "2e308"), R("number-not-representable")],
        ["1e400 in a conversion entry (an unknown key there)", inject((i) => void (i.convertedFrom.extra = MARK), "1e400"), R("number-not-representable")],
        ["1e400 as a promotion entry's version", inject((i) => void (i.promotedFrom = { block: "b", version: MARK, reference: ref === "shadcn" ? "shadcn/ui" : "Astryx" }), "1e400"), R("number-not-representable")],
        ["1e400 as a definition's version", inject((i) => void (i.versions[0].definition.version = MARK), "1e400"), R("version-number-invalid")],
        ["1e400 in finalized", inject((i) => void (i.finalized = [MARK]), "1e400"), R("finalized-malformed")],
        ["9007199254740993 as the draft's version (rounds to 2^53)", inject((i) => void (i.versions[i.versions.length - 1].definition.version = MARK), "9007199254740993"), R("version-number-invalid")],
        ["9007199254740993 in finalized", inject((i) => void (i.finalized = [MARK]), "9007199254740993"), R("finalized-malformed")],
        // The hashes here were taken over the marker, so the changed (finite) number is seen by the item hash first: hashes
        // before rules. The same entry with its hashes recomputed is `promotion-malformed` (probe 2c, "version 2^53").
        ["9007199254740993 as a promotion entry's version, hashes taken before the change", inject((i) => void (i.promotedFrom = { block: "b", version: MARK, reference: ref === "shadcn" ? "shadcn/ui" : "Astryx" }), "9007199254740993"), R("item-hash-mismatch")],
      ];
      for (const [label, body, refused] of cases) {
        const got = await summarize(body);
        t.row(`${ref}: ${label}`, { refused, planned: others }, { refused: got.refused, planned: got.planned });
      }
      // The parsed value never reaches a hash as null: a file whose hash was computed over `null` in that place is refused all the same.
      const f = clone(base);
      item(f, id).versions[0].definition.scenarios[0].data.n = null;
      rehash(item(f, id)); // hashes are over null
      const withNull = text(f);
      const overflow = withNull.replace('"n": null', '"n": 1e400');
      t.row(`${ref}: the null-hashed file itself is accepted (control)`, [], (await summarize(withNull)).refused);
      t.row(`${ref}: 1e400 where the hashes were taken over null: refused, not accepted as null`, R("number-not-representable"), overflow === withNull ? "not injected" : (await summarize(overflow)).refused);
      // A finite large exponent is not an overflow.
      const fine = inject((i) => void (i.versions[0].definition.scenarios[0].data.n = MARK), "1e300", false);
      t.row(`${ref}: 1e300 (finite) with hashes not recomputed: a hash mismatch, not a number refusal`, "content-hash-mismatch", ((await summarize(fine)).refused?.[0] as Json)?.code);
    }
    t.write("p2e-numbers.txt");
    expect(t.failed).toBe(0);
  });

  it("8.3 version and provenance entries", async () => {
    const t = new Table("probe 2f: version and provenance entries (section 8.3)");
    for (const ref of ["shadcn", "astryx"] as const) {
      const id = TARGET[ref];
      const base = await fileOf(ref);
      const at = pos(base, id);
      const all = base.compositions.items.map((i: Json) => i.composition).sort();
      // Malformed conversion entries: dropped and named; the composition, every version of it, is planned.
      const bad: Array<[string, (c: Json) => unknown]> = [
        ["a project id", (c) => ({ ...c, project: "p-123" })],
        ["an unknown key", (c) => ({ ...c, report: { rows: [] } })],
        ["a bad date", (c) => ({ ...c, at: "yesterday" })],
        ["an impossible date", (c) => ({ ...c, at: "2026-13-45T10:00:00Z" })],
        ["a date without Z", (c) => ({ ...c, at: "2026-11-02T08:15:30" })],
        ["no screen", (c) => ({ at: c.at, surface: c.surface })],
        ["a screen with an unknown key", (c) => ({ ...c, screen: { ...c.screen, surface: {} } })],
        ["a screen name of control characters", (c) => ({ ...c, screen: { ...c.screen, name: "a\u0007b" } })],
        ["a screen id with a space", (c) => ({ ...c, screen: { ...c.screen, id: "a b" } })],
        ["another digest form", (c) => ({ ...c, surface: { ...c.surface, form: "sha256:json-stringify/1" } })],
        ["a malformed digest", (c) => ({ ...c, surface: { ...c.surface, sha256: "12" } })],
        ["a malformed source", (c) => ({ ...c, source: { kind: "nonsense" } })],
        ["null", () => null],
        ["a string", () => "converted"],
      ];
      for (const [label, change] of bad) {
        const f = clone(base);
        const i = item(f, id);
        i.convertedFrom = change(i.convertedFrom ?? { screen: { id: "k", name: "K" }, at: "2026-11-02T08:15:30.250Z", surface: { form: "sha256:loader-json/1", sha256: "7".repeat(64) } });
        rehash(i);
        const p = await planRestore(text(f), receivingEnv());
        t.row(`${ref}: conversion entry with ${label}: dropped and named; the composition is planned whole`, { refused: [{ scope: "conversion", code: "conversion-malformed", position: at, composition: id }], planned: all, versions: i.versions.length, conversionsOfIt: 0 }, p.ok ? { refused: p.report.refused, planned: p.report.compositions.map((c) => c.composition).sort(), versions: [...p.records.versions, ...p.records.drafts].filter((d) => d.id === id).length, conversionsOfIt: p.records.conversions.filter((c) => c.composition === id).length } : "refused");
      }
      // Everything refused: still planned, bound, journeys kept.
      const f = clone(base);
      for (const i of f.compositions.items) i.itemHash = "0".repeat(64);
      const got = await summarize(text(f));
      t.row(`${ref}: everything in the section refused: bound, journeys planned, every refusal listed`, { section: "accepted", bound: { reference: ref }, codes: all.map(() => "item-hash-mismatch"), planned: [], flows: 12 }, { section: got.section, bound: got.binding, codes: (got.refused as Json[]).map((r) => r.code), planned: got.planned, flows: got.flows });
    }

    // A representable definition this build cannot open: planned, kept, opens false, identity null; others unaffected.
    const sh = await fileOf("shadcn");
    const asAstryx = projectFile("astryx", { ...clone(sh.compositions), reference: "astryx", baseSha256: packagedReferences().astryx.baseSha256, items: sh.compositions.items.map((i: Json) => { const c = clone(i); delete c.promotedFrom; return rehash(c); }) });
    const pa = await planRestore(text(asAstryx), receivingEnv());
    t.row("shadcn/ui definitions under an Astryx binding: nothing refused", [], pa.ok ? pa.report.refused : "refused");
    // (The loader refuses close-workspace under Astryx for its purpose; the promoted block's composition opens under both.)
    t.row("every composition is planned", sh.compositions.items.length, pa.ok ? pa.report.compositions.length : -1);
    t.row("close-workspace: each version planned, opens false, identity null", [[1, true, false, null], [2, true, false, null], [3, false, false, null]], pa.ok ? pa.report.compositions.find((c) => c.composition === "close-workspace")!.versions.map((v) => [v.version, v.finalized, v.opens, v.identity]) : "refused");
    t.row("and every definition is in the planned records", sh.compositions.items.reduce((n: number, i: Json) => n + i.versions.length, 0), pa.ok ? pa.records.versions.length + pa.records.drafts.length : -1);
    // One unopenable version among openable ones.
    const mixed = await fileOf("shadcn");
    const mi = item(mixed, "close-workspace");
    mi.versions[1].definition.states[0].purpose = "an-intent-this-contract-lacks";
    rehash(mi);
    const pm = await planRestore(text(mixed), receivingEnv());
    t.row("one version this build's contract refuses among others: only it is opens false; all are planned", [[1, true], [2, false], [3, true]], pm.ok ? pm.report.compositions.find((c) => c.composition === "close-workspace")!.versions.map((v) => [v.version, v.opens]) : "refused");
    t.row("and it has no identity while the others have one", [true, false, true], pm.ok ? pm.report.compositions.find((c) => c.composition === "close-workspace")!.versions.map((v) => typeof v.identity === "string") : "refused");
    t.row("and it is in the planned finalized records", true, pm.ok && pm.records.versions.some((d) => d.id === "close-workspace" && d.version === 2));

    // A promotion entry naming a block this build does not have: planned as written; loaded, the gate is closed.
    for (const ref of ["shadcn", "astryx"] as const) {
      const f = await fileOf(ref);
      const promoted: Json = f.compositions.items.find((i: Json) => i.promotedFrom);
      promoted.promotedFrom.block = "a-block-this-build-lacks";
      promoted.promotedFrom.version = 41;
      rehash(promoted);
      const p = await planRestore(text(f), receivingEnv());
      t.row(`${ref}: an entry naming a missing block is planned as written, nothing refused`, { refused: [], entry: { composition: promoted.composition, ...promoted.promotedFrom } }, p.ok ? { refused: p.report.refused, entry: p.records.promotions.find((x) => x.composition === promoted.composition) } : "refused");
      if (p.ok) {
        const target = scoped(mem(), "receiving", ref);
        const w = [writeRecord("promotions", { promoted: p.records.promotions }, target), writeRecord("versions", { approved: p.records.versions, retired: [] }, target), writeRecord("drafts", { drafts: p.records.drafts }, target)];
        t.row(`${ref}: the planned records are accepted by the real writers`, [true, true, true], w.map((r) => r.ok));
        const loaded = await loadLibrary(target, { binding: binding(ref) });
        const def = loaded.library.get(promoted.composition, promoted.versions[0].definition.version) as CompositionDefinition | undefined;
        t.row(`${ref}: loaded, the promoted composition's gate is closed with the existing sentence`, ["The block it was promoted from (a-block-this-build-lacks v41) is not available, so its actions cannot be checked."], def ? await promotionBlockers(loaded, def) : "not loaded");
        // And with the entry as the saver wrote it, the gate applies (it is evaluated, not skipped).
      }
      // The entry removed and the item hash recomputed: accepted, no entry, the gate does not apply (the accepted limitation).
      const g = await fileOf(ref);
      const gi: Json = g.compositions.items.find((i: Json) => i.promotedFrom);
      delete gi.promotedFrom;
      rehash(gi);
      const pg = await planRestore(text(g), receivingEnv());
      t.row(`${ref}: (accepted limitation) the entry removed and the item hash recomputed: accepted, no entry planned`, { refused: [], entries: 0 }, pg.ok ? { refused: pg.report.refused, entries: pg.records.promotions.length } : "refused");
      if (pg.ok) {
        const target = scoped(mem(), "receiving-2", ref);
        writeRecord("drafts", { drafts: pg.records.drafts }, target);
        writeRecord("versions", { approved: pg.records.versions, retired: [] }, target);
        const loaded = await loadLibrary(target, { binding: binding(ref) });
        const def = loaded.library.get(gi.composition, gi.versions[0].definition.version) as CompositionDefinition | undefined;
        t.row(`${ref}: (accepted limitation) loaded, no gate applies to it`, [], def ? await promotionBlockers(loaded, def) : "not loaded");
      }
    }
    t.write("p2f-version-and-provenance.txt");
    expect(t.failed).toBe(0);
  });

  it("fabricated approval and authority records never enter the planned records", async () => {
    const t = new Table("probe 2g: fabricated approval and authority content (F19)");
    const S1 = "rvw-fabricated-approval-71c2";
    const S2 = "rvw-fabricated-authority-9e04";
    const S3 = "rvw-fabricated-evidence-55ab";
    for (const ref of ["shadcn", "astryx"] as const) {
      const id = TARGET[ref];
      const base = await fileOf(ref);
      const all = base.compositions.items.map((i: Json) => i.composition).sort();
      const outer = { approvals: { records: [{ composition: id, version: 1, compositionSha256: H(S1), pins: { note: S1 } }] }, authorization: { withdrawn: [], note: S2 }, authority: { approved: [`${id}@1`], key: S2 }, checks: { [`${id}@1`]: S3 }, sessions: [S3], restore: { state: "restored", verified: true, note: S1 } };
      const p = await planRestore(text({ ...clone(base), ...outer }), receivingEnv());
      const body = JSON.stringify(p);
      t.row(`${ref}: outer-file approvals, authorization, authority, checks, sessions and a "restore" record: accepted file, nothing refused`, { ok: true, refused: [], planned: all }, p.ok ? { ok: true, refused: p.report.refused, planned: p.report.compositions.map((c) => c.composition).sort() } : "refused");
      t.row(`${ref}: none of their content is anywhere in the plan`, [false, false, false, false], [S1, S2, S3, H(S1)].map((s) => body.includes(s)));
      t.row(`${ref}: the plan's records are exactly the four kinds`, ["conversions", "drafts", "promotions", "versions"], p.ok ? Object.keys(p.records).sort() : []);
      t.row(`${ref}: the report's state is "planned"`, "planned", p.ok ? p.report.state : "");
      t.row(`${ref}: the plan's top-level keys`, ["binding", "ok", "project", "records", "report"], Object.keys(p).sort());
      t.row(`${ref}: the planned project has no id`, false, p.ok && "id" in p.project);
      if (p.ok) {
        // Planned definitions carry only the schema's keys; planned provenance only its fields.
        const DEF_KEYS = ["actions", "data", "id", "inputs", "name", "parameters", "scenarios", "states", "status", "summary", "version"];
        t.row(`${ref}: every planned definition has exactly the schema's eleven keys`, true, [...p.records.versions, ...p.records.drafts].every((d) => JSON.stringify(Object.keys(d).sort()) === JSON.stringify(DEF_KEYS)));
        t.row(`${ref}: finalized versions carry the legacy literal "approved", drafts "draft"`, [["approved"], ["draft"]], [[...new Set(p.records.versions.map((d) => d.status))], [...new Set(p.records.drafts.map((d) => d.status))]]);
        t.row(`${ref}: planned promotion entries have only the stored record's fields`, true, p.records.promotions.every((x) => Object.keys(x).every((k) => ["composition", "block", "version", "reference", "source"].includes(k))));
        t.row(`${ref}: planned conversion entries have only the stored record's fields, and no project`, true, p.records.conversions.every((x) => Object.keys(x).every((k) => ["composition", "screen", "at", "surface", "source"].includes(k))));
      }
      // The same fabrications inside the section, at each level.
      const levels: Array<[string, (f: Json) => void, unknown]> = [
        ["in the section", (f) => void (f.compositions.approvals = outer.approvals), [{ scope: "section", code: "section-unknown-key" }]],
        ["in an item", (f) => void (item(f, id).authority = outer.authority), [{ scope: "composition", code: "item-unknown-key", position: pos(base, id), composition: id }]],
        ["in a version entry", (f) => void (item(f, id).versions[0].approval = { by: S1 }), [{ scope: "composition", code: "version-entry-malformed", position: pos(base, id), composition: id }]],
        ["in a definition (hashes recomputed)", (f) => void ((item(f, id).versions[0].definition.approval = { by: S1 }), rehash(item(f, id))), [{ scope: "composition", code: "definition-unrepresentable", position: pos(base, id), composition: id, version: item(base, id).versions[0].definition.version }]],
        ["in a promotion entry (hashes recomputed)", (f) => void ((item(f, id).promotedFrom = { block: "b", version: 1, reference: ref === "shadcn" ? "shadcn/ui" : "Astryx", approvedBy: S1 }), rehash(item(f, id))), [{ scope: "composition", code: "promotion-malformed", position: pos(base, id), composition: id }]],
      ];
      for (const [label, edit, refused] of levels) {
        const f = clone(base);
        edit(f);
        const q = await planRestore(text(f), receivingEnv());
        t.row(`${ref}: fabricated approval content ${label}: refused at that level`, refused, q.ok ? q.report.refused : "refused");
        t.row(`${ref}: ... and it is nowhere in the plan`, false, JSON.stringify(q).includes(S1) || JSON.stringify(q).includes(S2));
      }
    }
    t.write("p2g-fabricated-approval.txt");
    expect(t.failed).toBe(0);
  });

  it("the A6a reader over what the saver writes", async () => {
    const t = new Table("probe 2h: the released A6a reader (compositionsInFile, unchanged) over saver-written sections");
    for (const ref of ["shadcn", "astryx"] as const) {
      const f = await fileOf(ref);
      t.row(`${ref}: a non-empty saved section reads "present"`, "present", compositionsInFile(f));
      t.row(`${ref}: and through parseProjectImport`, "present", (parseProjectImport(text(f)) as Json).compositions);
      const store = scoped(mem(), "empty", ref);
      const packaged = packagedReferences();
      const r = await buildCompositionsSection({ reference: ref, baseSha256: packaged[ref].baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(store), packaged, vocabulary: binding(ref).contract as Json });
      t.row(`${ref}: an empty bound project saves a section with items: []`, { ok: true, items: [] }, r.ok ? { ok: true, items: r.section.items } : r);
      if (r.ok) {
        const e = projectFile(ref, r.section);
        t.row(`${ref}: which the A6a reader reads "empty"`, "empty", compositionsInFile(e));
        t.row(`${ref}: and through parseProjectImport`, "empty", (parseProjectImport(text(e)) as Json).compositions);
        const p = await planRestore(text(e), receivingEnv());
        t.row(`${ref}: and the planner binds with no composition`, { section: "accepted", binding: { reference: ref }, compositions: 0, refused: [] }, p.ok ? { section: p.report.section, binding: p.binding, compositions: p.report.compositions.length, refused: p.report.refused } : "refused");
      }
      t.row(`${ref}: no compositions key reads "absent"`, "absent", compositionsInFile(projectFile(ref, undefined)));
    }
    t.write("p2h-a6a-reader.txt");
    expect(t.failed).toBe(0);
  });
});
