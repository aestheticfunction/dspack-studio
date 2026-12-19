/**
 * A6.3b (A6.3b.md; A6.3-ARCHITECTURE.md sections 5, 6, 9.2 and 10, as qualified by A6.3-D1 to D5 and D14): restoring a
 * copy, the sweep, Finish restoring and Remove what was copied, against a store double that fails on demand and a lock
 * double. Written before the implementation, against the declared interface (failing first).
 *
 * Rows: R5 (unit), R8, R14, R15, R16, R18, N2, N3, N6, N8, N9, N10, N11, N12, N13, N15, N16, N26, N27; RD-1, RD-2, RD-3,
 * RD-7, RD-8; X1 to X19 where a unit can reach them.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { addProjectEntry, type AddProjectResult } from "../../app/project-registry";
import { saveVocab, loadVocab, type StoredProject } from "../../app/projects";
import { saveFlows, loadFlows } from "../../app/flows";
import { saveBlockProvenance, loadBlockProvenance } from "../../app/block-provenance";
import { scopedStore } from "../workspace/context";
import { readRecord, restoreKeys, type RestoreJournal } from "../workspace/storage";
import { receivingEnv } from "./env";
import type { Locks } from "./locks";
import { REGISTRY_LOCK, restoreLock } from "./locks";
import { planRestore } from "./plan";
import { finishRestoring, removeCopied, restoreCopy, sweepRestores, type RestoreDeps, type RestoreOutcome } from "./restore";
import { clone, fileWith, readJson, textOf, type Json } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const REGISTRY = "composer.projects.v1";
const NS = "composer.experimental.workspace.";
const SECTION: Record<"astryx" | "shadcn", Json> = { astryx: readJson("./fixtures/astryx.compositions-section.json"), shadcn: readJson("./fixtures/shadcn.compositions-section.json") };
const copyOf = (reference: "astryx" | "shadcn" = "shadcn", extra: Json = {}) => textOf({ ...fileWith(reference, clone(SECTION[reference])), ...extra });
const noSection = (reference: "astryx" | "shadcn" = "shadcn") => textOf(fileWith(reference, undefined));

/* ------------------------------------------------------------------ the store double */

class Base {
  data = new Map<string, string>();
  log: string[] = [];
  /** An error name to throw on setItem for this key, or null. */
  failSet: (key: string) => string | null = () => null;
  failRemove: (key: string) => boolean = () => false;
  failGet: (key: string) => boolean = () => false;
  /** What the store keeps of a write (to model a write that does not read back). */
  keep: (key: string, value: string) => string = (_k, v) => v;
  afterSet: (key: string) => void = () => {};
  getItem(k: string): string | null {
    if (this.failGet(k)) throw new DOMException("refused", "UnknownError");
    return this.data.has(k) ? this.data.get(k)! : null;
  }
  setItem(k: string, v: string): void {
    const e = this.failSet(k);
    if (e) throw new DOMException("refused", e);
    this.log.push(`set ${k}`);
    this.data.set(k, this.keep(k, String(v)));
    this.afterSet(k);
  }
  removeItem(k: string): void {
    if (this.failRemove(k)) throw new DOMException("refused", "UnknownError");
    this.log.push(`remove ${k}`);
    this.data.delete(k);
  }
  key(i: number): string | null {
    return [...this.data.keys()][i] ?? null;
  }
  get length(): number {
    return this.data.size;
  }
  snapshot(): Map<string, string> {
    return new Map(this.data);
  }
}

/* ------------------------------------------------------------------ the lock double */

class FakeLocks implements Locks {
  held = new Set<string>();
  log: string[] = [];
  async ifAvailable<T>(name: string, work: () => Promise<T>) {
    this.log.push(`try ${name}`);
    if (this.held.has(name)) return { granted: false as const };
    this.held.add(name);
    try {
      return { granted: true as const, value: await work() };
    } finally {
      this.held.delete(name);
    }
  }
  async exclusive<T>(name: string, work: () => Promise<T>) {
    this.log.push(`wait ${name}`);
    while (this.held.has(name)) await new Promise((r) => setTimeout(r, 1));
    this.held.add(name);
    try {
      return await work();
    } finally {
      this.held.delete(name);
    }
  }
}

let base: Base;
let locks: FakeLocks;
let ids: number;
beforeEach(() => {
  base = new Base();
  locks = new FakeLocks();
  ids = 0;
  (globalThis as { window?: unknown }).window = { localStorage: base };
});
afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

const sha256 = async (text: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const deps = (over: Partial<RestoreDeps> = {}): RestoreDeps => ({
  base,
  locks,
  plan: receivingEnv(),
  now: () => new Date("2026-12-18T12:00:00.000Z"),
  newId: () => `restored-${++ids}`,
  wait: async () => {},
  add: addProjectEntry,
  provenance: async (raw) => (raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}),
  digest: sha256,
  ...over,
});

const listed = (): StoredProject[] => JSON.parse(base.getItem(REGISTRY) ?? "[]");
const keysOf = (id: string) => [...base.data.keys()].filter((k) => k.endsWith(`.${id}`) || k.includes(`.project.${id}.`));
const journalKey = (id: string) => `${NS}project.${id}.restoring`;
const journalOf = (id: string): RestoreJournal => JSON.parse(base.data.get(journalKey(id))!).data;
const existing = (id = "keep-me"): StoredProject => ({ id, name: "Kept", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 });
function seedExisting() {
  base.data.set(REGISTRY, JSON.stringify([existing()]));
  base.data.set("composer.project.examples.keep-me", "[]");
  base.data.set(`${NS}project.keep-me.drafts`, JSON.stringify({ schema: "composer.experimental.workspace/drafts", version: 1, data: { drafts: [] } }));
}
const ok = (o: RestoreOutcome) => {
  if (o.kind !== "restored") throw new Error(`not restored: ${JSON.stringify(o)}`);
  return o;
};

/* ------------------------------------------------------------------ a restore that succeeds */

describe("A6.3b: a restore that succeeds (R1/R2 in unit form, N16, N26, N27, R5)", () => {
  for (const reference of ["astryx", "shadcn"] as const) {
    it(`${reference}: listed once, bound, every record written and read back, nothing outside the new id`, async () => {
      seedExisting();
      const before = base.snapshot();
      const text = copyOf(reference);
      const plan = await planRestore(text, receivingEnv());
      if (!plan.ok) throw new Error(plan.error);
      const o = ok(await restoreCopy(text, deps()));
      expect(o.id).toBe("restored-1");
      const entry = listed().find((p) => p.id === o.id)!;
      expect(entry.source).toEqual({ kind: "imported", compositions: { reference } });
      expect([entry.name, entry.description]).toEqual([plan.project.name, plan.project.description]);
      expect(listed().filter((p) => p.id === o.id)).toHaveLength(1);
      // Nothing outside the new id's keys and the one registry entry changed; the existing project is untouched.
      for (const [k, v] of before) if (k !== REGISTRY) expect(base.data.get(k), k).toBe(v);
      expect(listed().find((p) => p.id === "keep-me")).toEqual(existing());
      const added = [...base.data.keys()].filter((k) => !before.has(k));
      const own = restoreKeys(o.id);
      expect(added.every((k) => [...own.plain, ...own.records].includes(k)), added.join(", ")).toBe(true);
      // R5: no approval, authorization or authority state.
      expect([...base.data.keys()].filter((k) => /approvals|authorization|authority/.test(k) && k.includes(o.id))).toEqual([]);
      // The journal is gone; the restore record stays.
      expect(base.data.has(journalKey(o.id))).toBe(false);
      const store = scopedStore(base, { kind: "project", id: o.id, name: "", referenceId: reference })!;
      const record = readRecord("restore", store);
      expect(record.status).toBe("ok");
      expect(record.value).toEqual(o.record);
      expect([o.record.section, o.record.reference, o.record.refused]).toEqual(["restored", reference, []]);
      expect(o.record.compositions).toEqual(plan.report.compositions);
      expect(o.record.release).toEqual({ packagedVersion: plan.report.release!.packagedVersion, upstreamVersion: plan.report.release!.upstreamVersion, dspackFormat: plan.report.release!.dspackFormat });
      expect(o.record.base).toEqual({ file: plan.report.release!.copy.baseSha256, here: plan.report.release!.here.baseSha256, previous: plan.report.release!.copy.previousBases, incomplete: plan.report.release!.copy.previousBasesIncomplete });
      // The four records, as planned; every conversion names the new project (N27).
      expect(readRecord("promotions", store).value.promoted).toEqual(plan.records.promotions);
      expect(readRecord("versions", store).value).toEqual({ approved: plan.records.versions, retired: [] });
      expect(readRecord("drafts", store).value.drafts).toEqual(plan.records.drafts);
      const conversions = readRecord("conversions", store);
      expect(conversions.status).toBe("ok");
      expect(conversions.value.converted.map((c) => c.project)).toEqual(plan.records.conversions.map(() => o.id));
      const counts = o.record.counts;
      expect([counts.compositions, counts.finalized + counts.drafts, counts.promoted, counts.converted]).toEqual([plan.report.compositions.length, plan.report.compositions.flatMap((c) => c.versions).length, plan.records.promotions.length, plan.records.conversions.length]);
      expect([counts.screens, counts.journeys]).toEqual([((plan.project.vocab.contract.examples as unknown[]) ?? []).length, plan.project.flows.length]);
    });
  }

  it("N16: the write order: vocabulary, journeys, promotions, versions, drafts, conversions, the restore record; the registry last", async () => {
    const o = ok(await restoreCopy(copyOf("shadcn"), deps()));
    const sets = base.log.filter((l) => l.startsWith("set ")).map((l) => l.slice(4));
    const at = (k: string) => sets.indexOf(k);
    const r = (kind: string) => `${NS}project.${o.id}.${kind}`;
    const order = [`composer.project.vocab.${o.id}`, `composer.project.flows.${o.id}`, r("promotions"), r("versions"), r("drafts"), r("conversions"), r("restore"), REGISTRY];
    for (const k of order) expect(at(k), k).toBeGreaterThanOrEqual(0);
    expect(order.map(at)).toEqual([...order.map(at)].sort((a, b) => a - b));
    // The journal is written first, as "staging", and marked "staged" before the commit.
    expect(at(journalKey(o.id))).toBeLessThan(at(order[0]!));
    expect(sets.lastIndexOf(journalKey(o.id))).toBeLessThan(at(REGISTRY));
  });

  it("N26: a copy with no compositions restores as an ordinary imported project, unbound, with its promotions record", async () => {
    const o = ok(await restoreCopy(noSection("shadcn"), deps()));
    expect(listed().find((p) => p.id === o.id)!.source).toEqual({ kind: "imported" });
    expect([o.record.section, o.record.reference, o.record.base, o.record.release]).toEqual(["absent", null, null, null]);
    const store = scopedStore(base, { kind: "project", id: o.id, name: "", referenceId: "shadcn" })!;
    expect(readRecord("promotions", store)).toEqual({ status: "ok", value: { promoted: [] } });
  });

  it("N26: a bound, empty section restores composable", async () => {
    const empty = readJson("./fixtures/empty-bound.compositions-section.json");
    const o = ok(await restoreCopy(textOf(fileWith(empty.reference, empty)), deps()));
    expect(listed().find((p) => p.id === o.id)!.source).toEqual({ kind: "imported", compositions: { reference: empty.reference } });
    expect(o.record.counts.compositions).toBe(0);
  });

  it("a refused section restores the screens and journeys, unbound, and records what was refused", async () => {
    const file = fileWith("shadcn", clone(SECTION.shadcn));
    file.compositions.hashForm = "sha256:another/9";
    const o = ok(await restoreCopy(textOf(file), deps()));
    expect(listed().find((p) => p.id === o.id)!.source).toEqual({ kind: "imported" });
    expect(o.record.section).toBe("refused");
    expect(o.record.refused).toEqual([{ scope: "section", code: "hash-form-unknown" }]);
  });

  it("RD-7: the plain keys are byte-identical to what saveVocab, saveFlows and saveBlockProvenance write, and read back through them", async () => {
    const blocks = { "chat.example-1": { block: "guide-steps", version: 1 } };
    const text = copyOf("shadcn", { blockProvenance: blocks });
    const plan = await planRestore(text, receivingEnv());
    if (!plan.ok) throw new Error(plan.error);
    const o = ok(await restoreCopy(text, deps()));
    const mine = base.snapshot();
    const other = new Base();
    (globalThis as { window?: unknown }).window = { localStorage: other };
    expect(saveVocab(o.id, plan.project.vocab)).toBe(true);
    expect(saveFlows(o.id, plan.project.flows)).toBe(true);
    expect(saveBlockProvenance(o.id, blocks)).toBe(true);
    for (const k of [`composer.project.vocab.${o.id}`, `composer.project.flows.${o.id}`, `composer.project.blocks.${o.id}`]) expect(mine.get(k), k).toBe(other.data.get(k));
    (globalThis as { window?: unknown }).window = { localStorage: base };
    expect(loadVocab(o.id)).toEqual(plan.project.vocab);
    expect(loadFlows(o.id)).toEqual(plan.project.flows);
    expect(loadBlockProvenance(o.id)).toEqual(blocks);
    expect(o.record.counts.blockRecords).toBe(1);
  });

  it("R8, X19: the same copy restored twice makes two projects with separate ids and scopes", async () => {
    const a = ok(await restoreCopy(copyOf("astryx"), deps()));
    const b = ok(await restoreCopy(copyOf("astryx"), deps()));
    expect(a.id).not.toBe(b.id);
    expect(listed().map((p) => p.id).sort()).toEqual([a.id, b.id].sort());
    expect(keysOf(a.id).some((k) => keysOf(b.id).includes(k))).toBe(false);
  });

  it("D2: the restore holds its own lock throughout, and the registry lock only around the commit", async () => {
    const seen: string[] = [];
    base.afterSet = (k) => seen.push(`${k} ${[...locks.held].sort().join("+")}`);
    const o = ok(await restoreCopy(copyOf("shadcn"), deps()));
    for (const line of seen.filter((l) => !l.startsWith(REGISTRY))) expect(line).toContain(restoreLock(o.id));
    expect(seen.find((l) => l.startsWith(REGISTRY))).toContain(REGISTRY_LOCK);
    expect(seen.filter((l) => !l.startsWith(REGISTRY)).every((l) => !l.includes(`${REGISTRY_LOCK}`) || l.startsWith(REGISTRY))).toBe(true);
  });

  it("N9, X16: a journal that cannot be removed after success does not change the outcome", async () => {
    base.failRemove = (k) => k.endsWith(".restoring");
    const o = ok(await restoreCopy(copyOf("shadcn"), deps()));
    expect(listed().some((p) => p.id === o.id)).toBe(true);
    expect(base.data.has(journalKey(o.id))).toBe(true);
    // The next sweep removes it: the id is listed, so only the journal goes.
    base.failRemove = () => false;
    const before = keysOf(o.id).filter((k) => !k.endsWith(".restoring"));
    expect(await sweepRestores(deps())).toEqual([]);
    expect(base.data.has(journalKey(o.id))).toBe(false);
    expect(keysOf(o.id).sort()).toEqual(before.sort());
  });
});

/* ------------------------------------------------------------------ nothing is written */

describe("A6.3b: a restore that does not start writes nothing (X1, X2, X3, RD-2)", () => {
  const untouched = async (o: RestoreOutcome, expected: Partial<RestoreOutcome>, before: Map<string, string>) => {
    expect(o).toMatchObject(expected);
    expect(base.snapshot()).toEqual(before);
  };

  it("X1: a file that is not a project copy", async () => {
    seedExisting();
    const before = base.snapshot();
    await untouched(await restoreCopy("{not json", deps()), { kind: "refused-file" }, before);
    await untouched(await restoreCopy(JSON.stringify({ composerProjectExport: "9.9" }), deps()), { kind: "refused-file" }, before);
  });

  it("RD-2: without Web Locks no restore starts", async () => {
    seedExisting();
    const before = base.snapshot();
    await untouched(await restoreCopy(copyOf(), deps({ locks: null })), { kind: "not-restored", reason: "no-locks", leftover: false }, before);
  });

  it("X2: storage that does not answer", async () => {
    seedExisting();
    const before = base.snapshot();
    base.failGet = () => true;
    await untouched(await restoreCopy(copyOf(), deps()), { kind: "not-restored", reason: "storage", leftover: false }, before);
  });

  it("X3: a project list that cannot be read", async () => {
    base.data.set(REGISTRY, "{not json");
    const before = base.snapshot();
    await untouched(await restoreCopy(copyOf(), deps()), { kind: "not-restored", reason: "registry-unreadable", leftover: false }, before);
    base.data.set(REGISTRY, JSON.stringify({ not: "a list" }));
    await untouched(await restoreCopy(copyOf(), deps()), { kind: "not-restored", reason: "registry-unreadable", leftover: false }, base.snapshot());
  });

  it("a minted id that is already listed, or holds a key, is never used", async () => {
    base.data.set(REGISTRY, JSON.stringify([{ ...existing("restored-1") }]));
    base.data.set("composer.project.vocab.restored-2", "{}");
    const o = ok(await restoreCopy(copyOf(), deps()));
    expect(o.id).toBe("restored-3");
    expect(base.data.get("composer.project.vocab.restored-2")).toBe("{}");
  });
});

/* ------------------------------------------------------------------ a stage fails */

const STAGES = (id: string) => [
  ["the journal", `${NS}project.${id}.restoring`, 1],
  ["the vocabulary", `composer.project.vocab.${id}`, 1],
  ["the journeys", `composer.project.flows.${id}`, 1],
  ["the block provenance", `composer.project.blocks.${id}`, 1],
  ["the promotions record", `${NS}project.${id}.promotions`, 1],
  ["the versions record", `${NS}project.${id}.versions`, 1],
  ["the drafts record", `${NS}project.${id}.drafts`, 1],
  ["the conversions record", `${NS}project.${id}.conversions`, 1],
  ["the restore record", `${NS}project.${id}.restore`, 1],
  ["the journal marked staged", `${NS}project.${id}.restoring`, 2],
] as const;

describe("A6.3b: a write that fails at any stage lists nothing and leaves no key of the new id (R14, R15, X4 to X6, N14 in unit form)", () => {
  for (const [errorName, reason] of [["QuotaExceededError", "quota"], ["UnknownError", "write"]] as const) {
    for (const [what, key, nth] of STAGES("restored-1")) {
      it(`${errorName} at ${what}: not restored (${reason}), clean`, async () => {
        seedExisting();
        const before = base.snapshot();
        let count = 0;
        base.failSet = (k) => (k === key && ++count === nth ? errorName : null);
        const o = await restoreCopy(copyOf("shadcn", { blockProvenance: { "chat.example-1": { block: "guide-steps", version: 1 } } }), deps());
        expect(o).toEqual({ kind: "not-restored", name: "shadcn pilot copy", reason, leftover: false });
        expect(base.snapshot()).toEqual(before);
      });
    }
  }

  it("X9: the registry write is refused for lack of space, and the registry then reads without the id: clean", async () => {
    seedExisting();
    const before = base.snapshot();
    base.failSet = (k) => (k === REGISTRY ? "QuotaExceededError" : null);
    expect(await restoreCopy(copyOf(), deps())).toEqual({ kind: "not-restored", name: "shadcn pilot copy", reason: "quota", leftover: false });
    expect(base.snapshot()).toEqual(before);
  });

  it("X9: refused for another reason", async () => {
    seedExisting();
    const before = base.snapshot();
    base.failSet = (k) => (k === REGISTRY ? "UnknownError" : null);
    expect(await restoreCopy(copyOf(), deps())).toMatchObject({ kind: "not-restored", reason: "write", leftover: false });
    expect(base.snapshot()).toEqual(before);
  });

  it("R18: a write that does not read back as written fails the restore, clean", async () => {
    seedExisting();
    const before = base.snapshot();
    base.keep = (k, v) => (k.endsWith(".versions") ? v.replace('"retired":[]', '"retired":["x@1"]') : v);
    expect(await restoreCopy(copyOf(), deps())).toMatchObject({ kind: "not-restored", reason: "write", leftover: false });
    expect(base.snapshot()).toEqual(before);
  });

  it("N15: the block provenance is awaited, and its failure fails the restore", async () => {
    seedExisting();
    const before = base.snapshot();
    const o = await restoreCopy(copyOf("shadcn", { blockProvenance: { x: {} } }), deps({ provenance: async () => Promise.reject(new Error("sidecars unavailable")) }));
    expect(o).toMatchObject({ kind: "not-restored", reason: "write", leftover: false });
    expect(base.snapshot()).toEqual(before);
  });

  it("X8: content that vanished before the commit (storage cleared elsewhere) is not restored", async () => {
    seedExisting();
    base.afterSet = (k) => {
      if (k.endsWith(".restoring") && base.data.get(k)!.includes('"staged"')) base.data.delete(`composer.project.vocab.restored-1`);
    };
    const o = await restoreCopy(copyOf(), deps());
    expect(o).toMatchObject({ kind: "not-restored", reason: "changed", leftover: false });
    expect(listed().map((p) => p.id)).toEqual(["keep-me"]);
    expect(keysOf("restored-1")).toEqual([]);
  });

  it("X7, N8: a rollback that cannot remove a key marks the journal, and the next sweep finishes", async () => {
    seedExisting();
    base.failSet = (k) => (k.endsWith(".drafts") && k.includes("restored-1") ? "QuotaExceededError" : null);
    base.failRemove = (k) => k === "composer.project.vocab.restored-1";
    const o = await restoreCopy(copyOf(), deps());
    expect(o).toEqual({ kind: "not-restored", name: "shadcn pilot copy", reason: "quota", leftover: true });
    expect(base.data.has("composer.project.vocab.restored-1")).toBe(true);
    expect(journalOf("restored-1").stage).toBe("rollback-incomplete");
    expect(listed().map((p) => p.id)).toEqual(["keep-me"]);
    base.failSet = () => null;
    base.failRemove = () => false;
    expect(await sweepRestores(deps())).toEqual([]);
    expect(keysOf("restored-1")).toEqual([]);
    expect(base.data.get("composer.project.examples.keep-me")).toBe("[]");
  });
});

/* ------------------------------------------------------------------ the commit */

describe("A6.3b: the commit, re-established by id (D1, RD-1; N2, N3; X10, X11, X15)", () => {
  it("X10, N3: the registry cannot be read after the commit attempt: nothing is deleted, journal 'unconfirmed'", async () => {
    seedExisting();
    let committed = false;
    const add = (p: StoredProject) => {
      const r = addProjectEntry(p);
      committed = true;
      return r;
    };
    base.failGet = (k) => committed && k === REGISTRY;
    const o = await restoreCopy(copyOf(), deps({ add }));
    expect(o).toEqual({ kind: "unconfirmed", id: "restored-1", name: "shadcn pilot copy" });
    expect(journalOf("restored-1").stage).toBe("unconfirmed");
    expect(keysOf("restored-1").length).toBeGreaterThan(5);
    base.failGet = () => false;
    expect(listed().some((p) => p.id === "restored-1")).toBe(true);
  });

  for (const answer of ["not-written", "unavailable", "invalid", "unreadable"] as const) {
    it(`an unconfirmed commit never authorizes deletion: add answered ${answer}, registry unreadable afterwards: everything kept`, async () => {
      let after = false;
      const add = (): AddProjectResult => ((after = true), { ok: false, code: answer, reason: "synthetic" });
      base.failGet = (k) => after && k === REGISTRY;
      const o = await restoreCopy(copyOf(), deps({ add }));
      expect(o.kind).toBe("unconfirmed");
      expect(keysOf("restored-1").length).toBeGreaterThan(5);
    });
  }

  it("duplicate, which a new id should never meet, is unconfirmed: nothing is deleted", async () => {
    const o = await restoreCopy(copyOf(), deps({ add: () => ({ ok: false, code: "duplicate", reason: "synthetic" }) }));
    expect(o.kind).toBe("unconfirmed");
    expect(keysOf("restored-1").length).toBeGreaterThan(5);
  });

  for (const answer of ["ok", "commit-unconfirmed"] as const) {
    it(`X11, N2, RD-1: the add answered ${answer}, and another tab's write removed the entry: did not finish, no second add, everything kept`, async () => {
      seedExisting();
      let adds = 0;
      const add = (p: StoredProject): AddProjectResult => {
        adds++;
        const r = addProjectEntry(p);
        base.data.set(REGISTRY, JSON.stringify([existing()]));
        return answer === "ok" ? r : { ok: false, code: "commit-unconfirmed", reason: "synthetic" };
      };
      const o = await restoreCopy(copyOf(), deps({ add }));
      expect(o).toEqual({ kind: "did-not-finish", id: "restored-1", name: "shadcn pilot copy" });
      expect(adds).toBe(1);
      expect(journalOf("restored-1").stage).toBe("staged");
      expect(journalOf("restored-1").keys.length).toBeGreaterThan(5);
      expect(listed().map((p) => p.id)).toEqual(["keep-me"]);
    });
  }

  it("RD-1: listed at first, removed before the settle read: did not finish, no second add", async () => {
    let adds = 0;
    const add = (p: StoredProject) => (adds++, addProjectEntry(p));
    const wait = async () => void base.data.set(REGISTRY, "[]");
    const o = await restoreCopy(copyOf(), deps({ add, wait }));
    expect(o.kind).toBe("did-not-finish");
    expect(adds).toBe(1);
  });

  it("D1: an entry listed with other content is not taken as this restore's: unconfirmed", async () => {
    const add = (p: StoredProject) => {
      const r = addProjectEntry(p);
      const list = JSON.parse(base.data.get(REGISTRY)!);
      list[0].source = { kind: "imported" };
      base.data.set(REGISTRY, JSON.stringify(list));
      return r;
    };
    const o = await restoreCopy(copyOf(), deps({ add }));
    expect(o.kind).toBe("unconfirmed");
    expect(keysOf("restored-1").length).toBeGreaterThan(5);
  });

  it("X15, N13: listed, then storage cleared before the content check: listed, content missing", async () => {
    const wait = async () => {
      for (const k of [...base.data.keys()]) if (k !== REGISTRY) base.data.delete(k);
    };
    const o = await restoreCopy(copyOf(), deps({ wait }));
    expect(o).toEqual({ kind: "content-missing", id: "restored-1", name: "shadcn pilot copy" });
    expect(listed().some((p) => p.id === "restored-1")).toBe(true);
  });
});

/* ------------------------------------------------------------------ the sweep */

async function staged(id = "restored-1", stage: RestoreJournal["stage"] = "staged") {
  // A restore that stopped after staging: run one whose add never lands, then set the stage wanted.
  const o = await restoreCopy(copyOf(), deps({ newId: () => id, add: (): AddProjectResult => ({ ok: true, project: existing(id) }) }));
  expect(o.kind).toBe("did-not-finish");
  const j = JSON.parse(base.data.get(journalKey(id))!);
  j.data.stage = stage;
  base.data.set(journalKey(id), JSON.stringify(j));
}

describe("A6.3b: the sweep (R16, N6, N11, N12; D3)", () => {
  it("a journal before 'staged', id not listed, lock free: its content and journal are removed, under the held lock", async () => {
    seedExisting();
    await staged("restored-1", "staging");
    const holding: boolean[] = [];
    const remove = base.removeItem.bind(base);
    base.removeItem = (k: string) => (holding.push(locks.held.has(restoreLock("restored-1"))), remove(k));
    expect(await sweepRestores(deps())).toEqual([]);
    expect(keysOf("restored-1")).toEqual([]);
    expect(holding.length).toBeGreaterThan(0);
    expect(holding.every(Boolean)).toBe(true);
    expect(base.data.get("composer.project.examples.keep-me")).toBe("[]");
  });

  it("N6: a live restore in another tab (its lock held) is never touched, however old its journal", async () => {
    await staged("restored-1", "staging");
    const j = JSON.parse(base.data.get(journalKey("restored-1"))!);
    j.data.startedAt = "2001-01-01T00:00:00.000Z";
    base.data.set(journalKey("restored-1"), JSON.stringify(j));
    const before = base.snapshot();
    locks.held.add(restoreLock("restored-1"));
    expect(await sweepRestores(deps())).toEqual([]);
    expect(base.snapshot()).toEqual(before);
  });

  it("'staged' and not listed: preserved, and offered as a restore that did not finish", async () => {
    await staged();
    const before = base.snapshot();
    expect(await sweepRestores(deps())).toEqual([{ kind: "did-not-finish", id: "restored-1", name: "shadcn pilot copy", actions: true }]);
    expect(base.snapshot()).toEqual(before);
  });

  it("N3: 'unconfirmed', and the registry now reads without the id: offered as did not finish; nothing removed", async () => {
    await staged("restored-1", "unconfirmed");
    const before = base.snapshot();
    expect(await sweepRestores(deps())).toEqual([{ kind: "did-not-finish", id: "restored-1", name: "shadcn pilot copy", actions: true }]);
    expect(base.snapshot()).toEqual(before);
  });

  it("a journal whose id is listed: only the journal is removed", async () => {
    await staged();
    const list = [existing("restored-1")];
    base.data.set(REGISTRY, JSON.stringify(list));
    const content = keysOf("restored-1").filter((k) => !k.endsWith(".restoring")).sort();
    expect(await sweepRestores(deps())).toEqual([]);
    expect(base.data.has(journalKey("restored-1"))).toBe(false);
    expect(keysOf("restored-1").sort()).toEqual(content);
  });

  it("an unreadable journal is preserved and shown, removable only when the registry is readable and does not list it", async () => {
    await staged();
    base.data.set(journalKey("restored-1"), "{cut in hal");
    const before = base.snapshot();
    expect(await sweepRestores(deps())).toEqual([{ kind: "unreadable-journal", id: "restored-1", removable: true }]);
    expect(base.snapshot()).toEqual(before);
  });

  it("an unreadable registry: nothing is classified and nothing removed", async () => {
    await staged("restored-1", "staging");
    base.data.set(REGISTRY, "{nope");
    const before = base.snapshot();
    expect(await sweepRestores(deps())).toEqual([{ kind: "registry-unreadable" }]);
    expect(base.snapshot()).toEqual(before);
  });

  it("N12: without Web Locks nothing is removed, and no recovery action is offered", async () => {
    await staged("restored-1", "staging");
    await staged("restored-2", "staged");
    const before = base.snapshot();
    const rows = await sweepRestores(deps({ locks: null }));
    expect(base.snapshot()).toEqual(before);
    expect(rows).toContainEqual({ kind: "did-not-finish", id: "restored-2", name: "shadcn pilot copy", actions: false });
    expect(rows.every((r) => !("actions" in r) || r.actions === false)).toBe(true);
  });

  it("N11: ids abc and abc-2: cleaning abc never touches abc-2", async () => {
    await staged("abc", "staging");
    await staged("abc-2", "staged");
    const theirs = keysOf("abc-2").sort();
    expect(theirs.length).toBeGreaterThan(5);
    await sweepRestores(deps());
    expect(keysOf("abc")).toEqual([]);
    expect(keysOf("abc-2").sort()).toEqual(theirs);
  });

  it("N11: content with no journal is never removed; a vocabulary and a restore record, not listed, are offered back", async () => {
    await staged();
    base.data.delete(journalKey("restored-1"));
    const before = base.snapshot();
    expect(await sweepRestores(deps())).toEqual([{ kind: "orphan", id: "restored-1", name: "shadcn pilot copy" }]);
    expect(base.snapshot()).toEqual(before);
    // What the default build's Remove leaves (a restore record, no vocabulary) is never offered.
    base.data.delete("composer.project.vocab.restored-1");
    expect(await sweepRestores(deps())).toEqual([]);
  });

  it("X15 after a reload: a listed entry with the binding member and no vocabulary is shown", async () => {
    base.data.set(REGISTRY, JSON.stringify([{ ...existing("restored-9"), name: "Gone", source: { kind: "imported", compositions: { reference: "shadcn" } } }, existing()]));
    expect(await sweepRestores(deps())).toEqual([{ kind: "content-missing", id: "restored-9", name: "Gone" }]);
  });
});

/* ------------------------------------------------------------------ recovery */

describe("A6.3b: Finish restoring (D4, N10)", () => {
  it("lists the project with all its content, bound, and removes the journal", async () => {
    await staged();
    const content = keysOf("restored-1").filter((k) => !k.endsWith(".restoring")).sort();
    const o = await finishRestoring("restored-1", deps());
    expect(o).toEqual({ kind: "restored", id: "restored-1", name: "shadcn pilot copy" });
    const entry = listed().find((p) => p.id === "restored-1")!;
    expect(entry.source).toEqual({ kind: "imported", compositions: { reference: "shadcn" } });
    expect(entry.description).toBe("A synthetic project for the A6.2 checkpoint.");
    expect(base.data.has(journalKey("restored-1"))).toBe(false);
    expect(keysOf("restored-1").sort()).toEqual(content);
  });

  it("refuses when a recorded key's text changed since staging, and changes nothing", async () => {
    await staged();
    base.data.set("composer.project.vocab.restored-1", base.data.get("composer.project.vocab.restored-1")!.replace("shadcn", "shadcn "));
    const before = base.snapshot();
    expect(await finishRestoring("restored-1", deps())).toEqual({ kind: "refused", id: "restored-1", why: "content-changed" });
    expect(base.snapshot()).toEqual(before);
  });

  for (const [why, arrange] of [
    ["listed", () => base.data.set(REGISTRY, JSON.stringify([existing("restored-1")]))],
    ["registry-unreadable", () => base.data.set(REGISTRY, "{")],
    ["journal-unreadable", () => base.data.set(journalKey("restored-1"), "{")],
    ["busy", () => locks.held.add(restoreLock("restored-1"))],
  ] as const) {
    it(`refuses (${why}) and changes nothing`, async () => {
      await staged();
      arrange();
      const before = base.snapshot();
      expect(await finishRestoring("restored-1", deps())).toEqual({ kind: "refused", id: "restored-1", why });
      expect(base.snapshot()).toEqual(before);
    });
  }

  it("RD-2: refuses without Web Locks", async () => {
    await staged();
    const before = base.snapshot();
    expect(await finishRestoring("restored-1", deps({ locks: null }))).toEqual({ kind: "refused", id: "restored-1", why: "no-locks" });
    expect(base.snapshot()).toEqual(before);
  });

  it("D1: an add that does not hold is not repeated: did not finish again, everything kept", async () => {
    await staged();
    let adds = 0;
    const add = (p: StoredProject) => (adds++, { ok: true, project: p }) as AddProjectResult;
    expect((await finishRestoring("restored-1", deps({ add }))).kind).toBe("did-not-finish");
    expect(adds).toBe(1);
    expect(journalOf("restored-1").stage).toBe("staged");
  });

  it("an orphan is added back after its content is found in its readers' form", async () => {
    await staged();
    base.data.delete(journalKey("restored-1"));
    const o = await finishRestoring("restored-1", deps());
    expect(o).toEqual({ kind: "restored", id: "restored-1", name: "shadcn pilot copy" });
    expect(listed().find((p) => p.id === "restored-1")!.source).toEqual({ kind: "imported", compositions: { reference: "shadcn" } });
  });
});

describe("A6.3b: Remove what was copied (D4, N10, RD-8)", () => {
  it("removes only that id's keys, the journal last, and writes no project list", async () => {
    seedExisting();
    await staged("abc", "staged");
    await staged("abc-2", "staged");
    const theirs = keysOf("abc-2").sort();
    const registry = base.data.get(REGISTRY);
    base.log = [];
    expect(await removeCopied("abc", deps())).toEqual({ kind: "removed", id: "abc", leftover: false });
    expect(keysOf("abc")).toEqual([]);
    expect(keysOf("abc-2").sort()).toEqual(theirs);
    expect(base.data.get(REGISTRY)).toBe(registry);
    expect(base.log.filter((l) => l.includes(REGISTRY))).toEqual([]);
    const removals = base.log.filter((l) => l.startsWith("remove "));
    expect(removals.at(-1)).toBe(`remove ${journalKey("abc")}`);
    expect(base.data.get("composer.project.examples.keep-me")).toBe("[]");
  });

  for (const [why, arrange] of [
    ["listed", () => base.data.set(REGISTRY, JSON.stringify([existing("restored-1")]))],
    ["registry-unreadable", () => base.data.set(REGISTRY, "{")],
    ["busy", () => locks.held.add(restoreLock("restored-1"))],
  ] as const) {
    it(`refuses (${why}) and changes nothing`, async () => {
      await staged();
      arrange();
      const before = base.snapshot();
      expect(await removeCopied("restored-1", deps())).toEqual({ kind: "refused", id: "restored-1", why });
      expect(base.snapshot()).toEqual(before);
    });
  }

  it("RD-2: refuses without Web Locks", async () => {
    await staged();
    const before = base.snapshot();
    expect(await removeCopied("restored-1", deps({ locks: null }))).toEqual({ kind: "refused", id: "restored-1", why: "no-locks" });
    expect(base.snapshot()).toEqual(before);
  });
});
