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
  /** S-1: once a write has been accepted, every read throws (the read-back fails, the write stands). */
  readsThrowAfterWrite = false;
  /** S-1: another writer, acting just after this write is accepted and before it is read back. */
  afterWrite: ((map: Map<string, string>) => void) | null = null;
  writes = 0;
  removals = 0;
  getItem(k: string): string | null {
    if (this.readsThrowAfterWrite && this.writes > 0) throw new DOMException("The operation failed for an unknown transient reason.", "UnknownError");
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  setItem(k: string, v: string): void {
    if (this.full) throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    this.writes++;
    if (this.lose) return;
    this.map.set(k, String(v));
    const other = this.afterWrite;
    this.afterWrite = null;
    other?.(this.map);
  }
  removeItem(k: string): void {
    this.removals++;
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

  it("a write that is accepted but not kept: reported as unconfirmed, not as listed (S-1: formerly not-listed)", () => {
    store.lose = true;
    const r = addProjectEntry(project("p-new"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("commit-unconfirmed");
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

/**
 * S-1 (a6-1-review/REVIEW.md, section 6 and finding S-1; probe R3 cases 8, 9b and 9d): once the store has accepted the
 * write, a read-back that throws or differs cannot tell whether the project is listed. The result says the commit could
 * not be confirmed; it does not say the project is absent. Nothing is written again, retried, rolled back or removed.
 */
describe("A6.1 S-1: a write the read-back cannot confirm is reported as unconfirmed, never as absent", () => {
  const entries = () => (JSON.parse(store.map.get(KEY) ?? "[]") as Array<{ id: string }>).map((p) => p.id);
  const unconfirmed = (r: ReturnType<typeof addProjectEntry>) => {
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.code).toBe("commit-unconfirmed");
    // The reason says what is known: written, not confirmed, possibly listed. It does not assert absence.
    expect(r.reason).toMatch(/could not be confirmed/);
    expect(r.reason).toMatch(/may (already )?be listed/);
    expect(r.reason).not.toMatch(/\bnot listed\b|\bis absent\b|\bwas not (added|listed|written)\b/);
    // Exactly one write, and nothing taken back.
    expect(store.writes).toBe(1);
    expect(store.removals).toBe(0);
  };

  it("the write is accepted and the read-back throws: unconfirmed, and the project is in fact listed", () => {
    store.map.set(KEY, JSON.stringify([project("p-1", "One")]));
    store.readsThrowAfterWrite = true;
    const r = addProjectEntry(project("p-new"));
    unconfirmed(r);
    if (!r.ok) expect(r.reason).toMatch(/could not be read back/);
    store.readsThrowAfterWrite = false;
    expect(entries()).toEqual(["p-new", "p-1"]);
  });

  it("the read-back differs because another writer added a project after this write: unconfirmed, and the project is listed", () => {
    store.map.set(KEY, JSON.stringify([project("p-1", "One")]));
    store.afterWrite = (map) => map.set(KEY, JSON.stringify([project("p-other", "Other tab"), ...JSON.parse(map.get(KEY)!)]));
    const r = addProjectEntry(project("p-new"));
    unconfirmed(r);
    expect(entries()).toEqual(["p-other", "p-new", "p-1"]);
    expect(listProjects().map((p) => p.id)).toContain("p-new");
  });

  it("the read-back differs because another writer overwrote the list from an older copy: unconfirmed, and the project is not listed", () => {
    store.map.set(KEY, JSON.stringify([project("p-1", "One")]));
    store.afterWrite = (map) => map.set(KEY, JSON.stringify([project("p-other", "Other tab"), project("p-1", "One")]));
    const r = addProjectEntry(project("p-new"));
    unconfirmed(r);
    expect(entries()).toEqual(["p-other", "p-1"]);
  });

  it("the store returns the same list in different bytes: unconfirmed, and the project is listed", () => {
    store.afterWrite = (map) => map.set(KEY, JSON.stringify(JSON.parse(map.get(KEY)!), null, 1));
    const r = addProjectEntry(project("p-new"));
    unconfirmed(r);
    expect(entries()).toEqual(["p-new"]);
  });

  it("the codes keep their meaning: ok is a write read back as written; the definite failures write nothing", () => {
    expect(addProjectEntry(project("p-a")).ok).toBe(true);
    expect(store.writes).toBe(1);
    const dup = addProjectEntry(project("p-a"));
    if (!dup.ok) expect(dup.code).toBe("duplicate");
    store.full = true;
    const full = addProjectEntry(project("p-b"));
    if (!full.ok) expect(full.code).toBe("not-written");
    expect(store.writes).toBe(1);
    expect(entries()).toEqual(["p-a"]);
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
