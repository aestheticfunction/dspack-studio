/**
 * A6.3a supplemental correction (R-1; A6-DECISIONS.md, section 13): the two drafts writers outside authoring.ts keep
 * the provenance-preservation invariant the L-4 correction established there, through the same check (staleDrafts).
 * Written to fail first against the targeted corrections' head (a3acba2).
 *
 * - R-1 New composition (new-composition.ts, createComposition) and Convert a screen (conversion.ts, storeConversion)
 *       store every draft the page holds. Where another tab or window discarded a block-made draft with its entry,
 *       neither stores that draft again without it: the write is refused, with reload guidance, and nothing is written.
 *       Convert a screen's own flow (convert-run.ts, `make`) reads the project again before it stores, so its exposure is
 *       another tab's discard landing while it prepares: that is covered too.
 * - The invariant, across every drafts writer: whatever a writer does from a stale workspace, no stored definition of a
 *       composition this workspace knew as promoted is left without its entry, and after a reload the gate holds it.
 * - An inventory lock: every place that writes the drafts record is one of the seven writers exercised here, so a new
 *       one cannot be added without this suite failing until it is covered.
 * - Controls: New composition and Convert a screen in a current workspace, in a project with no promotions record, and in a
 *       session without device storage, all as before. In one that missed another tab's new entry: refused, since SW-1.
 *
 * Every case runs the real loader, writers, gate and approval over a store in memory with the workspace's own envelopes.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { exampleSourceOf } from "@dspack-studio/composer-core";
import { beforeAll, describe, expect, it } from "vitest";
import { browserEmit } from "../../app/validation";
import astryxContract from "../../astryx-project/astryx.dspack.json";
import { installedToolchain } from "../../lib/toolchain.mjs";
import shadcnContract from "../../shadcn-v3-project/shadcn-ui.dspack.json";
import { approveVersion, createDraft, discardDraftVersion, editDraft, promoteBlockDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { scopedStore, type ReferenceId, type WorkspaceContext } from "./context";
import { conversionRecord, storeConversion, type ConvertibleScreen } from "./conversion";
import { openConversion } from "./convert-run";
import { blankComposition, createComposition, purposesFor } from "./new-composition";
import { removeEdit } from "./promotion-panel";
import { wireframedNames } from "./registries";
import { bindingFor, checkVersion, governorFor, loadLibrary, promotableBlocks, promotionBlockers, takenIds, type Binding, type LoadedLibrary } from "./runtime";
import { NAMESPACE, readRecord, writeRecord, type KeyValueStore, type RecordKind } from "./storage";
import sidecar from "../compositions/astryx.compositions.json";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify(installedToolchain());

type Json = Record<string, any>;
const REFS: ReferenceId[] = ["astryx", "shadcn"];
const RELOAD = /[Rr]eload/;
const AT = new Date("2026-12-18T09:00:00Z");

/* ------------------------------------------------------------------ a browser-like store, one per device */

function memory(from?: Map<string, string>) {
  const data = new Map<string, string>(from ?? []);
  const hooks: { onRead?: (key: string) => void } = {};
  const store = {
    getItem(k: string) {
      hooks.onRead?.(k);
      return data.has(k) ? data.get(k)! : null;
    },
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
  return { data, store, hooks };
}
type Memory = ReturnType<typeof memory>;
const snapshot = (m: Memory) => JSON.stringify([...m.data.entries()].sort(([a], [b]) => a.localeCompare(b)));

type ProjectContext = Extract<WorkspaceContext, { kind: "project" }>;
const project = (id: string, referenceId: ReferenceId): ProjectContext => ({ kind: "project", id, name: id, referenceId });
const keyOf = (id: string, kind: RecordKind) => `${NAMESPACE}project.${id}.${kind}`;

/* ------------------------------------------------------------------ the project, through the real writers only */

const ORDINARY: Record<ReferenceId, Json> = {
  astryx: { ...structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === "hotel-results" && c.version === 1)), status: "approved" },
  shadcn: {
    id: "notification-settings",
    version: 1,
    status: "approved",
    name: "Notification settings",
    summary: "Choose how often to hear from us.",
    parameters: [],
    data: [],
    inputs: [],
    actions: [],
    states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
    scenarios: [{ id: "example", data: {}, expect: "ok" }],
  },
};

interface Project {
  ref: ReferenceId;
  id: string;
  ctx: ProjectContext;
  binding: Binding;
  base: Memory;
  /** An ordinary composition, finalized v1, with a draft of it. */
  ordinary: string;
  ordinaryDraft: number;
  /** X: records-table, a block-made draft whose own check passes; two block items unresolved. */
  x: string;
  /** Y: guide-steps, a block-made draft whose own check passes; one block item unresolved. */
  y: string;
  /** F: guide-steps resolved and finalized. */
  f: string;
}

const emptied = (draft: CompositionDefinition) => void ((draft.scenarios[0]!.data as Json).actions = []);
const blockOf = async (binding: Binding, name: string) => (await promotableBlocks(binding)).find((b) => b.id === name)!;
const must = <T extends { ok: boolean }>(r: T, what: string): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error(`${what}: ${(r as unknown as { reason: string }).reason}`);
  return r as Extract<T, { ok: true }>;
};

async function seed(ref: ReferenceId, id = `a63r1-${ref}`): Promise<Project> {
  const base = memory();
  const ctx = project(id, ref);
  const binding = bindingFor(ctx);
  const store = scopedStore(base.store, ctx) as KeyValueStore;
  const w0 = writeRecord("versions", { approved: [structuredClone(ORDINARY[ref])] as never, retired: [] }, store);
  if (!w0.ok) throw new Error(w0.reason);
  let loaded = await loadLibrary(store, { binding });
  const ordinary = ORDINARY[ref].id as string;
  const d = must(await createDraft(loaded, ordinary, store), "draft of the ordinary composition");
  loaded = d.loaded;
  const px = must(await promoteBlockDraft(loaded, await blockOf(binding, "records-table"), binding.label, store), "promote records-table");
  loaded = must(await editDraft(px.loaded, px.id, 1, emptied, store), "empty records-table's example").loaded;
  const py = must(await promoteBlockDraft(loaded, await blockOf(binding, "guide-steps"), binding.label, store), "promote guide-steps");
  loaded = must(await editDraft(py.loaded, py.id, 1, emptied, store), "empty guide-steps's example").loaded;
  const pf = must(await promoteBlockDraft(loaded, await blockOf(binding, "guide-steps"), binding.label, store), "promote guide-steps again");
  const rm = removeEdit(pf.loaded.library.get(pf.id, 1)!, "repeat", "actions");
  if (!rm.ok) throw new Error(rm.reason);
  loaded = must(await editDraft(pf.loaded, pf.id, 1, rm.edit, store), "resolve guide-steps").loaded;
  const governor = await governorFor("none", undefined, "0.9.1", binding);
  must(await approveVersion(loaded, governor, pf.id, 1, await checkVersion(governor, loaded.library.get(pf.id, 1)!, null), store), "finalize resolved guide-steps");
  return { ref, id, ctx, binding, base, ordinary, ordinaryDraft: d.version, x: px.id, y: py.id, f: pf.id };
}

/** Another tab or window on the same device: the same stored bytes, the same base store. */
const storeOf = (p: Project) => scopedStore(p.base.store, p.ctx) as KeyValueStore;
const load = (p: Project) => loadLibrary(storeOf(p), { binding: p.binding });
const copy = (p: Project): Project => ({ ...p, base: memory(p.base.data) });

const entries = (p: Project) => {
  const r = readRecord("promotions", storeOf(p));
  return r.status === "ok" ? r.value.promoted.map((e) => e.composition).sort() : [`<${r.status}>`];
};
const draftsStored = (p: Project) => readRecord("drafts", storeOf(p)).value.drafts.map((d) => `${d.id}@${d.version}`).sort();
const definitionsStored = (p: Project) => new Set([...readRecord("drafts", storeOf(p)).value.drafts, ...readRecord("versions", storeOf(p)).value.approved].map((d) => d.id));

/** The other tab's discard of X, the block-made draft, with its entry (the real writer, from a fresh load). */
async function otherTabDiscardsX(p: Project) {
  must(await discardDraftVersion(await load(p), p.x, 1, storeOf(p)), "the other tab's discard of X");
  expect(entries(p), "the other tab's discard removed X's entry").not.toContain(p.x);
  expect(draftsStored(p), "and X's draft").not.toContain(`${p.x}@1`);
}

/**
 * The invariant (A6.3a, L-4 and R-1): no stored definition of a composition that `held` knew as promoted is left without
 * its entry; and after a reload, X, if it is there at all, is held by the gate.
 */
async function invariantHolds(p: Project, held: LoadedLibrary, where: string) {
  const promoted = new Set((held.stored.promotions ?? []).map((e) => e.composition));
  const stored = definitionsStored(p);
  const recorded = new Set(entries(p));
  for (const c of promoted) if (stored.has(c)) expect(recorded.has(c), `${where}: ${c} is stored, so its entry is too`).toBe(true);
  const reloaded = await load(p);
  const x = reloaded.library.get(p.x, 1);
  if (x) expect((await promotionBlockers(reloaded, x)).length, `${where}: after a reload, the gate holds X`).toBeGreaterThan(0);
}

/* ------------------------------------------------------------------ New composition and Convert a screen inputs */

const blank = (p: Project, loaded: LoadedLibrary, name: string) => blankComposition(p.binding, { name, purpose: purposesFor(p.binding)[0]!.id }, [...takenIds(loaded)]);
async function converted(p: Project, loaded: LoadedLibrary, name: string) {
  const definition = blank(p, loaded, name);
  const record = await conversionRecord(definition, { id: `screen-${definition.id}`, name, surface: { messages: [] }, source: null } as never, p.id, AT);
  return { definition, record };
}

const CONTRACT = { astryx: astryxContract as unknown as Json, shadcn: shadcnContract as unknown as Json };
/** A screen kept in Build, as Build's dialog hands it over (the same construction as the A3 tests). */
function screenOf(ref: ReferenceId, exampleId: string): ConvertibleScreen {
  const entry = structuredClone((CONTRACT[ref].examples as Json[]).find((e) => e.id === exampleId)!);
  const binding = bindingFor(project("screen", ref));
  const result = browserEmit(binding.contract, binding.profile, [{ name: entry.id, surface: entry.surface }]);
  const s = result.surfaces[0]!;
  return {
    id: entry.id,
    name: entry.name ?? entry.id,
    intent: entry.intent,
    ...(typeof entry.prompt === "string" ? { prompt: entry.prompt } : {}),
    ...(typeof entry.description === "string" ? { description: entry.description } : {}),
    surface: entry.surface,
    reference: false,
    source: exampleSourceOf(entry),
    drawn: { ok: true, emitted: { messages: s.messages!, catalog: result.catalog } },
    wireframed: new Set(wireframedNames(ref, result.catalog)),
  };
}
const SCREEN: Record<ReferenceId, string> = { astryx: "ex.signup-basic", shadcn: "ex.order-detail-summary" };
const session = (p: Project) => openConversion({ context: p.ctx, screen: screenOf(p.ref, SCREEN[p.ref]), accepted: { provenance: {}, examples: [] }, store: storeOf(p), now: () => AT });

const projects = {} as Record<ReferenceId, Project>;
beforeAll(async () => {
  for (const ref of REFS) projects[ref] = await seed(ref);
}, 180_000);

/* ================================================================== R-1 */

describe("R-1 · New composition from a stale workspace does not store a block-made draft without its provenance", () => {
  for (const ref of REFS) {
    it(`${ref} · another tab discards X; this tab makes a new composition: refused with reload guidance, nothing written; the receiving workspace after a reload holds no X`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      await otherTabDiscardsX(p);
      const before = snapshot(p.base);
      const r = await createComposition(mine, blank(p, mine, "Made in a tab that did not see the discard"), storeOf(p));
      expect(r.ok ? `made ${r.id}` : r.reason).toMatch(RELOAD);
      if (!r.ok) expect(r.reason).toMatch(/No composition was made/);
      expect(snapshot(p.base), "nothing written").toBe(before);
      const receiving = await load(p);
      expect(receiving.library.get(p.x, 1), "the discarded draft stays discarded").toBeUndefined();
      expect(entries(p)).not.toContain(p.x);
      await invariantHolds(p, mine, "New composition");
    });

    it(`${ref} · this tab and the stored record name different blocks for X: refused, nothing written`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      const e = JSON.parse(p.base.data.get(keyOf(p.id, "promotions"))!);
      e.data.promoted.find((x: Json) => x.composition === p.x).block = "guide-steps";
      p.base.data.set(keyOf(p.id, "promotions"), JSON.stringify(e));
      const before = snapshot(p.base);
      const r = await createComposition(mine, blank(p, mine, "Made over a changed record"), storeOf(p));
      expect(r.ok ? `made ${r.id}` : r.reason).toMatch(RELOAD);
      expect(snapshot(p.base), "nothing written").toBe(before);
    });
  }
});

describe("R-1 · Convert a screen from a stale workspace does not store a block-made draft without its provenance", () => {
  for (const ref of REFS) {
    it(`${ref} · another tab discards X; this tab stores a conversion: refused with reload guidance, neither the draft nor its record written; after a reload no X`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      await otherTabDiscardsX(p);
      const before = snapshot(p.base);
      const { definition, record } = await converted(p, mine, "Converted in a tab that did not see the discard");
      const r = await storeConversion(mine, definition, record, storeOf(p));
      expect(r.ok ? `made ${r.id}` : r.reason).toMatch(RELOAD);
      if (!r.ok) expect(r.reason).toMatch(/^the draft was not made: /);
      expect(snapshot(p.base), "nothing written: no draft, no conversion record").toBe(before);
      expect((await load(p)).library.get(p.x, 1)).toBeUndefined();
      await invariantHolds(p, mine, "Convert a screen");
    });

    it(`${ref} · Build's own flow (convert-run.ts): another tab's discard lands while it reads the project again and prepares: refused, nothing written`, async () => {
      const p = copy(projects[ref]);
      const s = await session(p);
      expect(s.plan.outcome).toBe("made");
      const other = await load(p);
      let landed: string | null = null;
      p.base.hooks.onRead = (k) => {
        // The first time `make` reads the conversions record, inside its own fresh read of the project (loadLibrary reads
        // drafts, versions and block information first): another tab discards X. The fresh library now holds X and its
        // entry, which storage no longer does, and make goes on preparing (awaits) before it stores. The other tab's
        // writer runs to its end at once (it awaits nothing), and what that leaves is what make must not write over.
        if (landed !== null || k !== keyOf(p.id, "conversions")) return;
        landed = "";
        void discardDraftVersion(other, p.x, 1, storeOf(p));
        landed = snapshot(p.base);
      };
      const made = await s.make().finally(() => {
        p.base.hooks.onRead = undefined;
      });
      expect(landed, "the other tab's discard landed during make").toBeTruthy();
      expect(made.ok ? `made ${made.id}` : made.reason).toMatch(RELOAD);
      expect(snapshot(p.base), "make wrote nothing after the other tab's discard").toBe(landed);
      expect(draftsStored(p), "X is not stored again").not.toContain(`${p.x}@1`);
      expect(entries(p)).not.toContain(p.x);
      expect(readRecord("conversions", storeOf(p)).value.converted, "no conversion record was written").toEqual([]);
      await invariantHolds(p, other, "Build's conversion");
    });
  }
});

/* ================================================================== the invariant, every writer */

type Writer = { name: string; run: (p: Project, mine: LoadedLibrary) => Promise<{ ok: boolean; reason?: string }> };
const WRITERS: Writer[] = [
  { name: "createDraft (a new draft)", run: (p, mine) => createDraft(mine, p.f, storeOf(p)) },
  { name: "editDraft (an edit of another draft)", run: (p, mine) => editDraft(mine, p.ordinary, p.ordinaryDraft, (d) => void (d.summary = "Edited."), storeOf(p)) },
  {
    name: "approveVersion (an approval)",
    run: async (p, mine) => {
      const governor = await governorFor("none", undefined, "0.9.1", p.binding);
      const check = await checkVersion(governor, mine.library.get(p.ordinary, p.ordinaryDraft)!, null);
      return approveVersion(mine, governor, p.ordinary, p.ordinaryDraft, check, storeOf(p), memoryAuthority(sharedMemory()));
    },
  },
  { name: "discardDraftVersion (a discard of another block-made draft)", run: (p, mine) => discardDraftVersion(mine, p.y, 1, storeOf(p)) },
  { name: "promoteBlockDraft (a promotion)", run: async (p, mine) => promoteBlockDraft(mine, await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p)) },
  { name: "createComposition (New composition)", run: (p, mine) => createComposition(mine, blank(p, mine, "A new screen"), storeOf(p)) },
  {
    name: "storeConversion (Convert a screen)",
    run: async (p, mine) => {
      const { definition, record } = await converted(p, mine, "A converted screen");
      return storeConversion(mine, definition, record, storeOf(p));
    },
  },
];

describe("every drafts writer keeps the same invariant from a stale workspace (L-4 and R-1)", () => {
  for (const ref of REFS) {
    for (const w of WRITERS) {
      it(`${ref} · ${w.name}: after another tab discards X with its entry, X is not stored without it, here or after a reload`, async () => {
        const p = copy(projects[ref]);
        const mine = await load(p);
        await otherTabDiscardsX(p);
        const r = await w.run(p, mine);
        // Refused with reload guidance, or (promote and discard: F-1) done with X's entry written back with it.
        if (!r.ok) expect(r.reason).toMatch(RELOAD);
        await invariantHolds(p, mine, w.name);
      });
    }
  }

  it("the inventory: every place that writes the drafts record is one of the seven writers above", () => {
    const root = join(__dirname, "..", "..");
    const found: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (name === "node_modules" || name.startsWith(".") || name.startsWith("out")) continue;
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|mjs|js)$/.test(name) && !/\.test\.|\.spec\./.test(name)) {
          const text = readFileSync(path, "utf8");
          for (const m of text.matchAll(/writeRecord\(\s*"drafts"/g)) {
            const fn = [...text.slice(0, m.index).matchAll(/export (?:async )?function (\w+)/g)].at(-1)?.[1] ?? "?";
            found.push(`${relative(root, path)}#${fn}`);
          }
        }
      }
    };
    for (const dir of ["app", "experimental", "lib"]) walk(join(root, dir));
    expect(found.sort()).toEqual(
      [
        "experimental/workspace/authoring.ts#approveVersion",
        "experimental/workspace/authoring.ts#createDraft",
        "experimental/workspace/authoring.ts#discardDraftVersion",
        "experimental/workspace/authoring.ts#editDraft",
        "experimental/workspace/authoring.ts#promoteBlockDraft",
        "experimental/workspace/conversion.ts#storeConversion",
        "experimental/workspace/new-composition.ts#createComposition",
      ].sort(),
    );
    // The seven are the writers exercised above, by name.
    for (const f of found) expect(WRITERS.some((w) => w.name.startsWith(f.split("#")[1]!))).toBe(true);
  });
});

/* ================================================================== controls */

describe("controls · New composition and Convert a screen, as before", () => {
  for (const ref of REFS) {
    it(`${ref} · a current workspace: New composition and a conversion are made and stored; X and its entry are kept`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      const made = must(await createComposition(mine, blank(p, mine, "A current tab's screen"), storeOf(p)), "New composition in a current tab");
      expect(draftsStored(p)).toEqual(expect.arrayContaining([`${made.id}@1`, `${p.x}@1`]));
      const { definition, record } = await converted(p, made.loaded, "A current tab's conversion");
      const conv = must(await storeConversion(made.loaded, definition, record, storeOf(p)), "a conversion in a current tab");
      expect(draftsStored(p)).toEqual(expect.arrayContaining([`${conv.id}@1`, `${made.id}@1`, `${p.x}@1`]));
      expect(readRecord("conversions", storeOf(p)).value.converted.map((c) => c.composition)).toEqual([conv.id]);
      expect(entries(p)).toContain(p.x);
    });

    it(`${ref} · Build's own flow, current: the draft and its record are stored together, as before`, async () => {
      const p = copy(projects[ref]);
      const made = await (await session(p)).make();
      expect(made.ok, made.ok ? "" : made.reason).toBe(true);
      if (!made.ok) return;
      expect(draftsStored(p)).toEqual(expect.arrayContaining([`${made.id}@1`, `${p.x}@1`]));
      expect(readRecord("conversions", storeOf(p)).value.converted.map((c) => c.composition)).toEqual([made.id]);
      expect(entries(p)).toContain(p.x);
    });

    it(`${ref} · Build's own flow after another tab's discard (it reads the project again first): made, and X stays discarded`, async () => {
      const p = copy(projects[ref]);
      const s = await session(p);
      await otherTabDiscardsX(p);
      const made = await s.make();
      expect(made.ok, made.ok ? "" : made.reason).toBe(true);
      expect(draftsStored(p)).not.toContain(`${p.x}@1`);
      expect(entries(p)).not.toContain(p.x);
    });

    // SW-1 (STALE-WRITES.md, the owner's assignment of 31 December 2026): this pinned the other way round. The other tab's
    // promotion stores a draft, which either writer removed again, without a word, from a workspace that did not see it.
    it(`${ref} · a workspace that only missed another tab's new entry: New composition and a conversion are refused, and made after a reload`, async () => {
      const p = copy(projects[ref]);
      const stale = await load(p);
      const theirs = must(await promoteBlockDraft(await load(p), await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p)), "another tab's promotion");
      const before = snapshot(p.base);
      const late = await createComposition(stale, blank(p, stale, "After another tab promoted"), storeOf(p));
      expect(late.ok ? "stored" : late.reason, "New composition").toMatch(RELOAD);
      const c = await converted(p, stale, "Converted after another tab promoted");
      const lateToo = await storeConversion(stale, c.definition, c.record, storeOf(p));
      expect(lateToo.ok ? "stored" : lateToo.reason, "a conversion").toMatch(RELOAD);
      expect(snapshot(p.base), "nothing written").toBe(before);
      const mine = await load(p);
      const made = must(await createComposition(mine, blank(p, mine, "After another tab promoted"), storeOf(p)), "New composition after a reload");
      const { definition, record } = await converted(p, made.loaded, "Converted after another tab promoted");
      must(await storeConversion(made.loaded, definition, record, storeOf(p)), "a conversion after a reload");
      expect(entries(p)).toEqual(expect.arrayContaining([p.x, theirs.id]));
      expect(readRecord("drafts", storeOf(p)).value.drafts.map((d) => d.id), "the other tab's draft is still there").toContain(theirs.id);
    });

    it(`${ref} · a project with no promotions record: New composition and a conversion are made as before`, async () => {
      const ctx = project(`a63r1-plain-${ref}`, ref);
      const binding = bindingFor(ctx);
      const base = memory();
      const store = scopedStore(base.store, ctx) as KeyValueStore;
      const p = { ...projects[ref], id: ctx.id, ctx, binding, base } as Project;
      const loaded = await loadLibrary(store, { binding });
      const made = must(await createComposition(loaded, blank(p, loaded, "A plain project's screen"), store), "New composition, no promotions record");
      const { definition, record } = await converted(p, made.loaded, "A plain project's conversion");
      must(await storeConversion(made.loaded, definition, record, store), "a conversion, no promotions record");
      expect(readRecord("promotions", store).status, "no promotions record is made").toBe("missing");
      expect(readRecord("drafts", store).value.drafts).toHaveLength(2);
    });

    it(`${ref} · a session without device storage: New composition is kept for the session, as before`, async () => {
      const ctx = project(`a63r1-none-${ref}`, ref);
      const binding = bindingFor(ctx);
      const loaded = await loadLibrary(null, { binding });
      const p = { ...projects[ref], id: ctx.id, ctx, binding } as Project;
      const made = must(await createComposition(loaded, blank(p, loaded, "A session-only screen"), null), "New composition without storage");
      expect(made.warning ?? "").toMatch(/kept for this session only/);
    });
  }
});
