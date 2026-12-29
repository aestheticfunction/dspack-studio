/**
 * Negative controls for the benchmark's readings B-1 to B-5, its cost interval and its blinded sheet: each takes away the
 * one line that enforces a rule, in a copy of packages/block-bench/live, and the test named beside it must then fail by
 * its own assertion. `node benchmark-controls.mjs [name...]`, from anywhere in the repository. No model, no cost.
 */
import { execFile } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PACKAGE = fileURLToPath(new URL("../../../../../../packages/block-bench/", import.meta.url));
const [S, U, I, C, R] = ["summary.ts", "usefulness.ts", "interval.ts", "cli.ts", "run.ts"];
const CONTROLS = [
  ["B-1: an unanswered call disqualifies", "a call never answered is one failed build", [S, "withoutUsage: answered.filter(", "withoutUsage: made.filter("]],
  ["B-1: an error that names its model is taken for silence", "without its usage disqualifies", [S, " || c.model !== undefined || c.inputTokens !== undefined || c.outputTokens !== undefined", ""]],
  ["B-1: an answer without usage is let pass", "without its usage disqualifies", [S, "c.served.notConfigured === 0 && c.served.withoutUsage === 0", "c.served.notConfigured === 0"]],
  ["B-1: measured is what was reserved", "what the calls reported is given apart", [S, "const measured = pilotPricing(ARMS[arm].model).reportedUsd(made.filter((c) => metered(c) && (c.model === undefined || spec.family.test(c.model))));", "const measured = spent;"]],
  ["B-1: another model's call is priced as this one's", "another model's answer is no measured cost", [S, "metered(c) && (c.model === undefined || spec.family.test(c.model))", "metered(c)"]],
  ["B-1: the reservation is not in the cost", "a call never answered is one failed build", [S, "const spent = [...builds, ...journeys]", "const spent = [...builds.filter((b) => b.outcome !== \"interrupted\"), ...journeys]"]],
  ["B-1: the cost rule holds on the conservative figure alone", "the cost rule holds on both figures", [S, " && within(c.usd.measuredPerValidBuild, baseline.usd.measuredPerValidBuild)", ""]],
  ["B-1: a journey's plan never answered is no failed build", "one never answered is a failed build in both rates", [S, "const attempted = judged.length + cutOff.length;", "const attempted = judged.length;"]],
  ["B-1: the same, in a run", "a journey's plan that nobody answers", [S, "const attempted = judged.length + cutOff.length;", "const attempted = judged.length;"]],
  ["B-1: a journey's plan never answered is not named", "one never answered is a failed build in both rates", [S, ', ...cutOff.map((j) => ({ build: j.build, stop: stopOf(j) }))],', "],"]],
  ["B-1: a plan cut off by a killed run is no failed build", "a run killed while it was planned", [S, "reached(j.calls).length === 0 ? j.usd > 0 : ", "j.calls.length > 0 && "]],
  ["B-1: a plan turned away by a page from the edge is no failed build", "a page from the edge turns away", [S, "reached(j.calls).length === 0 ? ", "j.calls.length === 0 ? "]],
  ["B-1: a killed run's calls are not said to be missing", "a run killed while it was planned", [S, '${killed(a) ? `, and ${killed(a)} cut off by a killed run, whose calls are not on record` : ""}', ""]],
  ["B-1: a plan reserved and not sent is said to be killed", "a run killed while it was planned", [S, '[l.reason] : []))[0] ?? (', '[l.reason] : []))[9] ?? (']],
  ["B-1: a plan that was answered and not usable is a failed build", "one that was answered and could not be used", [S, "reached(j.calls).some((c) => !wasAnswered(c))", "true"]],
  ["B-1: a journey built from the outline is said to be the model's", "an answer with too few steps", [R, 'source: flow.source === "model" ? "model" : "deterministic-fallback", name', 'source: "model", name']],
  ["B-2: blocked refinements are in no rate", "counts a refinement that a failed screen blocked", [S, "withBlocked: { of: attempted + notReached, rate: share(valid.length, attempted + notReached) }", "withBlocked: { of: attempted, rate: share(valid.length, attempted) }"]],
  ["B-2: one rate is enough", "both must meet the rule", [S, " && validAt(c.valid.withBlocked.rate, baseline.valid.withBlocked.rate)", ""]],
  ["B-3: the gap is in the valid rate", "S5 is in neither rate", [S, 'builds.filter((b) => b.task !== "S5" && b.outcome !== "not-reached")', 'builds.filter((b) => b.outcome !== "not-reached")']],
  ["B-3: the gap's cost is left out", "S5 is in neither rate", [S, "const spent = [...builds, ...journeys]", "const spent = [...builds.filter((b) => b.task !== \"S5\"), ...journeys]"]],
  ["B-3: the gap built all the same is a valid build in the interval", "S5 is in neither rate", [S, 'valid: b.valid && b.task !== "S5"', "valid: b.valid"]],
  ["B-3: the gap built all the same is rated", "leaves out an S5 that was built", [U, ' && l.task !== "S5"', ""]],
  ["B-4: only the candidate's own arm must be complete", "one missing build in any arm", [S, "          : !complete\n", "          : !baseline.complete || !a.complete\n"]],
  ["B-4: an incomplete stage shows what it would say", "one missing build in any arm", [S, "const said = (d: Decision) => d.decided || (s.synthetic && s.complete);", "const said = (_: Decision) => true;"]],
  ["B-4: an incomplete stub's shows what was computed", "what is written beside the report", [S, "(s.synthetic && s.complete)", "s.synthetic"]],
  ["B-4: summary.json holds the verdicts of an incomplete stage", "what was written before the stage was whole", [C, "JSON.stringify(forRecord(made), null, 2)", "JSON.stringify(made, null, 2)"]],
  ["B-4: an unfinished arm has an interval", "an unfinished arm has no interval", [S, "!complete ? undefined : costInterval(", "costInterval("]],
  ["B-4: a stage cut off by its ceiling in its last build is complete", "one that stopped at its ceiling inside its last build", [S, "const complete = missing === 0 && !atCeiling;", "const complete = missing === 0;"]],
  ["B-4: going on under the same ceiling makes it complete", "leaves its arm incomplete unless a higher ceiling", [S, "usd > (own.slice(0, i)", "usd >= (own.slice(0, i)"]],
  ["B-4: going on under a higher ceiling does not", "leaves its arm incomplete unless a higher ceiling", [S, "&& !own.slice(i).flatMap(ceiling).some(", "&& ![0].some("]],
  ["B-4: the Worker's own budgets are no ceiling", "leaves its arm incomplete unless a higher ceiling", [S, '"ceiling", "session-budget", "participant-budget", "day-budget", "pilot-budget"]', '"ceiling"]']],
  ["B-4: an incomplete stage is not headed so", "one missing build in any arm", [S, '${s.complete ? "" : `: ${INCOMPLETE}`}`,', "`,"]],
  ["B-4: a stop is not listed", "is never sent again", [S, "stops: lines.flatMap((l) => (l.kind === \"stop\" && l.arm === arm ? [{ ...(l.build ? { build: l.build } : {}), reason: l.reason }] : [])),", "stops: [],"]],
  ["B-5: an R3 with no note is rated as failing", "an R3 whose screen had no note", [S, "const counted = rated.filter((r) => r.rating !== undefined);", "const counted = rated;"]],
  ["B-5: an R3 with no note is not disclosed", "an R3 whose screen had no note", [S, "notApplicable: rated.filter((r) => r.applies === false).length", "notApplicable: 0"]],
  ["B-5: whether R3 applies need not be said", "keeps ratings only when", [U, 'if (task === "R3" && typeof a.applies !== "boolean")', "if (false)"]],
  ["useful: the cost candidate may be any distance below", "the cost candidate may be at most ten points", [S, 'return quality ? "needs the owner\'s rating" : "not met";', 'return quality ? "needs the owner\'s rating" : "met";']],
  ["useful: the quality candidate needs no more than the baseline", "the quality candidate needs fifteen", [S, "(quality ? 0.15 : -0.1)", "(quality ? 0 : -0.1)"]],
  ["cost: not said where the interval reaches past the limit", "says that the cost is not settled", [S, "const unsettled = ratio !== undefined && ratio.low <= costs && ratio.high > costs;", "const unsettled = false;"]],
  ["cost: said wherever there is an interval", "says that the cost is not settled", [S, "const unsettled = ratio !== undefined && ratio.low <= costs && ratio.high > costs;", "const unsettled = ratio !== undefined;"]],
  ["interval: every build is its own draw", "takes a screen with its refinement", [I, "R1: 0,", "R1: 3,"]],
  ["interval: the ratio takes one arm's error", "two arms' errors add", [I, "Math.hypot(candidate.error, baseline.error)", "candidate.error"]],
  ["interval: one repetition has one", "has none for one repetition", [I, "= { 2: 2.447,", "= { 1: 12.7, 2: 2.447,"]],
  ["interval: divides by five and not by four", "is worked out by hand", [I, "(repetitions / (repetitions - 1))", "1"]],
  ["sheet: made for an unfinished stage", "has every valid screen once", [C, "if (!summarize(args.stage, manifest, lines).complete) {", "if (false) {"]],
  ["sheet: made again", "is made once", [U, "if (existsSync(join(dir, KEY))) throw", "if (false) throw"]],
  ["sheet: says which arm", "holds nothing that says which model", [U, "asks: asksOf(b.task),", "asks: asksOf(b.task), from: b.build,"]],
  ["sheet: in the order they were made", "has every valid screen once", [U, "for (let i = cases.length - 1; i > 0; i--) {", "for (let i = 0; i > 0; i--) {"]],
  ["ratings: an unfinished set is kept", "keeps ratings only when", [U, "if (problems.length > 0) return { refused: problems };", ""]],
  ["ratings: an answer to what was not asked is kept", "keeps ratings only when", [U, 'if ((task !== "R3" && a.applies !== undefined) || (task !== "S4" && a.honest !== undefined))', "if (false)"]],
  ["ratings: changed once the arms are known", "keeps ratings only when", [U, "if (kept) return ", "if (false) return "]],
];

const only = process.argv.slice(2);
const chosen = CONTROLS.filter(([name]) => only.length === 0 || only.some((o) => name.includes(o)));
async function one([name, test, ...edits], i) {
  const copy = join(PACKAGE, `live-control-${process.pid}-${i}`);
  try {
    cpSync(join(PACKAGE, "live"), copy, { recursive: true, filter: (from) => !from.endsWith("/runs") });
    for (const [file, from, to, absent] of edits) {
      const path = join(copy, "benchmark", file);
      const source = readFileSync(path, "utf8");
      const found = source.split(from).length - 1;
      if (found !== (absent ? 0 : 1)) return `BROKEN ${name}: its line is there ${found} times in ${file}`;
      if (!absent) writeFileSync(path, source.replace(from, () => to));
    }
    const text = await new Promise((done) => execFile("npx", ["vitest", "run", `${copy}/benchmark/usefulness.test.ts`, "-t", test], { cwd: PACKAGE, env: { ...process.env, NO_COLOR: "1" }, maxBuffer: 1 << 26 }, (_error, stdout, stderr) => done(stdout + stderr)));
    // An assertion in the block's own setup fails the whole file and no single test.
    const failed = /Tests\s+(\d+) failed/.exec(text)?.[1] ?? (/Failed Suites 1/.test(text) ? "its setup" : undefined);
    const by = /(AssertionError: .*|promise resolved .*)/.exec(text)?.[1];
    return failed && by ? `CAUGHT ${name}: ${failed} failed (${test}): ${by.slice(0, 160)}` : `MISSED ${name}\n${text.slice(-1500)}`;
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}
const results = Array(chosen.length);
let next = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  while (next < chosen.length) {
    const i = next++;
    results[i] = await one(chosen[i], i);
  }
}));
for (const line of results) console.log(line);
const missed = results.filter((r) => !r.startsWith("CAUGHT")).length;
console.log(`controls: ${results.length} not caught: ${missed}`);
process.exit(missed ? 1 : 0);
