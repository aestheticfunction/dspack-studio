/**
 * How often the interval of interval.ts holds the true figure, on made-up arms: `npx tsx` this file from
 * packages/block-bench. No model and no cost. The numbers are in A7-BENCHMARK-ADDENDUM.md, section 4.
 *
 * A build's cost varies by its task, by its number of attempts and by chance; a failed screen blocks its refinement; a
 * call nobody answers costs a whole reservation. The true cost of a valid build is the same arm's over 40,000 repetitions.
 */
import { costInterval, ratioInterval } from "../../../../../../packages/block-bench/live/benchmark/interval";
import type { TaskId } from "../../../../../../packages/block-bench/live/benchmark/plan";

/** A small seeded generator, so that the figures come out the same every time. */
let state = 1;
const random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

/** `reserved` is in valid builds of the first arm below: what one costs, repairs and failures and S5 in it. */
interface Arm { valid: number; first: number; spread: number; silent: number; reserved: number; scale: number }
type Line = { task: TaskId; repetition: number; usd: number; valid: boolean; silent?: true };
let validBuild = 1;
const SCREENS: ReadonlyArray<[TaskId, number]> = [["S1", 1], ["S2", 1.4], ["S3", 0.7], ["S4", 0.9]];

function repetition(a: Arm, r: number): Line[] {
  const cost = (size: number) => a.scale * size * Math.exp(a.spread * normal());
  const one = (task: TaskId, size: number): Line => {
    if (random() < a.silent) return { task, repetition: r, usd: cost(size) + a.reserved * validBuild * a.scale, valid: false, silent: true };
    const valid = random() < a.valid;
    const attempts = !valid ? 3 : random() < a.first ? 1 : random() < 0.7 ? 2 : 3;
    return { task, repetition: r, usd: Array.from({ length: attempts }, () => cost(size)).reduce((x, y) => x + y), valid };
  };
  const lines: Line[] = [];
  for (const [task, size] of SCREENS) {
    const screen = one(task, size);
    lines.push(screen);
    if (task !== "S4" && screen.valid) lines.push(one(task.replace("S", "R") as TaskId, 1.5 * size));
  }
  lines.push({ task: "S5", repetition: r, usd: cost(0.3), valid: false }, { task: "J1", repetition: r, usd: cost(0.3), valid: false });
  for (let step = 0; step < 5; step++) lines.push(one("J1", 1));
  return lines;
}
const truth = (a: Arm) => {
  const lines = Array.from({ length: 40_000 }, () => repetition(a, 1)).flat();
  return lines.reduce((sum, l) => sum + l.usd, 0) / lines.filter((l) => l.valid).length;
};

const arm = (more: Partial<Arm>): Arm => ({ valid: 0.95, first: 0.8, spread: 0.35, silent: 0, reserved: 0, scale: 1, ...more });
const CASES: ReadonlyArray<[string, Arm]> = [
  ["95% valid, 80% at the first attempt", arm({})],
  ["85% valid, 60% at the first attempt", arm({ valid: 0.85, first: 0.6 })],
  ["95% valid, costs spread twice as wide", arm({ spread: 0.7 })],
  // 4 to 8 times a valid build is what one request reserves on most arms, 12 to 26 on H1 in stage B (--stage b, plan mode).
  ...[4, 8, 12, 22].map((times): [string, Arm] => [`95% valid, one build in 65 with a call never answered, at ${times} times a valid build`, arm({ silent: 1 / 65, reserved: times })]),
];
const RUNS = 4000;
const drawn = (a: Arm) => Array.from({ length: 5 }, (_, i) => repetition(a, i + 1)).flat();
const holds = (i: { low: number; high: number }, value: number) => i.low <= value && value <= i.high;
const base = arm({});
const baseTruth = truth(base);
validBuild = baseTruth;
const percent = (part: number, of: number) => (of === 0 ? "none" : `${((100 * part) / of).toFixed(1)}%`);
for (const [name, a] of CASES) {
  const [t, cheap] = [truth(a), arm({ ...a, scale: 0.4 })];
  let [two, width] = [0, 0];
  // Whether the drawn stage had a call nobody answered: [held, drawn].
  const by = { without: [0, 0], with: [0, 0] };
  for (let k = 0; k < RUNS; k++) {
    const lines = drawn(a);
    const i = costInterval(lines, 5)!;
    const which = by[lines.some((l) => l.silent) ? "with" : "without"];
    which[1]!++;
    if (holds(i, t)) which[0]!++;
    width += (i.high - i.low) / 2 / i.value;
    if (holds(ratioInterval(costInterval(drawn(cheap), 5)!, costInterval(drawn(base), 5)!, 5), (0.4 * t) / baseTruth)) two++;
  }
  const split = a.silent > 0 ? ` (with one or more in the stage ${percent(by.with[0]!, by.with[1]!)}, with none ${percent(by.without[0]!, by.without[1]!)})` : "";
  console.log(`${name}: holds the arm's true cost in ${percent(by.with[0]! + by.without[0]!, RUNS)}${split}, about ±${((100 * width) / RUNS).toFixed(0)}%; the ratio to a baseline in ${percent(two, RUNS)}`);
}
