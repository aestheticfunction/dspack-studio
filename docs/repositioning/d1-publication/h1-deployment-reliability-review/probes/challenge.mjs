// Reviewer's own adversarial inputs to checkPilotHostname (candidate a9c5c57a), with a fetch stub independent of the
// candidate's stand-in. Each case: EXPECT refuse|pass, and what the check did.
const CAND = process.argv[2];
const { checkPilotHostname } = await import(`${CAND}/apps/composer/scripts/check-pilot-deploy.mjs`);
const H = "pilot.aesthetic-function.com", S = "dspack-studio-composer-pilot";
const rec = (o = {}) => ({ id: "d1", zone_id: "z", zone_name: "aesthetic-function.com", hostname: H, service: S, environment: "production", cert_id: "c", previews_enabled: false, enabled: true, ...o });
const list = (r, info) => ({ success: true, errors: null, messages: null, result: r, result_info: info ?? { page: 1, per_page: r.length, count: r.length, total_count: r.length } });
const obj = (r) => ({ success: true, errors: [], messages: [], result: r });
const good = { holders: list([rec()]), own: list([rec()]), routes: obj([]), sub: obj({ enabled: false, previews_enabled: false }) };
const seen = [];
const stub = (w) => async (url, init = {}) => {
  seen.push([init.method ?? "GET", url]);
  const u = new URL(url); const k = u.pathname.endsWith("/routes") ? "routes" : u.pathname.endsWith("/subdomain") ? "sub" : u.searchParams.has("hostname") ? "holders" : "own";
  const a = w[k]; if (typeof a === "function") return a(u);
  const [status, body] = Array.isArray(a) && typeof a[0] === "number" ? a : [200, a];
  return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
};
const cases = [
  ["baseline: exactly as connected", "pass", {}],
  // wrong ownership
  ["hostname held by another Worker", "refuse", { holders: list([rec({ service: "dspack-studio-composer" })]) }],
  ["hostname held by this Worker AND another (two records)", "refuse", { holders: list([rec(), rec({ id: "d2", service: "other" })]) }],
  ["hostname record duplicated for this Worker", "refuse", { holders: list([rec(), rec({ id: "d2" })]) }],
  ["service name differs only by case", "refuse", { holders: list([rec({ service: S.toUpperCase() })]) }],
  ["service is null", "refuse", { holders: list([rec({ service: null })]) }],
  ["environment missing", "refuse", { holders: list([rec({ environment: undefined })]) }],
  // extra hostnames
  ["Worker has a second hostname", "refuse", { own: list([rec(), rec({ id: "d2", hostname: "x.aesthetic-function.com" })]) }],
  ["Worker has a second hostname on another environment", "refuse", { own: list([rec(), rec({ id: "d2", hostname: "x.aesthetic-function.com", environment: "staging" })]) }],
  ["51 hostnames, first page of 50 shown", "refuse", { own: list(Array.from({ length: 50 }, () => rec()), { page: 1, per_page: 50, count: 50, total_count: 51 }) }],
  ["a wildcard-looking hostname record", "refuse", { own: list([rec(), rec({ id: "d2", hostname: "*.aesthetic-function.com" })]) }],
  // previews
  ["previews on the hostname: true", "refuse", { holders: list([rec({ previews_enabled: true })]) }],
  ["previews on the hostname: 'false' as a string", "refuse", { holders: list([rec({ previews_enabled: "false" })]) }],
  ["previews on the hostname: null", "refuse", { holders: list([rec({ previews_enabled: null })]) }],
  ["enabled: 1 instead of true", "refuse", { holders: list([rec({ enabled: 1 })]) }],
  ["workers.dev previews: null", "refuse", { sub: obj({ enabled: false, previews_enabled: null }) }],
  ["workers.dev enabled: 'false' string", "refuse", { sub: obj({ enabled: "false", previews_enabled: false }) }],
  ["subdomain answer is an array", "refuse", { sub: obj([]) }],
  ["subdomain result null", "refuse", { sub: obj(null) }],
  // malformed
  ["holders: result is an object, not a list", "refuse", { holders: { ...list([]), result: rec() } }],
  ["holders: list holds a null", "refuse", { holders: list([null]) }],
  ["holders: total_count is the string '1'", "refuse", { holders: list([rec()], { total_count: "1" }) }],
  ["holders: success is the string 'true'", "refuse", { holders: { ...list([rec()]), success: "true" } }],
  ["holders: success missing", "refuse", { holders: { result: [rec()], result_info: { total_count: 1 } } }],
  ["holders: body is JSON null", "refuse", { holders: [200, "null"] }],
  ["holders: body is empty", "refuse", { holders: [200, ""] }],
  ["holders: HTML with 200", "refuse", { holders: [200, "<html>challenge</html>"] }],
  ["routes: result is an object keyed by id", "refuse", { routes: obj({ r1: { pattern: "x/*" } }) }],
  ["routes: one route", "refuse", { routes: obj([{ id: "r", pattern: `${H}/*` }]) }],
  ["routes: list holds a null", "refuse", { routes: obj([null]) }],
  ["204 with no body", "refuse", { own: [204, ""] }].map((x, i) => (i === 2 ? { own: () => new Response(null, { status: 204 }) } : x)),
  // permissions
  ["401 on everything", "refuse", Object.fromEntries(["holders", "own", "routes", "sub"].map((k) => [k, [401, { success: false, errors: [{ code: 10000, message: "Authentication error" }] }]]))],
  ["403 on the account-wide hostname read only (the pilot token's unknown)", "refuse", { holders: [403, { success: false, errors: [{ code: 10000 }], result: null }] }],
  ["403 on subdomain only", "refuse", { sub: [403, { success: false }] }],
  ["403 with a perfectly right body", "refuse", { holders: [403, list([rec()])] }],
  ["redirect 302", "refuse", { holders: [302, ""] }],
  ["read throws (network)", "refuse", { routes: () => { throw new TypeError("fetch failed"); } }],
  // cross-consistency (reviewer's probe)
  ["PROBE: holders say this Worker has it, but the per-Worker list answers EMPTY", "refuse", { own: list([]) }],
  ["PROBE: per-Worker list answers empty AND Worker truly has another hostname (filter matched nothing)", "refuse", { own: list([]) }],
];
let wrong = 0;
for (const [name, expect, change] of cases) {
  let got, detail;
  try { const r = await checkPilotHostname("before", { fetchImpl: stub({ ...good, ...change }), token: "tok-SECRET", accountId: "ACCOUNTID" }); got = r.problems.length ? "refuse" : "pass"; detail = r.problems.join(" | ");
    if (/tok-SECRET|ACCOUNTID/.test(detail + r.facts.join())) detail += "  <<< LEAK"; } catch (e) { got = "refuse"; detail = "threw: " + e.message; }
  if (got !== expect) wrong += 1;
  console.log(`${got === expect ? "as expected" : "UNEXPECTED "}  ${expect.padEnd(6)} -> ${got.padEnd(6)}  ${name}${detail ? "\n               " + detail.slice(0, 230) : ""}`);
}
console.log(`\n${cases.length} cases, ${cases.length - wrong} as expected, ${wrong} not`);
console.log("methods used:", [...new Set(seen.map(([m]) => m))].join(","), "| distinct URLs:", [...new Set(seen.map(([, u]) => u.replace(/accounts\/[^/]+/, "accounts/…")))].join("\n   "));
