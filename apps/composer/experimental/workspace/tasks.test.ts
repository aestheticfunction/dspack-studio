/**
 * Task planning and completeness (experimental, local and synthetic): task contracts and their validation; selection
 * by a fixed composition and by declared capability; the planner interface and the session's independent validation
 * of its proposals; the second reference task, Convert an estimate to a project, through the real governed host; and
 * task completeness judged only from each run's own trace, with false positives refused.
 */
import type { Host, Instance } from "@dspack-studio/composer-core/compositions";
import { describe, expect, it } from "vitest";
import { approveVersion, createDraft, editDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import type { ListableStore } from "./commitments";
import { evaluateCompletion } from "./completeness";
import { agentCatalog, discover, type DiscoveredComposition } from "./discovery";
import { applyInputChange, interactionIssues } from "./interaction";
import { checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { PlaygroundSession, preflight, type PlaygroundContext, type SessionRecord } from "./session";
import {
  contractIssues,
  contractOf,
  ESTIMATE_TASK,
  HOTEL_TASK,
  matchGoal,
  scriptedPlanner,
  selectFor,
  TASKS,
  validateContract,
  validatePlan,
  type Conditions,
  type Planner,
  type TaskContract,
} from "./simulator";
import { withdrawApproval } from "./withdrawal";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });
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

/**
 * The device's authority, one per store, as a browser has one per origin: every approval a person records (through
 * approveVersion, as the Library does) and every context made from that store read the same record (P2b review:
 * a person's approval is protocol-specific and lives in the authority, never in a check).
 */
const devices = new WeakMap<object, ReturnType<typeof sharedMemory>>();
const deviceOf = (store: object) => {
  let d = devices.get(store);
  if (!d) devices.set(store, (d = sharedMemory()));
  return d;
};

async function contextFor(loaded: LoadedLibrary, store: ListableStore, shared = deviceOf(store)): Promise<PlaygroundContext> {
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

/** Run a packaged draft's checks and approve it through the existing lifecycle (what a person does in the Library). */
async function approve(loaded: LoadedLibrary, id: string, version: number, store: ListableStore): Promise<LoadedLibrary> {
  const governor = await governorFor();
  const r = await approveVersion(loaded, governor, id, version, await checkVersion(governor, loaded.library.get(id, version)!, store), store, memoryAuthority(deviceOf(store)));
  if (!r.ok) throw new Error(r.reason);
  return r.loaded;
}

/** The enterprise compositions approved by a person; optionally leave one out. */
async function enterprise(store: ListableStore, leave: string[] = []): Promise<LoadedLibrary> {
  let loaded = await loadLibrary(store);
  for (const id of ["estimate-review", "project-setup", "conversion-review"]) if (!leave.includes(id)) loaded = await approve(loaded, id, 1, store);
  return loaded;
}

function press(instance: Instance, name: string, k = 0, typed: Record<string, string> = {}) {
  const a = instance.actions.filter((x) => x.name === name)[k];
  if (!a) throw new Error(`no ${name} #${k} on ${instance.composition} (${instance.state})`);
  return { name, surfaceId: instance.surfaceId, sourceComponentId: a.componentId, context: { ...a.payload, ...Object.fromEntries(a.carries.map((c) => [c, typed[c] ?? instance.inputValues[c] ?? ""])) } };
}
const shown = (s: PlaygroundSession) => {
  const d = s.snapshot().display;
  if (!d) throw new Error("nothing shown");
  return d.instance;
};
const last = <K extends SessionRecord["kind"]>(s: PlaygroundSession, kind: K) => [...s.snapshot().records].reverse().find((r) => r.kind === kind) as Extract<SessionRecord, { kind: K }> | undefined;
const lines = (s: PlaygroundSession) => s.snapshot().records.filter((r) => r.kind === "agent").map((r) => (r as { text: string }).text);
const PROJECT = { projectName: "Harbor Clinic fit-out 2027", owner: "Avery Lindqvist", startDate: "2027-02-01" };

async function run(ctx: PlaygroundContext, conditions: Conditions = {}, options: { planner?: Planner; toolDelay?: () => Promise<void> } = {}) {
  const s = await PlaygroundSession.create(() => ctx, { conditions: () => ({ lookup: "normal", outcome: "normal", ...conditions }), today: () => TODAY, ...options });
  await s.start(ESTIMATE_TASK, "Convert an estimate to a project");
  return s;
}
/** Through the estimate, the project setup and the review, to the confirmation. */
async function toConfirm(s: PlaygroundSession, estimate = 0, project = PROJECT) {
  await s.act(press(shown(s), "choose", estimate), "Review");
  await s.act(press(shown(s), "continue"), "Set up the project");
  await s.act(press(shown(s), "review", 0, project), "Review the conversion");
}

describe("task contracts", () => {
  it("both reference tasks are valid contracts, and a broken one says what is wrong", () => {
    expect(contractIssues()).toEqual([]);
    const broken: TaskContract = {
      ...ESTIMATE_TASK,
      id: "Broken Task",
      phrases: ["reserve a hotel"],
      start: "nowhere",
      steps: { ...ESTIMATE_TASK.steps, configure: { ...ESTIMATE_TASK.steps.configure!, composition: "project-setup" } },
      consequential: { action: "approve", tool: "missing_tool", noun: "x" },
      recovery: { cancel: ["vanish"], afterFailure: "new-confirmation" },
      completion: { entity: "estimate", requirements: [{ id: "x", kind: "action", step: "confirm", action: "teleport", text: "x" }] },
    };
    const issues = validateContract(broken, TASKS);
    for (const expected of ["is not a stable lower-case id", "is also declared by “reserve-hotel”", "start step “nowhere”", "selects by capability but names a composition", "“approve” is not declared consequential", "tool “missing_tool” is not declared", "cancel action “vanish”", "declares no “teleport”", "must require the consequential commitment"]) expect(issues.join(" | ")).toContain(expected);
  });

  it("the machine-readable contract holds declarations only, never behaviour", () => {
    const c = contractOf(ESTIMATE_TASK);
    expect(c).toMatchObject({ schema: "composer.task-contract/1", id: "convert-estimate", version: 1, start: "estimate", consequential: { action: "convert", tool: "convert_estimate", noun: "conversion" }, recovery: { cancel: ["cancel"] } });
    expect(c.steps.configure).toMatchObject({ select: "capability", suggest: "project-setup" });
    expect(c.completion.requirements.map((r: { id: string }) => r.id)).toEqual(["reviewed", "configured", "validated", "confirmed", "created"]);
    expect(JSON.stringify(c)).not.toContain("function");
    expect(Object.keys(c)).not.toContain("respond");
  });

  it("both tasks are named by their own phrases; unsupported and negated requests start neither", () => {
    expect(matchGoal("Convert an estimate to a project")).toMatchObject({ ok: true, task: { id: "convert-estimate" } });
    expect(matchGoal("Convert estimate E-1042")).toMatchObject({ ok: true, task: { id: "convert-estimate" }, remainder: "E-1042" });
    expect(matchGoal("Reserve a hotel")).toMatchObject({ ok: true, task: { id: "reserve-hotel" } });
    for (const t of ["Do not convert an estimate", "Convert a hotel", "Estimate a project", "Create a project"]) expect(matchGoal(t)).toMatchObject({ ok: false });
  });
});

describe("selection: fixed and by capability", () => {
  const description = (composition: string, version: number, over: Partial<DiscoveredComposition> = {}): DiscoveredComposition => ({
    reference: { composition, version, definitionSha256: `${composition}${version}`.padEnd(64, "0") },
    title: composition,
    purpose: "",
    compatibility: { compositionsSidecar: "0.2", contractSha256: "", profileSha256: "", toolchainSha256: "", interactionSha256: "" },
    data: [{ name: "estimate", type: "object", required: true }, { name: "errors", type: "array", required: false }],
    inputs: [{ name: "projectName", kind: "text", required: true, private: false }, { name: "owner", kind: "text", required: true, private: false }, { name: "startDate", kind: "date", required: true, private: false }],
    actions: [{ name: "review", sentFrom: ["ready"], sends: [], carriesInputs: ["projectName", "owner", "startDate"], consequential: false, intendedNext: [] }, { name: "back", sentFrom: ["ready"], sends: [], carriesInputs: [], consequential: false, intendedNext: [] }],
    states: [],
    ...over,
  });
  const catalog = (compositions: DiscoveredComposition[]) => ({ schema: "composer.local-discovery/1" as const, scope: "local-synthetic" as const, published: false as const, authorizationGeneration: 0, compositions });

  it("a capability step takes the one composition whose declarations meet it, explains every candidate, and says it did not read meaning", () => {
    const req = ESTIMATE_TASK.steps.configure!;
    const hotelSearch = description("hotel-search", 2, { data: [{ name: "errors", type: "array", required: false }], actions: [{ name: "search", sentFrom: ["ready"], sends: [], carriesInputs: ["destination"], consequential: false, intendedNext: [] }] });
    const s = selectFor(catalog([hotelSearch, description("project-setup", 1)]), req, req.title);
    expect(s).toMatchObject({ ok: true, mode: "capability", chosen: { reference: { composition: "project-setup", version: 1 } } });
    if (!s.ok) throw new Error();
    expect(s.why[1]).toBe("matched by its declared data, inputs and actions, not by meaning");
    expect(s.candidates.find((c) => c.reference.composition === "hotel-search")).toMatchObject({ meets: false, unmet: expect.arrayContaining(["it declares no “estimate” data", "it declares no “review” action"]) });
  });

  it("when two different compositions meet a capability step, none is chosen; when none does, the step cannot run", () => {
    const req = ESTIMATE_TASK.steps.configure!;
    expect(selectFor(catalog([description("project-setup", 1), description("project-intake", 1)]), req, req.title)).toMatchObject({ ok: false, reason: expect.stringContaining("More than one composition meets this step (project-intake, project-setup)") });
    expect(selectFor(catalog([description("project-setup", 1, { inputs: [] })]), req, req.title)).toMatchObject({ ok: false, reason: expect.stringContaining("it declares no “projectName” input") });
  });
});

describe("the planner interface", () => {
  it("the session refuses a proposal that leaves the contract, and applies nothing of it", () => {
    const e = { step: "estimate", action: "choose", values: {}, payload: { estimateId: "E-1042" } };
    const ok = { consequential: false };
    expect(validatePlan(ESTIMATE_TASK, e, { next: { step: "invoice", data: {} } }, ok, new Set())).toContain("undeclared step “invoice”");
    expect(validatePlan(ESTIMATE_TASK, e, { tool: { name: "send_email", input: {}, summary: "", ok: true } }, ok, new Set())).toContain("undeclared tool “send_email”");
    expect(validatePlan(ESTIMATE_TASK, e, { commit: { outcome: "succeeded" } }, ok, new Set())).toContain("not the accepted consequential action");
    expect(validatePlan(ESTIMATE_TASK, e, { cancel: { text: "x" } }, ok, new Set())).toContain("not a declared way to cancel");
    expect(validatePlan(HOTEL_TASK, { ...e, step: "search", action: "search" }, { next: { step: "results", data: { memberNumber: "x" } } }, ok, new Set(["memberNumber"]))).toContain("private input “memberNumber”");
    expect(validatePlan(ESTIMATE_TASK, { ...e, step: "confirm", action: "convert" }, { say: { text: "done" } }, { consequential: true }, new Set())).toContain("needs a proposed outcome");
  });

  it("a planner that proposes an undeclared step or a version the catalog does not hold is refused in a real run", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const rogue: Planner = { ...scriptedPlanner, kind: "rogue", respond: () => ({ next: { step: "invoice", data: {} }, say: { text: "Invoiced." } }) };
    const s = await run(ctx, {}, { planner: rogue });
    const before = shown(s).surfaceId;
    await s.act(press(shown(s), "choose", 0), "Review");
    expect(last(s, "task")).toMatchObject({ event: "proposal-refused", text: expect.stringContaining("undeclared step “invoice”") });
    expect(shown(s).surfaceId).toBe(before);
    expect(lines(s)).not.toContain("Invoiced.");
    expect(s.snapshot().display).toMatchObject({ kind: "stopped" });
    const stale: Planner = { ...scriptedPlanner, kind: "stale", select: (task, step, catalog, pinned) => {
      const s2 = scriptedPlanner.select(task, step, catalog, pinned);
      return s2.ok ? { ...s2, chosen: { ...s2.chosen, reference: { ...s2.chosen.reference, version: 9 } } } : s2;
    } };
    const s3 = await run(ctx, {}, { planner: stale });
    expect(s3.snapshot().display).toBeNull();
    expect(last(s3, "task")).toMatchObject({ event: "proposal-refused", text: expect.stringContaining("is not an exact version agents can use now") });
  });
});

describe("Convert an estimate to a project, through the governed host", () => {
  it("fresh device: the packaged compositions are drafts, so the task cannot run; nothing is used in their place", async () => {
    const store = memory();
    const ctx = await contextFor(await loadLibrary(store), store);
    const p = await preflight(ctx, ESTIMATE_TASK);
    expect(p.canStart).toBe(false);
    expect(p.steps.map((x) => [x.step, x.mode, x.ok])).toEqual([["estimate", "fixed", false], ["configure", "capability", false], ["confirm", "fixed", false]]);
    expect(p.steps[0]!.excluded[0]!.reasons[0]).toMatchObject({ kind: "status" });
    expect(p.steps[1]).toMatchObject({ composition: "project-setup", open: { composition: "project-setup", version: 1 }, reason: expect.stringContaining("No composition agents can use meets this step") });
    const s = await run(ctx);
    expect(s.snapshot().display).toBeNull();
    expect(s.completeness()).toMatchObject({ status: "incomplete" });
  });

  it("a successful conversion: approved estimate reviewed, project configured, conversion confirmed and created; completed from evidence", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const s = await run(ctx);
    expect(last(s, "discovered")).toMatchObject({ step: "estimate", mode: "fixed", chosen: { composition: "estimate-review", version: 1 } });
    expect(s.completeness()).toMatchObject({ status: "in-progress" });
    expect(shown(s)).toMatchObject({ composition: "estimate-review", state: "list" });
    await s.act(press(shown(s), "choose", 0), "Review E-1042");
    expect(shown(s).state).toBe("detail");
    await s.act(press(shown(s), "continue"), "Set up the project");
    const configure = [...s.snapshot().records].reverse().find((r) => r.kind === "discovered");
    expect(configure).toMatchObject({ step: "configure", mode: "capability", chosen: { composition: "project-setup", version: 1 }, why: expect.arrayContaining(["matched by its declared data, inputs and actions, not by meaning"]) });
    // Capability selection considered every eligible composition, and says why the hotel ones do not fit.
    expect((configure as { candidates: Array<{ reference: { composition: string }; meets: boolean }> }).candidates.filter((c) => !c.meets).map((c) => c.reference.composition)).toEqual(expect.arrayContaining(["hotel-results", "estimate-review", "conversion-review"]));
    await s.act(press(shown(s), "review", 0, PROJECT), "Review the conversion");
    expect(shown(s)).toMatchObject({ composition: "conversion-review", state: "confirm" });
    const r = await s.act(press(shown(s), "convert"), "Convert to project");
    expect(r).toMatchObject({ accepted: true, commitment: { status: "pending" } });
    expect(s.snapshot().display).toMatchObject({ kind: "completed", outcome: { title: "Project created (simulated)" } });
    const c = s.completeness()!;
    expect(c).toMatchObject({ schema: "composer.task-completeness/1", status: "completed", entity: { name: "estimateId", value: "E-1042" } });
    expect(c.requirements.map((x) => [x.id, x.met])).toEqual([["reviewed", true], ["configured", true], ["validated", true], ["confirmed", true], ["created", true]]);
    // Duplicate confirmation: refused by the host; it is not evidence.
    expect(await s.testConfirmingAgain()).toMatchObject({ accepted: false, code: "duplicate" });
    expect(s.completeness()!.requirements.find((x) => x.id === "confirmed")!.rejected).toEqual([expect.objectContaining({ why: "a negative test, not part of the journey" })]);
  });

  it("an estimate that is not approved, or already converted, cannot be converted: the precondition is recorded and the task does not proceed", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const s = await run(ctx);
    await s.act(press(shown(s), "choose", 2), "Review E-1051");
    expect(shown(s).state).toBe("blocked");
    expect(last(s, "task")).toMatchObject({ event: "precondition", id: "estimate-approved", text: expect.stringContaining("awaiting approval") });
    expect(shown(s).actions.map((a) => a.name)).toEqual(["back"]);
    await s.act(press(shown(s), "back"), "Back");
    await s.act(press(shown(s), "choose", 3), "Review E-1060");
    expect(last(s, "task")!.text).toContain("already been converted");
    // Reviewing a non-approved estimate is not evidence for "the approved estimate was reviewed".
    const reviewed = s.completeness()!.requirements.find((x) => x.id === "reviewed")!;
    expect(reviewed.met).toBe(false);
    expect(reviewed.rejected.map((x) => x.why)).toEqual(["its answer was not status Approved", "its answer was not status Approved"]);
  });

  it("missing or invalid configuration: required fields refused by the host; a past date or an existing name refused by the tool", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const s = await run(ctx);
    await s.act(press(shown(s), "choose", 0), "Review");
    await s.act(press(shown(s), "continue"), "Set up");
    const setup = shown(s);
    expect(await s.act(press(setup, "review", 0, { projectName: "", owner: "A", startDate: "1 Feb" }), "Review")).toMatchObject({ accepted: false, code: "invalid-input" });
    expect(last(s, "action")!.fields).toEqual({ projectName: "Project name is required", owner: "Project owner needs at least 2 characters", startDate: "Start date is not a date in the form YYYY-MM-DD" });
    await s.act(press(setup, "review", 0, { projectName: "Riverside office move", owner: "Avery Lindqvist", startDate: "2026-01-05" }), "Review");
    expect(shown(s)).toMatchObject({ composition: "project-setup", state: "invalid" });
    expect(last(s, "task")).toMatchObject({ event: "precondition", id: "project-valid", text: expect.stringContaining("already exists") });
    expect(last(s, "task")!.text).toContain("cannot be in the past");
    // The values were provided (the host accepted the action) but the tool rejected them: not accepted configuration.
    const r = s.completeness()!.requirements;
    expect(r.find((x) => x.id === "configured")!.met).toBe(true);
    expect(r.find((x) => x.id === "validated")).toMatchObject({ met: false, rejected: [expect.objectContaining({ why: "the tool did not answer successfully" })] });
  });

  it("unexpected and unacceptable lookup data: shown as the data decides, or refused by the composition's own rules", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const s1 = await run(ctx, { lookup: "unexpected-next" });
    await s1.act(press(shown(s1), "choose", 0), "Review");
    expect(shown(s1).state).toBe("list");
    expect(lines(s1).at(-1)).toBe("I could not open that estimate. Please choose again.");
    const s2 = await run(ctx, { lookup: "unacceptable-data" });
    const list = shown(s2);
    await s2.act(press(list, "choose", 0), "Review");
    expect(last(s2, "refused-surface")).toMatchObject({ stage: "data" });
    expect(shown(s2).surfaceId).toBe(list.surfaceId);
  });

  it("cancellation before commitment: nothing is committed, the screen becomes a record, and the task reads cancelled", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const s = await run(ctx);
    await toConfirm(s);
    await s.act(press(shown(s), "cancel"), "Cancel the conversion");
    expect(s.snapshot().display).toMatchObject({ kind: "cancelled", outcome: { title: "Cancelled" } });
    expect(s.host.commitments()).toEqual([]);
    expect(s.completeness()).toMatchObject({ status: "cancelled" });
  });

  it("failed, pending and unknown outcomes: failed allows a new confirmation; pending and unknown wait; each reads as such", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const cond = { outcome: "fails" };
    const s = await run(ctx, cond);
    await toConfirm(s);
    const first = shown(s).surfaceId;
    await s.act(press(shown(s), "convert"), "Convert");
    expect(s.completeness()).toMatchObject({ status: "failed" });
    expect(shown(s).surfaceId).not.toBe(first);
    cond.outcome = "normal";
    await s.act(press(shown(s), "convert"), "Convert");
    expect(s.completeness()).toMatchObject({ status: "completed" });

    const p = await run(ctx, { outcome: "pending" });
    await toConfirm(p);
    await p.act(press(shown(p), "convert"), "Convert");
    expect(p.completeness()).toMatchObject({ status: "pending" });
    expect(await p.testConfirmingAgain()).toMatchObject({ accepted: false, code: "duplicate" });

    // A fresh device: the pending conversion above still holds this device's host (a second one waits until it settles).
    const store2 = memory();
    const u = await run(await contextFor(await enterprise(store2), store2), { outcome: "unknown" });
    await toConfirm(u);
    await u.act(press(shown(u), "convert"), "Convert");
    expect(u.completeness()).toMatchObject({ status: "unknown" });
    await u.settle(u.snapshot().open!.key, "succeeded", "reconcile");
    expect(u.completeness()).toMatchObject({ status: "completed" });
  });

  it("withdrawal mid-session: nothing new runs; a completed outcome stays completed after a later withdrawal", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const s = await run(ctx);
    await s.act(press(shown(s), "choose", 0), "Review");
    const definition = ctx.loaded.library.get("estimate-review", 1)!;
    await withdrawApproval({ definition, host: ctx.hosts.get("estimate-review@1")!, authority: ctx.authority, origin: "device" });
    expect(await s.act(press(shown(s), "continue"), "Set up")).toMatchObject({ accepted: false, code: "withdrawn" });
    expect(s.completeness()).toMatchObject({ status: "incomplete" });

    const store2 = memory();
    const ctx2 = await contextFor(await enterprise(store2), store2);
    const done = await run(ctx2);
    await toConfirm(done);
    await done.act(press(shown(done), "convert"), "Convert");
    expect(done.completeness()!.status).toBe("completed");
    const review = ctx2.loaded.library.get("conversion-review", 1)!;
    await withdrawApproval({ definition: review, host: ctx2.hosts.get("conversion-review@1")!, authority: ctx2.authority, origin: "device" });
    await done.authorizationChanged();
    const after = done.completeness()!;
    expect(after.status).toBe("completed");
    expect(after.notes.join(" ")).toContain("does not change what was completed before it");
  });
});

describe("completeness: no false positives", () => {
  it("every composition passes its design checks, yet a success for a different estimate does not complete the task", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const s = await run(ctx, { outcome: "wrong-entity" });
    await toConfirm(s);
    await s.act(press(shown(s), "convert"), "Convert");
    // The run reached a successful settlement and every screen was governed and shown...
    expect(s.snapshot().settled).toMatchObject({ status: "succeeded" });
    expect(s.snapshot().records.filter((r) => r.kind === "refused-surface")).toEqual([]);
    // ...but the project was created from another estimate than the one confirmed.
    const c = s.completeness()!;
    expect(c.status).toBe("incomplete");
    expect(c.requirements.find((x) => x.id === "created")).toMatchObject({ met: false, rejected: [expect.objectContaining({ why: "it succeeded for E-1043, not E-1042" })] });
    expect(c.notes.join(" ")).toContain("A success alone does not complete it");
  });

  it("a commitment recovered from an earlier run, settled in this one, is not this run's evidence", async () => {
    const store = memory();
    const loaded = await enterprise(store);
    const first = await run(await contextFor(loaded, store), { outcome: "pending" });
    await toConfirm(first);
    await first.act(press(shown(first), "convert"), "Convert");
    const key = first.snapshot().open!.key;
    // A reload: a new run on this device re-attaches the pending conversion, and reconciles it.
    const second = await run(await contextFor(loaded, store));
    expect(second.snapshot().open).toMatchObject({ key, reattached: true });
    await second.settle(key, "succeeded", "reconcile");
    const c = second.completeness()!;
    expect(c.status).not.toBe("completed");
    expect(c.notes.join(" ")).toContain("a commitment accepted in an earlier run was settled here. It is not evidence for this run.");
    expect(c.requirements.find((x) => x.id === "created")).toMatchObject({ met: false, rejected: [expect.objectContaining({ why: "a commitment this run did not accept (recovered from an earlier run)" })] });
  });

  it("a run started midway: its synthetic prerequisites are shown, never counted", async () => {
    const store = memory();
    const loaded = await enterprise(store);
    const ctx = await contextFor(loaded, store);
    const s = await PlaygroundSession.create(() => ctx, { today: () => TODAY });
    const ref = agentCatalog(await discover(ctx)).compositions.find((c) => c.reference.composition === "conversion-review")!.reference;
    await s.start(ESTIMATE_TASK, "Test Conversion review v1", { pinned: ref });
    expect(shown(s)).toMatchObject({ composition: "conversion-review" });
    expect(s.snapshot().records.filter((r) => r.kind === "tool").every((r) => (r as { synthetic?: boolean }).synthetic)).toBe(true);
    await s.act(press(shown(s), "convert"), "Convert");
    const c = s.completeness()!;
    expect(c.status).not.toBe("completed");
    expect(c.requirements.find((x) => x.id === "reviewed")).toMatchObject({ met: false, rejected: [expect.objectContaining({ why: expect.stringContaining("synthetic prerequisite") })] });
    expect(c.requirements.find((x) => x.id === "configured")!.met).toBe(false);
    expect(c.requirements.find((x) => x.id === "validated")).toMatchObject({ met: false, rejected: [expect.objectContaining({ why: expect.stringContaining("synthetic prerequisite") })] });
    expect(c.requirements.find((x) => x.id === "created")!.met).toBe(true);
  });

  it("the hotel task completes only on its reservation's success, correlated to the chosen hotel", async () => {
    const store = memory();
    let loaded = await loadLibrary(store);
    const governor = await governorFor();
    const made = await createDraft(loaded, "hotel-search", store);
    if (!made.ok) throw new Error(made.reason);
    const fixed = await editDraft(made.loaded, "hotel-search", 2, (d) => applyInputChange(d, interactionIssues(d)[0]!.fix), store);
    if (!fixed.ok) throw new Error(fixed.reason);
    const approved = await approveVersion(fixed.loaded, governor, "hotel-search", 2, await checkVersion(governor, fixed.loaded.library.get("hotel-search", 2)!, store), store, memoryAuthority(deviceOf(store)));
    if (!approved.ok) throw new Error(approved.reason);
    loaded = approved.loaded;
    const ctx = await contextFor(loaded, store);
    const s = await PlaygroundSession.create(() => ctx, { today: () => TODAY });
    await s.start(HOTEL_TASK, "Reserve a hotel");
    expect(s.completeness()!.status).toBe("in-progress");
    await s.act(press(shown(s), "search", 0, { destination: "Lisbon", checkIn: "2027-03-10", checkOut: "2027-03-13", guests: "2" }), "Search hotels");
    await s.act(press(shown(s), "choose", 1), "Choose");
    expect(s.completeness()!.requirements.map((x) => [x.id, x.met])).toEqual([["searched", true], ["chosen", true], ["confirmed", false], ["reserved", false]]);
    await s.act(press(shown(s), "reserve"), "Reserve");
    expect(s.completeness()).toMatchObject({ status: "completed", entity: { name: "hotelId", value: "h-102" } });
  });

  it("the evaluator is read-only: evaluating changes nothing in the run or the trace", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store), store);
    const s = await run(ctx);
    await toConfirm(s);
    const before = JSON.stringify(s.trace());
    const snapshot = JSON.stringify(s.snapshot().records);
    evaluateCompletion(ESTIMATE_TASK, { session: s.host.session, records: s.snapshot().records }, { ended: null });
    s.completeness();
    expect(JSON.stringify(s.trace())).toBe(before);
    expect(JSON.stringify(s.snapshot().records)).toBe(snapshot);
    expect(s.trace()).toMatchObject({ schema: "composer.playground-trace/2", task: "convert-estimate", taskVersion: 1, planner: "scripted" });
  });
});

describe("no eligible composition for a capability step", () => {
  it("the run stops at that step; the screen before it becomes a record; nothing is used in its place", async () => {
    const store = memory();
    const ctx = await contextFor(await enterprise(store, ["project-setup"]), store);
    const p = await preflight(ctx, ESTIMATE_TASK);
    expect(p.canStart).toBe(true);
    expect(p.steps.find((x) => x.step === "configure")).toMatchObject({ ok: false, mode: "capability", role: "later" });
    const s = await run(ctx);
    await s.act(press(shown(s), "choose", 0), "Review");
    await s.act(press(shown(s), "continue"), "Set up the project");
    expect(last(s, "discovered")).toMatchObject({ step: "configure", chosen: null, mode: "capability" });
    expect(s.snapshot().display).toMatchObject({ kind: "stopped", instance: { composition: "estimate-review" } });
    expect(s.snapshot().steps.map((x) => x.reference.composition)).toEqual(["estimate-review"]);
    expect(s.completeness()).toMatchObject({ status: "incomplete" });
  });
});
