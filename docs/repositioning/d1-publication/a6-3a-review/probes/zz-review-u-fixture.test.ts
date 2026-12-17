/**
 * A6.3a independent review, probes U and V (the page): project records for the browser probes, made by the real
 * writers (zz-review-harness.ts) and written to REVIEW_FIXTURE as the raw stored strings.
 *   full    plain-note v1 finalized + v2 draft; guide-steps and records-table block-made drafts (own check passing,
 *           block items unresolved); guide-steps-2 block-made, resolved, finalized
 *   single  one composition only: a block-made guide-steps draft
 */
import { writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { editDraft, promoteBlockDraft } from "./authoring";
import { scopedStore } from "./context";
import { bindingFor, loadLibrary, promotableBlocks } from "./runtime";
import type { KeyValueStore } from "./storage";
import { fixture, pkey, projectCtx, tab, type Json } from "./zz-review-harness";

it("project seeds, through the real writers", async () => {
  const out: Json = {};
  for (const ref of ["astryx", "shadcn"] as const) {
    const f = await fixture(ref);
    const kinds = ["versions", "drafts", "promotions"] as const;
    const full = Object.fromEntries(kinds.map((k) => [k, f.t.data.get(pkey(f.id, k)) ?? null]));
    const t = tab();
    const ctx = projectCtx("rv-single", ref);
    const binding = bindingFor(ctx);
    const store = scopedStore(t.store, ctx) as KeyValueStore;
    const p = await promoteBlockDraft(await loadLibrary(store, { binding }), (await promotableBlocks(binding)).find((b) => b.id === "guide-steps")!, binding.label, store);
    if (!p.ok) throw new Error(p.reason);
    const e = await editDraft(p.loaded, p.id, 1, (d) => void ((d.scenarios[0]!.data as Json).actions = []), store);
    if (!e.ok) throw new Error(e.reason);
    const single = Object.fromEntries(kinds.map((k) => [k, t.data.get(pkey("rv-single", k)) ?? null]));
    out[ref] = { ids: { plain: f.plain, guide: f.guide, table: f.table, resolved: f.resolved, single: p.id }, full, single, otherKeys: [...f.t.data.keys()].filter((k) => !kinds.some((x) => k.endsWith(`.${x}`))) };
    expect(full.versions && full.drafts && full.promotions).toBeTruthy();
    expect(single.drafts && single.promotions).toBeTruthy();
  }
  if (process.env.REVIEW_FIXTURE) writeFileSync(process.env.REVIEW_FIXTURE, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { ids: (v as Json).ids, otherKeys: (v as Json).otherKeys, singleVersions: (v as Json).single.versions }]))));
}, 240_000);
