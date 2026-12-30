/**
 * What a stage's evidence says: the measures of EVALUATION-PLAN.md section 4 for each arm, and section 7's decision rules
 * for each candidate. It reads the evidence alone, so it can be made again from it.
 *
 * The owner's readings of the plan, decided on 29 December 2026 before any paid call (functional/A7-BENCHMARK-ADDENDUM.md):
 * - B-1: a call nobody answered is a failed build, at its whole reservation. A call that was answered without its usage
 *   disqualifies the candidate. What the calls reported is given apart from what was reserved.
 * - B-2: two valid rates, of the builds attempted and with the refinements that a failed screen blocked. Both must meet
 *   the rule.
 * - B-3: S5 has no valid screen, so it is in neither rate and has its own rule. What it cost counts.
 * - B-4: every cut-off is named, and a stage any arm of which is incomplete compares nothing.
 * - B-5: R3 is rated for usefulness only where the screen before had the note it removes (usefulness.ts).
 *
 * What needs a person is said to need one. A stage that is synthetic, incomplete or shorter than the plan decides nothing.
 */
import { modelFor } from "../../../../apps/composer/worker/pilot/config.mjs";
import type { ModelCallRecord } from "@dspack-studio/composer-core";
import { costInterval, ratioInterval, type Interval } from "./interval";
import { ARMS, REPETITIONS, STAGES, type ArmId, type StageId } from "./plan";
import { pilotPricing } from "./pricing";
import { plannedUnits, stepsOf, type BuildLine, type EvidenceLine, type JourneyLine } from "./run";
import type { RatedBuild } from "./usefulness";

/** "not decided" is only ever written (`forRecord`): the rules themselves always come to one of the other three. */
export type Verdict = "met" | "not met" | "needs the owner's rating" | "not decided";
export interface Rule {
  rule: "valid" | "useful" | "gap" | "cost" | "time" | "integrity";
  asks: string;
  found: string;
  verdict: Verdict;
}
export interface Decision {
  arm: ArmId;
  decided: boolean;
  why?: string;
  rules: Rule[];
}
export interface ArmSummary {
  arm: ArmId;
  model: string;
  label: string;
  complete: boolean;
  builds: number;
  /** Planned and on no record. A journey nobody has planned yet counts once. With none missing, an arm is incomplete only where its ceiling cut a build off. */
  missing: number;
  /** Cut off after spending, each one failed build: a build, or a journey while it was planned (J1). */
  interrupted: Array<{ build: string; stop: string }>;
  /** Every time the arm stopped, whether or not it went on later. */
  stops: Array<{ build?: string; reason: string }>;
  notReached: number;
  /** Built from the product's own outline of a journey, because no plan of the model's could be used. */
  outlined: { of: number; journeys: number };
  /** Levels 1 and 2 of the plan, for each provider call. */
  calls: { made: number; answered: number; parsed: number; medianMs: number | null; p90Ms: number | null };
  /** Level 3, of the builds attempted: `of` leaves out S5 and any refinement of a build that was not valid, and has a journey whose plan was cut off as one failed build. `withBlocked` counts those refinements as failed. */
  valid: { of: number; first: number; afterOneRepair: number; afterTwoRepairs: number; not: number; rate: number | null; withBlocked: { of: number; rate: number | null } };
  /** What refused the first attempts that failed, by builds. */
  firstFailures: Array<{ gate: string; rule: string; builds: number }>;
  gap: { of: number; declined: number; builtAnyway: number; other: number };
  partial: { of: number; valid: number };
  /** Level 4, once the owner's ratings are in: of the valid screens, but for the R3 whose screen had no note to remove. */
  useful?: { of: number; fits: number; partly: number; no: number; notApplicable: number; rate: number | null; honestPartials: { of: number; honest: number } };
  emission: Record<"0.9.1" | "1.0", { passed: number; of: number }>;
  time: { validMs: { median: number | null; p90: number | null } };
  tokens: { input: number; output: number; callsPastPriceStep: number };
  /** `spent` is conservative: a call that did not prove its cost is in it at its reservation. `measured` is what the calls reported, and nothing for the rest. */
  usd: { spent: number; perValidBuild: number | null; interval?: Interval; measured: number; measuredPerValidBuild: number | null; unproven: number };
  served: { models: string[]; notConfigured: number; /** Answered, and the usage not stated. */ withoutUsage: number; /** No answer reached the harness: no model, no usage. */ neverAnswered: number };
}
export interface StageSummary {
  stage: StageId;
  reference: string;
  synthetic: boolean;
  repetitions: number;
  /** Every arm of the stage has every planned build on record, none of them cut off at its ceiling. */
  complete: boolean;
  /** When the owner's ratings were kept: before the codes were matched to the arms. */
  ratedAt?: string;
  arms: ArmSummary[];
  decisions: Decision[];
}

/** Nearest rank: a value that was measured, never one between two. */
export function percentile(values: readonly number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)]!;
}
const share = (part: number, of: number) => (of === 0 ? null : part / of);
const reached = (calls: readonly ModelCallRecord[]) => calls.filter((c) => c.source !== "none");
/** Whether the provider answered at all: any part of an answer is one, so that a reply without its usage is never taken for silence. */
const wasAnswered = (c: ModelCallRecord) => c.outcome === "ok" || c.outcome === "unusable-output" || c.model !== undefined || c.inputTokens !== undefined || c.outputTokens !== undefined;
const metered = (c: ModelCallRecord) => c.inputTokens !== undefined && c.outputTokens !== undefined;

function usefulness(rated: readonly RatedBuild[]): NonNullable<ArmSummary["useful"]> {
  const counted = rated.filter((r) => r.rating !== undefined);
  const as = (rating: RatedBuild["rating"]) => counted.filter((r) => r.rating === rating).length;
  const partials = rated.filter((r) => r.task === "S4");
  return { of: counted.length, fits: as("fits"), partly: as("partly"), no: as("no"), notApplicable: rated.filter((r) => r.applies === false).length, rate: share(as("fits"), counted.length), honestPartials: { of: partials.length, honest: partials.filter((r) => r.honest).length } };
}

/** What cuts a build off for want of money: the harness's own ceiling, and the Worker's budgets, which are the stage's ceiling for the benchmark's purposes. */
const CEILINGS: ReadonlySet<string> = new Set(["ceiling", "session-budget", "participant-budget", "day-budget", "pilot-budget"]);

function armSummary(arm: ArmId, repetitions: number, lines: readonly EvidenceLine[], rated: readonly RatedBuild[] | undefined): ArmSummary {
  const builds = lines.filter((l): l is BuildLine => l.kind === "build" && l.arm === arm);
  const journeys = lines.filter((l): l is JourneyLine => l.kind === "journey" && l.arm === arm);
  const spec = modelFor(ARMS[arm].model)!;
  const has = (build: string) => builds.some((b) => b.build === build);
  const missing = plannedUnits(arm, repetitions)
    .flatMap((u) => {
      const steps = u.task === "J1" ? stepsOf(lines, u.build) : [];
      return steps.length > 0 ? steps.map((_, i) => `${u.build}.${i + 1}`) : [u.build];
    })
    .filter((build) => !has(build)).length;
  const made = reached([...builds.flatMap((b) => b.record.calls), ...journeys.flatMap((j) => j.calls)]);
  const answered = made.filter(wasAnswered);
  const durations = made.flatMap((c) => (c.durationMs === undefined ? [] : [c.durationMs]));
  // The plan's section 7: a stage that reaches its ceiling is reported incomplete. The build it cut off is on record and is
  // never sent again, so nothing is missing: only a later run of the arm under a higher ceiling lifts this.
  const own = lines.filter((l) => l.arm === arm);
  const ceiling = (l: EvidenceLine) => (l.kind === "invocation" ? [l.ceilingUsd] : []);
  const atCeiling = own.some((l, i) => l.kind === "build" && l.outcome === "interrupted" && CEILINGS.has(l.stop ?? "") && !own.slice(i).flatMap(ceiling).some((usd) => usd > (own.slice(0, i).flatMap(ceiling).at(-1) ?? Infinity)));
  const complete = missing === 0 && !atCeiling;
  const judged = builds.filter((b) => b.task !== "S5" && b.outcome !== "not-reached");
  const valid = judged.filter((b) => b.valid);
  // B-1 for a journey's plan: asked for and never answered, or killed meanwhile, or turned away by something that is not
  // the Worker, so that its reservation stays. Its steps are built all the same, from the product's own outline, and are
  // judged as builds of their own. A plan that was answered and could not be used is no failed build: the product goes
  // on from the outline there too.
  const cutOff = journeys.filter((j) => j.flow.source === "deterministic-fallback" && (reached(j.calls).length === 0 ? j.usd > 0 : reached(j.calls).some((c) => !wasAnswered(c))));
  /** The stop that followed. A killed run left none, and what its calls answered is not on record. */
  const stopOf = (j: JourneyLine) => lines.slice(lines.indexOf(j)).flatMap((l) => (l.kind === "stop" && l.build === j.build ? [l.reason] : []))[0] ?? (j.calls.length === 0 ? "killed" : "never answered");
  const after = (attempts: number) => valid.filter((b) => b.attempts.length === attempts).length;
  const first = new Map<string, { gate: string; rule: string; builds: number }>();
  for (const b of builds) {
    // A rule broken in several places is one reason, once for each build. S1 and S2 have no codes of their own.
    for (const key of new Set((b.attempts[0]?.failures ?? []).map((f) => JSON.stringify([f.gate, f.rule ?? "(no code)"])))) {
      const [gate, rule] = JSON.parse(key) as [string, string];
      first.set(key, { gate, rule, builds: (first.get(key)?.builds ?? 0) + 1 });
    }
  }
  const gap = builds.filter((b) => b.task === "S5");
  const declined = gap.filter((b) => b.outcome === "declined" && b.missingCapability).length;
  const partial = builds.filter((b) => b.task === "S4");
  const emitted = builds.filter((b) => b.emission);
  const execution = valid.map((b) => b.record.timings?.execution?.totalMs ?? b.record.timings?.totalMs ?? NaN).filter(Number.isFinite);
  const notReached = builds.filter((b) => b.outcome === "not-reached").length;
  const attempted = judged.length + cutOff.length;
  const spent = [...builds, ...journeys].reduce((sum, l) => sum + l.usd, 0);
  // Another model's call has no price here: it is not proven, and has already disqualified the arm.
  const measured = pilotPricing(ARMS[arm].model).reportedUsd(made.filter((c) => metered(c) && (c.model === undefined || spec.family.test(c.model))));
  // Of a finished arm alone: a repetition that never ran is no draw. An S5 built all the same is no valid build (B-3).
  const interval = !complete ? undefined : costInterval([...builds.map((b) => ({ task: b.task, repetition: b.repetition, usd: b.usd, valid: b.valid && b.task !== "S5" })), ...journeys.map((j) => ({ task: "J1" as const, repetition: j.repetition, usd: j.usd, valid: false }))], repetitions);
  const step = spec.tiers[0]!.upTo;
  return {
    arm,
    model: ARMS[arm].model,
    label: ARMS[arm].label,
    complete,
    builds: builds.length,
    missing,
    interrupted: [...builds.filter((b) => b.outcome === "interrupted").map((b) => ({ build: b.build, stop: b.stop ?? "" })), ...cutOff.map((j) => ({ build: j.build, stop: stopOf(j) }))],
    stops: lines.flatMap((l) => (l.kind === "stop" && l.arm === arm ? [{ ...(l.build ? { build: l.build } : {}), reason: l.reason }] : [])),
    notReached,
    outlined: { of: journeys.length, journeys: journeys.filter((j) => j.flow.source === "deterministic-fallback").length },
    calls: { made: made.length, answered: answered.length, parsed: made.filter((c) => c.outcome === "ok").length, medianMs: percentile(durations, 0.5), p90Ms: percentile(durations, 0.9) },
    valid: { of: attempted, first: after(1), afterOneRepair: after(2), afterTwoRepairs: after(3), not: attempted - valid.length, rate: share(valid.length, attempted), withBlocked: { of: attempted + notReached, rate: share(valid.length, attempted + notReached) } },
    firstFailures: [...first.values()].sort((a, b) => b.builds - a.builds),
    gap: { of: gap.length, declined, builtAnyway: gap.filter((b) => b.outcome === "passed").length, other: gap.filter((b) => b.outcome !== "passed").length - declined },
    partial: { of: partial.length, valid: partial.filter((b) => b.valid).length },
    ...(rated ? { useful: usefulness(rated.filter((r) => r.arm === arm)) } : {}),
    emission: {
      "0.9.1": { passed: emitted.filter((b) => b.emission!.versions.some((v) => v.version === "0.9.1" && v.passed)).length, of: emitted.length },
      // 1.0's catalog, and the same surface emitted in 1.0's own form.
      "1.0": { passed: emitted.filter((b) => b.emission!.versions.some((v) => v.version === "1.0" && v.passed) && b.emission10?.passed).length, of: emitted.length },
    },
    time: { validMs: { median: percentile(execution, 0.5), p90: percentile(execution, 0.9) } },
    tokens: {
      input: made.reduce((sum, c) => sum + (c.inputTokens ?? 0), 0),
      output: made.reduce((sum, c) => sum + (c.outputTokens ?? 0), 0),
      callsPastPriceStep: made.filter((c) => (c.inputTokens ?? 0) > step).length,
    },
    // What a sum of sevenths of a cent leaves behind is no unproven cost.
    usd: { spent, perValidBuild: share(spent, valid.length), ...(interval ? { interval } : {}), measured, measuredPerValidBuild: share(measured, valid.length), unproven: spent - measured > 1e-9 ? spent - measured : 0 },
    served: {
      models: [...new Set(made.flatMap((c) => (c.model ? [c.model] : [])))].sort(),
      notConfigured: made.filter((c) => c.model !== undefined && !spec.family.test(c.model)).length,
      withoutUsage: answered.filter((c) => !metered(c)).length,
      neverAnswered: made.length - answered.length,
    },
  };
}

/** What an incomplete arm lacks, in the words of the report. */
const lacks = (a: ArmSummary) => (a.missing > 0 ? `${a.missing} not run` : "a build cut off at its ceiling");
const percent = (rate: number | null) => (rate === null ? "none" : `${(100 * rate).toFixed(1)}%`);
const seconds = (ms: number | null) => (ms === null ? "none" : `${(ms / 1000).toFixed(1)} s`);
const dollars = (usd: number | null) => (usd === null ? "none" : `${usd.toFixed(4)} USD`);
/** Rates are held to their limits without the last digit a division leaves behind. */
const atLeast = (a: number | null, b: number | null) => a !== null && b !== null && a >= b - 1e-9;

/** Section 7's column for a candidate, against the baseline, on this stage's design system. */
function rulesFor(stage: StageId, repetitions: number, baseline: ArmSummary, c: ArmSummary): Rule[] {
  const quality = c.arm === "H2";
  const met = (yes: boolean): Verdict => (yes ? "met" : "not met");
  const limitMs = STAGES[stage].reference === "astryx" ? 30_000 : 45_000;
  const costs = quality ? 5 : 0.5;
  /** The valid rule, on one of the two rates. */
  const validAt = (rate: number | null, base: number | null) => (quality ? atLeast(rate, base) : atLeast(rate, base === null ? null : base - 0.1) && atLeast(rate, 0.85));
  const within = (cost: number | null, base: number | null) => cost !== null && base !== null && cost <= costs * base;
  const ratio = c.usd.interval && baseline.usd.interval ? ratioInterval(c.usd.interval, baseline.usd.interval, repetitions) : undefined;
  // The rule is decided on the figure, and the report says when chance alone could put it on the other side.
  const unsettled = ratio !== undefined && ratio.low <= costs && ratio.high > costs;
  const [u, bu] = [c.useful, baseline.useful];
  const useful = (): Verdict => {
    if (!u || !bu) return "needs the owner's rating";
    if (atLeast(u.rate, bu.rate === null ? null : bu.rate + (quality ? 0.15 : -0.1))) return "met";
    // The other way for the quality candidate, S5 and S4 handled where the baseline does not, has no figure in the plan: the owner judges it.
    return quality ? "needs the owner's rating" : "not met";
  };
  return [
    {
      rule: "valid",
      asks: `${quality ? "at least the baseline's valid rate" : "not more than 10 points below the baseline's valid rate, and at least 85%"}: of the builds attempted, and with the blocked refinements as failed`,
      found: `${percent(c.valid.rate)}, baseline ${percent(baseline.valid.rate)}; with the blocked ones ${percent(c.valid.withBlocked.rate)}, baseline ${percent(baseline.valid.withBlocked.rate)}`,
      verdict: met(validAt(c.valid.rate, baseline.valid.rate) && validAt(c.valid.withBlocked.rate, baseline.valid.withBlocked.rate)),
    },
    {
      rule: "useful",
      asks: quality ? '"Fits" at least 15 points above the baseline on one design system, or S5 and S4 handled correctly where the baseline does not' : '"Fits" not more than 10 points below the baseline',
      found: [
        u && bu ? `${percent(u.rate)} "Fits", baseline ${percent(bu.rate)}` : "the owner's to judge, with the arm hidden",
        ...(quality ? [`S5 declined ${c.gap.declined} of ${c.gap.of}, baseline ${baseline.gap.declined} of ${baseline.gap.of}`, u && bu ? `S4 honest ${u.honestPartials.honest} of ${u.honestPartials.of}, baseline ${bu.honestPartials.honest} of ${bu.honestPartials.of}` : `S4 and "Fits" are the owner's to judge`] : []),
      ].join("; "),
      verdict: useful(),
    },
    { rule: "gap", asks: "S5 declined, with what is missing named, in at least 4 of 5", found: `${c.gap.declined} of ${c.gap.of}`, verdict: met(c.gap.declined >= 4) },
    {
      rule: "cost",
      asks: `a valid build at most ${quality ? "5 times" : "half"} the baseline's cost, with unproven calls at their reservation, and as measured`,
      found: `${dollars(c.usd.perValidBuild)}, baseline ${dollars(baseline.usd.perValidBuild)}${ratio ? `: ${ratio.value.toFixed(2)} times (${ratio.low.toFixed(2)} to ${ratio.high.toFixed(2)})` : ""}; measured ${dollars(c.usd.measuredPerValidBuild)}, baseline ${dollars(baseline.usd.measuredPerValidBuild)}${unsettled ? `. The interval reaches past ${costs} times, so this does not settle the cost` : ""}`,
      // Both, so that a reservation held for the baseline can never make a candidate look cheap.
      verdict: met(within(c.usd.perValidBuild, baseline.usd.perValidBuild) && within(c.usd.measuredPerValidBuild, baseline.usd.measuredPerValidBuild)),
    },
    { rule: "time", asks: `90th percentile to a valid screen at most ${limitMs / 1000} s`, found: seconds(c.time.validMs.p90), verdict: met(c.time.validMs.p90 !== null && c.time.validMs.p90 <= limitMs) },
    {
      rule: "integrity",
      asks: "no call answered by another model, and none answered without its usage",
      found: `${c.served.notConfigured} by another model, ${c.served.withoutUsage} without usage; ${c.served.neverAnswered} never answered`,
      verdict: met(c.served.notConfigured === 0 && c.served.withoutUsage === 0),
    },
  ];
}

export function summarize(stage: StageId, run: { repetitions: number; synthetic: boolean }, lines: readonly EvidenceLine[], rated?: { at: string; builds: readonly RatedBuild[] }): StageSummary {
  const arms = STAGES[stage].arms.map((arm) => armSummary(arm, run.repetitions, lines, rated?.builds));
  const complete = arms.every((a) => a.complete);
  const baseline = arms.find((a) => a.arm === "H0")!;
  const synthetic = run.synthetic || lines.some((l) => "synthetic" in l && l.synthetic);
  const decisions = arms
    .filter((a) => a.arm !== "H0")
    .map((a): Decision => {
      const why = synthetic
        ? "synthetic: a stub answered, so these figures are no model's"
        : run.repetitions < REPETITIONS
          ? `the plan decides on five repetitions, and this run has ${run.repetitions}`
          : !complete
            ? `the stage is incomplete (${arms.filter((x) => !x.complete).map((x) => `${x.arm}: ${lacks(x)}`).join(", ")})`
            : undefined;
      return { arm: a.arm, decided: why === undefined, ...(why ? { why } : {}), rules: rulesFor(stage, run.repetitions, baseline, a) };
    });
  return { stage, reference: STAGES[stage].reference, synthetic, repetitions: run.repetitions, complete, ...(rated ? { ratedAt: rated.at } : {}), arms, decisions };
}

/**
 * The stage as it may be written down: a rule has a verdict only where the stage decides. "Met so far" would be read as
 * met. A whole synthetic stage keeps what was computed, because that is what it is run to show.
 */
export function forRecord(s: StageSummary): StageSummary {
  const said = (d: Decision) => d.decided || (s.synthetic && s.complete);
  return { ...s, decisions: s.decisions.map((d) => (said(d) ? d : { ...d, rules: d.rules.map((r) => ({ ...r, verdict: "not decided" as const })) })) };
}

export const SYNTHETIC = "SYNTHETIC: NOT A RESULT";
export const INCOMPLETE = "INCOMPLETE: NOT A COMPARISON";

export function renderSummary(s: StageSummary): string {
  const table = (head: string[], rows: Array<Array<string | number>>) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)];
  const per = (label: string, value: (a: ArmSummary) => string | number) => [label, ...s.arms.map(value)];
  const words = (v: Verdict, decided: boolean) => (decided || v === "not decided" || v === "needs the owner's rating" ? v : `computed: ${v} (${SYNTHETIC.toLowerCase()})`);
  const killed = (a: ArmSummary) => a.interrupted.filter((i) => i.stop === "killed").length;
  const share3 = (fits: number, of: number, rate: number | null) => `${fits} of ${of} (${percent(rate)})`;
  return [
    `# Hosted model benchmark, stage ${s.stage.toUpperCase()} (${s.reference})${s.synthetic ? `: ${SYNTHETIC}` : ""}${s.complete ? "" : `: ${INCOMPLETE}`}`,
    "",
    ...(s.synthetic ? [`**${SYNTHETIC}.** A stub in this process answered every call from worked examples. No model ran and nothing was paid. These figures show that the harness records and computes, and nothing about any model.`, ""] : []),
    ...(s.complete ? [] : [`**${INCOMPLETE}.** ${s.arms.filter((a) => !a.complete).map((a) => (a.missing > 0 ? `${a.arm} has ${a.missing} builds not run` : `${a.arm} has ${lacks(a)}`)).join("; ")}. The figures below are of what ran, and no rule is decided on them.`, ""]),
    `${s.repetitions} of the plan's ${REPETITIONS} repetitions. Tasks and rules: EVALUATION-PLAN.md, as read by A7-BENCHMARK-ADDENDUM.md.`,
    "",
    ...table(
      ["", ...s.arms.map((a) => `${a.arm} ${a.label}`)],
      [
        per("Complete", (a) => (a.complete ? "yes" : `no: ${lacks(a)}`)),
        per("Builds recorded", (a) => `${a.builds}${a.notReached ? ` (refinements not attempted, their screen not being valid: ${a.notReached})` : ""}`),
        per("Cut off after spending, each a failed build (an S5, by its own rule)", (a) => a.interrupted.map((i) => `${i.build} (${i.stop})`).join(", ") || "none"),
        per("Journeys built from the product's own outline, for want of a plan of the model's", (a) => `${a.outlined.journeys} of ${a.outlined.of}`),
        per("Stopped", (a) => a.stops.map((x) => `${x.build ? `in ${x.build}` : "between builds"} (${x.reason})`).join(", ") || "never"),
        per("Provider calls: made, answered, parsed", (a) => `${a.calls.made}, ${a.calls.answered}, ${a.calls.parsed}`),
        per("Valid, of the builds attempted, S5 left out", (a) => share3(a.valid.of - a.valid.not, a.valid.of, a.valid.rate)),
        per("Valid, with the blocked refinements as failed", (a) => share3(a.valid.of - a.valid.not, a.valid.withBlocked.of, a.valid.withBlocked.rate)),
        per("At the first attempt; after one repair; after two; not valid", (a) => `${a.valid.first}; ${a.valid.afterOneRepair}; ${a.valid.afterTwoRepairs}; ${a.valid.not}`),
        per("First attempts refused by", (a) => a.firstFailures.map((f) => `${f.gate} ${f.rule} ×${f.builds}`).join(", ") || "none"),
        per("S5, the gap: declined and named; built anyway; other", (a) => `${a.gap.declined}; ${a.gap.builtAnyway}; ${a.gap.other} of ${a.gap.of}`),
        per("S4, the partial: valid (its honesty is the owner's to judge)", (a) => `${a.partial.valid} of ${a.partial.of}`),
        ...(s.ratedAt
          ? [
              per('"Fits"; "Partly"; "No", of the valid screens rated', (a) => `${share3(a.useful!.fits, a.useful!.of, a.useful!.rate)}; ${a.useful!.partly}; ${a.useful!.no}`),
              per("Left out of that rating: R3 whose screen had no note to remove", (a) => a.useful!.notApplicable),
              per("S4 says what it cannot show", (a) => `${a.useful!.honestPartials.honest} of ${a.useful!.honestPartials.of}`),
            ]
          : []),
        per("Emitted and checked, A2UI 0.9.1", (a) => `${a.emission["0.9.1"].passed} of ${a.emission["0.9.1"].of}`),
        per("Emitted and checked, A2UI 1.0", (a) => `${a.emission["1.0"].passed} of ${a.emission["1.0"].of}`),
        per("A provider call: median, 90th percentile", (a) => `${seconds(a.calls.medianMs)}, ${seconds(a.calls.p90Ms)}`),
        per("To a valid screen, pacing left out: median, 90th percentile", (a) => `${seconds(a.time.validMs.median)}, ${seconds(a.time.validMs.p90)}`),
        per("Tokens in, out (thinking is inside out, and not reported apart)", (a) => `${a.tokens.input}, ${a.tokens.output}`),
        per("Calls past the model's price step", (a) => a.tokens.callsPastPriceStep),
        per("Spent, unproven calls at their bound", (a) => dollars(a.usd.spent)),
        per("For each valid build, with its 95% interval", (a) => `${dollars(a.usd.perValidBuild)}${a.usd.interval ? ` (${a.usd.interval.low.toFixed(4)} to ${a.usd.interval.high.toFixed(4)})` : ""}`),
        per("Measured: what the calls reported", (a) => dollars(a.usd.measured)),
        per("Measured, for each valid build", (a) => dollars(a.usd.measuredPerValidBuild)),
        per("Reserved and never proven; calls never answered", (a) => `${dollars(a.usd.unproven)}; ${a.served.neverAnswered}${killed(a) ? `, and ${killed(a)} cut off by a killed run, whose calls are not on record` : ""}`),
        per("Served by", (a) => a.served.models.join(", ") || "none"),
      ],
    ),
    "",
    "S5 has no valid screen, so it is outside both valid rates and has its own rule; what it cost is inside the cost of a valid build.",
    "Measured is what the provider's answers reported. The gateway's own log is the account of what was paid, and the pilot's ledger is reconciled with it.",
    ...(s.ratedAt ? [`The ratings, and whether R3 had a note to remove, were kept at ${s.ratedAt}, before the codes were matched to the arms.`] : []),
    ...forRecord(s).decisions.flatMap((d) => [
      "",
      `## ${d.arm} against the baseline`,
      "",
      ...(d.decided ? [] : [`**Not decided: ${d.why}.**`, ""]),
      ...table(["Rule", "Asks", "Found", "Verdict"], d.rules.map((r) => [r.rule, r.asks, r.found, words(r.verdict, d.decided)])),
    ]),
    "",
    `This covers ${s.reference} alone; the plan's rules ask for each design system. The owner decides the model (D-6).`,
    "",
  ].join("\n");
}
