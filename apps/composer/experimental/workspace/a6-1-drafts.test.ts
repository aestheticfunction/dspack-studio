/**
 * A6.1, G2 (docs/repositioning/d1-publication/functional/A6.1.md; A6-ARCHITECTURE.md, W1, probe 4, M6): a stored
 * definition this build cannot open is kept as it was stored, whatever ordinary authoring does next.
 *
 * A definition is "unopenable" here when its record reads (the envelope and every definition are well formed) but the
 * project's design system refuses it: an Astryx template stored in a shadcn/ui project, a shadcn/ui one in an Astryx
 * project. Before A6.1 the loader left it out of the library and every drafts writer rewrote the record from the loaded
 * subset, so the next ordinary write dropped it (probe 4). A malformed record is a different thing and keeps its own
 * rule (storage.ts: copied once to `.preserved`), tested here as a control.
 *
 * Every case runs in a shadcn/ui and an Astryx project. Synthetic fixtures, in-memory stores, the real loader,
 * governor, checks and writers.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CONVERSION_DIGEST_FORM, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { approveVersion, createDraft, discardDraftVersion, editDraft, promoteBlockDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { scopedStore, type WorkspaceContext } from "./context";
import { conversionRecord, storeConversion } from "./conversion";
import { blankComposition, createComposition } from "./new-composition";
import { bindingFor, checkVersion, governorFor, loadLibrary, promotableBlocks, type LoadedLibrary } from "./runtime";
import { readRecord, writeRecord, type KeyValueStore } from "./storage";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

type Json = Record<string, any>;
type System = "shadcn" | "astryx";
type Memory = KeyValueStore & { data: Map<string, string>; length: number; key(i: number): string | null; removeItem(k: string): void };
function memory(): Memory {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const ID: Record<System, string> = { shadcn: "a6100000-0b5e-4b8a-9f2c-1e7d4a5b6c01", astryx: "a6100000-0b5e-4b8a-9f2c-1e7d4a5b6c02" };
const project = (system: System): WorkspaceContext => ({ kind: "project", id: ID[system], name: "A6.1", referenceId: system });
const other = (system: System): System => (system === "shadcn" ? "astryx" : "shadcn");

/** A minimal valid composition of each design system: the same definition, with that system's template. */
const TEMPLATE: Record<System, Json> = {
  shadcn: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] },
  astryx: { component: "card", children: [{ component: "text", props: { type: "display-3" }, text: "Newsletter" }] },
};
const PURPOSE: Record<System, string> = { shadcn: "preference-settings", astryx: "structured-editing" };
function definition(system: System, over: Partial<CompositionDefinition> & { id: string; version: number; status: "draft" | "approved" }): CompositionDefinition {
  return {
    name: over.id.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()),
    summary: "A synthetic composition.",
    parameters: [],
    data: [],
    inputs: [],
    actions: [],
    states: [{ id: "start", purpose: PURPOSE[system], guard: { always: true }, template: structuredClone(TEMPLATE[system]) }],
    scenarios: [{ id: "example", data: {}, expect: "ok" }],
    ...over,
  } as unknown as CompositionDefinition;
}

const key = (system: System, kind: string) => `composer.experimental.workspace.project.${ID[system]}.${kind}`;
const rawOf = (base: Memory, system: System, kind: string) => base.data.get(key(system, kind));
const storedList = (base: Memory, system: System, kind: "drafts" | "versions") => {
  const raw = rawOf(base, system, kind);
  if (!raw) return [] as Json[];
  const data = JSON.parse(raw).data;
  return (kind === "drafts" ? data.drafts : data.approved) as Json[];
};
const find = (list: Json[], id: string, version: number) => list.find((c) => c.id === id && c.version === version);

/**
 * A project whose drafts record holds `drafts` and whose versions record holds `approved`, as an earlier or newer build
 * left them; the library as this build loads it.
 */
async function setUp(system: System, records: { drafts?: CompositionDefinition[]; approved?: CompositionDefinition[]; promoted?: Json[]; converted?: Json[] }) {
  const base = memory();
  const store = scopedStore(base, project(system))!;
  if (records.drafts) expect(writeRecord("drafts", { drafts: records.drafts }, store).ok).toBe(true);
  if (records.approved) expect(writeRecord("versions", { approved: records.approved, retired: [] }, store).ok).toBe(true);
  if (records.promoted) expect(writeRecord("promotions", { promoted: records.promoted as never }, store).ok).toBe(true);
  if (records.converted) expect(writeRecord("conversions", { converted: records.converted as never }, store).ok).toBe(true);
  const binding = bindingFor(project(system));
  const loaded = await loadLibrary(store, { world: "sample", binding });
  // The records as this build stored them, before anything else is done: what every later write must keep, byte for
  // byte. (The writer stores each definition as the composition parser reads it back, its keys in the parser's order.)
  const before = { drafts: storedList(base, system, "drafts"), versions: storedList(base, system, "versions") };
  return { base, store, binding, loaded, before };
}

/** The stored bytes of one definition, as it was before the operation; never undefined (the case would be vacuous). */
const was = (list: Json[], id: string, version: number) => {
  const c = find(list, id, version);
  expect(c, `${id}@${version} was stored before the operation`).toBeDefined();
  return bytes(c);
};

/** The unopenable definition, as it was written: the exact bytes of its JSON. */
const bytes = (c: Json | undefined) => (c === undefined ? undefined : JSON.stringify(c));

/** A fitting finalized composition, a fitting draft of another, and an unopenable draft of a third. */
function world(system: System) {
  const finalized = definition(system, { id: "fits-final", version: 1, status: "approved" });
  const draft = definition(system, { id: "fits-draft", version: 1, status: "draft" });
  const unopenable = definition(other(system), { id: "from-elsewhere", version: 1, status: "draft", summary: "Made where this design system's rules were different." });
  return { finalized, draft, unopenable };
}

async function approveDraftHere(loaded: LoadedLibrary, store: KeyValueStore, binding: ReturnType<typeof bindingFor>, id: string, version: number) {
  const governor = await governorFor("none", undefined, "0.9.1", binding);
  const draft = loaded.library.get(id, version)!;
  const check = await checkVersion(governor, draft, store);
  expect(check.approval, "the fitting draft's checks pass").not.toBeNull();
  return approveVersion(loaded, governor, id, version, check, store, memoryAuthority(sharedMemory()));
}

for (const system of ["shadcn", "astryx"] as const) {
  describe(`A6.1 G2, ${system === "shadcn" ? "shadcn/ui" : "Astryx"} project: a stored definition this build cannot open survives ordinary authoring`, () => {
    it("reproduces the set-up: the unopenable draft is left out of the library and reported, and its record still reads", async () => {
      const { finalized, draft, unopenable } = world(system);
      const { loaded, store } = await setUp(system, { drafts: [unopenable, draft], approved: [finalized] });
      expect(loaded.library.entries.map((e) => e.id).sort()).toEqual(["fits-draft", "fits-final"]);
      expect(loaded.issues.join(" ")).toMatch(/draft from-elsewhere@1 on this device was left out/);
      // Representable, not malformed: the record reads, and the definition is in it.
      const read = readRecord("drafts", store);
      expect(read.status).toBe("ok");
      expect(read.value.drafts.map((d) => d.id)).toContain("from-elsewhere");
    });

    it("editing another draft keeps it, byte for byte", async () => {
      const { finalized, draft, unopenable } = world(system);
      const { base, loaded, store, before } = await setUp(system, { drafts: [unopenable, draft], approved: [finalized] });
      const r = await editDraft(loaded, "fits-draft", 1, (d) => void (d.summary = "Edited."), store);
      expect(r.ok).toBe(true);
      expect(bytes(find(storedList(base, system, "drafts"), "from-elsewhere", 1))).toBe(was(before.drafts, "from-elsewhere", 1));
      expect(find(storedList(base, system, "drafts"), "fits-draft", 1)!.summary).toBe("Edited.");
    });

    it("creating a draft of another composition keeps it", async () => {
      const { finalized, unopenable } = world(system);
      const { base, loaded, store, before } = await setUp(system, { drafts: [unopenable], approved: [finalized] });
      const r = await createDraft(loaded, "fits-final", store);
      expect(r.ok).toBe(true);
      expect(bytes(find(storedList(base, system, "drafts"), "from-elsewhere", 1))).toBe(was(before.drafts, "from-elsewhere", 1));
      expect(find(storedList(base, system, "drafts"), "fits-final", 2)).toBeDefined();
    });

    it("promoting a block keeps it", async () => {
      const { unopenable } = world(system);
      const { base, loaded, store, binding, before } = await setUp(system, { drafts: [unopenable] });
      const block = (await promotableBlocks(binding))[0]!;
      const r = await promoteBlockDraft(loaded, block, binding.label, store);
      expect(r.ok).toBe(true);
      expect(bytes(find(storedList(base, system, "drafts"), "from-elsewhere", 1))).toBe(was(before.drafts, "from-elsewhere", 1));
    });

    it("approving another draft keeps it (the drafts record) and keeps an unopenable finalized version (the versions record)", async () => {
      const { draft, unopenable } = world(system);
      const unopenableFinal = definition(other(system), { id: "final-from-elsewhere", version: 1, status: "approved" });
      const { base, loaded, store, binding, before } = await setUp(system, { drafts: [unopenable, draft], approved: [unopenableFinal] });
      const r = await approveDraftHere(loaded, store, binding, "fits-draft", 1);
      expect(r.ok).toBe(true);
      expect(bytes(find(storedList(base, system, "drafts"), "from-elsewhere", 1))).toBe(was(before.drafts, "from-elsewhere", 1));
      expect(bytes(find(storedList(base, system, "versions"), "final-from-elsewhere", 1))).toBe(was(before.versions, "final-from-elsewhere", 1));
      expect(find(storedList(base, system, "drafts"), "fits-draft", 1), "the approved draft's own copy is removed").toBeUndefined();
    });

    it("discarding another draft keeps it", async () => {
      const { draft, unopenable } = world(system);
      const { base, loaded, store, before } = await setUp(system, { drafts: [unopenable, draft] });
      const r = await discardDraftVersion(loaded, "fits-draft", 1, store);
      expect(r.ok).toBe(true);
      expect(storedList(base, system, "drafts").map((d) => d.id)).toEqual(["from-elsewhere"]);
      expect(bytes(find(storedList(base, system, "drafts"), "from-elsewhere", 1))).toBe(was(before.drafts, "from-elsewhere", 1));
    });

    it("making a new composition keeps it", async () => {
      const { unopenable } = world(system);
      const { base, loaded, store, binding, before } = await setUp(system, { drafts: [unopenable] });
      const made = blankComposition(binding, { name: "Brand new", purpose: PURPOSE[system] }, loaded.library.entries.map((e) => e.id));
      const r = await createComposition(loaded, made, store);
      expect(r.ok).toBe(true);
      expect(bytes(find(storedList(base, system, "drafts"), "from-elsewhere", 1))).toBe(was(before.drafts, "from-elsewhere", 1));
    });

    it("storing a composition made from a screen keeps it", async () => {
      const { unopenable } = world(system);
      const { base, loaded, store, binding, before } = await setUp(system, { drafts: [unopenable] });
      const made = blankComposition(binding, { name: "From a screen", purpose: PURPOSE[system] }, loaded.library.entries.map((e) => e.id));
      const record = await conversionRecord(made, { id: "ex.kept", name: "Kept", surface: { root: TEMPLATE[system] } as never, source: undefined }, ID[system], new Date("2026-12-15T00:00:00.000Z"));
      const r = await storeConversion(loaded, made, record, store);
      expect(r.ok).toBe(true);
      expect(bytes(find(storedList(base, system, "drafts"), "from-elsewhere", 1))).toBe(was(before.drafts, "from-elsewhere", 1));
    });

    it("a hidden draft is never replaced by a new draft of the same composition: creating one is refused, and nothing is written", async () => {
      // v1 opens here; its draft v2 was made where the rules differ, so it does not.
      const v1 = definition(system, { id: "settings", version: 1, status: "approved" });
      const hiddenDraft = definition(other(system), { id: "settings", version: 2, status: "draft" });
      const { base, loaded, store } = await setUp(system, { drafts: [hiddenDraft], approved: [v1] });
      expect(loaded.library.entry("settings")!.draft, "the library shows no draft").toBeNull();
      const before = rawOf(base, system, "drafts");
      const r = await createDraft(loaded, "settings", store);
      expect(r.ok).toBe(false);
      expect(rawOf(base, system, "drafts"), "the drafts record is unchanged").toBe(before);
      expect(storedList(base, system, "drafts").filter((d) => d.id === "settings")).toHaveLength(1);
    });

    it("a new draft is numbered above every stored version, not only the versions this build opened", async () => {
      const v1 = definition(system, { id: "settings", version: 1, status: "approved" });
      const hiddenV2 = definition(other(system), { id: "settings", version: 2, status: "approved" });
      const { base, loaded, store, before } = await setUp(system, { approved: [v1, hiddenV2] });
      expect(loaded.library.entry("settings")!.versions.map((v) => v.version)).toEqual([1]);
      const r = await createDraft(loaded, "settings", store);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.version, "above v2, which is stored but not opened").toBe(3);
      expect(storedList(base, system, "drafts").map((d) => `${d.id}@${d.version}`)).toEqual(["settings@3"]);
      expect(bytes(find(storedList(base, system, "versions"), "settings", 2))).toBe(was(before.versions, "settings", 2));
    });

    it("a composition id held only by a stored definition is taken: a new composition, a conversion or a promotion does not reuse it", async () => {
      const { unopenable } = world(system);
      const { base, loaded, store, binding } = await setUp(system, { drafts: [unopenable] });
      // A new composition named into the same id is refused, with nothing written.
      const named = blankComposition(binding, { name: "From elsewhere", purpose: PURPOSE[system] }, []);
      expect(named.id).toBe("from-elsewhere");
      const before = rawOf(base, system, "drafts");
      expect((await createComposition(loaded, named, store)).ok).toBe(false);
      const record = await conversionRecord(named, { id: "ex.kept", name: "Kept", surface: { root: TEMPLATE[system] } as never, source: undefined }, ID[system], new Date("2026-12-15T00:00:00.000Z"));
      expect((await storeConversion(loaded, named, record, store)).ok).toBe(false);
      expect(rawOf(base, system, "drafts")).toBe(before);
      // A promotion whose block would take that id is given another.
      const block = (await promotableBlocks(binding))[0]!;
      const clean = await setUp(system, {});
      const plain = await promoteBlockDraft(clean.loaded, block, binding.label, clean.store);
      expect(plain.ok).toBe(true);
      if (!plain.ok) return;
      const held = definition(other(system), { id: plain.id, version: 1, status: "draft" });
      const busy = await setUp(system, { drafts: [held] });
      const again = await promoteBlockDraft(busy.loaded, block, binding.label, busy.store);
      expect(again.ok).toBe(true);
      if (!again.ok) return;
      expect(again.id).not.toBe(plain.id);
      expect(bytes(find(storedList(busy.base, system, "drafts"), plain.id, 1))).toBe(was(busy.before.drafts, plain.id, 1));
    });

    it("discarding a draft keeps the provenance of a stored version of the same composition that this build cannot open; unrelated provenance is untouched", async () => {
      const hiddenFinal = definition(other(system), { id: "settings", version: 1, status: "approved" });
      const draft = definition(system, { id: "settings", version: 2, status: "draft" });
      const promoted = [
        { composition: "settings", block: "some-block", version: 1, reference: "Elsewhere" },
        { composition: "unrelated", block: "other-block", version: 3, reference: "Elsewhere" },
      ];
      const converted = [
        { composition: "settings", screen: { id: "ex.a", name: "A" }, project: ID[system], at: "2026-12-01T00:00:00.000Z", surface: { form: CONVERSION_DIGEST_FORM, sha256: "a".repeat(64) } },
        { composition: "unrelated", screen: { id: "ex.b", name: "B" }, project: ID[system], at: "2026-12-01T00:00:00.000Z", surface: { form: CONVERSION_DIGEST_FORM, sha256: "b".repeat(64) } },
      ];
      const { base, loaded, store, before } = await setUp(system, { drafts: [draft], approved: [hiddenFinal], promoted, converted });
      const promotionsBefore = rawOf(base, system, "promotions");
      const conversionsBefore = rawOf(base, system, "conversions");
      expect(promotionsBefore, "the promotions record was written").toBeDefined();
      expect(conversionsBefore, "the conversions record was written").toBeDefined();
      const r = await discardDraftVersion(loaded, "settings", 2, store);
      expect(r.ok).toBe(true);
      expect(rawOf(base, system, "promotions"), "provenance of the stored v1 is kept").toBe(promotionsBefore);
      expect(rawOf(base, system, "conversions"), "provenance of the stored v1 is kept").toBe(conversionsBefore);
      expect(bytes(find(storedList(base, system, "versions"), "settings", 1))).toBe(was(before.versions, "settings", 1));
    });

    it("control: a malformed drafts record keeps its own rule (copied once to .preserved), and validation is not weakened", async () => {
      const base = memory();
      const store = scopedStore(base, project(system))!;
      const raw = JSON.stringify({ schema: "composer.experimental.workspace/drafts", version: 1, data: { drafts: [{ id: "broken" }] } });
      base.setItem(key(system, "drafts"), raw);
      const loaded = await loadLibrary(store, { world: "sample", binding: bindingFor(project(system)) });
      expect(loaded.stored.status.drafts).toBe("malformed");
      const made = blankComposition(bindingFor(project(system)), { name: "Brand new", purpose: PURPOSE[system] }, []);
      expect((await createComposition(loaded, made, store)).ok).toBe(true);
      expect(base.data.get(`${key(system, "drafts")}.preserved`)).toBe(raw);
    });
  });
}

describe("A6.1 G2, the Sample: discarding a packaged draft keeps a stored finalized version this build cannot open", () => {
  it("the versions record keeps it when the discard records the packaged draft as withdrawn", async () => {
    const base = memory();
    const store = base;
    // A version approved on this device under different rules: a shadcn/ui template, which the Sample's Astryx refuses.
    const hidden = definition("shadcn", { id: "elsewhere", version: 1, status: "approved" });
    expect(writeRecord("versions", { approved: [hidden], retired: [] }, store).ok).toBe(true);
    const stored = JSON.parse(base.data.get("composer.experimental.workspace.versions")!).data.approved as Json[];
    const loaded = await loadLibrary(store);
    const packagedDraft = loaded.library.entries.flatMap((e) => e.versions).find((v) => v.status === "draft" && loaded.origin.get(`${v.id}@${v.version}`) === "packaged");
    expect(packagedDraft, "the packaged sidecar has a draft").toBeDefined();
    const r = await discardDraftVersion(loaded, packagedDraft!.id, packagedDraft!.version, store);
    expect(r.ok).toBe(true);
    const versions = JSON.parse(base.data.get("composer.experimental.workspace.versions")!).data;
    expect(versions.retired).toContain(`${packagedDraft!.id}@${packagedDraft!.version}`);
    expect(bytes(versions.approved.find((c: Json) => c.id === "elsewhere"))).toBe(was(stored, "elsewhere", 1));
  });
});
