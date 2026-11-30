/**
 * P2b: the bridge delivers A2UI operations of one supported version per delivery, in the toolkit's version-neutral
 * envelope; anything else is refused with the toolkit's error envelope, and nothing of it is delivered.
 */
import { describe, expect, it } from "vitest";
import { EventType } from "@ag-ui/core";
import { A2UI_OPERATIONS_KEY } from "@ag-ui/a2ui-toolkit";
import { a2uiDeliveryEvents } from "./mapper";
import { A2UI_ENVELOPE_VERSIONS, operationsVersion } from "./a2ui-version";

const create = (version: unknown, surfaceId = "s-1") => ({ version, createSurface: { surfaceId, catalogId: "c" } });
const result = (ops: Array<Record<string, unknown>>) => {
  const events = a2uiDeliveryEvents(ops, "t-1");
  expect(events.map((e) => e.type)).toEqual([EventType.TOOL_CALL_START, EventType.TOOL_CALL_ARGS, EventType.TOOL_CALL_END, EventType.TOOL_CALL_RESULT]);
  return JSON.parse((events[3] as unknown as { content: string }).content);
};

describe("version-aware A2UI delivery", () => {
  it("supports exactly v0.9, v0.9.1 and 1.0", () => {
    expect(A2UI_ENVELOPE_VERSIONS).toEqual(["v0.9", "v0.9.1", "1.0"]);
    expect(operationsVersion([])).toBeNull();
    expect(operationsVersion([create("1.0"), { version: "1.0", updateComponents: {} }])).toEqual({ ok: true, line: "1.0", envelopes: ["1.0"] });
    // The specification's two 0.9.1 spellings are one line: a delivery may carry both.
    expect(operationsVersion([create("v0.9"), { version: "v0.9.1", updateComponents: {} }])).toEqual({ ok: true, line: "0.9.1", envelopes: ["v0.9", "v0.9.1"] });
  });

  it("a 1.0 delivery travels in the same envelope as a 0.9 one, unchanged", () => {
    for (const v of ["v0.9", "1.0"]) {
      const ops = [create(v), { version: v, updateComponents: { surfaceId: "s-1", components: [] } }];
      expect(result(ops)).toEqual({ [A2UI_OPERATIONS_KEY]: ops });
    }
  });

  it("refuses a delivery that mixes versions, declares none, or declares an unsupported one, with the error envelope", () => {
    for (const [ops, why] of [
      [[create("v0.9"), create("1.0", "s-2")], /mix A2UI versions/],
      [[create("1.0"), { updateComponents: {} }], /operation 2 declares no A2UI version/],
      [[create("v0.8")], /not supported/],
      [[create("2.0")], /not supported/],
    ] as const) {
      const body = result(ops as never);
      expect(body).not.toHaveProperty(A2UI_OPERATIONS_KEY);
      expect(body.error).toMatch(/^A2UI delivery refused: /);
      expect(body.error).toMatch(why);
    }
  });
});

describe("1.0 deliveries over the agent's transport", () => {
  it("the 1.0 replay fixtures round-trip through SSE JSON unchanged, event by event", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    const { createSseEncoder } = await import("./sse");
    const dir = new URL("../../replay/fixtures/v1_0/", import.meta.url);
    const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
    expect(files).toHaveLength(2);
    const sse = createSseEncoder("text/event-stream");
    for (const f of files) {
      const events = JSON.parse(readFileSync(new URL(f, dir), "utf8")).events.map((e: { event: unknown }) => e.event);
      for (const e of events) {
        const frame = sse.encode(e as never);
        expect(frame.startsWith("data: ")).toBe(true);
        expect(JSON.parse(frame.slice("data: ".length).trim())).toEqual(e);
      }
    }
  });
});
