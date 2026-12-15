/**
 * A5 N1 REVIEW (reviewer's probe; not part of the candidate). Unit-level checks of N1's correction over a real project's
 * discovery, authorization and resolution. The fixture, held operations and `opened()` are the reviewer's earlier probe
 * (a5-corrections-review/probes/cr-lifecycle-probe.test.ts, itself copying the candidate's project fixture), unchanged
 * except for a count of resolve calls. Every assertion states the CORRECT behaviour, so this file fails where N1 is present.
 * "Another tab" is a second authority and host over the same shared record: this lifecycle is not told (no revised()).
 */
import type { CompositionDefinition, Host } from "@dspack-studio/composer-core/compositions";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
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

/** resolve calls made by the lifecycle, counted through the held operations. */
function counted(g: ReturnType<typeof gateOps>) {
  let n = 0;
  const real = g.ops.resolve;
  g.ops.resolve = (...a) => {
    n++;
    return real(...a);
  };
  return () => n;
}

describe("A5 N1 review: a showing's own refusal or failure, and an older evaluation", () => {
  it("R1 (item 1, 7, 8): an older successful evaluation delivered after a current showing's own refusal changes nothing", async () => {
    const { life, g, withdrawElsewhere } = await opened();
    const resolves = counted(g);
    g.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    expect(g.count()).toBe(2);
    await withdrawElsewhere();
    g.pass();
    await life.show();
    await settle();
    const afterShow = view(life.state);
    expect(afterShow.standing).toBe("refused");
    const refusal = JSON.stringify(life.state.standing);
    await g.releaseAll();
    const afterEvaluation = view(life.state);
    observed.R1 = { afterShow, afterEvaluation };
    expect(afterEvaluation).toEqual(afterShow);
    expect(JSON.stringify(life.state.standing)).toBe(refusal);
    expect(refusal).toContain("withdrawn");
    const before = resolves();
    await life.show();
    await settle();
    expect(resolves()).toBe(before);
  });

  it("R2 (item 2, 7, 8): an older successful evaluation delivered after a current showing's failure changes nothing", async () => {
    const { life, g, failRead } = await opened();
    const resolves = counted(g);
    g.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    g.pass();
    failRead(true);
    await life.show();
    await settle();
    failRead(false);
    const afterShow = view(life.state);
    expect(afterShow.standing).toBe("unreadable");
    await g.releaseAll();
    const afterEvaluation = view(life.state);
    observed.R2 = { afterShow, afterEvaluation };
    expect(afterEvaluation).toEqual(afterShow);
    const before = resolves();
    await life.show();
    expect(resolves()).toBe(before);
  });

  it("R3 (item 3): an obsolete showing's own refusal does not set aside the current evaluation", async () => {
    const { life, g, withdrawElsewhere } = await opened();
    // A is withdrawn elsewhere; a showing reads that and is refused, but its answer is held.
    await withdrawElsewhere();
    g.hold("resolve");
    void life.show();
    await settle();
    // A revision reaches the simulation: the showing becomes obsolete, and a new evaluation starts (held).
    g.pass();
    g.hold("discover", "authorizeReference");
    const foundBefore = life.state.found;
    life.revised();
    await settle();
    g.pass();
    expect(life.state.standing.kind).toBe("ok");
    // The obsolete showing's refusal arrives first (all held results are released in the order they were held).
    await g.releaseAll();
    observed.R3 = { after: view(life.state), foundChanged: life.state.found !== foundBefore };
    // The current evaluation still applied: a new discovery answer and its own refusal.
    expect(life.state.found).not.toBe(foundBefore);
    expect(life.state.standing.kind).toBe("refused");
  });

  it("R4 (item 4): after the failure, a fresh evaluation recovers the standing and Show it draws", async () => {
    const { life, g, failRead } = await opened();
    g.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    g.pass();
    failRead(true);
    await life.show();
    await settle();
    failRead(false);
    await g.releaseAll();
    expect(life.state.standing.kind).toBe("unreadable");
    await life.evaluate();
    await settle();
    expect(life.state.standing.kind).toBe("ok");
    await life.show();
    await settle();
    observed.R4 = view(life.state);
    expect(drawn(life.state)).toBe("open-slots@1");
  });

  it("R5 (item 5): a data-check refusal from the governed host does not set aside a pending evaluation", async () => {
    const { life, g } = await opened();
    g.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    g.pass();
    const foundBefore = life.state.found;
    life.setData({ heading: "", slots: [] });
    await life.show();
    await settle();
    const v = visibleShown(life.state)!;
    observed.R5 = { resolution: { ok: v.resolution.ok, code: (v.resolution as Json).code, stage: (v.resolution as Json).stage } };
    expect(v.resolution.ok).toBe(false);
    expect((v.resolution as Json).code).toBe("refused");
    expect(life.state.standing.kind).toBe("ok");
    await g.releaseAll();
    expect(life.state.found).not.toBe(foundBefore);
    expect(life.state.standing.kind).toBe("ok");
  });

  it("R6 (item 6): a successful showing with an evaluation pending draws, and the evaluation still applies", async () => {
    const { life, g } = await opened();
    g.hold("discover", "authorizeReference");
    life.revised();
    await settle();
    g.pass();
    const foundBefore = life.state.found;
    await life.show();
    await settle();
    expect(drawn(life.state)).toBe("open-slots@1");
    const said = life.state.said;
    await g.releaseAll();
    observed.R6 = view(life.state);
    expect(life.state.found).not.toBe(foundBefore);
    expect(life.state.standing.kind).toBe("ok");
    expect(drawn(life.state)).toBe("open-slots@1");
    expect(life.state.said).toBe(said);
  });
});

afterAll(() => {
  // eslint-disable-next-line no-console
  console.log(`N1-PROBE-OBSERVED ${JSON.stringify(observed)}`);
});
