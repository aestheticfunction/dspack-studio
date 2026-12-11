/**
 * V6e (owner decision O5; the V5 review's N2): the journey Build showed last in a project, and its selected step, kept on
 * this device so a reload, or reopening the project, returns to it.
 *
 * - **Per project.** The record goes through the project's scoped store (workspace/context.ts), so it lives under the
 *   project's own prefix and is removed with the project's other records when the project is deleted.
 * - **By the step's id.** Reordering moves a step's number, not its id, so the place follows the step the designer was
 *   working on. A removed step falls back to the position it had (the step that took its place, or the new last one); a
 *   removed journey, a malformed record or an id that could leave its scope gives no place.
 * - **Nothing else.** Ids and a position only: no title, sentence, screen or anything typed. It is never in the flow,
 *   so the default build, the agent's save route and every shared record are untouched.
 *
 * Storage that is refused (private mode, blocked, full) leaves Build where V5 left it: on its start.
 */
import type { Flow } from "@dspack-studio/composer-core";
import { PROJECT_ID, scopedStore } from "../../workspace/context";
import { browserStore, readRecord, writeRecord, type KeyValueStore } from "../../workspace/storage";

type Listable = KeyValueStore & { readonly length?: number; key?(index: number): string | null; removeItem?(key: string): void };

const storeFor = (projectId: string | null | undefined, base: Listable | null | undefined): KeyValueStore | null => {
  if (!projectId || !PROJECT_ID.test(projectId)) return null;
  try {
    return scopedStore(base === undefined ? (browserStore() as Listable | null) : base, { kind: "project", id: projectId, name: "", referenceId: "astryx" });
  } catch {
    return null;
  }
};

/** Keep where Build is in a journey. */
export function keepPlace(projectId: string | null | undefined, place: { journey: string; step: string; at: number }, base?: Listable | null): void {
  const store = storeFor(projectId, base);
  if (!store) return;
  const current = readRecord("journeyPlace", store);
  const p = current.status === "ok" ? current.value.place : null;
  if (p && p.journey === place.journey && p.step === place.step && p.at === place.at) return;
  writeRecord("journeyPlace", { place }, store);
}

/** Build left the journeys for something else: a reload returns to Build's start. */
export function forgetPlace(projectId: string | null | undefined, base?: Listable | null): void {
  const store = storeFor(projectId, base);
  if (!store) return;
  const current = readRecord("journeyPlace", store);
  if (current.status === "ok" && current.value.place !== null) writeRecord("journeyPlace", { place: null }, store);
}

/** The journey and step to reopen, resolved against the project's journeys now; null when there is none to reopen. */
export function keptPlace(projectId: string | null | undefined, flows: readonly Flow[], base?: Listable | null): { id: string; at: number } | null {
  const store = storeFor(projectId, base);
  if (!store) return null;
  const read = readRecord("journeyPlace", store);
  const place = read.status === "ok" ? read.value.place : null;
  if (!place) return null;
  const journey = flows.find((f) => f.id === place.journey);
  if (!journey) return null;
  const byId = journey.steps.findIndex((s) => s.id === place.step);
  const at = byId >= 0 ? byId : Math.max(0, Math.min(place.at, journey.steps.length - 1));
  return { id: journey.id, at };
}
