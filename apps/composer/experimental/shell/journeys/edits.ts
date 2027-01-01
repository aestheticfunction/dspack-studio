"use client";

/**
 * V5-2: adding, moving and removing a journey's steps (V6e: and moving one to any position). Each change goes through the project's one flow funnel
 * (`saveFlows`), and the selection follows the step: in the browser the store changes at once, so the new selection
 * is set in the same update and the Inspector never shows the wrong step in between; through the local agent the
 * selection waits for the save to be confirmed.
 *
 * SW-1 (STALE-WRITES.md): a change from a tab that is out of date is refused, and then the selection does not move. Whether
 * it will be is asked here as the funnel itself asks it, in the same step with nothing awaited, so the two cannot differ.
 */
import type { Flow } from "@dspack-studio/composer-core";
import { useComposer } from "../../../app/state";
import { refusal } from "../../../app/page-writes";
import { addStep, moveStep, moveStepTo, removeStep } from "./model";

export function useJourneyEdits(journey: Flow, onSelectStep: (at: number) => void) {
  const { flows, saveFlows, mode, activeProject, isExample } = useComposer();
  const commit = async (next: Flow, at: number): Promise<boolean> => {
    const all = flows.map((f) => (f.id === journey.id ? next : f));
    if (mode === "agent") {
      const outcome = await saveFlows(all);
      if (outcome.saved) onSelectStep(at);
      return outcome.saved;
    }
    const refused = activeProject && !isExample ? refusal(activeProject.id, "journeys") : null;
    const pending = saveFlows(all);
    if (!refused) onSelectStep(at);
    return (await pending).saved;
  };
  return {
    add: () => {
      const { flow, at } = addStep(journey);
      return commit(flow, at);
    },
    move: (at: number, delta: -1 | 1) => (at + delta < 0 || at + delta >= journey.steps.length ? Promise.resolve(false) : commit(moveStep(journey, at, delta), at + delta)),
    /** V6e: one move to any position (Move to step N, Overview's move); the selection goes with the step. */
    moveTo: (from: number, to: number) => {
      const next = moveStepTo(journey, from, to);
      return next === journey ? Promise.resolve(false) : commit(next, to);
    },
    /** Resolves to the step now selected, or null when nothing was saved. */
    remove: async (at: number): Promise<number | null> => {
      const { flow, at: next } = removeStep(journey, at);
      return (await commit(flow, next)) ? next : null;
    },
  };
}
