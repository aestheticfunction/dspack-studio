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
 */
import { useSyncExternalStore } from "react";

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
