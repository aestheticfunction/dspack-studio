/**
 * V4: a project's three places (docs/repositioning/d1-publication/v4/ROADMAP.md, section 2). The bar shows Build,
 * Compositions and Design system. The existing routes stay as they are: Build holds its workspace (the shell's `build`
 * view) and the older Surfaces, Preview and Flows; Design system holds Catalog (with its component and mapper pages),
 * Governance, Checks and, for an agent project, Repository. Design system's own toolbar reaches its views
 * (place-bar.tsx). In V5 Surfaces became Build's list, Preview its stage and Flows its journeys, so Build has no such
 * toolbar (the V5 review, condition V1); in V6c Design system becomes one destination with its own rail.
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

/** One of Build's older pages, opened from its Technical details: what it still holds that Build does not show. */
export interface OlderPage {
  id: string;
  label: string;
  action: string;
  holds: string;
  testId: string;
}

/**
 * The V5 review, condition V1: Build's list, stage and Inspector replace Surfaces, Preview and Flows, so no toolbar
 * shows them. They stay routes. Two still hold what Build does not show yet, so the Technical details at the foot of
 * Build's list open them: Preview (the renderer and wireframe options, and where a screen came from) and the surface
 * editor (a screen's text and its scenarios). Flows is Preview's flow focus and holds nothing a journey lacks, so
 * nothing links to it.
 */
export const OLDER_PAGES: readonly OlderPage[] = [
  { id: "preview", label: "Preview", action: "Open Preview", holds: "the renderer and wireframe options, and where a screen came from", testId: "bw-open-preview" },
  { id: "surfaces", label: "The surface editor", action: "Open the surface editor", holds: "a screen\u2019s text and its scenarios", testId: "bw-open-surfaces" },
];

/**
 * V6a, refinement R1: the older page that Back to Build returns from. Build reads it once when it opens again, opens its
 * Technical details and puts focus back on the link that opened that page. A move to Build any other way leaves it unset.
 */
let returningFrom: string | null = null;
export function returnFromOlder(id: string): void {
  returningFrom = id;
}
export function takeOlderReturn(): OlderPage | null {
  const id = returningFrom;
  returningFrom = null;
  return OLDER_PAGES.find((p) => p.id === id) ?? null;
}

/**
 * Design system's views, as its rail names them (V6.0 section 6, owner decision O4: Rules is Governance's designer-facing
 * name); Repository belongs to an agent project only, and is among the rail's Technical details.
 */
export function designSystemViews(agent: boolean): PlaceView[] {
  return [
    { id: "inventory", label: "Components", testId: "nav-inventory" },
    { id: "governance", label: "Rules", testId: "nav-governance" },
    { id: "validate", label: "Checks", testId: "nav-validate" },
    ...(agent ? [{ id: "repository", label: "Repository", testId: "nav-repository" }] : []),
  ];
}

/**
 * V6c (V6.0 section 6): Design system is one destination, its own rail holding Components, Rules and Checks. The older
 * pages it replaces stay routes, opened from the Technical details at the foot of its rail, as Build's are: the catalog
 * table (with the interface blocks the catalog lists, in the blocks beta), the rule editor, the mapper and, for an agent
 * project, the connected repository. On one of them a line says so and leads back.
 */
export const DESIGN_SYSTEM_OLDER: readonly OlderPage[] = [
  { id: "catalog-table", label: "The catalog table", action: "Open the catalog table", holds: "every component in one table, with the interface blocks the catalog lists", testId: "ds-open-catalog-table" },
  { id: "rule-editor", label: "The rule editor", action: "Open the rule editor", holds: "adding and changing intents and rules", testId: "ds-open-rule-editor" },
  { id: "mapper", label: "The mapper", action: "Open the mapper", holds: "how each property maps to A2UI", testId: "ds-open-mapping" },
];
/** The agent project's connected repository, also an older page of Design system's. */
export const REPOSITORY_PAGE: OlderPage = { id: "repository", label: "Repository", action: "Repository", holds: "the connected repository and its files", testId: "nav-repository" };

/** The destination's own views: what its rail reaches. */
export const DESIGN_SYSTEM_VIEWS = new Set(["inventory", "component", "governance", "validate"]);

/** The Design system older page Back to Design system returns from, read once when the destination opens again. */
let returningToDesignSystem: string | null = null;
export function returnToDesignSystem(id: string): void {
  returningToDesignSystem = id;
}
export function takeDesignSystemReturn(): OlderPage | null {
  const id = returningToDesignSystem;
  returningToDesignSystem = null;
  return [...DESIGN_SYSTEM_OLDER, REPOSITORY_PAGE].find((p) => p.id === id) ?? null;
}

const BUILD = new Set(["build", "surfaces", "preview", "flows"]);
const DESIGN_SYSTEM = new Set(["inventory", "component", "mapper", "governance", "validate", "repository", "catalog-table", "rule-editor"]);

/** The place a view belongs to; null for the application's utilities (Projects, Settings) and the Sample. */
export function placeOf(view: string): Place | null {
  if (BUILD.has(view)) return "build";
  if (view === "compositions") return "compositions";
  if (DESIGN_SYSTEM.has(view)) return "design-system";
  return null;
}

/** Which of its place's views a view shows as current: a component's page and the mapper are Catalog's. */
export function placeView(view: string): string {
  return view === "component" || view === "mapper" || view === "catalog-table" ? "inventory" : view === "rule-editor" ? "governance" : view;
}

/**
 * V6b (V6.0 section 5): a screen's Reuse section starts a composition from it. Compositions reads this once when it
 * opens and opens New composition, from the screen's block where it has one: V4.1's bridge, moved into Reuse. Since A3
 * Reuse makes the composition from the screen itself (journeys/convert.tsx), and this bridge is what its dialog offers
 * a screen built from a block: "From a block", which keeps the block's data fields and examples. B6: the
 * screen's name and purpose go with it, so a blank start is filled in with them; nothing else of the screen does.
 */
export interface CompositionStart {
  screenId: string;
  name: string;
  purpose: string;
}
let compositionFrom: CompositionStart | null = null;
export function startCompositionFrom(start: CompositionStart): void {
  compositionFrom = start;
}
export function takeCompositionStart(): CompositionStart | null {
  const start = compositionFrom;
  compositionFrom = null;
  return start;
}

/**
 * V6c: a component's In use list opens one of the project's compositions. Compositions reads this once when it loads
 * and opens that composition's version, where it still has it; otherwise it opens as it would have.
 */
let compositionOpen: { id: string; version: number; made?: true } | null = null;
/** `made`: A3, the composition was made from a screen just now, so Compositions says so once when it opens it. */
export function openCompositionFrom(id: string, version: number, made?: true): void {
  compositionOpen = { id, version, ...(made ? { made } : {}) };
}
export function takeCompositionOpen(): { id: string; version: number; made?: true } | null {
  const c = compositionOpen;
  compositionOpen = null;
  return c;
}
