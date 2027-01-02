/**
 * SW-1 (docs/repositioning/d1-publication/functional/STALE-WRITES.md, section 4): every change this build makes to the list
 * of projects outside a restore: create, rename, open, duplicate, remove. Each waits for the list's own lock
 * (`REGISTRY_LOCK`, web-locks.ts), reads the list as stored then, and changes one entry of it (project-registry.ts). So two
 * tabs' projects both survive, an entry this build does not recognize is kept as it was, and a list that could not be
 * written is said, never taken for done.
 *
 * - **What runs holding the lock awaits nothing.** A holder never asks for it again: opening a project does not wait for
 *   the lock at all (`opened`), so a restore that opens its project while it holds the lock cannot wait for itself.
 * - **No Web Locks, or a browser that refuses them:** the same is done without waiting for a turn, as before SW-1, so
 *   projects are still made and opened. Two tabs can then change the list at the same moment; the page looks again
 *   (page-writes.ts, `stillKept`), and says so if its change was lost. The same look is taken with the lock, because a tab
 *   of another build changes the list without it.
 * - **A lock that is not given in `WAIT_MS`:** nothing is changed, and the page says so.
 *
 * Only the experimental build has this module: state.tsx reaches it behind the literal flag (page-writes.ts says how).
 */
import { addProjectEntry, changeProjectEntry, readProjectEntry, removeProjectEntry } from "./project-registry";
import type { ProjectSource, StoredProject } from "./projects";
import { removedHere, renamedHere } from "./external-changes";
import { changedElsewhere, isListed, stillKept } from "./page-writes";
import { browserLocks, REGISTRY_LOCK } from "./web-locks";

/** Long beside what any holder does (one read and one write of the list), and short beside a person's patience. */
const WAIT_MS = 10_000;
/** How often an opening asks again for a lock that is not free. */
const AGAIN_MS = 200;

export type ListResult = { ok: true; project: StoredProject } | { ok: false; words: string };

const quoted = (name: string) => `“${name}”`;
const BUSY = "another tab or window has not finished changing the list of projects. Close the other tabs of Composer, then try again";
const GONE = "it was removed in another tab or window after this page loaded. Reload the page to see what is saved";
/** Why the list was not changed, in words that end a sentence. */
function why(failed: { code: string; reason: string }): string {
  switch (failed.code) {
    case "absent":
      return GONE;
    case "unreadable":
      return "the list of projects can’t be read, so it was left as it is";
    case "unavailable":
      return "this browser keeps nothing for this page";
    case "commit-unconfirmed":
      return "the list of projects did not keep it. Reload the page to see what is saved";
    default:
      return /quota/i.test(failed.reason) ? "this browser’s storage is full. Remove something you no longer need, then try again" : "this browser could not write the list of projects";
  }
}

/** Runs `work` in its turn. Not in its turn, without Web Locks. Null: the lock was not given in time, and it did not run. */
async function inTurn<T>(work: () => T): Promise<{ value: T } | null> {
  const locks = browserLocks();
  let ran: { value: T } | null = null;
  const run = async () => void (ran = { value: work() });
  if (locks) {
    try {
      await locks.exclusive(REGISTRY_LOCK, run, { giveUpAfter: WAIT_MS });
      return ran;
    } catch (e) {
      if (ran) return ran;
      if ((e as { name?: unknown } | null)?.name === "TimeoutError") return null;
    }
  }
  await run();
  return ran;
}

function mintId(): string {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  } catch {
    /* below */
  }
  return `p_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

/** The keys a project's own content has beside its compositions' records (projects.ts, flows.ts, block-provenance.ts). */
const CONTENT = ["vocab", "examples", "flows", "blocks"];
const contentKey = (kind: string, id: string) => `composer.project.${kind}.${id}`;
function dropContent(id: string): void {
  for (const kind of CONTENT) {
    try {
      window.localStorage.removeItem(contentKey(kind, id));
    } catch {
      /* best-effort cleanup, as projects.ts */
    }
  }
}
/** Writes what a new project starts with. Nothing of it stays when any of it cannot be kept. */
function putContent(id: string, content: Record<string, string>): { code: string; reason: string } | null {
  try {
    for (const [kind, text] of Object.entries(content)) window.localStorage.setItem(contentKey(kind, id), text);
    return null;
  } catch (e) {
    dropContent(id);
    return { code: "not-written", reason: e instanceof Error ? `${e.name}: ${e.message}` : "unknown" };
  }
}

/** Lists a new project with its content, in this turn. The content first: a listed project never lacks it. */
function list(fields: { name: string; description: string; source: ProjectSource }, content: Record<string, string>): { ok: true; project: StoredProject } | { ok: false; code: string; reason: string } {
  const now = Date.now();
  const project: StoredProject = { id: mintId(), name: fields.name, description: fields.description, source: fields.source, createdAt: now, updatedAt: now, lastOpenedAt: now };
  const failed = putContent(project.id, content);
  if (failed) return { ok: false, ...failed };
  const added = addProjectEntry(project);
  // Written but not read back: whether it is listed is not known, so its content stays (S-1, project-registry.ts).
  if (!added.ok && added.code !== "commit-unconfirmed") dropContent(project.id);
  return added;
}

/** What is said of a change that another tab's replaced: at the same moment, or at some time since (page-writes.ts, `stillKept`). */
const [AT_ONCE, SINCE] = ["changed the list of projects at the same moment", "has changed the list of projects since"] as const;
const lostFromList = (name: string, was: "created" | "duplicated") => (when: string) => `${quoted(name)} was ${was === "created" ? "created" : "made"}, but another tab or window ${when}, and it is not in the list now.`;
function added(r: { value: ReturnType<typeof list> } | null, name: string, was: "created" | "duplicated"): ListResult {
  if (!r) return { ok: false, words: `${quoted(name)} was not ${was}: ${BUSY}.` };
  if (!r.value.ok) return { ok: false, words: `${quoted(name)} was not ${was}: ${why(r.value)}.` };
  const { project } = r.value;
  const lost = lostFromList(project.name, was);
  stillKept(`list:${project.id}`, () => isListed(project.id) !== false, lost(AT_ONCE), lost(SINCE));
  return { ok: true, project };
}

/** A new project, as projects.ts makes one, with what it starts with (an example's kept screens), if anything. */
export async function create(input: { name: string; description?: string; source: ProjectSource }, screens: readonly unknown[] = []): Promise<ListResult> {
  const name = input.name.trim() || "Untitled project";
  const content: Record<string, string> = screens.length > 0 ? { examples: JSON.stringify(screens) } : {};
  const r = added(await inTurn(() => list({ name, description: (input.description ?? "").trim(), source: input.source }, content)), name, "created");
  if (r.ok) justMade = r.project.id;
  return r;
}

/** A copy of a project as it is stored now: its entry, and its vocabulary, screens, journeys and block information. */
export async function duplicate(id: string, shown: string): Promise<ListResult> {
  const r = await inTurn((): ReturnType<typeof list> => {
    const original = readProjectEntry(id);
    if (!original.ok) return original;
    const { name, description, source } = original.project;
    const content: Record<string, string> = {};
    for (const kind of CONTENT) {
      const text = window.localStorage.getItem(contentKey(kind, id));
      if (text !== null) content[kind] = text;
    }
    return list({ name: `${name} copy`, description: description ?? "", source }, content);
  });
  return added(r, shown, "duplicated");
}

/**
 * `shown`: the name this page shows. Another tab's rename since is not replaced: a name is a stored value like any other, and
 * this page no longer holds what it read. The name asked for, already there, is no conflict (a name given by Enter is given
 * again as its field goes).
 */
export async function rename(id: string, to: string, shown: string): Promise<ListResult> {
  const name = to.trim();
  const r = await inTurn(() => {
    const changed = changeProjectEntry(id, (entry) => (entry.name !== shown && entry.name !== name ? null : { ...entry, name: name || entry.name, updatedAt: Date.now() }));
    if (changed.ok && changed.project) renamedHere(id, changed.project.name);
    return changed;
  });
  const not = (because: string): ListResult => ({ ok: false, words: `${quoted(shown)} was not renamed: ${because}.` });
  if (!r) return not(BUSY);
  if (!r.value.ok) return not(r.value.code === "declined" ? changedElsewhere("its name was") : why(r.value));
  const project = r.value.project!;
  const lost = (when: string) => `${quoted(shown)} was renamed, but another tab or window ${when}, so its new name may not be kept. Reload the page to see what is saved.`;
  stillKept(`list:${id}`, () => nameNow(id) === project.name, lost(AT_ONCE), lost(SINCE));
  return { ok: true, project };
}
const nameNow = (id: string): string | null => {
  const now = readProjectEntry(id);
  return now.ok ? now.project.name : null;
};

/** Takes a project off the list, then its content. Nothing of it is touched when the list could not be written. */
export async function remove(id: string, shown: string): Promise<{ ok: true } | { ok: false; words: string }> {
  const r = await inTurn(() => {
    const removed = removeProjectEntry(id);
    // Another tab took it off already: what it left here, if anything, goes as it would have.
    if (removed.ok || removed.code === "absent") {
      removedHere(id);
      dropContent(id);
    }
    return removed;
  });
  if (!r) return { ok: false, words: `${quoted(shown)} was not removed: ${BUSY}.` };
  if (!r.value.ok && r.value.code !== "absent") return { ok: false, words: `${quoted(shown)} was not removed: ${why(r.value)}.` };
  const back = (when: string) => `${quoted(shown)} was removed, but another tab or window ${when}, and it is in the list again. Remove it once more.`;
  stillKept(`list:${id}`, () => isListed(id) !== true, back(AT_ONCE), back(SINCE));
  return { ok: true };
}

const stamp = (id: string) => changeProjectEntry(id, (entry) => ({ ...entry, lastOpenedAt: Date.now() }));
let opening = 0;
let holding = false;
/** The project this page has just made and not opened yet: its entry already says when it was opened. */
let justMade: string | null = null;
/** `open` runs in this page's own hold of the list's lock, so what it writes there is written at once, in that hold. */
export function whileHolding(open: () => void): void {
  holding = true;
  try {
    open();
  } finally {
    holding = false;
  }
}
/**
 * A project has been opened: the time goes into the list. **Nobody waits for this, and it never stands in the lock's queue**,
 * so a page can neither wait for its own hold nor be kept from opening: it is done if the lock is free, and tried again a
 * little later if not, until another project is opened or `WAIT_MS` has passed. Then the list keeps the time it had, which
 * only orders the cards. `told` hears of a list that could not be written.
 */
export async function opened(id: string, shown: string, done: () => void, told: (words: string) => void): Promise<void> {
  const mine = ++opening;
  // Written again a moment later, its entry would change under whoever had begun to save a copy of it.
  if (id === justMade) return void (justMade = null);
  const r = holding ? stamp(id) : await whenFree(() => stamp(id), () => mine === opening);
  if (!r) return;
  if (r.ok) done();
  else if (r.code === "not-written") told(`${quoted(shown)} is open, but when it was opened could not be recorded: ${why(r)}.`);
}
/** Runs `work` in the first moment the list's lock is free. Null: it was not in `WAIT_MS`, or is no longer `wanted`. */
async function whenFree<T>(work: () => T, wanted: () => boolean): Promise<T | null> {
  const locks = browserLocks();
  const until = Date.now() + WAIT_MS;
  try {
    while (locks && wanted() && Date.now() < until) {
      const turn = await locks.ifAvailable(REGISTRY_LOCK, async () => work());
      if (turn.granted) return turn.value;
      await new Promise((again) => setTimeout(again, AGAIN_MS));
    }
  } catch {
    /* the browser refuses its locks: without a turn, as below */
    return wanted() ? work() : null;
  }
  return locks ? null : work();
}
