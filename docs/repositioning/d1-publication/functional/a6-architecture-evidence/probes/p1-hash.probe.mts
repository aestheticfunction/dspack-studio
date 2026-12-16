/**
 * A6 architecture probe 1 (research, synthetic fixture, read-only): what the composition and interaction hashes
 * are actually taken over. Run with tsx against the repository's own source; nothing in the repository is changed.
 */
const ROOT = process.env.REPO!;
const { parseCompositionsSidecar, compositionPins } = await import(`${ROOT}/packages/composer-core/src/compositions/index.ts`);

type Json = Record<string, any>;

/** A synthetic definition, as a file could spell it. */
const base = (): Json => ({
  id: "probe-card",
  version: 1,
  status: "approved",
  name: "Probe card",
  summary: "A synthetic composition for the A6 hash probe.",
  parameters: [{ name: "heading", type: "string", required: true, maxLength: 40 }],
  data: [{ name: "note", type: "string", required: false, maxLength: 80 }],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "review", guard: { always: true }, template: { component: "card", id: "root", children: [{ component: "text", id: "t", text: "hello" }] } }],
  scenarios: [{ id: "one", data: { note: "a", extra: { b: 1, a: 2 } }, expect: "ok", title: "One" }],
});

const doc = (definition: Json, text = false) => {
  const d = { compositionsSidecar: "0.3", status: "approved", reference: { name: "probe", dspack: "0", version: "0" }, baseSha256: "0".repeat(64), blocks: [], compositions: [definition] };
  return text ? JSON.parse(JSON.stringify(d, null, 7)) : d;
};

async function hashOf(definition: Json): Promise<{ c: string; i: string; text: string } | { refused: string }> {
  const parsed = parseCompositionsSidecar(doc(definition));
  if (!parsed.ok) return { refused: parsed.issues.map((x: Json) => `${x.path}: ${x.message}`).join("; ") };
  const def = parsed.sidecar.compositions[0];
  const pins = await compositionPins(def);
  return { c: pins.compositionSha256, i: pins.interactionSha256, text: JSON.stringify(def) };
}

const ref = (await hashOf(base())) as { c: string; i: string; text: string };
console.log("reference fixture");
console.log("  compositionSha256 ", ref.c);
console.log("  interactionSha256 ", ref.i);
console.log("  top-level key order of the parser's output:", Object.keys(JSON.parse(ref.text)).join(","));

const row = async (label: string, mutate: (d: Json) => Json) => {
  const r = await hashOf(mutate(base()));
  if ("refused" in r) return console.log(`${label.padEnd(74)} REFUSED by the parser: ${r.refused.slice(0, 110)}`);
  console.log(`${label.padEnd(74)} composition ${r.c === ref.c ? "SAME   " : "CHANGED"}  interaction ${r.i === ref.i ? "SAME   " : "CHANGED"}`);
};

const reorderTop = (d: Json) => Object.fromEntries(Object.entries(d).reverse());
console.log("\nvariation of the input".padEnd(75), "hash of the parser's output");
await row("1  unchanged, re-serialized with other whitespace", (d) => JSON.parse(JSON.stringify(d, null, 3)));
await row("2  top-level keys reversed", reorderTop);
await row("3  keys reversed inside a declared (strict) object: a state", (d) => ({ ...d, states: d.states.map(reorderTop) }));
await row("4  keys reversed inside a declared (strict) object: a scenario", (d) => ({ ...d, scenarios: d.scenarios.map(reorderTop) }));
await row("5  keys reversed inside a free-form part: a parameter spec", (d) => ({ ...d, parameters: d.parameters.map(reorderTop) }));
await row("6  keys reversed inside a free-form part: a data spec", (d) => ({ ...d, data: d.data.map(reorderTop) }));
await row("7  keys reversed inside a free-form part: a state's template", (d) => ({ ...d, states: d.states.map((s: Json) => ({ ...s, template: reorderTop(s.template) })) }));
await row("8  keys reversed inside a free-form part: a scenario's data", (d) => ({ ...d, scenarios: d.scenarios.map((s: Json) => ({ ...s, data: { ...s.data, extra: reorderTop(s.data.extra) } })) }));
await row("9  an array reordered: template children", (d) => ({ ...d, states: d.states.map((s: Json) => ({ ...s, template: { ...s.template, children: [...s.template.children, { component: "text", id: "u", text: "x" }].reverse() } })) }));
await row("10 a defaulted field omitted: inputs", (d) => { const { inputs: _, ...rest } = d; return rest; });
await row("11 a defaulted field omitted: actions", (d) => { const { actions: _a, ...rest } = d; return rest; });
await row("12 status draft instead of approved", (d) => ({ ...d, status: "draft" }));
await row("13 status omitted", (d) => { const { status: _, ...rest } = d; return rest; });
await row("14 an unknown status literal: finalized", (d) => ({ ...d, status: "finalized" }));
await row("15 version 2 instead of 1", (d) => ({ ...d, version: 2 }));
await row("16 an unknown top-level key added: finalized: true", (d) => ({ ...d, finalized: true }));
await row("17 an unknown key added inside a free-form part (a parameter spec)", (d) => ({ ...d, parameters: d.parameters.map((p: Json) => ({ ...p, zzz: 1 })) }));
await row("18 an optional field present as undefined: a state's title", (d) => ({ ...d, states: d.states.map((s: Json) => ({ ...s, title: undefined })) }));
await row("19 a scenario's title removed (authored content changed)", (d) => ({ ...d, scenarios: d.scenarios.map(({ title: _t, ...s }: Json) => s) }));
await row("20 name changed (authored content changed)", (d) => ({ ...d, name: "Probe card B" }));
await row("21 a data field's bound changed (interaction contract)", (d) => ({ ...d, data: d.data.map((p: Json) => ({ ...p, maxLength: 81 })) }));

// Parsing is idempotent: the parser's output, parsed again, hashes the same (a stored record read back).
const again = await hashOf(JSON.parse(ref.text));
console.log("\nthe parser's output parsed again:", "refused" in again ? "REFUSED" : again.c === ref.c ? "SAME hash (idempotent)" : "CHANGED");

// The status-less travelling form: remove status, then restore it by rule, and parse. Is the hash the runtime hash?
const { status: _s, ...content } = JSON.parse(ref.text);
const restored = await hashOf({ ...content, status: "approved" });
console.log("status removed, then restored as a LAST key, parsed:", "refused" in restored ? "REFUSED" : restored.c === ref.c ? "SAME hash as the runtime identity" : "CHANGED");
