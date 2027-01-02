/**
 * SW-1 (docs/repositioning/d1-publication/functional/STALE-WRITES.md): **a page writes a stored record only if that record is
 * still what this page last read or last successfully wrote.** Otherwise it writes nothing, says that another tab or window
 * changed it and that this change was not saved, and asks for a reload. A truthful refusal: nothing is merged, nothing
 * reloads by itself, and nothing new is stored.
 *
 * - **What is compared is the stored text**, with the text this page last read or last wrote, never with what the page
 *   holds: a page whose own write failed holds more than is stored, and no other tab did that.
 * - **Nothing is awaited between the comparison and the write**, and no lock is taken for a project's own records, so a
 *   journey's edit still changes the page, and the store, in the same step.
 * - **Two tabs can still save at the same moment, which lasts as long as the other tab is busy.** Both comparisons then pass,
 *   and the later write replaces the earlier. That is not prevented here; it is said, for as long as the page is open
 *   (F-1, external-changes.ts). The list of projects looks for a moment after each change of its own (`stillKept`).
 *
 * Compositions keep what they read with the library they loaded (runtime.ts, `stored.read`), since the workspace loads it
 * anew each time it opens. Journeys and screens are read once, when the project opens; what was read then is kept here.
 *
 * **Only the experimental build has this module.** state.tsx needs it at once (a journey's edit cannot wait for a chunk), so
 * it takes it with a `require` in the true arm of the literal flag, which a default build folds away with everything it
 * names; project-list.ts, web-locks.ts and external-changes.ts the same. It is here, beside the stores it guards, and not in the experimental
 * directory, which application code may reach by a guarded `import()` only (lib/experimental-guard.mjs). That these stay
 * behind the flag is checked in stale-writes.test.ts, and in the built artifact.
 */
import { opened, wroteHere } from "./external-changes";

/** projects.ts's key for the list of projects. */
const LIST = "composer.projects.v1";

export type OwnKind = "journeys" | "screens";
/** flows.ts's and projects.ts's own keys, which neither exports (an unused export changes the default build). */
const KEYS: Record<OwnKind, (project: string) => string> = {
  journeys: (id) => `composer.project.flows.${id}`,
  screens: (id) => `composer.project.examples.${id}`,
};

type Readable = { getItem(key: string): string | null };
const browser = (): Readable | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};
/** The stored text, null when there is none, and undefined when storage refuses the read. */
function textOf(key: string, from: Readable | null = browser()): string | null | undefined {
  try {
    return from ? from.getItem(key) : undefined;
  } catch {
    return undefined;
  }
}

/* ------------------------------------------------------------------ the words */

/** "… changed in another tab or window after this page loaded. Reload the page to see what is saved": no full stop. */
export const changedElsewhere = (what: string) => `${what} changed in another tab or window after this page loaded. Reload the page to see what is saved`;
export const REMOVED_ELSEWHERE = "This project was removed in another tab or window after this page loaded. Reload the page to see what is saved";
/** What this page never read, it can't compare with: storage was refused when it opened. No other tab is named for that (F-1). */
export const notReadHere = (what: string) => `${what} could not be read when this page loaded. Reload the page to see what is saved`;

/* ------------------------------------------------------------------ whether the project is still there */

/**
 * Whether the list of projects, as stored now, still has this project. Null when it cannot say: the list cannot be read, or
 * there is none at all (a browser that has a project has a list). A list that cannot be read is never taken for a removal.
 */
export function isListed(project: string, from: Readable | null = browser()): boolean | null {
  const text = textOf(LIST, from);
  if (typeof text !== "string") return null;
  try {
    const all = JSON.parse(text) as unknown;
    return Array.isArray(all) ? all.some((p) => !!p && typeof p === "object" && (p as { id?: unknown }).id === project) : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ journeys and screens */

const held = new Map<string, string | null | undefined>();

/** The project is being opened: what is stored now is what this page reads. Called before the application reads it. */
export function reading(project: string): void {
  for (const key of Object.values(KEYS)) held.set(key(project), textOf(key(project)));
  opened(project);
}

/** Why this page may not write the project's journeys or screens now, as sentences; null when it may. */
export function refusal(project: string, kind: OwnKind): string | null {
  if (isListed(project) === false) return `${REMOVED_ELSEWHERE}. This change was not saved.`;
  const key = KEYS[kind](project);
  const now = textOf(key);
  // Storage that refuses the read refuses the write too, and that is said as it always was.
  if (now === undefined || !held.has(key) || now === held.get(key)) return null;
  if (held.get(key) === undefined) return `${notReadHere(`This project’s ${kind}`)}. This change was not saved.`;
  return `${changedElsewhere(`This project’s ${kind}`)}. This change was not saved.`;
}

/** This page has just written them. */
export function wrote(project: string, kind: OwnKind): void {
  const key = KEYS[kind](project);
  held.set(key, textOf(key));
  wroteHere(project, kind, held.get(key));
}

/* ------------------------------------------------------------------ one change at a time in this page */

const lanes = new Map<string, Promise<unknown>>();
/**
 * Runs `work` once everything this page began before it, for the same context's compositions, is done. An edit is validated
 * before it is stored, and another may be begun meanwhile: a draft made, a composition started, the workspace left and
 * opened again, a screen converted in Build. Each then starts from what the one before it stored, so a page is never told
 * that another tab made its own change. `work` never waits for another of its own kind.
 */
export function afterOwn<T>(context: string, work: () => Promise<T>): Promise<T> {
  const run = (lanes.get(context) ?? Promise.resolve()).then(work);
  lanes.set(context, run.catch(() => undefined));
  return run;
}

/* ------------------------------------------------------------------ the same moment */

/**
 * For the list of projects only; a project's own records are watched for as long as the page is open (external-changes.ts).
 * How long after its own write a page takes a change by another tab for one made at the same moment. Long beside the time
 * a write takes to reach another tab that is not busy, and short beside what it takes to load a page, see that write and
 * change something: a tab that did that is not told it overwrote anything.
 */
const MOMENT_MS = 1_000;
/** The look at the end comes this much later than asked at most, in a page that is neither busy nor suspended. */
const LATE_MS = 250;

interface Look {
  where: string;
  text: string;
  late: string;
  until: number;
  stands: () => boolean;
}
const looks = new Map<string, Look>();
type Told = (lost: { where: string; text: string }) => boolean;
const listeners: Told[] = [];

function look(): void {
  const now = Date.now();
  for (const l of [...looks.values()]) {
    if (!l.stands()) {
      looks.delete(l.where);
      // The last to ask is the nearest to what was being edited (the workspace on screen, else the application).
      // F-1: a page that was suspended or busy looks late, and what it finds then need not have been at the same moment.
      for (const told of [...listeners].reverse()) if (told({ where: l.where, text: now > l.until + LATE_MS ? l.late : l.text })) break;
    } else if (now >= l.until) looks.delete(l.where);
  }
}

/**
 * After a write: for a moment, whether what was written is still what is stored. If another tab's write replaced it, those
 * listening are told, once. `where` names one thing this page writes; its next write of it replaces the question. `late` is
 * said instead of `text` when the look itself comes late: it names no moment.
 */
export function stillKept(where: string, stands: () => boolean, text: string, late: string): void {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
  // Asked again each time; the browser keeps one.
  window.addEventListener("storage", look);
  looks.set(where, { where, text, late, until: Date.now() + MOMENT_MS, stands });
  // The browser says when another tab's write arrives. Asked once more at the end, in case it did not.
  setTimeout(() => {
    look();
    if (looks.size === 0) window.removeEventListener("storage", look);
  }, MOMENT_MS + 20);
}

/** Be told when a write of this page was replaced. Answer true when it was said; otherwise the one who asked before is told. */
export function onReplaced(told: Told): () => void {
  listeners.push(told);
  return () => {
    const at = listeners.lastIndexOf(told);
    if (at >= 0) listeners.splice(at, 1);
  };
}
