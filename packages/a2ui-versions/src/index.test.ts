import { describe, expect, it } from "vitest";
import { A2UI_LINES, CANONICAL_ENVELOPE, lineOfEnvelope, sameLine, streamLine, SUPPORTED_ENVELOPES } from "./index";

describe("the supported A2UI versions", () => {
  it("two lines; the 0.9.1 line has the specification's two spellings; 0.8 and unknown values are unsupported", () => {
    expect(A2UI_LINES).toEqual(["0.9.1", "1.0"]);
    expect(SUPPORTED_ENVELOPES).toEqual(["v0.9", "v0.9.1", "1.0"]);
    expect(CANONICAL_ENVELOPE).toEqual({ "0.9.1": "v0.9", "1.0": "1.0" });
    expect(["v0.9", "v0.9.1", "1.0"].map(lineOfEnvelope)).toEqual(["0.9.1", "0.9.1", "1.0"]);
    for (const v of [undefined, null, "", "v0.8", "0.9", "0.9.1", "v1.0", "2.0", 1, {}]) expect(lineOfEnvelope(v)).toBeUndefined();
    expect(sameLine("v0.9", "v0.9.1")).toBe(true);
    expect(sameLine("v0.9", "1.0")).toBe(false);
    expect(sameLine("v0.8", "v0.8")).toBe(false);
  });

  it("a stream: empty, one line (aliases together), missing, unsupported, mixed", () => {
    expect(streamLine([])).toBeNull();
    expect(streamLine([{ version: "v0.9" }, { version: "v0.9.1" }])).toEqual({ ok: true, line: "0.9.1", envelopes: ["v0.9", "v0.9.1"] });
    expect(streamLine([{ version: "1.0" }])).toEqual({ ok: true, line: "1.0", envelopes: ["1.0"] });
    expect(streamLine([{ version: "1.0" }, {}])).toMatchObject({ ok: false, code: "missing", reason: "message 2 declares no A2UI version" });
    expect(streamLine([{ version: "v0.8" }], "operation")).toMatchObject({ ok: false, code: "unsupported", reason: expect.stringMatching(/^operation 1 declares A2UI version "v0.8"/) });
    expect(streamLine([{ version: "v0.9.1" }, { version: "1.0" }])).toMatchObject({ ok: false, code: "mixed" });
    expect(streamLine(["v0.9"])).toMatchObject({ ok: false, code: "missing" });
  });
});
