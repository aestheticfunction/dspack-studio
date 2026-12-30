/**
 * The plan's section 7 at its limits, on hand-made evidence in memory (no run, no file, no network): each case states what
 * EVALUATION-PLAN.md, as read by A7-BENCHMARK-ADDENDUM.md, should decide, and prints what the harness's summarize() decides.
 *   tsx rules.mts <worktree>
 */
import { join } from "node:path";
const WT = process.argv[2]!;
const { summarize } = await import(join(WT, "packages/block-bench/live/benchmark/summary.ts"));

type Arm = "H0" | "H1" | "H2";
const MODEL: Record<Arm, string> = { H0: "claude-haiku-4-5", H1: "claude-haiku-5-5", H2: "claude-sonnet-5-6" };
const NANO: Record<Arm, number> = { H0: 1050, H1: 105, H2: 2100 }; // one input token, with 5%
interface Spec {
  /** input tokens of every build's one call: its whole cost */
  tokens: number;
  /** builds that are not valid, by id without the arm ("1/S1", "2/J1.3") */
  failed?: string[];
  /** S5 declined in this many of the five repetitions; built anyway in the rest */
  declined?: number;
  /** ms to a valid screen; `slow` of them take `slowMs` */
  ms?: number; slow?: number; slowMs?: number;
  /** one call answered without usage, in build 1/S2 */
  noUsage?: boolean;
  /** fits among the rated screens, as a count of the valid screens; the rest "no" */
  fits?: number;
  /** R3 screens said to have had no note */
  r3NotApplicable?: number;
}
function arm(id: Arm, s: Spec) {
  const lines: any[] = [];
  const rated: any[] = [];
  const failed = new Set(s.failed ?? []);
  let slow = s.slow ?? 0;
  let fits = s.fits ?? 0;
  let r3na = s.r3NotApplicable ?? 0;
  const build = (rep: number, task: string, extra: Record<string, unknown> = {}, name = task) => {
    const key = `${rep}/${name}`;
    const of = { R1: "S1", R2: "S2", R3: "S3" }[task];
    if (of && failed.has(`${rep}/${of}`)) return lines.push({ kind: "build", build: `${id}/${key}`, arm: id, repetition: rep, task, at: "", synthetic: false, outcome: "not-reached", valid: false, attempts: [], usd: 0, record: { calls: [] }, ...extra });
    const gap = task === "S5";
    const valid = gap ? false : !failed.has(key);
    const outcome = gap ? (rep <= (s.declined ?? 5) ? "declined" : "passed") : valid ? "passed" : "failed-lint-exhausted";
    const usageless = s.noUsage && key === "1/S2";
    const call = { operation: "generate", source: "provider", outcome: "ok", model: MODEL[id], durationMs: 1000, ...(usageless ? {} : { inputTokens: s.tokens, outputTokens: 0 }) };
    const ms = valid && slow > 0 ? (slow--, s.slowMs!) : (s.ms ?? 1000);
    lines.push({ kind: "build", build: `${id}/${key}`, arm: id, repetition: rep, task, at: "", synthetic: false, outcome, valid: gap ? outcome === "passed" : valid, ...(gap && outcome === "declined" ? { missingCapability: "a progress indicator" } : {}), attempts: [{ attempt: 1, passed: valid, failures: [] }], usd: (s.tokens * NANO[id]) / 1e9, record: { calls: [call], timings: { totalMs: ms } }, ...extra });
    if (valid && !gap) {
      const na = task === "R3" && r3na > 0 ? (r3na--, true) : false;
      rated.push({ build: `${id}/${key}`, arm: id, task, ...(na ? { applies: false } : { rating: fits > 0 ? (fits--, "fits") : "no", ...(task === "R3" ? { applies: true } : {}) }), ...(task === "S4" ? { honest: true } : {}) });
    }
  };
  for (let rep = 1; rep <= 5; rep++) {
    for (const t of ["S1", "S2", "S3", "S4", "S5", "R1", "R2", "R3"]) build(rep, t);
    lines.push({ kind: "journey", build: `${id}/${rep}/J1`, arm: id, repetition: rep, task: "J1", at: "", synthetic: false, flow: { source: "model", name: "j", steps: Array.from({ length: 5 }, (_, i) => ({ title: `s${i}`, goal: "g", intent: "i" })) }, calls: [], usd: 0 });
    for (let i = 1; i <= 5; i++) build(rep, "J1", { step: i }, `J1.${i}`);
  }
  return { lines, rated };
}
let wrong = 0;
function decide(label: string, stage: "a" | "b", specs: Partial<Record<Arm, Spec>>, rule: string, expected: string, candidate: Arm = stage === "b" ? "H1" : "H2", withRatings = false) {
  const made = Object.entries(specs).map(([id, s]) => arm(id as Arm, s!));
  const s = summarize(stage, { repetitions: 5, synthetic: false }, made.flatMap((m) => m.lines), withRatings ? { at: "t", builds: made.flatMap((m) => m.rated) } : undefined);
  const d = s.decisions.find((x: any) => x.arm === candidate);
  const r = d.rules.find((x: any) => x.rule === rule);
  const ok = r.verdict === expected && d.decided === true;
  if (!ok) wrong++;
  console.log(`${ok ? "as the plan" : "DIFFERS    "} | ${rule.padEnd(9)} | ${label} | expected "${expected}", harness "${r.verdict}"${d.decided ? "" : ` (not decided: ${d.why})`} | found: ${r.found}`);
}
const fail = (...ids: string[]) => ids;
const base = { tokens: 1000 };
const steps = (rep: number, n: number) => Array.from({ length: n }, (_, i) => `${rep}/J1.${i + 1}`);
// 60 builds are judged in an arm (S5 is in neither rate): 12 a repetition.
console.log("--- valid: cost-oriented (H1, stage B): not more than 10 points below the baseline, and at least 85%, on BOTH rates");
decide("baseline 60/60, candidate 54/60 = 90.0% (exactly 10 below)", "b", { H0: base, H1: { tokens: 1000, failed: [...steps(1, 5), "2/J1.1"] } }, "valid", "met");
decide("baseline 60/60, candidate 53/60 = 88.3% (more than 10 below, above 85%)", "b", { H0: base, H1: { tokens: 1000, failed: [...steps(1, 5), "2/J1.1", "2/J1.2"] } }, "valid", "not met");
decide("baseline 56/60 = 93.3%, candidate 51/60 = 85.0% (the floor exactly)", "b", { H0: { tokens: 1000, failed: steps(1, 4) }, H1: { tokens: 1000, failed: [...steps(1, 5), ...steps(2, 4)] } }, "valid", "met");
decide("baseline 56/60 = 93.3%, candidate 50/60 = 83.3% (within 10 points, under the 85% floor)", "b", { H0: { tokens: 1000, failed: steps(1, 4) }, H1: { tokens: 1000, failed: [...steps(1, 5), ...steps(2, 5)] } }, "valid", "not met");
decide("B-2: candidate fails 5 screens, which block 5 refinements: 50/55 = 90.9% of those attempted, 50/60 = 83.3% with the blocked", "b", { H0: base, H1: { tokens: 1000, failed: fail("1/S1", "1/S2", "1/S3", "2/S1", "2/S2") } }, "valid", "not met");
decide("B-2: candidate fails 3 screens, blocking 3: 54/57 = 94.7% and 54/60 = 90.0% (both within)", "b", { H0: base, H1: { tokens: 1000, failed: fail("1/S1", "1/S2", "1/S3") } }, "valid", "met");
console.log("--- valid: quality (H2, stage A): at least the baseline's, on both rates");
decide("baseline 59/60, candidate 59/60", "a", { H0: { tokens: 1000, failed: ["1/J1.1"] }, H1: base, H2: { tokens: 1000, failed: ["3/J1.2"] } }, "valid", "met");
decide("baseline 59/60, candidate 58/60", "a", { H0: { tokens: 1000, failed: ["1/J1.1"] }, H1: base, H2: { tokens: 1000, failed: ["3/J1.2", "3/J1.3"] } }, "valid", "not met");
decide("B-2: baseline 59/60 on both; candidate fails one screen and blocks its refinement: 58/59 = 98.31% (below 98.33%) and 58/60", "a", { H0: { tokens: 1000, failed: ["1/J1.1"] }, H1: base, H2: { tokens: 1000, failed: ["1/S1"] } }, "valid", "not met");
console.log("--- gap (S5): declined in at least 4 of 5");
decide("declined 4 of 5, built anyway once", "b", { H0: base, H1: { tokens: 1000, declined: 4 } }, "gap", "met");
decide("declined 3 of 5", "b", { H0: base, H1: { tokens: 1000, declined: 3 } }, "gap", "not met");
decide("B-3: S5 built anyway 2 times does not touch the valid rate (still 60/60 on both)", "b", { H0: base, H1: { tokens: 1000, declined: 3 } }, "valid", "met");
console.log("--- cost of a valid build: at most half (H1), at most 5 times (H2)");
decide("H1 exactly half the baseline's (5,000 tokens at 0.105 against 1,000 at 1.05)", "b", { H0: base, H1: { tokens: 5000 } }, "cost", "met");
decide("H1 one token over half", "b", { H0: base, H1: { tokens: 5001 } }, "cost", "not met");
decide("H2 exactly five times (2,500 tokens at 2.10)", "a", { H0: base, H1: base, H2: { tokens: 2500 } }, "cost", "met");
decide("H2 one token over five times", "a", { H0: base, H1: base, H2: { tokens: 2501 } }, "cost", "not met");
// The baseline: 65 builds at 1,000 tokens x 1.05 over 60 valid. H1 at 4,900 tokens x 0.105: over 60 valid 0.4900 of it, over 57 valid 0.5158.
// (This review's first pair, at 4,600 tokens, expected "not met" at 0.4842: the probe's arithmetic was wrong, not the harness.)
decide("B-3 and failed builds: every build's cost, S5's included, over the valid builds: H1 at 4,900 tokens, 60 valid = 0.4900 of the baseline's", "b", { H0: base, H1: { tokens: 4900 } }, "cost", "met");
decide("the same with 3 fewer valid builds in H1, their cost still counted: over 57 valid = 0.5158", "b", { H0: base, H1: { tokens: 4900, failed: ["1/J1.1", "1/J1.2", "1/J1.3"] } }, "cost", "not met");
console.log("--- time: 90th percentile to a valid screen at most 30 s on Astryx, 45 s on shadcn/ui (nearest rank)");
decide("stage A, every valid screen at 30,000 ms", "a", { H0: base, H1: base, H2: { tokens: 1000, ms: 30000 } }, "time", "met");
decide("stage A, 6 of 60 at 30,001 ms (exactly a tenth)", "a", { H0: base, H1: base, H2: { tokens: 1000, ms: 30000, slow: 6, slowMs: 30001 } }, "time", "met");
decide("stage A, 7 of 60 at 30,001 ms", "a", { H0: base, H1: base, H2: { tokens: 1000, ms: 30000, slow: 7, slowMs: 30001 } }, "time", "not met");
decide("stage B, every valid screen at 45,000 ms", "b", { H0: base, H1: { tokens: 1000, ms: 45000 } }, "time", "met");
decide("stage B, every valid screen at 45,001 ms", "b", { H0: base, H1: { tokens: 1000, ms: 45001 } }, "time", "not met");
decide("stage B, 31 s (over Astryx's limit, under shadcn/ui's)", "b", { H0: base, H1: { tokens: 1000, ms: 31000 } }, "time", "met");
console.log("--- integrity: no call by another model, none answered without usage");
decide("candidate: one call answered without usage", "b", { H0: base, H1: { tokens: 1000, noUsage: true } }, "integrity", "not met");
decide("BASELINE: one call answered without usage; candidate clean", "b", { H0: { tokens: 1000, noUsage: true }, H1: base }, "integrity", "met");
console.log("--- useful: before the ratings, and with them");
decide("no ratings yet", "b", { H0: base, H1: base }, "useful", "needs the owner's rating");
decide("H1: baseline 48/60 = 80%, candidate 42/60 = 70% (exactly 10 below)", "b", { H0: { tokens: 1000, fits: 48 }, H1: { tokens: 1000, fits: 42 } }, "useful", "met", "H1", true);
decide("H1: baseline 80%, candidate 41/60 = 68.3%", "b", { H0: { tokens: 1000, fits: 48 }, H1: { tokens: 1000, fits: 41 } }, "useful", "not met", "H1", true);
decide("H2: baseline 36/60 = 60%, candidate 45/60 = 75% (exactly 15 above)", "a", { H0: { tokens: 1000, fits: 36 }, H1: base, H2: { tokens: 1000, fits: 45 } }, "useful", "met", "H2", true);
decide("H2: baseline 60%, candidate 44/60 = 73.3%: the plan's other way (S5 and S4) has no figure, so the owner judges", "a", { H0: { tokens: 1000, fits: 36 }, H1: base, H2: { tokens: 1000, fits: 44 } }, "useful", "needs the owner's rating", "H2", true);
decide("B-5: H1 has 2 R3 with no note to remove, left out: 42 fits of 58 rated = 72.4% against 80% (within 10)", "b", { H0: { tokens: 1000, fits: 48 }, H1: { tokens: 1000, fits: 42, r3NotApplicable: 2 } }, "useful", "met", "H1", true);
decide("B-5: the same with 40 fits: 40/58 = 69.0% (would be 66.7% of 60)", "b", { H0: { tokens: 1000, fits: 48 }, H1: { tokens: 1000, fits: 40, r3NotApplicable: 2 } }, "useful", "not met", "H1", true);
{
  // B-5: the R3 left out of the rating stays in the valid rate and in the cost.
  const m = [arm("H0", base), arm("H1", { tokens: 1000, fits: 40, r3NotApplicable: 2 })];
  const s = summarize("b", { repetitions: 5, synthetic: false }, m.flatMap((x) => x.lines), { at: "t", builds: m.flatMap((x) => x.rated) });
  const a = s.arms[1];
  console.log(`B-5 counts for H1: rated ${a.useful.of}, left out ${a.useful.notApplicable}; valid ${a.valid.of - a.valid.not} of ${a.valid.of}; cost divided by ${Math.round(a.usd.spent / a.usd.perValidBuild)} valid builds`);
}
console.log(`\ncases that differ from the plan's reading: ${wrong}`);
