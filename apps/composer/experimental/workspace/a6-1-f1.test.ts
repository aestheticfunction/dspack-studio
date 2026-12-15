/**
 * A6.1, F-1 (docs/repositioning/d1-publication/a6-1-review/REVIEW.md, section 12; probe R2 section E and probe R4): the
 * versions record keeps a finalized version this build cannot open exactly once.
 *
 * In the Sample, after a person approves a draft, `approveVersion` returns the versions record as re-read, the version
 * this build cannot open included, as the in-memory `stored.approved`. A packaged draft discarded next, in the same
 * session, writes `approvedToStore(loaded, loaded.stored.approved)`, which added the kept version again: two copies, four
 * after a second session. The unchanged loader refuses a record that gives one definition twice once it can open it, so
 * the version G2 kept would then not open.
 *
 * What must hold: every kept definition stays stored, byte for byte; an identical one is written once; repeating the
 * sequence does not grow the record; the newly finalized version is stored as approved; and two differing definitions
 * that share an id and version are both kept, as stored, never resolved one way or the other.
 *
 * The Sample (its packaged drafts are the only ones whose discard writes the versions record) and, as a control, a
 * shadcn/ui and an Astryx project. Synthetic definitions, in-memory stores, the real loader, governor, checks and writers.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { approveVersion, createDraft, discardDraftVersion } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { scopedStore, type WorkspaceContext } from "./context";
import { bindingFor, checkVersion, governorFor, loadLibrary, type LoadedLibrary } from "./runtime";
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

const ID: Record<System, string> = { shadcn: "a6100000-0b5e-4b8a-9f2c-1e7d4a5b6cf1", astryx: "a6100000-0b5e-4b8a-9f2c-1e7d4a5b6cf2" };
const project = (system: System): WorkspaceContext => ({ kind: "project", id: ID[system], name: "A6.1 F-1", referenceId: system });
const other = (system: System): System => (system === "shadcn" ? "astryx" : "shadcn");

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

/** The Sample's versions record (the Sample keeps the unscoped key). */
const SAMPLE_VERSIONS = "composer.experimental.workspace.versions";
const versionsIn = (base: Memory, k = SAMPLE_VERSIONS) => JSON.parse(base.data.get(k)!).data as { approved: Json[]; retired: string[] };
const projectVersionsKey = (system: System) => `composer.experimental.workspace.project.${ID[system]}.versions`;
const copies = (list: Json[], id: string, version: number) => list.filter((c) => c.id === id && c.version === version);
const bytes = (c: Json | undefined) => (c === undefined ? undefined : JSON.stringify(c));
const keyed = (list: Json[]) => list.map((c) => `${c.id}@${c.version}`);

/** A finalized version approved on this device under other rules: a shadcn/ui template, which the Sample's Astryx refuses. */
const kept = () => definition("shadcn", { id: "elsewhere", version: 1, status: "approved", summary: "Approved here under rules this build does not have." });

/** The Sample with `approved` in its versions record, as this build stores it, and loaded as the workspace loads it. */
async function sample(approved: CompositionDefinition[]) {
  const base = memory();
  expect(writeRecord("versions", { approved, retired: [] }, base).ok).toBe(true);
  const before = versionsIn(base).approved;
  const loaded = await loadLibrary(base, { world: "sample" });
  return { base, before, loaded };
}

const packagedDrafts = (l: LoadedLibrary) =>
  l.library.entries
    .flatMap((e) => e.versions)
    .filter((v) => v.status === "draft" && l.packaged.some((c) => c.id === v.id && c.version === v.version) && !l.stored.retired.includes(`${v.id}@${v.version}`))
    .map((v) => `${v.id}@${v.version}`);

async function approve(loaded: LoadedLibrary, store: KeyValueStore, id: string, version: number) {
  const governor = await governorFor("none", undefined, "0.9.1", loaded.binding);
  const draft = loaded.library.get(id, version)!;
  expect(draft, `${id}@${version} is a draft here`).toBeDefined();
  const check = await checkVersion(governor, draft, store);
  expect(check.approval, `${id}@${version}'s checks pass`).not.toBeNull();
  const r = await approveVersion(loaded, governor, id, version, check, store, memoryAuthority(sharedMemory()));
  expect(r.ok, r.ok ? "" : r.reason).toBe(true);
  return r as Extract<typeof r, { ok: true }>;
}

async function discard(loaded: LoadedLibrary, store: KeyValueStore, id: string, version: number) {
  const r = await discardDraftVersion(loaded, id, version, store);
  expect(r.ok, r.ok ? "" : r.reason).toBe(true);
  return r as Extract<typeof r, { ok: true }>;
}

describe("A6.1 F-1, the Sample: an approval, then a packaged draft discarded, in one session", () => {
  it("reproduces the set-up: the kept version is left out of the library, reported once, and its record reads", async () => {
    const { base, loaded } = await sample([kept()]);
    expect(loaded.library.entry("elsewhere")).toBeUndefined();
    expect(loaded.issues.filter((i) => i.includes("elsewhere@1"))).toHaveLength(1);
    expect(readRecord("versions", base).status).toBe("ok");
    expect(packagedDrafts(loaded)).toEqual(expect.arrayContaining(["conversion-review@1", "estimate-review@1", "project-setup@1"]));
  });

  it("writes the kept version once, byte for byte, and the newly approved version as approved", async () => {
    const { base, before, loaded } = await sample([kept()]);
    const a = await approve(loaded, base, "conversion-review", 1);
    const afterApproval = versionsIn(base).approved;
    expect(copies(afterApproval, "elsewhere", 1), "the approval itself writes it once (as on main)").toHaveLength(1);
    await discard(a.loaded, base, "estimate-review", 1);
    const after = versionsIn(base);
    // The defect: the discard wrote it a second time.
    expect(copies(after.approved, "elsewhere", 1), "the kept version, after the discard").toHaveLength(1);
    expect(bytes(copies(after.approved, "elsewhere", 1)[0])).toBe(bytes(copies(before, "elsewhere", 1)[0]));
    // The newly finalized version: present once, approved, and exactly as the approval stored it.
    expect(copies(after.approved, "conversion-review", 1)).toHaveLength(1);
    expect(copies(after.approved, "conversion-review", 1)[0]!.status).toBe("approved");
    expect(bytes(copies(after.approved, "conversion-review", 1)[0])).toBe(bytes(copies(afterApproval, "conversion-review", 1)[0]));
    expect(after.retired).toEqual(expect.arrayContaining(["conversion-review@1", "estimate-review@1"]));
    expect(readRecord("versions", base).status).toBe("ok");
  });

  it("a fresh load afterwards reports the kept version once, and opens the approved one", async () => {
    const { base, loaded } = await sample([kept()]);
    const a = await approve(loaded, base, "conversion-review", 1);
    await discard(a.loaded, base, "estimate-review", 1);
    const again = await loadLibrary(base, { world: "sample" });
    expect(again.issues.filter((i) => i.includes("elsewhere@1")), "one report per kept definition").toHaveLength(1);
    expect(again.library.get("conversion-review", 1)?.status).toBe("approved");
  });

  it("repeating the sequence in a later session does not grow the record", async () => {
    const { base, before, loaded } = await sample([kept()]);
    // Session 1: approve a packaged draft, discard another.
    const a = await approve(loaded, base, "conversion-review", 1);
    await discard(a.loaded, base, "estimate-review", 1);
    expect(copies(versionsIn(base).approved, "elsewhere", 1), "after session 1").toHaveLength(1);
    // Session 2, from a fresh load: approve a new draft of an approved composition, discard the last packaged draft.
    const second = await loadLibrary(base, { world: "sample" });
    const d = await createDraft(second, "hotel-results", base);
    expect(d.ok, d.ok ? "" : d.reason).toBe(true);
    if (!d.ok) return;
    const b = await approve(d.loaded, base, "hotel-results", d.version);
    await discard(b.loaded, base, "project-setup", 1);
    const after = versionsIn(base).approved;
    expect(copies(after, "elsewhere", 1), "after session 2").toHaveLength(1);
    expect(bytes(copies(after, "elsewhere", 1)[0])).toBe(bytes(copies(before, "elsewhere", 1)[0]));
    expect(copies(after, "hotel-results", d.version)).toHaveLength(1);
    const third = await loadLibrary(base, { world: "sample" });
    expect(third.issues.filter((i) => i.includes("elsewhere@1"))).toHaveLength(1);
  });

  it("discarding a packaged draft straight after load, with no approval first, keeps it once (the loss G2 corrected on main's discard)", async () => {
    const { base, before, loaded } = await sample([kept()]);
    await discard(loaded, base, "estimate-review", 1);
    const after = versionsIn(base);
    expect(copies(after.approved, "elsewhere", 1)).toHaveLength(1);
    expect(bytes(copies(after.approved, "elsewhere", 1)[0])).toBe(bytes(copies(before, "elsewhere", 1)[0]));
    expect(after.retired).toEqual(["estimate-review@1"]);
  });
});

describe("A6.1 F-1: an identical definition is one definition; two differing definitions at one id and version are two", () => {
  it("a record that already holds the kept version twice (written by the defect) is kept as stored: not repaired, not grown", async () => {
    const { base, before, loaded } = await sample([kept(), kept()]);
    expect(copies(before, "elsewhere", 1)).toHaveLength(2);
    const a = await approve(loaded, base, "conversion-review", 1);
    await discard(a.loaded, base, "estimate-review", 1);
    const after = versionsIn(base).approved;
    expect(copies(after, "elsewhere", 1).map(bytes)).toEqual(copies(before, "elsewhere", 1).map(bytes));
  });

  it("a kept version and a differing version this build opens, at the same id and version, are both kept, each once, exactly as stored", async () => {
    // Stored by an earlier build: the shadcn/ui definition this build cannot open, and an Astryx one it can, both "elsewhere v1".
    const opened = definition("astryx", { id: "elsewhere", version: 1, status: "approved", summary: "The one this build opens." });
    const { base, before, loaded } = await sample([kept(), opened]);
    const both = copies(before, "elsewhere", 1);
    expect(both).toHaveLength(2);
    expect(bytes(both[0])).not.toBe(bytes(both[1]));
    // As loaded: the one this build cannot open is kept and reported; the other is in the library.
    expect(loaded.issues.filter((i) => i.includes("elsewhere@1"))).toHaveLength(1);
    expect(loaded.library.get("elsewhere", 1)?.summary).toBe("The one this build opens.");
    const a = await approve(loaded, base, "conversion-review", 1);
    await discard(a.loaded, base, "estimate-review", 1);
    const after = copies(versionsIn(base).approved, "elsewhere", 1);
    // Neither is dropped and neither is chosen over the other: the record holds both, as it did.
    expect(after.map(bytes).sort()).toEqual(both.map(bytes).sort());
    // And the next load sees what the first did.
    const again = await loadLibrary(base, { world: "sample" });
    expect(again.issues.filter((i) => i.includes("elsewhere@1"))).toHaveLength(1);
    expect(again.library.get("elsewhere", 1)?.summary).toBe("The one this build opens.");
  });
});

describe("A6.1 F-1: once a build can open the kept version, the record does not keep it out", () => {
  it("control: the unchanged loader refuses a versions record that gives one definition twice", async () => {
    const base = memory();
    const store = scopedStore(base, project("shadcn"))!;
    const fits = definition("shadcn", { id: "elsewhere", version: 1, status: "approved" });
    expect(writeRecord("versions", { approved: [fits, structuredClone(fits)], retired: [] }, store).ok).toBe(true);
    const l = await loadLibrary(store, { world: "sample", binding: bindingFor(project("shadcn")) });
    expect(l.issues.join(" ")).toMatch(/elsewhere@1 is given twice/);
    expect(l.library.entry("elsewhere")).toBeUndefined();
  });

  it("the Sample's record after the sequence, read where the kept definition fits (a shadcn/ui project), opens it", async () => {
    const { base, loaded } = await sample([kept()]);
    const a = await approve(loaded, base, "conversion-review", 1);
    await discard(a.loaded, base, "estimate-review", 1);
    // The same stored definitions, under a design system that accepts them: what a later build able to open it would read.
    const written = copies(versionsIn(base).approved, "elsewhere", 1);
    const target = memory();
    const store = scopedStore(target, project("shadcn"))!;
    expect(writeRecord("versions", { approved: written as unknown as CompositionDefinition[], retired: [] }, store).ok).toBe(true);
    const l = await loadLibrary(store, { world: "sample", binding: bindingFor(project("shadcn")) });
    expect(l.issues.join(" ")).not.toMatch(/given twice/);
    expect(l.library.get("elsewhere", 1)?.status).toBe("approved");
  });
});

for (const system of ["shadcn", "astryx"] as const) {
  describe(`A6.1 F-1, control: ${system === "shadcn" ? "a shadcn/ui" : "an Astryx"} project keeps its finalized version this build cannot open once`, () => {
    it("through an approval and a discard: the versions record holds it once, byte for byte", async () => {
      const base = memory();
      const store = scopedStore(base, project(system))!;
      const unopenable = definition(other(system), { id: "final-from-elsewhere", version: 1, status: "approved" });
      const fitting = definition(system, { id: "fits-final", version: 1, status: "approved" });
      const draft = definition(system, { id: "fits-draft", version: 1, status: "draft" });
      const toDiscard = definition(system, { id: "to-discard", version: 1, status: "draft" });
      expect(writeRecord("versions", { approved: [unopenable, fitting], retired: [] }, store).ok).toBe(true);
      expect(writeRecord("drafts", { drafts: [draft, toDiscard] }, store).ok).toBe(true);
      const before = copies(versionsIn(base, projectVersionsKey(system)).approved, "final-from-elsewhere", 1);
      const loaded = await loadLibrary(store, { world: "sample", binding: bindingFor(project(system)) });
      const a = await approve(loaded, store, "fits-draft", 1);
      await discard(a.loaded, store, "to-discard", 1);
      const after = versionsIn(base, projectVersionsKey(system)).approved;
      expect(copies(after, "final-from-elsewhere", 1).map(bytes)).toEqual(before.map(bytes));
      expect(keyed(after).sort()).toEqual(["final-from-elsewhere@1", "fits-draft@1", "fits-final@1"]);
    });
  });
}
