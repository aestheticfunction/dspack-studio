/**
 * S2a: both reference tasks, run end to end through the real Playground session, recorded before the task modules
 * moved into composer-core (docs/repositioning/s2a/README.md).
 *
 * Each journey runs the scripted planner through discovery and one governed host under one set of test conditions,
 * and records what a person and a reviewer can see: every record of the trace, the completeness evaluation, what the
 * canvas shows, and what each action was answered. The session id (random per run) is the only value normalised.
 *
 * The golden file was recorded with the task modules where they were (S2A_RECORD=1). After the move every journey must
 * reproduce it exactly: the scripted planner, the Playground's behaviour, the traces, the outcomes and the completeness
 * classifications are unchanged.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import type { ActResult, Host, Instance } from "@dspack-studio/composer-core/compositions";
import { describe, expect, it } from "vitest";
import { approveVersion, createDraft, editDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import type { ListableStore } from "./commitments";
import { applyInputChange, interactionIssues } from "./interaction";
import { checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { evaluateCompletion } from "./completeness";
import { PlaygroundSession, type PlaygroundContext, type SessionRecord } from "./session";
import { ESTIMATE_TASK, matchGoal, type Conditions, type ScriptedTask } from "./simulator";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

const GOLDEN = new URL("./task-journeys.golden.json", import.meta.url);
const RECORD = process.env.S2A_RECORD === "1";
const TODAY = new Date("2026-11-29T12:00:00Z");

function memory(): ListableStore {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const devices = new WeakMap<object, ReturnType<typeof sharedMemory>>();
const deviceOf = (store: object) => {
  let d = devices.get(store);
  if (!d) devices.set(store, (d = sharedMemory()));
  return d;
};

async function contextFor(loaded: LoadedLibrary, store: ListableStore): Promise<PlaygroundContext> {
  const shared = deviceOf(store);
  const governor = await governorFor();
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  return { loaded, hosts, checks, governor, authority: memoryAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])), store };
}

async function approve(loaded: LoadedLibrary, id: string, version: number, store: ListableStore): Promise<LoadedLibrary> {
  const governor = await governorFor();
  const r = await approveVersion(loaded, governor, id, version, await checkVersion(governor, loaded.library.get(id, version)!, store), store, memoryAuthority(deviceOf(store)));
  if (!r.ok) throw new Error(r.reason);
  return r.loaded;
}

/** The hotel library: Hotel search v2 corrected (its private field masked), checked and approved. */
async function hotelLibrary(store: ListableStore): Promise<LoadedLibrary> {
  const loaded = await loadLibrary(store);
  const made = await createDraft(loaded, "hotel-search", store);
  if (!made.ok) throw new Error(made.reason);
  const fixed = await editDraft(made.loaded, "hotel-search", 2, (d) => applyInputChange(d, interactionIssues(d)[0]!.fix), store);
  if (!fixed.ok) throw new Error(fixed.reason);
  return approve(fixed.loaded, "hotel-search", 2, store);
}

/** The enterprise compositions, approved by a person. */
async function estimateLibrary(store: ListableStore): Promise<LoadedLibrary> {
  let loaded = await loadLibrary(store);
  for (const id of ["estimate-review", "project-setup", "conversion-review"]) loaded = await approve(loaded, id, 1, store);
  return loaded;
}

function press(instance: Instance, name: string, k = 0, typed: Record<string, string> = {}) {
  const a = instance.actions.filter((x) => x.name === name)[k];
  if (!a) throw new Error(`no ${name} #${k} on ${instance.composition} (${instance.state})`);
  return { name, surfaceId: instance.surfaceId, sourceComponentId: a.componentId, context: { ...a.payload, ...Object.fromEntries(a.carries.map((c) => [c, typed[c] ?? instance.inputValues[c] ?? ""])) } };
}

const TRIP = { destination: "Lisbon", checkIn: "2027-03-10", checkOut: "2027-03-13", guests: "2", memberNumber: "SYNTH-PRIVATE-0001" };
const PROJECT = { projectName: "Harbor Clinic fit-out 2027", owner: "Avery Lindqvist", startDate: "2027-02-01" };

/** One journey: what it is called, its library, its conditions, the request, and what the person does. */
interface Journey {
  id: string;
  library: (store: ListableStore) => Promise<LoadedLibrary>;
  conditions: Conditions;
  request: string;
  steps: (j: Driver) => Promise<void>;
}

interface Driver {
  s: PlaygroundSession;
  conditions: Conditions;
  /** Press an action on the screen shown now, and record its answer. */
  press(name: string, k?: number, typed?: Record<string, string>, label?: string): Promise<void>;
}

const answer = (r: ActResult | null) => (r === null ? null : r.accepted ? { accepted: true, action: r.action.name, ...(r.commitment ? { commitment: r.commitment.status } : {}) } : { accepted: false, code: r.code, reason: r.reason, ...(r.fields ? { fields: r.fields } : {}) });

type Json = Record<string, any>;
/** A surface record's A2UI messages, pinned by their SHA-256 (the bytes are long; the digest changes with any of them). */
const pinMessages = (r: Json): Json => (Array.isArray(r.messages) ? { ...r, messages: { count: r.messages.length, sha256: createHash("sha256").update(JSON.stringify(r.messages)).digest("hex") } } : r);

async function drive(j: Journey) {
  const store = memory();
  const ctx = await contextFor(await j.library(store), store);
  const conditions = { ...j.conditions };
  const s = await PlaygroundSession.create(() => ctx, { conditions: () => conditions, today: () => TODAY });
  const goal = matchGoal(j.request);
  if (!goal.ok) throw new Error(goal.reason);
  await s.start(goal.task as ScriptedTask, j.request, { remainder: goal.remainder });
  const answers: unknown[] = [];
  const driver: Driver = {
    s,
    conditions,
    async press(name, k = 0, typed = {}, label = name) {
      const d = s.snapshot().display;
      if (!d) throw new Error("nothing shown");
      answers.push({ press: name, on: `${d.instance.composition}@${d.instance.state}`, answer: answer(await s.act(press(d.instance, name, k, typed), label)) });
    },
  };
  await j.steps(driver);
  const trace = s.trace();
  const snap = s.snapshot();
  const observed = {
    answers,
    trace: { schema: trace.schema, task: trace.task, taskVersion: trace.taskVersion, planner: trace.planner, records: trace.records },
    completeness: s.completeness(),
    display: snap.display ? { kind: snap.display.kind, composition: snap.display.instance.composition, state: snap.display.instance.state, inactive: snap.display.inactive, outcome: snap.display.outcome ?? null, step: snap.display.step } : null,
    ended: snap.ended,
    open: snap.open,
    settled: snap.settled,
    steps: snap.steps,
    tests: snap.tests,
  };
  // The session id is random per run; it is the only value normalised.
  const normalised = JSON.parse(JSON.stringify(observed).split(trace.session).join("<session>"));
  normalised.trace.records = normalised.trace.records.map(pinMessages);
  return normalised;
}

const hotel = (id: string, conditions: Conditions, steps: Journey["steps"], request = "Reserve a hotel in Lisbon"): Journey => ({ id, library: hotelLibrary, conditions: { answers: "normal", outcome: "normal", ...conditions }, request, steps });
const estimate = (id: string, conditions: Conditions, steps: Journey["steps"]): Journey => ({ id, library: estimateLibrary, conditions: { lookup: "normal", outcome: "normal", ...conditions }, request: "Convert an estimate to a project", steps });

const toHotelConfirm = async (j: Driver) => {
  await j.press("search", 0, TRIP, "Search hotels");
  await j.press("choose", 1, {}, "Choose");
};
const toEstimateConfirm = async (j: Driver, index = 0, project = PROJECT) => {
  await j.press("choose", index, {}, "Review");
  await j.press("continue", 0, {}, "Set up the project");
  await j.press("review", 0, project, "Review the conversion");
};

export const JOURNEYS: Journey[] = [
  hotel("hotel-succeeds", {}, async (j) => {
    await toHotelConfirm(j);
    await j.press("reserve", 0, {}, "Reserve");
    await j.s.testConfirmingAgain();
    await j.s.testReplacedScreen();
    await j.s.testConflictingOutcome();
  }),
  hotel("hotel-fails-then-retries", { outcome: "reservation-fails" }, async (j) => {
    await toHotelConfirm(j);
    await j.press("reserve", 0, {}, "Reserve");
    j.conditions.outcome = "normal";
    await j.press("reserve", 0, {}, "Reserve");
  }),
  hotel("hotel-fails", { outcome: "reservation-fails" }, async (j) => {
    await toHotelConfirm(j);
    await j.press("reserve", 0, {}, "Reserve");
  }),
  hotel("hotel-unknown-reconciled", { outcome: "reservation-unknown" }, async (j) => {
    await toHotelConfirm(j);
    await j.press("reserve", 0, {}, "Reserve");
    await j.s.settle(j.s.snapshot().open!.key, "succeeded", "reconcile");
  }),
  hotel("hotel-pending", { outcome: "reservation-pending" }, async (j) => {
    await toHotelConfirm(j);
    await j.press("reserve", 0, {}, "Reserve");
    await j.s.testConfirmingAgain();
  }),
  hotel("hotel-unexpected-next", { answers: "unexpected-next" }, toHotelConfirm),
  hotel("hotel-unacceptable-data", { answers: "unacceptable-data" }, async (j) => j.press("search", 0, TRIP, "Search hotels")),
  hotel("hotel-invalid-input", {}, async (j) => j.press("search", 0, { ...TRIP, guests: "12", checkIn: "10 March" }, "Search hotels")),
  hotel("hotel-dates-precondition", {}, async (j) => j.press("search", 0, { ...TRIP, checkOut: "2027-03-09" }, "Search hotels")),
  hotel("hotel-none-found", {}, async (j) => j.press("search", 0, { ...TRIP, destination: "Faro" }, "Search hotels")),
  hotel("hotel-refused-by-rule", {}, async (j) => j.press("search", 0, { ...TRIP, destination: "Sintra" }, "Search hotels")),
  hotel("hotel-not-started", {}, async () => {}, "Reserve a hotel"),

  estimate("estimate-succeeds", {}, async (j) => {
    await toEstimateConfirm(j);
    await j.press("convert", 0, {}, "Convert to project");
    await j.s.testConfirmingAgain();
  }),
  estimate("estimate-fails-then-retries", { outcome: "fails" }, async (j) => {
    await toEstimateConfirm(j);
    await j.press("convert", 0, {}, "Convert to project");
    j.conditions.outcome = "normal";
    await j.press("convert", 0, {}, "Convert to project");
  }),
  estimate("estimate-fails", { outcome: "fails" }, async (j) => {
    await toEstimateConfirm(j);
    await j.press("convert", 0, {}, "Convert to project");
  }),
  estimate("estimate-unknown", { outcome: "unknown" }, async (j) => {
    await toEstimateConfirm(j);
    await j.press("convert", 0, {}, "Convert to project");
  }),
  estimate("estimate-pending", { outcome: "pending" }, async (j) => {
    await toEstimateConfirm(j);
    await j.press("convert", 0, {}, "Convert to project");
  }),
  estimate("estimate-wrong-entity", { outcome: "wrong-entity" }, async (j) => {
    await toEstimateConfirm(j);
    await j.press("convert", 0, {}, "Convert to project");
  }),
  estimate("estimate-cancelled", {}, async (j) => {
    await toEstimateConfirm(j);
    await j.press("cancel", 0, {}, "Cancel");
  }),
  estimate("estimate-not-approved", {}, async (j) => j.press("choose", 2, {}, "Review")),
  estimate("estimate-already-converted", {}, async (j) => j.press("choose", 3, {}, "Review")),
  estimate("estimate-invalid-project", {}, async (j) => {
    await j.press("choose", 0, {}, "Review");
    await j.press("continue", 0, {}, "Set up the project");
    await j.press("review", 0, { projectName: "", owner: "", startDate: "" }, "Review the conversion");
    await j.press("review", 0, { ...PROJECT, startDate: "2020-01-01" }, "Review the conversion");
    await j.press("review", 0, { ...PROJECT, projectName: "Riverside office move" }, "Review the conversion");
  }),
  estimate("estimate-lookup-unexpected", { lookup: "unexpected-next" }, async (j) => j.press("choose", 0, {}, "Review")),
  estimate("estimate-lookup-unacceptable", { lookup: "unacceptable-data" }, async (j) => j.press("choose", 0, {}, "Review")),
];

/** The completeness statuses these journeys end in, as recorded. */
const STATUSES = ["cancelled", "completed", "failed", "in-progress", "incomplete", "pending", "unknown"];

describe("S2a: both reference tasks, journey by journey, are exactly as recorded before the move", () => {
  const golden: Record<string, unknown> = RECORD ? {} : JSON.parse(readFileSync(GOLDEN, "utf8"));

  it("each journey once, and every recorded journey still runs", () => {
    expect(new Set(JOURNEYS.map((j) => j.id)).size).toBe(JOURNEYS.length);
    if (!RECORD) expect(Object.keys(golden).sort()).toEqual(JOURNEYS.map((j) => j.id).sort());
    expect(JOURNEYS.some((j) => j.request.startsWith("Convert")) && ESTIMATE_TASK.id).toBe("convert-estimate");
  });

  for (const j of JOURNEYS) {
    it(j.id, async () => {
      const observed = await drive(j);
      if (RECORD) golden[j.id] = observed;
      else expect(observed).toEqual(golden[j.id]);
    });
  }

  it("the journeys reach every completeness status a run can end in", () => {
    if (RECORD) writeFileSync(GOLDEN, `${JSON.stringify(golden, null, 2)}\n`);
    const statuses = new Set(Object.values(golden).map((o: any) => o.completeness?.status ?? null));
    expect([...statuses].sort()).toEqual(STATUSES);
  });
});

describe("S2a: completeness rules no real run can reach, pinned on traces made from a recorded journey", () => {
  // evaluateCompletion is a pure function of a trace. These traces are the recorded successful conversion with one
  // record changed, each the case a defence-in-depth rule exists for.
  const recorded = () => structuredClone((JSON.parse(readFileSync(GOLDEN, "utf8")) as Record<string, any>)["estimate-succeeds"].trace.records) as SessionRecord[];
  const evaluate = (records: SessionRecord[]) => evaluateCompletion(ESTIMATE_TASK, { session: "<session>", records }, { ended: "Project created (simulated)." });

  it("the recorded run itself is complete", () => {
    expect(evaluate(recorded())).toMatchObject({ status: "completed", entity: { name: "estimateId", value: "E-1042" } });
  });

  it("a tool's answer about another record is never evidence, even when it is otherwise what the requirement asks", () => {
    const records = recorded();
    const at = records.findIndex((r) => r.kind === "tool" && r.tool === "get_estimate");
    const other = { ...(records[at] as Extract<SessionRecord, { kind: "tool" }>), n: 6.5, input: { estimateId: "E-1043" }, output: { estimateId: "E-1043", status: "Approved" } };
    records.splice(at, 0, other as SessionRecord);
    const reviewed = evaluate(records).requirements.find((q) => q.id === "reviewed")!;
    expect(reviewed).toMatchObject({ met: true, evidence: [7], rejected: [{ n: 6.5, why: "it is about E-1043, not E-1042" }] });
  });

  it("a consequential action whose key is not this run's never completes it, though its commitment succeeded", () => {
    const foreign = (key: string) => key.replace("<session>", "earlierrun0000000000000000");
    const records = recorded().map((r) => {
      if (r.kind === "action" && r.key) return { ...r, key: foreign(r.key) };
      if (r.kind === "commitment") return { ...r, key: foreign(r.key) };
      if (r.kind === "tool" && typeof r.input.idempotencyKey === "string") return { ...r, input: { ...r.input, idempotencyKey: foreign(r.input.idempotencyKey) } };
      return r;
    });
    const c = evaluate(records);
    expect(c.status).not.toBe("completed");
    expect(c.requirements.find((q) => q.id === "created")).toMatchObject({ met: false, rejected: [{ why: "a commitment this run did not accept (recovered from an earlier run)" }] });
  });
});
