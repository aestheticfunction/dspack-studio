/**
 * A6.3a supplemental correction (R-1): where the check sits in each writer. New composition (createComposition) and
 * Convert a screen (storeConversion) each await the loader once (`validated`) before they write; the R-1 check sits after
 * that await, with nothing awaited between it and the writes. Here another tab's discard of a block-made draft, with
 * its entry, lands during that await: the write is still refused and nothing is written. A check placed before the
 * await would miss it (negative control R4).
 *
 * `validated` is wrapped (vi.mock, pass-through) only to give the test a moment inside the writer's own await; the
 * loader's result is returned unchanged.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { discardDraftVersion, editDraft, promoteBlockDraft } from "./authoring";
import { scopedStore, type ReferenceId, type WorkspaceContext } from "./context";
import { conversionRecord, storeConversion } from "./conversion";
import { blankComposition, createComposition, purposesFor } from "./new-composition";
import { bindingFor, loadLibrary, promotableBlocks, takenIds, type Binding, type LoadedLibrary } from "./runtime";
import { readRecord, type KeyValueStore } from "./storage";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify(installedToolchain());

/** Run once, inside the next `validated` call, before it resolves. */
const during: { next: null | (() => Promise<void>) } = { next: null };
vi.mock("./runtime", async (actual) => {
  const real = await actual<typeof import("./runtime")>();
  return {
    ...real,
    validated: async (...args: Parameters<typeof real.validated>) => {
      const result = await real.validated(...args);
      const hook = during.next;
      during.next = null;
      if (hook) await hook();
      return result;
    },
  };
});

type Json = Record<string, any>;
type ProjectContext = Extract<WorkspaceContext, { kind: "project" }>;
const REFS: ReferenceId[] = ["astryx", "shadcn"];
const RELOAD = /[Rr]eload/;

function memory() {
  const data = new Map<string, string>();
  return {
    data,
    store: {
      getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
      setItem: (k: string, v: string) => void data.set(k, String(v)),
      removeItem: (k: string) => void data.delete(k),
      key: (i: number) => [...data.keys()][i] ?? null,
      get length() {
        return data.size;
      },
    },
  };
}
const must = <T extends { ok: boolean }>(r: T, what: string): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error(`${what}: ${(r as unknown as { reason: string }).reason}`);
  return r as Extract<T, { ok: true }>;
};

interface Project {
  ctx: ProjectContext;
  binding: Binding;
  base: ReturnType<typeof memory>;
  x: string;
}
/** A project holding X, a block-made draft with its entry (the real promotion and edit). */
async function seed(ref: ReferenceId): Promise<Project> {
  const ctx: ProjectContext = { kind: "project", id: `a63r1w-${ref}`, name: "R-1", referenceId: ref };
  const binding = bindingFor(ctx);
  const base = memory();
  const store = scopedStore(base.store as never, ctx) as KeyValueStore;
  const loaded = await loadLibrary(store, { binding });
  const block = (await promotableBlocks(binding)).find((b) => b.id === "records-table")!;
  const px = must(await promoteBlockDraft(loaded, block, binding.label, store), "promote records-table");
  must(await editDraft(px.loaded, px.id, 1, (d: CompositionDefinition) => void ((d.scenarios[0]!.data as Json).actions = []), store), "empty its example");
  return { ctx, binding, base, x: px.id };
}
const storeOf = (p: Project) => scopedStore(p.base.store as never, p.ctx) as KeyValueStore;
const load = (p: Project) => loadLibrary(storeOf(p), { binding: p.binding });
const snapshot = (p: Project) => JSON.stringify([...p.base.data.entries()].sort(([a], [b]) => a.localeCompare(b)));
const blank = (p: Project, loaded: LoadedLibrary, name: string) => blankComposition(p.binding, { name, purpose: purposesFor(p.binding)[0]!.id }, [...takenIds(loaded)]);
const entries = (p: Project) => readRecord("promotions", storeOf(p)).value.promoted.map((e) => e.composition);
const drafts = (p: Project) => readRecord("drafts", storeOf(p)).value.drafts.map((d) => d.id);

const projects = {} as Record<ReferenceId, Project>;
beforeAll(async () => {
  for (const ref of REFS) projects[ref] = await seed(ref);
}, 120_000);

describe("R-1 · another tab's discard lands during the writer's own await: still refused, nothing written", () => {
  for (const ref of REFS) {
    for (const writer of ["New composition (createComposition)", "Convert a screen (storeConversion)"] as const) {
      it(`${ref} · ${writer}`, async () => {
        const fresh = projects[ref];
        const p: Project = { ...fresh, base: memory() };
        for (const [k, v] of fresh.base.data) p.base.data.set(k, v);
        const mine = await load(p);
        const other = await load(p);
        expect(drafts(p)).toContain(p.x);
        let after = "";
        during.next = async () => {
          must(await discardDraftVersion(other, p.x, 1, storeOf(p)), "the other tab's discard");
          after = snapshot(p);
        };
        const definition = blank(p, mine, `Made while another tab discarded (${writer})`);
        const r = writer.startsWith("New")
          ? await createComposition(mine, definition, storeOf(p))
          : await storeConversion(mine, definition, await conversionRecord(definition, { id: "screen-1", name: "A screen", surface: { messages: [] }, source: null } as never, p.ctx.id, new Date("2026-12-18T09:00:00Z")), storeOf(p));
        expect(after, "the other tab's discard landed inside the writer's await").not.toBe("");
        expect(entries(p), "the discard removed X's entry").not.toContain(p.x);
        expect(r.ok ? "made" : r.reason).toMatch(RELOAD);
        expect(snapshot(p), "nothing written after the discard").toBe(after);
        expect(drafts(p), "X is not stored again").not.toContain(p.x);
      });
    }
  }
});
