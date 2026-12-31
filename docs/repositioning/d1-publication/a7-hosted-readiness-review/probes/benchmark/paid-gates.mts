/**
 * What stands between `--paid` with every local condition met and a request that could spend: the pilot's own answers.
 * The harness's main() is given a FAKE fetch (nothing leaves this process) that plays the pilot Worker in each state.
 * The "authorization" and "token" are this probe's own, synthetic, and authorize nothing.
 *   tsx paid-gates.mts <worktree> <scratch dir>
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [WT, SCRATCH] = process.argv.slice(2) as [string, string];
const { main } = await import(join(WT, "packages/block-bench/live/benchmark/cli.ts"));
const TOKEN = "probeHeader.probePayload.probeSignature";
const auth = join(SCRATCH, "paid-gates-auth.json");
writeFileSync(auth, JSON.stringify({ stage: "b", ceilingUsd: 9, record: "SYNTHETIC probe of the review; not an authorization" }));
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
interface Seen { url: string; method: string; token: string | null; redirect: string | undefined; body?: string }
async function attempt(label: string, pilot: (seen: Seen) => Response | Promise<Response>, argv: string[] = [], expectSpendRequests = 0) {
  const root = join(SCRATCH, `paid-gates-${label.replace(/[^a-z0-9]+/gi, "-").slice(0, 40)}`);
  if (!argv.includes("--out")) rmSync(root, { recursive: true, force: true });
  const seen: Seen[] = [];
  const lines: string[] = [];
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const s: Seen = { url: String(url), method: init.method ?? "GET", token: new Headers(init.headers).get("cf-access-token"), redirect: init.redirect as string | undefined, ...(typeof init.body === "string" ? { body: init.body } : {}) };
    seen.push(s);
    return pilot(s);
  }) as typeof fetch;
  let code: number | string;
  try {
    code = await main(["--stage", "b", "--arm", "H1", "--paid", "--authorization", auth, ...(argv.includes("--out") ? [] : ["--out", root]), ...argv], { env: { PILOT_ACCESS_TOKEN: TOKEN }, fetchImpl, log: (l: string) => lines.push(l), sleep: async () => undefined, spacingMs: 0 });
  } catch (error) {
    code = `threw: ${(error as Error).message.slice(0, 200)}`;
  }
  const proposes = seen.filter((s) => s.url.endsWith("/api/propose"));
  const out = argv.includes("--out") ? argv[argv.indexOf("--out") + 1]! : root;
  const files = existsSync(join(out, "stage-b")) ? readdirSync(join(out, "stage-b")) : [];
  const leaked = [...lines, ...files.map((f) => { try { return readFileSync(join(out, "stage-b", f), "utf8"); } catch { return ""; } })].some((t) => t.includes(TOKEN) || t.includes("probeSignature"));
  console.log(`\n### ${label}`);
  console.log(`  exit ${code}; requests seen by the fake pilot: ${seen.map((s) => `${s.method} ${new URL(s.url).host}${new URL(s.url).pathname}${s.token ? " +token" : ""} redirect=${s.redirect}`).join(" | ") || "none"}`);
  console.log(`  requests that could spend (/api/propose): ${proposes.length} (expected ${expectSpendRequests})${proposes.length !== expectSpendRequests ? "  <-- DIFFERS" : ""}; every one carried the token: ${proposes.every((s) => s.token === TOKEN)}`);
  for (const l of lines.filter((l) => /refused|Nothing|STOPPED|committed/.test(l)).slice(0, 4)) console.log(`  says: ${l.slice(0, 260)}`);
  console.log(`  files left in the stage's directory: ${files.join(", ") || "none"}; the token in any output or file: ${leaked}`);
  return { root: out, seen, lines };
}
const models = (hosted: unknown) => (s: Seen) => (s.url.endsWith("/api/models") ? (s.token ? json(200, { hosted }) : new Response("", { status: 302, headers: { location: "https://example.cloudflareaccess.com/login" } })) : json(500, {}));
const H1 = "anthropic/claude-haiku-5.5";
await attempt("the pilot answers 200 without a token (not restricted)", (s) => (s.url.endsWith("/api/models") ? json(200, { hosted: { available: true, model: H1 } }) : json(500, {})));
await attempt("the pilot cannot be reached", () => { throw new TypeError("fetch failed"); });
await attempt("Access redirects the token too (not admitted)", () => new Response("", { status: 302, headers: { location: "https://example.cloudflareaccess.com/login" } }));
await attempt("admitted, hosted off (switch off)", models({ available: false, error: "unavailable" }));
await attempt("admitted, no session open for the operator", models({ available: false, error: "no-session" }));
await attempt("admitted, a session open for another model (the baseline)", models({ available: true, model: "anthropic/claude-haiku-4.5" }));
await attempt("admitted, available is the string 'true'", models({ available: "true", model: H1 }));
// Open by /api/models, and then the Worker's own refusal of the first request that could spend: nothing was asked of a model.
const refusing = (status: number, error: string) => (s: Seen) => (s.url.endsWith("/api/models") ? models({ available: true, model: H1 })(s) : json(status, { error, message: `the pilot Worker says ${error}`, calls: [] }));
await attempt("open, then the Worker refuses: session-budget (403)", refusing(403, "session-budget"), [], 1);
await attempt("open, then the Worker refuses: paused (503)", refusing(503, "paused"), [], 1);
await attempt("open, then the Worker refuses: revoked (403)", refusing(403, "revoked"), [], 1);
await attempt("open, then the Worker refuses: unavailable (503, shut down)", refusing(503, "unavailable"), [], 1);
const limited = await attempt("open, then rate-limited (429) every time: waited out three times, then stops", refusing(429, "rate-limited"), [], 4);
{
  const dir = join(limited.root, "stage-b");
  const ledger = existsSync(join(dir, "requests.jsonl")) ? readFileSync(join(dir, "requests.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  const total = ledger.reduce((a: number, l: any) => a + (l.usd ?? 0) + (l.adjust ?? 0), 0);
  console.log(`  its ledger: ${ledger.length} lines, net ${total.toFixed(9)} USD; evidence lines: ${readFileSync(join(dir, "builds.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l).kind).join(", ")}`);
}
// A paid run pointed at a directory that holds a synthetic run, and the reverse.
const stub = join(SCRATCH, "paid-gates-stubdir");
rmSync(stub, { recursive: true, force: true });
mkdirSync(stub, { recursive: true });
execFileSync("node", ["--import", "tsx", "live/benchmark/cli.ts", "--stage", "b", "--stub", "--arm", "H0", "--repetitions", "1", "--out", stub], { cwd: join(WT, "packages/block-bench"), stdio: "pipe" });
await attempt("a paid run into a directory that holds a synthetic run", refusing(403, "no-session"), ["--repetitions", "1", "--out", stub], 0);
