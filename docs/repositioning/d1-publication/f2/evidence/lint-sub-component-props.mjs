// F2 stop condition (F2-IMPLEMENTATION.md, section 10): does the authority's pinned lint, dspack-gen 0.5.0, accept a
// property on a sub-component? Run from apps/authority, on standard input so that dspack-gen and the contract resolve
// from there, exactly as the authority resolves them:
//   node --input-type=module < ../../docs/repositioning/d1-publication/f2/evidence/lint-sub-component-props.mjs
// Read-only: it lints in memory and writes nothing.
import { readFileSync } from "node:fs";
import { lintSurface } from "@aestheticfunction/dspack-gen/core";

const contract = JSON.parse(readFileSync(new URL("../../packages/contracts/shadcn-v3.dspack.json", `file://${process.cwd()}/`), "utf8"));
const walk = (n, f) => { f(n); for (const c of n.children ?? []) walk(c, f); };
const s2 = (r) => { const g = r.gates.find((x) => x.gate === "S2"); return `${g.status}${g.errors ? ` (${g.errors.join("; ")})` : ""}`; };

// F2's contract: alert-dialog-action declares Button's variant; the two delete examples state destructive.
const f2 = structuredClone(contract);
f2.components["alert-dialog"].composition.subComponents.find((s) => s.id === "alert-dialog-action").props = { variant: structuredClone(contract.components.button.props.variant) };
for (const id of ["ex.delete-project-confirmation", "ex.delete-account-confirmation"]) {
  const surface = structuredClone(f2.examples.find((e) => e.id === id).surface);
  console.log(`${id}, unchanged, today's contract: S2 ${s2(lintSurface(surface, contract))}`);
  walk(surface.root, (n) => { if (n.component === "alert-dialog-action") n.props = { variant: "destructive" }; });
  console.log(`${id}, action variant "destructive", F2's contract: S2 ${s2(lintSurface(surface, f2))}`);
}

// Control: a sub-component the contract already declares a property for, today.
const tabs = contract.examples.find((e) => JSON.stringify(e.surface).includes('"tabs-list"'));
const t = structuredClone(tabs.surface);
console.log(`${tabs.id}, unchanged: S2 ${s2(lintSurface(t, contract))}`);
walk(t.root, (n) => { if (n.component === "tabs-list") n.props = { variant: "default" }; });
console.log(`${tabs.id}, tabs-list with its declared variant "default": S2 ${s2(lintSurface(t, contract))}`);
