/**
 * A6.1 (G3; docs/repositioning/d1-publication/functional/A6.1.md; A6-ARCHITECTURE.md, W2 and M7): add one project to
 * the project list, and say truthfully what is known of the write.
 *
 * Unlike createProject (projects.ts), whose write is a convenience that may fail silently, this reports success only
 * when the list was written and reads back exactly as written. It never overwrites a list it cannot read, keeps every
 * existing entry exactly as stored (one this build does not understand included, in its place), and refuses an id
 * already listed.
 *
 * Three outcomes (S-1, a6-1-review/REVIEW.md):
 * - Nothing was written: `unavailable`, `invalid`, `unreadable`, `duplicate` (before the write) and `not-written` (the
 *   store refused the write).
 * - Written and confirmed: `ok`, the list read back exactly as written.
 * - Written, not confirmed: `commit-unconfirmed`. The store accepted the write, but the read-back threw or differed (a
 *   write the store did not keep, another writer between the write and the read-back, or the same list in other
 *   bytes). The project may be listed or not; this result says neither. Nothing is written again, retried, rolled back
 *   or removed.
 *
 * For A6.3, its first caller (a prerequisite, not implemented here): an unconfirmed commit never by itself authorizes
 * deleting staged project content. The caller establishes the registry's current state by project id, accounts for
 * concurrent writers, and defines a safe recovery for a state that stays unreadable.
 *
 * Nothing imports this module yet: the import paths keep createProject until a later increment is authorized (A6.3).
 * It is a module of its own, not an export of projects.ts, so that neither build's module graph changes until then
 * (an unused export added to projects.ts changed the default build's webpack runtime, by its minified names only).
 * It reads the same list as projects.ts: the same key, and the same test of an entry the list can hold.
 */
import type { StoredProject } from "./projects";

/** projects.ts's key for the project list. */
const KEY = "composer.projects.v1";

/** As projects.ts: no window or a refused localStorage is no storage. */
function storage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** projects.ts's test of an entry the project list can hold (its isValidProject). */
function holdable(p: unknown): p is StoredProject {
  if (!p || typeof p !== "object") return false;
  const r = p as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.name === "string" &&
    !!r.source &&
    typeof r.source === "object" &&
    (["reference", "agent", "imported"] as const).includes((r.source as { kind?: string }).kind as never)
  );
}

export type AddProjectResult =
  | { ok: true; project: StoredProject }
  | { ok: false; code: "unavailable" | "unreadable" | "invalid" | "duplicate" | "not-written"; reason: string }
  /** Written, but not confirmed: the project may be listed or not (S-1). Never read as absent. */
  | { ok: false; code: "commit-unconfirmed"; reason: string };

export function addProjectEntry(project: StoredProject): AddProjectResult {
  const s = storage();
  if (!s) return { ok: false, code: "unavailable", reason: "this browser keeps no local storage here" };
  if (!holdable(project)) return { ok: false, code: "invalid", reason: "the project is not one the project list can hold" };
  let raw: string | null;
  try {
    raw = s.getItem(KEY);
  } catch (e) {
    return { ok: false, code: "unavailable", reason: `the project list could not be read (${errorText(e)})` };
  }
  let existing: unknown[] = [];
  if (raw !== null) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, code: "unreadable", reason: "the project list is not readable, so it was left as it is" };
    }
    if (!Array.isArray(parsed)) return { ok: false, code: "unreadable", reason: "the project list is not a list, so it was left as it is" };
    existing = parsed;
  }
  if (existing.some((e) => !!e && typeof e === "object" && (e as { id?: unknown }).id === project.id)) {
    return { ok: false, code: "duplicate", reason: `a project with id ${project.id} is already listed` };
  }
  const next = JSON.stringify([project, ...existing]);
  try {
    s.setItem(KEY, next);
  } catch (e) {
    return { ok: false, code: "not-written", reason: `the project list could not be written (${errorText(e)})` };
  }
  let back: string | null;
  try {
    back = s.getItem(KEY);
  } catch (e) {
    return { ok: false, code: "commit-unconfirmed", reason: `the project list was written but could not be read back (${errorText(e)}), so the write could not be confirmed: the project may be listed` };
  }
  if (back !== next) return { ok: false, code: "commit-unconfirmed", reason: "the project list was written but read back differently, so the write could not be confirmed: the project may be listed" };
  return { ok: true, project };
}

function errorText(e: unknown): string {
  if (e instanceof Error || (typeof DOMException !== "undefined" && e instanceof DOMException)) return [e.name, e.message].filter(Boolean).join(": ");
  return "unknown error";
}
