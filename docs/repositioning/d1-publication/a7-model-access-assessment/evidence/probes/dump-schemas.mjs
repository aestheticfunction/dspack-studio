// Writes the generation schema the pipeline builds for each design system, and a 200k-token BPE vocabulary
// already present in the repository's dependencies, to files for the grammar probe. No network, no model.
// Usage: node dump-schemas.mjs <repo root> <out dir>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const [root, out] = process.argv.slice(2);
const gen = await import(pathToFileURL(`${root}/apps/agent/node_modules/@aestheticfunction/dspack-gen/dist/index.js`).href);
const emit = await import(pathToFileURL(`${root}/apps/agent/node_modules/@aestheticfunction/dspack-emit/dist/index.js`).href);
const systems = {
  astryx: ["apps/composer/astryx-project/astryx.dspack.json", "apps/composer/astryx-project/astryx.profile.json"],
  shadcn: ["apps/composer/shadcn-v3-project/shadcn-ui.dspack.json", "apps/composer/shadcn-v3-project/shadcn-v3.profile.json"],
};
for (const [name, [c, p]] of Object.entries(systems)) {
  const contract = JSON.parse(readFileSync(`${root}/${c}`, "utf8"));
  const profile = emit.loadProfile(JSON.parse(readFileSync(`${root}/${p}`, "utf8")));
  let captured;
  const adapter = { id: "recorder", async generate(r) { captured = r; throw new gen.AdapterOutputError("recorder", "recorded; no model"); } };
  try { await gen.runPipeline({ contract, intent: contract.intents[0].id, prompt: "A synthetic request used only to obtain the schema.", adapter, maxRepairs: 0, emitProfile: profile, onEvent() {} }); } catch { /* the recorder ends the run */ }
  writeFileSync(`${out}/${name}.schema.json`, JSON.stringify(captured.jsonSchema));
  console.log(name, "schema bytes", Buffer.byteLength(JSON.stringify(captured.jsonSchema)));
}
// vocabulary: js-tiktoken o200k_base, token bytes as hex, one per line in rank order
const require = createRequire(`${root}/packages/block-bench/package.json`);
const { getEncoding } = require("js-tiktoken");
const enc = getEncoding("o200k_base");
const lines = [];
for (let id = 0; id < 201000; id++) {
  let bytes;
  try { bytes = enc.textMap ? enc.textMap.get(id) : undefined; } catch { bytes = undefined; }
  if (!bytes) continue;
  lines.push(Buffer.from(bytes).toString("hex"));
}
writeFileSync(`${out}/vocab-o200k.hex`, lines.join("\n"));
console.log("vocabulary tokens", lines.length);
