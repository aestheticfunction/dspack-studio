/**
 * Independent probes of the benchmark harness (PR #207, fd2e5dc7), on its own synthetic stub with one fault added to it.
 * Nothing here reaches a network: the fetch given to the harness is the stub's, wrapped.
 *
 *   tsx behaviour.mts <worktree> <scratch dir> <scenario>
 *
 * Scenarios: unanswered | no-usage | other-model | s5-built | ceiling | ceiling-mid | baseline-fault | killed-child | killed-resume | missing-arm
 * Each runs stage B (shadcn/ui, H0 and H1, five repetitions) and prints what the evidence and the summary say.
 */
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const [WT, SCRATCH, SCENARIO] = process.argv.slice(2) as [string, string, string];
const live = (p: string) => import(join(WT, "packages/block-bench/live", p));
const { runArm, readEvidence, readManifest, stageDir } = await live("benchmark/run.ts");
const { stubWorker } = await live("benchmark/stub.ts");
const { summarize, renderSummary, forRecord } = await live("benchmark/summary.ts");
const { loadReference } = await live("references.ts");
const { ARMS } = await live("benchmark/plan.ts");

const reference = await loadReference("shadcn-v3");
const root = join(SCRATCH, `scenario-${SCENARIO.replace("-child", "").replace("-resume", "")}`);
const dir = stageDir(root, "b");
const say = (s: string) => console.log(s);
type Wrap = (base: typeof fetch, state: { n: number }) => typeof fetch;

async function arm(id: "H0" | "H1", wrap?: Wrap, extra: Record<string, unknown> = {}) {
  const base = stubWorker({ reference, model: ARMS[id].model });
  const state = { n: 0 };
  const lines: string[] = [];
  const result = await runArm({ stage: "b", arm: id, root, repetitions: 5, baseUrl: "https://stub.invalid", fetchImpl: wrap ? wrap(base, state) : base, synthetic: true, spacingMs: 0, sleep: async () => undefined, log: (l: string) => lines.push(l), reference, ...extra });
  const stop = lines.filter((l) => /STOPPED|nothing is sent/.test(l));
  say(`  runArm ${id}: ran ${result.ran.length} builds, requests so far ${result.requests}, committed ${result.usd.toFixed(4)} USD${result.stopped ? `, STOPPED (${result.stopped.reason}): ${result.stopped.message.slice(0, 200)}` : ""}; fetches this invocation ${state.n}`);
  for (const l of stop) say(`    log: ${l.slice(0, 240)}`);
  return { result, state };
}
/** The nth POST of this invocation gets the fault. */
const nth = (n: number, fault: (base: typeof fetch, url: string, init: RequestInit) => Promise<Response>): Wrap => (base, state) =>
  (async (url: string, init: RequestInit) => (++state.n === n ? fault(base, url, init) : base(url, init))) as typeof fetch;
const edit = (change: (body: any) => void) => async (base: typeof fetch, url: string, init: RequestInit) => {
  const res = await base(url, init);
  const body = await res.json();
  change(body);
  return new Response(JSON.stringify(body), { status: res.status, headers: { "content-type": "application/json" } });
};

function report(label: string) {
  const manifest = readManifest(dir)!;
  const lines = readEvidence(dir);
  const s = summarize("b", manifest, lines);
  say(`\n--- ${label}: the summary of the evidence as written (synthetic) ---`);
  say(`complete ${s.complete}`);
  for (const a of s.arms) {
    say(`  ${a.arm}: complete ${a.complete}, builds ${a.builds}, missing ${a.missing}, notReached ${a.notReached}, interrupted ${JSON.stringify(a.interrupted)}, stops ${JSON.stringify(a.stops)}`);
    say(`      calls made ${a.calls.made} answered ${a.calls.answered} parsed ${a.calls.parsed}; valid ${a.valid.of - a.valid.not} of ${a.valid.of} (${a.valid.rate}), with blocked of ${a.valid.withBlocked.of} (${a.valid.withBlocked.rate})`);
    say(`      S5 ${JSON.stringify(a.gap)}; usd spent ${a.usd.spent.toFixed(6)} measured ${a.usd.measured.toFixed(6)} unproven ${a.usd.unproven.toFixed(6)}; served ${JSON.stringify(a.served)}; interval ${a.usd.interval ? "yes" : "none"}`);
  }
  // The same evidence read as a paid run would be: in memory only, to see what the report would say and decide.
  const asPaid = lines.map((l: any) => ("synthetic" in l ? { ...l, synthetic: false } : l));
  const p = summarize("b", { ...manifest, synthetic: false }, asPaid);
  const text = renderSummary(p);
  say(`--- ${label}: THE SAME SYNTHETIC EVIDENCE read as if it were a paid run's (in memory; a probe, no result) ---`);
  say(`  heading: ${text.split("\n")[0]}`);
  for (const l of text.split("\n").filter((l: string) => /^\*\*(INCOMPLETE|Not decided)/.test(l))) say(`  ${l.slice(0, 300)}`);
  for (const d of forRecord(p).decisions) say(`  ${d.arm}: decided ${d.decided}${d.why ? ` (${d.why})` : ""}; ${d.rules.map((r: any) => `${r.rule}=${r.verdict}`).join(", ")}`);
  for (const d of forRecord(p).decisions) for (const r of d.rules.filter((r: any) => ["cost", "integrity", "valid", "gap"].includes(r.rule))) say(`      ${r.rule} found: ${r.found.slice(0, 260)}`);
  return { s, p, lines };
}
const evidenceOf = (build: string) => readEvidence(dir).filter((l: any) => l.build === build).map((l: any) => ({ kind: l.kind, outcome: l.outcome, valid: l.valid, stop: l.stop, usd: l.usd, nanos: l.nanos, calls: (l.record?.calls ?? l.calls)?.map((c: any) => ({ op: c.operation, source: c.source, outcome: c.outcome, model: c.model, in: c.inputTokens, out: c.outputTokens })) }));
const sentFor = (lines: any[], build: string) => lines.filter((l) => l.kind === "started" && l.build === build).length;

if (SCENARIO !== "killed-resume") rmSync(root, { recursive: true, force: true });

if (SCENARIO === "unanswered") {
  say("B-1: one call of H1 that nobody answers (the fetch fails: no reply at all)");
  await arm("H0");
  const { result } = await arm("H1", nth(30, async () => { throw new TypeError("fetch failed (probe)"); }));
  const cut = readEvidence(dir).filter((l: any) => l.kind === "stop").at(-1);
  say(`  stop line: ${JSON.stringify(cut).slice(0, 300)}`);
  say(`  the build it was in: ${JSON.stringify(evidenceOf(cut.build))}`);
  report("after the stop, before going on");
  say("\n  going on, with the plain stub (the same command again):");
  await arm("H1");
  const { lines } = report("after going on");
  say(`  times ${cut.build} was started in all: ${sentFor(lines, cut.build)} (1 = never sent again)`);
  say(`  its record now: ${JSON.stringify(evidenceOf(cut.build))}`);
  void result;
} else if (SCENARIO === "no-usage") {
  say("B-1: one call of H1 that is answered, with its model named, and no usage at all");
  await arm("H0");
  await arm("H1", nth(30, edit((b) => { delete b.usage; for (const c of b.calls ?? []) { delete c.inputTokens; delete c.outputTokens; } })));
  const cut = readEvidence(dir).filter((l: any) => l.kind === "stop").at(-1);
  say(`  stop line: ${JSON.stringify(cut).slice(0, 300)}`);
  say(`  the build it was in: ${JSON.stringify(evidenceOf(cut.build))}`);
  await arm("H1");
  const { lines } = report("after going on");
  say(`  times ${cut.build} was started in all: ${sentFor(lines, cut.build)}`);
} else if (SCENARIO === "other-model") {
  say("Integrity: one call of H1 answered by another model (Sonnet 5.6 named on the call)");
  await arm("H0");
  await arm("H1", nth(30, edit((b) => { b.model = "claude-sonnet-5-6"; for (const c of b.calls ?? []) c.model = "claude-sonnet-5-6"; })));
  const cut = readEvidence(dir).filter((l: any) => l.kind === "stop").at(-1);
  say(`  stop line: ${JSON.stringify(cut).slice(0, 300)}`);
  say(`  the build it was in: ${JSON.stringify(evidenceOf(cut.build))}`);
  await arm("H1");
  report("after going on");
} else if (SCENARIO === "s5-built") {
  say("B-3: H1's planner says the gap (S5) can be built, every repetition, so a screen is built for it all the same");
  await arm("H0");
  const always: Wrap = (base) => (async (url: string, init: RequestInit) => {
    const res = await base(url, init);
    const body = await res.json();
    if (body?.json?.missingCapability) {
      body.json = { ...body.json, feasible: true };
      delete body.json.missingCapability;
      body.raw = JSON.stringify(body.json);
    }
    return new Response(JSON.stringify(body), { status: res.status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  await arm("H1", always);
  const { lines } = report("whole stage");
  const s5 = lines.filter((l: any) => l.kind === "build" && l.arm === "H1" && l.task === "S5");
  say(`  H1's S5 builds: ${JSON.stringify(s5.map((l: any) => ({ build: l.build, outcome: l.outcome, valid: l.valid, usd: l.usd })))}`);
  const { sheetCases } = await live("benchmark/usefulness.ts");
  const { cases, codes } = await sheetCases(lines, reference);
  say(`  the blinded sheet would hold ${cases.length} screens; S5 among its key: ${Object.values(codes).filter((c: any) => c.task === "S5").length}`);
} else if (SCENARIO === "ceiling") {
  say("B-4: H1 under a ceiling too low to finish (0.02 USD), then again under the same, then under the stage's own");
  await arm("H0");
  await arm("H1", undefined, { capUsd: 0.02 });
  report("after the ceiling stopped H1");
  say("\n  the same command again, same ceiling:");
  await arm("H1", undefined, { capUsd: 0.02 });
  report("again under the same ceiling");
  say("\n  a ceiling above the stage's (9.01) is asked for:");
  await arm("H1", undefined, { capUsd: 9.01 }).catch((e) => say(`  refused: ${String(e.message).slice(0, 200)}`));
  say("\n  under the stage's own ceiling:");
  await arm("H1");
  report("under the stage's ceiling");
} else if (SCENARIO === "killed-child") {
  say("child: H0 whole, then H1 killed (SIGKILL) while its 30th request is out");
  await arm("H0");
  await arm("H1", nth(30, async () => { process.kill(process.pid, "SIGKILL"); return new Promise<Response>(() => undefined); }));
} else if (SCENARIO === "killed-resume") {
  say("after the kill: what is on disk, then the same command again");
  const before = readEvidence(dir);
  const last = before.at(-1) as any;
  say(`  last evidence line on disk: ${JSON.stringify({ kind: last.kind, build: last.build, nanos: last.nanos })}; run.lock present: ${existsSync(join(dir, "run.lock"))}`);
  const ledger = readFileSync(join(dir, "requests.jsonl"), "utf8").trim().split("\n").slice(-2);
  say(`  last ledger lines: ${ledger.map((l) => l.slice(0, 200)).join(" | ")}`);
  await arm("H1");
  const { lines } = report("after going on");
  say(`  the build that was open (${last.build}) now: ${JSON.stringify(evidenceOf(last.build))}`);
  say(`  times it was started in all: ${sentFor(lines, last.build)}`);
} else if (SCENARIO === "ceiling-mid") {
  say("B-4: H1 under a ceiling that admits a build's planning call and not its generation (what H0 spent + 0.10 USD): a build cut off at its ceiling AFTER spending");
  const { result: r0 } = await arm("H0");
  const cap = Math.round((r0.usd + 0.1) * 1e6) / 1e6;
  await arm("H1", undefined, { capUsd: cap });
  const cut = readEvidence(dir).filter((l: any) => l.kind === "stop").at(-1);
  say(`  the build it was in: ${JSON.stringify(evidenceOf(cut.build))}`);
  report("after the ceiling cut a build off");
  say("\n  the same command again, same ceiling (repeated until it sends nothing more or 12 times):");
  for (let i = 0; i < 12; i++) { const { result } = await arm("H1", undefined, { capUsd: cap }); if (!result.stopped) break; }
  const again = report("again under the same ceiling");
  say(`  times ${cut.build} was started in all: ${sentFor(again.lines, cut.build)}; builds cut off at the ceiling so far: ${again.s.arms[1].interrupted.length}`);
  say("\n  under the stage's own ceiling:");
  await arm("H1");
  const last = report("under the stage's ceiling");
  say(`  times ${cut.build} was started in all: ${sentFor(last.lines, cut.build)}; its record: ${JSON.stringify(evidenceOf(cut.build).filter((l: any) => l.kind === "build"))}`);
} else if (SCENARIO === "baseline-fault") {
  say("Integrity in the BASELINE: one call of H0 answered without usage, one answered by another model; H1 clean");
  await arm("H0", nth(30, edit((b) => { delete b.usage; for (const c of b.calls ?? []) { delete c.inputTokens; delete c.outputTokens; } })));
  await arm("H0", nth(30, edit((b) => { b.model = "claude-sonnet-5-6"; for (const c of b.calls ?? []) c.model = "claude-sonnet-5-6"; })));
  await arm("H0");
  await arm("H1");
  const { p } = report("whole stage");
  const text = renderSummary(p);
  for (const l of text.split("\n").filter((l: string) => /Served by|Cut off after|never proven|Stopped/.test(l))) say("  " + l.slice(0, 400));
} else if (SCENARIO === "missing-arm") {
  say("B-4: only H1 was run; the baseline has nothing");
  await arm("H1");
  report("H1 alone");
} else throw new Error(`no scenario ${SCENARIO}`);
