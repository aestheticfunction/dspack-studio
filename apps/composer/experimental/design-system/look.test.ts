/**
 * V6c: the comparison that merges treatments a renderer draws alike (component-page.tsx). Two drawings are one
 * treatment only when equivalence is established; a difference in anything that changes what is seen keeps them apart.
 * Most are its negative controls: pairs of drawings that differ in one respect each, which must never be merged. The
 * rest show that drawings which are the same, or differ only in generated ids, are still merged, and that an empty
 * frame has no look.
 * The stand-ins carry only what the comparison reads (elements, attributes, text, computed style, layout box), so the
 * test needs no browser; the browser suite checks the comparison on real drawings (e2e/composer-v6c.spec.ts).
 */
import { describe, expect, it } from "vitest";
import { lookOf, type LookElement, type LookFrame } from "./look";

interface Fake {
  tag?: string;
  attrs?: Record<string, string>;
  text?: string;
  style?: Record<string, string>;
  box?: [number, number];
}

const BASE_STYLE: Record<string, string> = {
  backgroundColor: "rgb(24, 24, 27)",
  color: "rgb(250, 250, 250)",
  borderTopColor: "rgb(24, 24, 27)",
  borderTopStyle: "solid",
  borderTopWidth: "1px",
  fontWeight: "500",
  textDecorationLine: "none",
  boxShadow: "none",
  opacity: "1",
  display: "inline-flex",
  paddingTop: "8px",
  paddingRight: "16px",
  paddingBottom: "8px",
  paddingLeft: "16px",
  borderTopLeftRadius: "6px",
  borderTopRightRadius: "6px",
  borderBottomLeftRadius: "6px",
  borderBottomRightRadius: "6px",
  fontSize: "14px",
  lineHeight: "20px",
  fontFamily: "Inter",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  width: "auto",
  height: "36px",
};

function frameOf(elements: Fake[]): LookFrame {
  const els: LookElement[] = elements.map((f) => ({
    tagName: (f.tag ?? "button").toUpperCase(),
    getAttribute: (n: string) => (f.attrs ?? { class: "btn" })[n] ?? null,
    childNodes: f.text === undefined ? [] : [{ nodeType: 3, nodeValue: f.text }],
    offsetWidth: f.box?.[0] ?? 96,
    offsetHeight: f.box?.[1] ?? 36,
    style: { ...BASE_STYLE, ...(f.style ?? {}) },
  }));
  return { querySelector: (s: string) => (s === ".th__scale" ? { querySelectorAll: () => els } : null) };
}
const styleOf = (el: LookElement) => (el as unknown as { style: Record<string, string> }).style;
const look = (elements: Fake[]) => lookOf(frameOf(elements), styleOf);
const one = (f: Fake = {}) => look([{ text: "Button", ...f }]);

describe("V6c: treatments are merged only when they are drawn alike", () => {
  it("identical drawings are one treatment", () => {
    expect(one()).toBe(one());
  });

  const differences: Array<[string, Fake]> = [
    ["a different size", { box: [120, 44] }],
    ["different padding", { style: { paddingLeft: "24px", paddingRight: "24px" } }],
    ["a different margin", { style: { marginTop: "4px" } }],
    ["a different font size", { style: { fontSize: "12px" } }],
    ["a different line height", { style: { lineHeight: "16px" } }],
    ["a different typeface", { style: { fontFamily: "Georgia" } }],
    ["different letter spacing", { style: { letterSpacing: "0.05em" } }],
    ["a different text transform", { style: { textTransform: "uppercase" } }],
    ["a different alignment", { style: { justifyContent: "flex-start" } }],
    ["a different layout", { style: { display: "block" } }],
    ["a different gap", { style: { gap: "4px" } }],
    ["a different border radius", { style: { borderTopLeftRadius: "9999px", borderTopRightRadius: "9999px", borderBottomLeftRadius: "9999px", borderBottomRightRadius: "9999px" } }],
    ["a different bottom border", { style: { borderBottomWidth: "2px" } }],
    ["a different outline", { style: { outlineStyle: "solid", outlineWidth: "2px" } }],
    ["a different background image", { style: { backgroundImage: "linear-gradient(red, blue)" } }],
    ["different words", { text: "Delete" }],
    ["a different element", { tag: "a" }],
    // Theme-dependent appearance: the same colours in this appearance, from different classes (tokens), may differ in another.
    ["different classes", { attrs: { class: "btn btn--secondary" } }],
    ["a different inline style", { attrs: { class: "btn", style: "--accent: red" } }],
  ];
  for (const [what, change] of differences) {
    it(`drawings with ${what} are not merged`, () => {
      expect(one(change)).not.toBe(one());
    });
  }

  it("a drawing with an icon is not merged with one without it", () => {
    const icon: Fake = { tag: "svg", attrs: { viewBox: "0 0 24 24" }, style: { fill: "none", stroke: "currentColor" }, box: [16, 16] };
    expect(look([{ text: "Button" }, icon])).not.toBe(look([{ text: "Button" }]));
  });

  it("icons with different shapes are not merged", () => {
    const path = (d: string): Fake => ({ tag: "path", attrs: { d }, style: { fill: "none", stroke: "currentColor" }, box: [0, 0] });
    expect(look([{ text: "Button" }, path("M5 12h14")])).not.toBe(look([{ text: "Button" }, path("M12 5v14")]));
  });

  it("an icon's stroke or fill is part of its look", () => {
    const svg = (style: Record<string, string>): Fake => ({ tag: "svg", attrs: { viewBox: "0 0 24 24" }, style, box: [16, 16] });
    expect(look([svg({ fill: "none", stroke: "currentColor", strokeWidth: "2" })])).not.toBe(look([svg({ fill: "none", stroke: "currentColor", strokeWidth: "1" })]));
    expect(look([svg({ fill: "red" })])).not.toBe(look([svg({ fill: "blue" })]));
  });

  it("ids a renderer generates per drawing do not keep identical drawings apart", () => {
    expect(one({ attrs: { class: "btn", id: "r1", "aria-describedby": "r1-hint" } })).toBe(one({ attrs: { class: "btn", id: "r7", "aria-describedby": "r7-hint" } }));
  });

  it("nothing drawn is no look", () => {
    expect(lookOf({ querySelector: () => null }, styleOf)).toBeNull();
  });
});
