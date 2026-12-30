// The public Worker before and after the merge, given the same requests with a stub in the model's place. No network, no model.
// Usage: node public-worker.mjs <before's apps/composer/worker/index.mjs> <after's>
import { pathToFileURL } from "node:url";
const workers = await Promise.all(process.argv.slice(2, 4).map((p) => import(pathToFileURL(p)).then((m) => m.default)));
let sent;
const answers = {
  good: () => ({ choices: [{ message: { content: '{"a":1}' } }], usage: { prompt_tokens: 10, completion_tokens: 5 }, model: "m" }),
  prose: () => ({ choices: [{ message: { content: "no json here" } }], usage: { prompt_tokens: 10, completion_tokens: 5 }, model: "m" }),
  busy: () => { throw new Error("429 rate limited"); }, broken: () => { throw new Error("boom"); }, empty: () => ({}),
};
const env = (mode, extra) => ({ AI: { run: async (...a) => (sent.push(JSON.stringify(a)), answers[mode]()) }, ASSETS: { fetch: async () => new Response("asset") }, PROPOSE_RATE_LIMIT: { limit: async () => ({ success: true }) }, BETA_OPERATOR_LOG: "off", ...extra });
const ok = JSON.stringify({ system: "s", messages: [{ role: "user", content: "u" }], jsonSchema: { type: "object" } }), H = { "content-type": "application/json" };
const post = (body, headers = H) => () => new Request("https://x.example/api/propose", { method: "POST", headers, body });
const cases = { "GET /api/models": () => new Request("https://x.example/api/models"), "GET /api/propose": () => new Request("https://x.example/api/propose"), "GET /api/other": () => new Request("https://x.example/api/other"), "GET /": () => new Request("https://x.example/"),
  valid: post(ok), "one call": post(ok.replace(/}$/, ',"maxCalls":1}')), "three calls": post(ok.replace(/}$/, ',"maxCalls":3}')), "not JSON": post("{"), "wrong shape": post("{}"), "wrong type": post(ok, { "content-type": "text/plain" }), "too large": post(JSON.stringify({ system: "x".repeat(3e6) })), "cross-site": post(ok, { ...H, "sec-fetch-site": "cross-site", origin: "https://evil.example" }) };
const switches = { off: { HOSTED_AI: "off" }, absent: {}, "ON": { HOSTED_AI: "ON" }, on: { HOSTED_AI: "on" }, "on, limited": { HOSTED_AI: "on", PROPOSE_RATE_LIMIT: { limit: async () => ({ success: false }) } } };
let n = 0, same = 0, calls = {}; const seen = {};
for (const [s, extra] of Object.entries(switches)) for (const mode of Object.keys(answers)) for (const [c, make] of Object.entries(cases)) {
  const got = [];
  for (const w of workers) { sent = []; const r = await w.fetch(make(), env(mode, extra), { waitUntil() {} }); got.push(JSON.stringify([r.status, [...r.headers].sort(), (await r.text()).replace(/"durationMs":\d+/g, '"durationMs":0'), sent])); calls[s] = (calls[s] ?? 0) + sent.length; (seen[s] ??= new Set()).add(r.status); }
  n++; got[0] === got[1] ? same++ : console.log("DIFFERENT", s, mode, c, "\n ", got[0].slice(0, 600), "\n ", got[1].slice(0, 600));
}
console.log(`${n} requests to each; the same status, headers, body and calls to the stub: ${same}`);
for (const s in seen) console.log(`  HOSTED_AI ${s}: statuses ${[...seen[s]].sort().join(", ")}; calls to the stub, both together: ${calls[s]}`);
process.exit(n === same ? 0 : 1);
