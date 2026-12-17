/**
 * A6.3a corrections: a probe, not part of the suite. It shows the two drafts writers outside authoring.ts (New
 * composition, new-composition.ts createComposition; Convert a screen, conversion.ts storeConversion) storing again a
 * block-made draft that another tab discarded with its entry: the L-4 class, which the narrow authoring correction does
 * not reach. Copied next to the workspace's tests to run, then removed; its output is in the evidence.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { describe, expect, it } from "vitest";
import { discardDraftVersion, editDraft, promoteBlockDraft } from "./authoring";
import { scopedStore, type ReferenceId, type WorkspaceContext } from "./context";
import { conversionRecord, storeConversion } from "./conversion";
import { blankComposition, createComposition, purposesFor } from "./new-composition";
import { bindingFor, loadLibrary, promotableBlocks, promotionBlockers } from "./runtime";
import { readRecord, type KeyValueStore } from "./storage";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

function memory() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => (data.has(k) ? data.get(k)! : null), setItem: (k: string, v: string) => void data.set(k, String(v)), removeItem: (k: string) => void data.delete(k), key: (i: number) => [...data.keys()][i] ?? null, get length() { return data.size; } };
}
const must = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => { if (!r.ok) throw new Error((r as any).reason); return r as any; };

for (const ref of ["astryx", "shadcn"] as ReferenceId[]) {
  describe(`residual L-4 class (${ref})`, () => {
    for (const writer of ["New composition (createComposition)", "Convert a screen (storeConversion)", "control: an edit (editDraft, corrected)"] as const) {
      it(writer, async () => {
        const ctx: WorkspaceContext = { kind: "project", id: `probe-${ref}`, name: "probe", referenceId: ref };
        const binding = bindingFor(ctx);
        const store = scopedStore(memory() as never, ctx) as KeyValueStore;
        let loaded = await loadLibrary(store, { binding });
        const block = (await promotableBlocks(binding)).find((b) => b.id === "records-table")!;
        const p = must(await promoteBlockDraft(loaded, block, binding.label, store));
        loaded = must(await editDraft(p.loaded, p.id, 1, (d: CompositionDefinition) => void ((d.scenarios[0]!.data as any).actions = []), store)).loaded;
        const mine = await loadLibrary(store, { binding });
        must(await discardDraftVersion(await loadLibrary(store, { binding }), p.id, 1, store));
        let r: { ok: boolean; reason?: string };
        if (writer.startsWith("New")) {
          const fresh = blankComposition(binding, { name: "Probe screen", purpose: purposesFor(binding)[0]!.id }, mine.library.entries.map((e) => e.id));
          r = await createComposition(mine, fresh, store);
        } else if (writer.startsWith("Convert")) {
          const def = blankComposition(binding, { name: "Probe converted", purpose: purposesFor(binding)[0]!.id }, mine.library.entries.map((e) => e.id));
          const record = await conversionRecord(def, { id: "screen-1", name: "A screen", surface: { messages: [] }, source: null }, ctx.id, new Date("2026-12-17T00:00:00Z"));
          r = await storeConversion(mine, def, record, store);
        } else {
          r = await editDraft(mine, p.id, 1, (d: CompositionDefinition) => void (d.name = "Edited"), store);
        }
        const drafts = readRecord("drafts", store).value.drafts.map((d) => d.id);
        const entries = readRecord("promotions", store);
        const reloaded = await loadLibrary(store, { binding });
        const x = reloaded.library.get(p.id, 1);
        const gate = x ? await promotionBlockers(reloaded, x) : null;
        const outcome = { writer, ok: r.ok, reason: r.ok ? undefined : r.reason, xStoredAgain: drafts.includes(p.id), xHasEntry: entries.status === "ok" && entries.value.promoted.some((e) => e.composition === p.id), gateAfterReload: gate === null ? "X not stored" : gate.length > 0 ? "held" : "NOT HELD" };
        console.log(JSON.stringify(outcome));
        expect(outcome).toBeDefined();
      });
    }
  });
}
