/**
 * What Build's stage shows, and where it was left. The selection is kept per project for the session, so leaving Build
 * for Preview or Compositions and coming back finds the same journey and step (V5.0 section 8: the selection is kept).
 */
export type Selection =
  | { kind: "build" }
  | { kind: "turn"; id: number }
  | { kind: "screen"; id: string }
  | { kind: "example"; id: string }
  | { kind: "journey"; id: string; at: number }
  /** V6b: the journey's outline, edited on the stage before the journey is created. */
  | { kind: "outline" };

export type Stop = "overview" | "storyboard" | "screen";
export type Mode = "edit" | "walk";

const left = new Map<string, Selection>();

export function lastSelection(projectId: string | null | undefined): Selection {
  return (projectId && left.get(projectId)) || { kind: "build" };
}

export function keepSelection(projectId: string | null | undefined, sel: Selection): void {
  if (projectId) left.set(projectId, sel);
}

/** Overview's Cards or Outline, remembered for the session, not stored (V5.0 section 17). */
let overviewAs: "cards" | "outline" = "cards";
export const overviewChoice = () => overviewAs;
export const rememberOverview = (as: "cards" | "outline") => {
  overviewAs = as;
};
