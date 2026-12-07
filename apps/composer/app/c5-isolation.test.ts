/**
 * C5a and C5b are activated only by the experimental workspace (docs/repositioning/d1-publication/c5/C5-RECORD.md).
 *
 * Statically, no file of the default application (everything under app/, which a default build compiles), of the
 * published web app (apps/web), or of the shadcn/ui renderer package the default build draws with, imports the form
 * renderers, their stylesheet or the shown mode. They exist only in packages/shadcn-form-renderers and under
 * experimental/, which a default build aliases to nothing (next.config.mjs). The built artifact is checked for the
 * same by scripts/check-default-artifact.mjs.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const roots = {
  "apps/composer/app": fileURLToPath(new URL(".", import.meta.url)),
  "apps/web": fileURLToPath(new URL("../../web/", import.meta.url)),
  "packages/shadcn-renderers/src": fileURLToPath(new URL("../../../packages/shadcn-renderers/src/", import.meta.url)),
};
const sourcesOf = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return ["node_modules", ".next", "out", "demo", "dist"].includes(entry) ? [] : sourcesOf(path);
    return /\.(ts|tsx|css|mjs|js)$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [path] : [];
  });

describe.each(Object.entries(roots))("%s never activates C5", (name, dir) => {
  const sources = sourcesOf(dir);
  it("has sources to check", () => {
    expect(sources.length).toBeGreaterThan(name === "apps/web" ? 3 : 10);
  });
  for (const [what, pattern] of [
    ["imports the form renderers or their stylesheet", /shadcn-form-renderers/],
    ["activates them", /withNativeForms|nativeFormRenders|presentedSelect/],
    ["listens for or raises the shown mode's press", /dspack:shown-press|SHOWN_PRESS|sayShown/],
  ] as const) {
    it(`no source ${what}`, () => {
      expect(sources.filter((f) => pattern.test(readFileSync(f, "utf8"))).map((f) => f.slice(dir.length))).toEqual([]);
    });
  }
});
