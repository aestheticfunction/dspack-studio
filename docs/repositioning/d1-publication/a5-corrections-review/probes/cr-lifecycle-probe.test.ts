/**
 * A5 CORRECTIONS REVIEW (reviewer's probe; not part of the candidate). Unit-level probes of the revised lifecycle for the
 * advisor's questions B, C and D, over a real project's discovery, authorization and resolution (the project fixture is
 * copied from the candidate's simulation-lifecycle.test.ts; the held operations and every probe are the reviewer's).
 * "Another tab" is a second authority and host over the same shared memory: this lifecycle is not told (no revised()).
 * Each probe records what it observes; assertions state the behaviour found, so the record is what the review cites.
 */
import type { CompositionDefinition, Host } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { approveVersion } from "./authoring";
import { memoryAuthority, sharedMemory, type Authority } from "./authority";
import { scopedStore, type WorkspaceContext } from "./context";
import { authorizeReference, discover, resolve, type CompositionReference, type DiscoveryContext } from "./discovery";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { SimulationLifecycle, visibleShown, type SimulationOps, type SimulationState } from "./simulation-lifecycle";
import { writeRecord, type KeyValueStore } from "./storage";
import { shaOf, withdrawApproval } from "./withdrawal";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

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


/** The real operations; a held one runs at once (reading the authority then) and only its delivery waits. */
function gateOps() {
  const holding = new Set<keyof SimulationOps>();
  const held: Array<{ op: keyof SimulationOps; n: number; release: () => void }> = [];
  let n = 0;
  const wrap =
    <A extends unknown[], R>(op: keyof SimulationOps, real: (...a: A) => Promise<R>) =>
    (...a: A): Promise<R> => {
      const result = real(...a);
      if (!holding.has(op)) return result;
      result.catch(() => undefined);
      const k = ++n;
      return new Promise<R>((ok, ko) => held.push({ op, n: k, release: () => void result.then(ok, ko) }));
    };
  return {
    ops: { discover: wrap("discover", (c) => discover(c)), authorizeReference: wrap("authorizeReference", authorizeReference), resolve: wrap("resolve", resolve) } as SimulationOps,
    hold: (...names: Array<keyof SimulationOps>) => names.forEach((x) => holding.add(x)),
    pass: () => holding.clear(),
    count: () => held.length,
    releaseAll: async () => {
      held.splice(0).forEach((h) => h.release());
      await settle();
    },
  };
}
const settle = async () => {
  for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 0));
};
const drawn = (s: SimulationState) => {
  const v = visibleShown(s);
  return v && v.resolution.ok ? `${v.reference.composition}@${v.reference.version}` : null;
};
const view = (s: SimulationState) => ({ standing: s.standing.kind, drawn: drawn(s), shown: !!s.shown, showing: s.showing, setAside: s.setAside, said: s.said, note: s.note?.kind ?? null, epoch: s.epoch, selection: s.selection });

async function opened() {
  const p = await project();
  const g = gateOps();
  const life = new SimulationLifecycle(() => p.ctx, p.a, g.ops);
  life.attach();
  life.revised();
  await settle();
  expect(drawn(life.state)).toBe("open-slots@1");
  // Another tab: its own authority object and host over the same shared record.
  const otherHost = await hostFor(p.ctx.governor, p.ctx.checks.get("open-slots@1")!);
  const withdrawElsewhere = async () => expect((await withdrawApproval({ definition: p.loaded.library.get("open-slots", 1)!, host: otherHost, authority: memoryAuthority(p.shared), origin: "device" })).ok).toBe(true);
  return { ...p, g, life, withdrawElsewhere };
}

const observed: Record<string, unknown> = {};
describe("A5 corrections review: advisor B (cross-operation ordering), C (delayed notes) and D (retry, reattachment)", () => {
  it("B-forward-refusal: an older successful evaluation, same epoch, delivered after a newer showing's own refusal", async () => {
    const { life, g, withdrawElsewhere } = await opened();
    // A revision this tab received (about anything): a new epoch and an evaluation, whose answer is held after it has run.
    g.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    expect(g.count()).toBe(2);
    // Then A is withdrawn in another tab, and this tab has not been told. Show it: its own authorization reads the record.
    await withdrawElsewhere();
    g.pass();
    await life.show();
    await settle();
    const afterShow = view(life.state);
    // The older evaluation's answer (A usable, read before the withdrawal) is delivered last.
    await g.releaseAll();
    const afterEvaluation = view(life.state);
    observed["B-forward-refusal"] = { afterShow, afterEvaluation };
    expect(afterShow.standing).toBe("refused");
    expect(afterShow.drawn).toBeNull();
    // Found: the older answer is applied over the newer refusal (the evaluation's request is still the latest of its kind).
    expect(afterEvaluation.standing).toBe("ok");
    expect(afterEvaluation.drawn).toBeNull();
    expect(afterEvaluation.said).toBe(afterShow.said);
    // A second Show it is refused again by its own authorization: nothing withdrawn is drawn.
    await life.show();
    await settle();
    observed["B-forward-refusal"] = { ...(observed["B-forward-refusal"] as object), afterSecondShow: view(life.state) };
    expect(life.state.standing.kind).toBe("refused");
    expect(drawn(life.state)).toBeNull();
  });

  it("B-forward-failure: an older successful evaluation, same epoch, delivered after a newer showing's operational failure", async () => {
    const { life, g, failRead } = await opened();
    g.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    g.pass();
    failRead(true);
    await life.show();
    await settle();
    failRead(false);
    const afterShow = view(life.state);
    await g.releaseAll();
    const afterEvaluation = view(life.state);
    observed["B-forward-failure"] = { afterShow, afterEvaluation };
    expect(afterShow.standing).toBe("unreadable");
    expect(afterEvaluation.standing).toBe("ok");
    expect(afterEvaluation.drawn).toBeNull();
  });

  it("B-reverse: a newer evaluation's refusal invalidates an older pending showing (Check again path, called directly)", async () => {
    const { life, g, withdrawElsewhere } = await opened();
    g.hold("resolve");
    void life.show();
    await settle();
    await withdrawElsewhere();
    g.pass();
    await life.evaluate();
    await settle();
    const afterEvaluation = view(life.state);
    await g.releaseAll();
    const afterShow = view(life.state);
    observed["B-reverse"] = { afterEvaluation, afterShow };
    expect(afterEvaluation.standing).toBe("refused");
    expect(afterShow.standing).toBe("refused");
    expect(afterShow.drawn).toBeNull();
  });

  it("C: noteNone checks visibility, not the surface it came from: a replacement of the same reference receives the note", async () => {
    const { life, g } = await opened();
    const first = life.state.shown!;
    life.setData({ ...life.state.data, extra: "changed" });
    g.hold("resolve");
    void life.show();
    await settle();
    await g.releaseAll();
    const replaced = life.state.shown!;
    expect(replaced).not.toBe(first);
    // The zero-delay callback from a press on the first surface, delivered now.
    life.noteNone("Create account");
    observed.C = { note: life.state.note, firstKey: first.key, replacedKey: replaced.key, earlierFlag: life.state.note && (life.state.note as any).earlier };
    expect(life.state.note?.kind).toBe("none");
    // explain() alone checks the surface id: an event from another surface id changes nothing.
    const before = life.state.note;
    life.explain({ name: "submit", surfaceId: "some-other-surface", sourceComponentId: "x" }, null);
    expect(life.state.note).toBe(before);
  });

  it("D: a failed showing uses the automatic showing; Check again then offers Show it by hand; detach and attach revive nothing", async () => {
    const { life, g, failRead } = await opened();
    failRead(true);
    await life.show();
    await settle();
    failRead(false);
    expect(life.state.standing.kind).toBe("unreadable");
    await life.evaluate();
    await settle();
    const afterCheckAgain = view(life.state);
    expect(afterCheckAgain.standing).toBe("ok");
    expect(afterCheckAgain.drawn).toBeNull();
    await life.show();
    await settle();
    expect(drawn(life.state)).toBe("open-slots@1");
    // Detach while a showing and an evaluation are pending, then attach again (as a remount of the same instance would).
    g.hold("resolve", "discover", "authorizeReference");
    void life.show();
    life.revised();
    await settle();
    const pending = g.count();
    life.detach();
    life.attach();
    const before = view(life.state);
    await g.releaseAll();
    const after = view(life.state);
    observed.D = { afterCheckAgain, pending, before, after };
    expect(after).toEqual(before);
  });

  it("A (unit view): after revised() and before its evaluation answers, the earlier surface stays visible and explainable", async () => {
    const { life, g, withdrawElsewhere } = await opened();
    await withdrawElsewhere();
    g.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    const during = view(life.state);
    life.noteNone("Create account");
    const noteDuring = life.state.note?.kind ?? null;
    g.pass();
    await g.releaseAll();
    const after = view(life.state);
    observed.A = { during, noteDuring, after };
    expect(during.standing).toBe("ok");
    expect(during.drawn).toBe("open-slots@1");
    expect(noteDuring).toBe("none");
    expect(after.standing).toBe("refused");
    expect(after.drawn).toBeNull();
    expect(after.note).toBeNull();
    console.log(`CR-OBSERVED ${JSON.stringify(observed)}`);
  });
});
