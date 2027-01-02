/**
 * SW-1 (docs/repositioning/d1-publication/functional/STALE-WRITES.md): a page writes a stored record only if it is still what this page
 * last read or last successfully wrote. Here at the writers' own level, where "a tab" is one loaded library over the same
 * stored bytes; the page tests (e2e/composer-stale-writes*.spec.ts) drive two real tabs.
 *
 * - Every writer of a composition, one by one, from a library that is out of date: refused, and nothing is written.
 * - The same writers from a current one, one after another: never refused, and not after a write of their own failed.
 * - A project that is no longer listed: nothing is stored for it, though it had no record to compare with.
 * - Journeys and screens (page-writes.ts), the list of projects (project-list.ts), its lock (web-locks.ts), and a write of
 *   this page that another tab's replaced.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { approveVersion, createDraft, discardDraftVersion, editDraft, promoteBlockDraft } from "./authoring";
import { scopedStore, type WorkspaceContext } from "./context";
import { conversionRecord, storeConversion } from "./conversion";
import { blankComposition, createComposition, purposeGuide } from "./new-composition";
import { onReplaced, reading, refusal, stillKept, wrote } from "../../app/page-writes";
import { create, duplicate, opened, remove, rename, whileHolding } from "../../app/project-list";
import { bindingFor, checkVersion, governorFor, loadLibrary, promotableBlocks, type LoadedLibrary } from "./runtime";
import { NAMESPACE, readRecord, writeRecord, type KeyValueStore } from "./storage";
import { locksFrom, REGISTRY_LOCK, SETTLE_MS } from "../../app/web-locks";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify(installedToolchain());

const LIST = "composer.projects.v1";
const ID = "sw1";
const CTX: WorkspaceContext = { kind: "project", id: ID, name: "SW-1", referenceId: "shadcn" };
const CHANGED = /changed in another tab or window after this page loaded\. Reload the page to see what is saved/;
const REMOVED = /removed in another tab or window after this page loaded\. Reload the page to see what is saved/;
type Json = Record<string, any>;

function memory(from?: Map<string, string>) {
  const data = new Map<string, string>(from ?? []);
  const full = new Set<string>();
  return {
    data,
    full,
    store: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem(k: string, v: string) {
        if (full.has(k) || full.has("*")) throw new DOMException("simulated", "QuotaExceededError");
        data.set(k, String(v));
      },
      removeItem: (k: string) => void data.delete(k),
      key: (i: number) => [...data.keys()][i] ?? null,
      get length() {
        return data.size;
      },
    },
  };
}
type Memory = ReturnType<typeof memory>;
const snapshot = (m: Memory) => JSON.stringify([...m.data.entries()].sort(([a], [b]) => a.localeCompare(b)));
const entry = (id: string, name = id, extra: Json = {}): Json => ({ id, name, description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1, ...extra });
const must = <T extends { ok: boolean }>(r: T, what: string): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error(`${what}: ${(r as unknown as { reason: string }).reason}`);
  return r as Extract<T, { ok: true }>;
};

const binding = bindingFor(CTX);
const storeOf = (m: Memory) => scopedStore(m.store, CTX) as KeyValueStore;
const load = (m: Memory) => loadLibrary(storeOf(m), { binding });
/** A purpose the blank composition passes its check with as it is made. */
const PURPOSE = purposeGuide(binding).find((g) => g.requires.length === 0)!.id;
const blank = (loaded: LoadedLibrary, name: string) => blankComposition(binding, { name, purpose: PURPOSE }, loaded.library.entries.map((e) => e.id));
const named = (to: string) => (d: CompositionDefinition) => void (d.summary = to);
const approve = async (m: Memory, loaded: LoadedLibrary, id: string, version = 1) => {
  const governor = await governorFor("none", undefined, "0.9.1", binding);
  return approveVersion(loaded, governor, id, version, await checkVersion(governor, loaded.library.get(id, version)!, null), storeOf(m));
};

/** A listed project with an approved composition (Final), and two drafts (Alpha and Beta). */
let seeded: Memory;
let ids: { final: string; alpha: string; beta: string };
beforeAll(async () => {
  seeded = memory(new Map([[LIST, JSON.stringify([entry(ID)])]]));
  const made = async (name: string) => {
    const loaded = await load(seeded);
    return must(await createComposition(loaded, blank(loaded, name), storeOf(seeded)), name).id;
  };
  ids = { final: await made("Final"), alpha: await made("Alpha"), beta: await made("Beta") };
  must(await approve(seeded, await load(seeded), ids.final), "Final approved");
}, 60_000);

type Result = { ok: true; loaded: LoadedLibrary } | { ok: false; reason: string };
const WRITERS: Record<string, { run: (m: Memory, loaded: LoadedLibrary) => Promise<Result>; says: RegExp }> = {
  createDraft: { run: (m, l) => createDraft(l, ids.final, storeOf(m)), says: /No draft was made$/ },
  editDraft: { run: (m, l) => editDraft(l, ids.beta, 1, named("Edited."), storeOf(m)), says: /This change was not saved$/ },
  discardDraftVersion: { run: (m, l) => discardDraftVersion(l, ids.beta, 1, storeOf(m)), says: /The draft was not discarded$/ },
  promoteBlockDraft: { run: async (m, l) => promoteBlockDraft(l, (await promotableBlocks(binding)).find((b) => b.id === "auth-form")!, binding.label, storeOf(m)), says: /Nothing was made$/ },
  approveVersion: { run: (m, l) => approve(m, l, ids.beta), says: /what is saved$/ },
  createComposition: { run: (m, l) => createComposition(l, blank(l, "Another"), storeOf(m)), says: /No composition was made$/ },
  storeConversion: {
    run: async (m, l) => {
      const definition = blank(l, "Converted");
      return storeConversion(l, definition, await conversionRecord(definition, { id: "ex.one", name: "One", surface: {} } as never, ID, new Date(0)), storeOf(m));
    },
    says: /the draft was not made/,
  },
};
const NAMES = Object.keys(WRITERS);

describe("every writer of a composition, from a tab that is out of date", () => {
  for (const name of NAMES) {
    const w = WRITERS[name]!;
    it(`${name}: another tab edited a different draft: refused, in words, and nothing is written`, async () => {
      const m = memory(seeded.data);
      const stale = await load(m);
      must(await editDraft(await load(m), ids.alpha, 1, named("The other tab's."), storeOf(m)), "the other tab's edit");
      const before = snapshot(m);
      const r = await w.run(m, stale);
      expect(r.ok ? "written" : r.reason).toMatch(CHANGED);
      expect(r.ok ? "" : r.reason).toMatch(w.says);
      expect(snapshot(m)).toBe(before);
      // A current one goes through: it is the other tab's change that refuses, and nothing else.
      must(await w.run(m, await load(m)), `${name} after a reload`);
      expect((await load(m)).library.get(ids.alpha, 1)!.summary).toBe("The other tab's.");
    });

    it(`${name}: the project was removed in another tab, which left nothing to compare with: refused, and no record is left`, async () => {
      const m = memory(seeded.data);
      const open = await load(m);
      m.data.set(LIST, JSON.stringify([entry("another")]));
      for (const k of [...m.data.keys()]) if (k.startsWith(`${NAMESPACE}project.${ID}.`)) m.data.delete(k);
      // Even were its records as this page read them (it had none, say), the list alone says that it is gone.
      open.stored.read = { drafts: null, versions: null };
      const before = snapshot(m);
      const r = await w.run(m, open);
      expect(r.ok ? "written" : r.reason).toMatch(REMOVED);
      expect(snapshot(m)).toBe(before);
    });
  }

  it("a draft another tab approved is not stored again beside the approved version, for the Sample's packaged draft too, whose drafts record does not change", async () => {
    const m = memory();
    const load = () => loadLibrary(m.store);
    const governor = await governorFor();
    // A drafts record with none in it, as an earlier draft leaves it: an approval of a packaged draft writes the same again,
    // so that only the approved versions say what happened.
    const drafts = `${NAMESPACE}drafts`;
    expect(writeRecord("drafts", { drafts: [] }, m.store)).toEqual({ ok: true });
    const none = m.data.get(drafts);
    const tabs = [await load(), await load()] as const;
    const draft = tabs[0].library.entries.flatMap((e) => e.versions).find((v) => v.status === "draft")!;
    const other = tabs[0].library.entries.flatMap((e) => e.versions).find((v) => v.status === "draft" && v.id !== draft.id);
    must(await approveVersion(tabs[0], governor, draft.id, draft.version, await checkVersion(governor, draft, null), m.store), "approved in the other tab");
    expect(m.data.get(drafts), "the drafts record is as it was").toBe(none);
    const before = snapshot(m);
    const late = await editDraft(tabs[1], draft.id, draft.version, named("Late."), m.store);
    expect(late.ok ? "stored" : late.reason).toMatch(CHANGED);
    // P1 of the two cases that began this: a packaged draft withdrawn here writes the approved versions this page holds.
    if (other) expect(await discardDraftVersion(tabs[1], other.id, other.version, m.store)).toMatchObject({ ok: false, reason: expect.stringMatching(CHANGED) });
    expect(snapshot(m)).toBe(before);
    expect(readRecord("versions", m.store).value.approved.map((c) => `${c.id}@${c.version}`)).toEqual([`${draft.id}@${draft.version}`]);
  });

  it("an approval keeps a version another tab approved, as before, when that changed no draft this page holds", async () => {
    const m = memory(seeded.data);
    const mine = await load(m);
    const versions = `${NAMESPACE}project.${ID}.versions`;
    const record = JSON.parse(m.data.get(versions)!);
    record.data.approved.push({ ...structuredClone(record.data.approved[0]), id: "elsewhere", name: "Elsewhere" });
    m.data.set(versions, JSON.stringify(record));
    must(await approve(m, mine, ids.beta), "approval");
    expect(readRecord("versions", storeOf(m)).value.approved.map((c) => c.id).sort()).toEqual([ids.final, ids.beta, "elsewhere"].sort());
  });
});

describe("an approval's own last check is awaited", () => {
  it("a version another tab approves in that moment is neither dropped nor approved over: refused, and nothing is written", async () => {
    const m = memory(seeded.data);
    const mine = await load(m);
    const versions = `${NAMESPACE}project.${ID}.versions`;
    const record = JSON.parse(m.data.get(versions)!);
    record.data.approved.push({ ...structuredClone(record.data.approved[0]), id: "elsewhere", name: "Elsewhere" });
    // Another tab's approval lands after this one read the versions, as its last look at the block information begins.
    const store = storeOf(m);
    let seen = false;
    const between: KeyValueStore = {
      ...store,
      getItem(k) {
        if (k === `${NAMESPACE}versions`) seen = true;
        else if (seen && k === `${NAMESPACE}promotions`) m.data.set(versions, JSON.stringify(record));
        return store.getItem(k);
      },
    };
    const governor = await governorFor("none", undefined, "0.9.1", binding);
    const check = await checkVersion(governor, mine.library.get(ids.beta, 1)!, null);
    const r = await approveVersion(mine, governor, ids.beta, 1, check, between);
    expect(r.ok ? "approved" : r.reason).toMatch(CHANGED);
    expect(readRecord("versions", store).value.approved.map((c) => c.id).sort()).toEqual([ids.final, "elsewhere"].sort());
    expect(readRecord("drafts", store).value.drafts.map((d) => d.id)).toContain(ids.beta);
  });
});

describe("one tab is never refused", () => {
  it("every writer, one after another, each from what the one before it left", async () => {
    const m = memory(seeded.data);
    let loaded = await load(m);
    for (const name of ["editDraft", "createDraft", "promoteBlockDraft", "createComposition", "storeConversion", "editDraft", "approveVersion"]) loaded = must(await WRITERS[name]!.run(m, loaded), name).loaded;
    loaded = must(await discardDraftVersion(loaded, ids.alpha, 1, storeOf(m)), "discard").loaded;
    must(await createComposition(loaded, blank(loaded, "Last"), storeOf(m)), "after all of them");
  });

  for (const record of ["drafts", "versions"] as const)
    it(`a page whose own write of the ${record} failed is not told that another tab changed them, and saves again when it can`, async () => {
      const m = memory(seeded.data);
      const key = `${NAMESPACE}project.${ID}.${record}`;
      let loaded = await load(m);
      m.full.add(key);
      if (record === "drafts") {
        for (const text of ["Once.", "Twice."]) {
          const r = must(await editDraft(loaded, ids.beta, 1, named(text), storeOf(m)), text);
          expect(r.warning).toMatch(/kept for this session only/);
          loaded = r.loaded;
        }
      } else expect(await approve(m, loaded, ids.beta)).toMatchObject({ ok: false, reason: expect.stringMatching(/^nothing was approved/) });
      m.full.clear();
      loaded = must(await editDraft(loaded, ids.beta, 1, named("Stored."), storeOf(m)), "once it can").loaded;
      must(await approve(m, loaded, ids.beta), "and approved");
      expect((await load(m)).library.get(ids.beta, 1)).toMatchObject({ summary: "Stored.", status: "approved" });
    });
});

/* ------------------------------------------------------------------ what needs a browser's window */

let page: Memory;
/** What is to hear that another tab wrote. (external-changes.ts's own listener reads the event, and has its own test: it is not called here.) */
let arrives: Array<() => void>;
beforeEach(() => {
  page = memory();
  arrives = [];
  vi.stubGlobal("window", { localStorage: page.store, addEventListener: (_: string, f: () => void) => void (f.length === 0 && arrives.push(f)), removeEventListener: (_: string, f: () => void) => void (arrives = arrives.filter((x) => x !== f)) });
});
afterEach(() => {
  // What this test wrote is gone, and nobody is listening: nothing of it is asked about in the next.
  page.data.clear();
  arrives.forEach((f) => f());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const KEY = { journeys: `composer.project.flows.${ID}`, screens: `composer.project.examples.${ID}` };

describe("F-1: storage that can't be read is not another tab's change, and is not said to be", () => {
  /** A store that refuses to read the drafts while `off` is set. */
  const failing = (m: Memory) => {
    const state = { off: false };
    const { getItem } = m.store;
    m.store.getItem = (k) => {
      if (state.off && k.endsWith(".drafts")) throw new DOMException("simulated", "SecurityError");
      return getItem(k);
    };
    return state;
  };
  it("a composition's edit: refused, as no comparison can be made; nothing is written, and no other tab is named", async () => {
    const m = memory(seeded.data);
    const state = failing(m);
    const loaded = await load(m);
    const before = snapshot(m);
    state.off = true;
    const now = await editDraft(loaded, ids.beta, 1, named("Edited."), storeOf(m));
    expect(now).toEqual({ ok: false, reason: "this browser’s storage can’t be read now. This change was not saved" });
    state.off = false;
    expect((await editDraft(loaded, ids.beta, 1, named("Edited."), storeOf(m))).ok, "readable again, and as this page read it").toBe(true);
    m.data.clear();
    for (const [k, v] of seeded.data) m.data.set(k, v);
    state.off = true;
    const blind = await load(m);
    state.off = false;
    const late = await createDraft(blind, ids.final, storeOf(m));
    expect(late).toEqual({ ok: false, reason: "this project’s compositions could not be read when this page loaded. Reload the page to see what is saved. No draft was made" });
    expect(snapshot(m)).toBe(before);
  });
});

describe("journeys and screens", () => {
  for (const kind of ["journeys", "screens"] as const) {
    it(`${kind}: refused once another tab wrote them, until this page reads them again; the other kind is not`, () => {
      page.data.set(LIST, JSON.stringify([entry(ID)]));
      page.data.set(KEY[kind], "[1]");
      reading(ID);
      expect(refusal(ID, kind)).toBeNull();
      page.data.set(KEY[kind], "[2]");
      wrote(ID, kind);
      expect(refusal(ID, kind), "its own write").toBeNull();
      page.data.set(KEY[kind], "[3]");
      expect(refusal(ID, kind)).toMatch(CHANGED);
      expect(refusal(ID, kind)).toMatch(/This change was not saved\.$/);
      expect(refusal(ID, kind === "journeys" ? "screens" : "journeys")).toBeNull();
      page.data.delete(KEY[kind]);
      expect(refusal(ID, kind), "removed by the other tab is changed too").toMatch(CHANGED);
      reading(ID);
      expect(refusal(ID, kind)).toBeNull();
    });
  }

  for (const kind of ["journeys", "screens"] as const)
    it(`F-1, ${kind}: what could not be read when the project was opened is not written over, and no other tab is blamed for it`, () => {
      page.data.set(LIST, JSON.stringify([entry(ID)]));
      page.data.set(KEY[kind], "[1]");
      const { getItem } = page.store;
      page.store.getItem = (k) => {
        if (k === KEY[kind]) throw new DOMException("simulated", "SecurityError");
        return getItem(k);
      };
      reading(ID);
      page.store.getItem = getItem;
      expect(refusal(ID, kind)).toMatch(new RegExp(`^This project’s ${kind} could not be read when this page loaded\\. Reload the page to see what is saved\\. This change was not saved\\.$`));
      reading(ID);
      expect(refusal(ID, kind)).toBeNull();
    });

  it("a project that is no longer listed: refused, though nothing stored changed; a list that cannot be read is not a removal", () => {
    page.data.set(LIST, JSON.stringify([entry(ID)]));
    reading(ID);
    page.data.set(LIST, "[]");
    expect(refusal(ID, "journeys")).toMatch(REMOVED);
    page.data.set(LIST, "{not json");
    expect(refusal(ID, "journeys")).toBeNull();
  });
});

describe("a write that another tab's replaced, made at the same moment", () => {
  it("is said once, to the nearest listener that takes it; a write that stands is never said", () => {
    vi.useFakeTimers();
    const told: string[] = [];
    const stops = [onReplaced(({ where }) => (told.push(`application: ${where}`), true)), onReplaced(({ where }) => (where === "near" ? (told.push("workspace"), true) : false))];
    let stands = true;
    stillKept("near", () => stands, "at once", "since");
    stillKept("far", () => stands, "at once", "since");
    arrives.forEach((f) => f());
    expect(told).toEqual([]);
    stands = false;
    arrives.forEach((f) => f());
    arrives.forEach((f) => f());
    expect(told).toEqual(["workspace", "application: far"]);
    stops.forEach((s) => s());
  });

  it("is noticed even when the browser says nothing; a change long after is another tab's own, and not said", () => {
    vi.useFakeTimers();
    const told: string[] = [];
    let stands = true;
    stillKept("a", () => stands, "at the same moment", "since");
    const stop = onReplaced(({ text }) => (told.push(text), true));
    vi.advanceTimersByTime(1_100);
    stands = false;
    arrives.forEach((f) => f());
    vi.advanceTimersByTime(5_000);
    expect(told).toEqual([]);
    stillKept("a", () => stands, "at the same moment", "since");
    vi.advanceTimersByTime(1_100);
    expect(told).toEqual(["at the same moment"]);
    stop();
  });

  it("F-1: a page that was suspended looks late, and then names no moment", () => {
    vi.useFakeTimers();
    const told: string[] = [];
    stillKept("b", () => false, "at the same moment", "since");
    const stop = onReplaced(({ text }) => (told.push(text), true));
    // No timer of the page ran meanwhile: the clock went on, and then the browser said that another tab wrote.
    vi.setSystemTime(Date.now() + 60_000);
    arrives.forEach((f) => f());
    expect(told).toEqual(["since"]);
    stop();
  });
});

/* ------------------------------------------------------------------ the list */

/** Web Locks as the specification has them, for one name at a time: a queue, `ifAvailable`, and a signal. */
function lockManager() {
  const queue: Array<{ run: () => Promise<unknown>; dropped: boolean }> = [];
  let held = false;
  const next = () => {
    if (held) return;
    const turn = queue.shift();
    if (!turn) return;
    if (turn.dropped) return next();
    held = true;
    void turn.run().finally(() => ((held = false), next()));
  };
  return {
    get held() {
      return held;
    },
    get waiting() {
      return queue.filter((q) => !q.dropped).length;
    },
    request(_name: string, options: { ifAvailable?: boolean; signal?: AbortSignal }, work: (lock: unknown) => Promise<unknown>) {
      if (options.ifAvailable && (held || queue.length > 0)) return Promise.resolve(work(null));
      return new Promise<unknown>((resolve, reject) => {
        const turn = { dropped: false, run: () => Promise.resolve(work({})).then(resolve, reject) as Promise<unknown> };
        options.signal?.addEventListener("abort", () => {
          turn.dropped = true;
          reject(options.signal!.reason);
        });
        queue.push(turn);
        next();
      });
    },
  };
}
const listNow = () => JSON.parse(page.data.get(LIST) ?? "[]") as Json[];
const STRANGE = { id: "later", name: "From a later build", source: { kind: "shared" }, more: [1, 2] };

describe("the list of projects", () => {
  let manager: ReturnType<typeof lockManager>;
  beforeEach(() => {
    manager = lockManager();
    vi.stubGlobal("navigator", { locks: manager });
    page.data.set(LIST, JSON.stringify([entry("one", "One", { extra: true }), STRANGE, entry("two", "Two")]));
  });
  const kept = () => {
    expect(listNow().find((e) => e.id === "later"), "an entry this build does not recognize, as it was").toEqual(STRANGE);
    expect(listNow().filter((e) => e.id === "one").every((e) => e.extra === true), "and what another holds beside what is known").toBe(true);
  };

  const CHANGES: Record<string, { run: () => Promise<unknown>; after: string[] }> = {
    create: { run: () => create({ name: "New", source: { kind: "reference", referenceId: "shadcn" } }), after: ["New", "One", "From a later build", "Two"] },
    rename: { run: () => rename("one", "Renamed", "One"), after: ["Renamed", "From a later build", "Two"] },
    duplicate: { run: () => duplicate("one", "One"), after: ["One copy", "One", "From a later build", "Two"] },
    remove: { run: () => remove("two", "Two"), after: ["One", "From a later build"] },
    open: { run: () => opened("one", "One", () => {}, () => {}), after: ["One", "From a later build", "Two"] },
  };
  for (const [name, change] of Object.entries(CHANGES)) {
    it(`${name}: waits for a list that another tab is changing, and starts from what that tab left`, async () => {
      let free!: () => void;
      void manager.request(REGISTRY_LOCK, {}, () => new Promise<void>((f) => (free = f)));
      const before = page.data.get(LIST);
      const done = change.run();
      await new Promise((r) => setTimeout(r, 20));
      expect(page.data.get(LIST), "nothing is written out of turn").toBe(before);
      page.data.set(LIST, JSON.stringify([...listNow(), entry("theirs", "Theirs")]));
      free();
      expect(await done).not.toMatchObject({ ok: false });
      expect(listNow().map((e) => e.name)).toEqual([...change.after, "Theirs"]);
      kept();
    });

    it(`${name}: a list that cannot be written is said, and nothing else is changed`, async () => {
      page.full.add(LIST);
      const before = snapshot(page);
      const said: string[] = [];
      const r = name === "open" ? await opened("one", "One", () => said.push("done"), (w) => said.push(w)) : await change.run();
      if (name === "open") expect(said).toEqual([expect.stringMatching(/^“One” is open, but .*storage is full/)]);
      else expect(r).toMatchObject({ ok: false, words: expect.stringMatching(/^“(New|One|Two)” was not (created|renamed|duplicated|removed): this browser’s storage is full/) });
      expect(snapshot(page)).toBe(before);
    });
  }

  it("a rename from a page that is out of date is refused: another tab's name is not replaced; the same name given twice is no conflict", async () => {
    page.data.set(LIST, JSON.stringify([entry("one", "Theirs")]));
    expect(await rename("one", "Mine", "One")).toMatchObject({ ok: false, words: expect.stringMatching(/^“One” was not renamed: its name was changed in another tab/) });
    expect(listNow()[0]!.name).toBe("Theirs");
    expect(await rename("one", "Mine", "Theirs")).toMatchObject({ ok: true });
    expect(await rename("one", "Mine", "Theirs")).toMatchObject({ ok: true });
    expect(await rename("gone", "Mine", "Gone")).toMatchObject({ ok: false, words: expect.stringMatching(/^“Gone” was not renamed: it was removed in another tab/) });
  });

  it("a list that cannot be read is left as it is", async () => {
    page.data.set(LIST, "{not json");
    for (const name of ["create", "rename", "duplicate", "remove"]) expect(await CHANGES[name]!.run(), name).toMatchObject({ ok: false, words: expect.stringMatching(/can’t be read, so it was left as it is/) });
    expect(page.data.get(LIST)).toBe("{not json");
  });

  it("a copy has the original's content, and a copy that cannot be kept leaves nothing", async () => {
    for (const k of ["vocab", "examples", "flows", "blocks"]) page.data.set(`composer.project.${k}.one`, k);
    const r = await duplicate("one", "One");
    if (!r.ok) throw new Error(r.words);
    for (const k of ["vocab", "examples", "flows", "blocks"]) expect(page.data.get(`composer.project.${k}.${r.project.id}`)).toBe(k);
    page.full.add("*");
    const before = snapshot(page);
    expect(await duplicate("one", "One")).toMatchObject({ ok: false });
    expect(snapshot(page)).toBe(before);
  });

  it("a page that holds the lock writes in that same hold, and never waits for itself", async () => {
    const order: string[] = [];
    const locks = locksFrom(manager as never);
    await locks.exclusive(REGISTRY_LOCK, async () => {
      whileHolding(() => void opened("two", "Two", () => order.push("recorded"), () => {}));
      await Promise.resolve();
      order.push("still held");
    });
    expect(order).toEqual(["recorded", "still held"]);
    expect(listNow().find((e) => e.id === "two")!.lastOpenedAt).toBeGreaterThan(1);
  });

  it("an opening never stands in the lock's queue, and gives way to a later one", async () => {
    let free!: () => void;
    void manager.request(REGISTRY_LOCK, {}, () => new Promise<void>((f) => (free = f)));
    const [first, second] = [opened("one", "One", () => {}, () => {}), opened("two", "Two", () => {}, () => {})];
    await new Promise((r) => setTimeout(r, 20));
    expect(manager.waiting).toBe(0);
    free();
    await Promise.all([first, second]);
    expect(listNow().map((e) => e.lastOpenedAt > 1)).toEqual([false, false, true]);
  });

  it("a project just made is opened without being written to the list again: one tab is never told that another changed it; opened later, it is", async () => {
    const made = must((await create({ name: "New", source: { kind: "reference", referenceId: "shadcn" } })) as never, "create") as unknown as { project: { id: string } };
    const before = page.data.get(LIST)!;
    await opened(made.project.id, "New", () => {}, () => {});
    await new Promise((r) => setTimeout(r, 2 * SETTLE_MS));
    expect(page.data.get(LIST), "its entry says when it was made, which is when it was opened").toBe(before);
    await opened("one", "One", () => {}, () => {});
    await new Promise((r) => setTimeout(r, 2 * SETTLE_MS));
    await opened(made.project.id, "New", () => {}, () => {});
    expect(listNow()[0]!.lastOpenedAt, "only its first opening is its making").toBeGreaterThan(JSON.parse(before)[0].lastOpenedAt);
  });

  it("a lock that is never given: said, nothing is changed, and nothing is changed later", async () => {
    vi.useFakeTimers();
    let free!: () => void;
    void manager.request(REGISTRY_LOCK, {}, () => new Promise<void>((f) => (free = f)));
    const before = snapshot(page);
    const waiting = create({ name: "New", source: { kind: "reference", referenceId: "shadcn" } });
    await vi.advanceTimersByTimeAsync(10_001);
    expect(await waiting).toMatchObject({ ok: false, words: expect.stringMatching(/^“New” was not created: another tab or window has not finished/) });
    free();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(snapshot(page)).toBe(before);
  });

  for (const [how, locks] of [["none", undefined], ["refused", { request: () => Promise.reject(new DOMException("refused", "SecurityError")) }]] as const)
    it(`Web Locks ${how}: every change is made, as before`, async () => {
      vi.stubGlobal("navigator", { locks });
      for (const [name, change] of Object.entries(CHANGES)) {
        page.data.set(LIST, JSON.stringify([entry("one", "One", { extra: true }), STRANGE, entry("two", "Two")]));
        await change.run();
        expect(listNow().map((e) => e.name), name).toEqual(change.after);
      }
    });

  it("without a turn, a project lost to another tab's write of the list is said", async () => {
    vi.stubGlobal("navigator", {});
    const told: string[] = [];
    // Only of this project: others this file made are not in this list either.
    const stop = onReplaced(({ text }) => (text.includes("“Lost”") && told.push(text), true));
    const before = page.data.get(LIST)!;
    must((await create({ name: "Lost", source: { kind: "reference", referenceId: "shadcn" } })) as never, "create");
    page.data.set(LIST, before);
    arrives.forEach((f) => f());
    expect(told).toEqual([expect.stringMatching(/^“Lost” was created, but another tab or window changed the list of projects at the same moment, and it is not in the list now/)]);
    stop();
  });
});

describe("the list's lock", () => {
  it("is let go a little after the work, while whoever asked goes on at once; any other lock is let go as it was", async () => {
    const manager = lockManager();
    const locks = locksFrom(manager as never);
    const from = Date.now();
    await locks.exclusive(REGISTRY_LOCK, async () => undefined);
    expect(Date.now() - from, "the answer does not wait").toBeLessThan(SETTLE_MS);
    expect(manager.held, "the lock is still held").toBe(true);
    expect(await locks.ifAvailable(REGISTRY_LOCK, async () => 1)).toEqual({ granted: false });
    await locks.exclusive(REGISTRY_LOCK, async () => undefined);
    expect(Date.now() - from, "the next turn came after it").toBeGreaterThanOrEqual(SETTLE_MS - 5);
    await new Promise((r) => setTimeout(r, SETTLE_MS + 20));
    await locks.exclusive("another", async () => undefined);
    await Promise.resolve();
    expect(manager.held).toBe(false);
  });
});

describe("the public site's build has none of this", () => {
  const APP = fileURLToPath(new URL("../../app", import.meta.url));
  const OURS = ["page-writes", "project-list", "web-locks", "external-changes"];
  const sources = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? sources(join(dir, f)) : /\.tsx?$/.test(f) && !/\.test\./.test(f) ? [join(dir, f)] : []));
  it("application code names these four modules only in the true arm of the literal flag, or in a type; they name one another", () => {
    const found: string[] = [];
    for (const path of sources(APP)) {
      const file = relative(APP, path);
      if (OURS.some((m) => file === `${m}.ts`)) continue;
      readFileSync(path, "utf8").split("\n").forEach((line, i) => {
        const names = OURS.filter((m) => new RegExp(`(from|import|require)\\s*\\(?\\s*["'][^"']*/${m}["']`).test(line));
        if (names.length === 0) return;
        const guarded = /^const \w+ = \(\) => \(process\.env\.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" \? \(require\("\.\/[\w-]+"\) as typeof import\("\.\/[\w-]+"\)\) : null\);$/.test(line);
        const typeOnly = !/require\(|from /.test(line) && /import\("\.\/[\w-]+"\)\.\w+/.test(line);
        found.push(`${file}: ${guarded ? "guarded" : typeOnly ? "type" : `NOT GUARDED, line ${i + 1}`}`);
      });
    }
    expect(found).toEqual(["state.tsx: guarded", "state.tsx: guarded", "state.tsx: type"]);
  });
});
