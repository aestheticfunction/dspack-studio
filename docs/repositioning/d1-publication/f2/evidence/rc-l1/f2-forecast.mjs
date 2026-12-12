/**
 * F2 release-candidate check: with the 0.10.0 candidate, what F2's revised shadcn/ui v3 pair changes in the packaged
 * examples' messages, against Composer's current pair. Every component instance is compared; the only differences
 * allowed are the emphasis properties (Button variant, triggerVariant, confirmVariant). Everything else, the
 * confirmation's action and label included, must be identical.
 *
 *   node f2-forecast.mjs <emit-0.10.0 dir> <contracts dir>
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [cand, contracts] = process.argv.slice(2);
const api = await import(pathToFileURL(join(cand, "dist/index.js")).href);
const read = (p) => JSON.parse(readFileSync(join(contracts, p), "utf8"));
const SIX = ["primary", "secondary", "outline", "destructive", "ghost", "link"];
const VMAP = { default: "primary", secondary: "secondary", outline: "outline", destructive: "destructive", ghost: "ghost", link: "link" };
const slot = (d) => ({ schema: { type: "string", enum: SIX }, description: d, synthNote: "F2: the design's emphasis, not data" });
const plan = (p, id) => p.components.find((c) => c.dspackId === id);
const walk = (n, f) => { f(n); for (const c of n.children ?? []) walk(c, f); };
const EMPHASIS = new Set(["variant", "triggerVariant", "confirmVariant"]);

const before = { doc: read("shadcn-v3.dspack.json"), profile: api.loadProfile(read("shadcn-v3.profile.json")) };
const doc = read("shadcn-v3.dspack.json");
doc.components["alert-dialog"].props.actionVariant = { ...structuredClone(doc.components.button.props.variant), description: "Emphasis of the confirm action.", "x-drift": "see F2.md" };
for (const id of ["ex.delete-project-confirmation", "ex.delete-account-confirmation"])
  walk(doc.examples.find((e) => e.id === id).surface.root, (n) => { if (n.component === "alert-dialog") n.props = { ...(n.props ?? {}), actionVariant: "destructive" }; });
const p = read("shadcn-v3.profile.json");
Object.assign(plan(p, "button").propMap.variant, { targetEnum: SIX, valueMap: VMAP, default: "primary" });
for (const [id, trigger] of [["alert-dialog", "alert-dialog-trigger"], ["dialog", "dialog-trigger"]]) {
  plan(p, id).structural.triggerVariant = slot("Emphasis of the trigger.");
  plan(p, id).surface.routes.push({ from: [`sub(${trigger}).label.props.variant`], to: "prop:triggerVariant", valueMap: VMAP, default: "primary" });
}
plan(p, "alert-dialog").structural.confirmVariant = slot("Emphasis of the confirm action.");
plan(p, "alert-dialog").surface.routes.push({ from: ["self.props.actionVariant"], to: "prop:confirmVariant", valueMap: VMAP, default: "primary", requires: "sub(alert-dialog-action)" });
const after = { doc, profile: api.loadProfile(p) };

const run = (side, ex, v) => { try { return api.emitSurface(side.doc.examples.find((e) => e.id === ex).surface, side.doc, { profile: side.profile, a2uiVersion: v }); } catch (e) { return { refused: e.message.split("\n")[0] }; } };
const comps = (r) => r.messages.flatMap((m) => m.updateComponents?.components ?? []);
let unexpected = 0;
for (const v of ["0.9.1", "1.0"]) {
  console.log(`\nA2UI ${v}`);
  for (const ex of before.doc.examples.map((e) => e.id)) {
    const a = run(before, ex, v), b = run(after, ex, v);
    if (a.refused || b.refused) { console.log(`  ${ex}: ${a.refused === b.refused ? "refused the same way by both (declared casualty)" : `DIFFERS: ${a.refused} | ${b.refused}`}`); if (a.refused !== b.refused) unexpected++; continue; }
    const ca = comps(a), cb = comps(b);
    if (ca.length !== cb.length) { console.log(`  ${ex}: instance count ${ca.length} -> ${cb.length}`); unexpected++; continue; }
    const changes = [];
    ca.forEach((x, i) => {
      const y = cb[i];
      const strip = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !EMPHASIS.has(k)));
      if (JSON.stringify(strip(x)) !== JSON.stringify(strip(y))) { changes.push(`${x.id}: NON-EMPHASIS CHANGE`); unexpected++; }
      for (const k of EMPHASIS) if (JSON.stringify(x[k]) !== JSON.stringify(y[k])) changes.push(`${x.component} ${x.id}.${k} ${JSON.stringify(x[k])} -> ${JSON.stringify(y[k])}`);
    });
    const rest = (r) => JSON.stringify(r.messages.map((m) => (m.updateComponents ? { ...m, updateComponents: { ...m.updateComponents, components: null } } : m)));
    if (rest(a) !== rest(b)) { changes.push("OTHER MESSAGES DIFFER"); unexpected++; }
    console.log(`  ${ex}: ${changes.length ? changes.join("; ") : "unchanged"}`);
  }
}
console.log(`\nunexpected differences: ${unexpected}`);
