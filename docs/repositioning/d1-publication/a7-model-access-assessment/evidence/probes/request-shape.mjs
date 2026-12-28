// Measures the generation request the pipeline builds, with a recording adapter. No network, no model.
// Usage: node request-shape.mjs <repo root>
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const root = process.argv[2];
const gen = await import(pathToFileURL(`${root}/apps/agent/node_modules/@aestheticfunction/dspack-gen/dist/index.js`).href);
const emit = await import(pathToFileURL(`${root}/apps/agent/node_modules/@aestheticfunction/dspack-emit/dist/index.js`).href);
const refs = {
  astryx: ["apps/composer/astryx-project/astryx.dspack.json", "apps/composer/astryx-project/astryx.profile.json"],
  shadcn: ["apps/composer/shadcn-v3-project/shadcn-ui.dspack.json", "apps/composer/shadcn-v3-project/shadcn-v3.profile.json"],
};
function analyse(schema) {
  const text = JSON.stringify(schema);
  const defs = schema.$defs ?? schema.definitions ?? {};
  const edges = new Map();
  const keywords = new Map();
  let maxDepth = 0, refs = 0;
  const walk = (node, depth, owner) => {
    if (!node || typeof node !== "object") return;
    maxDepth = Math.max(maxDepth, depth);
    if (Array.isArray(node)) { for (const x of node) walk(x, depth + 1, owner); return; }
    for (const [k, v] of Object.entries(node)) {
      keywords.set(k, (keywords.get(k) ?? 0) + 1);
      if (k === "$ref" && typeof v === "string") { refs++; const t = v.split("/").pop(); if (owner) { if (!edges.has(owner)) edges.set(owner, new Set()); edges.get(owner).add(t); } }
      else walk(v, depth + 1, owner);
    }
  };
  for (const [name, def] of Object.entries(defs)) walk(def, 0, name);
  walk({ ...schema, $defs: undefined, definitions: undefined }, 0, "(root)");
  // cycle detection over $defs
  const state = new Map(); let cyclic = false; const cycleAt = [];
  const visit = (n) => { if (state.get(n) === 1) { cyclic = true; cycleAt.push(n); return; } if (state.get(n) === 2) return; state.set(n, 1); for (const m of edges.get(n) ?? []) visit(m); state.set(n, 2); };
  for (const n of edges.keys()) visit(n);
  const schemaKeywords = ["$ref","$defs","oneOf","anyOf","allOf","enum","const","pattern","additionalProperties","required","minItems","maxItems","minLength","maxLength","format","not","if","then","else","patternProperties","propertyNames","unevaluatedProperties","minimum","maximum","uniqueItems","prefixItems","items"];
  return { bytes: Buffer.byteLength(text), defs: Object.keys(defs).length, refs, recursive: cyclic, cycleSample: cycleAt.slice(0, 5), maxNesting: maxDepth,
    keywords: Object.fromEntries(schemaKeywords.filter((k) => keywords.has(k)).map((k) => [k, keywords.get(k)])) };
}
for (const [name, [c, p]] of Object.entries(refs)) {
  const contract = JSON.parse(readFileSync(`${root}/${c}`, "utf8"));
  const profile = emit.loadProfile(JSON.parse(readFileSync(`${root}/${p}`, "utf8")));
  const intents = (contract.intents ?? []).map((i) => i.id);
  const rows = [];
  for (const intent of intents) {
    let captured;
    const adapter = { id: "recorder", async generate(request) { captured = request; throw new gen.AdapterOutputError("recorder", "recorded; no model"); } };
    try { await gen.runPipeline({ contract, intent, prompt: "A synthetic request used only to measure the request's size.", adapter, maxRepairs: 0, emitProfile: profile, onEvent() {} }); } catch { /* the recorder ends the run */ }
    if (!captured) { rows.push({ intent, error: "no request captured" }); continue; }
    const sys = Buffer.byteLength(captured.system); const msgs = Buffer.byteLength(JSON.stringify(captured.messages));
    rows.push({ intent, systemBytes: sys, messagesBytes: msgs, messages: captured.messages.length, params: captured.params ?? null, schema: analyse(captured.jsonSchema) });
  }
  const first = rows.find((r) => r.schema);
  console.log(`== ${name}: ${intents.length} intents`);
  console.log("   schema (first intent):", JSON.stringify(first?.schema));
  console.log("   schema bytes per intent:", rows.map((r) => r.schema?.bytes).join(", "));
  console.log("   system bytes per intent:", rows.map((r) => r.systemBytes).join(", "));
  console.log("   messages bytes per intent:", rows.map((r) => r.messagesBytes).join(", "), "| counts", rows.map((r) => r.messages).join(","));
  console.log("   params:", JSON.stringify(first?.params));
}
