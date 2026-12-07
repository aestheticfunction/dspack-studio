/**
 * V4: a project's three places (docs/repositioning/d1-publication/v4/ROADMAP.md, section 2). The bar shows Build,
 * Compositions and Design system. The existing routes stay as they are: Build holds Create (the shell's `build` view),
 * Surfaces, Preview and Flows; Design system holds Catalog (with its component and mapper pages), Governance, Checks
 * and, for an agent project, Repository. Each place's own toolbar reaches its views (place-bar.tsx). This is V4's
 * interim arrangement: in V5 Surfaces becomes Build's list, Preview its stage and Flows a mode of it; in V6 Design system
 * becomes one destination with three tabs.
 *
 * Nothing here renders. The shell and the bar read it.
 */
export type Place = "build" | "compositions" | "design-system";

/** One of a place's views: the shell's route, what the toolbar calls it, and its test id. */
export interface PlaceView {
  id: string;
  label: string;
  testId: string;
}

/** Build's views, in the order its toolbar shows them. "Create" is the shell's `build` route: the prompt. */
export const BUILD_VIEWS: readonly PlaceView[] = [
  { id: "build", label: "Create", testId: "nav-create" },
  { id: "surfaces", label: "Surfaces", testId: "nav-surfaces" },
  { id: "preview", label: "Preview", testId: "nav-preview" },
  { id: "flows", label: "Flows", testId: "nav-flows" },
];

/** Design system's views; Repository belongs to an agent project only. */
export function designSystemViews(agent: boolean): PlaceView[] {
  return [
    { id: "inventory", label: "Catalog", testId: "nav-inventory" },
    { id: "governance", label: "Governance", testId: "nav-governance" },
    { id: "validate", label: "Checks", testId: "nav-validate" },
    ...(agent ? [{ id: "repository", label: "Repository", testId: "nav-repository" }] : []),
  ];
}

const BUILD = new Set(["build", "surfaces", "preview", "flows"]);
const DESIGN_SYSTEM = new Set(["inventory", "component", "mapper", "governance", "validate", "repository"]);

/** The place a view belongs to; null for the application's utilities (Projects, Settings) and the Sample. */
export function placeOf(view: string): Place | null {
  if (BUILD.has(view)) return "build";
  if (view === "compositions") return "compositions";
  if (DESIGN_SYSTEM.has(view)) return "design-system";
  return null;
}

/** Which of its place's views a view shows as current: a component's page and the mapper are Catalog's. */
export function placeView(view: string): string {
  return view === "component" || view === "mapper" ? "inventory" : view;
}
