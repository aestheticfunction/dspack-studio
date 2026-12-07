/**
 * The names of the workspace's icons (icons.tsx draws them). Kept apart from the drawings so that coverage can be
 * checked without rendering: every contract component and both structural kinds must have a glyph of their own.
 */
export const ICON_NAMES = [
  // What it is: component types.
  "text", "badge", "button", "text-input", "card", "selectable-card", "list", "table", "metadata-list", "dialog", "alert-dialog", "dropdown-menu", "column", "unknown",
  // How it behaves: structure.
  "repeat", "condition",
  // What it carries: data and interaction.
  "bound", "typed", "private", "sends", "confirms",
  // What a designer can do: editing.
  "add", "up", "down", "move-to", "remove", "undo", "redo", "more", "chevron", "check",
  // The view controls.
  "select", "fit", "panel-left", "panel-right", "panels-both",
  // V4: back to every composition, as a gallery.
  "gallery",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

/**
 * D1.3a: shadcn/ui components (and its insert list's entries) drawn with the glyph of what they are, where one of the
 * existing glyphs says it. Anything else keeps the dashed square.
 */
const ALIAS: Record<string, IconName> = {
  input: "text-input",
  textarea: "text-input",
  "shadcn-text-field": "text-input",
  "shadcn-textarea": "text-input",
  "card-title": "text",
  "card-description": "text",
  "alert-title": "text",
  "alert-description": "text",
  "card-header": "column",
  "card-content": "column",
  "card-footer": "column",
};

/** The glyph for a contract component, with a dashed square for anything not yet mapped. */
export function componentIcon(component: string | undefined): IconName {
  if (!component) return "unknown";
  if ((ICON_NAMES as readonly string[]).includes(component)) return component as IconName;
  return ALIAS[component] ?? "unknown";
}
