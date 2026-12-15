/**
 * A6.1, G3 (docs/repositioning/d1-publication/functional/A6.1.md; A6-ARCHITECTURE.md, W2, section 6.G and M7): a
 * registry write that says truthfully whether the project was listed.
 *
 * `addProjectEntry` adds one project to the project list (`composer.projects.v1`) and reports success only when the
 * entry was written and reads back. It never overwrites a list it cannot read, keeps every existing entry exactly as
 * stored (an entry this build does not understand included), and refuses a duplicate id. Nothing in either build calls
 * it yet: a later increment (A6.3) uses it, after its own authorization. createProject is unchanged, and its silent
 * write is characterized at the end as the behavior A6.1 leaves in place.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addProjectEntry } from "./project-registry";
import { createProject, listProjects, type StoredProject } from "./projects";

const KEY = "composer.projects.v1";

class MemoryStorage {
  map = new Map<string, string>();
  /** Make every write fail as a full store does. */
  full = false;
  /** Accept a write and keep nothing: a write that is lost. */
  lose = false;
  getItem(k: string): string | null {
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  setItem(k: string, v: string): void {
    if (this.full) throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    if (this.lose) return;
    this.map.set(k, String(v));
  }
  removeItem(k: string): void {
    this.map.delete(k);
  }
  get length(): number {
    return this.map.size;
  }
  key(i: number): string | null {
    return [...this.map.keys()][i] ?? null;
  }
}

let store: MemoryStorage;
beforeEach(() => {
  store = new MemoryStorage();
  (globalThis as { window?: unknown }).window = { localStorage: store };
});
afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

const project = (id: string, name = "Restored"): StoredProject => ({ id, name, description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 });

describe("A6.1 G3: addProjectEntry reports whether the project was listed", () => {
  it("an ordinary write: listed, read back, and reported as such", () => {
    const r = addProjectEntry(project("p-new"));
    expect(r).toEqual({ ok: true, project: project("p-new") });
    expect(listProjects().map((p) => p.id)).toEqual(["p-new"]);
  });

  it("keeps every existing entry exactly as stored, one this build does not understand included", () => {
    const existing = [project("p-1", "One"), { id: "p-future", name: "Future", source: { kind: "a-later-kind" }, extra: { kept: true } }, project("p-2", "Two")];
    const raw = JSON.stringify(existing);
    store.map.set(KEY, raw);
    expect(addProjectEntry(project("p-new")).ok).toBe(true);
    const after = JSON.parse(store.map.get(KEY)!) as unknown[];
    expect(after).toHaveLength(4);
    expect(JSON.stringify(after.filter((e) => (e as { id: string }).id !== "p-new"))).toBe(raw);
  });

  it("a full store: reported as not written, and nothing is listed", () => {
    store.map.set(KEY, JSON.stringify([project("p-1", "One")]));
    const before = store.map.get(KEY);
    store.full = true;
    const r = addProjectEntry(project("p-new"));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.code).toBe("not-written");
      expect(r.reason).toMatch(/quota/i);
    }
    expect(store.map.get(KEY)).toBe(before);
    expect(listProjects().map((p) => p.id)).toEqual(["p-1"]);
  });

  it("a write that is accepted but not kept: reported as not listed", () => {
    store.lose = true;
    const r = addProjectEntry(project("p-new"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("not-listed");
    expect(listProjects()).toEqual([]);
  });

  it("storage that cannot be used: reported as unavailable", () => {
    delete (globalThis as { window?: unknown }).window;
    const r = addProjectEntry(project("p-new"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("unavailable");
    (globalThis as { window?: unknown }).window = {
      get localStorage(): Storage {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    };
    const denied = addProjectEntry(project("p-new"));
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.code).toBe("unavailable");
  });

  it("a list it cannot read is never overwritten: not JSON, or not a list", () => {
    for (const raw of ["{not json", JSON.stringify({ projects: [] }), "null"]) {
      store.map.set(KEY, raw);
      const r = addProjectEntry(project("p-new"));
      expect(r.ok, raw).toBe(false);
      if (!r.ok) expect(r.code, raw).toBe("unreadable");
      expect(store.map.get(KEY), raw).toBe(raw);
    }
  });

  it("a list whose reading throws is reported as unavailable, and nothing is written", () => {
    const throwing = new MemoryStorage();
    throwing.getItem = () => {
      throw new DOMException("The operation failed.", "UnknownError");
    };
    (globalThis as { window?: unknown }).window = { localStorage: throwing };
    const r = addProjectEntry(project("p-new"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("unavailable");
    expect(throwing.map.size).toBe(0);
  });

  it("a duplicate id is refused, and the existing entry is unchanged", () => {
    store.map.set(KEY, JSON.stringify([project("p-1", "One")]));
    const before = store.map.get(KEY);
    const r = addProjectEntry(project("p-1", "Another"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("duplicate");
    expect(store.map.get(KEY)).toBe(before);
  });

  it("an entry the list could not hold is refused before anything is written", () => {
    const r = addProjectEntry({ ...project("p-new"), source: { kind: "nowhere" } } as unknown as StoredProject);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("invalid");
    expect(store.map.has(KEY)).toBe(false);
  });
});

describe("A6.1 G3: the module reads the list projects.ts reads", () => {
  it("an entry it adds is listed by projects.ts, and an entry projects.ts lists is a duplicate to it", () => {
    for (const kind of ["reference", "agent", "imported"] as const) {
      const source = kind === "reference" ? { kind, referenceId: "astryx" } : kind === "agent" ? { kind, path: "/repo" } : { kind };
      const r = addProjectEntry({ ...project(`p-${kind}`), source } as StoredProject);
      expect(r.ok, kind).toBe(true);
    }
    expect(listProjects().map((p) => p.id).sort()).toEqual(["p-agent", "p-imported", "p-reference"]);
    const made = createProject({ name: "Made", source: { kind: "reference", referenceId: "shadcn" } });
    const again = addProjectEntry(made);
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.code).toBe("duplicate");
  });
});

describe("A6.1 G3: what A6.1 leaves in place (characterization, not changed)", () => {
  it("createProject still returns a project when its registry write fails (W2): the import path is not moved to addProjectEntry before A6.3", () => {
    store.full = true;
    const made = createProject({ name: "Imported", source: { kind: "reference", referenceId: "shadcn" } });
    expect(made.id).toBeTruthy();
    store.full = false;
    expect(listProjects()).toEqual([]);
  });
});
