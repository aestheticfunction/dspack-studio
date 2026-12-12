// The F2 pair through the PUBLISHED generator's complete pipeline. Mirrors dspack-gen's
// src/run/emit-0.10-f2.test.ts case for case, with node:assert instead of vitest, importing
// only the installed package's public exports. Run from the install directory:
//   node published-f2.mjs <fixtures/f2 directory>
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runPipeline, ScriptedAdapter } from "@aestheticfunction/dspack-gen";

const F = process.argv[2];
const contract = JSON.parse(readFileSync(`${F}/shadcn-v3.dspack.json`, "utf8"));
const profile = JSON.parse(readFileSync(`${F}/shadcn-v3.profile.json`, "utf8"));
const examples = contract.examples ?? [];
const example = (id) => structuredClone(examples.find((e) => e.id === id));
const find = (n, c) => (n.component === c ? n : (n.children ?? []).map((x) => find(x, c)).find(Boolean));
const scripted = (...s) => new ScriptedAdapter(s.map((output) => ({ output })));
const run = (e, adapter, o = {}) =>
  runPipeline({ contract, intent: e.intent, prompt: e.prompt ?? e.id, adapter, emitProfile: profile, now: () => new Date(0), ...o });
const emitted = (sm) => (sm?.messages ?? []).flatMap((m) => m.updateComponents?.components ?? []);
const versions = (sm) => [...new Set(sm.messages.map((m) => m.version))];
const gates = (v) => v.gates.map((g) => `${g.gate}:${g.pass}`).join(",");
const byVersion = (r) => Object.fromEntries(r.report.emitted.validations.map((v) => [v.a2uiVersion, v]));
const DELETES = ["ex.delete-account-confirmation", "ex.delete-project-confirmation"];
const CASUALTIES = ["ex.workspace-members-directory", "ex.docs-article-trail", "ex.usage-help-affordances"];
const SIX = [["default", "primary"], ["destructive", "destructive"], ["outline", "outline"], ["secondary", "secondary"], ["ghost", "ghost"], ["link", "link"]];
let n = 0;
const ok = (msg) => console.log(`ok ${++n} - ${msg}`);

const emitVersion = JSON.parse(readFileSync("node_modules/@aestheticfunction/dspack-emit/package.json", "utf8")).version;
const genPkg = JSON.parse(readFileSync("node_modules/@aestheticfunction/dspack-gen/package.json", "utf8"));
assert.equal(genPkg.version, "0.7.1");
assert.equal(genPkg.dependencies["@aestheticfunction/dspack-emit"], "^0.10.0");
assert.match(emitVersion, /^0\.10\./);
ok(`generator ${genPkg.version} declares ^0.10.0 and resolves dspack-emit ${emitVersion}`);

for (const id of DELETES) {
  const e = example(id);
  const r = await run(e, scripted(e.surface));
  assert.equal(r.report.outcome, "passed"); assert.equal(r.exitCode, 0);
  const d = emitted(r.surfaceMessages).find((c) => c.component === "AlertDialog");
  assert.equal(d.confirmVariant, "destructive"); assert.equal(d.triggerVariant, "destructive");
  assert.deepEqual(versions(r.surfaceMessages), ["v0.9"]);
  const v = byVersion(r);
  assert.equal(v["0.9.1"].instancesGated, true); assert.equal(gates(v["0.9.1"]), "A1:true,A2:true,A3:true");
  assert.equal(v["1.0"].instancesGated, false); assert.equal(gates(v["1.0"]), "A1:true,A2:true");
  ok(`${id}: passed, trigger and confirm destructive, 0.9 messages gated A1-A3 at 0.9.1 and A1-A2 at 1.0`);
}
for (const [src, cat] of SIX) {
  const e = example(DELETES[0]); find(e.surface.root, "alert-dialog").props.actionVariant = src;
  const r = await run(e, scripted(e.surface));
  assert.equal(r.report.outcome, "passed");
  assert.equal(emitted(r.surfaceMessages).find((c) => c.component === "AlertDialog").confirmVariant, cat);
}
{ const e = example(DELETES[0]); delete find(e.surface.root, "alert-dialog").props.actionVariant;
  const r = await run(e, scripted(e.surface)); assert.equal(r.report.outcome, "passed");
  assert.equal(emitted(r.surfaceMessages).find((c) => c.component === "AlertDialog").confirmVariant, "primary"); }
ok("six confirm emphases carried; an omitted one is primary");
for (const [src, cat] of SIX) {
  const e = example("ex.order-detail-summary"); find(e.surface.root, "button").props.variant = src;
  const r = await run(e, scripted(e.surface)); assert.equal(r.report.outcome, "passed");
  assert.equal(emitted(r.surfaceMessages).find((c) => c.component === "Button").variant, cat);
}
ok("six Button variants carried");
for (const value of ["primary", "fancy", { path: "/emphasis" }]) {
  const e = example(DELETES[0]); find(e.surface.root, "alert-dialog").props.actionVariant = value;
  const r = await run(e, scripted(e.surface), { maxRepairs: 0 });
  assert.equal(r.report.outcome, "failed-lint-exhausted"); assert.equal(r.exitCode, 2);
  assert.equal(r.surfaceMessages, undefined); assert.equal(r.report.emitted, undefined);
  const s2 = r.report.attempts[0].gates.find((g) => g.gate === "S2");
  assert.equal(s2.status, "FAIL"); assert.ok(JSON.stringify(s2).includes("prop 'actionVariant' on 'alert-dialog'"));
}
ok("out-of-vocabulary, catalog-word and bound emphasis refused at S2, exit 2, nothing emitted");
{ const e = example(DELETES[0]); find(e.surface.root, "alert-dialog-action").props = { variant: "destructive" };
  const r = await run(e, scripted(e.surface), { maxRepairs: 0 });
  assert.equal(r.report.outcome, "failed-lint-exhausted"); assert.equal(r.exitCode, 2); assert.equal(r.surfaceMessages, undefined); }
ok("emphasis on the action sub-component refused");
{ const e = example(DELETES[0]); const bad = structuredClone(e.surface); find(bad.root, "alert-dialog").props.actionVariant = "fancy";
  const r = await run(e, scripted(bad, e.surface));
  assert.equal(r.report.outcome, "passed"); assert.equal(r.report.attempts.length, 2);
  assert.equal(emitted(r.surfaceMessages).find((c) => c.component === "AlertDialog").confirmVariant, "destructive"); }
ok("repair: refused then good passes on the second attempt");
for (const id of CASUALTIES) {
  const e = example(id); const r = await run(e, scripted(e.surface), { maxRepairs: 0 });
  assert.equal(r.report.outcome, "failed-gate"); assert.equal(r.exitCode, 3); assert.equal(r.surfaceMessages, undefined);
  assert.ok(JSON.stringify(r.report.attempts).includes("declared casualty"));
}
ok("three declared casualties still refused (exit 3)");
let passed = 0;
for (const e of examples.filter((x) => !CASUALTIES.includes(x.id))) {
  const r = await run(structuredClone(e), scripted(e.surface)); assert.equal(r.report.outcome, "passed", e.id); passed++;
}
ok(`every other packaged example passes (${passed})`);
{ const e = example("ex.orders-table-loading"); const r = await run(e, scripted(e.surface));
  assert.equal(r.report.outcome, "passed");
  assert.equal(emitted(r.surfaceMessages).find((c) => c.component === "Spinner")["aria-label"], "Loading orders");
  const v = byVersion(r); assert.equal(v["0.9.1"].instancesGated, true); assert.equal(v["1.0"].instancesGated, false);
  assert.equal(gates(v["1.0"]), "A1:true,A2:true"); }
ok("Spinner, default run: 0.9 messages gated as instances at 0.9.1 only");
{ const e = example("ex.orders-table-loading"); const r = await run(e, scripted(e.surface), { a2uiMessageVersion: "1.0" });
  assert.equal(r.report.outcome, "passed"); assert.deepEqual(versions(r.surfaceMessages), ["1.0"]);
  const sp = emitted(r.surfaceMessages).find((c) => c.component === "Spinner");
  assert.deepEqual(sp["@accessibility"], { label: "Loading orders" }); assert.equal(sp["aria-label"], undefined);
  const v = byVersion(r); assert.equal(v["1.0"].instancesGated, true); assert.equal(gates(v["1.0"]), "A1:true,A2:true,A3:true");
  assert.equal(v["0.9.1"].instancesGated, false); }
ok("Spinner at A2UI 1.0: 1.0 messages pass A1-A3 against the 1.0 catalog");
{ const e = example(DELETES[0]); const r = await run(e, scripted(e.surface), { a2uiMessageVersion: "1.0" });
  assert.equal(r.report.outcome, "passed"); assert.deepEqual(versions(r.surfaceMessages), ["1.0"]);
  assert.equal(emitted(r.surfaceMessages).find((c) => c.component === "AlertDialog").confirmVariant, "destructive"); }
ok("delete confirmation emitted at 1.0 keeps its emphasis");
console.log(`all ${n} checks passed`);
