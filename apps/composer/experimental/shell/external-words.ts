/**
 * F-1 (docs/repositioning/d1-publication/functional/EXTERNAL-CHANGES.md): what a page says when another tab or window changed the project it
 * has open (app/external-changes.ts). Kept apart from what draws it, so that the words are held to what is known in a unit test.
 *
 * - **What was observed is not called a loss.** "Another tab or window changed …" is all that is said until this page's own saved
 *   work is found not to be there any more; then that work is named.
 * - **The advice is what is safe and true at that moment.** Nothing is offered that would write over the other tab's work, and
 *   "reload" is never said before what a reload takes with it.
 * - **Nothing is promised.** A tab opened before Composer was updated writes without checking, and this page can't stop it.
 */
import type { ExternalChange, Kind, Named } from "../../app/external-changes";

/** What is said first, and how: an alert when the designer's own work is concerned, a status when it is not. */
export type State = "removed" | "not-kept" | "overwrote" | "changed";
export interface Words {
  state: State;
  /** One sentence or two: what happened. */
  said: string;
  /** What to do, each a sentence or two. */
  guide: string[];
  /** Whether it can be put away: only what is no longer so. */
  dismissible: boolean;
}

const quoted = (name: string) => `“${name}”`;
const WHAT: Record<Kind, string> = { journeys: "journeys", screens: "screens", "design system": "design system", drafts: "compositions", approved: "compositions" };
/** "a, b and c" */
function list(items: readonly string[]): string {
  const all = [...new Set(items)];
  return all.length < 2 ? (all[0] ?? "") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`;
}
const NAMED = 4;
/** The items by name: the first four, and how many more. */
function named(items: readonly Named[], sample: boolean): string {
  const one = ({ kind, name }: Named) =>
    kind === "journeys" ? `the journey ${quoted(name)}` : kind === "screens" ? `the screen ${quoted(name)}` : kind === "approved" ? `the ${sample ? "approved" : "finalized"} version of ${quoted(name)}` : `the composition ${quoted(name)}`;
  const names = [...new Set(items.map(one))];
  return names.length <= NAMED ? list(names) : `${names.slice(0, NAMED).join(", ")} and ${names.length - NAMED} more`;
}

const OTHER_TABS = "Close or reload your other Composer tabs. One that was opened before Composer was updated saves over newer work without checking, and this page can’t stop it.";

/** `project`: its name as this page shows it, or null for the Sample. */
export function externalWords(change: ExternalChange, project: string | null): Words {
  const sample = project === null;
  const it = sample ? "the Sample" : quoted(project);
  const of = (items: readonly Named[]) => named(items, sample);
  const many = (items: readonly Named[]) => items.length > 1;
  if (change.removed)
    return {
      state: "removed",
      said: `${it} was removed in another tab or window. What this page shows of it is no longer saved.`,
      guide: ["Changes you make to it here are not saved either. Copy what you need from this page before you reload it, leave the project or close the tab."],
      dismissible: false,
    };
  const changed = list(change.changed.map((k) => WHAT[k]));
  const stale = list(change.stale.map((k) => WHAT[k]));
  const renamed = change.renamed === null ? "" : ` It is now called ${quoted(change.renamed)}.`;
  const unsure = change.unsure.length > 0 ? [`It also changed ${of(change.unsure)}, which you changed here. After you reload, check that your change is there.`] : [];
  // What is still so can't be put away: this page has not read what the other tab changed.
  const dismissible = change.changed.length === 0 && change.renamed === null;
  const back = change.back.length > 0 ? `${of(change.back).replace(/^t/, "T")}, which you removed here, ${many(change.back) ? "are" : "is"} back.` : null;
  const overwrote = change.overwrote.length > 0 ? `This page saved over a change that another tab or window had just made to ${it}. Not kept: ${of(change.overwrote)}, as that tab saved ${many(change.overwrote) ? "them" : "it"}.` : null;
  const look = "The other tab may still show it. Copy what you need from it before you reload or close that tab, then make the change again here.";
  if (change.notKept.length > 0 || back) {
    const own = change.notKept.length > 0 ? `Another tab or window saved over your work in ${it}. Not kept: ${of(change.notKept)}, as you saved ${many(change.notKept) ? "them" : "it"} here.` : `Another tab or window changed ${it}.`;
    return {
      state: "not-kept",
      said: [own, back, overwrote].filter(Boolean).join(" ") + renamed,
      guide: stale
        ? ["If this page still shows your version, this may be the only place that does. Copy what you need before you reload this page, open the project again or leave it.", OTHER_TABS, `Then reload this page and make your change again. Until you reload, changes you make to its ${stale} here are not saved.`, ...unsure]
        : ["This page no longer shows your version of it. If you still want your change, make it again.", OTHER_TABS, ...unsure],
      dismissible,
    };
  }
  if (overwrote)
    return {
      state: "overwrote",
      said: overwrote + (changed ? ` Its ${changed} have changed again since, in another tab or window.` : "") + renamed,
      guide: [look, ...(stale ? [`Changes you make to its ${stale} here are not saved until you reload this page.`] : []), OTHER_TABS, ...unsure],
      dismissible,
    };
  return {
    state: "changed",
    said: `Another tab or window changed ${it}${changed ? `: its ${changed}` : ""}.${renamed}`,
    guide: [
      ...(stale
        ? [`This page still shows its ${stale} as ${change.stale.length > 1 || !/^design/.test(stale) ? "they were" : "it was"}, and changes you make to ${change.stale.length > 1 || !/^design/.test(stale) ? "them" : "it"} here are not saved until you reload. Copy anything you have typed or drafted here and not saved, then reload this page.`]
        : changed
          ? ["You will see it when you open Compositions."]
          : ["Reload this page to see the new name here."]),
      // Only when it is known: every saved change of this page's is where it left it.
      ...(changed && unsure.length === 0 ? ["Your own saved changes are still there."] : []),
      ...unsure,
      ...(changed ? [OTHER_TABS] : []),
    ],
    dismissible: false,
  };
}
