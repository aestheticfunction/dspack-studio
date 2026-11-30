/**
 * One supported-version definition (independent P2b review N5). dspack-emit names the lines it emits and the one
 * envelope spelling it writes for each; @dspack-studio/a2ui-versions names the lines and every spelling the
 * boundaries accept. They must agree: every line the emitter writes is supported, the emitter writes each line's
 * canonical spelling, and that spelling reads back as its line. "v0.9.1" is accepted (the 0.9.1 schemas allow it)
 * but never written.
 */
import { a2uiDialect, a2uiVersionOfEnvelope, A2UI_MESSAGE_VERSIONS } from "@aestheticfunction/dspack-emit";
import { A2UI_LINES, CANONICAL_ENVELOPE, ENVELOPE_LINE, lineOfEnvelope, SUPPORTED_ENVELOPES } from "@dspack-studio/a2ui-versions";
import { describe, expect, it } from "vitest";

describe("the emitter and the shared version definition agree", () => {
  it("the same lines, and the emitter writes each line's canonical spelling", () => {
    expect([...A2UI_MESSAGE_VERSIONS].sort()).toEqual([...A2UI_LINES].sort());
    for (const line of A2UI_LINES) {
      expect(a2uiDialect(line).envelope).toBe(CANONICAL_ENVELOPE[line]);
      expect(lineOfEnvelope(a2uiDialect(line).envelope)).toBe(line);
      expect(a2uiVersionOfEnvelope(CANONICAL_ENVELOPE[line])).toBe(line);
    }
  });
  it("the accepted spellings are exactly the canonical ones plus the 0.9.1 schemas' second spelling", () => {
    expect([...SUPPORTED_ENVELOPES].sort()).toEqual(["1.0", "v0.9", "v0.9.1"]);
    expect(ENVELOPE_LINE["v0.9.1"]).toBe("0.9.1");
    // The emitter itself never writes it, so its own reverse lookup does not know it; the boundaries use the shared one.
    expect(a2uiVersionOfEnvelope("v0.9.1")).toBeUndefined();
  });
});
