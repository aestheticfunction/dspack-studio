/**
 * The Interactive Playground's session and simulated agent (experimental, local and synthetic): discovery and
 * exact resolution, an unsupported task refused, the multi-composition hotel journey through one governed host,
 * real input validation and repeated-item payloads, data-driven state selection, intended versus observed
 * transitions, the consequential lifecycle, authorization re-evaluated throughout the session, and redaction.
 * The refinement after the independent review adds: declared-phrase matching (T1), the read-only preflight (T2),
 * an agent line for every screen (T4), ended screens as records and negative tests through the host (T5),
 * private values cleared after accepted use (T6, J6), and participant wording (T12).
 */
import { setLeadsTo, type Host, type Instance } from "@dspack-studio/composer-core/compositions";
import { describe, expect, it } from "vitest";
import { approveVersion, createDraft, editDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import type { ListableStore } from "./commitments";
import { agentCatalog, discover } from "./discovery";
import { applyInputChange, interactionIssues } from "./interaction";
import { checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { PlaygroundSession, preflight, type PlaygroundContext, type SessionRecord } from "./session";
import { defaultQuery, HOTEL_TASK, matchGoal, selectFor, type Conditions } from "./simulator";

/** The hotel's test conditions, by the behaviour names its tests have always used. */
type ToolBehaviour = "normal" | "unexpected-next" | "unacceptable-data" | "reservation-fails" | "reservation-unknown" | "reservation-pending";
const hotelConditions = (b: ToolBehaviour): Conditions => (b.startsWith("reservation-") ? { answers: "normal", outcome: b } : { answers: b, outcome: "normal" });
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

async function contextFor(loaded: LoadedLibrary, store: ListableStore, shared = deviceOf(store)): Promise<PlaygroundContext & { shared: typeof shared }> {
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
  const approved = await approveVersion(fixed.loaded, governor, "hotel-search", 2, await checkVersion(governor, fixed.loaded.library.get("hotel-search", 2)!, store), store, memoryAuthority(deviceOf(store)));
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
  const approved = await approveVersion(edited.loaded, governor, "hotel-results", 2, await checkVersion(governor, edited.loaded.library.get("hotel-results", 2)!, store), store, memoryAuthority(deviceOf(store)));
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
  const s = await PlaygroundSession.create(() => ctx, { conditions: () => hotelConditions(behaviour.current), ...(toolDelay ? { toolDelay } : {}) });
  const goal = matchGoal("Reserve a hotel in Lisbon");
  if (!goal.ok) throw new Error(goal.reason);
  await s.start(goal.task, "Reserve a hotel in Lisbon", { remainder: goal.remainder });
  return s;
}
const shownNow = (s: PlaygroundSession) => {
  const d = s.snapshot().display;
  if (!d) throw new Error("nothing shown");
  return d.instance;
};
const kinds = (records: SessionRecord[]) => records.map((r) => r.kind);
const agentLines = (s: PlaygroundSession) => s.snapshot().records.filter((r) => r.kind === "agent").map((r) => (r as { text: string }).text);
/** The agent line a person sees: the latest agent record, only if it was said for the screen now shown. */
const currentLine = (s: PlaygroundSession) => {
  const rs = s.snapshot().records;
  const surface = [...rs].reverse().find((r) => r.kind === "surface" || r.kind === "refused-surface");
  const agent = [...rs].reverse().find((r) => r.kind === "agent") as { n: number; text: string } | undefined;
  return agent && (!surface || agent.n > surface.n) ? agent.text : null;
};
const last = <K extends SessionRecord["kind"]>(s: PlaygroundSession, kind: K) => [...s.snapshot().records].reverse().find((r) => r.kind === kind) as Extract<SessionRecord, { kind: K }> | undefined;

describe("declared-phrase matching (T1, decision J1)", () => {
  // The review's twenty requests (appendix B): only a request that begins with a declared phrase starts the task.
  const STARTS = ["Reserve a hotel", "Reserve a hotel in Lisbon", "Reserve a hotel in Faro", "reserve a hotel.", "Please reserve a hotel", "Book a hotel"];
  const REFUSED = [
    "Reserve a restaurant",
    "Book a meeting room",
    "I do not want to reserve a hotel",
    "Cancel my hotel reservation",
    "Book a flight",
    "Do not book a hotel",
    "What is a hotel?",
    "Where should I stay calm?",
    "Is there room for improvement?",
    "Show me the hotels I already booked",
    "motel room",
    "reserve",
    "HOTEL",
    "I have reservations about this",
    "hostel",
    "book",
    "Plan a trip to Lisbon",
    "reserve a hotels",
    "reserve a hotelroom",
    "",
  ];
  it.each(STARTS)("starts “Reserve a hotel”: %s", (text) => {
    expect(matchGoal(text)).toMatchObject({ ok: true, task: { id: "reserve-hotel" } });
  });
  it.each(REFUSED)("refuses, never interprets: %s", (text) => {
    expect(matchGoal(text)).toMatchObject({ ok: false });
  });
  it("returns what was not read, and the agent says it was not read", async () => {
    expect(matchGoal("Reserve a hotel in Lisbon for 2 nights")).toMatchObject({ ok: true, remainder: "in Lisbon for 2 nights" });
    expect(matchGoal("Reserve a hotel")).toMatchObject({ ok: true, remainder: "" });
    const store = memory();
    const s = await started(await contextFor(await corrected(store), store));
    expect(agentLines(s)[0]).toBe("I run the scripted task “Reserve a hotel”. I did not read the rest of your request (“in Lisbon”); type the details on the screen.");
    expect(last(s, "request")).toMatchObject({ remainder: "in Lisbon" });
  });
  it("refuses a request two declared tasks would both claim", () => {
    const other = { ...HOTEL_TASK, id: "other", title: "Other", phrases: ["reserve a hotel"] };
    expect(matchGoal("Reserve a hotel", [HOTEL_TASK, other])).toMatchObject({ ok: false, reason: expect.stringContaining("more than one scripted task") });
  });
});

describe("the simulated agent", () => {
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
    expect(snap.ended).toContain("Hotel search has no version agents can use");
    const found = last(s, "discovered")!;
    expect(found).toMatchObject({ step: "search", chosen: null, refused: expect.stringContaining("Hotel search has no version agents can use now") });
    // The designer still sees why: Hotel search v1 asks for a private value (diagnostics, not agent input).
    expect(found.excluded).toEqual([{ reference: expect.objectContaining({ composition: "hotel-search", version: 1 }), reasons: [{ kind: "safety", text: "It asks for a private value (member number). Agents can't be offered screens that do." }] }]);
    const catalog = agentCatalog(await discover(ctx));
    const req = { ...HOTEL_TASK.steps.results!, actions: [...HOTEL_TASK.steps.results!.actions, { name: "cancel_booking" }] };
    expect(selectFor(catalog, req, "Hotel results")).toMatchObject({ ok: false, reason: expect.stringContaining("it declares no “cancel_booking” action") });
  });

  it("the default search a run started on the results uses is derived from the date, so it is never in the past", () => {
    expect(defaultQuery(new Date("2026-11-29T12:00:00Z"))).toEqual({ destination: "Lisbon", checkIn: "2027-01-10", checkOut: "2027-01-13", guests: 2 });
    expect(defaultQuery(new Date("2027-12-31T23:00:00Z"))).toMatchObject({ checkIn: "2028-02-10", checkOut: "2028-02-13" });
  });
});

describe("read-only preflight (T2)", () => {
  it("before a run: whether it can start, which composition blocks it and why, and where to fix it; records nothing", async () => {
    const store = memory();
    const fresh = await contextFor(await loadLibrary(store), store);
    const before = JSON.stringify(fresh.shared.record);
    const p = await preflight(fresh, HOTEL_TASK);
    expect(p.canStart).toBe(false);
    expect(p.steps.map((x) => [x.step, x.role, x.ok])).toEqual([["search", "entry", false], ["results", "later", true]]);
    expect(p.steps[0]).toMatchObject({ title: "Hotel search", open: { composition: "hotel-search", version: 1 }, excluded: [{ reasons: [{ kind: "safety", text: "It asks for a private value (member number). Agents can't be offered screens that do." }] }] });
    expect(JSON.stringify(fresh.shared.record)).toBe(before);
    // Launched on Hotel results v1: the entry is the results, and it can start.
    const pinned = await preflight(fresh, HOTEL_TASK, { composition: "hotel-results", version: 1, definitionSha256: (await discover(fresh)).eligible[0]!.reference.definitionSha256 });
    expect(pinned).toMatchObject({ canStart: true, steps: [{ step: "results", role: "entry", ok: true, chosen: { version: 1 } }, { step: "search", role: "later", ok: false }] });
    // Once Hotel search v2 is corrected and approved, it can.
    const store2 = memory();
    const ready = await contextFor(await corrected(store2), store2);
    expect(await preflight(ready, HOTEL_TASK)).toMatchObject({ canStart: true, steps: [{ ok: true, chosen: { composition: "hotel-search", version: 2 } }, { ok: true }] });
  });
});

describe("the hotel journey, through one governed host", () => {
  it("search, results and confirmation: discovery chooses each exact version; typed values are validated with their labels; the data chooses each state", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    const chosen = last(s, "discovered")!;
    expect(chosen).toMatchObject({ step: "search", chosen: { composition: "hotel-search", version: 2 } });
    expect(chosen.why[0]).toBe("the only version of Hotel search agents can use that meets this step");
    const search = shownNow(s);
    expect(search).toMatchObject({ composition: "hotel-search", version: 2, state: "ready" });
    expect(currentLine(s)).toBe(HOTEL_TASK.wording.greeting);

    // Invalid input: refused by the host, nothing runs, what was typed stays; the fields are named by their labels.
    const bad = await s.act(press(search, "search", 0, { ...TRIP, guests: "12", checkIn: "10 March" }), "Search hotels");
    expect(bad).toMatchObject({ accepted: false, code: "invalid-input" });
    expect(last(s, "action")!.fields).toEqual({ checkIn: "Check-in date is not a date in the form YYYY-MM-DD", guests: "Guests must be between 1 and 8" });
    expect(shownNow(s).surfaceId).toBe(search.surfaceId);
    expect(currentLine(s)).toBe("Some details need fixing. What you typed stays.");

    // Field-valid, but the tool rejects the pair: the search again, in its invalid state, values kept, the private one not.
    await s.act(press(search, "search", 0, { ...TRIP, checkOut: "2026-03-09" }), "Search hotels");
    const again = shownNow(s);
    expect(again).toMatchObject({ composition: "hotel-search", state: "invalid" });
    expect(again.inputValues).toMatchObject({ destination: "Lisbon", checkIn: "2026-03-10", guests: "2" });
    expect(again.inputValues.memberNumber ?? "").toBe("");
    expect(last(s, "surface")!.transition).toMatchObject({ verdict: "none-declared" });

    // A valid search: Hotel results is discovered and resolved; three synthetic hotels; the earlier screen is stale.
    await s.act(press(again, "search", 0, TRIP), "Search hotels");
    const results = shownNow(s);
    expect(results).toMatchObject({ composition: "hotel-results", version: 1, state: "ready" });
    expect(currentLine(s)).toBe("I found 3 hotels in Lisbon for 3 nights. Choose one to see the confirmation.");
    expect(last(s, "action")!.summary).toBe("You pressed Search hotels: Destination Lisbon, Check-in date 2026-03-10, Check-out date 2026-03-13, Guests 2. Loyalty number (optional): private, not recorded.");
    expect(s.host.act(press(again, "search", 0, TRIP))).toMatchObject({ accepted: false, code: "stale" });

    // Repeated items: the second card's Choose sends the second hotel, and the confirmation names it.
    const second = press(results, "choose", 1);
    expect(second.context).toEqual({ hotelId: "h-102" });
    expect(await s.act({ ...second, context: { hotelId: "h-101" } }, "Choose")).toMatchObject({ accepted: false, code: "payload-mismatch" });
    await s.act(second, "Choose Hotel Miradouro");
    const confirm = shownNow(s);
    expect(confirm).toMatchObject({ composition: "hotel-results", state: "confirm" });
    expect(JSON.stringify(confirm.messages)).toContain("Hotel Miradouro");
    expect(currentLine(s)).toBe("Check the details of Hotel Miradouro, then confirm or go back.");

    // T4: Back says what is shown now, never the hotel that was chosen; New search says so too.
    await s.act(press(confirm, "back"), "Back to results");
    expect(shownNow(s).state).toBe("ready");
    expect(currentLine(s)).toBe("Here are the 3 hotels in Lisbon again. Choose one to see the confirmation.");
    await s.act(press(shownNow(s), "new_search"), "New search");
    expect(shownNow(s).composition).toBe("hotel-search");
    expect(currentLine(s)).toBe("Start a new search.");
  });

  it("governed refusal and empty results: one hotel is refused by the rule in the agent's words; none shows the empty state", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    await s.act(press(shownNow(s), "search", 0, { ...TRIP, destination: "Sintra" }), "Search hotels");
    expect(last(s, "refused-surface")).toMatchObject({ stage: "lint", plain: expect.stringContaining("at least two options"), transition: { verdict: "refused", observed: null } });
    expect(currentLine(s)).toBe("I found only one hotel in Sintra, so there is nothing to compare. Try another destination.");
    expect(shownNow(s)).toMatchObject({ composition: "hotel-search" });
    await s.act(press(shownNow(s), "search", 0, { ...TRIP, destination: "Faro" }), "Search hotels");
    expect(shownNow(s)).toMatchObject({ composition: "hotel-results", state: "empty" });
    expect(currentLine(s)).toBe("I found no hotels in Faro. Try another destination.");
  });

  it("unexpected next data: shown as the data chooses, never as the intent says, compared with the intent, and said", async () => {
    const store = memory();
    const loaded = await corrected(store, (l) => withIntent(l, store));
    const ctx = await contextFor(loaded, store);
    const behaviour = { current: "normal" as ToolBehaviour };
    const s = await started(ctx, behaviour);
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search hotels");
    expect(last(s, "discovered")).toMatchObject({ step: "results", chosen: { composition: "hotel-results", version: 2 }, why: expect.arrayContaining([expect.stringContaining("the newest of 2 versions")]) });
    await s.act(press(shownNow(s), "choose", 0), "Choose");
    expect(last(s, "surface")!.transition).toMatchObject({ verdict: "matches", intended: ["confirm"], observed: { state: "confirm" } });
    await s.act(press(shownNow(s), "back"), "Back");
    expect(last(s, "surface")!.transition).toMatchObject({ verdict: "matches", intended: ["ready"] });
    behaviour.current = "unexpected-next";
    await s.act(press(shownNow(s), "choose", 2), "Choose");
    expect(shownNow(s).state).toBe("ready");
    expect(last(s, "surface")!.transition).toMatchObject({ verdict: "does-not-match", intended: ["confirm"], observed: { state: "ready" } });
    // F2: the choice that did nothing is said, for the screen now shown.
    expect(currentLine(s)).toBe("I could not confirm that choice. Please choose again.");
    behaviour.current = "unacceptable-data";
    await s.act(press(shownNow(s), "choose", 0), "Choose");
    expect(last(s, "refused-surface")).toMatchObject({ stage: "data", transition: { verdict: "refused", intended: ["confirm"] } });
    expect(currentLine(s)).toBe("I could not confirm that choice: what I received did not fit the screen. Please choose again.");
  });
});

describe("private values after accepted use (T6, decision J6)", () => {
  it("accepted, then the next screen refused: the same step is shown again through the host, the private value dropped, the rest kept", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    const search = shownNow(s);
    await s.act(press(search, "search", 0, { ...TRIP, destination: "Sintra" }), "Search hotels");
    const now = shownNow(s);
    expect(now.surfaceId).not.toBe(search.surfaceId);
    expect(last(s, "surface")).toMatchObject({ cause: "retry", cleared: true, step: "search" });
    // The screen shown now keeps what was typed, except the private value.
    expect(now.inputValues).toMatchObject({ destination: "Sintra", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2" });
    expect(now.inputValues.memberNumber ?? "").toBe("");
    // A second press sends an empty private value: nothing is sent again without retyping.
    const second = press(now, "search", 0, { destination: "Lisbon" });
    expect(second.context.memberNumber).toBe("");
    // The earlier screen, which held the private value, is no longer usable.
    expect(s.host.act(press(search, "search", 0, TRIP))).toMatchObject({ accepted: false, code: "stale" });
  });

  it("a validation refusal before acceptance keeps the screen, so the person can correct it", async () => {
    const store = memory();
    const s = await started(await contextFor(await corrected(store), store));
    const search = shownNow(s);
    await s.act(press(search, "search", 0, { ...TRIP, guests: "12" }), "Search hotels");
    expect(shownNow(s).surfaceId).toBe(search.surfaceId);
    expect(s.snapshot().display!.epoch).toBe(s.snapshot().display!.epoch);
  });

  it("a screen that stops being usable is remounted: withdrawn, waiting and completed screens get a new epoch and an inactive kind", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    const live = s.snapshot().display!;
    expect(live.kind).toBe("live");
    const definition = ctx.loaded.library.get("hotel-search", 2)!;
    await withdrawApproval({ definition, host: ctx.hosts.get("hotel-search@2")!, authority: ctx.authority, origin: "device" });
    await s.authorizationChanged();
    const after = s.snapshot().display!;
    expect(after).toMatchObject({ kind: "withdrawn", inactive: expect.stringContaining("Approval withdrawn on this device") });
    expect(after.epoch).not.toBe(live.epoch);
    expect(after.instance.surfaceId).toBe(live.instance.surfaceId);
  });
});

describe("consequential actions, synthetic outcomes only", () => {
  async function toConfirm(behaviour: { current: ToolBehaviour }, store = memory(), loaded?: LoadedLibrary) {
    const ctx = await contextFor(loaded ?? (await corrected(store)), store);
    const s = await started(ctx, behaviour);
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search hotels");
    await s.act(press(shownNow(s), "choose", 1), "Choose");
    return { s, ctx, store };
  }

  it("confirmed, pending, then succeeded: a completed record with the task's outcome; the negative tests go through the host and are refused", async () => {
    const { s } = await toConfirm({ current: "normal" });
    const confirm = shownNow(s);
    const r = await s.act(press(confirm, "reserve"), "Reserve Hotel Miradouro");
    expect(r).toMatchObject({ accepted: true, commitment: { status: "pending" } });
    const key = r!.accepted ? r!.commitment!.key : "";
    expect(s.snapshot().records.filter((x) => x.kind === "commitment").map((x) => (x as { status: string }).status)).toEqual(["pending", "succeeded"]);
    const d = s.snapshot().display!;
    expect(d).toMatchObject({ kind: "completed", outcome: { title: "Reserved (simulated)", lines: ["Hotel Miradouro · 2026-03-10 to 2026-03-13 · $564", "Nothing was booked or paid."] } });
    expect(s.snapshot().tests).toEqual({ confirming: true, replaced: true });
    // "Send the confirming action again": refused as a duplicate by the host, recorded for the designer only.
    const agentBefore = agentLines(s).length;
    expect(await s.testConfirmingAgain()).toMatchObject({ accepted: false, code: "duplicate", key });
    expect(last(s, "action")).toMatchObject({ diagnostic: true, code: "duplicate" });
    // "Press an action on a replaced screen": refused as stale.
    expect(await s.testReplacedScreen()).toMatchObject({ accepted: false, code: "stale" });
    // "Report a conflicting outcome": refused; the outcome stays.
    await s.testConflictingOutcome();
    expect(last(s, "commitment")).toMatchObject({ refused: { code: "conflict" }, status: "succeeded", diagnostic: true });
    expect(agentLines(s).length).toBe(agentBefore);
  });

  it("a failed outcome: you can try again, on a new screen with a new key", async () => {
    const behaviour = { current: "reservation-fails" as ToolBehaviour };
    const { s } = await toConfirm(behaviour);
    const first = shownNow(s);
    const r1 = await s.act(press(first, "reserve"), "Reserve");
    expect(currentLine(s) ?? agentLines(s).at(-1)).toBe("That did not go through. You can try again.");
    const retry = shownNow(s);
    expect(retry.surfaceId).not.toBe(first.surfaceId);
    expect(retry.state).toBe("confirm");
    expect(s.snapshot().display!.kind).toBe("live");
    behaviour.current = "normal";
    const r2 = await s.act(press(retry, "reserve"), "Reserve");
    expect(r1!.accepted && r2!.accepted && r1!.commitment!.key !== r2!.commitment!.key).toBe(true);
    expect(s.snapshot().settled).toMatchObject({ status: "succeeded" });
  });

  it("an unknown outcome waits and is reconciled; a pending one survives a reload settle-only and refuses a second reservation", async () => {
    const store = memory();
    const loaded = await corrected(store);
    const { s } = await toConfirm({ current: "reservation-unknown" }, store, loaded);
    await s.act(press(shownNow(s), "reserve"), "Reserve");
    expect(s.snapshot().display!.kind).toBe("waiting");
    const open = s.snapshot().open!;
    expect(open).toMatchObject({ status: "unknown", action: "reserve", reattached: false });
    await s.settle(open.key, "succeeded", "reconcile");
    expect(last(s, "commitment")).toMatchObject({ status: "succeeded", note: expect.stringContaining("Reconciled by its key") });
    expect(s.snapshot().display!.kind).toBe("completed");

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
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search hotels");
    const results = shownNow(s);
    await withdraw(ctx, "hotel-results", 1);
    expect(await s.act(press(results, "choose", 0), "Choose")).toMatchObject({ accepted: false, code: "withdrawn" });
    expect(s.host.isWithdrawn("hotel-results")).toBe(true);
    expect(s.snapshot().display).toMatchObject({ kind: "withdrawn", inactive: expect.stringContaining("Approval withdrawn on this device") });
    expect(s.snapshot().ended).toContain("cannot be used by agents now");
    expect(last(s, "authorization")!.reasons).toEqual([{ kind: "withdrawn", text: "Its approval is withdrawn on this device." }]);
    expect(currentLine(s) ?? agentLines(s).at(-1)).toBe("This screen is no longer available.");
  });

  it("a withdrawal while the canvas shows a screen applies as soon as the session is told, before anything is pressed", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    await withdraw(ctx, "hotel-search", 2);
    await s.authorizationChanged();
    expect(s.snapshot().display!.kind).toBe("withdrawn");
    expect(s.host.act(press(shownNow(s), "search", 0, TRIP))).toMatchObject({ accepted: false, code: "withdrawn" });
  });

  it("a withdrawal while the tool runs or the next screen is prepared: that screen is never exposed", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    let during: (() => Promise<void>) | null = null;
    const s = await started(ctx, { current: "normal" }, async () => {
      if (during) await during();
    });
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search hotels");
    const results = shownNow(s);
    during = () => withdraw(ctx, "hotel-results", 1);
    await s.act(press(results, "choose", 0), "Choose");
    expect(shownNow(s).surfaceId).toBe(results.surfaceId);
    expect(s.snapshot().display!.kind).toBe("withdrawn");
    expect(kinds(s.snapshot().records)).not.toContain("refused-surface");
    expect(s.snapshot().records.filter((r) => r.kind === "surface").length).toBe(2);
  });

  it("stale authorization after a restoration elsewhere: this tab's approval predates it, so the session refuses", async () => {
    const store = memory();
    const loaded = await corrected(store);
    const shared = deviceOf(store);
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
    expect(s.snapshot()).toMatchObject({ authorized: false, display: { kind: "withdrawn" } });
    expect(await s.act(press(shownNow(s), "back"), "Back")).toMatchObject({ accepted: false });
    await s.settle(key, "succeeded", "reconcile");
    expect(last(s, "commitment")).toMatchObject({ status: "succeeded", note: expect.stringContaining("reconciling an accepted commitment stays allowed") });
    expect(s.snapshot().display!.kind).toBe("withdrawn");
  });

  it("an unavailable authority refuses new actions", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const blocked: PlaygroundContext = { ...ctx, authority: { ...ctx.authority, available: false, reason: "storage is unavailable" } };
    const s2 = await PlaygroundSession.create(() => blocked);
    await s2.start(HOTEL_TASK, "Reserve a hotel");
    expect(s2.snapshot().display).toBeNull();
    expect(last(s2, "discovered")).toMatchObject({ chosen: null });
  });
});

describe("what the agent says (T12)", () => {
  it("across every path, no agent message names a key, a surface, a generation, a tool function or a camel-case identifier", async () => {
    const lines: string[] = [];
    for (const behaviour of ["normal", "unexpected-next", "unacceptable-data", "reservation-fails", "reservation-unknown", "reservation-pending"] as ToolBehaviour[]) {
      const store = memory();
      const ctx = await contextFor(await corrected(store), store);
      const b = { current: "normal" as ToolBehaviour };
      const s = await started(ctx, b);
      await s.act(press(shownNow(s), "search", 0, { ...TRIP, guests: "12" }), "Search hotels");
      await s.act(press(shownNow(s), "search", 0, { ...TRIP, destination: "Sintra" }), "Search hotels");
      await s.act(press(shownNow(s), "search", 0, TRIP), "Search hotels");
      b.current = behaviour;
      await s.act(press(shownNow(s), "choose", 0), "Choose");
      if (shownNow(s).state === "confirm") {
        await s.act(press(shownNow(s), "reserve"), "Reserve");
        if (s.snapshot().open) await s.settle(s.snapshot().open!.key, "succeeded", "reconcile");
      }
      lines.push(...agentLines(s));
    }
    for (const line of lines) {
      expect(line).not.toMatch(/\bkey\b|surface|generation|search_hotels|hold_choice|reserve_hotel|\b[a-z]+[A-Z][a-zA-Z]*\b/);
    }
    expect(lines.length).toBeGreaterThan(20);
  });
});

describe("sensitive data", () => {
  it("a private value typed into the journey appears in no record, trace, agent message or stored entry", async () => {
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    await s.act(press(shownNow(s), "search", 0, { ...TRIP, guests: "12" }), "Search");
    await s.act(press(shownNow(s), "search", 0, { ...TRIP, destination: "Sintra" }), "Search");
    await s.act(press(shownNow(s), "search", 0, TRIP), "Search");
    await s.act(press(shownNow(s), "choose", 0), "Choose");
    await s.act(press(shownNow(s), "reserve"), "Reserve");
    await s.testConfirmingAgain();
    await s.testReplacedScreen();
    const trace = JSON.stringify(s.trace());
    expect(trace).not.toContain(PRIVATE);
    expect(trace).toContain("[sensitive]");
    const stored = Array.from({ length: store.length }, (_, i) => store.getItem(store.key(i)!) ?? "").join("\n");
    expect(stored).not.toContain(PRIVATE);
    const action = s.snapshot().records.find((r) => r.kind === "action" && r.accepted && r.event.name === "search") as Extract<SessionRecord, { kind: "action" }>;
    expect(action.event.context.memberNumber).toBe("[sensitive]");
  });

  it("the renderer's own action message, field by field (P2b review N6): a private value outside context is refused and kept nowhere; one in context reaches the step once", async () => {
    const OUTSIDE = "SYNTH-PRIV-R0002";
    const store = memory();
    const ctx = await contextFor(await corrected(store), store);
    const s = await started(ctx);
    const e = press(shownNow(s), "search", 0, TRIP);
    const message = (action: Record<string, unknown>, version = "v0.9") => ({ version, action: { ...e, timestamp: "2026-11-30T00:00:00.000Z", ...action } });
    for (const extra of [{ userMessage: OUTSIDE }, { metadata: { note: OUTSIDE } }, { debug: OUTSIDE }, { catalogId: OUTSIDE }]) {
      const r = await s.act(e, "Search", { message: message(extra) });
      expect(r, JSON.stringify(Object.keys(extra))).toMatchObject({ accepted: false, code: "malformed" });
      expect(JSON.stringify(r)).not.toContain(OUTSIDE);
    }
    // Still the search screen: the refusals changed nothing. The message the renderer wrote, in either 0.9.1 spelling, is accepted.
    expect(shownNow(s).composition).toBe("hotel-search");
    expect(await s.act(e, "Search", { message: message({}, "v0.9.1") })).toMatchObject({ accepted: true });
    const everything = JSON.stringify({ trace: s.trace(), records: s.snapshot().records, stored: Array.from({ length: store.length }, (_, i) => store.getItem(store.key(i)!) ?? "") });
    expect(everything).not.toContain(OUTSIDE);
    expect(everything).not.toContain(PRIVATE);
  });
});
