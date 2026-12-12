// F2-T3: the pinned lint on every example of the revised shadcn/ui contract, with two controls. Run from apps/composer.
import { readFileSync } from "node:fs";
import { lintSurface } from "@aestheticfunction/dspack-gen/core";
console.log("dspack-gen", JSON.parse(readFileSync("node_modules/@aestheticfunction/dspack-gen/package.json", "utf8")).version);
const contract = JSON.parse(readFileSync("shadcn-v3-project/shadcn-ui.dspack.json", "utf8"));
const before = JSON.parse(readFileSync("/home/user/lo173/packages/contracts/shadcn-v3.dspack.json", "utf8"));
const walk = (n, f) => { f(n); for (const c of n.children ?? []) walk(c, f); };
const line = (r) => `pass=${r.pass} errors=${r.errorCount} warnings=${r.warnCount}`;
const errors = (r) => r.findings.filter((f) => f.severity === "error").map((f) => f.message).join(" | ").slice(0, 220);
let changed = 0;
for (const e of contract.examples) {
  const now = lintSurface(e.surface, contract);
  const was = lintSurface(before.examples.find((x) => x.id === e.id).surface, before);
  if (line(now) !== line(was)) changed++;
  console.log(e.id.padEnd(36), line(now), line(now) === line(was) ? "(as on main)" : `CHANGED from ${line(was)}`);
}
const bad = structuredClone(contract.examples.find((e) => e.id === "ex.delete-project-confirmation").surface);
walk(bad.root, (n) => { if (n.component === "alert-dialog") n.props.actionVariant = "fancy"; });
const r = lintSurface(bad, contract);
console.log("control: actionVariant 'fancy'".padEnd(36), line(r), errors(r));
const sub = structuredClone(contract.examples.find((e) => e.id === "ex.delete-project-confirmation").surface);
walk(sub.root, (n) => { if (n.component === "alert-dialog-action") n.props = { variant: "destructive" }; });
const s = lintSurface(sub, contract);
console.log("control: variant on the action".padEnd(36), line(s), errors(s));
console.log(changed === 0 ? "ALL EXAMPLES LINT AS ON MAIN" : `${changed} CHANGED`);
