// F2-T3 probe: the pinned dspack-gen 0.5.0's own pipeline, over emitter 0.7.0 (as installed) and over 0.10.0.
// usage: node probe.mjs <dir with node_modules> <contract.json> <profile.json> <label>
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const [dir, contractPath, profilePath, label] = process.argv.slice(2);
const require = createRequire(pathToFileURL(`${dir}/x.js`));
const gen = await import(pathToFileURL(`${dir}/node_modules/@aestheticfunction/dspack-gen/dist/browser.js`).href).catch(async () => import(pathToFileURL(`${dir}/node_modules/@aestheticfunction/dspack-gen/dist/index.js`).href));
const emitPkg = JSON.parse(readFileSync(`${dir}/node_modules/@aestheticfunction/dspack-emit/package.json`, "utf8"));
const genPkg = JSON.parse(readFileSync(`${dir}/node_modules/@aestheticfunction/dspack-gen/package.json`, "utf8"));
const contract = JSON.parse(readFileSync(contractPath, "utf8"));
const profile = JSON.parse(readFileSync(profilePath, "utf8"));
console.log(`# ${label}: dspack-gen ${genPkg.version} over dspack-emit ${emitPkg.version}`);
const sha = (v) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
for (const e of contract.examples) {
  try {
    const result = await gen.runPipeline({ contract, intent: e.intent, prompt: e.prompt ?? "probe", adapter: new gen.ScriptedAdapter([{ output: e.surface }]), maxRepairs: 0, emitProfile: profile, now: () => new Date(0) });
    const r = result.report;
    const gates = (r.emitted?.validations ?? []).flatMap((v) => v.gates.map((g) => `${v.a2uiVersion}:${g.gate}:${g.pass ? "P" : "F"}`));
    console.log(e.id.padEnd(38), r.outcome.padEnd(12), `exit=${result.exitCode}`, `gates=${gates.filter((g) => g.endsWith("F")).length ? gates.join(",") : `${gates.length} pass`}`, `result=${sha(result).slice(0, 16)}`, `messages=${sha(result.messages ?? result.emitted ?? r.emitted ?? null).slice(0, 16)}`);
  } catch (error) {
    console.log(e.id.padEnd(38), "THROWN", error.constructor.name, String(error.message).slice(0, 150));
  }
}
