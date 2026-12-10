/** A drawing's look, for telling treatments apart: the computed colours, borders and weights of everything drawn. */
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

export function lookOf(frame: LookFrame, styleOf: StyleOf = computed): string | null {
  const scale = frame.querySelector(".th__scale");
  if (!scale) return null;
  const parts: string[] = [];
  for (const el of scale.querySelectorAll("*")) {
    const s = styleOf(el);
    parts.push([s.backgroundColor, s.color, s.borderTopColor, s.borderTopStyle, s.borderTopWidth, s.fontWeight, s.textDecorationLine, s.boxShadow, s.opacity].join("|"));
  }
  return parts.join(";");
}
