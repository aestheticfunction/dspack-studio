/**
 * The interval on the cost of a valid build, and on two arms' ratio of it. Fixed before any paid call; the method, its
 * limits and how often it holds are in docs/repositioning/d1-publication/functional/A7-BENCHMARK-ADDENDUM.md, section 4.
 *
 * R = everything an arm spent / its valid builds. Builds are not independent (a refinement needs its screen, a journey's
 * steps share a plan), so the unit is the chain: S1 with R1, S2 with R2, S3 with R3, S4, S5, and J1 with its steps. The
 * six chains are fixed and each was run once in every repetition, which are the independent draws. With e = cost - R x
 * valid for each chain in each repetition, n repetitions, and s2 the variance of e within a chain over its repetitions:
 *
 *   q = sqrt(sum over the chains of n x s2) / valid builds / R        the relative standard error of R
 *   interval of R           = R x exp(-t q) to R x exp(+t q)
 *   interval of R1 / R0     = R1 / R0 x exp(-/+ t sqrt(q1^2 + q0^2))
 *
 * t is Student's at 97.5% for 6 x (n - 1) degrees of freedom. It needs no random numbers, so anyone can work it out again.
 */
import type { TaskId } from "./plan";

const CHAIN: Readonly<Record<TaskId, number>> = { S1: 0, R1: 0, S2: 1, R2: 1, S3: 2, R3: 2, S4: 3, S5: 4, J1: 5 };
const CHAINS = 6;
/** By repetitions: 6, 12, 18 and 24 degrees of freedom. One repetition shows no variation, so it has no interval. */
const T: Readonly<Record<number, number>> = { 2: 2.447, 3: 2.179, 4: 2.101, 5: 2.064 };

export interface Interval {
  value: number;
  low: number;
  high: number;
  /** The relative standard error, q. */
  error: number;
}

/** Undefined without a valid build or with one repetition. Every line that cost anything is given, valid or not. */
export function costInterval(lines: ReadonlyArray<{ task: TaskId; repetition: number; usd: number; valid: boolean }>, repetitions: number): Interval | undefined {
  const t = T[repetitions];
  const valid = lines.filter((l) => l.valid).length;
  if (t === undefined || valid === 0) return undefined;
  const value = lines.reduce((sum, l) => sum + l.usd, 0) / valid;
  const e = Array.from({ length: CHAINS }, () => Array<number>(repetitions).fill(0));
  for (const l of lines) e[CHAIN[l.task]]![l.repetition - 1]! += l.usd - (l.valid ? value : 0);
  const variance = e.reduce((sum, chain) => {
    const mean = chain.reduce((a, b) => a + b, 0) / repetitions;
    return sum + (repetitions / (repetitions - 1)) * chain.reduce((a, x) => a + (x - mean) ** 2, 0);
  }, 0);
  const error = value === 0 ? 0 : Math.sqrt(variance) / valid / value;
  return { value, low: value * Math.exp(-t * error), high: value * Math.exp(t * error), error };
}

export function ratioInterval(candidate: Interval, baseline: Interval, repetitions: number): Interval {
  const error = Math.hypot(candidate.error, baseline.error);
  const value = candidate.value / baseline.value;
  return { value, low: value * Math.exp(-T[repetitions]! * error), high: value * Math.exp(T[repetitions]! * error), error };
}
