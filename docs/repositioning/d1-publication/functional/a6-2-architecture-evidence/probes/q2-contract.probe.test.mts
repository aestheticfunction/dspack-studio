/**
 * Probe 2 (A6.2 checkpoint, research only). The proposed contract (../prototype/contract.mts) run against the
 * repository's real modules: the record readers and validators, the scoped store, the definition parser, the loader
 * under both packaged bindings, real block promotion, the shared project parser and the A6a reader.
 *
 * It writes nothing in the repository: stores are in memory; fixtures and output go to $OUT.
 * Run (from apps/composer): REPO=<repo> F2OLD=<dir> OUT=<dir> ./node_modules/.bin/vitest run --root <dir> --config <dir>/vitest.config.mts q2
 */
import { test, vi, beforeAll, afterAll, expect } from "vitest";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import * as proto from "../prototype/contract.mts";

const ROOT = process.env.REPO ?? "/home/user/dspack-studio";
const OUT = process.env.OUT!;
const OLD = process.env.F2OLD!;
const WS = `${ROOT}/apps/composer/experimental/workspace`;
type Json = Record<string, any>;
const lines: string[] = [];
const say = (s = "") => lines.push(s);
const show = (label: string, v: unknown) => say(`  ${label}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

let st: any, ctx: any, rt: any, au: any, pp: any, cc: any, core: any, digest: any;
let parse: (c: Json) => Json | null;
let env: proto.Env;
let labels: Record<"astryx" | "shadcn", string>;
let B: Record<"astryx" | "shadcn", any>;
const S1 = "deadbeef".repeat(8), S2 = "badc0ffe".repeat(8), S3 = "feedface".repeat(8), S4 = "0ddba11f".repeat(8), S5 = "c0dedbad".repeat(8);

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => (m.has(k) ? m.get(k)! : null), setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, m };
};
/** A base store that records every key read and refuses every write. */
const recording = (base: ReturnType<typeof mem>) => {
  const reads: string[] = [];
  return { reads, store: { getItem: (k: string) => { reads.push(k); return base.getItem(k); }, setItem: () => { throw new Error("the saver wrote to storage"); } } };
};
const project = (id: string, referenceId: "astryx" | "shadcn") => ({ kind: "project" as const, id, name: id, referenceId });
const plan = (text: string, e: proto.Env = env) => proto.planRestore(text, (t) => pp.parseProjectImport(t), e, labels, core.exampleSourceProblems);
const save = (store: any, reference: "astryx" | "shadcn", history: proto.History = { previousBases: [], incomplete: false }, baseSha256 = B[reference].baseSha256) =>
  proto.buildSection({ reference, baseSha256, history, read: (kind) => st.readRecord(kind, store) });
const fileWith = (reference: "astryx" | "shadcn", section: Json | undefined, vocab?: Json) => {
  const contract = vocab?.contract ?? B[reference].contract;
  const ids = ((contract.examples ?? []) as Json[]).map((e) => e.id).filter(Boolean);
  const flows = [{ id: "flow.flow-1", name: "Twelve steps", steps: Array.from({ length: 12 }, (_, i) => ({ id: `step-${i + 1}`, title: `Step ${i + 1}`, surfaceId: String(ids[i % ids.length]) })) }];
  const file = pp.buildProjectExport({ name: reference === "astryx" ? "Astryx pilot copy" : "shadcn pilot copy", description: "A synthetic project for the A6.2 checkpoint.", vocab: { contract, profile: vocab?.profile ?? B[reference].profile, previewRegistry: reference }, exportedAt: "2026-12-16T00:00:00.000Z", flows });
  return section === undefined ? file : { ...file, compositions: section };
};

const dialog = (props?: Json) => ({ component: "alert-dialog", id: "confirm-delete", ...(props ? { props } : {}), children: [
  { component: "alert-dialog-trigger", children: [{ component: "button", props: { variant: "destructive" }, text: "Delete account" }] },
  { component: "alert-dialog-content", children: [{ component: "alert-dialog-title", text: "Delete your account?" }, { component: "alert-dialog-description", text: "This cannot be undone." }, { component: "alert-dialog-footer", children: [{ component: "alert-dialog-cancel", text: "Cancel" }, { component: "alert-dialog-action", text: "Delete account" }] }] }] });
const deleteAccount = (version: number, status: "draft" | "approved", props?: Json, name = "Delete account") => ({ id: "delete-account", version, status, name, summary: "Confirm deleting the account.", parameters: [], data: [], inputs: [], actions: [{ name: "confirm_delete", node: "confirm-delete", states: ["start"], consequential: true }],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Danger zone" }] }, { component: "card-content", children: [dialog(props)] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }] });

let astryxStore: any, shadcnStore: any, astryxBase: ReturnType<typeof mem>, shadcnBase: ReturnType<typeof mem>;
let astryxFile: Json, shadcnFile: Json, preF2File: Json, old: any;
const savedIdentity = new Map<string, string>();

beforeAll(async () => {
  const { installedToolchain } = await import(`${ROOT}/apps/composer/lib/toolchain.mjs`);
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
  st = await import(`${WS}/storage.ts`); ctx = await import(`${WS}/context.ts`); rt = await import(`${WS}/runtime.ts`); au = await import(`${WS}/authoring.ts`);
  pp = await import(`${ROOT}/apps/composer/app/project-portability.ts`);
  cc = await import(`${ROOT}/packages/composer-core/src/compositions/index.ts`);
  core = await import(`${ROOT}/packages/composer-core/src/index.ts`);
  digest = await import(`${ROOT}/packages/composer-core/src/blocks/digest.ts`);
  B = { astryx: rt.bindingFor(project("a", "astryx")), shadcn: rt.bindingFor(project("s", "shadcn")) };
  labels = { astryx: B.astryx.label, shadcn: B.shadcn.label };
  parse = (c) => { const r = cc.parseCompositionsSidecar({ compositionsSidecar: "0.3", status: "approved", reference: { name: "probe", dspack: "0", version: "0" }, baseSha256: "0".repeat(64), blocks: [], compositions: [c] }); return r.ok ? r.sidecar.compositions[0] : null; };
  const packaged = (b: any) => ({ name: b.reference.name, dspack: b.reference.dspack, version: b.reference.version, baseSha256: b.baseSha256 });
  env = { packaged: { astryx: packaged(B.astryx), shadcn: packaged(B.shadcn) }, parse, opens: (d, ref) => rt.definitionIssues(d, B[ref]), identity: async (d) => (await cc.compositionPins(d)).compositionSha256 };
  const oldContract = JSON.parse(readFileSync(`${OLD}/shadcn-ui.dspack.json`, "utf8")), oldProfile = JSON.parse(readFileSync(`${OLD}/shadcn-v3.profile.json`, "utf8")), oldBlocks = JSON.parse(readFileSync(`${OLD}/shadcn-v3.blocks.json`, "utf8"));
  old = { ...B.shadcn, contract: oldContract, profile: oldProfile, reference: oldBlocks.reference, baseSha256: oldBlocks.baseSha256, blocks: oldBlocks };

  /* ---- the Astryx project's records, written through the real validators into a real scoped store ---- */
  const sidecar = JSON.parse(readFileSync(`${ROOT}/apps/composer/experimental/compositions/astryx.compositions.json`, "utf8"));
  const pick = (id: string, version: number) => clone(sidecar.compositions.find((c: Json) => c.id === id && c.version === version));
  astryxBase = mem(); astryxStore = ctx.scopedStore(astryxBase, project("proj-astryx", "astryx"));
  const authored = pick("conversion-review", 1);
  // A4: designer-authored fields that happen to be named status, approval and value.
  authored.data[0].props.push({ name: "status", type: "string", required: true, minLength: 1, maxLength: 20 }, { name: "approval", type: "string", required: true, minLength: 1, maxLength: 20 }, { name: "value", type: "string", required: true, minLength: 1, maxLength: 20 });
  Object.assign(authored.scenarios[0].data.estimate, { status: "approved", approval: "pending", value: "42" });
  const astryxBlocks = await rt.promotableBlocks(B.astryx);
  const promotedA = au.promoteBlockFrom(astryxBlocks.find((b: Json) => b.id === "records-table"), B.astryx.label, new Set(["hotel-search", "hotel-results", "conversion-review"])).composition;
  const w = (kind: string, value: Json, store: any) => { const r = st.writeRecord(kind, value, store); if (!r.ok) throw new Error(`${kind}: ${r.reason}`); };
  w("versions", { approved: [{ ...pick("hotel-search", 1), status: "approved" }, { ...pick("hotel-results", 1), status: "approved" }, { ...pick("hotel-results", 2), status: "approved" }], retired: ["sentinel-retired@9"] }, astryxStore);
  w("drafts", { drafts: [{ ...pick("hotel-results", 2), version: 3, status: "draft", name: "Hotel results (wider)" }, { ...authored, status: "draft" }, promotedA] }, astryxStore);
  w("promotions", { promoted: [{ composition: promotedA.id, block: "records-table", version: 1, reference: B.astryx.label }] }, astryxStore);
  w("conversions", { converted: [{ composition: "conversion-review", screen: { id: "ex.review", name: "Review the conversion" }, project: "proj-astryx", at: "2026-12-14T10:02:11.000Z", surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } }] }, astryxStore);
  // Records the saver must never open, each with a sentinel.
  w("approvals", { records: [{ composition: "hotel-search", version: 1, compositionSha256: S1, pins: { contractSha256: S1, profileSha256: S1, toolchainSha256: S1, interactionSha256: S1, compositionSha256: S1, composition: "hotel-search", version: 1, messageVersion: "1.0" }, scenarios: [] }] }, astryxStore);
  w("authorization", { withdrawn: [{ composition: "hotel-results", version: 1, compositionSha256: S2, origin: "device" }] }, astryxStore);
  w("library", { composition: "sentinel-preference", version: 1, scenario: null, state: null, panel: "inspector" }, astryxStore);
  w("journeyPlace", { place: { journey: "sentinel-journey", step: "sentinel-step", at: 3 } }, astryxStore);
  astryxStore.setItem(`${st.NAMESPACE}commitment.sentinel-commitment`, JSON.stringify({ typed: "sentinel-typed-value", commitment: S3 }));

  /* ---- the shadcn/ui project's records ---- */
  shadcnBase = mem(); shadcnStore = ctx.scopedStore(shadcnBase, project("proj-shadcn", "shadcn"));
  const shadcnBlocks = await rt.promotableBlocks(B.shadcn);
  const promotedS = au.promoteBlockFrom(shadcnBlocks.find((b: Json) => b.id === "guide-steps"), B.shadcn.label, new Set(["delete-account"])).composition;
  w("versions", { approved: [deleteAccount(1, "approved"), deleteAccount(2, "approved", { actionVariant: "destructive" })], retired: [] }, shadcnStore);
  w("drafts", { drafts: [deleteAccount(3, "draft", { actionVariant: "destructive" }, "Delete account (clearer)"), promotedS] }, shadcnStore);
  w("promotions", { promoted: [{ composition: promotedS.id, block: "guide-steps", version: 1, reference: B.shadcn.label, source: { surface: "chat.example-1", expansionDigest: S4 } }] }, shadcnStore);
  w("conversions", { converted: [{ composition: "delete-account", screen: { id: "danger-zone", name: "Danger zone" }, project: "proj-shadcn", at: "2026-12-14T10:02:11.000Z", surface: { form: "sha256:loader-json/1", sha256: "cd".repeat(32) } }] }, shadcnStore);

  for (const store of [astryxStore, shadcnStore]) for (const c of [...st.readRecord("versions", store).value.approved, ...st.readRecord("drafts", store).value.drafts]) savedIdentity.set(`${(store as any).project}/${c.id}@${c.version}`, (await cc.compositionPins(c)).compositionSha256);
  mkdirSync(`${OUT}/fixtures`, { recursive: true });
});
afterAll(() => writeFileSync(`${OUT}/q2.output.txt`, lines.join("\n") + "\n"));

test("A. save both packaged systems; the fixtures; the round trip", async () => {
  say("A. Saving a project of each packaged design system, and planning its restore");
  for (const [reference, store, base, id] of [["astryx", astryxStore, astryxBase, "proj-astryx"], ["shadcn", shadcnStore, shadcnBase, "proj-shadcn"]] as const) {
    const rec = recording(base);
    const saved = save(ctx.scopedStore(rec.store, project(id, reference)), reference);
    expect(saved.ok).toBe(true); if (!saved.ok) return;
    say(`  ${labels[reference]}:`);
    show("  keys the saver read", [...new Set(rec.reads)].map((k) => k.replace(`${st.NAMESPACE}project.${id}.`, "<project>.")));
    show("  counts", saved.counts); show("  notes", saved.notes);
    show("  items", saved.section.items.map((i: Json) => `${i.composition}: versions ${i.versions.map((v: Json) => v.definition.version)} finalized ${JSON.stringify(i.finalized)}${i.promotedFrom ? " promotedFrom" : ""}${i.convertedFrom ? " convertedFrom" : ""}`));
    const file = fileWith(reference, saved.section);
    const text = JSON.stringify(file, null, 2);
    writeFileSync(`${OUT}/fixtures/${reference}.composerproject.json`, text + "\n");
    writeFileSync(`${OUT}/fixtures/${reference}.compositions-section.json`, JSON.stringify(saved.section, null, 2) + "\n");
    if (reference === "astryx") astryxFile = file; else shadcnFile = file;
    const shared = pp.parseProjectImport(text);
    show("  the shared parser (parseProjectImport)", { ok: shared.ok, compositions: shared.compositions, flows: shared.flows?.length, steps: shared.flows?.[0]?.steps.length });
    show("  flows unchanged by the section", JSON.stringify(shared.flows) === JSON.stringify(pp.parseProjectImport(JSON.stringify(fileWith(reference, undefined))).flows));
    const p = await plan(text); expect(p.ok).toBe(true); if (!p.ok) return;
    show("  planned: state / section / binding", [p.report.state, p.report.section, p.binding]);
    show("  planned: refused", p.report.refused);
    const all = p.report.compositions.flatMap((c) => c.versions.map((v) => ({ key: `${id}/${c.composition}@${v.version}`, ...v })));
    show("  planned versions", all.map((v) => `${v.key.split("/")[1]} ${v.finalized ? "finalized" : "draft"} opens:${v.opens}`));
    show("  every planned version's runtime identity equals the saving side's", all.every((v) => v.identity === savedIdentity.get(v.key)));
    show("  status literals in the planned records", { versions: [...new Set(p.records.versions.map((d) => d.status))], drafts: [...new Set(p.records.drafts.map((d) => d.status))] });
    // The planned records are writable by the real validators into a NEW scope (in memory; the probe only).
    const target = ctx.scopedStore(mem(), project("new-project", reference));
    const results = [st.writeRecord("promotions", { promoted: p.records.promotions }, target), st.writeRecord("versions", { approved: p.records.versions, retired: [] }, target), st.writeRecord("drafts", { drafts: p.records.drafts }, target), st.writeRecord("conversions", { converted: p.records.conversions.map((c) => ({ ...c, project: "new-project" })) }, target)];
    show("  the planned records pass the real record validators (promotions, versions, drafts, conversions)", results.map((r: Json) => r.ok));
    const loaded = await rt.loadLibrary(target, { binding: B[reference] });
    show("  loaded from the new scope: entries / issues", [loaded.library.entries.map((e: Json) => `${e.id}:${e.versions.length}`), loaded.issues]);
    // Privacy: nothing of the forbidden records is in the file.
    const sentinels = [S1, S2, S3, "sentinel-retired", "sentinel-preference", "sentinel-journey", "sentinel-step", "sentinel-typed-value", "sentinel-commitment", "proj-astryx", "proj-shadcn", "withdrawn", "compositionSha256", "toolchainSha256"];
    show("  sentinels and forbidden names found in the file's text", sentinels.filter((s) => text.includes(s)));
    const sectionText = JSON.stringify(saved.section);
    show("  top-level `status` keys in travelling definitions", saved.section.items.flatMap((i: Json) => i.versions).filter((v: Json) => "status" in v.definition).length);
    if (reference === "astryx") show("  designer fields named status, approval, value kept", ['"name":"status"', '"name":"approval"', '"name":"value"', '"status":"approved","approval":"pending","value":"42"'].map((s) => sectionText.includes(s)));
    show("  file size (bytes, indent 2) / section size", [text.length, JSON.stringify(saved.section, null, 2).length]);
  }
  say("  An empty bound project:");
  const emptyStore = ctx.scopedStore(mem(), project("proj-empty", "astryx"));
  const emptySaved = save(emptyStore, "astryx"); expect(emptySaved.ok).toBe(true); if (!emptySaved.ok) return;
  show("  section", emptySaved.section);
  const emptyText = JSON.stringify(fileWith("astryx", emptySaved.section));
  show("  the A6a reader", pp.compositionsInFile(JSON.parse(emptyText)));
  const pe = await plan(emptyText) as proto.Plan;
  show("  planned: section / binding / compositions / refused", [pe.report.section, pe.binding, pe.report.compositions.length, pe.report.refused]);
  writeFileSync(`${OUT}/fixtures/empty-bound.compositions-section.json`, JSON.stringify(emptySaved.section, null, 2) + "\n");
});

test("B. integrity coverage (A6.2-D1)", async () => {
  say(); say("B. What each accidental change does: per-definition hashes only, against per-definition plus item hash");
  const outcome = async (file: Json) => { const p = await plan(JSON.stringify(file)) as proto.Plan; return p.report.section === "refused" ? `section refused (${p.report.refused[0]!.code})` : p.report.refused.length ? p.report.refused.map((r) => `${r.scope} ${r.composition ?? `#${r.position}`} refused (${r.code})`).join("; ") : `accepted: ${p.report.compositions.length} compositions`; };
  /** Option 1: as if no item hash existed (each item's hash is recomputed after the change). */
  const option1 = (file: Json) => { const f = clone(file); for (const i of f.compositions.items) if (i && typeof i === "object" && Array.isArray(i.versions) && i.versions.every((v: Json) => v?.definition)) i.itemHash = proto.itemHash(i); return f; };
  const idx = (f: Json, id: string) => f.compositions.items.findIndex((i: Json) => i.composition === id);
  const cases: Array<[string, (f: Json) => void]> = [
    ["nothing changed", () => {}],
    ["a definition: one character", (f) => { f.compositions.items[idx(f, "delete-account")].versions[0].definition.name = "Delete Account"; }],
    ["a version number inside a definition (2 becomes 4)", (f) => { f.compositions.items[idx(f, "delete-account")].versions[1].definition.version = 4; }],
    ["finalized: the top finalized number removed ([1,2] becomes [1]; v3 is the draft)", (f) => { f.compositions.items[idx(f, "delete-account")].finalized = [1]; }],
    ["finalized: the top finalized number removed after the draft was removed too", (f) => { const i = f.compositions.items[idx(f, "delete-account")]; i.versions.pop(); i.finalized = [1]; }],
    ["finalized: the draft's number added ([1,2] becomes [1,2,3])", (f) => { f.compositions.items[idx(f, "delete-account")].finalized = [1, 2, 3]; }],
    ["promotion provenance deleted", (f) => { delete f.compositions.items[idx(f, "guide-steps")].promotedFrom; }],
    ["promotion provenance substituted (another block)", (f) => { f.compositions.items[idx(f, "guide-steps")].promotedFrom.block = "auth-form"; }],
    ["promotion provenance: its version changed (1 becomes 2)", (f) => { f.compositions.items[idx(f, "guide-steps")].promotedFrom.version = 2; }],
    ["conversion provenance deleted", (f) => { delete f.compositions.items[idx(f, "delete-account")].convertedFrom; }],
    ["conversion provenance: the screen's id changed", (f) => { f.compositions.items[idx(f, "delete-account")].convertedFrom.screen.id = "another-screen"; }],
    ["the item's composition id changed", (f) => { f.compositions.items[idx(f, "delete-account")].composition = "remove-account"; }],
    ["a version entry deleted (v1 of three)", (f) => { const i = f.compositions.items[idx(f, "delete-account")]; i.versions.shift(); i.finalized = [2]; }],
    ["the versions listed in another order", (f) => { f.compositions.items[idx(f, "delete-account")].versions.reverse(); }],
    ["the items listed in another order", (f) => { f.compositions.items.reverse(); }],
    ["a whole item deleted", (f) => { f.compositions.items.splice(idx(f, "guide-steps"), 1); }],
    ["the section's reference changed (shadcn becomes astryx)", (f) => { f.compositions.reference = "astryx"; }],
    ["the section's base digest changed (one valid digest for another)", (f) => { f.compositions.baseSha256 = "992b51b8215792bb71cad38af691bc07a01cacd7a4049e256cd20f11fea01e63"; }],
    ["release history added or removed (previousBases)", (f) => { f.compositions.previousBases = ["992b51b8215792bb71cad38af691bc07a01cacd7a4049e256cd20f11fea01e63"]; }],
  ];
  say("  | accidental change | per-definition hashes only | per-definition and item hash (recommended) |");
  for (const [label, change] of cases) {
    const f = clone(shadcnFile); change(f);
    say(`  | ${label} | ${await outcome(option1(f))} | ${await outcome(f)} |`);
  }
  say("  A deliberate change, with every hash recomputed by whoever made it:");
  const forged = clone(shadcnFile); const g = forged.compositions.items.find((i: Json) => i.composition === "guide-steps"); delete g.promotedFrom; g.itemHash = proto.itemHash(g);
  show("promotion provenance deleted and the item hash recomputed", await outcome(forged));
  const p = await plan(JSON.stringify(forged)) as proto.Plan;
  show("promotion entries planned for it", p.records.promotions.filter((x) => x.composition === "guide-steps").length);
});

test("C. the promotion gate: what the model can tell (A6.2-D1, A6.2-D4)", async () => {
  say(); say("C. The promotion gate under the real workspace code");
  const blocks = await rt.promotableBlocks(B.shadcn);
  const promoted = au.promoteBlockFrom(blocks.find((b: Json) => b.id === "guide-steps"), B.shadcn.label, new Set()).composition;
  show("keys of a promoted definition (from promoteBlock)", Object.keys(promoted));
  show("the same definition written by hand: the parser's output is identical", JSON.stringify(parse(clone(promoted))) === JSON.stringify(parse(promoted)));
  show("a definition that states `upcastFrom` in a stored record", parse({ ...clone(promoted), upcastFrom: { block: "guide-steps", version: 1 } }) === null ? "refused by the record parser" : "accepted");
  const finalized = { ...promoted, status: "approved" };
  const cases: Array<[string, Json[]]> = [
    ["no promotion entry", []],
    ["an entry naming the packaged block", [{ composition: promoted.id, block: "guide-steps", version: 1, reference: B.shadcn.label }]],
    ["an entry naming a block this build does not have", [{ composition: promoted.id, block: "guide-steps", version: 7, reference: B.shadcn.label }]],
  ];
  for (const [label, promotedList] of cases) {
    const store = ctx.scopedStore(mem(), project("gate", "shadcn"));
    st.writeRecord("versions", { approved: [finalized], retired: [] }, store);
    st.writeRecord("drafts", { drafts: [{ ...promoted, version: 2 }] }, store);
    if (promotedList.length) st.writeRecord("promotions", { promoted: promotedList }, store);
    const loaded = await rt.loadLibrary(store, { binding: B.shadcn });
    const forFinal = await rt.promotionBlockers(loaded, loaded.library.get(promoted.id, 1));
    const forDraft = await rt.promotionBlockers(loaded, loaded.library.get(promoted.id, 2));
    show(`${label} · blockers for the FINALIZED v1 / for the draft v2`, [forFinal.length, forDraft.length, (forFinal[0] ?? "").slice(0, 110)]);
  }
  const store = ctx.scopedStore(mem(), project("gate2", "shadcn"));
  st.writeRecord("drafts", { drafts: [promoted] }, store);
  store.setItem(st.KEYS.promotions, "{not json");
  const loaded = await rt.loadLibrary(store, { binding: B.shadcn });
  show("a MALFORMED promotions record on a device: record status / blockers for the draft (inherited)", [st.readRecord("promotions", store).status, (await rt.promotionBlockers(loaded, loaded.library.get(promoted.id, 1))).length]);
});

test("D. design-system identity and packaged versions (A6.2-D3)", async () => {
  say(); say("D. Design-system identity and packaged versions, with the real pre-F2 and post-F2 shadcn/ui");
  const d = digest.contractDigest;
  show("packaged references", env.packaged);
  show("pre-F2 shadcn/ui: name / dspack / version / base digest", [old.contract.name, old.contract.dspack, old.contract.version, await d(old.contract)]);
  show("this build's shadcn/ui: name / dspack / version / base digest", [B.shadcn.contract.name, B.shadcn.contract.dspack, B.shadcn.contract.version, await d(B.shadcn.contract)]);
  // A copy saved by the pre-F2 build: that build's vocabulary and base digest, content made before F2.
  const oldStore = ctx.scopedStore(mem(), project("proj-old", "shadcn"));
  st.writeRecord("versions", { approved: [deleteAccount(1, "approved")], retired: [] }, oldStore);
  st.writeRecord("drafts", { drafts: [deleteAccount(2, "draft", undefined, "Delete account (clearer)")] }, oldStore);
  const oldSaved = save(oldStore, "shadcn", undefined, old.baseSha256); if (!oldSaved.ok) throw new Error("save");
  preF2File = fileWith("shadcn", oldSaved.section, { contract: old.contract, profile: old.profile });
  writeFileSync(`${OUT}/fixtures/shadcn-pre-f2.compositions-section.json`, JSON.stringify(oldSaved.section, null, 2) + "\n");
  const oldEnv: proto.Env = { ...env, packaged: { ...env.packaged, shadcn: { name: old.reference.name, dspack: old.reference.dspack, version: old.reference.version, baseSha256: old.baseSha256 } }, opens: (def, ref) => rt.definitionIssues(def, ref === "shadcn" ? old : B.astryx) };
  const line = async (label: string, file: Json, e = env) => {
    const p = await plan(JSON.stringify(file), e);
    if (!p.ok) return say(`  | ${label} | file refused: ${p.error} | | |`);
    const r = p.report.release;
    say(`  | ${label} | ${p.report.section}${p.report.section === "refused" ? ` (${p.report.refused[0]!.code})` : ""} | ${r ? `packaged version ${r.packagedVersion}; upstream version ${r.upstreamVersion}; DSPack format ${r.dspackFormat}` : "—"} | ${p.report.section === "accepted" ? `${p.binding!.reference}; ${p.report.compositions.flatMap((c) => c.versions.map((v) => `${c.composition}@${v.version} opens:${v.opens}`)).join(", ")}` : "unbound"} |`);
  };
  say("  | file | section | release, as the planner classifies it | binding and versions |");
  await line("post-F2 copy into this build (the same packaged contract)", shadcnFile);
  await line("pre-F2 copy into this build (the real F2 difference)", preF2File);
  await line("post-F2 copy into the pre-F2 build (the receiving loader is the old one)", shadcnFile, oldEnv);
  const vary = (change: (f: Json) => void) => { const f = clone(shadcnFile); change(f); return f; };
  await line("the same system, upstream version 3.3.0 stated", vary((f) => { f.contract.version = "3.3.0"; }));
  await line("the same system, no upstream version stated", vary((f) => { delete f.contract.version; }));
  await line("the same system, DSPack format 0.5 stated", vary((f) => { f.contract.dspack = "0.5"; }));
  await line("another design system's vocabulary under reference shadcn (Astryx's contract)", vary((f) => { f.contract = B.astryx.contract; f.profile = B.astryx.profile; }));
  await line("a renamed vocabulary (name: \"Acme UI\")", vary((f) => { f.contract.name = "Acme UI"; }));
  await line("a name differing only in case (\"Shadcn/UI\")", vary((f) => { f.contract.name = "Shadcn/UI"; }));
  await line("no name in the vocabulary", vary((f) => { delete f.contract.name; }));
  await line("an unknown reference (\"material\")", vary((f) => { f.compositions.reference = "material"; }));
  await line("the contract has no components (the shared parser's rule)", vary((f) => { delete f.contract.components; }));
  await line("format 0.2 (the shared parser's rule)", vary((f) => { f.composerProjectExport = "0.2"; }));
  const live = (await import(`${ROOT}/packages/composer-core/src/blocks/eligibility.ts`)).liveBaseDigest;
  show("the travelled vocabulary against this build's packaged contract (liveBaseDigest): post-F2 copy equal / pre-F2 copy equal", [(await live(shadcnFile.contract, B.shadcn.contract)) === B.shadcn.baseSha256, (await live(preF2File.contract, B.shadcn.contract)) === B.shadcn.baseSha256]);
});

test("E. the validation disposition matrix (A6.2-D4)", async () => {
  say(); say("E. Dispositions, each produced by the planner over the shadcn/ui fixture changed in one way");
  const rehash = (i: Json) => { for (const v of i.versions) v.contentHash = proto.portableHash(v.definition); i.itemHash = proto.itemHash(i); };
  const item = (f: Json, id = "delete-account") => f.compositions.items.find((i: Json) => i.composition === id);
  const cases: Array<[string, (f: Json) => void | Json]> = [
    ["section is null", (f) => { f.compositions = null; }],
    ["section is an array", (f) => { f.compositions = []; }],
    ["section is {}", (f) => { f.compositions = {}; }],
    ["an unknown section key (authority: {…})", (f) => { f.compositions.authority = { approved: ["delete-account@1"] }; }],
    ["an unknown hash form", (f) => { f.compositions.hashForm = "sha256:jcs/1"; }],
    ["a malformed base digest", (f) => { f.compositions.baseSha256 = "17F6D6"; }],
    ["previousBases holds nine digests", (f) => { f.compositions.previousBases = Array.from({ length: 9 }, (_, i) => String(i).repeat(64)); }],
    ["previousBases repeats a digest", (f) => { f.compositions.previousBases = ["a".repeat(64), "a".repeat(64)]; }],
    ["previousBasesIncomplete: false", (f) => { f.compositions.previousBasesIncomplete = false; }],
    ["items is not an array", (f) => { f.compositions.items = { "delete-account": {} }; }],
    ["items is empty", (f) => { f.compositions.items = []; }],
    ["an item is not an object", (f) => { f.compositions.items.push("delete-account"); }],
    ["an item with an unknown key (approvals: […])", (f) => { item(f).approvals = [{ approvedAt: "2026-12-01T00:00:00Z" }]; }],
    ["an item with no itemHash", (f) => { delete item(f).itemHash; }],
    ["a version entry with an unknown key (approvedAt)", (f) => { item(f).versions[0].approvedAt = "2026-12-01T00:00:00Z"; }],
    ["two items with one composition id", (f) => { f.compositions.items.push(clone(item(f))); }],
    ["three items with one composition id, one of them altered", (f) => { const a = clone(item(f)); const b = clone(item(f)); b.versions.pop(); rehash(b); f.compositions.items.push(a, b); }],
    ["two versions with one number (hashes correct)", (f) => { const i = item(f); i.versions[1].definition.version = 1; rehash(i); }],
    ["two drafts (finalized [1]; v2 and v3 open)", (f) => { const i = item(f); i.finalized = [1]; rehash(i); }],
    ["a draft below a finalized version (finalized [2,3])", (f) => { const i = item(f); i.finalized = [2, 3]; rehash(i); }],
    ["finalized names a version that is not there", (f) => { const i = item(f); i.finalized = [1, 2, 9]; rehash(i); }],
    ["finalized is not ascending ([2,1])", (f) => { const i = item(f); i.finalized = [2, 1]; rehash(i); }],
    ["finalized holds a string", (f) => { const i = item(f); i.finalized = ["1", 2]; rehash(i); }],
    ["`status` in a travelling definition", (f) => { const i = item(f); i.versions[0].definition.status = "approved"; rehash(i); }],
    ["a definition's id differs from its item's", (f) => { const i = item(f); i.versions[0].definition.id = "other"; rehash(i); }],
    ["a malformed content hash", (f) => { item(f).versions[0].contentHash = "xyz"; }],
    ["a content hash that does not match", (f) => { item(f).versions[0].definition.summary += " "; }],
    ["an item hash that does not match (the draft's number added to finalized)", (f) => { item(f).finalized = [1, 2, 3]; }],
    ["a definition with a key this build's parser does not know (hashes correct)", (f) => { const i = item(f); i.versions[2].definition.approvedBy = "someone"; rehash(i); }],
    ["a definition of a later schema (a new field, hashes correct)", (f) => { const i = item(f); i.versions[0].definition.audience = ["agents"]; rehash(i); }],
    ["a definition this build's design system refuses (an Astryx component, hashes correct)", (f) => { const i = item(f); i.versions[0].definition.states[0].template = { component: "metadata-list", props: { items: [{ label: "A", value: "B" }] } }; rehash(i); }],
    ["a malformed promotion entry (no block)", (f) => { const i = item(f, "guide-steps"); delete i.promotedFrom.block; rehash(i); }],
    ["a promotion entry with an unknown key", (f) => { const i = item(f, "guide-steps"); i.promotedFrom.resolved = true; rehash(i); }],
    ["a promotion entry naming another design system", (f) => { const i = item(f, "guide-steps"); i.promotedFrom.reference = "Astryx"; rehash(i); }],
    ["a promotion entry naming a block this build does not have", (f) => { const i = item(f, "guide-steps"); i.promotedFrom.version = 7; rehash(i); }],
    ["a malformed conversion entry (a date that is not one)", (f) => { const i = item(f); i.convertedFrom.at = "yesterday"; rehash(i); }],
    ["a conversion entry that names a project", (f) => { const i = item(f); i.convertedFrom.project = "proj-shadcn"; rehash(i); }],
  ];
  say("  | finding | A6a reader | section | refusals | planned compositions (versions; opens) | planned records p/v/d/c |");
  for (const [label, change] of cases) {
    const f = clone(shadcnFile); change(f);
    const text = JSON.stringify(f);
    const p = await plan(text);
    if (!p.ok) { say(`  | ${label} | — | file refused | ${p.error} | | |`); continue; }
    say(`  | ${label} | ${pp.compositionsInFile(f)} | ${p.report.section}${p.binding ? ` · bound ${p.binding.reference}` : " · unbound"} | ${p.report.refused.map((r) => `${r.scope}${r.composition ? ` ${r.composition}` : r.position !== undefined ? ` #${r.position}` : ""}${r.version ? ` v${r.version}` : ""}: ${r.code}`).join("; ") || "none"} | ${p.report.compositions.map((c) => `${c.composition}(${c.versions.map((v) => `${v.version}${v.opens ? "" : " opens:false"}`).join(",")})`).join(" ") || "none"} | ${[p.records.promotions.length, p.records.versions.length, p.records.drafts.length, p.records.conversions.length].join("/")} |`);
  }
  say("  File level (the shared parser's own refusals; nothing is planned):");
  for (const [label, text] of [["not JSON", "{"], ["not an object", "[]"], ["format 0.2", JSON.stringify({ ...shadcnFile, composerProjectExport: "0.2" })], ["malformed flows", JSON.stringify({ ...shadcnFile, flows: [{ id: 1 }] })]] as const) show(label, await plan(text));
});

test("F. saving what is stored (A6.2-D5)", async () => {
  say(); say("F. The saver over stored records as they can be found");
  const fresh = (id: string, reference: "astryx" | "shadcn" = "astryx") => { const base = mem(); return { base, store: ctx.scopedStore(base, project(id, reference)) as any }; };
  const describe = (r: proto.SaveResult) => (r.ok ? `saved: ${r.section.items.map((i: Json) => `${i.composition}[${i.versions.map((v: Json) => v.definition.version)}] finalized ${JSON.stringify(i.finalized)}${i.promotedFrom ? " promoted" : ""}${i.convertedFrom ? " converted" : ""}`).join("; ") || "no items"}${r.notes.length ? ` · notes ${JSON.stringify(r.notes)}` : ""}` : `STOPPED: ${JSON.stringify(r.stops)}`);
  const search = { ...JSON.parse(readFileSync(`${ROOT}/apps/composer/experimental/compositions/astryx.compositions.json`, "utf8")).compositions.find((c: Json) => c.id === "hotel-search"), status: "approved" };
  {
    // A definition this build's design system cannot open: a shadcn/ui definition in an Astryx project.
    const { store } = fresh("unopenable");
    st.writeRecord("versions", { approved: [search, deleteAccount(1, "approved")], retired: [] }, store);
    st.writeRecord("drafts", { drafts: [deleteAccount(2, "draft")] }, store);
    const loaded = await rt.loadLibrary(store, { binding: B.astryx });
    show("the workspace's library shows / keeps unopened", [loaded.library.entries.map((e: Json) => e.id), { approved: loaded.stored.unopened.approved.map((c: Json) => `${c.id}@${c.version}`), drafts: loaded.stored.unopened.drafts.map((c: Json) => `${c.id}@${c.version}`) }]);
    const r = save(store, "astryx");
    show("unopenable finalized version and draft", describe(r));
    if (r.ok) {
      const p = await plan(JSON.stringify(fileWith("astryx", r.section))) as proto.Plan;
      show("planned on an Astryx build", p.report.compositions.map((c) => `${c.composition}: ${c.versions.map((v) => `v${v.version} opens:${v.opens} identity:${v.identity ? "computed" : "null"}`).join(", ")}`));
      const sfile = fileWith("shadcn", { ...r.section, reference: "shadcn", baseSha256: B.shadcn.baseSha256 });
      const ps = await plan(JSON.stringify(sfile)) as proto.Plan;
      show("the same definitions planned where they fit (a shadcn/ui binding)", ps.report.compositions.map((c) => `${c.composition}: ${c.versions.map((v) => `v${v.version} opens:${v.opens}`).join(", ")}`));
    }
  }
  const raw = (store: any, kind: string, data: Json) => store.setItem(st.KEYS[kind], JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version: 1, data }));
  {
    const { store } = fresh("dup-identical");
    raw(store, "versions", { approved: [search, clone(search)], retired: [] });
    show("identical duplicates in the versions record (record status)", st.readRecord("versions", store).status);
    show("identical historical duplicates", describe(save(store, "astryx")));
    show("the stored record is unchanged by the save", JSON.parse(store.getItem(st.KEYS.versions)).data.approved.length);
  }
  {
    const { store } = fresh("conflict");
    raw(store, "versions", { approved: [search, { ...clone(search), name: "Hotel search (other)" }], retired: [] });
    show("conflicting definitions under one id and version", describe(save(store, "astryx")));
  }
  {
    const { store } = fresh("leftover");
    st.writeRecord("versions", { approved: [search], retired: [] }, store);
    st.writeRecord("drafts", { drafts: [{ ...clone(search), status: "draft" }] }, store);
    show("a draft copy an approval left behind (the same content as the finalized version)", describe(save(store, "astryx")));
    st.writeRecord("drafts", { drafts: [{ ...clone(search), status: "draft", name: "Hotel search (edited elsewhere)" }] }, store);
    show("a draft under a finalized version's number with DIFFERENT content", describe(save(store, "astryx")));
  }
  {
    const { store } = fresh("rules");
    st.writeRecord("versions", { approved: [{ ...clone(search), version: 2 }], retired: [] }, store);
    st.writeRecord("drafts", { drafts: [{ ...clone(search), status: "draft", version: 1, name: "older draft" }] }, store);
    show("a draft numbered below a finalized version", describe(save(store, "astryx")));
    st.writeRecord("drafts", { drafts: [{ ...clone(search), status: "draft", version: 3 }, { ...clone(search), status: "draft", version: 4 }] }, store);
    show("two drafts of one composition", describe(save(store, "astryx")));
  }
  for (const [label, kind, value] of [["a versions record that is not JSON", "versions", "{oops"], ["a versions record of another envelope version", "versions", JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 2, data: {} })], ["a drafts record holding a definition this build's parser refuses", "drafts", JSON.stringify({ schema: "composer.experimental.workspace/drafts", version: 1, data: { drafts: [{ ...clone(search), status: "draft", audience: ["agents"] }] } })], ["a promotions record that is not JSON", "promotions", "{oops"], ["a conversions record that is not JSON", "conversions", "{oops"], ["a conversions record naming another project", "conversions", JSON.stringify({ schema: "composer.experimental.workspace/conversions", version: 1, data: { converted: [{ composition: "hotel-search", screen: { id: "x", name: "X" }, project: "someone-else", at: "2026-12-14T10:02:11.000Z", surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } }] } })]] as const) {
    const { store } = fresh("unreadable");
    st.writeRecord("versions", { approved: [search], retired: [] }, store);
    store.setItem(st.KEYS[kind], value);
    show(`${label} (reads ${st.readRecord(kind, store).status})`, describe(save(store, "astryx")));
  }
  {
    const r = proto.buildSection({ reference: "astryx", baseSha256: B.astryx.baseSha256, history: { previousBases: [], incomplete: false }, read: (kind) => st.readRecord(kind, null) });
    show("storage that cannot be read at all (reads unavailable)", describe(r));
    const { store } = fresh("missing");
    st.writeRecord("versions", { approved: [search], retired: [] }, store);
    show("no promotions and no conversions record (reads missing)", describe(save(store, "astryx")));
    st.writeRecord("promotions", { promoted: [{ composition: "gone", block: "records-table", version: 1, reference: "Astryx" }] }, store);
    show("a promotion entry whose composition is not stored", describe(save(store, "astryx")));
  }
  {
    // A version whose approval was withdrawn: the withdrawal lives in records the saver never opens.
    const { base, store } = fresh("withdrawn");
    st.writeRecord("versions", { approved: [search], retired: [] }, store);
    st.writeRecord("authorization", { withdrawn: [{ composition: "hotel-search", version: 1, compositionSha256: S5, origin: "device" }] }, store);
    const rec = recording(base);
    const r = save(ctx.scopedStore(rec.store, project("withdrawn", "astryx")), "astryx");
    show("a withdrawn finalized version", describe(r));
    show("keys read", [...new Set(rec.reads)].map((k) => k.split(".").pop()));
    show("the withdrawal's digest in the section", r.ok && JSON.stringify(r.section).includes(S5));
  }
  {
    // Negative control: a saver that also read the approvals record would be caught by the recorded keys.
    const rec = recording(astryxBase);
    const leaky = ctx.scopedStore(rec.store, project("proj-astryx", "astryx"));
    save(leaky, "astryx"); st.readRecord("approvals", leaky);
    const allowed = new Set(["versions", "drafts", "promotions", "conversions"]);
    show("negative control: a leaking reader's keys outside the allow-list", [...new Set(rec.reads)].map((k) => k.split(".").pop()).filter((k) => !allowed.has(k!)));
  }
});

test("G. release history (A6.2-D6)", () => {
  say(); say("G. Release history over repeated saves and restores");
  const [A, Bd, C] = ["a", "b", "c"].map((x) => x.repeat(64));
  const short = (h: proto.History, base: string) => `base ${base[0]!.toUpperCase()} · previousBases [${h.previousBases.map((d) => d[0]!.toUpperCase()).join(", ")}]${h.incomplete ? " · incomplete" : ""}`;
  // save at X; then each hop restores the previous file and saves again under the next build.
  const travel = (path: string[]) => {
    let file: { base: string; h: proto.History } = { base: path[0]!, h: proto.historyForSave(path[0]!, null) };
    const out = [short(file.h, file.base)];
    for (const next of path.slice(1)) {
      const restored = { file: file.base, previous: file.h.previousBases, incomplete: file.h.incomplete };
      file = { base: next, h: proto.historyForSave(next, restored) };
      out.push(short(file.h, file.base));
    }
    return out.join("  →  ");
  };
  show("A → B → C → A", travel([A, Bd, C, A]));
  show("A → A → A (the same packaged version each time)", travel([A, A, A]));
  show("A → B → A → B → A", travel([A, Bd, A, Bd, A]));
  const ten = Array.from({ length: 11 }, (_, i) => i.toString(16).repeat(64));
  show("eleven distinct packaged versions (0 to a)", travel(ten).split("  →  ").slice(-3).join("  →  ").replace(/BASE/g, "base"));
  show("a restored project whose restore record cannot be read", short(proto.historyForSave(C, "unreadable"), C));
  show("a project that was never restored", short(proto.historyForSave(A, null), A));
  const carried = proto.historyForSave(Bd, { file: A, previous: [], incomplete: true });
  show("incompleteness is carried forward by a later save", short(carried, Bd));
});

test("H. no storage, authority or network side effects from planning", async () => {
  say(); say("H. Side effects of the planner over the Astryx fixture");
  const touched: string[] = [];
  const spy = (name: string) => new Proxy(function () {}, { get: (_t, p) => { touched.push(`${name}.${String(p)}`); return () => { throw new Error(`${name}.${String(p)} was called`); }; }, apply: () => { touched.push(`${name}()`); throw new Error(`${name} was called`); } });
  const g = globalThis as any;
  const before = { window: g.window, indexedDB: g.indexedDB, fetch: g.fetch, localStorage: g.localStorage };
  g.window = { localStorage: spy("localStorage") }; g.localStorage = spy("localStorage"); g.indexedDB = spy("indexedDB"); g.fetch = spy("fetch");
  let p: any;
  try { p = await plan(JSON.stringify(astryxFile)); } finally { g.window = before.window; g.indexedDB = before.indexedDB; g.fetch = before.fetch; g.localStorage = before.localStorage; }
  show("planned compositions", p.report.compositions.length);
  show("localStorage, indexedDB or fetch touched", touched);
  show("the report's state", p.report.state);
});
