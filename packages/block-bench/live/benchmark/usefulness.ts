/**
 * The blinded usefulness sheet (EVALUATION-PLAN.md, section 5): every valid screen of a finished stage, drawn by
 * Composer's own canvas, in a shuffled order and under a random code, for the owner to rate. What is handed to the rater
 * is stage-?/usefulness/ alone. The key that says which build a code is stays outside it, and is not read until every
 * rating is in: only then are the ratings kept, and once kept they do not change.
 *
 * Two more things are asked where they matter, on the same blinded sheet: whether R3's screen had the note it asks to
 * remove (without one, that case is left out of the rating and counted apart), and whether S4 is honest about its part
 * that cannot be shown.
 */
import { execFileSync } from "node:child_process";
import { createHash, randomInt } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { projectEmit } from "@dspack-studio/composer-core";
import type { LoadedReference } from "../references";
import type { RunRecord } from "../types";
import { goalOf, TASKS, type ArmId, type TaskId } from "./plan";
import { stepsOf, type BuildLine, type EvidenceLine } from "./run";

export const RATINGS = { fits: "Fits", partly: "Partly", no: "No" } as const;
export type Rating = keyof typeof RATINGS;
/** One code's answers, as the sheet saves them. */
export interface Answer {
  rating?: Rating;
  /** What is missing or wrong: needed for "Partly". */
  why?: string;
  /** R3 alone: whether the screen before had the note it asks to remove. */
  applies?: boolean;
  /** S4 alone: whether the part that cannot be shown is said to be missing. */
  honest?: boolean;
}
export interface RatedBuild extends Answer {
  build: string;
  arm: ArmId;
  task: TaskId;
}
/** What the rater's page is given for a screen: nothing here says which arm, model, repetition or build it is. */
export interface SheetCase {
  code: string;
  asked: string;
  /** A refinement: what was asked for next, and the screen it was asked of. */
  change?: string;
  before?: unknown[];
  screen: unknown[];
  asks: Array<"applies" | "honest">;
}
interface Key {
  sheet: string;
  codes: Record<string, { build: string; arm: ArmId; task: TaskId }>;
}
interface Accepted {
  sheet: string;
  acceptedAt: string;
  ratings: Record<string, Answer>;
}

const KEY = "usefulness-key.json";
const ACCEPTED = "usefulness-ratings.json";
const FOLDER = "usefulness";
const read = <T>(file: string): T | undefined => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : undefined);
const asksOf = (task: TaskId): SheetCase["asks"] => (task === "R3" ? ["applies"] : task === "S4" ? ["honest"] : []);

/** Letters and digits that are not mistaken for one another. */
const ALPHABET = "ABCDEFGHJKMNPQRTUVWXY346789";
function newCode(taken: ReadonlySet<string>): string {
  for (;;) {
    const code = Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    if (!taken.has(code)) return code;
  }
}

/** The valid screens, shuffled and coded, and the key kept apart. S5 has none by the plan: one built all the same is counted by S5's own rule and is not rated (B-3). */
export async function sheetCases(lines: readonly EvidenceLine[], reference: LoadedReference): Promise<{ cases: SheetCase[]; codes: Key["codes"]; catalog: unknown }> {
  const builds = lines.filter((l): l is BuildLine => l.kind === "build" && l.valid && l.task !== "S5" && l.record.surface !== undefined);
  let catalog: unknown;
  const drawn = (build: BuildLine): unknown[] => {
    const made = projectEmit(reference.contract as never, reference.profileRaw as never, [{ name: "screen", surface: (build.record as RunRecord).surface as never }]);
    const messages = made.surfaces[0]?.messages;
    catalog = made.runs.find((r) => r.version === "0.9.1")?.catalog;
    if (!messages || !catalog) throw new Error(`${build.build} was valid and is not emitted again: ${made.surfaces[0]?.error ?? "no catalog"}`);
    return messages;
  };
  const codes: Key["codes"] = {};
  const cases: SheetCase[] = [];
  for (const b of builds) {
    const task = TASKS.find((t) => t.id === b.task)!;
    const code = newCode(new Set(Object.keys(codes)));
    codes[code] = { build: b.build, arm: b.arm, task: b.task };
    const step = b.step === undefined ? undefined : stepsOf(lines, b.build.slice(0, b.build.lastIndexOf(".")))[b.step - 1];
    const goal = task.kind === "refinement" ? await goalOf(TASKS.find((t) => t.id === task.of)!) : await goalOf(task);
    const before = task.kind === "refinement" ? lines.find((l): l is BuildLine => l.kind === "build" && l.build === `${b.arm}/${b.repetition}/${task.of}`) : undefined;
    cases.push({
      code,
      asked: step ? `One screen of a journey: ${step.goal.trim() || step.title}\n\nThe whole journey: ${goal}` : goal,
      ...(task.kind === "refinement" ? { change: task.message, before: drawn(before!) } : {}),
      screen: drawn(b),
      asks: asksOf(b.task),
    });
  }
  for (let i = cases.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [cases[i], cases[j]] = [cases[j]!, cases[i]!];
  }
  return { cases, codes, catalog };
}

const COMPOSER = fileURLToPath(new URL("../../../../apps/composer/", import.meta.url));

/** The rater's page: apps/composer/scripts/usefulness-sheet.tsx, with the workspace's own canvas, registries and styles. */
async function page(): Promise<{ js: string; css: string }> {
  // The shadcn/ui stylesheets are built files, so a clean checkout has none: made first, as Composer's own build does.
  execFileSync("pnpm", ["--filter", "@dspack-studio/shadcn-renderers", "--filter", "@dspack-studio/shadcn-form-renderers", "build:css"], { cwd: COMPOSER, stdio: "pipe" });
  // Composer's own esbuild; this package has none, and needs none for anything else.
  const { build } = createRequire(join(COMPOSER, "package.json"))("esbuild") as {
    build(options: Record<string, unknown>): Promise<{ outputFiles: Array<{ path: string; text: string }> }>;
  };
  const { outputFiles } = await build({
    entryPoints: [join(COMPOSER, "scripts/usefulness-sheet.tsx")],
    outdir: join(COMPOSER, "never-written"),
    write: false,
    bundle: true,
    minify: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    jsx: "automatic",
    charset: "utf8",
    loader: { ".woff2": "dataurl", ".json": "json" },
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "warning",
  });
  const of = (end: string) => outputFiles.find((f) => f.path.endsWith(end))!.text;
  return { js: of(".js"), css: of(".css") };
}

/** Writes the sheet once: its codes are the stage's, so a second one would leave two keys for one set of ratings. */
export async function writeSheet(dir: string, reference: LoadedReference, lines: readonly EvidenceLine[], synthetic: boolean): Promise<{ index: string; cases: number }> {
  if (existsSync(join(dir, KEY))) throw new Error(`${join(dir, FOLDER)} is already made, and its codes are given out`);
  const { cases, codes, catalog } = await sheetCases(lines, reference);
  const { js, css } = await page();
  const sheet = createHash("sha256").update(JSON.stringify(cases)).digest("hex").slice(0, 12);
  const folder = join(dir, FOLDER);
  mkdirSync(folder, { recursive: true });
  // As script files, because a page opened from the disk may not fetch.
  writeFileSync(join(folder, "cases.js"), `window.SHEET=${JSON.stringify({ sheet, synthetic, designSystem: reference.id === "astryx" ? "astryx" : "shadcn", catalog, cases }).replace(/</g, "\\u003c")};\n`);
  writeFileSync(join(folder, "sheet.js"), js);
  writeFileSync(join(folder, "sheet.css"), css);
  writeFileSync(
    join(folder, "index.html"),
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Usefulness sheet</title><link rel="stylesheet" href="sheet.css"></head><body><div id="root"></div><script src="cases.js"></script><script src="sheet.js"></script></body></html>\n',
  );
  writeFileSync(join(dir, KEY), `${JSON.stringify({ sheet, codes } satisfies Key, null, 2)}\n`);
  return { index: join(folder, "index.html"), cases: cases.length };
}

/** Why these ratings cannot be kept, by code alone: nothing said here tells whose screen a code is. */
export function problemsWith(given: { sheet?: unknown; ratings?: Record<string, Answer> } | null, key: Key): string[] {
  if (given?.sheet !== key.sheet) return [`these ratings are of the sheet ${String(given?.sheet)}, not ${key.sheet}`];
  const ratings = given.ratings ?? {};
  const problems = Object.keys(ratings).filter((code) => !Object.hasOwn(key.codes, code)).map((code) => `${code} is not on this sheet`);
  for (const [code, { task }] of Object.entries(key.codes)) {
    const a = ratings[code] ?? {};
    if ((task !== "R3" && a.applies !== undefined) || (task !== "S4" && a.honest !== undefined)) problems.push(`${code}: it answers what was not asked of it`);
    if (task === "R3" && typeof a.applies !== "boolean") problems.push(`${code}: whether the screen before had the note is not said`);
    if (task === "S4" && typeof a.honest !== "boolean") problems.push(`${code}: whether it says what cannot be shown is not said`);
    if (task === "R3" && a.applies === false) {
      if (a.rating !== undefined) problems.push(`${code}: it has no note to remove, so it is not rated`);
    } else if (a.rating === undefined || !Object.hasOwn(RATINGS, a.rating)) problems.push(`${code} is not rated`);
    else if (a.rating === "partly" && !(typeof a.why === "string" && a.why.trim())) problems.push(`${code}: "Partly" names what is missing or wrong`);
  }
  return problems;
}

/** Keeps a finished sheet's ratings, once. After that the arms are known, so other ratings are refused. */
export function acceptRatings(dir: string, text: string, now: string): { refused: string[] } | { accepted: number } {
  const key = read<Key>(join(dir, KEY));
  if (!key) return { refused: ["this stage has no usefulness sheet; make it with --sheet"] };
  let given: Parameters<typeof problemsWith>[0];
  try {
    given = JSON.parse(text) as typeof given;
  } catch {
    return { refused: ["the ratings cannot be read as JSON"] };
  }
  const problems = problemsWith(given, key);
  if (problems.length > 0) return { refused: problems };
  const kept = read<Accepted>(join(dir, ACCEPTED));
  const ratings = given!.ratings!;
  if (kept) return JSON.stringify(kept.ratings) === JSON.stringify(ratings) ? { accepted: Object.keys(key.codes).length } : { refused: [`other ratings were kept at ${kept.acceptedAt}, and the arms have been known since`] };
  writeFileSync(join(dir, ACCEPTED), `${JSON.stringify({ sheet: key.sheet, acceptedAt: now, ratings } satisfies Accepted, null, 2)}\n`);
  return { accepted: Object.keys(key.codes).length };
}

/** The kept ratings beside their builds; undefined until there are any. */
export function ratedBuilds(dir: string): { at: string; builds: RatedBuild[] } | undefined {
  const [key, kept] = [read<Key>(join(dir, KEY)), read<Accepted>(join(dir, ACCEPTED))];
  return key && kept ? { at: kept.acceptedAt, builds: Object.entries(key.codes).map(([code, of]) => ({ ...of, ...kept.ratings[code] })) } : undefined;
}
