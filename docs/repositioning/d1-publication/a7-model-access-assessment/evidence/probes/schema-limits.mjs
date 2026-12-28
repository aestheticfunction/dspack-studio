// Compares the generation schema the pipeline builds with the limits that hosted providers publish for
// constrained ("structured") output. Static analysis only: no network, no model, nothing sent anywhere.
// Usage: node schema-limits.mjs <repo root>
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const root = process.argv[2];
const gen = await import(pathToFileURL(`${root}/apps/agent/node_modules/@aestheticfunction/dspack-gen/dist/index.js`).href);
const emit = await import(pathToFileURL(`${root}/apps/agent/node_modules/@aestheticfunction/dspack-emit/dist/index.js`).href);
const systems = {
  astryx: ["apps/composer/astryx-project/astryx.dspack.json", "apps/composer/astryx-project/astryx.profile.json"],
  shadcn: ["apps/composer/shadcn-v3-project/shadcn-ui.dspack.json", "apps/composer/shadcn-v3-project/shadcn-v3.profile.json"],
};
const SCHEMA_KEYS = new Set(["properties", "$defs", "definitions", "patternProperties"]);
const cp = (s) => [...s].length;

function analyse(schema) {
  const defs = schema.$defs ?? schema.definitions ?? {};
  const out = {
    rootType: schema.type ?? null,
    rootIsAnyOf: Array.isArray(schema.anyOf),
    objects: 0,
    objectsWithoutAdditionalPropertiesFalse: 0,
    additionalProperties: { false: 0, true: 0, schema: 0, absent: 0 },
    properties: 0,
    optionalProperties: 0,
    objectsWithOptionalProperties: 0,
    unionTyped: 0,
    typeArrays: 0,
    enumValues: 0,
    constValues: 0,
    nameAndValueCodePoints: 0,
    keywords: {},
    minItemsAboveOne: 0,
    propertiesPerScope: {},
  };
  const bump = (k) => { out.keywords[k] = (out.keywords[k] ?? 0) + 1; };
  const NOTE = ["oneOf", "allOf", "not", "if", "then", "else", "pattern", "format", "minLength", "maxLength", "minimum", "maximum",
    "exclusiveMinimum", "exclusiveMaximum", "multipleOf", "minItems", "maxItems", "uniqueItems", "prefixItems", "patternProperties",
    "propertyNames", "unevaluatedProperties", "dependentRequired", "dependentSchemas", "contains", "default", "nullable"];
  // walk a schema node; scope is the definition name or "(root)" that the properties count against
  const walk = (node, scope) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { for (const x of node) walk(x, scope); return; }
    for (const k of NOTE) if (k in node) bump(k);
    if (typeof node.minItems === "number" && node.minItems > 1) out.minItemsAboveOne++;
    if (Array.isArray(node.type)) { out.typeArrays++; out.unionTyped++; }
    if (Array.isArray(node.anyOf)) { out.unionTyped++; bump("anyOf"); }
    if (Array.isArray(node.enum)) { out.enumValues += node.enum.length; for (const v of node.enum) if (typeof v === "string") out.nameAndValueCodePoints += cp(v); }
    if ("const" in node) { out.constValues++; if (typeof node.const === "string") out.nameAndValueCodePoints += cp(node.const); }
    const isObject = node.type === "object" || node.properties;
    if (isObject) {
      out.objects++;
      const ap = node.additionalProperties;
      if (ap === false) out.additionalProperties.false++;
      else { out.objectsWithoutAdditionalPropertiesFalse++; if (ap === true) out.additionalProperties.true++; else if (ap === undefined) out.additionalProperties.absent++; else out.additionalProperties.schema++; }
      const props = Object.keys(node.properties ?? {});
      const req = new Set(node.required ?? []);
      const optional = props.filter((p) => !req.has(p));
      out.properties += props.length;
      out.propertiesPerScope[scope] = (out.propertiesPerScope[scope] ?? 0) + props.length;
      out.optionalProperties += optional.length;
      if (optional.length) out.objectsWithOptionalProperties++;
      for (const p of props) out.nameAndValueCodePoints += cp(p);
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === "$defs" || k === "definitions") continue;
      if (k === "properties" || k === "patternProperties") { for (const sub of Object.values(v ?? {})) walk(sub, scope); continue; }
      if (k === "enum" || k === "const" || k === "required" || k === "default" || k === "examples") continue;
      walk(v, scope);
    }
  };
  for (const [name, def] of Object.entries(defs)) { out.nameAndValueCodePoints += cp(name); walk(def, name); }
  walk(schema, "(root)");

  // structural nesting: how many object/array levels a value can sit under, following $ref (the schema is not recursive)
  const resolve = (ref) => defs[ref.split("/").pop()];
  const memo = new Map();
  const depth = (node, seen) => {
    if (!node || typeof node !== "object") return 0;
    if (typeof node.$ref === "string") {
      if (seen.has(node.$ref)) return Infinity;
      if (memo.has(node.$ref)) return memo.get(node.$ref);
      const d = depth(resolve(node.$ref), new Set([...seen, node.$ref]));
      memo.set(node.$ref, d);
      return d;
    }
    let best = 0;
    for (const alt of [...(node.anyOf ?? []), ...(node.oneOf ?? []), ...(node.allOf ?? [])]) best = Math.max(best, depth(alt, seen));
    if (node.properties) for (const sub of Object.values(node.properties)) best = Math.max(best, 1 + depth(sub, seen));
    if (node.items) best = Math.max(best, 1 + depth(node.items, seen));
    if (node.additionalProperties && typeof node.additionalProperties === "object") best = Math.max(best, 1 + depth(node.additionalProperties, seen));
    return best;
  };
  out.structuralNesting = depth(schema, new Set());
  out.maxPropertiesInOneScope = Math.max(...Object.values(out.propertiesPerScope));
  return out;
}

// Published limits. Each line says where the limit comes from; see the sources file in the evidence folder.
const verdict = (a) => [
  ["OpenAI: root is an object, not anyOf", a.rootType === "object" && !a.rootIsAnyOf],
  ["OpenAI: at most 5,000 object properties in the root and in each definition", a.maxPropertiesInOneScope <= 5000],
  ["OpenAI: at most 10 levels of nesting", a.structuralNesting <= 10],
  ["OpenAI: names plus enum/const strings at most 120,000 code points", a.nameAndValueCodePoints <= 120000],
  ["OpenAI: at most 1,000 enum values", a.enumValues <= 1000],
  ["OpenAI and Anthropic: every object sets additionalProperties false", a.objectsWithoutAdditionalPropertiesFalse === 0],
  ["OpenAI (strict): every property is required", a.optionalProperties === 0],
  ["Anthropic: no oneOf / not / numeric or string-length constraints", !["oneOf", "not", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf", "minLength", "maxLength", "pattern"].some((k) => a.keywords[k])],
  ["Anthropic: minItems only 0 or 1, no maxItems", a.minItemsAboveOne === 0 && !a.keywords.maxItems],
  ["Anthropic (models numbered 5.5 or lower): at most 24 optional parameters", a.optionalProperties <= 24],
  ["Anthropic (models numbered 5.5 or lower): at most 16 union-typed parameters", a.unionTyped <= 16],
];

for (const [name, [c, p]] of Object.entries(systems)) {
  const contract = JSON.parse(readFileSync(`${root}/${c}`, "utf8"));
  const profile = emit.loadProfile(JSON.parse(readFileSync(`${root}/${p}`, "utf8")));
  const intent = (contract.intents ?? [])[0].id;
  let captured;
  const adapter = { id: "recorder", async generate(request) { captured = request; throw new gen.AdapterOutputError("recorder", "recorded; no model"); } };
  try { await gen.runPipeline({ contract, intent, prompt: "A synthetic request used only to measure the schema.", adapter, maxRepairs: 0, emitProfile: profile, onEvent() {} }); } catch { /* the recorder ends the run */ }
  const a = analyse(captured.jsonSchema);
  console.log(`== ${name} (intent ${intent})`);
  console.log("   " + JSON.stringify({ ...a, propertiesPerScope: a.propertiesPerScope }));
  for (const [label, ok] of verdict(a)) console.log(`   ${ok ? "within" : "OUTSIDE"}  ${label}`);
}
