/**
 * V1 (docs/repositioning/d1-publication/v1-v3/PLAN.md, section 4): what the application bar shows, as one typed value.
 * The bar has three contexts, never more, and each is decided here once rather than by flags scattered through the
 * shell (pstack model-the-domain):
 *
 * - **projects**: no project is open. The mark, Projects and Settings.
 * - **project**: a project is open, on any of its destinations (and on Projects or Settings while it stays open). The
 *   project's chip, its eight destinations in two groups, and Export.
 * - **sample**: the Astryx sample. Its chip and its three destinations are the sample workspace's own; the bar holds
 *   their places.
 *
 * Nothing here renders. The shell gives it the state it already has; the bar draws what comes back.
 */

/** One destination on the bar: its route (the shell's view id, also its test id as `nav-${id}`) and its label. */
export interface BarDestination {
  id: string;
  label: string;
  /** Build waits for a connected repository in agent mode, and says why. */
  disabled?: boolean;
  title?: string;
  ariaLabel?: string;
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
      /** The project's own screens: making them and looking at them. */
      screens: BarDestination[];
      /** The design system's vocabulary, rules and checks (and, for an agent project, its repository). */
      designSystem: BarDestination[];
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
  /** Why Build cannot be used yet, if it cannot. */
  buildBlocked?: string;
  /**
   * The project's destinations, in the shell's order. The first one marked `divider` begins the design system's
   * group; everything before it is the project's screens.
   */
  nav: ReadonlyArray<{ id: string; label: string; divider?: boolean }>;
}

/** Where a project's own work is kept (V1: "This device" moves into the chip, on every destination). */
export const KEPT_HERE = "This device only";
/** An example is a read-only reference: nothing made in it is kept. */
export const KEPT_EXAMPLE = "Example, not kept";

export function barModel(input: BarInput): BarModel {
  if (input.view === "library") return { context: "sample" };
  if (!input.project) return { context: "projects" };
  const split = input.nav.findIndex((d) => d.divider);
  const toDestination = (d: { id: string; label: string }): BarDestination =>
    d.id === "build" && input.buildBlocked
      ? { id: d.id, label: d.label, disabled: true, title: `Not ready to build: ${input.buildBlocked}`, ariaLabel: `Build — not ready: ${input.buildBlocked}` }
      : { id: d.id, label: d.label };
  const screens = (split < 0 ? input.nav : input.nav.slice(0, split)).map(toDestination);
  const designSystem = (split < 0 ? [] : input.nav.slice(split)).map(toDestination);
  if (input.agent) designSystem.push({ id: "repository", label: "Repository" });
  const description = input.project.description?.trim();
  return {
    context: "project",
    name: input.project.name,
    title: description && description !== input.project.name ? `${input.project.name} — ${description}` : input.project.name,
    kept: input.example ? { scope: "example", text: KEPT_EXAMPLE } : { scope: "project", text: KEPT_HERE },
    system: input.system,
    screens,
    designSystem,
    exportable: !input.example,
  };
}
