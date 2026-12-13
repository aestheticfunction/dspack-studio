/**
 * F2 release-candidate check: does the published dspack-emit 0.9.0 refuse, at load, each route feature the revised
 * (L1) profile uses, and does the 0.10.0 candidate accept them? Applies F2's planned edits to Composer's production
 * shadcn/ui v3 contract and profile (as committed at the scratch worktree's commit), one feature at a time and all
 * together.
 *
 *   node old-emitter.mjs <emit-0.9.0 dir> <emit-0.10.0 dir> <contracts dir>
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [old, cand, contracts] = process.argv.slice(2);
const load = async (dir) => ({ version: JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).version, api: await import(pathToFileURL(join(dir, "dist/index.js")).href) });
const emitters = [await load(old), await load(cand)];
const read = (p) => JSON.parse(readFileSync(join(contracts, p), "utf8"));

const SIX = ["primary", "secondary", "outline", "destructive", "ghost", "link"];
const VMAP = { default: "primary", secondary: "secondary", outline: "outline", destructive: "destructive", ghost: "ghost", link: "link" };
const slot = (description) => ({ schema: { type: "string", enum: SIX }, description, synthNote: "F2: the design's emphasis, not data" });
const plan = (p, id) => p.components.find((c) => c.dspackId === id);
const walk = (n, f) => { f(n); for (const c of n.children ?? []) walk(c, f); };

function contract() {
  const doc = read("shadcn-v3.dspack.json");
  const ad = doc.components["alert-dialog"];
  ad.props = { ...ad.props, actionVariant: { ...structuredClone(doc.components.button.props.variant), description: "Emphasis of the confirm action (alert-dialog-action), stated by the designer. Use destructive for irreversible actions.", "x-drift": "shadcn/ui 3.2.0's AlertDialog takes no such prop: AlertDialogAction is styled with className={buttonVariants({ variant })}. DSPack declares that variant on the compound because a sub-component carries no properties." } };
  for (const id of ["ex.delete-project-confirmation", "ex.delete-account-confirmation"])
    walk(doc.examples.find((e) => e.id === id).surface.root, (n) => { if (n.component === "alert-dialog") n.props = { ...(n.props ?? {}), actionVariant: "destructive" }; });
  return doc;
}
const confirm = { from: ["self.props.actionVariant"], to: "prop:confirmVariant", valueMap: VMAP, default: "primary", requires: "sub(alert-dialog-action)" };
const variants = {
  "button propMap: six values, valueMap and default": (p) => Object.assign(plan(p, "button").propMap.variant, { targetEnum: SIX, valueMap: VMAP, default: "primary" }),
  "routes reading sub(<trigger>).label.props.variant (E2) on both dialogs, with valueMap and default (E3)": (p) => {
    for (const [id, trigger] of [["alert-dialog", "alert-dialog-trigger"], ["dialog", "dialog-trigger"]]) {
      plan(p, id).structural.triggerVariant = slot("Emphasis of the trigger.");
      plan(p, id).surface.routes.push({ from: [`sub(${trigger}).label.props.variant`], to: "prop:triggerVariant", valueMap: VMAP, default: "primary" });
    }
  },
  "route reading self.props.actionVariant with valueMap, default and requires (L1)": (p) => {
    plan(p, "alert-dialog").structural.confirmVariant = slot("Emphasis of the confirm action.");
    plan(p, "alert-dialog").surface.routes.push(confirm);
  },
  "the same self.props route with requires alone": (p) => {
    plan(p, "alert-dialog").structural.confirmVariant = slot("Emphasis of the confirm action.");
    plan(p, "alert-dialog").surface.routes.push({ from: ["self.props.actionVariant"], to: "prop:confirmVariant", requires: "sub(alert-dialog-action)" });
  },
};
const parts = Object.entries(variants).filter(([k]) => !k.startsWith("the same")).map(([, f]) => f);
variants["F2's whole revised profile"] = (p) => { for (const f of parts) f(p); };

const doc = contract();
for (const [name, edit] of Object.entries(variants)) {
  console.log(`\n${name}`);
  for (const { version, api } of emitters) {
    const p = read("shadcn-v3.profile.json");
    edit(p);
    let verdict;
    try {
      const profile = api.loadProfile(p);
      try { api.transform(doc, "1.0", { messages: [] }, profile); verdict = "loads, and transforms the revised contract"; }
      catch (e) { verdict = `loads, but refuses the contract: ${e.constructor.name}: ${String(e.message).split("\n")[0].slice(0, 220)}`; }
    } catch (e) { verdict = `REFUSED at load: ${e.constructor.name}: ${String(e.message).split("\n")[0].slice(0, 220)}`; }
    console.log(`  ${version}: ${verdict}`);
  }
}
// The old profile with the revised contract: what an emitter that never saw F2's profile makes of actionVariant.
console.log("\nComposer's current profile with the revised contract (delete-account example, A2UI 1.0)");
for (const { version, api } of emitters) {
  const profile = api.loadProfile(read("shadcn-v3.profile.json"));
  const ex = doc.examples.find((e) => e.id === "ex.delete-account-confirmation");
  const r = api.emitSurface(ex.surface, doc, { profile, a2uiVersion: "1.0" });
  const ad = r.messages.flatMap((m) => m.updateComponents?.components ?? []).find((c) => c.component === "AlertDialog");
  console.log(`  ${version}: confirmVariant ${JSON.stringify(ad.confirmVariant)}; warnings ${JSON.stringify(r.warnings.filter((w) => /actionVariant/.test(JSON.stringify(w))).map((w) => w.code ?? w.kind ?? w))}`);
}
