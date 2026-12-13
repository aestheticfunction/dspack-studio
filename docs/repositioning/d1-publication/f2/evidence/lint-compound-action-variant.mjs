// F2-L, option L1 (F2-IMPLEMENTATION.md, section 10): a confirm's emphasis declared as a property of the
// `alert-dialog` compound, `actionVariant`, instead of on the `alert-dialog-action` sub-component. Does the toolchain
// Composer and the authority run today, dspack-gen 0.5.0, accept it in lint and in the generation grammar? Run from
// apps/authority, on standard input, so dspack-gen and the contract resolve as the authority resolves them:
//   node --input-type=module < ../../docs/repositioning/d1-publication/f2/evidence/lint-compound-action-variant.mjs
// Read-only: it lints and builds schemas in memory and writes nothing.
import { readFileSync } from "node:fs";
import { lintSurface, buildGenerationSchema } from "@aestheticfunction/dspack-gen/core";

const genVersion = JSON.parse(readFileSync(`${process.cwd()}/node_modules/@aestheticfunction/dspack-gen/package.json`, "utf8")).version;
const contract = JSON.parse(readFileSync(new URL("../../packages/contracts/shadcn-v3.dspack.json", `file://${process.cwd()}/`), "utf8"));
const walk = (n, f) => { f(n); for (const c of n.children ?? []) walk(c, f); };
const gates = (r) => r.gates.map((g) => `${g.gate} ${g.status}${g.errors ? ` (${g.errors.join("; ")})` : ""}`).join(", ");
const verdict = (r) => (r.pass ? "PASS" : "FAIL");

// L1's contract: alert-dialog declares actionVariant with Button's six values, described as shadcn/ui applies it.
const l1 = structuredClone(contract);
l1.components["alert-dialog"].props.actionVariant = {
  type: "enum",
  propRole: "choice",
  values: structuredClone(contract.components.button.props.variant.values),
  default: "default",
  description:
    "Visual treatment of the confirm action (AlertDialogAction), declared by the designer. Use destructive for irreversible actions.",
  "x-drift":
    "shadcn/ui 3.2.0's AlertDialog takes no such prop: AlertDialogAction is styled with className={buttonVariants({ variant })}. The contract declares the treatment on the compound because sub-components carry no props under grammar-constrained generation",
};
console.log(`dspack-gen ${genVersion}`);

for (const id of ["ex.delete-project-confirmation", "ex.delete-account-confirmation"]) {
  const surface = structuredClone(l1.examples.find((e) => e.id === id).surface);
  console.log(`${id}, unchanged, L1's contract: ${verdict(lintSurface(surface, l1))}`);
  walk(surface.root, (n) => { if (n.component === "alert-dialog") n.props = { ...(n.props ?? {}), actionVariant: "destructive" }; });
  console.log(`${id}, alert-dialog actionVariant "destructive", L1's contract: ${verdict(lintSurface(surface, l1))} [${gates(lintSurface(surface, l1))}]`);
  const today = lintSurface(surface, contract);
  console.log(`${id}, the same surface against today's contract (control): ${verdict(today)}`);
}

// Invalid values and a binding are refused by lint.
const base = l1.examples.find((e) => e.id === "ex.delete-account-confirmation").surface;
for (const [label, value] of [["an off-vocabulary value \"fancy\"", "fancy"], ["Composer's own name \"primary\" (not a shadcn/ui value)", "primary"], ["a data binding { path: \"/emphasis\" }", { path: "/emphasis" }]]) {
  const s = structuredClone(base);
  walk(s.root, (n) => { if (n.component === "alert-dialog") n.props = { ...(n.props ?? {}), actionVariant: value }; });
  const r = lintSurface(s, l1);
  const s2 = r.gates.find((g) => g.gate === "S2");
  console.log(`ex.delete-account-confirmation, ${label}: ${verdict(r)} (S2 ${s2.status}${s2.errors ? `: ${s2.errors.join("; ")}` : ""})`);
}

// Every packaged example still lints as it does today under L1's contract.
let same = 0;
for (const e of contract.examples) {
  const a = lintSurface(structuredClone(e.surface), contract).pass;
  const b = lintSurface(structuredClone(e.surface), l1).pass;
  if (a === b) same += 1;
  else console.log(`${e.id}: today ${a}, L1 ${b}`);
}
console.log(`packaged examples with the same lint verdict under today's and L1's contract: ${same} of ${contract.examples.length}`);

// The generation grammar: alert-dialog's branch offers actionVariant with the six values; sub-components offer none.
const intent = base.intent;
const schema = buildGenerationSchema(l1, intent);
const branchOf = (id) => schema.$defs.node_0.anyOf.find((b) => b.properties.component.const === id);
console.log(`generation grammar (intent ${intent}), alert-dialog props: ${JSON.stringify(branchOf("alert-dialog").properties.props.properties.actionVariant)}`);
console.log(`generation grammar, alert-dialog-action has a props branch: ${"props" in branchOf("alert-dialog-action").properties}`);
