/**
 * The pre-Pilot interaction-readiness increment (docs/repositioning/d1-publication/functional/INTERACTION-READINESS.md;
 * A6-DECISIONS.md section 23). Written before the corrections, against Recovery UX's closure 91315e9.
 *
 * F1 to F8 (RL1a-AC5, RL1a-D2): `focusLater`'s `from`. With it, "focus has moved on" is measured from the elements focus
 *   was on when the action began, not from the moment the move is asked for: focus on another element is left where it
 *   is; focus on one of `from`, or lost, is moved. Without it, nothing changes. Failing first: the option does not exist.
 * S1 (RL1-D1): what the designer is told when a check for unfinished restores stops on something no outcome names.
 *   Failing first: the sentence does not exist.
 * D1 (RL1-AC6, a positive control of the data rules the correction must keep): a sweep whose lock request rejects, at
 *   each request in turn, over a listed project, a listed restore whose journal stayed, an unfinished restore and an
 *   unreadable journal. Nothing changes outside the sweep's own rules (the journal of a listed restore, dropped under
 *   its lock, if its turn came before the rejection). Passes before and after: the correction changes no part of
 *   restore.ts, and this pins that it need not.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { addProjectEntry } from "../../app/project-registry";
import type { StoredProject } from "../../app/projects";
import { makeFocusLater, type FocusDocument, type FocusLaterOptions } from "../shell/focus-later";
import { NAMESPACE } from "../workspace/storage";
import { receivingEnv } from "./env";
import type { Locks } from "./locks";
import { restoreCopy, sweepRestores, type RestoreDeps } from "./restore";
import { RESTORE } from "./words";
import { clone, fileWith, memory, readJson, textOf, type Json, type Memory } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

/* ------------------------------------------------------------------ F: focusLater's `from` */

class FakeElement {
  isConnected = true;
  constructor(
    private readonly doc: FakeDocument,
    readonly name: string,
  ) {}
  focus() {
    this.doc.activeElement = this;
  }
}
class FakeDocument implements FocusDocument {
  body = { name: "body" };
  activeElement: unknown = this.body;
  private readonly listeners: Record<string, Array<() => void>> = {};
  addEventListener(type: "keydown" | "pointerdown" | "wheel", listener: () => void) {
    (this.listeners[type] ??= []).push(listener);
  }
  press(type: "keydown" | "pointerdown" | "wheel") {
    for (const l of this.listeners[type] ?? []) l();
  }
  element(name: string) {
    return new FakeElement(this, name);
  }
}
function setup() {
  const doc = new FakeDocument();
  let queue: Array<() => void> = [];
  const draw = () => {
    for (let i = 0; i < 4 && queue.length; i++) {
      const now = queue;
      queue = [];
      for (const run of now) run();
    }
  };
  const focusLater = makeFocusLater(
    () => doc,
    (run) => void queue.push(run),
  );
  return { doc, draw, focusLater };
}
const el = (x: unknown) => x as unknown as HTMLElement;
/** `from`, typed loosely: before the correction the option does not exist, and the test must still compile and run. */
const withFrom = (from: unknown[], more: FocusLaterOptions = {}) => ({ ...more, from }) as FocusLaterOptions;

describe("F (RL1a-AC5, RL1a-D2): a recovery move measured from where the action began", () => {
  it("F1 focus moved to another element while the action ran, before the move was asked for: left there", () => {
    const { doc, draw, focusLater } = setup();
    const finish = doc.element("restore-finish");
    const elsewhere = doc.element("nav-library");
    finish.focus();
    // The action runs; the designer (or their assistive technology, with no key event) moves focus elsewhere.
    elsewhere.focus();
    // The action settles: the move is asked for now.
    focusLater(() => el(finish), withFrom([finish]));
    draw();
    expect(doc.activeElement).toBe(elsewhere);
  });

  it("F2 focus lost on the body while the action ran (the pressed button was disabled): moved", () => {
    const { doc, draw, focusLater } = setup();
    const finish = doc.element("restore-finish");
    finish.focus();
    doc.activeElement = doc.body;
    focusLater(() => el(finish), withFrom([finish]));
    draw();
    expect(doc.activeElement).toBe(finish);
  });

  it("F3 focus lost with an element that left the page: moved", () => {
    const { doc, draw, focusLater } = setup();
    const confirm = doc.element("confirm-remove");
    const restore = doc.element("import-project");
    confirm.focus();
    confirm.isConnected = false;
    focusLater(() => el(restore), withFrom([doc.element("restore-remove"), confirm]));
    draw();
    expect(doc.activeElement).toBe(restore);
  });

  it("F4 focus still on one of `from` (the confirmation's button, the row's button): moved", () => {
    const { doc, draw, focusLater } = setup();
    const row = doc.element("restore-remove");
    const confirm = doc.element("confirm-remove");
    const restore = doc.element("import-project");
    confirm.focus();
    focusLater(() => el(restore), withFrom([row, confirm]));
    draw();
    expect(doc.activeElement).toBe(restore);

    row.focus();
    focusLater(() => el(restore), withFrom([row, confirm]));
    draw();
    expect(doc.activeElement).toBe(restore);
  });

  it("F5 a key pressed during the action, before the move is asked for, does not by itself stop it (RL1a-D3); one in its frames still does", () => {
    const { doc, draw, focusLater } = setup();
    const finish = doc.element("restore-finish");
    finish.focus();
    doc.press("keydown");
    doc.activeElement = doc.body;
    doc.press("keydown");
    focusLater(() => el(finish), withFrom([finish]));
    draw();
    expect(doc.activeElement).toBe(finish);

    doc.activeElement = doc.body;
    focusLater(() => el(finish), withFrom([finish]));
    doc.press("keydown");
    draw();
    expect(doc.activeElement).toBe(doc.body);
  });

  it("F6 focus moved elsewhere in the frames after the move was asked for: left there, with `from` as without", () => {
    const { doc, draw, focusLater } = setup();
    const finish = doc.element("restore-finish");
    const elsewhere = doc.element("project-open");
    doc.activeElement = doc.body;
    focusLater(() => el(finish), withFrom([finish]));
    elsewhere.focus();
    draw();
    expect(doc.activeElement).toBe(elsewhere);
  });

  it("F7 without `from`, unchanged: focus where it was when the move was asked for is moved, wherever that is", () => {
    const { doc, draw, focusLater } = setup();
    const finish = doc.element("restore-finish");
    const elsewhere = doc.element("nav-library");
    elsewhere.focus();
    focusLater(() => el(finish));
    draw();
    expect(doc.activeElement).toBe(finish);

    const other = doc.element("other");
    focusLater(() => el(other), { frames: 1 });
    elsewhere.focus();
    draw();
    expect(doc.activeElement).toBe(elsewhere);
  });

  it("F8 a newer move still wins with `from`", () => {
    const { doc, draw, focusLater } = setup();
    const finish = doc.element("restore-finish");
    const restore = doc.element("import-project");
    finish.focus();
    doc.activeElement = doc.body;
    focusLater(() => el(finish), withFrom([finish]));
    focusLater(() => el(restore), withFrom([finish]));
    draw();
    expect(doc.activeElement).toBe(restore);
  });
});

/* ------------------------------------------------------------------ S: the sentence */

describe("S1 (RL1-D1): what a check for unfinished restores that stopped says", () => {
  const stopped = () => (RESTORE as unknown as { checkStopped?: { text: string; next: string } }).checkStopped;
  it("what happened, that what is shown may be out of date, and what to do", () => {
    expect(stopped()).toEqual({
      text: "Composer couldn’t check for unfinished restores, because of a problem it didn’t expect. What is shown below may be out of date.",
      next: "Reload the page to check again.",
    });
  });
  it("claims nothing about what was or was not removed, finished or restored, which it cannot know", () => {
    const s = stopped();
    expect(s).toBeDefined();
    // Whole words: "unfinished restores" names what is checked, not a claim that anything finished.
    expect(`${s?.text} ${s?.next}`).not.toMatch(/\b(removed|restored|finished|was added|nothing)\b/i);
    expect(s?.text).toContain("didn’t expect");
  });
});

/* ------------------------------------------------------------------ D: a rejected sweep changes nothing outside its rules */

type Ref = "astryx" | "shadcn";
const REFS: Ref[] = ["astryx", "shadcn"];
const REGISTRY = "composer.projects.v1";
const AT = new Date("2026-12-21T12:00:00.000Z");
const SECTION: Record<Ref, Json> = { astryx: readJson("./fixtures/astryx.compositions-section.json"), shadcn: readJson("./fixtures/shadcn.compositions-section.json") };

let m: Memory;
let base: Memory["store"];
let ids: number;
beforeEach(() => {
  m = memory();
  ids = 0;
  base = m.store;
  (globalThis as { window?: unknown }).window = { localStorage: base };
});
afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});
const granting: Locks = { ifAvailable: async (_n, work) => ({ granted: true, value: await work() }), exclusive: async (_n, work) => work() };
const deps = (over: Partial<RestoreDeps> = {}): RestoreDeps => ({
  base,
  locks: granting,
  plan: receivingEnv(),
  now: () => AT,
  newId: () => `restored-${++ids}`,
  wait: async () => {},
  add: addProjectEntry,
  provenance: async () => ({}),
  digest: async (text: string) => String(text.length).padStart(64, "0"),
  ...over,
});
const snapshot = () => {
  const out = new Map<string, string>();
  for (let i = 0; i < m.store.length; i++) out.set(m.store.key(i)!, m.store.getItem(m.store.key(i)!)!);
  return out;
};
const listed = () => (JSON.parse(m.store.getItem(REGISTRY) ?? "[]") as StoredProject[]).map((p) => p.id).sort();
const journal = (id: string) => `${NAMESPACE}project.${id}.restoring`;

/**
 * restored-1: listed, its journal left (the settling wait rejected after the add). restored-2: unfinished, "staged",
 * unlisted (the registry lock could not be requested). restored-9: a journal that cannot be read. keep-me: listed.
 */
async function world(ref: Ref) {
  m.store.setItem(REGISTRY, JSON.stringify([{ id: "keep-me", name: "Kept", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]));
  m.store.setItem("composer.project.flows.keep-me", "[]");
  m.store.setItem(`${NAMESPACE}project.keep-me.drafts`, '{"kept":true}');
  const file = () => textOf(fileWith(ref, clone(SECTION[ref])));
  await expect(restoreCopy(file(), deps({ wait: () => Promise.reject(new TypeError("settle")) }))).rejects.toThrow();
  const locks: Locks = { ifAvailable: granting.ifAvailable, exclusive: () => Promise.reject(new TypeError("registry lock")) };
  await expect(restoreCopy(file(), deps({ locks }))).rejects.toThrow();
  m.store.setItem(journal("restored-9"), "{not a journal");
  expect(listed()).toEqual(["keep-me", "restored-1"]);
  expect(m.store.getItem(journal("restored-1"))).not.toBeNull();
  expect(m.store.getItem(journal("restored-2"))).toContain('"staged"');
  return snapshot();
}

for (const ref of REFS) {
  describe(`D1 (RL1-AC6) ${ref}: a sweep whose lock request rejects changes nothing outside its own rules`, () => {
    // Journals are visited in sorted order: restored-1 (listed), restored-2 (unfinished), restored-9 (unreadable).
    for (const nth of [1, 2, 3]) {
      it(`the lock request number ${nth} rejects: the sweep rejects; the list, every project's content and every other journal keep their text`, async () => {
        const before = await world(ref);
        let n = 0;
        const locks: Locks = {
          ifAvailable: async (name, work) => {
            n += 1;
            if (n === nth) throw new TypeError(`injected: lock request ${nth} (${name})`);
            return { granted: true, value: await work() };
          },
          exclusive: granting.exclusive,
        };
        await expect(sweepRestores(deps({ locks }))).rejects.toThrow("injected");
        const after = snapshot();
        // The only change the sweep's own rules allow here: the listed restore's journal, dropped under its lock, when
        // its turn came before the rejection.
        const dropped = nth > 1 ? [journal("restored-1")] : [];
        expect([...before.keys()].filter((k) => !after.has(k)).sort()).toEqual(dropped);
        expect([...after.keys()].filter((k) => !before.has(k))).toEqual([]);
        for (const [k, v] of after) expect(v, k).toBe(before.get(k));
        expect(m.store.getItem(REGISTRY)).toBe(before.get(REGISTRY));
        // And the same sweep, without the fault, offers the unfinished and the unreadable restore, as it would have.
        expect(await sweepRestores(deps())).toEqual([
          { kind: "did-not-finish", id: "restored-2", name: expect.any(String), actions: true },
          { kind: "unreadable-journal", id: "restored-9", removable: true },
        ]);
        expect(listed()).toEqual(["keep-me", "restored-1"]);
      });
    }

  });
}
