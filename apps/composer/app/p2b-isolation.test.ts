/**
 * The public default build stays A2UI 0.9.1 with its pre-P2b rendering (independent P2b review N7, N8 and B1).
 *
 * Statically, no file of the default application (everything under app/, which a default build compiles) selects an
 * A2UI version, takes the renderer's own action message, uses the experimental protocol canvas, or imports the
 * native Spinner and Skeleton. Those exist only under experimental/, which a default build aliases to nothing
 * (next.config.mjs). The built artifact is checked for the same by scripts/check-default-artifact.mjs.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ENVELOPE_LINE } from "@dspack-studio/a2ui-versions";
import { describe, expect, it } from "vitest";

const app = fileURLToPath(new URL(".", import.meta.url));
const sources: string[] = [];
const walk = (dir: string) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      if (entry !== "demo" && entry !== "node_modules") walk(path);
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) sources.push(path);
  }
};
walk(app);

describe("the default application never wires a P2b path", () => {
  it("has sources to check", () => {
    expect(sources.length).toBeGreaterThan(20);
  });
  for (const [what, pattern] of [
    ["selects an A2UI version for a canvas", /a2uiVersion=/],
    ["takes the renderer's own action message", /onActionMessage/],
    ["uses the experimental protocol canvas", /ProtocolCanvas|protocol-canvas/],
    ["imports the native Spinner or Skeleton", /native-loading|SpinnerRender|SkeletonRender|withNativeLoading/],
    ["reads the action-message diagnostics", /__a2uiActionMessages/],
    ["imports an experimental workspace module statically", /^import[^;]*from\s+["']\.\.\/experimental\/workspace/m],
  ] as const) {
    it(`no default source ${what}`, () => {
      const offenders = sources.filter((f) => pattern.test(readFileSync(f, "utf8"))).map((f) => f.slice(app.length));
      expect(offenders).toEqual([]);
    });
  }
});

describe("the build script's envelope lines are the shared definition's", () => {
  it("scripts/demo-assets.mjs MESSAGE_PROTOCOL equals ENVELOPE_LINE", () => {
    const script = readFileSync(new URL("../scripts/demo-assets.mjs", import.meta.url), "utf8");
    const literal = /const MESSAGE_PROTOCOL = (\{[^}]*\});/.exec(script)?.[1];
    expect(literal).toBeDefined();
    expect(JSON.parse(literal!)).toEqual({ ...ENVELOPE_LINE });
  });
});
