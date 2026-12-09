// A read-only probe of the installed emitter, @aestheticfunction/dspack-emit 0.9.0. It changes no file: it loads the
// shadcn/ui v3 contract and profile from a checkout, edits copies of the profile in memory, and reports what the
// emitter accepts and emits. Run from a checkout with dependencies installed:
//   node docs/repositioning/d1-publication/f2/evidence/emitter-probe.mjs .
// It answers three questions, for F2 and for C5c (P4):
//   1. Can the profile alone make a value-entry property bindable (declared dynamic) at both A2UI versions?
//   2. Can the profile alone carry Button's six variants one to one?
//   3. Can the profile read a sub-component's own property (a trigger's or a confirm action's variant)?
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(process.argv[2] ?? ".");
const pnpm = join(root, "node_modules/.pnpm");
const dir = readdirSync(pnpm).find((d) => d.startsWith("@aestheticfunction+dspack-emit@0.9.0"));
const emit = await import(pathToFileURL(join(pnpm, dir, "node_modules/@aestheticfunction/dspack-emit/dist/index.js")).href);
const { transform, emitSurface, loadProfile, EmitSurfaceError } = emit;
const doc = JSON.parse(readFileSync(join(root, "packages/contracts/shadcn-v3.dspack.json"), "utf8"));
const base = JSON.parse(readFileSync(join(root, "packages/contracts/shadcn-v3.profile.json"), "utf8"));
const clone = (x) => JSON.parse(JSON.stringify(x));
const plan = (p, id) => p.components.find((c) => c.dspackId === id);
const out = (s) => console.log(s);

function messagesOf(profile, surfaceEdit) {
  const messages = [];
  let casualties = 0;
  for (const a2uiVersion of ["0.9.1", "1.0"]) {
    for (const ex of doc.examples ?? []) {
      if (!ex.surface) continue;
      const surface = surfaceEdit ? surfaceEdit(clone(ex.surface)) : ex.surface;
      try { messages.push(...emitSurface(surface, doc, { profile, a2uiVersion }).messages); }
      catch (e) { if (e instanceof EmitSurfaceError) { if (a2uiVersion === "0.9.1") casualties++; continue; } throw e; }
    }
  }
  return { messages, casualties };
}
function gates(profile, messages) {
  return ["0.9.1", "1.0"].map((v) => {
    const own = messages.filter((m) => (v === "0.9.1" ? /^v0\.9/ : /^1\.0$/).test(String(m.version ?? "")));
    const { catalog, validation, report } = transform(doc, v, own.length ? { messages: own } : undefined, profile);
    return { v, catalog, report, line: validation.gates.map((g) => `${g.name}: ${g.pass ? "pass" : "FAIL"}`).join(", "), instances: own.length };
  });
}
function propOf(catalog, component, prop) {
  const c = catalog.components[component];
  const parts = c.allOf ? c.allOf.map((a) => a.properties ?? {}) : [c.properties ?? {}];
  const found = parts.find((p) => p[prop]);
  if (!found) return "(absent)";
  const { description, ["x-dspack-source"]: _s, ...rest } = found[prop];
  return JSON.stringify(rest);
}
const setChecked = (s) => { (function walk(n) { if (!n || typeof n !== "object") return; if (n.component === "switch") { n.props = { ...(n.props ?? {}), checked: true }; delete n.props.defaultChecked; } for (const v of Object.values(n)) walk(v); })(s); return s; };

out(`dspack-emit ${JSON.parse(readFileSync(join(pnpm, dir, "node_modules/@aestheticfunction/dspack-emit/package.json"), "utf8")).version}; profile version ${base.profileVersion}`);

// 1. Switch.checked moved from propMap (a plain boolean) to a structural slot declared DynamicBoolean, routed from
//    the source's own property.
const dynamic = clone(base);
const sw = plan(dynamic, "switch");
delete sw.propMap.checked;
sw.structural.checked = { schema: { $ref: "#/$defs/DynamicBoolean" }, description: "On/off state; bindable.", synthNote: "probe" };
sw.surface = { routes: [{ from: ["self.props.checked"], to: "prop:checked" }] };
for (const [label, raw] of [["today's profile", base], ["Switch.checked declared dynamic", dynamic]]) {
  const profile = loadProfile(raw);
  const { messages, casualties } = messagesOf(profile, setChecked);
  out(`\n1. ${label}`);
  for (const g of gates(profile, messages)) {
    out(`   A2UI ${g.v}: ${g.line} (${g.instances} instances, ${casualties} casualty examples)`);
    out(`   catalog Switch.checked: ${propOf(g.catalog, "Switch", "checked")}`);
    if (g.v === "0.9.1") {
      const entry = g.report.json.fidelity.entries.find((e) => e.source === "components.switch.props.checked");
      out(`   mapping report: ${entry.class} -> ${entry.target}`);
      const warn = g.report.json.warnings.filter((w) => w.code === "dropped-prop:switch.checked");
      out(`   catalog warnings for switch.checked: ${warn.length ? warn.map((w) => w.code).join(", ") : "none"}`);
    }
  }
  for (const [v, re] of [["0.9.1", /^v0\.9/], ["1.0", /^1\.0$/]]) {
    const emitted = messages.filter((m) => re.test(String(m.version ?? ""))).flatMap((m) => m.updateComponents?.components ?? []).find((c) => c.component === "Switch");
    out(`   an emitted ${v} Switch (checked: true in the source): ${JSON.stringify(emitted)}`);
  }
}

// 2. Button.variant with shadcn/ui's six variants, one to one.
const six = clone(base);
Object.assign(plan(six, "button").propMap.variant, {
  targetEnum: ["primary", "secondary", "outline", "destructive", "ghost", "link"],
  valueMap: { default: "primary", secondary: "secondary", outline: "outline", destructive: "destructive", ghost: "ghost", link: "link" },
  default: "primary",
});
{
  const profile = loadProfile(six);
  const { messages, casualties } = messagesOf(profile);
  out(`\n2. Button.variant with six values`);
  for (const g of gates(profile, messages)) {
    out(`   A2UI ${g.v}: ${g.line} (${g.instances} instances, ${casualties} casualty examples)`);
    out(`   catalog Button.variant: ${propOf(g.catalog, "Button", "variant")}`);
    if (g.v === "0.9.1") {
      const entry = g.report.json.fidelity.entries.find((e) => e.source === "components.button.props.variant");
      out(`   mapping report: ${entry.class}`);
    }
  }
}

// 3. A sub-component's own property: the confirm action's variant.
const sub = clone(base);
const ad = plan(sub, "alert-dialog");
ad.structural.confirmVariant = { schema: { type: "string", enum: ["primary", "destructive"] }, description: "probe", synthNote: "probe" };
ad.surface.routes.push({ from: ["sub(alert-dialog-action).props.variant"], to: "prop:confirmVariant" });
out(`\n3. A route reading sub(alert-dialog-action).props.variant`);
try { loadProfile(sub); out("   accepted"); }
catch (e) { out(`   refused at load: ${String(e.message).split("\n")[0]}`); }
