/**
 * V4: what the Compositions gallery may draw for each composition (C5.md, rules 5 to 8). A thumbnail is never better
 * than the canvas: it is drawn only where the canvas would draw the same version, by the same pipeline
 * (`instantiate`, under the design system's packaged rules), with the same registry; everywhere else the card says
 * why nothing is drawn.
 *
 * - The card shows the version the Compositions list names: the approved one, else the newest.
 * - An approved version whose approval is withdrawn on this device is not drawn: the canvas shows nothing from it.
 * - A6.1 (G1): in a project whose approvals on this device can't be read, a finalized version is not drawn either, and
 *   the card says the record can't be read, never that its approval is withdrawn.
 * - An approved version whose checks do not pass under the packaged rules is not drawn: the canvas would refuse it.
 * - A draft is drawn as the canvas previews it, labelled a draft by its standing.
 * - The example drawn is the version's first example expected to be shown; one whose design rules refuse it is not
 *   drawn either, and the card says so.
 * - Parts the design system has no renderer for here are drawn as wireframes on the canvas, and the card says so.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";

type Scenario = CompositionDefinition["scenarios"][number];

export type ThumbState = "loading" | "shown" | "withdrawn" | "unreadable" | "needs-check" | "refused" | "no-example";

export interface CardPlan {
  /** The version the card stands for. */
  version: CompositionDefinition;
  /** The example drawn, when one is drawn. */
  scenario: Scenario | null;
  /** Whether a picture is attempted at all; when false, `state` says why not. */
  draw: boolean;
  state: ThumbState;
}

/** The version a card stands for: the one the Compositions list names. */
export function cardVersion(entry: { approved?: CompositionDefinition | null; versions: readonly CompositionDefinition[] }): CompositionDefinition {
  return entry.approved ?? entry.versions[0]!;
}

/** What a card may draw, from what the workspace knows of its version on this device. */
export function cardPlan(version: CompositionDefinition, facts: { withdrawn: boolean; checksPass: boolean | undefined; unreadable?: boolean }): CardPlan {
  const scenario = version.scenarios.find((s) => s.expect !== "refused") ?? null;
  if (version.status === "approved" && facts.unreadable) return { version, scenario: null, draw: false, state: "unreadable" };
  if (version.status === "approved" && facts.withdrawn) return { version, scenario: null, draw: false, state: "withdrawn" };
  if (version.status === "approved" && facts.checksPass === false) return { version, scenario: null, draw: false, state: "needs-check" };
  if (!scenario) return { version, scenario: null, draw: false, state: "no-example" };
  return { version, scenario, draw: true, state: "loading" };
}

/** What a card says in place of a picture. */
export function thumbNote(state: ThumbState): string | null {
  switch (state) {
    case "withdrawn":
      return "Not shown: its approval is withdrawn on this device.";
    case "unreadable":
      return "Not shown: this device’s approvals can’t be read.";
    case "needs-check":
      return "Not shown until its checks pass.";
    case "refused":
      return "Not shown: the design rules refuse its example.";
    case "no-example":
      return "Not shown: it has no example to draw yet.";
    default:
      return null;
  }
}

/** The component names an instance's messages draw (A2UI 0.9.1 and 1.0 alike: each component names its type). */
export function componentsIn(messages: readonly unknown[]): string[] {
  const names = new Set<string>();
  const visit = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    if (Array.isArray(o.components))
      for (const c of o.components) {
        const type = (c as Record<string, unknown> | null)?.component;
        if (typeof type === "string") names.add(type);
      }
    for (const v of Object.values(o)) if (v && typeof v === "object") visit(v);
  };
  visit(messages);
  return [...names].sort();
}

/**
 * Whether the canvas draws part or all of an instance as a wireframe: the names it drew that the registry draws with
 * the wireframe fallback. Null when the design system's own renderers draw all of it.
 */
export function wireframeLabel(drawn: readonly string[], fallback: ReadonlySet<string>): "Partly a wireframe" | "Drawn as a wireframe" | null {
  const wire = drawn.filter((n) => fallback.has(n));
  if (wire.length === 0) return null;
  return wire.length === drawn.length ? "Drawn as a wireframe" : "Partly a wireframe";
}
