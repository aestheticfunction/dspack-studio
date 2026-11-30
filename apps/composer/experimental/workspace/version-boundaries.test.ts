/**
 * Every boundary agrees on which A2UI streams it accepts (independent P2b review N5).
 *
 * Before the remediation each boundary spelled its own supported versions: a "v0.9.1" stream was rendered by the
 * canvas, delivered by the bridge and gated by composer-core, but the governed host refused its action. Now each
 * reads @dspack-studio/a2ui-versions. For every case here, the canvas (a2ui-ingest), the AG-UI adapter
 * (agui-bridge), replay, composer-core's message gate and the governed host give the same answer: a stream is
 * accepted by all of them, as the same line, or refused by all of them. Replay is imported from its package's
 * source (it is not a dependency of this app) so the matrix covers all five.
 */
import { messagesVersion } from "@dspack-studio/a2ui-ingest";
import { lineOfEnvelope } from "@dspack-studio/a2ui-versions";
import { operationsVersion } from "@dspack-studio/agui-bridge";
import { createHost, messageProtocol, recheck, type Instance } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it } from "vitest";
import { a2uiVersionAt } from "../../../../packages/replay/src/player";
import { governorFor, loadLibrary } from "./runtime";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

/** Envelope spellings of a stream's messages, and what every boundary must make of it. */
const CASES: Array<{ name: string; envelopes: Array<string | undefined>; line: "0.9.1" | "1.0" | null }> = [
  { name: "0.9.1, as Composer emits it", envelopes: ["v0.9", "v0.9", "v0.9"], line: "0.9.1" },
  { name: "0.9.1, in its second spelling", envelopes: ["v0.9.1", "v0.9.1"], line: "0.9.1" },
  { name: "0.9.1, both spellings", envelopes: ["v0.9", "v0.9.1"], line: "0.9.1" },
  { name: "1.0", envelopes: ["1.0", "1.0"], line: "1.0" },
  { name: "missing", envelopes: ["v0.9", undefined], line: null },
  { name: "unsupported 0.8", envelopes: ["v0.8"], line: null },
  { name: "unsupported bare 0.9.1", envelopes: ["0.9.1"], line: null },
  { name: "unsupported number", envelopes: [1 as unknown as string], line: null },
  { name: "mixed lines", envelopes: ["v0.9", "1.0"], line: null },
  { name: "mixed lines, second spelling", envelopes: ["v0.9.1", "1.0"], line: null },
];

const stream = (envelopes: Array<string | undefined>) => envelopes.map((v, i) => ({ ...(v === undefined ? {} : { version: v }), updateDataModel: { surfaceId: "s", path: `/k${i}`, value: i } }));
const replayOf = (ops: unknown[]) => ({ events: [{ t: 0, event: { type: "TOOL_CALL_RESULT", content: JSON.stringify({ a2ui_operations: ops }) } }] }) as never;

describe("the stream boundaries", () => {
  for (const c of CASES) {
    it(`${c.name}: ${c.line ? `accepted as ${c.line} everywhere` : "refused everywhere"}`, () => {
      const s = stream(c.envelopes);
      const canvas = messagesVersion(s);
      const bridge = operationsVersion(s);
      const replay = a2uiVersionAt(replayOf(s), 0);
      const gate = messageProtocol(s);
      if (c.line) {
        expect(canvas).toEqual({ ok: true, version: c.line });
        expect(bridge).toMatchObject({ ok: true, line: c.line });
        expect(replay).toMatchObject({ ok: true, line: c.line });
        expect(gate).toEqual({ version: c.line });
      } else {
        expect(canvas).toMatchObject({ ok: false });
        expect(bridge).toMatchObject({ ok: false });
        expect(replay).toMatchObject({ ok: false });
        expect(gate).toHaveProperty("refused");
        // The same reason, from the same definition.
        const reason = (canvas as { reason: string }).reason;
        expect((bridge as { reason: string }).reason.replace(/operation/g, "message")).toBe(reason);
        expect((replay as { reason: string }).reason.replace(/operation/g, "message")).toBe(reason);
        expect((gate as { refused: string }).refused).toBe(reason);
      }
    });
  }
});

describe("the governed host accepts an action exactly when the stream boundaries accept its line", () => {
  const shown: Record<"0.9.1" | "1.0", { host: Awaited<ReturnType<typeof createHost>>; instance: Instance }> = {} as never;
  beforeAll(async () => {
    const v1 = (await loadLibrary(null)).library.get("hotel-results", 1)!;
    for (const line of ["0.9.1", "1.0"] as const) {
      const governor = await governorFor("none", undefined, line);
      const host = await createHost({ governor, compositions: [v1] });
      host.approve(v1.id, (await recheck(governor, v1)).approval!);
      const r = await host.show(v1.id, { data: v1.scenarios.find((x) => x.id === "three")!.data });
      if (!r.ok) throw new Error("not shown");
      shown[line] = { host, instance: r.instance };
    }
  });
  const envelopes = ["v0.9", "v0.9.1", "1.0", "v0.8", "0.9.1", undefined];
  for (const surface of ["0.9.1", "1.0"] as const) {
    for (const envelope of envelopes) {
      const accepted = envelope !== undefined && lineOfEnvelope(envelope) === surface;
      it(`a ${surface} surface ${accepted ? "accepts" : "refuses"} an action message written as ${JSON.stringify(envelope)}`, () => {
        const { host, instance } = shown[surface];
        const a = instance.actions.find((x) => x.name === "choose")!;
        const action = { name: a.name, surfaceId: instance.surfaceId, sourceComponentId: a.componentId, timestamp: "2026-11-30T00:00:00.000Z", context: { ...a.payload } };
        const r = host.actMessage({ ...(envelope === undefined ? {} : { version: envelope }), action });
        if (accepted) expect(r).toMatchObject({ accepted: true });
        else expect(r).toMatchObject({ accepted: false, code: "wrong-version" });
        // Every stream boundary gives the same answer for a stream of that spelling at that line.
        const line = messagesVersion(stream([envelope]));
        expect(line?.ok && line.version === surface).toBe(accepted);
      });
    }
  }
});
