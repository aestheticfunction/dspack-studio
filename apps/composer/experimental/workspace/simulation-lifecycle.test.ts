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

/** A project with A and B approved, its discovery context as its workspace builds it, and the device's authority. */
async function project(): Promise<{ ctx: DiscoveryContext; loaded: LoadedLibrary; a: CompositionReference; b: CompositionReference; authority: Authority; failRead: (on: boolean) => void; shared: ReturnType<typeof sharedMemory> }> {
  const store = scopedStore(memory(), PROJECT) as KeyValueStore;
  const shared = sharedMemory();
  expect(writeRecord("drafts", { drafts: [SLOTS(), NOTICE()] as never }, store).ok).toBe(true);
  let loaded = await loadLibrary(store, { binding: bindingFor(PROJECT) });
  expect(loaded.issues).toEqual([]);
  const governor = await governorFor("none", undefined, "0.9.1", bindingFor(PROJECT));
  for (const id of ["open-slots", "notice"]) {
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
  return { ctx, loaded, a: await refOf("open-slots"), b: await refOf("notice"), authority, failRead: (on) => void (failing = on), shared };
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

async function opened(start: "a" | "b" = "a") {
  const p = await project();
  const h = heldOps();
  const life = lifecycle(p.ctx, start === "a" ? p.a : p.b, h.ops);
  life.revised();
  await settle();
  expect(life.state.standing.kind).toBe("ok");
  expect(drawn(life.state)).toBe(start === "a" ? "open-slots@1" : "notice@1");
  return { ...p, h, life };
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
