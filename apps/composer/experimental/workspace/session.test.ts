/**
 * The Interactive Playground's session and simulated agent (experimental, local and synthetic): discovery and
 * exact resolution, an unsupported task refused, the multi-composition hotel journey through one governed host,
 * real input validation and repeated-item payloads, data-driven state selection, intended versus observed
 * transitions, the consequential lifecycle, authorization re-evaluated throughout the session, and redaction.
 */
import { setLeadsTo, type Host, type Instance } from "@dspack-studio/composer-core/compositions";
import { describe, expect, it } from "vitest";
import { approveVersion, createDraft, editDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import type { ListableStore } from "./commitments";
import { agentCatalog, discover } from "./discovery";
import { applyInputChange, interactionIssues } from "./interaction";
import { checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { PlaygroundSession, type PlaygroundContext, type SessionRecord } from "./session";
import { HOTEL_TASK, matchGoal, selectFor, type ToolBehaviour } from "./simulator";
import { restoreApproval, withdrawApproval } from "./withdrawal";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

const PRIVATE = "LOYAL-7731-PRIVATE";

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

async function contextFor(loaded: LoadedLibrary, store: ListableStore, shared = sharedMemory()): Promise<PlaygroundContext & { shared: typeof shared }> {
  const governor = await governorFor();
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  return { loaded, hosts, checks, governor, authority: memoryAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])), store, shared };
}

/** The packaged library, with Hotel search v2 corrected (its private field masked), checked and approved. */
async function corrected(store: ListableStore, also?: (loaded: LoadedLibrary) => Promise<LoadedLibrary>): Promise<LoadedLibrary> {
  const governor = await governorFor();
  let loaded = await loadLibrary(store);
  const made = await createDraft(loaded, "hotel-search", store);
  if (!made.ok) throw new Error(made.reason);
  const fixed = await editDraft(made.loaded, "hotel-search", 2, (d) => applyInputChange(d, interactionIssues(d)[0]!.fix), store);
  if (!fixed.ok) throw new Error(fixed.reason);
  const approved = await approveVersion(fixed.loaded, governor, "hotel-search", 2, await checkVersion(governor, fixed.loaded.library.get("hotel-search", 2)!, store), store);
  if (!approved.ok) throw new Error(approved.reason);
  loaded = approved.loaded;
  return also ? also(loaded) : loaded;
}

/** Hotel results v2 (the packaged draft) with Choose intended to lead to Confirm and Back to Ready, approved. */
async function withIntent(loaded: LoadedLibrary, store: ListableStore): Promise<LoadedLibrary> {
  const governor = await governorFor();
  const edited = await editDraft(loaded, "hotel-results", 2, (d) => {
    setLeadsTo(d, "choose", ["confirm"]);
    setLeadsTo(d, "back", ["ready"]);
  }, store);
  if (!edited.ok) throw new Error(edited.reason);
  const approved = await approveVersion(edited.loaded, governor, "hotel-results", 2, await checkVersion(governor, edited.loaded.library.get("hotel-results", 2)!, store), store);
  if (!approved.ok) throw new Error(approved.reason);
  return approved.loaded;
}

/** The event the renderer sends for a bound action, its context resolved against what was typed. */
function press(instance: Instance, name: string, k = 0, typed: Record<string, string> = {}) {
  const a = instance.actions.filter((x) => x.name === name)[k];
  if (!a) throw new Error(`no ${name} #${k} on ${instance.composition} (${instance.state})`);
  return { name, surfaceId: instance.surfaceId, sourceComponentId: a.componentId, context: { ...a.payload, ...Object.fromEntries(a.carries.map((c) => [c, typed[c] ?? instance.inputValues[c] ?? ""])) } };
}
const TRIP = { destination: "Lisbon", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2", memberNumber: PRIVATE };

async function started(ctx: PlaygroundContext, behaviour: { current: ToolBehaviour } = { current: "normal" }, toolDelay?: () => Promise<void>) {
  const s = await PlaygroundSession.create(() => ctx, { behaviour: () => behaviour.current, ...(toolDelay ? { toolDelay } : {}) });
  const goal = matchGoal("Reserve a hotel in Lisbon");
  if (!goal.ok) throw new Error(goal.reason);
  await s.start(goal.task, "Reserve a hotel in Lisbon", goal.matched);
  return s;
}
const shownNow = (s: PlaygroundSession) => {
  const d = s.snapshot().display;
  if (!d) throw new Error("nothing shown");
  return d.instance;
};
const kinds = (records: SessionRecord[]) => records.map((r) => r.kind);
const last = <K extends SessionRecord["kind"]>(s: PlaygroundSession, kind: K) => [...s.snapshot().records].reverse().find((r) => r.kind === kind) as Extract<SessionRecord, { kind: K }> | undefined;

describe("the simulated agent", () => {
  it("runs only scripted tasks, by their words: an unsupported request is said to be unsupported, never interpreted", () => {
    expect(matchGoal("Book me a flight to Rome")).toMatchObject({ ok: false, reason: expect.stringContaining("I can only run scripted tasks (“Reserve a hotel”)") });
    expect(matchGoal("")).toMatchObject({ ok: false });
    expect(matchGoal("I need a hotel in Porto")).toMatchObject({ ok: true, matched: "hotel" });
  });

  it("is given only eligible descriptors: the agent catalog holds no excluded version, reason or draft", async () => {
    const store = memory();
    const ctx = await contextFor(await loadLibrary(store), store);
    const catalog = agentCatalog(await discover(ctx, { examples: true }));
    const text = JSON.stringify(catalog);
    expect(Object.keys(catalog).sort()).toEqual(["authorizationGeneration", "compositions", "published", "schema", "scope"]);
    expect(text).not.toContain("excluded");
    expect(text).not.toContain("reasons");
    expect(text).not.toContain("draft");
    expect(catalog.compositions.map((c) => `${c.reference.composition}@${c.reference.version}`)).toEqual(["hotel-results@1"]);
  });

  it("when no eligible version meets a step, the task cannot run: nothing else is used in its place", async () => {
    const store = memory();
    const ctx = await contextFor(await loadLibrary(store), store);
    const s = await started(ctx);
    const snap = s.snapshot();
    expect(snap.display).toBeNull();
    expect(snap.ended).toContain("no eligible version meets this step");
    const found = last(s, "discovered")!;
    expect(found).toMatchObject({ step: "search", chosen: null, refused: expect.stringContaining("No eligible Hotel search version is available") });
    // The designer still sees why: Hotel search v1 needs a safety update (diagnostics, not agent input).
    expect(found.excluded).toEqual([{ reference: expect.objectContaining({ composition: "hotel-search", version: 1 }), reasons: [{ kind: "safety", text: "Member number is private, but its field shows what is typed." }] }]);
    // A version that does not meet the step is not used either.
    const catalog = agentCatalog(await discover(ctx));
    const req = { ...HOTEL_TASK.steps.results!, actions: [...HOTEL_TASK.steps.results!.actions, { name: "cancel_booking" }] };
    expect(selectFor(catalog, req, "Hotel results")).toMatchObject({ ok: false, reason: expect.stringContaining("it declares no “cancel_booking” action") });
  });
});

describe("the hotel journey, through one governed host", () => {
  it("search, results and confirmation: discovery chooses each exact version; typed values are validated; the data chooses each state", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    const chosen = last(s, "discovered")!;
    expect(chosen).toMatchObject({ step: "search", chosen: { composition: "hotel-search", version: 2 } });
    expect(chosen.why[0]).toBe("the only eligible Hotel search version that meets this step");
    const search = shownNow(s);
    expect(search).toMatchObject({ composition: "hotel-search", version: 2, state: "ready" });

    // Invalid input: refused by the host, nothing runs, what was typed stays.
    const bad = await s.act(press(search, "search", 0, { ...TRIP, guests: "12" }), "Search");
    expect(bad).toMatchObject({ accepted: false, code: "invalid-input", fields: { guests: expect.stringContaining("between 1 and 8") } });
    expect(shownNow(s).surfaceId).toBe(search.surfaceId);

    // Field-valid, but the tool rejects the pair: the search again, in its invalid state, values kept, the private one not.
    await s.act(press(search, "search", 0, { ...TRIP, checkOut: "2026-03-09" }), "Search");
    const again = shownNow(s);
    expect(again).toMatchObject({ composition: "hotel-search", state: "invalid" });
    expect(again.inputValues).toMatchObject({ destination: "Lisbon", checkIn: "2026-03-10", guests: "2" });
    expect(again.inputValues.memberNumber ?? "").toBe("");
    expect(last(s, "surface")!.transition).toMatchObject({ verdict: "none-declared" });

    // A valid search: Hotel results is discovered and resolved; three synthetic hotels; the earlier screen is stale.
    await s.act(press(again, "search", 0, TRIP), "Search");
    const results = shownNow(s);
    expect(results).toMatchObject({ composition: "hotel-results", version: 1, state: "ready" });
    expect(last(s, "discovered")).toMatchObject({ step: "results", chosen: { composition: "hotel-results", version: 1 } });
    expect(last(s, "surface")!.transition).toMatchObject({ verdict: "none-declared", observed: { composition: "hotel-results", state: "ready" }, text: expect.stringContaining("another composition") });
    expect(s.host.act(press(again, "search", 0, TRIP))).toMatchObject({ accepted: false, code: "stale" });

    // Repeated items: the second card's Choose sends the second hotel, and the confirmation names it.
    const second = press(results, "choose", 1);
    expect(second.context).toEqual({ hotelId: "h-102" });
    // A payload that is not this card's own is refused by the host.
    expect(await s.act({ ...second, context: { hotelId: "h-101" } }, "Choose")).toMatchObject({ accepted: false, code: "payload-mismatch" });
    await s.act(second, "Choose Hotel Miradouro");
    const confirm = shownNow(s);
    expect(confirm).toMatchObject({ composition: "hotel-results", state: "confirm" });
    expect(JSON.stringify(confirm.messages)).toContain("Hotel Miradouro");

    // Back, the cancellation: the data without the choice chooses Ready again.
    await s.act(press(confirm, "back"), "Back");
    expect(shownNow(s).state).toBe("ready");
  });

  it("governed refusal and empty results: one hotel is refused by the rule, and the search stays; none shows the empty state", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    const search = shownNow(s);
    await s.act(press(search, "search", 0, { ...TRIP, destination: "Sintra" }), "Search");
    const refused = last(s, "refused-surface")!;
    expect(refused).toMatchObject({ stage: "lint", plain: expect.stringContaining("at least two options"), transition: { verdict: "refused", observed: null } });
    expect(shownNow(s).surfaceId).toBe(search.surfaceId);
    // The search is still the current screen, so it can be used again.
    await s.act(press(search, "search", 0, { ...TRIP, destination: "Faro" }), "Search");
    expect(shownNow(s)).toMatchObject({ composition: "hotel-results", state: "empty" });
  });

  it("unexpected next data: shown as the data chooses, never as the intent says, and compared with the intent", async () => {
    const store = memory();
    const loaded = await corrected(store, (l) => withIntent(l, store));
    const ctx = await contextFor(loaded, store);
    const behaviour = { current: "normal" as ToolBehaviour };
    const s = await started(ctx, behaviour);
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search");
    expect(last(s, "discovered")).toMatchObject({ step: "results", chosen: { composition: "hotel-results", version: 2 }, why: expect.arrayContaining([expect.stringContaining("the newest of 2 eligible")]) });
    await s.act(press(shownNow(s), "choose", 0), "Choose");
    expect(last(s, "surface")!.transition).toMatchObject({ verdict: "matches", intended: ["confirm"], observed: { state: "confirm" } });
    await s.act(press(shownNow(s), "back"), "Back");
    expect(last(s, "surface")!.transition).toMatchObject({ verdict: "matches", intended: ["ready"] });
    behaviour.current = "unexpected-next";
    await s.act(press(shownNow(s), "choose", 2), "Choose");
    expect(shownNow(s).state).toBe("ready");
    expect(last(s, "surface")!.transition).toMatchObject({ verdict: "does-not-match", intended: ["confirm"], observed: { state: "ready" } });
    behaviour.current = "unacceptable-data";
    await s.act(press(shownNow(s), "choose", 0), "Choose");
    expect(last(s, "refused-surface")).toMatchObject({ stage: "data", transition: { verdict: "refused", intended: ["confirm"] } });
  });
});

describe("consequential actions, synthetic outcomes only", () => {
  async function toConfirm(behaviour: { current: ToolBehaviour }, store = memory(), loaded?: LoadedLibrary) {
    const ctx = await contextFor(loaded ?? (await corrected(store)), store);
    const s = await started(ctx, behaviour);
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search");
    await s.act(press(shownNow(s), "choose", 1), "Choose");
    return { s, ctx, store };
  }

  it("confirmed, pending, then succeeded; pressed again is a duplicate; a conflicting outcome is refused", async () => {
    const { s } = await toConfirm({ current: "normal" });
    const confirm = shownNow(s);
    const r = await s.act(press(confirm, "reserve"), "Reserve");
    expect(r).toMatchObject({ accepted: true, commitment: { status: "pending" } });
    const key = r!.accepted ? r!.commitment!.key : "";
    expect(s.snapshot().records.filter((x) => x.kind === "commitment").map((x) => (x as { status: string }).status)).toEqual(["pending", "succeeded"]);
    expect(s.snapshot().ended).toContain("succeeded");
    expect(await s.act(press(confirm, "reserve"), "Reserve")).toMatchObject({ accepted: false, code: "duplicate", key });
    await s.settle(key, "failed", "conflict");
    expect(last(s, "commitment")).toMatchObject({ refused: { code: "conflict" }, status: "succeeded" });
  });

  it("a failed outcome: a new attempt is a new screen with a new key", async () => {
    const behaviour = { current: "reservation-fails" as ToolBehaviour };
    const { s } = await toConfirm(behaviour);
    const first = shownNow(s);
    const r1 = await s.act(press(first, "reserve"), "Reserve");
    const retry = shownNow(s);
    expect(retry.surfaceId).not.toBe(first.surfaceId);
    expect(retry.state).toBe("confirm");
    behaviour.current = "normal";
    const r2 = await s.act(press(retry, "reserve"), "Reserve");
    expect(r1!.accepted && r2!.accepted && r1!.commitment!.key !== r2!.commitment!.key).toBe(true);
    expect(s.snapshot().settled).toMatchObject({ status: "succeeded" });
  });

  it("an unknown outcome is reconciled by its key; a pending one survives a reload settle-only and refuses a second reservation", async () => {
    const store = memory();
    const loaded = await corrected(store);
    const { s } = await toConfirm({ current: "reservation-unknown" }, store, loaded);
    await s.act(press(shownNow(s), "reserve"), "Reserve");
    const open = s.snapshot().open!;
    expect(open).toMatchObject({ status: "unknown", action: "reserve", reattached: false });
    await s.settle(open.key, "succeeded", "reconcile");
    expect(last(s, "commitment")).toMatchObject({ status: "succeeded", note: expect.stringContaining("Reconciled by its key") });

    // Pending, then a reload: a new session re-attaches it settle-only; a second reservation waits for it.
    const pendingRun = await toConfirm({ current: "reservation-pending" }, store, loaded);
    await pendingRun.s.act(press(shownNow(pendingRun.s), "reserve"), "Reserve");
    const pendingKey = pendingRun.s.snapshot().open!.key;
    const ctx2 = await contextFor(loaded, store);
    const reloaded = await started(ctx2);
    expect(reloaded.snapshot().open).toMatchObject({ key: pendingKey, status: "pending", reattached: true });
    await reloaded.act(press(shownNow(reloaded), "search", 0, TRIP), "Search");
    await reloaded.act(press(shownNow(reloaded), "choose", 0), "Choose");
    expect(await reloaded.act(press(shownNow(reloaded), "reserve"), "Reserve")).toMatchObject({ accepted: false, code: "duplicate", key: pendingKey });
    await reloaded.settle(pendingKey, "succeeded", "reconcile");
    expect(reloaded.snapshot().open).toBeNull();
  });
});

describe("authorization throughout the session", () => {
  const withdraw = async (ctx: PlaygroundContext, id: string, version: number) => {
    const definition = ctx.loaded.library.get(id, version)!;
    const r = await withdrawApproval({ definition, host: ctx.hosts.get(`${id}@${version}`)!, authority: ctx.authority, origin: "packaged" });
    if (!r.ok) throw new Error(r.reason);
  };

  it("withdrawal after discovery and initial resolution, while the screen is shown: nothing on it runs, and nothing replaces it", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search");
    const results = shownNow(s);
    await withdraw(ctx, "hotel-results", 1);
    // The next action reads the authority: refused by the host, the session's host refuses the composition.
    expect(await s.act(press(results, "choose", 0), "Choose")).toMatchObject({ accepted: false, code: "withdrawn" });
    expect(s.host.isWithdrawn("hotel-results")).toBe(true);
    expect(s.snapshot().display!.inactive).toContain("Not eligible");
    expect(s.snapshot().ended).toContain("Authorization");
    expect(last(s, "authorization")!.reasons).toEqual([{ kind: "withdrawn", text: "Its approval is withdrawn on this device." }]);
  });

  it("a withdrawal while the canvas shows a screen applies as soon as the session is told, before anything is pressed", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    await withdraw(ctx, "hotel-search", 2);
    await s.authorizationChanged();
    expect(s.snapshot().display!.inactive).toContain("Not eligible");
    expect(s.host.act(press(shownNow(s), "search", 0, TRIP))).toMatchObject({ accepted: false, code: "withdrawn" });
  });

  it("a withdrawal while the tool runs or the next screen is prepared: that screen is never exposed", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    let during: (() => Promise<void>) | null = null;
    const s = await started(ctx, { current: "normal" }, async () => {
      if (during) await during();
    });
    // The results step is resolved first, then withdrawn while the second tool call runs.
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search");
    const results = shownNow(s);
    during = () => withdraw(ctx, "hotel-results", 1);
    await s.act(press(results, "choose", 0), "Choose");
    expect(shownNow(s).surfaceId).toBe(results.surfaceId);
    expect(s.snapshot().display!.inactive).not.toBeNull();
    expect(kinds(s.snapshot().records)).not.toContain("refused-surface");
    expect(s.snapshot().records.filter((r) => r.kind === "surface").length).toBe(2);
  });

  it("stale authorization after a restoration elsewhere: this tab's approval predates it, so the session refuses", async () => {
    const store = memory();
    const loaded = await corrected(store);
    const shared = sharedMemory();
    const ctx = await contextFor(loaded, store, shared);
    const other = await contextFor(loaded, store, shared);
    const s = await started(ctx);
    await withdraw(other, "hotel-search", 2);
    const restored = await restoreApproval({ governor: other.governor, definition: other.loaded.library.get("hotel-search", 2)!, host: other.hosts.get("hotel-search@2")!, authority: other.authority });
    expect(restored.ok).toBe(true);
    expect(await s.act(press(shownNow(s), "search", 0, TRIP), "Search")).toMatchObject({ accepted: false, code: "withdrawn" });
    expect(last(s, "authorization")!.reasons!.map((r) => r.kind)).toEqual(["stale"]);
  });

  it("a withdrawal while a reservation is pending: nothing new runs, and the commitment can still be reconciled", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx, { current: "reservation-pending" });
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search");
    await s.act(press(shownNow(s), "choose", 0), "Choose");
    await s.act(press(shownNow(s), "reserve"), "Reserve");
    const key = s.snapshot().open!.key;
    await withdraw(ctx, "hotel-results", 1);
    await s.authorizationChanged();
    // Applied at once, although the screen already accepted nothing more because of the pending commitment.
    expect(s.host.isWithdrawn("hotel-results")).toBe(true);
    expect(s.snapshot()).toMatchObject({ authorized: false, display: { inactive: expect.stringContaining("Not eligible") } });
    expect(await s.act(press(shownNow(s), "back"), "Back")).toMatchObject({ accepted: false });
    await s.settle(key, "succeeded", "reconcile");
    expect(last(s, "commitment")).toMatchObject({ status: "succeeded", note: expect.stringContaining("reconciling an accepted commitment stays allowed") });
  });

  it("an unavailable authority refuses new actions", async () => {
    const store = memory();
    const loaded = await corrected(store);
    const ctx = await contextFor(loaded, store);
    const s = await started(ctx);
    const blocked: PlaygroundContext = { ...ctx, authority: { ...ctx.authority, available: false, reason: "storage is unavailable" } };
    const s2 = await PlaygroundSession.create(() => blocked, { behaviour: () => "normal" });
    await s2.start(HOTEL_TASK, "hotel", "hotel");
    expect(s2.snapshot().display).toBeNull();
    expect(last(s2, "discovered")).toMatchObject({ chosen: null });
    void s;
  });
});

describe("sensitive data", () => {
  it("a private value typed into the journey appears in no record, trace, agent message or stored entry", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    await s.act(press(shownNow(s), "search", 0, { ...TRIP, guests: "12" }), "Search");
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search");
    await s.act(press(shownNow(s), "choose", 0), "Choose");
    await s.act(press(shownNow(s), "reserve"), "Reserve");
    const trace = JSON.stringify(s.trace());
    expect(trace).not.toContain(PRIVATE);
    expect(trace).toContain("[sensitive]");
    const stored = Array.from({ length: store.length }, (_, i) => store.getItem(store.key(i)!) ?? "").join("\n");
    expect(stored).not.toContain(PRIVATE);
    // Positive control: the value was typed and sent with the action, so the search above is meaningful.
    const action = s.snapshot().records.find((r) => r.kind === "action" && r.accepted && r.event.name === "search") as Extract<SessionRecord, { kind: "action" }>;
    expect(action.event.context.memberNumber).toBe("[sensitive]");
  });
});
