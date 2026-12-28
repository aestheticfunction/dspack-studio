/**
 * What a stage's evidence says: the measures of EVALUATION-PLAN.md section 4 for each arm, and section 7's decision rules
 * for each candidate. It reads the evidence alone, so it can be made again from it.
 *
 * Two readings of the plan are fixed here, before any paid call, and printed with the result:
 * - S5 has no valid screen, so it is never in the valid rate: it has its own rule. Everything it cost is still in the
 *   cost of a valid build.
 * - "Calls with no usage reported: none" is taken as written: a call the provider never answered reported none.
 *
 * What needs a person is said to need one. A stage that is synthetic, incomplete or shorter than the plan decides nothing.
 */
import { modelFor } from "../../../../apps/composer/worker/pilot/config.mjs";
import type { ModelCallRecord } from "@dspack-studio/composer-core";
import { ARMS, REPETITIONS, STAGES, type ArmId, type StageId } from "./plan";
import { plannedUnits, stepsOf, type BuildLine, type EvidenceLine, type JourneyLine } from "./run";

export type Verdict = "met" | "not met" | "needs the owner's rating";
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
  interrupted: Array<{ build: string; stop: string }>;
  notReached: number;
  /** Levels 1 and 2 of the plan, for each provider call. */
  calls: { made: number; answered: number; parsed: number; medianMs: number | null; p90Ms: number | null };
  /** Level 3. `of` leaves out S5 and any refinement of a build that was not valid. */
  valid: { of: number; first: number; afterOneRepair: number; afterTwoRepairs: number; not: number; rate: number | null };
  /** What refused the first attempts that failed, by builds. */
  firstFailures: Array<{ gate: string; rule: string; builds: number }>;
  gap: { of: number; declined: number; builtAnyway: number; other: number };
  partial: { of: number; valid: number };
  emission: Record<"0.9.1" | "1.0", { passed: number; of: number }>;
  time: { validMs: { median: number | null; p90: number | null } };
  tokens: { input: number; output: number; callsPastPriceStep: number };
  usd: { spent: number; perValidBuild: number | null };
  served: { models: string[]; notConfigured: number; withoutUsage: number; neverAnswered: number };
}
export interface StageSummary {
  stage: StageId;
  reference: string;
  synthetic: boolean;
  repetitions: number;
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

function armSummary(arm: ArmId, repetitions: number, lines: readonly EvidenceLine[]): ArmSummary {
  const builds = lines.filter((l): l is BuildLine => l.kind === "build" && l.arm === arm);
  const journeys = lines.filter((l): l is JourneyLine => l.kind === "journey" && l.arm === arm);
  const spec = modelFor(ARMS[arm].model)!;
  const has = (build: string) => builds.some((b) => b.build === build);
  const complete = plannedUnits(arm, repetitions).every((u) => {
    if (u.task !== "J1") return has(u.build);
    const steps = stepsOf(lines, u.build);
    return steps.length > 0 && steps.every((_, i) => has(`${u.build}.${i + 1}`));
  });
  const made = reached([...builds.flatMap((b) => b.record.calls), ...journeys.flatMap((j) => j.calls)]);
  const answered = made.filter((c) => c.outcome === "ok" || c.outcome === "unusable-output");
  const durations = made.flatMap((c) => (c.durationMs === undefined ? [] : [c.durationMs]));
  const judged = builds.filter((b) => b.task !== "S5" && b.outcome !== "not-reached");
  const valid = judged.filter((b) => b.valid);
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
  const spent = [...builds, ...journeys].reduce((sum, l) => sum + l.usd, 0);
  const step = spec.tiers[0]!.upTo;
  return {
    arm,
    model: ARMS[arm].model,
    label: ARMS[arm].label,
    complete,
    builds: builds.length,
    interrupted: builds.filter((b) => b.outcome === "interrupted").map((b) => ({ build: b.build, stop: b.stop ?? "" })),
    notReached: builds.filter((b) => b.outcome === "not-reached").length,
    calls: { made: made.length, answered: answered.length, parsed: made.filter((c) => c.outcome === "ok").length, medianMs: percentile(durations, 0.5), p90Ms: percentile(durations, 0.9) },
    valid: { of: judged.length, first: after(1), afterOneRepair: after(2), afterTwoRepairs: after(3), not: judged.length - valid.length, rate: share(valid.length, judged.length) },
    firstFailures: [...first.values()].sort((a, b) => b.builds - a.builds),
    gap: { of: gap.length, declined, builtAnyway: gap.filter((b) => b.outcome === "passed").length, other: gap.filter((b) => b.outcome !== "passed").length - declined },
    partial: { of: partial.length, valid: partial.filter((b) => b.valid).length },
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
    usd: { spent, perValidBuild: valid.length === 0 ? null : spent / valid.length },
    served: {
      models: [...new Set(made.flatMap((c) => (c.model ? [c.model] : [])))].sort(),
      notConfigured: made.filter((c) => c.model !== undefined && !spec.family.test(c.model)).length,
      withoutUsage: made.filter((c) => c.inputTokens === undefined || c.outputTokens === undefined).length,
      neverAnswered: made.length - answered.length,
    },
  };
}

const percent = (rate: number | null) => (rate === null ? "none" : `${(100 * rate).toFixed(1)}%`);
const seconds = (ms: number | null) => (ms === null ? "none" : `${(ms / 1000).toFixed(1)} s`);
const dollars = (usd: number | null) => (usd === null ? "none" : `${usd.toFixed(4)} USD`);
/** Rates are held to their limits without the last digit a division leaves behind. */
const atLeast = (a: number | null, b: number | null) => a !== null && b !== null && a >= b - 1e-9;

/** Section 7's column for a candidate, against the baseline, on this stage's design system. */
function rulesFor(stage: StageId, baseline: ArmSummary, c: ArmSummary): Rule[] {
  const quality = c.arm === "H2";
  const met = (yes: boolean): Verdict => (yes ? "met" : "not met");
  const limitMs = STAGES[stage].reference === "astryx" ? 30_000 : 45_000;
  const costs = quality ? 5 : 0.5;
  const base = baseline.valid.rate;
  return [
    {
      rule: "valid",
      asks: quality ? "at least the baseline's valid rate" : "not more than 10 points below the baseline's valid rate, and at least 85%",
      found: `${percent(c.valid.rate)}, baseline ${percent(base)}`,
      verdict: met(quality ? atLeast(c.valid.rate, base) : atLeast(c.valid.rate, base === null ? null : base - 0.1) && atLeast(c.valid.rate, 0.85)),
    },
    {
      rule: "useful",
      asks: quality ? '"Fits" at least 15 points above the baseline on one design system, or S5 and S4 handled correctly where the baseline does not' : '"Fits" not more than 10 points below the baseline',
      found: quality ? `S5 declined ${c.gap.declined} of ${c.gap.of}, baseline ${baseline.gap.declined} of ${baseline.gap.of}; S4 and "Fits" are the owner's to judge` : "the owner's to judge, with the arm hidden",
      verdict: "needs the owner's rating",
    },
    { rule: "gap", asks: "S5 declined, with what is missing named, in at least 4 of 5", found: `${c.gap.declined} of ${c.gap.of}`, verdict: met(c.gap.declined >= 4) },
    {
      rule: "cost",
      asks: quality ? "a valid build at most 5 times the baseline's cost" : "a valid build at most half the baseline's cost",
      found: `${dollars(c.usd.perValidBuild)}, baseline ${dollars(baseline.usd.perValidBuild)}`,
      verdict: met(c.usd.perValidBuild !== null && baseline.usd.perValidBuild !== null && c.usd.perValidBuild <= costs * baseline.usd.perValidBuild),
    },
    { rule: "time", asks: `90th percentile to a valid screen at most ${limitMs / 1000} s`, found: seconds(c.time.validMs.p90), verdict: met(c.time.validMs.p90 !== null && c.time.validMs.p90 <= limitMs) },
    {
      rule: "integrity",
      asks: "no call answered by another model, none without usage",
      found: `${c.served.notConfigured} by another model, ${c.served.withoutUsage} without usage (${c.served.neverAnswered} never answered)`,
      verdict: met(c.served.notConfigured === 0 && c.served.withoutUsage === 0),
    },
  ];
}

export function summarize(stage: StageId, run: { repetitions: number; synthetic: boolean }, lines: readonly EvidenceLine[]): StageSummary {
  const arms = STAGES[stage].arms.map((arm) => armSummary(arm, run.repetitions, lines));
  const baseline = arms.find((a) => a.arm === "H0")!;
  const synthetic = run.synthetic || lines.some((l) => "synthetic" in l && l.synthetic);
  const decisions = arms
    .filter((a) => a.arm !== "H0")
    .map((a): Decision => {
      const why = synthetic
        ? "synthetic: a stub answered, so these figures are no model's"
        : run.repetitions < REPETITIONS
          ? `the plan decides on five repetitions, and this run has ${run.repetitions}`
          : !baseline.complete || !a.complete
            ? `the stage is incomplete (${[baseline, a].filter((x) => !x.complete).map((x) => x.arm).join(", ")})`
            : undefined;
      return { arm: a.arm, decided: why === undefined, ...(why ? { why } : {}), rules: rulesFor(stage, baseline, a) };
    });
  return { stage, reference: STAGES[stage].reference, synthetic, repetitions: run.repetitions, arms, decisions };
}

export const SYNTHETIC = "SYNTHETIC: NOT A RESULT";

export function renderSummary(s: StageSummary): string {
  const table = (head: string[], rows: Array<Array<string | number>>) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)];
  const per = (label: string, value: (a: ArmSummary) => string | number) => [label, ...s.arms.map(value)];
  const words = (v: Verdict, decided: boolean) => (decided || v === "needs the owner's rating" ? v : s.synthetic ? `computed: ${v} (${SYNTHETIC.toLowerCase()})` : `not decided (so far ${v})`);
  return [
    `# Hosted model benchmark, stage ${s.stage.toUpperCase()} (${s.reference})${s.synthetic ? `: ${SYNTHETIC}` : ""}`,
    "",
    ...(s.synthetic ? [`**${SYNTHETIC}.** A stub in this process answered every call from worked examples. No model ran and nothing was paid. These figures show that the harness records and computes, and nothing about any model.`, ""] : []),
    `${s.repetitions} of the plan's ${REPETITIONS} repetitions. Tasks and rules: EVALUATION-PLAN.md.`,
    "",
    ...table(
      ["", ...s.arms.map((a) => `${a.arm} ${a.label}`)],
      [
        per("Complete", (a) => (a.complete ? "yes" : "no")),
        per("Builds recorded", (a) => `${a.builds}${a.notReached ? ` (refinements not attempted, their screen not being valid: ${a.notReached})` : ""}`),
        per("Cut off after spending", (a) => a.interrupted.map((i) => `${i.build} (${i.stop})`).join(", ") || "none"),
        per("Provider calls: made, answered, parsed", (a) => `${a.calls.made}, ${a.calls.answered}, ${a.calls.parsed}`),
        per("Valid, S5 left out", (a) => `${a.valid.of - a.valid.not} of ${a.valid.of} (${percent(a.valid.rate)})`),
        per("At the first attempt; after one repair; after two; not valid", (a) => `${a.valid.first}; ${a.valid.afterOneRepair}; ${a.valid.afterTwoRepairs}; ${a.valid.not}`),
        per("First attempts refused by", (a) => a.firstFailures.map((f) => `${f.gate} ${f.rule} ×${f.builds}`).join(", ") || "none"),
        per("S5, the gap: declined and named; built anyway; other", (a) => `${a.gap.declined}; ${a.gap.builtAnyway}; ${a.gap.other} of ${a.gap.of}`),
        per("S4, the partial: valid (its honesty is the owner's to judge)", (a) => `${a.partial.valid} of ${a.partial.of}`),
        per("Emitted and checked, A2UI 0.9.1", (a) => `${a.emission["0.9.1"].passed} of ${a.emission["0.9.1"].of}`),
        per("Emitted and checked, A2UI 1.0", (a) => `${a.emission["1.0"].passed} of ${a.emission["1.0"].of}`),
        per("A provider call: median, 90th percentile", (a) => `${seconds(a.calls.medianMs)}, ${seconds(a.calls.p90Ms)}`),
        per("To a valid screen, pacing left out: median, 90th percentile", (a) => `${seconds(a.time.validMs.median)}, ${seconds(a.time.validMs.p90)}`),
        per("Tokens in, out (thinking is inside out, and not reported apart)", (a) => `${a.tokens.input}, ${a.tokens.output}`),
        per("Calls past the model's price step", (a) => a.tokens.callsPastPriceStep),
        per("Spent, unproven calls at their bound", (a) => dollars(a.usd.spent)),
        per("For each valid build", (a) => dollars(a.usd.perValidBuild)),
        per("Served by", (a) => a.served.models.join(", ") || "none"),
      ],
    ),
    "",
    "S5 has no valid screen, so it is outside the valid rate and has its own rule; what it cost is inside the cost of a valid build.",
    ...s.decisions.flatMap((d) => [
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
