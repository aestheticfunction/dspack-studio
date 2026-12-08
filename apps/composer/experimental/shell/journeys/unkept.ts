/**
 * V5.0 section 6: Build's results live in memory, and V5 adds no storage for them. A result that could be kept and is
 * not yet is listed under "Not kept"; Discard takes one off the list. Leaving the project with any still not kept
 * asks once, in place (the app bar), and the browser's own leave warning is asked for only while there are some.
 *
 * Discarded results are held here, by the turn itself, so the list and the app bar agree and a result discarded
 * once stays discarded when Build is opened again. A turn is replaced while it streams; Discard is offered only once
 * it has settled, so the identity it is held by is its last.
 */
import { useSyncExternalStore } from "react";
import { canAcceptTurn, existingExampleFor } from "@dspack-studio/composer-core";
import type { BuildTurn } from "../../../app/state";

const discarded = new WeakSet<BuildTurn>();
const listeners = new Set<() => void>();
let version = 0;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function discard(turn: BuildTurn): void {
  discarded.add(turn);
  version++;
  for (const l of listeners) l();
}

export function isDiscarded(turn: BuildTurn): boolean {
  return discarded.has(turn);
}

/** Re-renders when a result is discarded. */
export function useDiscardVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => 0);
}

export function settled(turn: BuildTurn): boolean {
  return !turn.planPending && turn.progress.status !== "streaming";
}

/** A result the project already has (a replay of one of its screens): nothing new to keep. */
export function alreadyKept(turn: BuildTurn, contract: Record<string, unknown> | null | undefined): { id: string; name?: string } | null {
  if (turn.modelRef !== "scripted" || !turn.progress.surface) return null;
  const examples = ((contract?.examples ?? []) as Array<{ id: string; name?: string; intent?: string; surface?: unknown }>) ?? [];
  return existingExampleFor(examples, turn.intent, turn.progress.surface);
}

/** What Keep would add: a passing result, not kept, not a screen the project already has. */
export function keepable(turn: BuildTurn, contract: Record<string, unknown> | null | undefined): boolean {
  return canAcceptTurn(turn.progress) && !turn.accepted && !alreadyKept(turn, contract);
}

/** The results listed under Not kept: every result not kept and not discarded, newest first. */
export function notKept(turns: readonly BuildTurn[]): BuildTurn[] {
  return turns.filter((t) => !t.accepted && !discarded.has(t)).reverse();
}

/** The results that would be lost: listed, and keepable. */
export function atRisk(turns: readonly BuildTurn[], contract: Record<string, unknown> | null | undefined): BuildTurn[] {
  return notKept(turns).filter((t) => keepable(t, contract));
}
