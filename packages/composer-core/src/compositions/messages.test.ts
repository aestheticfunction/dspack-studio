/**
 * S2b: the renderer's action message, checked over data (docs/repositioning/s2b/DESIGN.md, section 5).
 *
 * The table sends one renderer-to-agent message to a real host and records what the host answered: the parsed event
 * or the refusal (code, exact reason, claimed surface and name), the host's answer to actMessage, and the entry it
 * logged. The golden file was recorded with host.ts and index.ts exactly as they were on `main` at 57bd911, before
 * parseActionMessage existed (S2B_RECORD=1, scripts/s2b-record-messages.sh). Every later run must reproduce it.
 *
 * Then parseActionMessage, given only the issued surface's recorded facts, must agree with the host on every case,
 * and its refusals must never carry a value or a field name the message sent.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import type { Governor } from "./governance";
import { actionOfMessage, createHost, recheck, type Approval, type Host } from "./host";
import type { Instance } from "./instantiate";
import { ACTION_FIELDS, parseActionMessage, type IssuedMessageFacts } from "./messages";
import type { CompositionDefinition } from "./schema";
import { compositions, contract, datasets, governorFor } from "./spike/fixtures";

const GOLDEN = new URL("./messages.golden.json", import.meta.url);
const RECORD = process.env.S2B_RECORD === "1";

type Line = "0.9.1" | "1.0";
const governors = {} as Record<Line, Governor>;
const approvals: Record<Line, Record<string, Approval>> = { "0.9.1": {}, "1.0": {} };
let cs: Record<string, CompositionDefinition>;
let ds: Record<string, any>;
beforeAll(async () => {
  governors["0.9.1"] = await governorFor();
  governors["1.0"] = await governorFor(contract(), "1.0");
  cs = await compositions();
  ds = datasets();
  for (const v of ["0.9.1", "1.0"] as const) {
    for (const c of Object.values(cs)) {
      const r = await recheck(governors[v], c);
      expect(r.ok).toBe(true);
      approvals[v][c.id] = r.approval!;
    }
  }
});

const sessionOf = (name: string) => `s2bm${name.replace(/[^a-z0-9]/g, "")}`.padEnd(16, "0").slice(0, 64);

/** A host of the given line, showing hotel-results (or nothing). */
async function world(name: string, line: Line, shown: boolean): Promise<{ host: Host; current: Instance | null }> {
  const host = await createHost({ session: sessionOf(name), governor: governors[line], compositions: Object.values(cs) });
  for (const [id, a] of Object.entries(approvals[line])) host.approve(id, a);
  if (!shown) return { host, current: null };
  const r = await host.show("hotel-results", { data: ds.three });
  if (!r.ok) throw new Error(r.refusal.reason);
  return { host, current: r.instance };
}

const CANARY = "CANARY-VALUE-7f3";
const CANARY_KEY = "CANARYKEY_91";
const ENVELOPE: Record<Line, string> = { "0.9.1": "v0.9", "1.0": "1.0" };

/** The action object a renderer would send for the first `choose` of the current surface. */
function action(current: Instance | null): Record<string, unknown> {
  const bound = current?.actions.find((a) => a.name === "choose");
  return { name: "choose", surfaceId: current?.surfaceId ?? "no-surface", sourceComponentId: bound?.componentId ?? "c", timestamp: "2026-12-02T00:00:00.000Z", context: { ...(bound?.payload ?? {}) } };
}
function catalog(current: Instance | null): string | undefined {
  for (const m of current?.messages ?? []) {
    const id = (m as { createSurface?: { catalogId?: unknown } }).createSurface?.catalogId;
    if (typeof id === "string") return id;
  }
  return undefined;
}

interface Case {
  id: string;
  line: Line;
  /** Whether a surface is shown when the message arrives. */
  shown?: boolean;
  /** What the case covers: a refusal reason, an order between two checks, or an acceptance. */
  covers: string;
  message(current: Instance | null, line: Line): unknown;
}

const a = action;
const env = (line: Line, act: unknown, extra: Record<string, unknown> = {}) => ({ version: ENVELOPE[line], action: act, ...extra });

export const CASES: Case[] = [
  // Accepted: each spelling of each line, with and without the surface's own catalog.
  { id: "ok-v0.9", line: "0.9.1", covers: "accepted", message: (c) => ({ version: "v0.9", action: a(c) }) },
  { id: "ok-v0.9.1", line: "0.9.1", covers: "accepted", message: (c) => ({ version: "v0.9.1", action: a(c) }) },
  { id: "ok-1.0", line: "1.0", covers: "accepted", message: (c) => ({ version: "1.0", action: a(c) }) },
  { id: "ok-own-catalog", line: "1.0", covers: "accepted", message: (c) => ({ version: "1.0", action: { ...a(c), catalogId: catalog(c) } }) },
  { id: "ok-other-surface-catalog", line: "0.9.1", covers: "accepted", message: (c) => ({ version: "v0.9", action: { ...a(c), surfaceId: "another", catalogId: CANARY } }) },
  { id: "ok-other-surface-line", line: "0.9.1", covers: "accepted", message: (c) => ({ version: "1.0", action: { ...a(c), surfaceId: "another" } }) },
  { id: "ok-nothing-shown", line: "1.0", shown: false, covers: "accepted", message: (c) => ({ version: "v0.9", action: { ...a(c), catalogId: CANARY } }) },
  // Each refusal reason.
  { id: "not-object-string", line: "0.9.1", covers: "not-object", message: () => "choose" },
  { id: "not-object-null", line: "0.9.1", covers: "not-object", message: () => null },
  { id: "not-object-array", line: "1.0", covers: "not-object", message: (c) => [env("1.0", a(c))] },
  { id: "no-version", line: "0.9.1", covers: "no-version", message: (c) => ({ action: a(c) }) },
  { id: "unsupported-version-string", line: "0.9.1", covers: "unsupported-version", message: (c) => ({ version: CANARY, action: a(c) }) },
  { id: "unsupported-version-number", line: "1.0", covers: "unsupported-version", message: (c) => ({ version: 1, action: a(c) }) },
  { id: "unsupported-version-v0.8", line: "0.9.1", covers: "unsupported-version", message: (c) => ({ version: "v0.8", action: a(c) }) },
  { id: "not-one-envelope-extra", line: "0.9.1", covers: "not-one-envelope", message: (c) => env("0.9.1", a(c), { [CANARY_KEY]: CANARY }) },
  { id: "not-one-envelope-no-action", line: "1.0", covers: "not-one-envelope", message: (c) => ({ version: "1.0", [CANARY_KEY]: a(c) }) },
  { id: "action-not-object-string", line: "0.9.1", covers: "action-not-object", message: () => ({ version: "v0.9", action: CANARY }) },
  { id: "action-not-object-array", line: "1.0", covers: "action-not-object", message: (c) => ({ version: "1.0", action: [a(c)] }) },
  { id: "unexpected-user-message", line: "0.9.1", covers: "unexpected-fields", message: (c) => env("0.9.1", { ...a(c), userMessage: CANARY }) },
  { id: "unexpected-two", line: "1.0", covers: "unexpected-fields", message: (c) => env("1.0", { ...a(c), metadata: { [CANARY_KEY]: CANARY }, [CANARY_KEY]: CANARY }) },
  { id: "name-not-string", line: "0.9.1", covers: "field-not-string", message: (c) => env("0.9.1", { ...a(c), name: { [CANARY_KEY]: CANARY } }) },
  { id: "surface-missing", line: "1.0", covers: "field-not-string", message: (c) => { const x = a(c); delete x.surfaceId; return env("1.0", x); } },
  { id: "component-null", line: "0.9.1", covers: "field-not-string", message: (c) => env("0.9.1", { ...a(c), sourceComponentId: null }) },
  { id: "timestamp-missing", line: "1.0", covers: "field-not-string", message: (c) => { const x = a(c); delete x.timestamp; return env("1.0", x); } },
  { id: "context-missing", line: "0.9.1", covers: "context-not-object", message: (c) => { const x = a(c); delete x.context; return env("0.9.1", x); } },
  { id: "context-array", line: "1.0", covers: "context-not-object", message: (c) => env("1.0", { ...a(c), context: [CANARY] }) },
  { id: "context-string", line: "0.9.1", covers: "context-not-object", message: (c) => env("0.9.1", { ...a(c), context: CANARY }) },
  { id: "catalog-not-string", line: "1.0", covers: "catalog-not-string", message: (c) => env("1.0", { ...a(c), catalogId: { [CANARY_KEY]: CANARY } }) },
  { id: "catalog-mismatch", line: "1.0", covers: "catalog-mismatch", message: (c) => env("1.0", { ...a(c), catalogId: CANARY }) },
  { id: "other-line-1.0-on-0.9", line: "0.9.1", covers: "other-line", message: (c) => ({ version: "1.0", action: a(c) }) },
  { id: "other-line-0.9-on-1.0", line: "1.0", covers: "other-line", message: (c) => ({ version: "v0.9.1", action: a(c) }) },
  // The order of each pair of checks that can both fail.
  { id: "order-no-version-before-envelope", line: "0.9.1", covers: "order", message: (c) => ({ action: a(c), [CANARY_KEY]: 1 }) },
  { id: "order-version-before-envelope", line: "0.9.1", covers: "order", message: (c) => ({ version: CANARY, action: a(c), [CANARY_KEY]: 1 }) },
  { id: "order-envelope-before-action", line: "1.0", covers: "order", message: () => ({ version: "1.0", action: CANARY, [CANARY_KEY]: 1 }) },
  { id: "order-version-before-action", line: "1.0", covers: "order", message: () => ({ version: CANARY, action: CANARY }) },
  { id: "order-fields-before-strings", line: "0.9.1", covers: "order", message: (c) => env("0.9.1", { ...a(c), name: 5, [CANARY_KEY]: CANARY }) },
  { id: "order-strings-in-order", line: "1.0", covers: "order", message: (c) => env("1.0", { ...a(c), timestamp: 1, name: 2 }) },
  { id: "order-strings-before-context", line: "0.9.1", covers: "order", message: (c) => env("0.9.1", { ...a(c), surfaceId: 3, context: CANARY }) },
  { id: "order-context-before-catalog", line: "1.0", covers: "order", message: (c) => env("1.0", { ...a(c), context: null, catalogId: CANARY }) },
  { id: "order-catalog-type-before-line", line: "1.0", covers: "order", message: (c) => ({ version: "v0.9", action: { ...a(c), catalogId: 7 } }) },
  { id: "order-catalog-before-line", line: "1.0", covers: "order", message: (c) => ({ version: "v0.9", action: { ...a(c), catalogId: CANARY } }) },
];

async function run(c: Case) {
  const { host, current } = await world(c.id, c.line, c.shown ?? true);
  const message = c.message(current, c.line);
  const parsed = actionOfMessage(message, current);
  const before = host.log().length;
  const answer = host.actMessage(message);
  const logged = host.log().slice(before).map(({ at: _at, ...rest }: any) => rest);
  const facts: IssuedMessageFacts | null = current ? { surfaceId: current.surfaceId, envelope: (current.messages[0] as { version?: string }).version, catalogId: catalog(current) } : null;
  return { message, current, parsed, answer, logged, facts };
}

/** The answer as recorded: everything the host said, with nothing of the instance but its identity. */
const recordOf = (r: Awaited<ReturnType<typeof run>>) => ({
  parsed: JSON.parse(JSON.stringify(r.parsed)),
  answer: r.answer.accepted ? { accepted: true, action: r.answer.action.name, componentId: r.answer.action.componentId } : JSON.parse(JSON.stringify(r.answer)),
  logged: JSON.parse(JSON.stringify(r.logged)),
});

describe("S2b: the host's answers to renderer messages are exactly those recorded before parseActionMessage", () => {
  const golden: Record<string, unknown> = RECORD ? {} : JSON.parse(readFileSync(GOLDEN, "utf8"));

  it("the table covers every refusal reason, every ordered pair and each case once", () => {
    const covered = new Set(CASES.map((c) => c.covers));
    for (const reason of ["not-object", "no-version", "unsupported-version", "not-one-envelope", "action-not-object", "unexpected-fields", "field-not-string", "context-not-object", "catalog-not-string", "catalog-mismatch", "other-line", "accepted", "order"]) expect(covered, reason).toContain(reason);
    expect(new Set(CASES.map((c) => c.id)).size).toBe(CASES.length);
  });

  for (const c of CASES) {
    it(c.id, async () => {
      const recorded = recordOf(await run(c));
      if (RECORD) {
        golden[c.id] = recorded;
        writeFileSync(GOLDEN, JSON.stringify(golden, null, 2) + "\n");
      } else {
        expect(recorded).toEqual(golden[c.id]);
      }
    });
  }
});

describe("S2b: parseActionMessage judges from the issued surface's recorded facts alone", () => {
  for (const c of CASES) {
    it(`agrees with the host: ${c.id}`, async () => {
      const r = await run(c);
      const pure = parseActionMessage(r.message, r.facts);
      expect(pure.ok).toBe(r.parsed.ok);
      if (pure.ok && r.parsed.ok) {
        expect(pure.event).toEqual(r.parsed.event);
        return;
      }
      if (pure.ok || r.parsed.ok) return;
      expect(pure.issue.code).toBe(r.parsed.code);
      expect(pure.issue.reason).toBe(c.covers === "order" ? pure.issue.reason : c.covers);
      expect({ surfaceId: pure.claimed.surfaceId, name: pure.claimed.name }).toEqual({ surfaceId: r.parsed.surfaceId, name: r.parsed.name });
    });
  }

  it("a refusal's issue never carries a value or a field name the message sent", async () => {
    let reached = 0;
    for (const c of CASES) {
      const r = await run(c);
      const pure = parseActionMessage(r.message, r.facts);
      if (pure.ok) continue;
      if (JSON.stringify(r.message ?? null).includes("CANARY")) reached++;
      const text = JSON.stringify(pure.issue);
      expect(text).not.toContain("CANARY");
      expect(Object.keys(pure.issue).every((k) => ["code", "reason", "count", "field"].includes(k))).toBe(true);
      if ("field" in pure.issue) expect(ACTION_FIELDS).toContain(pure.issue.field);
      if ("count" in pure.issue) expect(Number.isInteger(pure.issue.count)).toBe(true);
      expect(Object.keys(pure.claimed).every((k) => k === "surfaceId" || k === "name")).toBe(true);
    }
    // The canaries reach the refusal paths they test: every reason with a client value or name to leak.
    expect(reached).toBeGreaterThanOrEqual(15);
  });

  it("the event is exactly the five fields: nothing else of the message is passed on", async () => {
    const r = await run(CASES.find((c) => c.id === "ok-own-catalog")!);
    const pure = parseActionMessage(r.message, r.facts);
    expect(pure.ok && Object.keys(pure.event).sort()).toEqual(["context", "name", "sourceComponentId", "surfaceId", "timestamp"]);
  });

  it("pure: frozen inputs are never written and the same inputs give the same answer", async () => {
    for (const c of CASES) {
      const r = await run(c);
      const frozen = structuredClone(r.message);
      const deepFreeze = (x: unknown): unknown => { if (x && typeof x === "object") { Object.values(x).forEach(deepFreeze); Object.freeze(x); } return x; };
      deepFreeze(frozen);
      const facts = r.facts ? Object.freeze({ ...r.facts }) : null;
      expect(parseActionMessage(frozen, facts)).toEqual(parseActionMessage(structuredClone(r.message), facts));
    }
  });

  it("messages.ts imports no runtime state: no host, no storage, no clock, no randomness, no network", () => {
    const source = readFileSync(new URL("./messages.ts", import.meta.url), "utf8");
    const imports = [...source.matchAll(/^import\s+(type\s+)?[^;]*from\s+"([^"]+)"/gm)].map((m) => ({ type: Boolean(m[1]), from: m[2] }));
    expect(imports).toEqual([{ type: false, from: "@dspack-studio/a2ui-versions" }, { type: true, from: "./host" }]);
    for (const banned of ["Date", "Math.random", "crypto", "fetch", "localStorage", "indexedDB", "setTimeout"]) expect(source.includes(banned + "(") || source.includes(banned + ".")).toBe(false);
  });
});
