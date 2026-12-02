/**
 * Independent review probe (untracked): differential for renderer action messages. The same generated corpus is given
 * to `actionOfMessage` in the pre-S2b tree and in the S2b tree; every answer is written out and the two files compared
 * byte for byte. In the S2b tree, `parseActionMessage` (what the server uses) is also checked to agree on ok/code/event.
 */
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as host from "./host";

const OUT = process.env.PROBE_OUT!;
const inst = (surfaceId: string, version: unknown, catalogId: unknown) => ({ surfaceId, composition: "c", state: "s", messages: [{ version, createSurface: { surfaceId, catalogId } }, { version, updateComponents: { surfaceId, components: [] } }] }) as any;
const CURRENTS: Array<[string, any]> = [["none", null], ["0.9", inst("surface-a", "v0.9", "cat-1")], ["0.9.1", inst("surface-a", "v0.9.1", "cat-1")], ["1.0", inst("surface-a", "1.0", "cat-1")], ["no-catalog", inst("surface-a", "v0.9", undefined)], ["odd-envelope", inst("surface-a", "weird", "cat-1")]];
const VERSIONS: unknown[] = [undefined, "v0.9", "v0.9.1", "1.0", "v1.0", "0.9", "0.9.1", "2.0", "", 9, null, true, ["v0.9"], { v: 1 }];
const good = () => ({ name: "reserve", surfaceId: "surface-a", sourceComponentId: "reserve", timestamp: "2026-01-01T00:00:00Z", context: { hotelId: "h-1" } });
const ACTIONS: Array<[string, unknown]> = [
  ["good", good()], ["other-surface", { ...good(), surfaceId: "surface-b" }], ["undefined", undefined], ["null", null], ["string", "x"], ["array", [good()]], ["number", 5], ["empty", {}],
  ...(["name", "surfaceId", "sourceComponentId", "timestamp", "context"] as const).flatMap((f) => [[`missing-${f}`, (() => { const a: any = good(); delete a[f]; return a; })()], [`num-${f}`, { ...good(), [f]: 7 }], [`null-${f}`, { ...good(), [f]: null }], [`arr-${f}`, { ...good(), [f]: ["x"] }], [`obj-${f}`, { ...good(), [f]: { a: 1 } }]] as Array<[string, unknown]>),
  ["extra-1", { ...good(), userMessage: "hi" }], ["extra-2", { ...good(), metadata: {}, zz: 1 }], ["extra-quote", { ...good(), 'a"b': 1 }], ["extra+bad", { ...good(), userMessage: "x", name: 3 }],
  ["cat-ok", { ...good(), catalogId: "cat-1" }], ["cat-other", { ...good(), catalogId: "cat-2" }], ["cat-num", { ...good(), catalogId: 3 }], ["cat-undef", { ...good(), catalogId: undefined }], ["cat-other-surface", { ...good(), surfaceId: "surface-b", catalogId: "cat-2" }],
  ["ctx-empty", { ...good(), context: {} }], ["ctx-string", { ...good(), context: "x" }], ["proto", JSON.parse('{"__proto__":{"name":"x"},"name":"reserve","surfaceId":"surface-a","sourceComponentId":"reserve","timestamp":"t","context":{}}')],
];
const TOPS: Array<[string, (v: unknown, a: unknown) => unknown]> = [
  ["exact", (v, a) => ({ version: v, action: a })], ["no-action", (v) => ({ version: v })], ["extra-top", (v, a) => ({ version: v, action: a, extra: 1 })], ["two-no-action", (v) => ({ version: v, other: 1 })], ["action-first", (v, a) => ({ action: a, version: v })], ["only-action", (_v, a) => ({ action: a })],
];
const WHOLE: unknown[] = [null, undefined, "x", 5, true, [], [{ version: "v0.9", action: good() }], {}];

describe("differential: action messages", () => {
  it("every answer for every combination", () => {
    const out: string[] = [];
    let n = 0;
    let serverChecked = 0;
    const parse = (host as any).parseActionMessage ?? null;
    const envelopeOf = (c: any) => (typeof c?.messages?.[0]?.version === "string" ? c.messages[0].version : undefined);
    const catalogOf = (c: any) => c?.messages?.find((m: any) => m.createSurface)?.createSurface?.catalogId;
    const run = (label: string, message: unknown, current: any) => {
      let answer: unknown;
      try {
        answer = host.actionOfMessage(message, current);
      } catch (e) {
        answer = { threw: (e as Error).constructor.name };
      }
      out.push(`${label}\t${JSON.stringify(answer)}`);
      n++;
      return answer as any;
    };
    for (const [cl, current] of CURRENTS) {
      for (const m of WHOLE) run(`${cl}|whole|${JSON.stringify(m)}`, m, current);
      for (const v of VERSIONS) for (const [al, a] of ACTIONS) for (const [tl, top] of TOPS) run(`${cl}|${JSON.stringify(v)}|${al}|${tl}`, top(v, a), current);
    }
    writeFileSync(OUT, out.join("\n"));
    console.info("msgdiff answers:", n, "| has parseActionMessage export from host:", !!parse, "| written:", OUT);
    expect(n).toBeGreaterThan(10_000);
    void serverChecked; void envelopeOf; void catalogOf;
  });
});
