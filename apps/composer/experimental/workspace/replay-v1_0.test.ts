/**
 * P2b: separate A2UI 1.0 replay fixtures, beside the 0.9.1 corpus (which is unchanged). Each is a deterministic
 * journey through one governed host created at 1.0 (exact-version, packaged approved compositions, the existing
 * attach and gates), delivered through the bridge's version-aware A2UI delivery (agui-bridge a2uiDeliveryEvents)
 * and the person's actions recorded as the studio.action.* events the agent records, in their redacted form.
 *
 * This test regenerates the fixtures and fails if the committed ones differ, so a replay always shows what the
 * 1.0 pipeline emits now. Regenerate with P2B_WRITE=1. Nothing is booked or sent; no model is used.
 */
import { a2uiDeliveryEvents, EventType, STUDIO_EVENT } from "@dspack-studio/agui-bridge";
import { createHost, type Host, type Instance } from "@dspack-studio/composer-core/compositions";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkVersion, governorFor, loadLibrary } from "./runtime";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

const DIR = new URL("../../../../packages/replay/fixtures/v1_0/", import.meta.url);
/** A synthetic private value: only its redaction may appear in a fixture. */
const PRIVATE = "SYNTH-PRIVATE-0000";
const TIMESTAMP = "2026-11-30T00:00:00.000Z";

type Step = { show: { composition: string; scenario: string } } | { act: { name: string; k?: number; values?: Record<string, string> } } | { settle: "succeeded" };

const JOURNEYS: Array<{ id: string; name: string; intent: string; prompt: string; compositions: string[]; steps: Step[] }> = [
  {
    id: "v1_0-hotel-journey",
    name: "Hotel booking, A2UI 1.0",
    intent: "transactional-review",
    prompt: "Find a hotel in Lisbon for three nights and book it.",
    compositions: ["hotel-search", "hotel-results"],
    steps: [
      { show: { composition: "hotel-search", scenario: "ready" } },
      { act: { name: "search", values: { destination: "Lisbon", checkIn: "2027-03-10", checkOut: "2027-03-13", guests: "2", memberNumber: PRIVATE } } },
      { show: { composition: "hotel-results", scenario: "three" } },
      { act: { name: "choose", k: 1 } },
      { show: { composition: "hotel-results", scenario: "confirm" } },
      { act: { name: "reserve" } },
      { settle: "succeeded" },
    ],
  },
  {
    id: "v1_0-convert-estimate",
    name: "Convert an estimate to a project, A2UI 1.0",
    intent: "transactional-review",
    prompt: "Turn the approved Harbor Clinic estimate into a project.",
    compositions: ["estimate-review", "project-setup", "conversion-review"],
    steps: [
      { show: { composition: "estimate-review", scenario: "estimates" } },
      { act: { name: "choose", k: 0 } },
      { show: { composition: "estimate-review", scenario: "detail" } },
      { act: { name: "continue" } },
      { show: { composition: "project-setup", scenario: "ready" } },
      { act: { name: "review", values: { projectName: "Harbor Clinic fit-out 2027", owner: "Avery Lindqvist", startDate: "2027-02-01" } } },
      { show: { composition: "conversion-review", scenario: "confirm" } },
      { act: { name: "convert" } },
      { settle: "succeeded" },
    ],
  },
];

async function record(journey: (typeof JOURNEYS)[number]) {
  const loaded = await loadLibrary();
  const governor = await governorFor("none", undefined, "1.0");
  const definitions = journey.compositions.map((id) => {
    const entry = loaded.library.entries.find((e) => e.id === id)!;
    // The enterprise compositions are packaged drafts: governed here exactly as checked, as the Playground governs
    // them once a person has approved them in the Library.
    return entry.approved ?? entry.versions[0]!;
  });
  const host: Host = await createHost({ session: `p2breplay${journey.id.replace(/[^a-z0-9]/g, "")}`, governor, compositions: definitions });
  for (const d of definitions) {
    const check = await checkVersion(governor, d, null);
    if (!check.approval) throw new Error(`${d.id}@${d.version} has no passing check at 1.0`);
    host.approve(d.id, check.approval);
  }
  const events: Array<{ atMs: number; event: Record<string, unknown> }> = [];
  let t = 0;
  const rec = (event: Record<string, unknown>) => events.push({ atMs: (t += 40), event });
  let shown: Instance | null = null;
  let n = 0;
  let key: string | undefined;
  rec({ type: EventType.RUN_STARTED, threadId: "studio", runId: journey.id });
  for (const step of journey.steps) {
    if ("show" in step) {
      const d = definitions.find((x) => x.id === step.show.composition)!;
      const scenario = d.scenarios.find((s) => s.id === step.show.scenario)!;
      const r = await host.show(d.id, { data: scenario.data, ...(scenario.state ? { state: scenario.state } : {}) });
      if (!r.ok) throw new Error(`${journey.id}: ${d.id} ${r.refusal.stage}: ${r.refusal.reason}`);
      shown = r.instance;
      for (const e of a2uiDeliveryEvents(r.batch as Array<Record<string, unknown>>, `${journey.id}-${++n}`)) rec(e as unknown as Record<string, unknown>);
    } else if ("act" in step) {
      const bound = shown!.actions.filter((a) => a.name === step.act.name)[step.act.k ?? 0];
      if (!bound) throw new Error(`${journey.id}: no '${step.act.name}' on ${shown!.composition} (${shown!.actions.map((a) => a.name).join(", ")})`);
      const context = { ...bound.payload, ...Object.fromEntries(bound.carries.map((c) => [c, step.act.values?.[c] ?? shown!.inputValues[c] ?? ""])) };
      // The renderer-to-agent message as @a2ui/web_core writes it for a 1.0 surface; the host governs the message.
      const message = { version: "1.0", action: { name: bound.name, surfaceId: shown!.surfaceId, sourceComponentId: bound.componentId, timestamp: TIMESTAMP, context } };
      const recorded = host.redact(message.action);
      const actionId = `${journey.id}-action-${++n}`;
      rec({ type: EventType.CUSTOM, name: STUDIO_EVENT.actionPending, value: { actionId, name: bound.name, surfaceId: shown!.surfaceId, sourceComponentId: bound.componentId, context: recorded.context } });
      const r = host.actMessage(message);
      if (!r.accepted) throw new Error(`${journey.id}: ${bound.name} refused: ${r.code} ${r.reason}`);
      key = r.commitment?.key;
      rec({ type: EventType.CUSTOM, name: STUDIO_EVENT.actionAccepted, value: { actionId, name: bound.name, context: recorded.context, ...(key ? { detail: `committed under key ${key}, pending` } : {}) } });
    } else {
      const r = host.settle(key!, step.settle);
      if (!r.ok) throw new Error(`${journey.id}: settle ${r.code}`);
      rec({ type: EventType.CUSTOM, name: "studio.outcome", value: { key, status: r.commitment.status } });
    }
  }
  rec({ type: EventType.RUN_FINISHED, threadId: "studio", runId: journey.id });
  return {
    replayFixture: "0.1",
    id: journey.id,
    name: journey.name,
    recordedAt: TIMESTAMP,
    mode: "scripted",
    adapterId: "composer-governed-host-a2ui-1.0",
    intent: journey.intent,
    prompt: journey.prompt,
    events,
  };
}

describe("A2UI 1.0 replay fixtures", () => {
  for (const journey of JOURNEYS) {
    it(`${journey.id}: what the 1.0 pipeline delivers now, every delivery 1.0, no private value`, async () => {
      const doc = await record(journey);
      const text = JSON.stringify(doc, null, 1) + "\n";
      expect(text).not.toContain(PRIVATE);
      const deliveries = doc.events.filter((e) => e.event.type === EventType.TOOL_CALL_RESULT).map((e) => JSON.parse(e.event.content as string));
      expect(deliveries.length).toBeGreaterThan(1);
      for (const d of deliveries) {
        expect(d).not.toHaveProperty("error");
        expect(new Set((d.a2ui_operations as Array<{ version: string }>).map((o) => o.version))).toEqual(new Set(["1.0"]));
      }
      const file = new URL(`${journey.id}.json`, DIR);
      if (process.env.P2B_WRITE) {
        mkdirSync(DIR, { recursive: true });
        writeFileSync(file, text);
      }
      expect(existsSync(file), "run with P2B_WRITE=1 to write the fixtures").toBe(true);
      expect(readFileSync(file, "utf8")).toBe(text);
    });
  }
});
