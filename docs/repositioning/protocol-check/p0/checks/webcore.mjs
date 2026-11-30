// Check 4: @a2ui/web_core 0.16.1 (the TypeScript core at the pinned commit), in plain Node.
//
// - Catalog loader: Catalog.fromJson for every derived catalog.
// - Message processor: each case's creation batch under STRICT_VALIDATION, collecting the processor's own errors.
// - Action payloads: for each action Composer's host expects, the values a person would type are written into the
//   surface's data model, and web_core resolves the rendered component's own action as a renderer does
//   (DataContext.resolveAction, then SurfaceModel.dispatchAction). Name, surface, source component and every context
//   value are compared with Composer's payload. A private input resolves to the typed value on the wire; Composer's
//   record of it is "[sensitive]" (redaction is the host's, at record time).
//
//   node webcore.mjs WORK
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const work = process.argv[2];
const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(work, "npm", "package.json"));
const wc = await import(require.resolve("@a2ui/web_core"));
const { Catalog, MessageProcessor, STRICT_VALIDATION, DataContext } = wc;
/** What a person types into a private field in this check; it is resolved onto the wire, never written to a fixture. */
const TYPED_PRIVATE = "SYNTH-PRIVATE-0000";
const cases = JSON.parse(readFileSync(join(here, "..", "cases", "instances.json"), "utf8")).cases;
const out = { check: "web-core", controls: [], results: [] };
const short = (e) => `${e?.name ?? "Error"}: ${String(e?.message ?? e).replace(/\s+/g, " ").slice(0, 400)}`;
const add = (subject, expected, outcome, detail = "") => out.results.push({ subject, expected, outcome, detail: String(detail).slice(0, 600) });
const control = (name, expectedOk, ok, detail = "") => out.controls.push({ name, expected: expectedOk ? "valid" : "invalid", trustworthy: ok === expectedOk, detail: String(detail).slice(0, 400) });

function processor(catalog, actions) {
  return new MessageProcessor([catalog], (a) => actions.push(a), { validationConfig: STRICT_VALIDATION, version: "v0.9" });
}
function run(catalog, messages) {
  const actions = [];
  const mp = processor(catalog, actions);
  let errors = [];
  try {
    errors = mp.processMessagesWithErrors(structuredClone(messages)) ?? [];
  } catch (e) {
    errors = [{ thrown: short(e) }];
  }
  return { mp, actions, errors };
}
const describe = (errors) => errors.map((e) => e.thrown ?? `${e?.error?.code ?? e?.code ?? "error"}: ${JSON.stringify(e?.error?.message ?? e?.message ?? e).slice(0, 200)}`).join(" | ");

// Controls: upstream's basic 0.9.1 catalog with a minimal surface, and the same surface with an unknown property.
const basic = JSON.parse(readFileSync(join(work, "a2ui", "catalogs", "basic", "v0_9_1", "catalog.json"), "utf8"));
const basicCat = Catalog.fromJson(basic, "0.9.1");
const good = [
  { version: "v0.9", createSurface: { surfaceId: "control", catalogId: basic.catalogId } },
  { version: "v0.9", updateComponents: { surfaceId: "control", components: [{ id: "root", component: "Text", text: "Hello" }] } },
];
const bad = structuredClone(good);
bad[1].updateComponents.components[0].notAProperty = true;
let r = run(basicCat, good);
control("upstream basic 0.9.1 catalog, minimal surface", true, r.errors.length === 0, describe(r.errors));
r = run(basicCat, bad);
control("the same surface with an unknown component property", false, r.errors.length === 0, describe(r.errors));

// Catalogs.
const catalogs = {};
for (const ref of ["astryx", "shadcn-v3"]) {
  const d = JSON.parse(readFileSync(join(work, `emitted-${ref}.json`), "utf8"));
  for (const [v, doc] of Object.entries(d.catalogs)) {
    try {
      catalogs[`${ref} ${v}`] = Catalog.fromJson(doc, v === "1.0" ? "1.0" : "0.9.1");
      add(`catalog ${ref} ${v} loads`, "loads", "pass", doc.protocolVersion ? "" : `declares no protocolVersion; loaded as ${v} because the loader was told so`);
    } catch (e) {
      add(`catalog ${ref} ${v} loads`, "loads", "fail", short(e));
    }
  }
}

// Messages and action payloads.
const astryx = catalogs["astryx 0.9.1"];
for (const c of cases) {
  if (!astryx) {
    add(`${c.id} creation batch as 0.9.1`, "processed", "error", "the 0.9.1 Astryx catalog did not load");
    continue;
  }
  const { mp, actions, errors } = run(astryx, c.messages);
  add(`${c.id} creation batch as 0.9.1`, "processed", errors.length ? "fail" : "pass", describe(errors));
  const surface = mp.getSurface(c.surfaceId);
  add(`${c.id} surface identity`, "one surface with the case's id", surface && mp.getSurfaces().size === 1 ? "pass" : "fail", surface ? "" : `surfaces: ${[...mp.getSurfaces().keys()].join(", ")}`);
  for (const a of c.actions) {
    const subject = `${c.id} action ${a.name} resolved by web_core`;
    const component = surface?.componentsModel.get(a.componentId);
    const action = component?.properties?.action ?? component?.action;
    if (!component || !action) {
      add(subject, "payload matches Composer's", "error", component ? "the component has no action property web_core exposes" : `component ${a.componentId} not found`);
      continue;
    }
    actions.length = 0;
    const want0 = a.message.action;
    // Type: each carried input's value as Composer recorded it (a synthetic private value for a private input).
    for (const k of a.carries) surface.dataModel.set(`/input/${k}`, want0.context[k] === "[sensitive]" ? TYPED_PRIVATE : want0.context[k]);
    try {
      const resolved = await new DataContext(surface, "/").resolveAction(action, { userActivation: true });
      if (resolved === undefined) throw new Error("web_core reported the action invalid and dispatched nothing");
      await surface.dispatchAction(resolved, a.componentId);
    } catch (e) {
      add(subject, "payload matches Composer's", "fail", short(e));
      continue;
    }
    const got = actions[0];
    const want = a.message.action;
    if (!got) {
      add(subject, "payload matches Composer's", "fail", "web_core dispatched nothing");
      continue;
    }
    const diffs = [];
    if (got.name !== want.name) diffs.push(`name ${got.name} != ${want.name}`);
    if (got.surfaceId !== want.surfaceId) diffs.push(`surfaceId ${got.surfaceId} != ${want.surfaceId}`);
    if (got.sourceComponentId !== want.sourceComponentId) diffs.push(`sourceComponentId ${got.sourceComponentId} != ${want.sourceComponentId}`);
    const gk = Object.keys(got.context ?? {}).sort().join(",");
    const wk = Object.keys(want.context ?? {}).sort().join(",");
    if (gk !== wk) diffs.push(`context keys [${gk}] != [${wk}]`);
    // Every value must match: constants (the record the action is about) and carried inputs (what was typed). A private
    // input must arrive on the wire as typed, where Composer's record holds only its redaction.
    let privateOnWire = false;
    for (const k of Object.keys(want.context ?? {})) {
      const expected = want.context[k] === "[sensitive]" ? TYPED_PRIVATE : want.context[k];
      if (want.context[k] === "[sensitive]" && got.context?.[k] === TYPED_PRIVATE) privateOnWire = true;
      if (JSON.stringify(got.context?.[k]) !== JSON.stringify(expected)) diffs.push(`context.${k} ${JSON.stringify(got.context?.[k])} != ${JSON.stringify(expected)}`);
    }
    const shown = Object.fromEntries(Object.entries(got.context ?? {}).map(([k, v]) => [k, v === TYPED_PRIVATE ? "<typed private value>" : v]));
    add(subject, "payload matches Composer's", diffs.length ? "fail" : "pass", diffs.join("; ") || `context ${JSON.stringify(shown)}${privateOnWire ? "; the private value is on the wire as typed and redacted only in Composer's record" : ""}`);
  }
}

// P1b: the governed cases as Composer emits them in 1.0 (cases/instances.v1_0.json), processed strictly at protocol 1.0
// with the 1.0 Astryx catalog. Controls on upstream's basic v1 catalog: a minimal 1.0 surface is processed, and an
// unknown property and a 0.9 envelope are refused. (web_core accepts a 0.9 `{path}` binding in 1.0 on purpose, so the
// binding form is the schema check's, not a control here.) Renderer-generated 1.0 actions are P2b: none is counted.
let casesV1_0 = [];
try { casesV1_0 = JSON.parse(readFileSync(join(here, "..", "cases", "instances.v1_0.json"), "utf8")).cases; } catch {}
if (casesV1_0.length > 0) {
  const basicV1 = JSON.parse(readFileSync(join(work, "a2ui", "catalogs", "basic", "v1", "catalog.json"), "utf8"));
  const runV1 = (catalog, messages) => {
    const mp = new MessageProcessor([catalog], () => {}, { validationConfig: STRICT_VALIDATION, version: "1.0" });
    try { return mp.processMessagesWithErrors(structuredClone(messages)) ?? []; } catch (e) { return [{ thrown: short(e) }]; }
  };
  const bv1 = Catalog.fromJson(basicV1, "1.0");
  const goodV1 = [
    { version: "1.0", createSurface: { surfaceId: "control-v1", catalogId: basicV1.catalogId } },
    { version: "1.0", updateComponents: { surfaceId: "control-v1", components: [{ id: "root", component: "Text", text: { "@path": "/name" } }] } },
  ];
  const unknownV1 = structuredClone(goodV1); unknownV1[1].updateComponents.components[0].notAProperty = true;
  const envelopeV09 = structuredClone(goodV1); envelopeV09[0].version = envelopeV09[1].version = "v0.9";
  let e = runV1(bv1, goodV1); control("upstream basic v1 catalog, minimal 1.0 surface", true, e.length === 0, describe(e));
  e = runV1(bv1, unknownV1); control("the same 1.0 surface with an unknown component property", false, e.length === 0, describe(e));
  e = runV1(bv1, envelopeV09); control("the same surface under a 0.9 envelope, against a 1.0 catalog", false, e.length === 0, describe(e));
  const astryxV1 = catalogs["astryx 1.0"];
  for (const c of casesV1_0) {
    if (!astryxV1) { add(`1.0 case ${c.id} creation batch`, "processed", "error", "the 1.0 Astryx catalog did not load"); continue; }
    e = runV1(astryxV1, c.messages);
    add(`1.0 case ${c.id} creation batch`, "processed", e.length === 0 ? "pass" : "fail", describe(e));
  }
  // P2b: the renderer-generated 1.0 action messages, against web_core's own 1.0 renderer-to-agent schema. Control:
  // the same message in a 0.9 envelope is refused.
  const actionsFile = join(here, "..", "cases", "actions.v1_0.json");
  const rendererActions = existsSync(actionsFile) ? JSON.parse(readFileSync(actionsFile, "utf8")).cases : [];
  if (rendererActions.length > 0) {
    const { RendererToAgentMessageSchema } = await import(require.resolve("@a2ui/web_core/v1_0"));
    const check = (m) => RendererToAgentMessageSchema.safeParse(m);
    const first = rendererActions[0].actions[0].message;
    let p = check(first); control("a renderer-generated 1.0 action message, as sent", true, p.success, p.success ? "" : p.error.message);
    p = check({ ...first, version: "v0.9" }); control("the same action message in a 0.9 envelope", false, p.success, p.success ? "" : p.error.message);
    for (const c of rendererActions) {
      c.actions.forEach((a, k) => {
        const r = check(a.message);
        add(`1.0 renderer action ${c.composition}/${c.scenario} ${a.name} #${k}`, "valid", r.success ? "pass" : "fail", r.success ? "" : r.error.message);
      });
    }
  }
}

const trustworthy = out.controls.length > 0 && out.controls.every((x) => x.trustworthy);
writeFileSync(join(work, "result-web-core.json"), JSON.stringify({ ...out, trustworthy }, null, 1));
const counts = {};
for (const x of out.results) counts[x.outcome] = (counts[x.outcome] ?? 0) + 1;
console.log(`web-core: controls ${trustworthy ? "ok" : "NOT TRUSTWORTHY"}; ${Object.entries(counts).sort().map(([k, v]) => `${k} ${v}`).join(", ")}`);
