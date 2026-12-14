/**
 * A5 corrections (A5.md section 13): the simulation's asynchronous lifecycle (review findings B1, B2, S1, S2).
 *
 * Each test drives a real project's discovery, authorization and resolution: the operations are the module's own
 * (`discover`, `authorizeReference`, `resolve`) over a real library, checks, governed hosts and device authority. A test
 * only delays when an operation's result is delivered (`hold`): the operation runs at once, reading the authority as it
 * is at that moment, and its own result is handed back when the test releases it, as a slow device would. Nothing is
 * answered for an operation, and no authorization is replaced. An operational failure is the authority's own read
 * failing (`failRead`), as a closing IndexedDB connection's does.
 *
 * Written before the implementation, against a stub (simulation-lifecycle.ts): every test fails first on the stub.
 * The browser reproductions of the same findings against the built candidate are in e2e/composer-a5-lifecycle.spec.ts.
 */
import type { CompositionDefinition, Host } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { approveVersion } from "./authoring";
import { memoryAuthority, sharedMemory, type Authority } from "./authority";
import { scopedStore, type WorkspaceContext } from "./context";
import { authorizeReference, discover, resolve, type CompositionReference, type DiscoveryContext } from "./discovery";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { SimulationLifecycle, showsEarlierData, visibleShown, type SimulationOps, type SimulationState } from "./simulation-lifecycle";
import { writeRecord, type KeyValueStore } from "./storage";
import { restoreApproval, shaOf, withdrawApproval } from "./withdrawal";

type Json = Record<string, any>;

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

function memory(): KeyValueStore & { length: number; key(i: number): string | null; removeItem(k: string): void } {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const PROJECT: WorkspaceContext = { kind: "project", id: "a5c00000-0000-4000-8000-000000000001", name: "Lifecycle", referenceId: "astryx" };

/** Astryx, A: a heading and a list of slots. */
const SLOTS = (): CompositionDefinition =>
  ({
    id: "open-slots",
    version: 1,
    status: "draft",
    name: "Open slots",
    summary: "The open slots for a consultation.",
    parameters: [],
    data: [
      { name: "heading", type: "string", required: true, minLength: 1, maxLength: 80 },
      { name: "slots", type: "array", required: true, maxItems: 20, items: { type: "object", props: [{ name: "time", type: "string", required: true, minLength: 1, maxLength: 80 }] } },
    ],
    inputs: [],
    actions: [],
    states: [
      {
        id: "start",
        purpose: "scheduling",
        guard: { always: true },
        template: {
          component: "card",
          children: [
            { component: "text", id: "title", props: { type: "display-3" }, text: { $prop: "heading" } },
            { $each: "slots", as: "slot", children: [{ component: "card", children: [{ component: "text", text: { $prop: "slot.time" } }] }] },
          ],
        },
      },
    ],
    scenarios: [{ id: "two", title: "Two slots", data: { heading: "Open slots", slots: [{ time: "Tuesday 10:00" }, { time: "Friday 09:30" }] }, expect: "ok" }],
  }) as unknown as CompositionDefinition;

/** Astryx, B: one notice. */
const NOTICE = (): CompositionDefinition =>
  ({
    id: "notice",
    version: 1,
    status: "draft",
    name: "Notice",
    summary: "A short notice.",
    parameters: [],
    data: [{ name: "headline", type: "string", required: true, minLength: 1, maxLength: 80 }],
    inputs: [],
    actions: [],
    states: [{ id: "start", purpose: "scheduling", guard: { always: true }, template: { component: "card", children: [{ component: "text", id: "title", props: { type: "display-3" }, text: { $prop: "headline" } }] } }],
    scenarios: [{ id: "closed", title: "Closed", data: { headline: "We are closed today" }, expect: "ok" }],
  }) as unknown as CompositionDefinition;

/**
 * Astryx, C (A5 N1's control): a headline joined with an optional place. Valid data without the place is refused by the
 * expander (A4's case): an ordinary refusal from the governed host, not an authorization refusal.
 */
const LOCATED = (): CompositionDefinition =>
  ({
    id: "located-notice",
    version: 1,
    status: "draft",
    name: "Located notice",
    summary: "A short notice and where it applies.",
    parameters: [],
    data: [
      { name: "headline", type: "string", required: true, minLength: 1, maxLength: 80 },
      { name: "place", type: "string", maxLength: 80 },
    ],
    inputs: [],
    actions: [],
    states: [{ id: "start", purpose: "scheduling", guard: { always: true }, template: { component: "card", children: [{ component: "text", id: "title", props: { type: "display-3" }, text: { $concat: [{ $prop: "headline" }, " at ", { $prop: "place" }] } }] } }],
    scenarios: [{ id: "lobby", title: "Lobby", data: { headline: "Closed", place: "the lobby" }, expect: "ok" }],
  }) as unknown as CompositionDefinition;

/** A project with A and B approved, its discovery context as its workspace builds it, and the device's authority. */
async function project(): Promise<{ ctx: DiscoveryContext; loaded: LoadedLibrary; a: CompositionReference; b: CompositionReference; c: CompositionReference; authority: Authority; failRead: (on: boolean) => void; shared: ReturnType<typeof sharedMemory> }> {
  const store = scopedStore(memory(), PROJECT) as KeyValueStore;
  const shared = sharedMemory();
  expect(writeRecord("drafts", { drafts: [SLOTS(), NOTICE(), LOCATED()] as never }, store).ok).toBe(true);
  let loaded = await loadLibrary(store, { binding: bindingFor(PROJECT) });
  expect(loaded.issues).toEqual([]);
  const governor = await governorFor("none", undefined, "0.9.1", bindingFor(PROJECT));
  for (const id of ["open-slots", "notice", "located-notice"]) {
    const r = await approveVersion(loaded, governor, id, 1, await checkVersion(governor, loaded.library.get(id, 1)!, null), store, memoryAuthority(shared));
    if (!r.ok) throw new Error(`${id}: ${r.reason}`);
    loaded = r.loaded;
  }
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  // The device's authority, whose read can fail as an IndexedDB read does when its connection closes.
  const real = memoryAuthority(shared);
  let failing = false;
  const authority: Authority = { ...real, read: () => (failing ? Promise.reject(new Error("The database connection is closing.")) : real.read()) };
  const ctx: DiscoveryContext = { loaded, hosts, checks, governor, authority, approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])) };
  const refOf = async (id: string) => ({ composition: id, version: 1, definitionSha256: await shaOf(loaded.library.get(id, 1)!) });
  return { ctx, loaded, a: await refOf("open-slots"), b: await refOf("notice"), c: await refOf("located-notice"), authority, failRead: (on) => void (failing = on), shared };
}

/**
 * The module's own operations, whose results can be held. A held call has already started (and read the authority);
 * only the moment its result is delivered waits for the test.
 */
function heldOps() {
  const holding = new Set<keyof SimulationOps>();
  const held: Array<{ op: keyof SimulationOps; release: () => void }> = [];
  const counts = { discover: 0, authorizeReference: 0, resolve: 0 };
  const wrap =
    <A extends unknown[], R>(op: keyof SimulationOps, real: (...a: A) => Promise<R>) =>
    (...a: A): Promise<R> => {
      counts[op]++;
      const result = real(...a);
      if (!holding.has(op)) return result;
      // A held call that has already failed is not an unhandled rejection while it waits: its failure is delivered,
      // unchanged, when the test releases it.
      result.catch(() => undefined);
      return new Promise<R>((ok, ko) => held.push({ op, release: () => void result.then(ok, ko) }));
    };
  const ops: SimulationOps = { discover: wrap("discover", (c) => discover(c)), authorizeReference: wrap("authorizeReference", authorizeReference), resolve: wrap("resolve", resolve) };
  return {
    ops,
    counts,
    hold: (...names: Array<keyof SimulationOps>) => names.forEach((n) => holding.add(n)),
    pass: () => holding.clear(),
    /** The held calls, oldest first, by operation. */
    pending: (op?: keyof SimulationOps) => held.filter((h) => !op || h.op === op).length,
    release: async (op: keyof SimulationOps, which: "oldest" | "newest" = "oldest") => {
      const list = held.filter((h) => h.op === op);
      const h = which === "oldest" ? list[0] : list.at(-1);
      if (!h) throw new Error(`no held ${op}`);
      held.splice(held.indexOf(h), 1);
      h.release();
      await settle();
    },
  };
}

/** Let every started operation and its continuations run (the real pipeline awaits several times). */
const settle = async () => {
  for (let i = 0; i < 30; i++) await new Promise((r) => setTimeout(r, 0));
};

const said: string[] = [];
function lifecycle(ctx: DiscoveryContext, start: CompositionReference, ops: SimulationOps) {
  const life = new SimulationLifecycle(() => ctx, start, ops);
  said.length = 0;
  life.subscribe(() => {
    const s = life.state.said;
    if (s && said.at(-1) !== s) said.push(s);
  });
  life.attach();
  return life;
}
/** What is drawn, as the page draws it: only a surface that may be shown now. */
const drawn = (s: SimulationState) => {
  const v = visibleShown(s);
  return v && v.resolution.ok ? `${v.reference.composition}@${v.reference.version}` : null;
};

async function opened(start: "a" | "b" | "c" = "a") {
  const p = await project();
  const h = heldOps();
  const life = lifecycle(p.ctx, p[start], h.ops);
  life.revised();
  await settle();
  expect(life.state.standing.kind).toBe("ok");
  expect(drawn(life.state)).toBe(`${p[start].composition}@1`);
  // A withdrawal made in another tab that this tab has not been told about yet: the device's record changes, and
  // `revised()` is not called (its broadcast is still on its way).
  const withdrawElsewhere = async (ref: CompositionReference = p[start]) => {
    const r = await withdrawApproval({ definition: p.loaded.library.get(ref.composition, ref.version)!, host: p.ctx.hosts.get(`${ref.composition}@${ref.version}`)!, authority: p.ctx.authority, origin: "device" });
    expect(r.ok).toBe(true);
  };
  return { ...p, h, life, withdrawElsewhere };
}

describe("A5 corrections: a newer selection is never given an older result (B1)", () => {
  it("1. A's showing completes after B was chosen and drawn: it is set aside; B's surface, words and announcement stay", async () => {
    const { life, h, b } = await opened();
    h.hold("resolve");
    void life.show();
    await settle();
    expect(life.state.showing).toBe(true);
    h.pass();
    life.select(b);
    // Choosing B ends A's pending work at once.
    expect(life.state.showing).toBe(false);
    await settle();
    expect(drawn(life.state)).toBe("notice@1");
    const lastSaid = life.state.said;
    await h.release("resolve");
    expect(drawn(life.state)).toBe("notice@1");
    expect(visibleShown(life.state)!.definition.id).toBe("notice");
    expect(showsEarlierData(life.state)).toBe(false);
    expect(life.state.said).toBe(lastSaid);
    expect(said.filter((x) => x.startsWith("Shown: Open slots")).length).toBe(1);
  });

  it("2. A's showing completes after B was authorized but before B was drawn: set aside, and B's pending showing is still pending", async () => {
    const { life, h, b } = await opened();
    h.hold("resolve");
    void life.show();
    await settle();
    life.select(b);
    await settle();
    // B is authorized; its first showing has started and is held too.
    expect(life.state.standing.kind).toBe("ok");
    expect(h.pending("resolve")).toBe(2);
    expect(life.state.showing).toBe(true);
    await h.release("resolve", "oldest");
    expect(drawn(life.state)).toBeNull();
    expect(life.state.showing).toBe(true);
    await h.release("resolve");
    expect(drawn(life.state)).toBe("notice@1");
    expect(life.state.showing).toBe(false);
  });

  it("5. an older evaluation completing after a newer one changes nothing: the newer refusal and its reason stay (finding S1)", async () => {
    const { life, h, ctx, loaded } = await opened();
    // An older evaluation reads the authority while A is approved, and is delivered late.
    h.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    h.pass();
    // The newer decision: A is withdrawn here, and the workspace says so.
    const w = await withdrawApproval({ definition: loaded.library.get("open-slots", 1)!, host: ctx.hosts.get("open-slots@1")!, authority: ctx.authority, origin: "device" });
    expect(w.ok).toBe(true);
    life.revised();
    await settle();
    expect(life.state.standing.kind).toBe("refused");
    const reason = JSON.stringify(life.state.standing);
    expect(reason).toContain("withdrawn");
    await h.release("discover");
    await h.release("authorizeReference");
    expect(JSON.stringify(life.state.standing)).toBe(reason);
    expect(drawn(life.state)).toBeNull();
  });

  it("11. arrowing quickly to B and back to A: B's late answers change nothing, and A is shown once more for its new choosing", async () => {
    const { life, h, a, b } = await opened();
    h.hold("discover", "authorizeReference");
    life.select(b);
    life.select(a);
    await settle();
    h.pass();
    // B's evaluation completes first, then A's.
    await h.release("discover");
    await h.release("authorizeReference");
    expect(life.state.chosen.composition).toBe("open-slots");
    expect(drawn(life.state)).toBeNull();
    await h.release("discover");
    await h.release("authorizeReference");
    expect(life.state.standing.kind).toBe("ok");
    expect(drawn(life.state)).toBe("open-slots@1");
    expect(life.state.data.heading).toBe("Open slots");
  });
});

describe("A5 corrections: a withdrawal is never undone by an earlier request (B2)", () => {
  it("3. a showing authorized before a withdrawal and delivered after it is never drawn; the refusal stays", async () => {
    const { life, h, ctx, loaded } = await opened();
    h.hold("resolve");
    void life.show();
    await settle();
    // Its authorization read the authority while A was approved; now A is withdrawn and the workspace says so.
    expect((await withdrawApproval({ definition: loaded.library.get("open-slots", 1)!, host: ctx.hosts.get("open-slots@1")!, authority: ctx.authority, origin: "device" })).ok).toBe(true);
    life.revised();
    await settle();
    expect(life.state.standing.kind).toBe("refused");
    await h.release("resolve");
    expect(drawn(life.state)).toBeNull();
    expect(life.state.shown).toBeNull();
    expect(life.state.standing.kind).toBe("refused");
    expect(said.at(-1)).not.toMatch(/^Shown:/);
    // A press can be explained only on a surface that may be shown.
    life.explain({ name: "anything", surfaceId: "any", sourceComponentId: "x", context: {} }, "Anything");
    expect(life.state.note).toBeNull();
  });

  it("4. withdrawn and restored while a showing is pending: the earlier result is not revived, and the restoration still needs a re-check here", async () => {
    const { life, h, ctx, loaded } = await opened();
    h.hold("resolve");
    void life.show();
    await settle();
    const definition = loaded.library.get("open-slots", 1)!;
    expect((await withdrawApproval({ definition, host: ctx.hosts.get("open-slots@1")!, authority: ctx.authority, origin: "device" })).ok).toBe(true);
    life.revised();
    await settle();
    expect((await restoreApproval({ governor: ctx.governor, definition, host: ctx.hosts.get("open-slots@1")!, authority: ctx.authority, origin: "device" })).ok).toBe(true);
    life.revised();
    await settle();
    await h.release("resolve");
    expect(drawn(life.state)).toBeNull();
    expect(life.state.standing.kind).toBe("refused");
    // This tab's check is older than the withdrawal: restored elsewhere, it must be checked here again.
    expect(JSON.stringify(life.state.standing)).toMatch(/withdrawn and restored|Run its checks here/);
  });

  it("an authority change while a showing is pending sets that showing aside, says so, and lets it be shown again", async () => {
    const { life, h } = await opened();
    h.hold("resolve");
    void life.show();
    await settle();
    h.pass();
    life.revised();
    expect(life.state.showing).toBe(false);
    await settle();
    expect(life.state.setAside).toBe(true);
    await h.release("resolve");
    expect(life.state.setAside).toBe(true);
    await life.show();
    await settle();
    expect(life.state.setAside).toBe(false);
    expect(drawn(life.state)).toBe("open-slots@1");
  });
});

describe("A5 corrections: failures end, are said, and can be retried (finding S2)", () => {
  it("6. the authority cannot be read while checking: its standing is unknown, nothing is drawn, and checking again recovers", async () => {
    const { life, failRead } = await opened();
    failRead(true);
    life.revised();
    await settle();
    expect(life.state.standing).toEqual({ kind: "unreadable", during: "checking" });
    expect(drawn(life.state)).toBeNull();
    expect(life.state.showing).toBe(false);
    failRead(false);
    await life.evaluate();
    await settle();
    expect(life.state.standing.kind).toBe("ok");
  });

  it("7. the authority cannot be read while showing: the showing ends, the earlier surface is not left as if its standing were known, and retrying recovers", async () => {
    const { life, failRead } = await opened();
    failRead(true);
    await life.show();
    await settle();
    expect(life.state.showing).toBe(false);
    expect(life.state.standing).toEqual({ kind: "unreadable", during: "showing" });
    expect(drawn(life.state)).toBeNull();
    failRead(false);
    await life.evaluate();
    await settle();
    expect(life.state.standing.kind).toBe("ok");
    await life.show();
    await settle();
    expect(drawn(life.state)).toBe("open-slots@1");
  });

  it("8. an older showing's failure delivered during a newer, successful showing changes nothing", async () => {
    const { life, h, failRead } = await opened();
    h.hold("resolve");
    failRead(true);
    void life.show();
    await settle();
    failRead(false);
    void life.show();
    await settle();
    await h.release("resolve", "newest");
    expect(drawn(life.state)).toBe("open-slots@1");
    await h.release("resolve", "oldest");
    expect(life.state.standing.kind).toBe("ok");
    expect(drawn(life.state)).toBe("open-slots@1");
  });

  it("9. an older showing delivered while a newer one is pending leaves the newer one pending", async () => {
    const { life, h } = await opened();
    h.hold("resolve");
    void life.show();
    await settle();
    life.setData({ heading: "Later", slots: [{ time: "Monday 08:00" }] });
    void life.show();
    await settle();
    await h.release("resolve", "oldest");
    expect(life.state.showing).toBe(true);
    await h.release("resolve");
    expect(life.state.showing).toBe(false);
    expect(visibleShown(life.state)!.input.data.heading).toBe("Later");
  });
});

describe("A5 corrections: what is drawn keeps its own reference, definition and data", () => {
  it("10. data changed while its showing is pending: the surface is the earlier data's, said to be, and a press on it says so", async () => {
    const { life, h } = await opened();
    h.hold("resolve");
    void life.show();
    await settle();
    life.setData({ heading: "Changed while showing", slots: [] });
    await h.release("resolve");
    expect(drawn(life.state)).toBe("open-slots@1");
    expect(visibleShown(life.state)!.input.data.heading).toBe("Open slots");
    expect(showsEarlierData(life.state)).toBe(true);
    life.noteNone("A button");
    expect(life.state.note).toMatchObject({ kind: "none", earlier: true });
  });

  it("an action is explained against the drawn surface's own definition, only while it may be shown", async () => {
    const { life } = await opened("b");
    const v = visibleShown(life.state)!;
    life.explain({ name: "nothing", surfaceId: "another-surface", sourceComponentId: "x", context: {} }, "X");
    expect(life.state.note).toBeNull();
    life.explain({ name: "nothing", surfaceId: (v.resolution as Json).surfaceId, sourceComponentId: "x", context: {} }, "X");
    expect(life.state.note).toMatchObject({ kind: "action", earlier: false });
  });

  it("12. leaving while a showing is pending: nothing is delivered to the closed simulation", async () => {
    const { life, h } = await opened();
    const before = life.state;
    let changes = 0;
    life.subscribe(() => changes++);
    h.hold("resolve");
    void life.show();
    await settle();
    life.detach();
    changes = 0;
    await h.release("resolve");
    expect(changes).toBe(0);
    expect(drawn(life.state)).toBe(drawn(before));
  });

  it("13. a new simulation (an A2UI switch remounts it) is untouched by the earlier one's pending work", async () => {
    const p = await project();
    const h = heldOps();
    const first = lifecycle(p.ctx, p.a, h.ops);
    h.hold("resolve");
    first.revised();
    await settle();
    first.detach();
    h.pass();
    const second = lifecycle(p.ctx, p.b, h.ops);
    second.revised();
    await settle();
    expect(drawn(second.state)).toBe("notice@1");
    await h.release("resolve");
    expect(drawn(second.state)).toBe("notice@1");
  });

  it("17 (O1). the lifecycle asks the authority only when chosen, revised or retried: no evaluation of its own otherwise", async () => {
    const { life, h } = await opened();
    const before = { ...h.counts };
    life.setData({ heading: "Typing", slots: [] });
    life.loadExample(null);
    await settle();
    expect(h.counts.discover).toBe(before.discover);
    expect(h.counts.authorizeReference).toBe(before.authorizeReference);
  });
});

describe("A5 N1: a showing's own refusal or failure is never undone by an older evaluation", () => {
  it("1. an evaluation pending when a showing's own authorization refuses it: delivered later, it changes nothing", async () => {
    const { life, h, withdrawElsewhere } = await opened();
    // A revision this tab received: its evaluation reads the authority (A approved) and is delivered late.
    h.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    h.pass();
    // A is withdrawn elsewhere, and this tab has not been told. Show it: its own authorization refuses it.
    await withdrawElsewhere();
    await life.show();
    await settle();
    expect(life.state.standing.kind).toBe("refused");
    const refused = life.state;
    // The older evaluation's answer (A usable, read before the withdrawal) arrives.
    await h.release("discover");
    await h.release("authorizeReference");
    expect(life.state.standing).toEqual(refused.standing);
    expect(JSON.stringify(life.state.standing)).toContain("withdrawn");
    expect(drawn(life.state)).toBeNull();
    expect(life.state.shown).toBeNull();
    expect(life.state.note).toBeNull();
    expect(life.state.showing).toBe(false);
    expect(life.state.said).toBe(refused.said);
    // Show it stays unavailable: a showing is not even started while it is refused.
    const before = h.counts.resolve;
    await life.show();
    expect(h.counts.resolve).toBe(before);
  });

  it("2. an evaluation pending when a showing fails to read the authority: delivered later, the standing stays unknown", async () => {
    const { life, h, failRead } = await opened();
    h.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    h.pass();
    failRead(true);
    await life.show();
    await settle();
    failRead(false);
    expect(life.state.standing).toEqual({ kind: "unreadable", during: "showing" });
    const failed = life.state;
    await h.release("discover");
    await h.release("authorizeReference");
    expect(life.state.standing).toEqual({ kind: "unreadable", during: "showing" });
    expect(drawn(life.state)).toBeNull();
    expect(life.state.showing).toBe(false);
    expect(life.state.said).toBe(failed.said);
    const before = h.counts.resolve;
    await life.show();
    expect(h.counts.resolve).toBe(before);
  });

  it("3. a stale showing's failure, delivered while a newer evaluation is pending, does not set that evaluation aside", async () => {
    const { life, h, failRead, withdrawElsewhere } = await opened();
    // An older showing whose read fails, delivered late; a newer showing succeeds meanwhile.
    h.hold("resolve");
    failRead(true);
    void life.show();
    await settle();
    failRead(false);
    h.pass();
    await life.show();
    await settle();
    expect(drawn(life.state)).toBe("open-slots@1");
    // A is withdrawn elsewhere; Check again (a fresh evaluation, the current one) reads it, and is delivered late.
    await withdrawElsewhere();
    h.hold("discover", "authorizeReference");
    void life.evaluate();
    await settle();
    h.pass();
    // The stale showing's failure arrives first: it is not current, so it changes nothing and sets nothing aside.
    await h.release("resolve");
    expect(life.state.standing.kind).toBe("ok");
    expect(drawn(life.state)).toBe("open-slots@1");
    // The current evaluation's answer still applies.
    await h.release("discover");
    await h.release("authorizeReference");
    expect(life.state.standing.kind).toBe("refused");
    expect(drawn(life.state)).toBeNull();
  });

  it("4. after the refusal or the failure, a fresh evaluation still decides the standing through the governed path", async () => {
    // Failure: the older evaluation changes nothing; checking again (a fresh evaluation) recovers, and Show it draws.
    const f = await opened();
    f.h.hold("discover", "authorizeReference");
    f.life.revised();
    await settle();
    f.h.pass();
    f.failRead(true);
    await f.life.show();
    await settle();
    f.failRead(false);
    await f.h.release("discover");
    await f.h.release("authorizeReference");
    expect(f.life.state.standing.kind).toBe("unreadable");
    await f.life.evaluate();
    await settle();
    expect(f.life.state.standing.kind).toBe("ok");
    await f.life.show();
    await settle();
    expect(drawn(f.life.state)).toBe("open-slots@1");
    // Refusal: a fresh evaluation applies its own answer (still withdrawn here), with discovery's current list.
    const r = await opened();
    r.h.hold("discover", "authorizeReference");
    r.life.revised();
    await settle();
    r.h.pass();
    await r.withdrawElsewhere();
    await r.life.show();
    await settle();
    await r.h.release("discover");
    await r.h.release("authorizeReference");
    await r.life.evaluate();
    await settle();
    expect(r.life.state.standing.kind).toBe("refused");
    expect(r.life.state.found!.eligible.map((d) => d.reference.composition)).not.toContain("open-slots");
  });

  it("5. control: the governed host's ordinary expansion refusal is not an authorization refusal; a pending evaluation still applies", async () => {
    const { life, h } = await opened("c");
    h.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    h.pass();
    const foundBefore = life.state.found;
    // Valid data without the optional place: refused by the expander, drawn as that refusal.
    life.setData({ headline: "Closed" });
    await life.show();
    await settle();
    const v = visibleShown(life.state)!;
    expect(v.resolution.ok).toBe(false);
    expect((v.resolution as Json).code).toBe("refused");
    expect((v.resolution as Json).stage).toBe("expand");
    expect(life.state.standing.kind).toBe("ok");
    // The pending evaluation is still current, and applies: a new discovery answer, the standing still usable, the
    // host's refusal still shown.
    await h.release("discover");
    await h.release("authorizeReference");
    expect(life.state.found).not.toBe(foundBefore);
    expect(life.state.standing.kind).toBe("ok");
    expect(visibleShown(life.state)?.resolution.ok).toBe(false);
  });
});
