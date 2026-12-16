/**
 * A6.2 independent review, probe 3 (C11, C12; request section 6): what the definition parser does to a file's
 * definition between the hash and the planned record, and whether planned records survive the real storage validators.
 *
 * Part A is a differential: for each hand-made definition (hashes recomputed with the reviewer's own hashing), the
 * definition as the file holds it (which is what `contentHash` covers) against the planned definition without its
 * status. Where they differ, the plan holds content the hash does not describe.
 * Part B stores every planned record through the real, unchanged writers into a store in memory and reads it back.
 * Part C is the saver's side: is any saver-written definition ever changed by planning it?
 * Part D compares the planner's provenance field rules with storage's, value by value.
 * Part E is a scratch demonstration (the reviewer's, not a change to the candidate) of a refusal at the portability
 * boundary that needs no parser change.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { compositionPins, parseCompositionsSidecar, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../lib/toolchain.mjs";
import { readRecord, writeRecord } from "../experimental/workspace/storage";
import { packagedReferences, receivingEnv } from "../experimental/portability/env";
import { planRestore } from "../experimental/portability/plan";
import { buildCompositionsSection } from "../experimental/portability/save";
import { astryxSidecar, binding, clone, convertedExamples, dangerZone, fourReader, H, mem, projectFile, promotedBlocks, put, putRaw, rehash, scoped, sha256, manifestOf, Table, text, type Json, type Ref } from "./review-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const withoutStatus = (d: Json): Json => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "status"));
/** Member order aside: the same value with every object's members sorted (for comparing records where only member order may differ). */
const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v as Json).sort().map((k) => [k, sorted((v as Json)[k])])) : v);
const parseOne = (definition: Json): Json | null => {
  const r = parseCompositionsSidecar({ compositionsSidecar: "0.3", status: "draft", reference: { name: "p", dspack: "0", version: "0" }, baseSha256: "0".repeat(64), blocks: [], compositions: [{ ...definition, status: "draft" }] });
  return r.ok ? (r.sidecar.compositions[0] as unknown as Json) : null;
};
/** A definition with free-form content in every free-form place the schema has, in the member order the record parser itself writes (so the control is a fixed point of the parser). */
const rich = (): Json => withoutStatus(parseOne(richAsTyped())!);
const richAsTyped = (): Json => ({
  id: "rich",
  version: 1,
  name: "Rich",
  summary: "A definition with something in every free-form record.",
  parameters: [{ name: "heading", type: "string", required: true, minLength: 1, maxLength: 40 }],
  data: [{ name: "rows", type: "array", required: true, maxItems: 5, items: { type: "object", props: [{ name: "label", type: "string", required: true, minLength: 1, maxLength: 40 }] } }],
  inputs: [],
  actions: [{ name: "open_row", node: "open", states: ["start"], payload: { kind: "row", count: 2, flag: true } }],
  states: [{ id: "start", title: "Start", description: "Where it starts.", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "button", id: "open", props: { variant: "default" }, text: "Open" }] } }],
  scenarios: [{ id: "one", title: "One row", data: { rows: [{ label: "A" }] }, expect: "ok" }],
});
/** One item holding the given definition as a draft, hashed by the reviewer, as text; `raw` replaces a marker after hashing is not used here. */
function fileText(definition: Json, ref: Ref = "shadcn"): string {
  const item = rehash({ composition: definition.id, versions: [{ definition, contentHash: "" }], finalized: [] });
  return text(projectFile(ref, { reference: ref, baseSha256: packagedReferences()[ref].baseSha256, hashForm: "sha256:json-stringify/1", items: [item] }));
}
/** The same, but the definition is given as JSON TEXT (so it can hold what an object literal cannot: duplicates, __proto__ members, -0). */
function fileTextFromJson(definitionJson: string, ref: Ref = "shadcn"): string {
  const definition = JSON.parse(definitionJson) as Json;
  const contentHash = H(definition);
  const itemHash = sha256(manifestOf({ composition: definition.id, versions: [{ definition, contentHash }], finalized: [] }));
  const outer = text(projectFile(ref, { reference: ref, baseSha256: packagedReferences()[ref].baseSha256, hashForm: "sha256:json-stringify/1", items: ["@@ITEM@@"] }));
  return outer.replace('"@@ITEM@@"', `{"composition":${JSON.stringify(definition.id)},"versions":[{"definition":${definitionJson},"contentHash":"${contentHash}"}],"finalized":[],"itemHash":"${itemHash}"}`);
}
const jsonWith = (edit: (d: Json) => void): string => {
  const d = rich();
  edit(d);
  return JSON.stringify(d);
};
/** Put a literal `"__proto__": <value>` member into the JSON text at a marker key. */
const proto = (json: string, value = '{"hidden":"authored"}'): string => {
  if (!json.includes('"@@P@@":0')) throw new Error("no marker");
  return json.replace('"@@P@@":0', `"__proto__":${value}`);
};

describe("probe 3: parsing between the hash and the plan", () => {
  it("A: hand-made definitions: what is hashed against what is planned", async () => {
    const t = new Table("probe 3a: the file's definition (what contentHash covers) against the planned definition (without status)");
    t.note("columns: disposition | planned equals hashed? | what differs");
    const cases: Array<[string, string]> = [
      ["control: the rich definition as written", JSON.stringify(rich())],
      // __proto__ members, in every free-form place
      ["__proto__ at the top of a scenario's data", proto(jsonWith((d) => void (d.scenarios[0].data["@@P@@"] = 0)))],
      ["__proto__ nested inside a scenario's data", proto(jsonWith((d) => void (d.scenarios[0].data.rows[0]["@@P@@"] = 0)))],
      ["__proto__ at the top of a template", proto(jsonWith((d) => void (d.states[0].template["@@P@@"] = 0)))],
      ["__proto__ nested in a template node", proto(jsonWith((d) => void (d.states[0].template.children[0]["@@P@@"] = 0)))],
      ["__proto__ nested in a template node's props", proto(jsonWith((d) => void (d.states[0].template.children[0].props["@@P@@"] = 0)))],
      ["__proto__ at the top of a data spec", proto(jsonWith((d) => void (d.data[0]["@@P@@"] = 0)))],
      ["__proto__ at the top of a parameter spec", proto(jsonWith((d) => void (d.parameters[0]["@@P@@"] = 0)))],
      ["__proto__ in an action's payload", proto(jsonWith((d) => void (d.actions[0].payload["@@P@@"] = 0)), '"x"')],
      ["__proto__ at the top of the definition", proto(jsonWith((d) => void (d["@@P@@"] = 0)))],
      ["__proto__ in a state (a strict object)", proto(jsonWith((d) => void (d.states[0]["@@P@@"] = 0)))],
      ["__proto__ in a guard (a strict object)", proto(jsonWith((d) => void (d.states[0].guard["@@P@@"] = 0)))],
      ["__proto__ in a scenario (a strict object)", proto(jsonWith((d) => void (d.scenarios[0]["@@P@@"] = 0)))],
      // trimmed strings
      ["a state's title with surrounding spaces", jsonWith((d) => void (d.states[0].title = "  Start  "))],
      ["a state's description with a trailing newline", jsonWith((d) => void (d.states[0].description = "Where it starts.\n"))],
      ["a scenario's title with surrounding tabs", jsonWith((d) => void (d.scenarios[0].title = "\tOne row\t"))],
      ["the name with surrounding spaces (not a trimmed field)", jsonWith((d) => void (d.name = "  Rich  "))],
      ["the summary with surrounding spaces (not a trimmed field)", jsonWith((d) => void (d.summary = "  A summary.  "))],
      // defaults
      ["`inputs` omitted (a default)", jsonWith((d) => void delete d.inputs)],
      ["`parameters`, `data`, `inputs`, `actions`, `scenarios` omitted (defaults)", jsonWith((d) => void (delete d.parameters, delete d.data, delete d.inputs, delete d.actions, delete d.scenarios, (d.states[0].template = { component: "card" })))],
      // key order
      ["top-level keys in another order", JSON.stringify(Object.fromEntries(Object.entries(rich()).reverse()))],
      ["a strict object's keys in another order (a state)", jsonWith((d) => void (d.states[0] = Object.fromEntries(Object.entries(d.states[0]).reverse())))],
      ["a strict object's keys in another order (an action)", jsonWith((d) => void (d.actions[0] = Object.fromEntries(Object.entries(d.actions[0]).reverse())))],
      ["a free-form record's keys in another order (a template)", jsonWith((d) => void (d.states[0].template = Object.fromEntries(Object.entries(d.states[0].template).reverse())))],
      ["a free-form record's keys in another order (scenario data, nested)", jsonWith((d) => void (d.scenarios[0].data = { zeta: 1, alpha: { y: 1, x: 2 }, rows: [{ label: "A" }] }))],
      ["integer-like keys in scenario data", jsonWith((d) => void (d.scenarios[0].data = { b: 1, "10": 2, "2": 3, rows: [{ label: "A" }] }))],
      // values
      ["negative zero in scenario data", JSON.stringify(rich()).replace('"data":{"rows":[{"label":"A"}]}', '"data":{"rows":[{"label":"A"}],"n":-0}')],
      ["a number respelled in scenario data (2.50e1)", JSON.stringify(rich()).replace('"data":{"rows":[{"label":"A"}]}', '"data":{"rows":[{"label":"A"}],"n":2.50e1}')],
      ["a lone surrogate in a template's text", JSON.stringify(rich()).replace('"text":"Open"', '"text":"Open \\ud83d"')],
      ["an NFD string in a template's text", jsonWith((d) => void (d.states[0].template.children[0].text = "Café"))],
      ["a duplicate member in scenario data (last wins)", JSON.stringify(rich()).replace('"data":{"rows":[{"label":"A"}]}', '"data":{"rows":[{"label":"first"}],"rows":[{"label":"A"}]}')],
      ["a duplicate top-level member (name twice)", JSON.stringify(rich()).replace('"name":"Rich"', '"name":"Shadow","name":"Rich"')],
      ["a very long text in a template (10,000 characters)", jsonWith((d) => void (d.states[0].template.children[0].text = "x".repeat(10000)))],
      ["null, booleans and nested arrays in scenario data", jsonWith((d) => void (d.scenarios[0].data = { rows: [{ label: "A" }], extra: [null, true, [1, [2, [3]]], { k: null }] }))],
    ];
    const lossy: string[] = [];
    for (const [label, json] of cases) {
      const p = await planRestore(fileTextFromJson(json), receivingEnv());
      if (!p.ok) {
        t.seen(label, `file refused: ${p.error}`);
        continue;
      }
      const planned = [...p.records.versions, ...p.records.drafts][0];
      if (!planned) {
        t.seen(label, `REFUSED ${p.report.refused.map((r) => r.code).join(",")}`);
        continue;
      }
      const fileDefinition = JSON.parse(json) as Json;
      const a = JSON.stringify(fileDefinition);
      const b = JSON.stringify(withoutStatus(planned as unknown as Json));
      const same = a === b;
      // Is the difference only one of form (member order, defaults), or is content gone or changed?
      const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v as Json).sort().map((k) => [k, sorted((v as Json)[k])])) : v);
      const sameContent = JSON.stringify(sorted(fileDefinition)) === JSON.stringify(sorted(withoutStatus(planned as unknown as Json)));
      const fileHas = (s: string) => a.includes(s);
      const planHas = (s: string) => b.includes(s);
      let differs = "nothing";
      if (!same) {
        if (fileHas("__proto__") && !planHas("__proto__")) differs = "CONTENT DROPPED: the __proto__ member and everything under it";
        else if (!sameContent && H(sorted(fileDefinition)) !== H(sorted(withoutStatus(planned as unknown as Json))) && a.length > b.length) differs = "CONTENT CHANGED: surrounding whitespace trimmed from a string";
        else if (!sameContent) differs = "FORM: defaults added";
        else differs = "FORM: member order only";
        if (differs.startsWith("CONTENT")) lossy.push(label);
      }
      const hashOfPlanned = H(withoutStatus(planned as unknown as Json));
      t.seen(label, `ACCEPTED | planned equals hashed: ${same ? "yes" : "NO"} | ${differs} | contentHash reported ${p.report.compositions[0]!.versions[0]!.contentHash.slice(0, 12)}…, hash of what is planned ${hashOfPlanned.slice(0, 12)}…`);
    }
    t.note("");
    t.seen("accepted files whose planned definition lost or changed CONTENT the content hash covers", lossy);
    t.write("p3a-hashed-against-planned.txt");
    // Recorded as found. The expectations below pin what was found so a rerun that differs is noticed.
    expect(lossy.sort()).toEqual([
      "__proto__ at the top of a data spec",
      "__proto__ at the top of a parameter spec",
      "__proto__ at the top of a scenario's data",
      "__proto__ at the top of a template",
      "__proto__ in an action's payload",
      "a scenario's title with surrounding tabs",
      "a state's description with a trailing newline",
      "a state's title with surrounding spaces",
    ].sort());
  });

  it("B: every planned record stored through the real writers and read back", async () => {
    const t = new Table("probe 3b: planned records through the real, unchanged storage writers and readers (stores in memory)");
    const receive = async (label: string, body: string, ref: Ref) => {
      const p = await planRestore(body, receivingEnv());
      if (!p.ok) return void t.row(`${label}: planned`, true, false);
      const m = mem();
      const target = scoped(m, "restored-here", ref);
      const conversions = p.records.conversions.map((c) => ({ ...c, project: "restored-here" }));
      const w = { promotions: writeRecord("promotions", { promoted: p.records.promotions }, target), versions: writeRecord("versions", { approved: p.records.versions, retired: [] }, target), drafts: writeRecord("drafts", { drafts: p.records.drafts }, target), conversions: writeRecord("conversions", { converted: conversions }, target) };
      t.row(`${label}: all four writers accept the planned records`, [true, true, true, true], [w.promotions.ok, w.versions.ok, w.drafts.ok, w.conversions.ok]);
      const r = { promotions: readRecord("promotions", target), versions: readRecord("versions", target), drafts: readRecord("drafts", target), conversions: readRecord("conversions", target) };
      t.row(`${label}: all four read back ok`, ["ok", "ok", "ok", "ok"], [r.promotions.status, r.versions.status, r.drafts.status, r.conversions.status]);
      t.row(`${label}: finalized definitions read back identical to the plan's`, JSON.stringify(p.records.versions), JSON.stringify(r.versions.value.approved));
      t.row(`${label}: drafts read back identical to the plan's`, JSON.stringify(p.records.drafts), JSON.stringify(r.drafts.value.drafts));
      t.row(`${label}: promotion entries read back identical`, JSON.stringify(p.records.promotions), JSON.stringify(r.promotions.value.promoted));
      t.row(`${label}: conversion entries read back with the same content (with the receiving project's id; member order aside)`, JSON.stringify(sorted(conversions)), JSON.stringify(sorted(r.conversions.value.converted)));
      t.seen(`${label}: conversion entries read back in the same member order as planned-plus-project`, JSON.stringify(conversions) === JSON.stringify(r.conversions.value.converted) ? "yes" : "no: the storage validator rebuilds each entry in its own member order (form only)");
      // The runtime identity the plan reported is the stored definition's.
      const stored = [...r.versions.value.approved, ...r.drafts.value.drafts];
      const ids = new Map<string, string>();
      for (const d of stored) ids.set(`${d.id}@${d.version}`, (await compositionPins(d)).compositionSha256);
      const reported = p.report.compositions.flatMap((c) => c.versions.filter((v) => v.opens).map((v) => [`${c.composition}@${v.version}`, v.identity] as const));
      t.row(`${label}: each reported runtime identity is the stored definition's`, true, reported.every(([k, id]) => ids.get(k) === id));
      // Only the four keys of the receiving project were written.
      t.row(`${label}: only the receiving project's four keys were written`, ["conversions", "drafts", "promotions", "versions"], [...new Set(m.writes.map((k) => k.split(".").pop()!))].sort());
      return { p, stored };
    };
    for (const ref of ["shadcn", "astryx"] as const) {
      const store = scoped(mem(), `src-${ref}`, ref);
      const { astryxWorld, shadcnWorld } = await import("./review-world");
      await (ref === "astryx" ? astryxWorld : shadcnWorld)(store, `src-${ref}`);
      const packaged = packagedReferences();
      const s = await buildCompositionsSection({ reference: ref, baseSha256: packaged[ref].baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(store), packaged, vocabulary: binding(ref).contract as Json });
      if (!s.ok) throw new Error(JSON.stringify(s.stops));
      await receive(`${ref} world`, text(projectFile(ref, s.section)), ref);
    }
    // Hand-made accepted definitions with unusual but representable content.
    const odd: Array<[string, string]> = [
      ["nested __proto__ members (kept by the parser)", proto(jsonWith((d) => void (d.scenarios[0].data.rows[0]["@@P@@"] = 0)))],
      ["a lone surrogate", JSON.stringify(rich()).replace('"text":"Open"', '"text":"Open \\ud83d"')],
      ["negative zero", JSON.stringify(rich()).replace('"data":{"rows":[{"label":"A"}]}', '"data":{"rows":[{"label":"A"}],"n":-0}')],
      ["integer-like keys", jsonWith((d) => void (d.scenarios[0].data = { b: 1, "10": 2, "2": 3, rows: [{ label: "A" }] }))],
      ["a top-level __proto__ in scenario data (dropped at planning)", proto(jsonWith((d) => void (d.scenarios[0].data["@@P@@"] = 0)))],
    ];
    for (const [label, json] of odd) await receive(`hand-made: ${label}`, fileTextFromJson(json), "shadcn");
    // The maximum safe version.
    const max = rich();
    max.version = Number.MAX_SAFE_INTEGER;
    await receive("hand-made: version 2^53 - 1 (the largest safe integer)", fileText(max), "shadcn");
    t.write("p3b-planned-records-through-storage.txt");
    expect(t.failed).toBe(0);
  });

  it("C: no saver-written definition is changed by planning it (a wide corpus of real definitions)", async () => {
    const t = new Table("probe 3c: saver-written definitions: stored -> saved -> file text -> planned -> stored again -> saved again");
    for (const ref of ["astryx", "shadcn"] as const) {
      const src = scoped(mem(), `corpus-${ref}`, ref);
      // A3: every example of the packaged contract that converts. Slice D: every promotable block. Packaged
      // compositions (Astryx). A4: authored data with fields named status, approval and value, unusual strings and keys.
      const converted = convertedExamples(ref);
      const taken = new Set(converted.map((c) => c.id));
      const promoted = await promotedBlocks(ref, taken);
      const packaged: Json[] = ref === "astryx" ? astryxSidecar().compositions.filter((c: Json) => !taken.has(c.id)) : [];
      const a4 = dangerZone("authored-data", 1, "draft", ref === "shadcn") as Json;
      a4.data = [{ name: "account", type: "object", required: true, props: [{ name: "status", type: "string", required: true, minLength: 1, maxLength: 40 }, { name: "approval", type: "string", required: true, minLength: 1, maxLength: 40 }, { name: "value", type: "string", required: true, minLength: 1, maxLength: 80 }] }];
      a4.scenarios = [{ id: "example", title: "Approved account", data: { account: { status: "approved", approval: "withdrawn", value: "Zoë — “quoted”   line\ttab 😀 é" } }, expect: "ok" }, { id: "second", data: { account: { status: "draft", approval: "approved", value: "0" } }, expect: "ok" }];
      if (ref === "astryx") a4.states[0].purpose = (binding("astryx").contract as Json).intents?.[0]?.id ?? a4.states[0].purpose;
      const finalizedOf = packaged.filter((c) => c.status === "approved");
      const packagedDrafts = packaged.filter((c) => c.status === "draft" && !finalizedOf.some((f) => f.id === c.id && f.version === c.version));
      // One draft per composition, the highest; earlier versions of the same id finalized.
      const drafts: Json[] = [...converted.map((c) => ({ ...c, status: "draft" })), ...promoted.map((p) => p.definition), a4];
      const approved: Json[] = finalizedOf.map((c) => ({ ...c, status: "approved" }));
      for (const d of packagedDrafts) {
        if (approved.some((a) => a.id === d.id && a.version >= d.version)) continue;
        drafts.push(d);
      }
      put("versions", { approved, retired: [] }, src);
      put("drafts", { drafts }, src);
      put("promotions", { promoted: promoted.map((p) => p.entry) }, src);
      put("conversions", { converted: converted.slice(0, 40).map((c, n) => ({ composition: c.id, screen: { id: `kept.${n}`, name: c.name }, project: `corpus-${ref}`, at: "2026-10-01T00:00:00Z", surface: { form: "sha256:loader-json/1", sha256: sha256(c.id) } })) }, src);
      const before = [...readRecord("versions", src).value.approved, ...readRecord("drafts", src).value.drafts];
      t.seen(`${ref}: corpus`, `${before.length} stored definitions: ${converted.length} converted examples (A3), ${promoted.length} promoted blocks, ${packaged.length} packaged, 1 with A4-authored data`);
      const pk = packagedReferences();
      const save = async (store: typeof src) => buildCompositionsSection({ reference: ref, baseSha256: pk[ref].baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(store), packaged: pk, vocabulary: binding(ref).contract as Json });
      const first = await save(src);
      t.row(`${ref}: the save succeeds with no stop, qualification or note`, { ok: true, qualifications: [], notes: [] }, first.ok ? { ok: true, qualifications: first.qualifications, notes: first.notes } : first);
      if (!first.ok) continue;
      t.row(`${ref}: every stored definition is in the section`, before.length, first.section.items.reduce((n, i) => n + i.versions.length, 0));
      // The travelling definition is the stored one without only its top-level status.
      const travelling = new Map(first.section.items.flatMap((i) => i.versions.map((v) => [`${(v.definition as Json).id}@${(v.definition as Json).version}`, v.definition as Json] as const)));
      t.row(`${ref}: each travelling definition is the stored definition without only its top-level status`, true, before.every((d) => JSON.stringify(withoutStatus(d as unknown as Json)) === JSON.stringify(travelling.get(`${d.id}@${d.version}`))));
      t.row(`${ref}: every hash in the section is the reviewer's independent hash`, true, first.section.items.every((i) => i.versions.every((v) => v.contentHash === H(v.definition)) && i.itemHash === sha256(manifestOf(i as unknown as Json))));
      const body = text(projectFile(ref, first.section));
      const p = await planRestore(body, receivingEnv());
      if (!p.ok) throw new Error(p.error);
      t.row(`${ref}: planned from the file's text: nothing refused`, [], p.report.refused);
      const planned = [...p.records.versions, ...p.records.drafts];
      t.row(`${ref}: every definition is planned`, before.length, planned.length);
      const key = (d: { id: string; version: number }) => `${d.id}@${d.version}`;
      const byKey = new Map(before.map((d) => [key(d), d]));
      t.row(`${ref}: every planned definition is byte-identical (JSON) to the stored one, status included`, true, planned.every((d) => JSON.stringify(d) === JSON.stringify(byKey.get(key(d)))));
      let identities = 0;
      for (const c of p.report.compositions) for (const v of c.versions) if (v.opens && v.identity === (await compositionPins(byKey.get(`${c.composition}@${v.version}`)!)).compositionSha256) identities++;
      const opened = p.report.compositions.flatMap((c) => c.versions).filter((v) => v.opens).length;
      t.row(`${ref}: every version that opens carries the saving side's runtime identity`, opened, identities);
      t.seen(`${ref}: versions that open here`, `${opened} of ${planned.length}`);
      // Stored again on a receiving project, read back, saved again: the same hashes.
      const dst = scoped(mem(), `received-${ref}`, ref);
      put("promotions", { promoted: p.records.promotions }, dst);
      put("versions", { approved: p.records.versions, retired: [] }, dst);
      put("drafts", { drafts: p.records.drafts }, dst);
      put("conversions", { converted: p.records.conversions.map((c) => ({ ...c, project: `received-${ref}` })) }, dst);
      const after = [...readRecord("versions", dst).value.approved, ...readRecord("drafts", dst).value.drafts];
      t.row(`${ref}: read back from the receiving store, every definition is identical to the original stored one`, true, after.length === before.length && after.every((d) => JSON.stringify(d) === JSON.stringify(byKey.get(key(d)))));
      const second = await save(dst);
      t.row(`${ref}: a second-generation save from the receiving store is the first section, byte for byte`, JSON.stringify(first.section), second.ok ? JSON.stringify(second.section) : "stopped");
    }
    // The record parser is a fixed point on its own output, for every stored definition of both corpora (idempotent).
    t.write("p3c-saver-written-roundtrip.txt");
    expect(t.failed).toBe(0);
  });

  it("C2: stored text that holds a __proto__ member (written past the writer): what the reader, the saver and the plan hold", async () => {
    const t = new Table("probe 3d: a stored record whose TEXT holds an own __proto__ member in a free-form record");
    const store = scoped(mem(), "legacy", "shadcn");
    const d = dangerZone("legacy-proto", 1, "draft", true) as Json;
    const raw = JSON.stringify({ drafts: [d] }).replace('"data":{}', '"data":{"__proto__":{"hidden":"authored"},"kept":1}');
    store.setItem("composer.experimental.workspace.drafts", JSON.stringify({ schema: "composer.experimental.workspace/drafts", version: 1, data: JSON.parse("0") }).replace('"data":0', `"data":${raw}`));
    const stored = store.getItem("composer.experimental.workspace.drafts")!;
    t.row("the stored text holds the member", true, stored.includes('"__proto__":{"hidden":"authored"}'));
    const read = readRecord("drafts", store);
    t.row("the existing reader reads the record ok", "ok", read.status);
    t.row("and what it returns does not hold the member (the existing parser's behaviour, on main too)", false, JSON.stringify(read.value).includes("hidden"));
    t.row("the sibling member is kept", true, JSON.stringify(read.value).includes('"kept":1'));
    const pk = packagedReferences();
    const s = await buildCompositionsSection({ reference: "shadcn", baseSha256: pk.shadcn.baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(store), packaged: pk, vocabulary: binding("shadcn").contract as Json });
    t.row("the saver saves it, with no stop, qualification or note", { ok: true, qualifications: [], notes: [] }, s.ok ? { ok: true, qualifications: s.qualifications, notes: s.notes } : s);
    t.row("the section does not hold the member either", false, JSON.stringify(s).includes("hidden"));
    // Can Composer's own writer store one? It writes the validator's rebuilt value.
    const w = scoped(mem(), "writer", "shadcn");
    const viaWriter = JSON.parse(raw) as Json;
    t.row("the same content given to the real writer is accepted", true, writeRecord("drafts", viaWriter as never, w).ok);
    t.row("and the text the writer stores does not hold the member: Composer's writer cannot store one", false, (w.getItem("composer.experimental.workspace.drafts") ?? "").includes("__proto__"));
    // Direct: the parser on main's code path.
    const direct = parseCompositionsSidecar({ compositionsSidecar: "0.3", status: "draft", reference: { name: "p", dspack: "0", version: "0" }, baseSha256: "0".repeat(64), blocks: [], compositions: (JSON.parse(raw) as Json).drafts });
    t.row("parseCompositionsSidecar itself: ok, and the member is gone from its output", [true, false], [direct.ok, JSON.stringify(direct).includes("hidden")]);
    t.write("p3d-stored-proto.txt");
    expect(t.failed).toBe(0);
  });

  it("D: provenance field boundaries: the planner's rules against storage's, value by value", async () => {
    const t = new Table("probe 3e: for each provenance entry, does the planner accept it, and does the real storage writer accept the planned record?");
    t.note("A row FAILS only if the planner accepts an entry storage refuses (a planned record that could not be stored). 'stricter' is the planner refusing what storage would hold.");
    const L = "shadcn/ui";
    const base = dangerZone("boundary", 1, "draft", true) as Json;
    const fileFor = (prov: Json) => text(projectFile("shadcn", { reference: "shadcn", baseSha256: packagedReferences().shadcn.baseSha256, hashForm: "sha256:json-stringify/1", items: [rehash({ composition: "boundary", versions: [{ definition: clone(base), contentHash: "" }], finalized: [], ...prov })] }));
    const hex = "1".repeat(64);
    const promotions: Array<[string, Json]> = [
      ["minimal", { block: "b", version: 1, reference: L }],
      ["block empty string", { block: "", version: 1, reference: L }],
      ["block with spaces and unicode", { block: "A block — ü", version: 1, reference: L }],
      ["block 5,000 characters", { block: "b".repeat(5000), version: 1, reference: L }],
      ["version 2^53 - 1", { block: "b", version: Number.MAX_SAFE_INTEGER, reference: L }],
      ["version 2^53", { block: "b", version: 2 ** 53, reference: L }],
      ["version 1.0 (an integer)", { block: "b", version: 1.0, reference: L }],
      ["version 1.5", { block: "b", version: 1.5, reference: L }],
      ["surface 1 character", { block: "b", version: 1, reference: L, source: { surface: "s", expansionDigest: hex } }],
      ["surface 80 characters", { block: "b", version: 1, reference: L, source: { surface: "s".repeat(80), expansionDigest: hex } }],
      ["surface 81 characters", { block: "b", version: 1, reference: L, source: { surface: "s".repeat(81), expansionDigest: hex } }],
      ["surface empty", { block: "b", version: 1, reference: L, source: { surface: "", expansionDigest: hex } }],
      ["surface with a slash", { block: "b", version: 1, reference: L, source: { surface: "a/b", expansionDigest: hex } }],
      ["surface with dots, dashes, underscores", { block: "b", version: 1, reference: L, source: { surface: "A.b-c_9", expansionDigest: hex } }],
      ["digest uppercase", { block: "b", version: 1, reference: L, source: { surface: "s", expansionDigest: "A".repeat(64) } }],
      ["source missing its digest", { block: "b", version: 1, reference: L, source: { surface: "s" } }],
      ["source empty object", { block: "b", version: 1, reference: L, source: {} }],
      ["reference another string", { block: "b", version: 1, reference: "Acme" }],
      ["reference empty", { block: "b", version: 1, reference: "" }],
    ];
    for (const [label, entry] of promotions) {
      const p = await planRestore(fileFor({ promotedFrom: entry }), receivingEnv());
      const planned = p.ok ? p.records.promotions[0] : undefined;
      const plannerAccepts = !!planned;
      const storageAcceptsRaw = writeRecord("promotions", { promoted: [{ composition: "boundary", ...entry }] } as never, scoped(mem(), "x", "shadcn")).ok;
      const storageAcceptsPlanned = planned ? writeRecord("promotions", { promoted: [planned] }, scoped(mem(), "x", "shadcn")).ok : null;
      const verdict = plannerAccepts ? (storageAcceptsPlanned ? "both accept" : "PLANNER ACCEPTS, STORAGE REFUSES") : storageAcceptsRaw ? "stricter: the planner refuses what storage would hold" : "both refuse";
      t.row(`promotion: ${label}: ${verdict}${p.ok && !plannerAccepts ? ` (${p.report.refused.map((r) => r.code).join(",")})` : ""}`, false, plannerAccepts && storageAcceptsPlanned === false);
    }
    const conv = (o: Json = {}): Json => ({ screen: { id: "k", name: "K" }, at: "2026-11-02T08:15:30Z", surface: { form: "sha256:loader-json/1", sha256: hex }, ...o });
    const conversions: Array<[string, Json]> = [
      ["minimal", conv()],
      ["milliseconds: 1 digit", conv({ at: "2026-11-02T08:15:30.2Z" })],
      ["milliseconds: 3 digits", conv({ at: "2026-11-02T08:15:30.250Z" })],
      ["milliseconds: 4 digits", conv({ at: "2026-11-02T08:15:30.2501Z" })],
      ["an offset instead of Z", conv({ at: "2026-11-02T08:15:30+01:00" })],
      ["February 30th", conv({ at: "2026-02-30T08:15:30Z" })],
      ["hour 24", conv({ at: "2026-11-02T24:00:00Z" })],
      ["second 60", conv({ at: "2026-11-02T08:15:60Z" })],
      ["year 0000", conv({ at: "0000-01-01T00:00:00Z" })],
      ["screen id 128 characters", conv({ screen: { id: "k".repeat(128), name: "K" } })],
      ["screen id 129 characters", conv({ screen: { id: "k".repeat(129), name: "K" } })],
      ["screen id empty", conv({ screen: { id: "", name: "K" } })],
      ["screen name 200 characters", conv({ screen: { id: "k", name: "n".repeat(200) } })],
      ["screen name 201 characters", conv({ screen: { id: "k", name: "n".repeat(201) } })],
      ["screen name only spaces", conv({ screen: { id: "k", name: "   " } })],
      ["screen name with surrounding spaces", conv({ screen: { id: "k", name: "  K  " } })],
      ["screen name with a newline", conv({ screen: { id: "k", name: "a\nb" } })],
      ["screen name with DEL", conv({ screen: { id: "k", name: "a\u007fb" } })],
      ["screen name with U+2028", conv({ screen: { id: "k", name: "a b" } })],
      ["source: a copy, with a version", conv({ source: { kind: "example-copy", example: { id: "e", name: "E" }, system: { name: "S", version: "1" } } })],
      ["source: a replay, no version", conv({ source: { kind: "example-replay", example: { id: "e", name: "E" }, system: { name: "S" } } })],
      ["source: another kind", conv({ source: { kind: "example", example: { id: "e", name: "E" }, system: { name: "S" } } })],
      ["source: a 201-character name", conv({ source: { kind: "example-copy", example: { id: "e", name: "n".repeat(201) }, system: { name: "S" } } })],
      ["source: version null", conv({ source: { kind: "example-copy", example: { id: "e", name: "E" }, system: { name: "S", version: null } } })],
      ["source: an unknown key", conv({ source: { kind: "example-copy", example: { id: "e", name: "E", extra: 1 }, system: { name: "S" } } })],
      ["a digest of 63 characters", conv({ surface: { form: "sha256:loader-json/1", sha256: "1".repeat(63) } })],
    ];
    for (const [label, entry] of conversions) {
      const p = await planRestore(fileFor({ convertedFrom: entry }), receivingEnv());
      const planned = p.ok ? p.records.conversions[0] : undefined;
      const plannerAccepts = !!planned;
      const storageAcceptsRaw = writeRecord("conversions", { converted: [{ composition: "boundary", project: "x", ...entry }] } as never, scoped(mem(), "x", "shadcn")).ok;
      const storageAcceptsPlanned = planned ? writeRecord("conversions", { converted: [{ ...planned, project: "x" }] }, scoped(mem(), "x", "shadcn")).ok : null;
      const verdict = plannerAccepts ? (storageAcceptsPlanned ? "both accept" : "PLANNER ACCEPTS, STORAGE REFUSES") : storageAcceptsRaw ? "stricter: the planner refuses what storage would hold" : "both refuse";
      t.row(`conversion: ${label}: ${verdict}`, false, plannerAccepts && storageAcceptsPlanned === false);
      if (planned) {
        const m = scoped(mem(), "x", "shadcn");
        writeRecord("conversions", { converted: [{ ...planned, project: "x" }] }, m);
        t.row(`conversion: ${label}: reads back with the same content (member order aside)`, JSON.stringify(sorted([{ ...planned, project: "x" }])), JSON.stringify(sorted(readRecord("conversions", m).value.converted)));
      }
    }
    t.write("p3e-provenance-boundaries.txt");
    expect(t.failed).toBe(0);
  });

  it("E: (scratch, the reviewer's) a refusal at the portability boundary that needs no parser change", async () => {
    const t = new Table("probe 3f: a scratch boundary rule, evaluated outside the candidate: refuse a version when the record parser's reading of it, without status, does not serialize to what the file holds (what contentHash covers)");
    t.note("Nothing in the candidate was changed for this. It shows which hand-made files such a rule would refuse, and that it refuses no saver-written definition.");
    const parse = parseOne;
    const fixedPoint = (definition: Json): "parser-refuses" | "fixed-point" | "not-a-fixed-point" => {
      const parsed = parse(definition);
      if (!parsed) return "parser-refuses";
      return JSON.stringify(withoutStatus(parsed)) === JSON.stringify(definition) ? "fixed-point" : "not-a-fixed-point";
    };
    const ownProto = (v: unknown): boolean => (Array.isArray(v) ? v.some(ownProto) : !!v && typeof v === "object" ? Object.prototype.hasOwnProperty.call(v, "__proto__") || Object.keys(v as Json).some((k) => ownProto((v as Json)[k])) : false);
    const hand: Array<[string, string, string]> = [
      ["control", JSON.stringify(rich()), "fixed-point"],
      ["__proto__ at the top of a scenario's data", proto(jsonWith((d) => void (d.scenarios[0].data["@@P@@"] = 0))), "not-a-fixed-point"],
      ["__proto__ at the top of a template", proto(jsonWith((d) => void (d.states[0].template["@@P@@"] = 0))), "not-a-fixed-point"],
      ["__proto__ nested in scenario data (the parser keeps it)", proto(jsonWith((d) => void (d.scenarios[0].data.rows[0]["@@P@@"] = 0))), "fixed-point"],
      ["a state's title with surrounding spaces", jsonWith((d) => void (d.states[0].title = "  Start  ")), "not-a-fixed-point"],
      ["`inputs` omitted (a default)", jsonWith((d) => void delete d.inputs), "not-a-fixed-point"],
      ["top-level keys in another order", JSON.stringify(Object.fromEntries(Object.entries(rich()).reverse())), "not-a-fixed-point"],
      ["a free-form record's keys in another order", jsonWith((d) => void (d.states[0].template = Object.fromEntries(Object.entries(d.states[0].template).reverse()))), "fixed-point"],
      ["a strict object's keys in another order (a state)", jsonWith((d) => void (d.states[0] = Object.fromEntries(Object.entries(d.states[0]).reverse()))), "not-a-fixed-point"],
    ];
    for (const [label, json, expected] of hand) {
      const d = JSON.parse(json) as Json;
      t.row(`hand-made: ${label}: the general rule (fixed point)`, expected, fixedPoint(d));
      t.seen(`hand-made: ${label}: the narrow rule (an own __proto__ member anywhere in the definition)`, ownProto(d) ? "would refuse" : "would accept");
    }
    // No saver-written definition is refused by either rule: both corpora.
    for (const ref of ["astryx", "shadcn"] as const) {
      const defs: Json[] = [...convertedExamples(ref), ...(await promotedBlocks(ref, new Set())).map((p) => p.definition), ...(ref === "astryx" ? astryxSidecar().compositions : [])].map((d) => parse(withoutStatus(d as unknown as Json))!).filter(Boolean);
      const travelling = defs.map(withoutStatus);
      t.row(`${ref}: of ${travelling.length} saver-form definitions, the general rule refuses`, 0, travelling.filter((d) => fixedPoint(d) !== "fixed-point").length);
      t.row(`${ref}: of ${travelling.length} saver-form definitions, the narrow rule refuses`, 0, travelling.filter(ownProto).length);
    }
    t.write("p3f-scratch-boundary-rule.txt");
    expect(t.failed).toBe(0);
  });
});
