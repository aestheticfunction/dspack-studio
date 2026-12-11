/**
 * V6b (docs/repositioning/d1-publication/v6/V6.0.md, sections 3 and 4): what Build remembers for the session and never
 * stores. Drafts already live in memory (unkept.ts); these sit beside them.
 *
 * - **The request typed into New…** that was not built yet, per project: reopening New… shows it again until it is
 *   built or cleared (section 3.4). A request that is built lives on as its draft's caption, and on its "Not drafted"
 *   frame if making it fails.
 * - **A draft's name**, proposed from its request and changed in its Inspector, per project and draft. Keep keeps the
 *   draft under it.
 * - **The steps an outline filled with a suggested example** (section 4), so their cards say "Suggested example" for
 *   the rest of the session. After a reload they are examples in a journey, and say "Example".
 * - **Whether the last New… was for a screen or a journey.**
 * - **What Try again knows about each draft** (V6 close R1): which try it is, the draft a try repeats until it settles,
 *   what a try that failed left to say, a try that is ready, and where each draft goes when kept. It is kept per project
 *   here, beside the draft, not in Build's page, so leaving Build and coming back finds the same tries.
 */
import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let version = 0;
const changed = () => {
  version++;
  for (const l of listeners) l();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Re-renders when a request, a draft's name or a suggestion changes. */
export function useSessionVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => 0);
}

/* ------------------------------------------------ requests ------------------------------------------------ */

const requests = new Map<string, string>();
const key = (projectId: string | null | undefined) => projectId ?? "";

export function requestFor(projectId: string | null | undefined): string {
  return requests.get(key(projectId)) ?? "";
}

export function rememberRequest(projectId: string | null | undefined, text: string): void {
  if (text === requestFor(projectId)) return;
  if (text) requests.set(key(projectId), text);
  else requests.delete(key(projectId));
  changed();
}

let lastKind: "screen" | "journey" = "screen";
export const newKind = () => lastKind;
export const rememberKind = (kind: "screen" | "journey") => {
  lastKind = kind;
};

/* ------------------------------------------------ drafts ------------------------------------------------ */

const names = new Map<string, string>();
const draftKey = (projectId: string | null | undefined, turnId: number) => `${key(projectId)}#${turnId}`;

/** The name a draft is kept under: the one given in its Inspector, else `proposed`. */
export function draftName(projectId: string | null | undefined, turnId: number, proposed: string): string {
  return names.get(draftKey(projectId, turnId)) ?? proposed;
}

export function setDraftName(projectId: string | null | undefined, turnId: number, name: string): void {
  names.set(draftKey(projectId, turnId), name);
  changed();
}

/**
 * B5: the name Composer proposed for a draft, when it was not made from the draft's own request: a change's or a try's
 * draft inherits the name of the draft it came from, and a journey step's draft is named after the step. It is also the
 * draft's name until the designer changes it, and the name a draft keeps when its name is left blank.
 */
const proposals = new Map<string, string>();
export function proposeDraftName(projectId: string | null | undefined, turnId: number, name: string): void {
  proposals.set(draftKey(projectId, turnId), name);
  setDraftName(projectId, turnId, name);
}
export function proposedName(projectId: string | null | undefined, turnId: number): string | undefined {
  return proposals.get(draftKey(projectId, turnId));
}

/* ------------------------------------------- suggested examples ------------------------------------------- */

const suggested = new Set<string>();
const stepKey = (projectId: string | null | undefined, flowId: string, stepId: string) => `${key(projectId)}/${flowId}/${stepId}`;

export function markSuggested(projectId: string | null | undefined, flowId: string, stepIds: readonly string[]): void {
  for (const id of stepIds) suggested.add(stepKey(projectId, flowId, id));
  changed();
}

export function isSuggested(projectId: string | null | undefined, flowId: string, stepId: string): boolean {
  return suggested.has(stepKey(projectId, flowId, stepId));
}

/** A step whose example was changed or replaced is no longer a suggestion. */
export function unmarkSuggested(projectId: string | null | undefined, flowId: string, stepId: string): void {
  if (suggested.delete(stepKey(projectId, flowId, stepId))) changed();
}

/* ------------------------------------------------ tries ------------------------------------------------ */

const held = new Map<string, unknown>();
const heldKey = (projectId: string | null | undefined, name: string) => `${key(projectId)}::${name}`;

/**
 * State kept for the session per project, read and set like `useState`. A change re-renders every reader. Updates apply
 * at once, in order, so two functional updates in one event both see the one before.
 */
export function useDraftState<T>(projectId: string | null | undefined, name: string, init: () => T): [T, (next: T | ((prev: T) => T)) => void] {
  useSessionVersion();
  const k = heldKey(projectId, name);
  if (!held.has(k)) held.set(k, init());
  const value = held.get(k) as T;
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = (held.has(k) ? held.get(k) : init()) as T;
      const value = typeof next === "function" ? (next as (prev: T) => T)(prev) : next;
      if (Object.is(value, prev)) return;
      held.set(k, value);
      changed();
    },
    // `init` only seeds a store that is not there yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [k],
  );
  return [value, set];
}

/** A mutable box kept for the session per project, like `useRef`; setting it re-renders nothing. */
export function draftRef<T>(projectId: string | null | undefined, name: string, init: () => T): { current: T } {
  const k = heldKey(projectId, `ref:${name}`);
  if (!held.has(k)) held.set(k, { current: init() });
  return held.get(k) as { current: T };
}
