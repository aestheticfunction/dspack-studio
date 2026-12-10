/**
 * V6c: a drawing's look, for telling a component's treatments apart (component-page.tsx). Variants the catalog keeps
 * apart are merged into one treatment only when their drawings are established to be alike; anything this cannot
 * establish stays a separate treatment (the owner's V6c check, ACCEPTANCE.md section 9).
 *
 * Two drawings look alike only when both of these are the same for every element drawn, in order:
 *
 * - **the markup**: the element, its classes and inline style, the attributes that change a drawing (state, type, an
 *   image's source, an SVG's geometry and paint) and its own words. Classes stand for the design system's tokens, so
 *   drawings with the same markup look alike in either appearance (light or dark); drawings whose classes differ are
 *   kept apart even when they happen to look alike in the one appearance a specimen is drawn in.
 * - **the computed look**: its layout box (size, display, alignment, gap), spacing, every border and radius, its
 *   typography (face, size, weight, line height, spacing, case, decoration), colours, shadow, outline, opacity and
 *   paint, as the browser drew it.
 *
 * Ids a renderer generates per drawing (`id`, `for`, the `aria-*` references) are not part of the look: two drawings of
 * the same treatment always differ in them. Pure over a minimal element interface, so its negative controls need no
 * browser (look.test.ts).
 */
export interface LookElement {
  tagName: string;
  getAttribute(name: string): string | null;
  childNodes: ArrayLike<{ nodeType: number; nodeValue: string | null }>;
  offsetWidth?: number;
  offsetHeight?: number;
}
export interface LookFrame {
  querySelector(selector: string): { querySelectorAll(selector: string): Iterable<LookElement> } | null;
}
export type StyleOf = (el: LookElement) => Record<string, string>;
const computed: StyleOf = (el) => getComputedStyle(el as unknown as Element) as unknown as Record<string, string>;

/** The attributes that change what is drawn; never generated ids or references between them. */
const ATTRIBUTES = [
  "class",
  "style",
  "type",
  "role",
  "src",
  "href",
  "disabled",
  "checked",
  "selected",
  "open",
  "aria-checked",
  "aria-pressed",
  "aria-selected",
  "aria-expanded",
  "aria-disabled",
  "aria-invalid",
  "data-state",
  "data-variant",
  "data-size",
  "data-orientation",
  "data-disabled",
  // SVG geometry and paint.
  "viewBox",
  "d",
  "points",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "width",
  "height",
  "transform",
  "fill",
  "stroke",
  "stroke-width",
] as const;

const SIDES = ["Top", "Right", "Bottom", "Left"] as const;
const CORNERS = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"] as const;

/** The computed properties that change what is seen. */
const STYLES: readonly string[] = [
  "display",
  "position",
  "boxSizing",
  "width",
  "height",
  "flexDirection",
  "flexWrap",
  "alignItems",
  "justifyContent",
  "gap",
  "gridTemplateColumns",
  ...SIDES.flatMap((s) => [`padding${s}`, `margin${s}`, `border${s}Width`, `border${s}Style`, `border${s}Color`]),
  ...CORNERS.map((c) => `border${c}Radius`),
  "backgroundColor",
  "backgroundImage",
  "color",
  "opacity",
  "boxShadow",
  "outlineStyle",
  "outlineWidth",
  "outlineColor",
  "visibility",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "lineHeight",
  "letterSpacing",
  "textTransform",
  "textAlign",
  "textDecorationLine",
  "whiteSpace",
  "fill",
  "stroke",
  "strokeWidth",
  "transform",
];

function ownWords(el: LookElement): string {
  let words = "";
  for (let i = 0; i < el.childNodes.length; i++) {
    const n = el.childNodes[i]!;
    if (n.nodeType === 3) words += n.nodeValue ?? "";
  }
  return words.trim();
}

export function lookOf(frame: LookFrame, styleOf: StyleOf = computed): string | null {
  const scale = frame.querySelector(".th__scale");
  if (!scale) return null;
  const parts: string[] = [];
  for (const el of scale.querySelectorAll("*")) {
    const s = styleOf(el);
    const markup = [el.tagName.toLowerCase(), ...ATTRIBUTES.map((a) => el.getAttribute(a) ?? ""), ownWords(el)];
    const box = [el.offsetWidth ?? "", el.offsetHeight ?? ""];
    parts.push([...markup, ...box, ...STYLES.map((p) => s[p] ?? "")].join("|"));
  }
  return parts.join(";");
}
