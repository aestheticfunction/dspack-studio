/**
 * F-1 (docs/repositioning/d1-publication/functional/EXTERNAL-CHANGES.md): what a page concludes from what another tab wrote
 * (app/external-changes.ts), and what it says (external-words.ts), at the modules' own level. "Another tab" is a write to the same stored
 * text, with the event the browser sends for it, late, or never. The page tests (e2e/composer-external-changes.spec.ts) drive real tabs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Json = Record<string, any>;
const LIST = "composer.projects.v1";
const ID = "f1";
const FLOWS = `composer.project.flows.${ID}`;
const SCREENS = `composer.project.examples.${ID}`;
const DRAFTS = `composer.experimental.workspace.project.${ID}.drafts`;
const VERSIONS = `composer.experimental.workspace.project.${ID}.versions`;

let data: Map<string, string>;
let refuses: boolean;
let on: Map<string, Array<(e: any) => void>>;
let m: typeof import("../../app/external-changes");
let words: typeof import("../shell/external-words").externalWords;
const listen = (type: string, f: (e: any) => void) => void on.set(type, [...(on.get(type) ?? []), f]);
const fire = (type: string, e: Json = {}) => (on.get(type) ?? []).forEach((f) => f(e));

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  data = new Map([[LIST, JSON.stringify([{ id: ID, name: "Pilot" }, { id: "other", name: "Other" }])]]);
  refuses = false;
  on = new Map();
  const localStorage = {
    getItem: (k: string) => {
      if (refuses) throw new DOMException("refused", "SecurityError");
      return data.get(k) ?? null;
    },
  };
  vi.stubGlobal("window", { localStorage, addEventListener: listen });
  vi.stubGlobal("document", { addEventListener: listen, visibilityState: "visible" });
  m = await import("../../app/external-changes");
  await import("./context"); // it says where compositions are kept
  words = (await import("../shell/external-words")).externalWords;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const flow = (id: string, name: string, more: Json = {}): Json => ({ id, name, steps: [], ...more });
const A = flow("a", "Alpha");
const B = flow("b", "Beta");
const put = (key: string, v: unknown) => data.set(key, typeof v === "string" ? v : JSON.stringify(v));
/** This page stores journeys, as page-writes.ts has it say. */
const here = (flows: Json[]) => (put(FLOWS, flows), m.wroteHere(ID, "journeys", data.get(FLOWS)!));
/** Another tab stores a record. `told`: whether the browser says so. */
function there(key: string, v: unknown, told = true) {
  const oldValue = data.get(key) ?? null;
  if (v === null) data.delete(key);
  else put(key, v);
  if (told) fire("storage", { key, oldValue, newValue: data.get(key) ?? null });
  vi.advanceTimersByTime(100);
}
const now = () => m.externalChange(ID);
const names = (l: readonly { name: string }[]) => l.map((n) => n.name);
const say = () => words(now()!, "Pilot");
const drafts = (...list: Json[]) => ({ schema: "s", version: 1, data: { drafts: list } });
const versions = (...list: Json[]) => ({ schema: "s", version: 1, data: { approved: list, retired: [] } });

describe("F-1: changed, not kept, and neither", () => {
  beforeEach(() => {
    put(FLOWS, [A, B]);
    m.opened(ID);
  });

  it("nothing to say of a project as it was opened, or as this page left it", () => {
    expect(now()).toBeNull();
    here([flow("a", "Alpha 2"), B]);
    m.look();
    expect(now()).toBeNull();
  });

  it("another tab changed what this page had not: changed, and nothing is called lost", () => {
    there(FLOWS, [A, flow("b", "Beta 2")]);
    expect(now()).toMatchObject({ changed: ["journeys"], stale: ["journeys"], notKept: [], unsure: [], back: [], overwrote: [], removed: false });
    expect(say().state).toBe("changed");
    expect(say().said).toBe("Another tab or window changed “Pilot”: its journeys.");
  });

  it("another tab built on this page's change: kept, and it is said that it is", () => {
    here([flow("a", "Alpha 2"), B]);
    there(FLOWS, [flow("a", "Alpha 2"), flow("b", "Beta 2")]);
    expect(now()).toMatchObject({ changed: ["journeys"], notKept: [] });
    expect(say().guide.join(" ")).toContain("Your own saved changes are still there.");
  });

  it("another tab stored it as it was before this page's change: not kept, by name", () => {
    here([flow("a", "Alpha 2"), B]);
    there(FLOWS, [A, flow("b", "Beta 2")]);
    expect(names(now()!.notKept)).toEqual(["Alpha 2"]);
    expect(say()).toMatchObject({ state: "not-kept", dismissible: false });
    expect(say().said).toContain("Not kept: the journey “Alpha 2”, as you saved it here.");
  });

  it("the same journey changed in both, each its own part: this page's part is still known to be gone", () => {
    here([flow("a", "Alpha 2"), B]);
    there(FLOWS, [flow("a", "Alpha", { steps: [{ id: "s" }] }), B]);
    expect(names(now()!.notKept)).toEqual(["Alpha 2"]);
  });

  it("the same part changed in both: neither kept nor lost is claimed", () => {
    here([flow("a", "Alpha 2"), B]);
    there(FLOWS, [flow("a", "Alpha, theirs"), B]);
    expect(now()).toMatchObject({ notKept: [], unsure: [{ name: "Alpha 2" }] });
    expect(say().state).toBe("changed");
    expect(say().guide.join(" ")).toContain("It also changed the journey “Alpha 2”, which you changed here. After you reload, check that your change is there.");
    expect(say().guide.join(" ")).not.toContain("still there");
  });

  it("an earlier version of this page's own, among several: not kept", () => {
    for (const name of ["Alpha 2", "Alpha 3", "Alpha 4"]) here([flow("a", name), B]);
    there(FLOWS, [flow("a", "Alpha 3"), B]);
    expect(names(now()!.notKept)).toEqual(["Alpha 4"]);
  });

  it("added here and not there: not kept. Removed here and there again: back. Removed there after a change here: not kept", () => {
    here([A, B, flow("c", "Gamma")]);
    there(FLOWS, [A, B]);
    expect(names(now()!.notKept)).toEqual(["Gamma"]);
    m.opened(ID);
    m.putAway(ID);
    expect(now()).toBeNull();
    here([B]);
    there(FLOWS, [A, B, flow("d", "Delta")]);
    expect(now()).toMatchObject({ notKept: [], back: [{ name: "Alpha" }] });
    expect(say().said).toContain("The journey “Alpha”, which you removed here, is back.");
    m.opened(ID);
    m.putAway(ID);
    here([flow("a", "Alpha 2"), B, flow("d", "Delta")]);
    there(FLOWS, null);
    expect(names(now()!.notKept)).toEqual(["Alpha 2"]);
  });

  it("taken back by the other tab: nothing is left to say; and what is said follows what is so", () => {
    here([flow("a", "Alpha 2"), B]);
    there(FLOWS, [A, B]);
    expect(say().state).toBe("not-kept");
    there(FLOWS, [flow("a", "Alpha 2"), flow("b", "Beta 2")]);
    expect(say().state).toBe("changed");
    there(FLOWS, [flow("a", "Alpha 2"), B]);
    expect(now()).toBeNull();
  });

  it("the same content with its keys in another order, as another version of Composer may write it, is no loss", () => {
    here([flow("a", "Alpha 2", { on: { x: 1, y: 2 } }), B]);
    there(FLOWS, [{ on: { y: 2, x: 1 }, steps: [], name: "Alpha 2", id: "a" }, flow("b", "Beta 2")]);
    expect(now()).toMatchObject({ changed: ["journeys"], notKept: [], unsure: [] });
  });

  it("a record it can't make out is changed, and nothing of this page's is called lost", () => {
    here([flow("a", "Alpha 2"), B]);
    there(FLOWS, "{not json");
    expect(now()).toMatchObject({ changed: ["journeys"], notKept: [], unsure: [] });
  });
});

describe("F-1: this page's write came over another's that it had not taken in", () => {
  beforeEach(() => {
    put(FLOWS, [A, B]);
    m.opened(ID);
  });
  /** The other tab writes, this page writes over it, and only then does the browser say what the other wrote. */
  const over = (theirs: Json[], mine: Json[]) => {
    put(FLOWS, theirs);
    here(mine);
    fire("storage", { key: FLOWS, oldValue: null, newValue: JSON.stringify(theirs) });
    vi.advanceTimersByTime(500);
  };

  it("it says so, naming what the other tab had saved, and it can be put away", () => {
    over([flow("a", "Alpha, theirs"), B], [A, flow("b", "Beta, mine")]);
    expect(now()).toMatchObject({ changed: [], notKept: [], overwrote: [{ name: "Alpha, theirs" }] });
    expect(say()).toMatchObject({ state: "overwrote", dismissible: true });
    m.putAway(ID);
    expect(now()).toBeNull();
  });

  it("what this page alone changed is not called the other tab's", () => {
    over([flow("a", "Alpha, theirs"), B], [A, flow("b", "Beta, mine"), flow("c", "Gamma, mine")]);
    expect(names(now()!.overwrote)).toEqual(["Alpha, theirs"]);
  });

  it("the other tab took its change back: nothing was replaced, though the page looked between the two events", () => {
    here([A, flow("b", "Beta, mine")]); // so that what is stored is this page's own
    fire("storage", { key: FLOWS, newValue: JSON.stringify([flow("a", "Alpha, theirs"), flow("b", "Beta, mine")]) });
    vi.advanceTimersByTime(100);
    fire("focus");
    expect(now()).toBeNull();
    fire("storage", { key: FLOWS, newValue: data.get(FLOWS) });
    vi.advanceTimersByTime(2_000);
    expect(now()).toBeNull();
  });

  it("a page that only looks replaced nothing, whatever it is told of", () => {
    fire("storage", { key: FLOWS, newValue: JSON.stringify([flow("a", "Alpha, theirs"), B]) });
    vi.advanceTimersByTime(2_000);
    expect(now()).toBeNull();
  });

  it("an event that comes after this page has read what it tells of: this page built on it, and replaced nothing", () => {
    const theirs = [flow("a", "Alpha, theirs"), B];
    put(FLOWS, theirs);
    m.opened(ID); // read again, before the browser has said anything
    here([flow("a", "Alpha, theirs"), flow("b", "Beta, mine")]);
    fire("storage", { key: FLOWS, newValue: JSON.stringify(theirs) });
    vi.advanceTimersByTime(500);
    expect(now()).toBeNull();
  });
});

describe("F-1: events that come late, one by one", () => {
  it("what this page read, and read past, was not replaced by it", () => {
    put(FLOWS, [A, B]);
    m.opened(ID);
    const first = [flow("a", "Alpha, theirs"), B];
    put(FLOWS, first);
    m.opened(ID);
    put(FLOWS, [flow("a", "Alpha, theirs again"), B]);
    m.opened(ID);
    here([flow("a", "Alpha, theirs again"), flow("b", "Beta, mine")]);
    fire("storage", { key: FLOWS, newValue: JSON.stringify(first) });
    vi.advanceTimersByTime(500);
    expect(now()).toBeNull();
  });
});

describe("F-1: the application's own writes are never another tab's (page-writes.ts)", () => {
  it("journeys and screens as state.tsx stores them, and a write that failed", async () => {
    const own = await import("../../app/page-writes");
    put(FLOWS, [A, B]);
    own.reading(ID);
    put(FLOWS, [flow("a", "Alpha 2"), B]);
    own.wrote(ID, "journeys");
    put(SCREENS, [{ id: "s", name: "Screen", surface: {} }]);
    own.wrote(ID, "screens");
    own.wrote(ID, "screens"); // the store refused the write: what is stored is as it was
    fire("focus");
    expect(now()).toBeNull();
    there(SCREENS, []);
    expect(names(now()!.notKept)).toEqual(["Screen"]);
  });
});

describe("F-1: when it looks", () => {
  beforeEach(() => {
    put(FLOWS, [A, B]);
    m.opened(ID);
  });
  for (const type of ["focus", "pageshow", "visibilitychange", "resume"])
    it(`an event that never came: it looks at ${type}`, () => {
      there(FLOWS, [A, flow("b", "Beta 2")], false);
      expect(now()).toBeNull();
      fire(type);
      expect(now()).toMatchObject({ changed: ["journeys"] });
    });

  it("storage that can't be read now, or could not when the project was opened: nothing is concluded", () => {
    refuses = true;
    m.look();
    expect(now()).toBeNull();
    m.opened(ID);
    refuses = false;
    there(FLOWS, [A, flow("b", "Beta 2")]);
    expect(now()).toBeNull();
  });

  it("the time of opening, another project, and what a page shows are nothing of this project's", () => {
    there(LIST, [{ id: ID, name: "Pilot", lastOpenedAt: 9, updatedAt: 9 }, { id: "other", name: "Other, renamed" }]);
    there("composer.project.flows.other", [flow("x", "X")]);
    there(`composer.experimental.workspace.project.${ID}.library`, { panel: "x" });
    there(`composer.experimental.workspace.project.${ID}.view`, { view: "build" });
    expect(now()).toBeNull();
  });

  it("removed, and renamed, in another tab; neither when this page did it", () => {
    there(LIST, [{ id: ID, name: "Pilot 2" }]);
    expect(now()).toMatchObject({ renamed: "Pilot 2", changed: [] });
    expect(say().said).toBe("Another tab or window changed “Pilot”. It is now called “Pilot 2”.");
    m.renamedHere(ID, "Pilot 2");
    expect(now()).toBeNull();
    there(LIST, []);
    expect(say()).toMatchObject({ state: "removed", dismissible: false });
    put(LIST, [{ id: "other", name: "Other" }]);
    m.opened("other");
    put(LIST, []);
    m.removedHere("other");
    m.look();
    expect(m.externalChange("other")).toBeNull();
  });
});

describe("F-1: a project opened before the workspace's part of the page has loaded", () => {
  it("its compositions are compared with what is stored from then on", async () => {
    vi.resetModules();
    const early = await import("../../app/external-changes");
    put(DRAFTS, drafts({ id: "a", version: 1, name: "Alpha" }));
    early.opened(ID);
    await import("./context");
    there(DRAFTS, drafts({ id: "a", version: 1, name: "Alpha 2" }));
    expect(early.externalChange(ID)).toMatchObject({ changed: ["drafts"], stale: [] });
  });
});

describe("F-1: compositions, which their workspace reads again each time it opens", () => {
  const a = (name: string): Json => ({ id: "a", version: 1, name });
  const b = (name: string): Json => ({ id: "b", version: 1, name });
  const read = () => m.compositionsRead(ID, { drafts: data.get(DRAFTS) ?? null, versions: data.get(VERSIONS) ?? null });
  beforeEach(() => {
    put(DRAFTS, drafts(a("Alpha"), b("Beta")));
    m.opened(ID);
    read();
  });

  it("changed while the workspace is not open: said, and nothing here is out of date", () => {
    there(DRAFTS, drafts(a("Alpha 2"), b("Beta")));
    expect(now()).toMatchObject({ changed: ["drafts"], stale: [] });
    expect(say().guide[0]).toBe("You will see it when you open Compositions.");
    read();
    expect(now()).toBeNull();
  });

  it("this page's edit was not kept, and the workspace reads again: it stays said, as past, until it is put away or made again", () => {
    const left = m.compositionsShown(ID);
    put(DRAFTS, drafts(a("Alpha, mine"), b("Beta")));
    m.wroteHere(ID, "drafts", data.get(DRAFTS)!);
    there(DRAFTS, drafts(a("Alpha"), b("Beta, theirs")));
    expect(now()).toMatchObject({ stale: ["drafts"], notKept: [{ name: "Alpha, mine" }] });
    expect(say().guide[0]).toMatch(/^If this page still shows your version/);
    left();
    read();
    expect(now()).toMatchObject({ changed: [], stale: [], notKept: [{ name: "Alpha, mine" }] });
    expect(say().dismissible).toBe(true);
    expect(say().guide[0]).toMatch(/^This page no longer shows your version/);
    put(DRAFTS, drafts(a("Alpha, mine"), b("Beta, theirs")));
    m.wroteHere(ID, "drafts", data.get(DRAFTS)!);
    expect(now(), "made again here").toBeNull();
  });

  it("finalized here: the draft leaves the drafts, and is not called removed; put back by another tab, it counts for nothing and is not called back", () => {
    put(VERSIONS, versions(a("Alpha")));
    m.wroteHere(ID, "approved", data.get(VERSIONS)!);
    put(DRAFTS, drafts(b("Beta")));
    m.wroteHere(ID, "drafts", data.get(DRAFTS)!);
    expect(now()).toBeNull();
    there(DRAFTS, drafts(a("Alpha, edited"), b("Beta")));
    expect(now()).toMatchObject({ changed: ["drafts"], notKept: [], back: [] });
  });

  it("edited here while another tab finalized it: what is stored of the edit counts for nothing, so it is not kept", () => {
    put(VERSIONS, versions(a("Alpha")));
    put(DRAFTS, drafts(a("Alpha, edited here"), b("Beta")));
    m.wroteHere(ID, "drafts", data.get(DRAFTS)!);
    fire("storage", { key: VERSIONS, newValue: data.get(VERSIONS) });
    vi.advanceTimersByTime(100);
    expect(names(now()!.notKept)).toEqual(["Alpha, edited here"]);
  });

  it("an approval here keeps what another tab approved, and this page has still not read it", () => {
    there(VERSIONS, versions(b("Beta")));
    expect(now()).toMatchObject({ changed: ["approved"] });
    put(VERSIONS, versions(b("Beta"), a("Alpha")));
    m.wroteHere(ID, "approved", data.get(VERSIONS)!);
    m.look();
    expect(now()).toMatchObject({ changed: ["approved"], notKept: [] });
    read();
    expect(now()).toBeNull();
  });
});

describe("F-1: the words promise nothing that is not so", () => {
  const change = (more: Partial<import("../../app/external-changes").ExternalChange>) => ({ removed: false, renamed: null, changed: [], stale: [], notKept: [], back: [], unsure: [], overwrote: [], ...more }) as import("../../app/external-changes").ExternalChange;
  const one = (name: string, kind = "journeys") => ({ kind, id: name, name }) as import("../../app/external-changes").Named;
  const ALL = [
    change({ changed: ["journeys"], stale: ["journeys"] }),
    change({ changed: ["drafts", "approved"], stale: [] }),
    change({ changed: ["screens"], stale: ["screens"], notKept: [one("S", "screens")] }),
    change({ notKept: [one("S", "screens")] }),
    change({ overwrote: [one("T")] }),
    change({ removed: true }),
    change({ renamed: "New" }),
    change({ changed: ["journeys"], stale: ["journeys"], back: [one("R")], unsure: [one("U")] }),
  ];
  it("never that an overwrite is prevented, undone, merged or saved for the designer, and never a loss that was not found", () => {
    for (const c of ALL)
      for (const project of ["Pilot", null]) {
        const w = words(c, project);
        const all = [w.said, ...w.guide].join(" ");
        expect(all).not.toMatch(/protect|prevent|restore|recover|merge|undo|safe\b|always|never/i);
        expect(/Not kept/.test(all), all).toBe(c.notKept.length + c.overwrote.length > 0);
        expect(w.guide.length).toBeGreaterThan(0);
      }
  });
  it("wherever a reload is asked for and something may be only here, it is said before it", () => {
    for (const c of ALL.filter((c) => c.stale.length > 0)) {
      const all = words(c, "Pilot").guide.join(" ");
      expect(all.search(/[Cc]opy/)).toBeGreaterThanOrEqual(0);
      expect(all.search(/[Cc]opy/)).toBeLessThan(all.search(/then reload this page|Then reload this page/));
    }
  });
  it("names four, and counts the rest", () => {
    expect(words(change({ changed: ["journeys"], stale: ["journeys"], notKept: ["1", "2", "3", "4", "5", "6"].map((n) => one(n)) }), "Pilot").said).toContain("the journey “1”, the journey “2”, the journey “3”, the journey “4” and 2 more, as you saved them here.");
  });
});
