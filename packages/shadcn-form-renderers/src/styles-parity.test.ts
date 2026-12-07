/**
 * This package's stylesheet maps shadcn/ui's tokens exactly as @dspack-studio/shadcn-renderers' does: the same
 * `@theme inline` block, so a form control and the card around it resolve every colour, radius and font through the
 * same variables, and a theme change reaches both. If one changes, this fails until the other follows.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
const themeBlock = (css: string) => {
  const at = css.indexOf("@theme inline {");
  expect(at, "an @theme inline block").toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (let i = css.indexOf("{", at); i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(at, i + 1);
  }
  throw new Error("unterminated @theme block");
};

describe("stylesheet", () => {
  it("maps the design system's tokens with the same @theme inline block as shadcn-renderers", () => {
    expect(themeBlock(read("./styles.css"))).toBe(themeBlock(read("../../shadcn-renderers/src/styles.css")));
  });

  it("compiles only this package's own components, and no base layer (the default stylesheet keeps its preflight)", () => {
    const css = read("./styles.css");
    expect(css).toContain('@source "./components"');
    expect(css).not.toMatch(/@import\s+"tailwindcss"\s*;/);
    expect(css).not.toMatch(/@import[^;]*preflight/);
  });
});
