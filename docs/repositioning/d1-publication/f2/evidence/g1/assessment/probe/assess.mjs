// F2-G1 compatibility probe. Deterministic: scripted outputs only, no network, no model.
// usage: node assess.mjs <install dir> <contract.json> <profile.json> <out.json>
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
const [dir, contractPath, profilePath, outPath] = process.argv.slice(2);
const base = `${dir}/node_modules/@aestheticfunction`;
const gen = await import(pathToFileURL(`${base}/dspack-gen/dist/index.js`).href);
const browser = await import(pathToFileURL(`${base}/dspack-gen/dist/browser.js`).href);
const ver = (p) => JSON.parse(readFileSync(`${base}/${p}/package.json`, "utf8")).version;
const contract = JSON.parse(readFileSync(contractPath, "utf8"));
const profile = JSON.parse(readFileSync(profilePath, "utf8"));
const sortKeys = (v) => Array.isArray(v) ? v.map(sortKeys) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v;
const sha = (v) => createHash("sha256").update(typeof v === "string" ? v : JSON.stringify(v)).digest("hex");
const clone = (v) => JSON.parse(JSON.stringify(v ?? null));

/** An adapter that records exactly what the pipeline hands a model, and answers from a script. */
const recorder = (outputs) => {
  const requests = [];
  let i = 0;
  return { requests, adapter: { id: "probe:scripted", async generate(request) {
    requests.push(clone(request));
    const o = outputs[Math.min(i++, outputs.length - 1)];
    if (o && o.__throw) throw new gen.AdapterOutputError("probe:scripted", o.__throw, "raw");
    return { json: clone(o), raw: JSON.stringify(o), model: "probe-model" };
  } } };
};
const run = async (label, options, outputs) => {
  const { requests, adapter } = recorder(outputs);
  const events = [];
  let result, thrown;
  try {
    result = await browser.runPipeline({ contract, adapter, emitProfile: profile, now: () => new Date(0), onEvent: (e) => events.push(clone(e)), ...options });
  } catch (error) { thrown = `${error.constructor.name}: ${String(error.message)}`; }
  const requestBodies = requests.map((r) => JSON.stringify(r));
  return {
    label, thrown: thrown ?? null,
    exitCode: result?.exitCode ?? null,
    outcome: result?.report?.outcome ?? null,
    requests: requests.map((r, n) => ({ bytes: Buffer.byteLength(requestBodies[n]), sha: sha(requestBodies[n]), systemSha: sha(r.system), systemBytes: Buffer.byteLength(r.system), schemaSha: sha(r.jsonSchema), schemaBytes: Buffer.byteLength(JSON.stringify(r.jsonSchema)), messages: r.messages.map((m) => ({ role: m.role, bytes: Buffer.byteLength(m.content), sha: sha(m.content) })), params: r.params ?? null })),
    eventTypes: events.map((e) => e.type),
    attempts: events.filter((e) => e.type === "attempt").map((e) => ({ index: e.index, gates: e.gates, findings: e.findings })),
    repairs: events.filter((e) => e.type === "repair").map((e) => ({ index: e.index, message: e.message })),
    emitted: events.filter((e) => e.type === "emitted").map((e) => ({ validations: e.validations, warnings: e.warnings })),
    report: result?.report ?? null,
    reportSha: result ? sha(sortKeys(result.report)) : null,
    surfaceMessages: result?.surfaceMessages ?? null,
    surfaceMessagesSha: result?.surfaceMessages ? sha(result.surfaceMessages) : null,
    surfaceSha: result?.surface ? sha(result.surface) : null,
  };
};

const out = { versions: { gen: ver("dspack-gen"), emit: ver("dspack-emit") }, contract: contract.name ?? contractPath, lint: {}, context: {}, runs: [] };

// 1. Lint, directly: findings, severities and verdicts for every packaged example.
for (const e of contract.examples) { const report = gen.lintSurface(e.surface, contract); out.lint[e.id] = { report: clone(report), text: gen.renderText(report) }; }
// 2. Compiled context, generation schema and rendered prompt per intent.
for (const intent of [...new Set(contract.examples.map((e) => e.intent))]) {
  const ctx = gen.compileContext(contract, intent);
  const text = JSON.stringify(ctx);
  const schema = gen.buildGenerationSchema(contract);
  out.context[intent] = { contextSha: sha(sortKeys(clone(ctx))), textSha: sha(text), textBytes: Buffer.byteLength(text), schemaSha: sha(schema), schemaBytes: Buffer.byteLength(JSON.stringify(schema)), rules: gen.applicableRules(contract, intent).map((r) => r.id ?? r.rule?.id ?? null) };
}
out.contractDigest = typeof gen.contractDigest === "function" ? await gen.contractDigest(contract) : null;

const BAD = { component: "not-a-real-component", id: "bad" };
for (const e of contract.examples) {
  const prompt = e.prompt ?? `probe ${e.id}`;
  // 3. Fresh generation, as Composer calls it (default versions, two repairs).
  out.runs.push(await run(`fresh ${e.id}`, { intent: e.intent, prompt, maxRepairs: 2 }, [e.surface]));
  // 4. Each protocol version alone, and (generator >= 0.7) messages emitted at 1.0.
  out.runs.push(await run(`v0.9.1-only ${e.id}`, { intent: e.intent, prompt, maxRepairs: 0, a2uiVersions: ["0.9.1"] }, [e.surface]));
  out.runs.push(await run(`v1.0-only ${e.id}`, { intent: e.intent, prompt, maxRepairs: 0, a2uiVersions: ["1.0"] }, [e.surface]));
  out.runs.push(await run(`messages-1.0 ${e.id}`, { intent: e.intent, prompt, maxRepairs: 0, a2uiMessageVersion: "1.0" }, [e.surface]));
  // 5. Conversational refinement: the prior turn seeded, a complete surface asked for again.
  out.runs.push(await run(`refine ${e.id}`, { intent: e.intent, prompt: "Make the wording shorter.", maxRepairs: 2, conversation: [{ role: "user", content: prompt }, { role: "assistant", content: JSON.stringify(e.surface) }] }, [e.surface]));
  // 6. Repair: one bad answer then the good one; and the budget exhausted.
  out.runs.push(await run(`repair-then-pass ${e.id}`, { intent: e.intent, prompt, maxRepairs: 2 }, [BAD, e.surface]));
  out.runs.push(await run(`repair-exhausted ${e.id}`, { intent: e.intent, prompt, maxRepairs: 2 }, [BAD]));
  out.runs.push(await run(`no-repair-budget ${e.id}`, { intent: e.intent, prompt, maxRepairs: 0 }, [BAD]));
}
// 7. Adapter failure and a non-JSON-shaped answer.
const first = contract.examples[0];
out.runs.push(await run("adapter-failure", { intent: first.intent, prompt: "probe", maxRepairs: 2 }, [{ __throw: "model refused" }]));
out.runs.push(await run("not-a-surface", { intent: first.intent, prompt: "probe", maxRepairs: 1 }, ["just a string", 42]));
writeFileSync(outPath, JSON.stringify(sortKeys(out), null, 1));
const outcomes = {}; for (const r of out.runs) { const k = `${r.label.split(" ")[0]}:${r.thrown ? "THROWN" : r.outcome}`; outcomes[k] = (outcomes[k] ?? 0) + 1; }
console.log(`${outPath.split("/").pop()}: gen ${out.versions.gen} emit ${out.versions.emit}`, JSON.stringify(outcomes));
