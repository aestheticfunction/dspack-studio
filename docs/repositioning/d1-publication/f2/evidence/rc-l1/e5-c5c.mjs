/**
 * F2 release-candidate check: is E5's report correction enough for C5c? C5c's case (C5c planning note) is Switch.checked
 * carried by a structural DynamicBoolean slot routed verbatim from self.props.checked. Run on Composer's production
 * shadcn/ui v3 pair with only that change, under the published 0.9.0 and the 0.10.0 candidate, at both A2UI versions.
 *
 *   node e5-c5c.mjs <emit-0.9.0 dir> <emit-0.10.0 dir> <contracts dir>
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [old, cand, contracts] = process.argv.slice(2);
const read = (p) => JSON.parse(readFileSync(join(contracts, p), "utf8"));
for (const dir of [old, cand]) {
  const version = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).version;
  const api = await import(pathToFileURL(join(dir, "dist/index.js")).href);
  const p = read("shadcn-v3.profile.json");
  const sw = p.components.find((c) => c.dspackId === "switch");
  delete sw.propMap.checked;
  sw.structural.checked = { schema: { $ref: "#/$defs/DynamicBoolean" }, description: "On/off state; bindable.", synthNote: "C5c" };
  sw.surface = { routes: [{ from: ["self.props.checked"], to: "prop:checked" }] };
  for (const v of ["0.9.1", "1.0"]) {
    const out = api.transform(read("shadcn-v3.dspack.json"), v, { messages: [] }, api.loadProfile(p));
    const e = out.mapping.fidelity.find((x) => x.source === "components.switch.props.checked");
    const dropped = out.mapping.warnings.some((w) => w.code === "dropped-prop:switch.checked");
    const catalogSlot = (() => { const c = out.catalog.components.Switch; return JSON.stringify((c.allOf ? c.allOf.at(-1) : c).properties.checked); })();
    console.log(`${version} A2UI ${v}: class ${e.class}; target ${e.target}; note "${e.note}"; dropped-prop warning ${dropped}; catalog slot ${catalogSlot}`);
  }
}
