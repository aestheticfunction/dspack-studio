/**
 * P2b: a replay reads the A2UI version from the operations it delivers, never inferring it. The 0.9.1 corpus is
 * unchanged and reads as v0.9 at every playhead; the separate 1.0 fixtures read as 1.0; a replay that mixes versions,
 * or declares none or an unsupported one, is refused with the reason.
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { A2UI_ENVELOPE_VERSIONS } from "@dspack-studio/agui-bridge";
import { parseFixture, type ReplayFixture } from "./fixture";
import { a2uiMessagesAt, a2uiVersionAt, REPLAY_A2UI_VERSIONS } from "./player";

const dir = (rel: string) => new URL(rel, import.meta.url);
const load = (rel: string): ReplayFixture => parseFixture(JSON.parse(readFileSync(dir(rel), "utf8")));
const corpus = readdirSync(dir("../fixtures/")).filter((f) => f.endsWith(".json")).sort();
const v1_0 = readdirSync(dir("../fixtures/v1_0/")).filter((f) => f.endsWith(".json")).sort();

describe("replay versions", () => {
  it("supports the bridge's versions exactly", () => {
    expect([...REPLAY_A2UI_VERSIONS]).toEqual([...A2UI_ENVELOPE_VERSIONS]);
  });

  it("the 0.9.1 corpus is unchanged: every fixture reads as v0.9 wherever it has delivered anything", () => {
    expect(corpus).toHaveLength(16);
    for (const f of corpus) {
      const fx = load(`../fixtures/${f}`);
      for (let p = 0; p < fx.events.length; p++) {
        const v = a2uiVersionAt(fx, p);
        if (a2uiMessagesAt(fx, p).length === 0) expect(v).toBeNull();
        else expect(v, `${f} @${p}`).toEqual({ ok: true, line: "0.9.1", envelopes: ["v0.9"] });
      }
    }
  });

  it("the separate 1.0 fixtures read as 1.0 at every playhead after their first delivery", () => {
    expect(v1_0).toEqual(["v1_0-convert-estimate.json", "v1_0-hotel-journey.json"]);
    for (const f of v1_0) {
      const fx = load(`../fixtures/v1_0/${f}`);
      expect(fx.mode).toBe("scripted");
      let seen = false;
      for (let p = 0; p < fx.events.length; p++) {
        const v = a2uiVersionAt(fx, p);
        if (v) seen = true;
        if (seen) expect(v, `${f} @${p}`).toEqual({ ok: true, line: "1.0", envelopes: ["1.0"] });
      }
      expect(seen).toBe(true);
    }
  });

  it("a replay that mixes versions, or declares none or an unsupported one, is refused", () => {
    const a = load(`../fixtures/${corpus[0]}`);
    const b = load(`../fixtures/v1_0/${v1_0[0]}`);
    const mixed = { events: [...a.events, ...b.events] };
    expect(a2uiVersionAt(mixed, mixed.events.length - 1)).toMatchObject({ ok: false, reason: expect.stringMatching(/mix A2UI versions/) });
    const result = (ops: unknown[]) => ({ events: [{ atMs: 0, event: { type: "TOOL_CALL_RESULT", content: JSON.stringify({ a2ui_operations: ops }) } }] }) as never;
    expect(a2uiVersionAt(result([{ createSurface: {} }]), 0)).toMatchObject({ ok: false, reason: expect.stringMatching(/declares no A2UI version/) });
    expect(a2uiVersionAt(result([{ version: "v0.8", createSurface: {} }]), 0)).toMatchObject({ ok: false, reason: expect.stringMatching(/is not supported/) });
    // The two 0.9.1 spellings together are one line, not mixed.
    expect(a2uiVersionAt(result([{ version: "v0.9", createSurface: {} }, { version: "v0.9.1", updateComponents: {} }]), 0)).toEqual({ ok: true, line: "0.9.1", envelopes: ["v0.9", "v0.9.1"] });
    // A delivery the bridge refused carries an error envelope: nothing was delivered, so nothing is read.
    expect(a2uiVersionAt({ events: [{ atMs: 0, event: { type: "TOOL_CALL_RESULT", content: JSON.stringify({ error: "A2UI delivery refused: …" }) } }] } as never, 0)).toBeNull();
  });
});
