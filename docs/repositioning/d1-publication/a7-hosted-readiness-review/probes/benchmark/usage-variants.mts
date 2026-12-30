/**
 * What one reply that does not prove its cost does to the run and to the money counted: H1, one repetition, on the
 * harness's stub, with the reply to the second request (S1's generation) changed. Nothing leaves this process.
 *   tsx usage-variants.mts <worktree> <scratch dir>
 */
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
const [WT, SCRATCH] = process.argv.slice(2) as [string, string];
const live = (p: string) => import(join(WT, "packages/block-bench/live", p));
const { runArm, readEvidence, stageDir } = await live("benchmark/run.ts");
const { stubWorker } = await live("benchmark/stub.ts");
const { loadReference } = await live("references.ts");
const { ARMS } = await live("benchmark/plan.ts");
const reference = await loadReference("shadcn-v3");
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
type Fault = (res: Response) => Promise<Response> | Response;
const edit = (change: (b: any) => void): Fault => async (res) => { const b = await res.json(); change(b); return json(res.status, b); };
async function variant(label: string, fault: Fault | "throw", times = 1) {
  const root = join(SCRATCH, `usage-${label.replace(/[^a-z0-9]+/gi, "-").slice(0, 48)}`);
  rmSync(root, { recursive: true, force: true });
  const dir = stageDir(root, "b");
  const run = async (faulty: boolean) => {
    const base = stubWorker({ reference, model: ARMS.H1.model });
    let n = 0; let left = times;
    const f = (async (url: string, init: RequestInit) => {
      n++;
      if (!faulty || n < 2 || left <= 0) return base(url, init);
      left--;
      if (fault === "throw") throw new TypeError("fetch failed (probe)");
      // A reply made up whole (a refusal) is given without asking the stub, whose script counts how often it was asked.
      return fault.length === 0 ? (fault as () => Response)() : fault(await base(url, init));
    }) as typeof fetch;
    const r = await runArm({ stage: "b", arm: "H1", root, repetitions: 1, baseUrl: "https://stub.invalid", fetchImpl: f, synthetic: true, spacingMs: 0, sleep: async () => undefined, log: () => undefined, reference });
    return { r, n };
  };
  const first = await run(true);
  const ledger = readFileSync(join(dir, "requests.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const id = ledger.filter((l: any) => l.usd !== undefined)[1]?.request;
  const mine = ledger.filter((l: any) => l.request === id);
  const reserved = mine.find((l: any) => l.usd !== undefined)?.usd;
  const net = mine.reduce((a: number, l: any) => a + (l.usd ?? 0) + (l.adjust ?? 0), 0);
  const s1 = readEvidence(dir).filter((l: any) => l.build === "H1/1/S1" && l.kind === "build")[0];
  console.log(`\n### ${label}`);
  console.log(`  ${first.r.stopped ? `STOPPED (${first.r.stopped.reason})` : "did not stop"}; fetches ${first.n}; the request: reserved ${reserved?.toFixed(6)}, counted in the end ${net.toFixed(6)} USD${net + 1e-12 < reserved && first.r.stopped ? "  (less than its reservation)" : ""}; ledger says: ${mine.filter((l: any) => l.reason).map((l: any) => l.reason).join(" / ").slice(0, 160)}`);
  console.log(`  H1/1/S1: ${s1 ? `${s1.outcome}, valid ${s1.valid}, usd ${s1.usd.toFixed(6)}${s1.stop ? `, stop ${s1.stop}` : ""}` : "no build line"}`);
  if (first.r.stopped) {
    const again = await run(false);
    const started = readEvidence(dir).filter((l: any) => l.kind === "started" && l.build === "H1/1/S1").length;
    console.log(`  going on with the plain stub: ${again.r.stopped ? "stopped again" : "finished"}; H1/1/S1 started ${started} time(s) in all; its line is unchanged: ${JSON.stringify(readEvidence(dir).filter((l: any) => l.build === "H1/1/S1" && l.kind === "build").map((l: any) => [l.outcome, l.usd]))}`);
  }
}
await variant("control: the reply unchanged", (r) => r);
await variant("no reply at all (the fetch fails)", "throw");
await variant("the total disagrees with the calls (usage.inputTokens doubled)", edit((b) => { b.usage.inputTokens *= 2; }));
await variant("token counts as strings", edit((b) => { for (const c of b.calls) { c.inputTokens = String(c.inputTokens); c.outputTokens = String(c.outputTokens); } }));
await variant("output tokens past the model's max_tokens (20,000)", edit((b) => { b.calls[0].outputTokens = 20000; b.usage.outputTokens = 20000; }));
await variant("input tokens past the request's bound (x100)", edit((b) => { b.calls[0].inputTokens *= 100; b.usage.inputTokens = b.calls[0].inputTokens; }));
await variant("zero tokens reported", edit((b) => { b.calls[0].inputTokens = 0; b.calls[0].outputTokens = 0; b.usage = { inputTokens: 0, outputTokens: 0 }; }));
await variant("a second spelling says more (input_tokens 900000 beside inputTokens)", edit((b) => { b.calls[0].input_tokens = 900000; }));
await variant("three calls listed for a request of at most two", edit((b) => { b.calls = [b.calls[0], b.calls[0], b.calls[0]]; b.usage.inputTokens *= 3; b.usage.outputTokens *= 3; }));
await variant("200 with calls: []", edit((b) => { b.calls = []; }));
await variant("200 with no calls array", edit((b) => { delete b.calls; }));
await variant("no model named on the call or the reply", edit((b) => { delete b.model; for (const c of b.calls) delete c.model; }));
await variant("502 from something that is not the Worker (HTML)", () => new Response("<html>bad gateway</html>", { status: 502, headers: { "content-type": "text/html" } }));
await variant("429 from something that is not the Worker (HTML)", () => new Response("<html>too many</html>", { status: 429, headers: { "content-type": "text/html" } }));
await variant("the Worker's own 429 rate-limited, once (calls: [])", () => json(429, { error: "rate-limited", message: "wait", calls: [] }));
await variant("the Worker's own 429 rate-limited, but reporting usage", () => json(429, { error: "rate-limited", message: "wait", calls: [], usage: { inputTokens: 5, outputTokens: 5 } }));
await variant("the gateway busy (503 busy, one call with no usage): held by the pilot Worker, so not free here", () => json(503, { error: "busy", message: "busy", usage: {}, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 3 }] }));
await variant("the Worker's 502: the provider failed, the call itemized with no usage", () => json(502, { error: "provider-unavailable", cause: "provider", message: "x", usage: {}, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 3 }] }));
await variant("the Worker's 503 paused (calls: [])", () => json(503, { error: "paused", message: "paused", calls: [] }));
