/**
 * Which failures stay on screen after the notice changes (V6a, criterion 17; V6b, V6.0 section 9). The application has
 * one notice at a time; `Notices` (notices.tsx) holds the failures a later notice replaced before they were dismissed.
 *
 * - **V6a: a later notice never hides an unresolved failure.** When another notice replaces a failure, the failure is
 *   held and stays on screen above it.
 * - **V6b: a failure is resolved by its own operation only.** A notice may name the operation it belongs to, its subject
 *   ("keep:3"). A success (a confirmation or a fact) of that same operation clears the failures it raised, held or on
 *   screen. A success of anything else, or that operation's progress or refusal, leaves them. A failure with no subject
 *   is never resolved this way: only Dismiss, or leaving it behind from the bar, clears it.
 */
import type { NoticeKind } from "../../app/state";

export interface Held {
  text: string;
  kind: NoticeKind | null;
  subject: string | null;
}

const succeeded = (kind: NoticeKind | null) => kind === "confirmation" || kind === "fact";

/** The failures held once the notice on screen changes from `was` to `now` (null: no notice). Unchanged: `held` itself. */
export function nextHeld(held: readonly Held[], was: Held | null, now: Held | null): readonly Held[] {
  const resolves = now !== null && succeeded(now.kind) && now.subject !== null ? now.subject : null;
  const kept = resolves !== null && held.some((x) => x.subject === resolves) ? held.filter((x) => x.subject !== resolves) : held;
  // Cleared (dismissed, or resolved by the application), not a failure, or resolved by this success: nothing more to hold.
  if (!was || was.kind !== "failure" || now === null || now.text === was.text) return kept;
  if (resolves !== null && was.subject === resolves) return kept;
  return [...kept.filter((x) => x.text !== was.text), was];
}
