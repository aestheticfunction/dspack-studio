/**
 * V1 (docs/repositioning/d1-publication/v1-v3/PLAN.md, section 4): what the application bar shows, as one typed value.
 * The bar has three contexts, never more, and each is decided here once rather than by flags scattered through the
 * shell (pstack model-the-domain):
 *
 * - **projects**: no project is open. The mark, Projects and Settings.
 * - **project**: a project is open, on any of its destinations (and on Projects or Settings while it stays open). The
 *   project's chip, its three places (V4: Build, Compositions, Design system; places.ts), and Export.
 * - **sample**: the Astryx sample. Its chip and its three destinations are the sample workspace's own; the bar holds
 *   their places.
 *
 * Nothing here renders. The shell gives it the state it already has; the bar draws what comes back.
 */

import { placeOf } from "./places";

/** One destination on the bar: its id (its test id is `nav-${id}`), its label, and the shell's route it opens. */
export interface BarDestination {
  id: string;
  label: string;
  /** The shell's view the destination opens (V4: Design system opens Catalog). */
  to: string;
  /** The view on screen is one of this place's (V4). */
  current: boolean;
  /** V4: no place is disabled (Build's Create view says why it cannot build yet), so this is never set. */
  disabled?: boolean;
}

/** Where the open project's work is kept, said once, on the chip, on every destination. */
export interface BarKept {
  /** The `data-scope` the chip's scope label carries. */
  scope: "project" | "example";
  text: string;
}

export type BarModel =
  | { context: "projects" }
  | { context: "sample" }
  | {
      context: "project";
      /** The project's full name: the chip's text, truncated only by the chip's width. */
      name: string;
      /** The chip's tooltip: the description when there is one, else the name; always containing the name. */
      title: string;
      kept: BarKept;
      /** What the project draws with: its design system's label, a local repository, or an import. */
      system: string;
      /** V4: the project's three places, Build, Compositions and Design system; each holds its own views (places.ts). */
      places: BarDestination[];
      /** An example is not the designer's portable work: it is duplicated first, so it has no Export. */
      exportable: boolean;
    };

export interface BarInput {
  /** The shell's current view. */
  view: string;
  /** The open project, if any. */
  project: { name: string; description?: string } | null;
  /** The open project is a read-only example. */
  example: boolean;
  /** The project's design system or source, in the hub's words ("shadcn/ui", "Local repository", "Imported"). */
  system: string;
  /** An agent project has a Repository destination. */
  agent: boolean;
  /**
   * Why Build cannot be used yet, if it cannot. V4: the place stays reachable (its Surfaces and Preview do not need a
   * build), and its Create view says why.
   */
  buildBlocked?: string;
  /** The project's destinations, in the shell's order: Compositions is a place only where the shell has it. */
  nav: ReadonlyArray<{ id: string; label: string; divider?: boolean }>;
}

/** Where a project's own work is kept (V1: "This device" moves into the chip, on every destination). */
export const KEPT_HERE = "This device only";
/** An example is a read-only reference: nothing made in it is kept. */
export const KEPT_EXAMPLE = "Example, not kept";

export function barModel(input: BarInput): BarModel {
  if (input.view === "library") return { context: "sample" };
  if (!input.project) return { context: "projects" };
  const place = placeOf(input.view);
  const places: BarDestination[] = [
    { id: "build", label: "Build", to: "build", current: place === "build" },
    ...(input.nav.some((d) => d.id === "compositions") ? [{ id: "compositions", label: "Compositions", to: "compositions", current: place === "compositions" }] : []),
    { id: "design-system", label: "Design system", to: "inventory", current: place === "design-system" },
  ];
  const description = input.project.description?.trim();
  return {
    context: "project",
    name: input.project.name,
    title: description && description !== input.project.name ? `${input.project.name} — ${description}` : input.project.name,
    kept: input.example ? { scope: "example", text: KEPT_EXAMPLE } : { scope: "project", text: KEPT_HERE },
    system: input.system,
    places,
    exportable: !input.example,
  };
}
