/**
 * Targeted independent acceptance review of A6.3b's corrections (pull request 196 at 14d14c3): unit probes. Review-only;
 * not part of the pull request. Copy into apps/composer/experimental/workspace/ at the reviewed commit and run with
 * vitest from apps/composer (REVIEW_OUT=<file> collects the observations). It is the first review's probe file
 * (zz-review-a63b.test.ts at 756311c) with section F's observation rewritten for the corrected behaviour and sections
 * H, I and J added. Sections A to E and G are unchanged and run again as a regression of the first review's checks.
 *
 * A  The commit matrix (A6.3-D1).            B, B2  The sweep matrix and orphans (A6.3-D3).
 * C  Finish restoring and Remove what was copied: integrity, preconditions, scope (A6.3-D4).
 * D  Existing projects and the Sample are byte-preserved.   E  Save a copy's allow-list and D8's inputs.
 * F  RD-5 and Save a copy: a restored project whose promotions record is missing. At 14d14c3: blocked with A6.2's stop,
 *    nothing written, only a file with no compositions offered; that file restored holds nothing to approve.
 * G  An unexpected exception inside a restore (the digest function rejects).
 * H  For every state of the promotions record and of the restore record, of a restored project and of one made here,
 *    Save a copy stops exactly when the real approval cannot know the block information. D8 sees the record's loss.
 * I  restoreCopy with a rejection injected at each awaited dependency in turn, then the sweep the corrected catch runs:
 *    no other project's key changes; what reached "staged" is kept and offered; what is listed is kept; only what never
 *    reached "staged" is removed.
 * J  Exceptions inside Finish restoring and Remove what was copied (not caught by the page at 14d14c3): what each
 *    changes, what the next sweep offers, and whether the same action then succeeds. Storage that throws is answered.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { appendFileSync } from "node:fs";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { REFERENCES } from "../../app/demo-data";
import { addProjectEntry, type AddProjectResult } from "../../app/project-registry";
import type { StoredProject } from "../../app/projects";
import { packagedReferences, receivingEnv } from "../portability/env";
import type { Locks } from "../portability/locks";
import { restoreLock } from "../portability/locks";
import { finishRestoring, removeCopied, restoreCopy, sweepRestores, type RestoreDeps, type RestoreOutcome } from "../portability/restore";
import { inputsOf, prepareCopy, type SaveDeps } from "../portability/save-copy";
import { clone, fileWith, readJson, textOf, type Json } from "../portability/test-world";
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { approveVersion, editDraft, promoteBlockDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { scopedStore } from "./context";
import { bindingFor, checkVersion, governorFor, loadLibrary, promotableBlocks, promotionBlockers } from "./runtime";
import { NAMESPACE, readRecord, type KeyValueStore, type RestoreJournal } from "./storage";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const OUT = process.env.REVIEW_OUT;
const note = (line: string) => {
  if (OUT) appendFileSync(OUT, `${line}\n`);
};

const REGISTRY = "composer.projects.v1";
const SECTION: Record<"astryx" | "shadcn", Json> = { astryx: readJson("../portability/fixtures/astryx.compositions-section.json"), shadcn: readJson("../portability/fixtures/shadcn.compositions-section.json") };
const copyOf = (reference: "astryx" | "shadcn" = "shadcn") => textOf(fileWith(reference, clone(SECTION[reference])));

class Base {
  data = new Map<string, string>();
  failGet: (key: string) => boolean = () => false;
  failRemove: (key: string) => boolean = () => false;
  removed: string[] = [];
  getItem(k: string): string | null {
    if (this.failGet(k)) throw new DOMException("refused", "UnknownError");
    return this.data.has(k) ? this.data.get(k)! : null;
  }
  setItem(k: string, v: string): void {
    this.data.set(k, String(v));
  }
  removeItem(k: string): void {
    if (this.failRemove(k)) throw new DOMException("refused", "UnknownError");
    this.removed.push(k);
    this.data.delete(k);
  }
  key(i: number): string | null {
    return [...this.data.keys()][i] ?? null;
  }
  get length(): number {
    return this.data.size;
  }
}
class FakeLocks implements Locks {
  held = new Set<string>();
  tried: string[] = [];
  async ifAvailable<T>(name: string, work: () => Promise<T>) {
    this.tried.push(name);
    if (this.held.has(name)) return { granted: false as const };
    this.held.add(name);
    try {
      return { granted: true as const, value: await work() };
    } finally {
      this.held.delete(name);
    }
  }
  async exclusive<T>(name: string, work: () => Promise<T>) {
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
  now: () => new Date("2026-12-19T09:00:00.000Z"),
  newId: () => `rev-${++ids}`,
  wait: async () => {},
  add: addProjectEntry,
  provenance: async (raw) => (raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}),
  digest: sha256,
  ...over,
});
const listed = (): StoredProject[] => JSON.parse(base.data.get(REGISTRY) ?? "[]");
const keysOf = (id: string) => [...base.data.keys()].filter((k) => k.endsWith(`.${id}`) || k.includes(`.project.${id}.`)).sort();
const journalKey = (id: string) => `${NAMESPACE}project.${id}.restoring`;
const contentOf = (id: string) => keysOf(id).filter((k) => k !== journalKey(id));
const journalOf = (id: string): RestoreJournal | null => (base.data.has(journalKey(id)) ? JSON.parse(base.data.get(journalKey(id))!).data : null);

/** Existing projects, the Sample's records and neighbours whose ids resemble the restore's. */
function seedWorld() {
  const kept: StoredProject[] = [
    { id: "keep-me", name: "Kept", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 },
    { id: "rev-10", name: "Neighbour", description: "", source: { kind: "imported" }, createdAt: 2, updatedAt: 2, lastOpenedAt: 2 } as StoredProject,
  ];
  base.data.set(REGISTRY, JSON.stringify(kept));
  for (const id of ["keep-me", "rev-10", "rev-1-2", "xrev-1"]) {
    base.data.set(`composer.project.vocab.${id}`, JSON.stringify({ marker: id }));
    base.data.set(`composer.project.flows.${id}`, "[]");
    for (const k of ["promotions", "versions", "drafts", "conversions", "approvals", "authorization", "library"]) base.data.set(`${NAMESPACE}project.${id}.${k}`, `{"neighbour":"${id}","kind":"${k}"}`);
  }
  for (const k of ["versions", "drafts", "approvals", "authorization", "promotions"]) base.data.set(`${NAMESPACE}${k}`, `{"sample":"${k}"}`);
}
const others = (id: string) => new Map([...base.data].filter(([k]) => !(k.endsWith(`.${id}`) || k.includes(`.project.${id}.`)) && k !== REGISTRY));
const otherEntries = (id: string) => JSON.stringify(listed().filter((p) => p.id !== id));

/* ------------------------------------------------------------------ A: the commit matrix */

type AddAnswer = "ok" | "commit-unconfirmed" | "not-written" | "unavailable" | "invalid" | "unreadable" | "duplicate" | "throws";
type After = "listed-same" | "listed-other-content" | "absent" | "unreadable" | "listed-then-absent" | "listed-then-unreadable" | "listed-then-other";
const ADDS: AddAnswer[] = ["ok", "commit-unconfirmed", "not-written", "unavailable", "invalid", "unreadable", "duplicate", "throws"];
const AFTERS: After[] = ["listed-same", "listed-other-content", "absent", "unreadable", "listed-then-absent", "listed-then-unreadable", "listed-then-other"];
const DEFINITE = new Set<AddAnswer>(["not-written", "unavailable", "invalid", "unreadable"]);

describe("A: the registry commit, every add answer against every registry state afterwards (A6.3-D1)", () => {
  for (const answer of ADDS)
    for (const after of AFTERS)
      it(`add answers ${answer}; the registry then reads ${after}`, async () => {
        seedWorld();
        const before = others("rev-1");
        const entriesBefore = otherEntries("rev-1");
        let adds = 0;
        const setList = (mutate: (list: Json[], mine: StoredProject) => Json[] | "unreadable", mine: StoredProject) => {
          const next = mutate(JSON.parse(base.data.get(REGISTRY) ?? "[]"), mine);
          base.data.set(REGISTRY, next === "unreadable" ? "{not a list" : JSON.stringify(next));
        };
        let mine: StoredProject | null = null;
        const add = (project: StoredProject): AddProjectResult => {
          adds++;
          mine = project;
          const first = after.startsWith("listed") ? (after === "listed-other-content" ? "other" : "same") : after;
          setList((list) => (first === "unreadable" ? "unreadable" : first === "absent" ? list : [...list, first === "same" ? project : { ...project, name: "Somebody else’s" }]), project);
          if (answer === "throws") throw new Error("boom");
          if (answer === "ok") return { ok: true, project } as AddProjectResult;
          return { ok: false, code: answer, reason: answer === "not-written" ? "QuotaExceededError" : "x" } as AddProjectResult;
        };
        // The settle wait is where another tab's write lands.
        const wait = async () => {
          if (!mine) return;
          if (after === "listed-then-absent") setList((list) => list.filter((p) => p.id !== mine!.id), mine);
          if (after === "listed-then-unreadable") setList(() => "unreadable", mine);
          if (after === "listed-then-other") setList((list) => list.map((p) => (p.id === mine!.id ? { ...p, source: { kind: "imported" } } : p)), mine);
        };
        const o = await restoreCopy(copyOf(), deps({ add, wait }));
        const content = contentOf("rev-1");
        const journal = journalOf("rev-1");
        const registryNow = base.data.get(REGISTRY)!;
        let readable = true;
        let listedNow = false;
        try {
          const parsed = JSON.parse(registryNow);
          readable = Array.isArray(parsed);
          listedNow = readable && parsed.some((p: Json) => p.id === "rev-1");
        } catch {
          readable = false;
        }
        note(`A | add=${answer} | after=${after} | outcome=${o.kind}${o.kind === "not-restored" ? `:${o.reason}` : ""} | content keys=${content.length} | journal=${journal?.stage ?? "none"} | adds=${adds}`);

        // RD-1: never a second add.
        expect(adds).toBe(1);
        // Restored only when listed with the same content at both reads.
        if (o.kind === "restored") {
          expect(after).toBe("listed-same");
          expect(content.length).toBeGreaterThan(0);
          expect(journal).toBeNull();
        }
        if (after === "listed-same") expect(o.kind).toBe("restored");
        // Content is removed only on a definite refusal with a readable registry that does not list the id.
        const mayDelete = DEFINITE.has(answer) && after === "absent";
        if (mayDelete) {
          expect(o.kind).toBe("not-restored");
          expect(content).toEqual([]);
          expect(journal).toBeNull();
        } else {
          expect(content.length, "everything staged is still there").toBe(7);
          if (o.kind !== "restored") expect(journal, "a journal remains for recovery").not.toBeNull();
        }
        // An unreadable registry, a foreign entry or a duplicate answer: unconfirmed, never "nothing was added".
        if (!readable || after === "listed-other-content" || after === "listed-then-other" || (answer === "duplicate" && after === "absent")) {
          expect(o.kind).toBe("unconfirmed");
          expect(journal?.stage).toBe("unconfirmed");
        }
        if ((after === "absent" && (answer === "ok" || answer === "commit-unconfirmed" || answer === "throws")) || after === "listed-then-absent") {
          expect(o.kind).toBe("did-not-finish");
          expect(journal?.stage).toBe("staged");
          expect(listedNow).toBe(false);
        }
        // Nothing else in the browser changed.
        expect(others("rev-1")).toEqual(before);
        if (readable) expect(otherEntries("rev-1")).toBe(entriesBefore);
        // No approval state is ever written for the new id.
        expect(keysOf("rev-1").filter((k) => /approvals|authorization/.test(k))).toEqual([]);
      });
});

/* ------------------------------------------------------------------ B: the sweep matrix */

async function stagedRestore(stage: RestoreJournal["stage"]): Promise<string> {
  const o = await restoreCopy(copyOf(), deps({ add: () => ({ ok: true }) as AddProjectResult }));
  if (o.kind !== "did-not-finish") throw new Error(JSON.stringify(o));
  const j = journalOf(o.id)!;
  const text = JSON.parse(base.data.get(journalKey(o.id))!);
  text.data = { ...j, stage, keys: stage === "staging" || stage === "rollback-incomplete" ? [] : j.keys };
  base.data.set(journalKey(o.id), JSON.stringify(text));
  return o.id;
}

describe("B: the sweep removes only inside the held lock, only what never reached staged, with a readable registry (A6.3-D3)", () => {
  const STAGES: RestoreJournal["stage"][] = ["staging", "staged", "unconfirmed", "rollback-incomplete"];
  for (const stage of STAGES)
    for (const isListed of [false, true])
      for (const lock of ["free", "held", "none"] as const)
        for (const registry of ["readable", "unreadable"] as const)
          it(`${stage}; ${isListed ? "listed" : "not listed"}; lock ${lock}; registry ${registry}`, async () => {
            seedWorld();
            const id = await stagedRestore(stage);
            if (isListed) base.data.set(REGISTRY, JSON.stringify([...listed(), { id, name: "x", description: "", source: { kind: "imported", compositions: { reference: "shadcn" } }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]));
            if (registry === "unreadable") base.data.set(REGISTRY, "{nope");
            const before = others(id);
            const contentBefore = contentOf(id);
            if (lock === "held") locks.held.add(restoreLock(id));
            base.removed = [];
            const rows = await sweepRestores(deps(lock === "none" ? { locks: null } : {}));
            const contentAfter = contentOf(id);
            const journal = journalOf(id);
            note(`B | stage=${stage} | listed=${isListed} | lock=${lock} | registry=${registry} | rows=${rows.map((r) => r.kind).join(",") || "none"} | content ${contentBefore.length}->${contentAfter.length} | journal=${journal?.stage ?? "removed"}`);

            const mayRemoveContent = (stage === "staging" || stage === "rollback-incomplete") && !isListed && lock === "free" && registry === "readable";
            if (mayRemoveContent) {
              expect(contentAfter).toEqual([]);
              expect(journal).toBeNull();
            } else {
              expect(contentAfter, "content preserved").toEqual(contentBefore);
            }
            const mayRemoveJournalOnly = isListed && lock === "free" && registry === "readable";
            if (!mayRemoveContent && !mayRemoveJournalOnly) expect(journal, "journal preserved").not.toBeNull();
            if (mayRemoveJournalOnly) expect(journal).toBeNull();
            // Whatever was removed is the id's own.
            expect(base.removed.every((k) => k.endsWith(`.${id}`) || k.includes(`.project.${id}.`))).toBe(true);
            expect(others(id)).toEqual(before);
            // A row is offered exactly for a preserved, unlisted restore whose lock this look held (or with no locks at all).
            const offered = rows.some((r) => "id" in r && r.id === id);
            if (registry === "unreadable") expect(rows.map((r) => r.kind)).toEqual(["registry-unreadable"]);
            else if (!isListed && (stage === "staged" || stage === "unconfirmed") && lock !== "held") expect(offered).toBe(true);
            else if (lock === "held") expect(offered, "a held lock: left alone, and no row on this look").toBe(false);
          });

  it("an unreadable journal is preserved with its content, and is never finished", async () => {
    seedWorld();
    const id = await stagedRestore("staged");
    base.data.set(journalKey(id), "{broken");
    const contentBefore = contentOf(id);
    const rows = await sweepRestores(deps());
    expect(rows.map((r) => r.kind)).toEqual(["unreadable-journal"]);
    expect(contentOf(id)).toEqual(contentBefore);
    expect(base.data.get(journalKey(id))).toBe("{broken");
    const f = await finishRestoring(id, deps());
    expect(f).toMatchObject({ kind: "refused", why: "journal-unreadable" });
    expect(listed().some((p) => p.id === id)).toBe(false);
    note(`B | unreadable journal | rows=${rows.map((r) => r.kind)} | finish=${JSON.stringify(f)}`);
  });

  it("a journal whose inner id names another project is treated as unreadable: the other project is never touched", async () => {
    seedWorld();
    const id = await stagedRestore("staging");
    const text = JSON.parse(base.data.get(journalKey(id))!);
    text.data.id = "keep-me";
    base.data.set(journalKey(id), JSON.stringify(text));
    const before = others(id);
    const rows = await sweepRestores(deps());
    expect(others(id)).toEqual(before);
    expect(rows.map((r) => r.kind)).toEqual(["unreadable-journal"]);
  });
});

describe("B2: content with no journal and no entry (an orphan) is offered, never removed or listed by itself", () => {
  it("a completed restore whose entry another tab's write removed: offered with its name; finished only by the designer", async () => {
    seedWorld();
    const o = await restoreCopy(copyOf(), deps());
    if (o.kind !== "restored") throw new Error(JSON.stringify(o));
    base.data.set(REGISTRY, JSON.stringify(listed().filter((p) => p.id !== o.id)));
    const contentBefore = contentOf(o.id);
    const rows = await sweepRestores(deps());
    expect(rows).toEqual([{ kind: "orphan", id: o.id, name: "shadcn pilot copy" }]);
    expect(contentOf(o.id)).toEqual(contentBefore);
    expect(listed().some((p) => p.id === o.id)).toBe(false);
    const f = await finishRestoring(o.id, deps());
    expect(f.kind).toBe("restored");
    note(`B2 | orphan | rows=${JSON.stringify(rows)} | finish=${f.kind}`);
  });

  it("what the default build's Remove leaves (the records, no vocabulary) is not offered", async () => {
    seedWorld();
    const o = await restoreCopy(copyOf(), deps());
    if (o.kind !== "restored") throw new Error(JSON.stringify(o));
    base.data.set(REGISTRY, JSON.stringify(listed().filter((p) => p.id !== o.id)));
    for (const k of ["vocab", "examples", "flows", "blocks"]) base.data.delete(`composer.project.${k}.${o.id}`);
    expect(await sweepRestores(deps())).toEqual([]);
  });

  it("observed: any restore key with a vocabulary under an unlisted id is offered as an orphan, readable or not; finishing it is refused", async () => {
    seedWorld();
    base.data.set(`${NAMESPACE}project.xrev-1.restore`, "{not a record");
    const before = new Map(base.data);
    const rows = await sweepRestores(deps());
    const f = await finishRestoring("xrev-1", deps());
    note(`B2 | unreadable restore record + vocabulary, unlisted | rows=${JSON.stringify(rows)} | finish=${JSON.stringify(f)}`);
    expect(f.kind).toBe("refused");
    expect(new Map(base.data)).toEqual(before);
  });
});

/* ------------------------------------------------------------------ C: Finish restoring; Remove what was copied */

describe("C: Finish restoring establishes integrity; Remove what was copied is narrow (A6.3-D4)", () => {
  it("every recorded key, altered or removed in turn, refuses the finish; nothing is listed or removed", async () => {
    seedWorld();
    const id = await stagedRestore("staged");
    const keys = journalOf(id)!.keys.map((k) => k.key);
    expect(keys.length).toBe(7);
    for (const key of keys) {
      for (const how of ["altered", "removed"] as const) {
        const kept = base.data.get(key)!;
        if (how === "altered") base.data.set(key, kept.replace(/.$/, " }"));
        else base.data.delete(key);
        const before = new Map(base.data);
        const f = await finishRestoring(id, deps());
        note(`C | ${how} ${key.replace(id, "<id>")} | ${JSON.stringify(f)}`);
        expect(f.kind).toBe("refused");
        expect(new Map(base.data)).toEqual(before);
        base.data.set(key, kept);
      }
    }
    const done = await finishRestoring(id, deps());
    expect(done.kind).toBe("restored");
    expect(listed().find((p) => p.id === id)?.source).toEqual({ kind: "imported", compositions: { reference: "shadcn" } });
    expect(journalOf(id)).toBeNull();
  });

  it("Finish restoring: a held lock, a listed id, an unreadable registry, no Web Locks: refused, nothing changed", async () => {
    seedWorld();
    const id = await stagedRestore("staged");
    const snap = () => new Map(base.data);
    let before = snap();
    locks.held.add(restoreLock(id));
    expect(await finishRestoring(id, deps())).toMatchObject({ kind: "refused", why: "busy" });
    locks.held.clear();
    expect(await finishRestoring(id, deps({ locks: null }))).toMatchObject({ kind: "refused", why: "no-locks" });
    expect(snap()).toEqual(before);
    const list = base.data.get(REGISTRY)!;
    base.data.set(REGISTRY, "{nope");
    before = snap();
    expect(await finishRestoring(id, deps())).toMatchObject({ kind: "refused", why: "registry-unreadable" });
    expect(snap()).toEqual(before);
    base.data.set(REGISTRY, JSON.stringify([...JSON.parse(list), { id, name: "already", description: "", source: { kind: "imported" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]));
    before = snap();
    expect(await finishRestoring(id, deps())).toMatchObject({ kind: "refused", why: "listed" });
    expect(snap()).toEqual(before);
  });

  it("Finish restoring whose add is not confirmed keeps everything; a definite refusal keeps everything too", async () => {
    for (const answer of ["commit-unconfirmed", "not-written", "throws"] as const) {
      base = new Base();
      locks = new FakeLocks();
      ids = 0;
      (globalThis as { window?: unknown }).window = { localStorage: base };
      seedWorld();
      const id = await stagedRestore("staged");
      const contentBefore = contentOf(id);
      const f = await finishRestoring(
        id,
        deps({
          add: () => {
            if (answer === "throws") throw new Error("boom");
            return { ok: false, code: answer, reason: "QuotaExceededError" } as AddProjectResult;
          },
        }),
      );
      note(`C | finish, add ${answer} | ${JSON.stringify(f)} | content kept=${contentOf(id).length === contentBefore.length} | journal=${journalOf(id)?.stage}`);
      expect(f.kind).not.toBe("restored");
      expect(contentOf(id)).toEqual(contentBefore);
      expect(journalOf(id)).not.toBeNull();
    }
  });

  it("Remove what was copied: only that id's keys; refused when listed, unreadable, held or without Web Locks", async () => {
    seedWorld();
    const id = await stagedRestore("staged");
    const before = others(id);
    const entries = otherEntries(id);
    const mine = keysOf(id);
    locks.held.add(restoreLock(id));
    expect(await removeCopied(id, deps())).toMatchObject({ kind: "refused", why: "busy" });
    locks.held.clear();
    expect(await removeCopied(id, deps({ locks: null }))).toMatchObject({ kind: "refused", why: "no-locks" });
    const list = base.data.get(REGISTRY)!;
    base.data.set(REGISTRY, "{nope");
    expect(await removeCopied(id, deps())).toMatchObject({ kind: "refused", why: "registry-unreadable" });
    base.data.set(REGISTRY, JSON.stringify([...JSON.parse(list), { id, name: "already", description: "", source: { kind: "imported" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]));
    expect(await removeCopied(id, deps())).toMatchObject({ kind: "refused", why: "listed" });
    expect(keysOf(id)).toEqual(mine);
    base.data.set(REGISTRY, list);
    base.removed = [];
    const registryText = base.data.get(REGISTRY);
    const r = await removeCopied(id, deps());
    expect(r).toEqual({ kind: "removed", id, leftover: false });
    expect(keysOf(id)).toEqual([]);
    expect(base.data.get(REGISTRY), "the project list is not written").toBe(registryText);
    expect(base.removed.every((k) => k.endsWith(`.${id}`) || k.includes(`.project.${id}.`))).toBe(true);
    expect(others(id)).toEqual(before);
    expect(otherEntries(id)).toBe(entries);
    // The neighbours rev-10, rev-1-2 and xrev-1 kept every key.
    for (const n of ["rev-10", "rev-1-2", "xrev-1", "keep-me"]) expect(keysOf(n).length).toBe(9);
  });

  it("Remove what was copied refuses an id that is not a project id, and one for another listed project", async () => {
    seedWorld();
    const before = new Map(base.data);
    for (const id of ["../x", "a.b", "", "keep-me", "rev-10"]) {
      const r = await removeCopied(id, deps());
      expect(r.kind).toBe("refused");
    }
    expect(new Map(base.data)).toEqual(before);
  });
});

/* ------------------------------------------------------------------ D: existing projects, by every outcome */

describe("D: a restore, its rollback and its recovery change no existing project's key", () => {
  it("success; a failure at every write; the sweep afterwards", async () => {
    seedWorld();
    let d = 0;
    const newId = () => `dd-${++d}`;
    const before = others("dd-1");
    const ok = await restoreCopy(copyOf("astryx"), deps({ newId }));
    expect(ok).toMatchObject({ kind: "restored", id: "dd-1" });
    expect(others("dd-1")).toEqual(before);
    // A failure at each successive write of a second restore.
    let outcomes: string[] = [];
    for (let failAt = 1; failAt <= 12; failAt++) {
      const id = `dd-${d + 1}`;
      const beforeAll = others(id);
      const entries = otherEntries(id);
      let n = 0;
      const real = base.setItem.bind(base);
      base.setItem = (k: string, v: string) => {
        if (k.includes(id) && ++n === failAt) throw new DOMException("full", failAt % 2 ? "QuotaExceededError" : "SecurityError");
        real(k, v);
      };
      const o = await restoreCopy(copyOf("astryx"), deps({ newId }));
      base.setItem = real;
      outcomes.push(`${failAt}:${o.kind}${o.kind === "not-restored" ? `/${o.reason}` : ""}`);
      if (o.kind === "not-restored") {
        expect(o.reason).toBe(failAt % 2 ? "quota" : "write");
        expect(keysOf(id)).toEqual([]);
        expect(listed().some((p) => p.id === id)).toBe(false);
      }
      expect(others(id)).toEqual(beforeAll);
      expect(otherEntries(id)).toBe(entries);
      await sweepRestores(deps());
      expect(others(id)).toEqual(beforeAll);
      if (o.kind !== "restored") expect(keysOf(id), "nothing of a restore that failed is left after the sweep").toEqual([]);
    }
    note(`D | failure at write n: ${outcomes.join(" ")}`);
  });
});

/* ------------------------------------------------------------------ E: Save a copy */

const saveDeps = (): SaveDeps => ({ base, now: () => new Date("2026-12-19T09:00:00.000Z"), packaged: packagedReferences(), references: REFERENCES as never });

describe("E: Save a copy reads only the project's own allow-listed keys", () => {
  it("own sentinels in every other key of the project, in neighbours and in the Sample appear nowhere in the file", async () => {
    const o = await restoreCopy(copyOf(), deps());
    if (o.kind !== "restored") throw new Error(JSON.stringify(o));
    const id = o.id;
    const S = "REVIEWSENTINEL";
    let n = 0;
    const plant = (key: string) => base.data.set(key, JSON.stringify({ schema: "x", version: 1, data: { s: `${S}${++n}` } }));
    for (const k of ["approvals", "authorization", "library", "journeyPlace", "restore-notice", "restoring", "session", "authority", "commitment.x", "versions.preserved", "appearance"]) plant(`${NAMESPACE}project.${id}.${k}`);
    for (const k of ["approvals", "authorization", "versions", "drafts", "promotions", "conversions", "view", "context", "onboarding"]) plant(`${NAMESPACE}${k}`);
    for (const other of ["other-1", `${id}-2`, `x${id}`]) {
      for (const k of ["promotions", "versions", "drafts", "conversions", "restore", "approvals"]) plant(`${NAMESPACE}project.${other}.${k}`);
      for (const k of ["vocab", "examples", "flows", "blocks"]) plant(`composer.project.${k}.${other}`);
    }
    const p = await prepareCopy(id, saveDeps());
    if (p.kind !== "ready") throw new Error(JSON.stringify(p).slice(0, 300));
    expect(p.text.includes(S)).toBe(false);
    expect(/approv|authoriz|withdraw/i.test(JSON.stringify(JSON.parse(p.text).compositions))).toBe(false);
    note(`E | sentinels planted=${n}; found in the file=${p.text.includes(S)}; bytes=${p.bytes}`);
  });

  it("the restore record's own name and counts do not travel; only its release history does", async () => {
    const o = await restoreCopy(copyOf(), deps());
    if (o.kind !== "restored") throw new Error(JSON.stringify(o));
    const key = `${NAMESPACE}project.${o.id}.restore`;
    const rec = JSON.parse(base.data.get(key)!);
    rec.data.name = "RECORDNAMESENTINEL";
    rec.data.at = "2001-02-03T04:05:06.000Z";
    base.data.set(key, JSON.stringify(rec));
    const p = await prepareCopy(o.id, saveDeps());
    if (p.kind !== "ready") throw new Error("not ready");
    expect(p.text.includes("RECORDNAMESENTINEL")).toBe(false);
    expect(p.text.includes("2001-02-03")).toBe(false);
  });

  it("A6.3-D8: a change to any key the copy is made from changes its inputs; a change to any other key does not", async () => {
    const o = await restoreCopy(copyOf(), deps());
    if (o.kind !== "restored") throw new Error(JSON.stringify(o));
    const id = o.id;
    const p = await prepareCopy(id, saveDeps());
    if (p.kind !== "ready") throw new Error("not ready");
    expect(p.inputs).toBe(inputsOf(id, base));
    const read = [`composer.project.vocab.${id}`, `composer.project.examples.${id}`, `composer.project.flows.${id}`, `composer.project.blocks.${id}`, ...["versions", "drafts", "promotions", "conversions", "restore"].map((k) => `${NAMESPACE}project.${id}.${k}`), REGISTRY];
    for (const key of read) {
      const kept = base.data.get(key);
      base.data.set(key, key === REGISTRY ? JSON.stringify(listed().map((e) => (e.id === id ? { ...e, name: "Renamed" } : e))) : `${kept ?? ""} `);
      expect(inputsOf(id, base), key).not.toBe(p.inputs);
      if (kept === undefined) base.data.delete(key);
      else base.data.set(key, kept);
      expect(inputsOf(id, base)).toBe(p.inputs);
    }
    for (const key of [`${NAMESPACE}project.${id}.approvals`, `${NAMESPACE}project.${id}.restore-notice`, `${NAMESPACE}project.other.drafts`, `${NAMESPACE}drafts`]) {
      base.data.set(key, "changed");
      expect(inputsOf(id, base), key).toBe(p.inputs);
    }
    // Another project's entry in the same list is not an input.
    base.data.set(REGISTRY, JSON.stringify([...listed(), { id: "another", name: "Another", description: "", source: { kind: "imported" }, createdAt: 9, updatedAt: 9, lastOpenedAt: 9 }]));
    expect(inputsOf(id, base)).toBe(p.inputs);
  });
});

/* ------------------------------------------------------------------ F: RD-5 through Save a copy */

const ctxOf = (id: string) => ({ kind: "project" as const, id, name: id, referenceId: "shadcn" as const });
async function open(id: string) {
  const binding = bindingFor(ctxOf(id));
  const store = scopedStore(base, ctxOf(id)) as KeyValueStore;
  const loaded = await loadLibrary(store, { binding });
  return { binding, store, loaded };
}
/** The real approval, with a check that passed for exactly this draft, at A2UI 0.9.1. */
async function approve(id: string, composition: string, version: number) {
  const { binding, store, loaded } = await open(id);
  const governor = await governorFor("none", undefined, "0.9.1", binding);
  const draft = loaded.library.get(composition, version)!;
  const check = await checkVersion(governor, draft, null);
  const blockers = await promotionBlockers(loaded, draft);
  const r = await approveVersion(loaded, governor, composition, version, check, store, memoryAuthority(sharedMemory()));
  return { ownCheckPasses: check.approval !== null, blockers, approved: r.ok, reason: r.ok ? null : (r as { reason: string }).reason };
}
const emptied = (draft: CompositionDefinition) => void ((draft.scenarios[0]!.data as Json).actions = []);

/**
 * A project made here, through the product's own writers: one draft promoted from the guide-steps block, edited so that
 * its own check passes while its block item is still unresolved (as A6.3a's tests build their composition "Y").
 */
async function madeHereWithBlockDraft(id: string): Promise<string> {
  base.data.set(REGISTRY, JSON.stringify([...listed(), { id, name: "Made here", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]));
  const { binding, store, loaded } = await open(id);
  const block = (await promotableBlocks(binding)).find((b) => b.id === "guide-steps")!;
  const p = await promoteBlockDraft(loaded, block, binding.label, store);
  if (!p.ok) throw new Error(p.reason);
  const e = await editDraft(p.loaded, p.id, 1, emptied, store);
  if (!e.ok) throw new Error(e.reason);
  return p.id;
}

describe("F: RD-5 and Save a copy: a restored project whose promotions record is missing", () => {
  it("control: the promotion travels; in the restored project the draft passes its own check and its gate still refuses the approval", async () => {
    const composition = await madeHereWithBlockDraft("made-here");
    const original = await approve("made-here", composition, 1);
    expect(original).toMatchObject({ ownCheckPasses: true, approved: false });
    const p = await prepareCopy("made-here", saveDeps());
    if (p.kind !== "ready") throw new Error(`not ready: ${JSON.stringify(p).slice(0, 300)}`);
    expect(JSON.parse(p.text).compositions.items.find((i: Json) => i.composition === composition).promotedFrom).toBeTruthy();
    const a = await restoreCopy(p.text, deps());
    if (a.kind !== "restored") throw new Error(JSON.stringify(a));
    const there = await approve(a.id, composition, 1);
    note(`F | control | made here: ${JSON.stringify(original)}`);
    note(`F | control | restored (${a.id}): ${JSON.stringify(there)}`);
    expect(there.ownCheckPasses).toBe(true);
    expect(there.blockers.length).toBeGreaterThan(0);
    expect(there.approved).toBe(false);
  });

  it("corrected (first review's F-1): held here (RD-5); Save a copy is blocked with A6.2's stop, writes nothing, and offers only a file with no compositions; that file restored holds nothing to approve", async () => {
    const composition = await madeHereWithBlockDraft("made-here");
    const first = await prepareCopy("made-here", saveDeps());
    if (first.kind !== "ready") throw new Error("not ready");
    const a = await restoreCopy(first.text, deps());
    if (a.kind !== "restored") throw new Error(JSON.stringify(a));

    // The restored project's promotions record goes missing (not by any product path).
    base.data.delete(`${NAMESPACE}project.${a.id}.promotions`);
    const here = await approve(a.id, composition, 1);
    note(`F | promotions missing | restored project ${a.id}: ${JSON.stringify(here)}`);
    expect(here.approved, "RD-5: held here").toBe(false);
    expect(here.blockers.join(" ")).toMatch(/block information can’t be read/);

    // Save a copy of it.
    const before = new Map(base.data);
    const p = await prepareCopy(a.id, saveDeps());
    note(`F | promotions missing | Save a copy: ${p.kind}${p.kind === "blocked" ? ` ${JSON.stringify(p.stops)}` : ""}`);
    expect(p.kind).toBe("blocked");
    if (p.kind !== "blocked") return;
    expect(p.stops).toEqual([{ code: "promotions-unreadable", status: "expected-missing" }]);
    expect(new Map(base.data), "preparing writes nothing").toEqual(before);
    expect(p.inputs).toBe(inputsOf(a.id, base));
    const fallback = JSON.parse(p.fallback.text);
    note(`F | promotions missing | fallback: filename=${p.fallback.filename} | top-level keys=${Object.keys(fallback).join(",")} | mentions the composition id: ${p.fallback.text.includes(composition)} | mentions promotedFrom: ${p.fallback.text.includes("promotedFrom")}`);
    expect("compositions" in fallback).toBe(false);
    expect(p.fallback.text.includes("promotedFrom")).toBe(false);

    // Restore the only file offered.
    const b = await restoreCopy(p.fallback.text, deps());
    if (b.kind !== "restored") throw new Error(JSON.stringify(b));
    const entry = listed().find((e) => e.id === b.id)!;
    const store = (await open(b.id)).store;
    const drafts = readRecord("drafts", store), versions = readRecord("versions", store);
    note(`F | promotions missing | fallback restored as ${b.id}: source=${JSON.stringify(entry.source)} | drafts=${drafts.value.drafts.length} | finalized=${versions.value.approved.length} | keys=${keysOf(b.id).map((k) => k.split(".").slice(-2)[0] === b.id ? k.split(".").slice(-3, -1).join(".") : k.split(".").at(-1)).join(",")}`);
    expect((entry.source as { compositions?: unknown }).compositions).toBeUndefined();
    expect(drafts.value.drafts).toEqual([]);
    expect(versions.value.approved).toEqual([]);
    // And a Save a copy of that restored, unbound project is an ordinary ready copy with nothing to say.
    const again = await prepareCopy(b.id, saveDeps());
    note(`F | promotions missing | Save a copy of the fallback's restored project: ${again.kind}`);
    expect(again.kind).toBe("ready");
  });

  it("for comparison: an unreadable (malformed) promotions record stops the saver, as A6.2 decided", async () => {
    const composition = await madeHereWithBlockDraft("made-here");
    const first = await prepareCopy("made-here", saveDeps());
    if (first.kind !== "ready") throw new Error("not ready");
    const a = await restoreCopy(first.text, deps());
    if (a.kind !== "restored") throw new Error(JSON.stringify(a));
    base.data.set(`${NAMESPACE}project.${a.id}.promotions`, "{broken");
    const p = await prepareCopy(a.id, saveDeps());
    note(`F | promotions malformed | Save a copy: ${p.kind}${p.kind === "blocked" ? ` ${JSON.stringify(p.stops)}` : ""} (composition ${composition})`);
    expect(p.kind).toBe("blocked");
  });

  it("for comparison: a project made here whose promotions record is deleted is not held at all (A6.3-D6's genuine absence, accepted)", async () => {
    const composition = await madeHereWithBlockDraft("made-here");
    base.data.delete(`${NAMESPACE}project.made-here.promotions`);
    const r = await approve("made-here", composition, 1);
    note(`F | made here, promotions deleted | ${JSON.stringify(r)}`);
    expect(r.blockers).toEqual([]);
  });
});

/* ------------------------------------------------------------------ G: an unexpected exception */

describe("G: the digest function rejects in the middle of a restore", () => {
  it("restoreCopy rejects; nothing is listed; the next sweep removes what was staged", async () => {
    seedWorld();
    const before = others("rev-1");
    let threw = "";
    try {
      await restoreCopy(copyOf(), deps({ digest: async () => Promise.reject(new TypeError("crypto.subtle is undefined")) }));
    } catch (e) {
      threw = String(e);
    }
    const journal = journalOf("rev-1");
    note(`G | restoreCopy threw: ${threw || "no"} | journal=${journal?.stage ?? "none"} | content keys=${contentOf("rev-1").length} | listed=${listed().some((p) => p.id === "rev-1")}`);
    expect(listed().some((p) => p.id === "rev-1")).toBe(false);
    const rows = await sweepRestores(deps());
    note(`G | after the sweep: rows=${rows.map((r) => r.kind).join(",") || "none"} | keys=${keysOf("rev-1").length}`);
    expect(keysOf("rev-1")).toEqual([]);
    expect(others("rev-1")).toEqual(before);
  });
});


/* ------------------------------------------------------------------ H: second round, F-1: Save a copy and the gate agree */

describe("H: for every state of the promotions and restore records, Save a copy stops exactly when the real approval cannot know", () => {
  type S = "ok" | "missing" | "malformed" | "incompatible" | "unavailable" | "ok-empty";
  const PROMO: S[] = ["ok", "ok-empty", "missing", "malformed", "incompatible", "unavailable"];
  const RESTORE: S[] = ["ok", "missing", "malformed", "incompatible", "unavailable"];
  const set = (key: string, s: S, emptyValue?: string) => {
    if (s === "ok") return;
    if (s === "missing") base.data.delete(key);
    if (s === "malformed") base.data.set(key, "{cut");
    if (s === "incompatible") base.data.set(key, JSON.stringify({ ...JSON.parse(base.data.get(key)!), version: 99 }));
    if (s === "unavailable") base.failGet = ((prev) => (k: string) => k === key || prev(k))(base.failGet);
    if (s === "ok-empty") base.data.set(key, emptyValue!);
  };
  for (const made of ["restored", "made here"] as const)
    for (const promo of PROMO)
      for (const rest of made === "restored" ? RESTORE : (["missing"] as S[]))
        it(`${made}: promotions ${promo}, restore record ${rest}`, async () => {
          const composition = await madeHereWithBlockDraft("made-here");
          let id = "made-here";
          if (made === "restored") {
            const first = await prepareCopy("made-here", saveDeps());
            if (first.kind !== "ready") throw new Error("not ready");
            const a = await restoreCopy(first.text, deps());
            if (a.kind !== "restored") throw new Error(JSON.stringify(a));
            id = a.id;
          }
          const pk = `${NAMESPACE}project.${id}.promotions`;
          const empty = JSON.stringify({ ...JSON.parse(base.data.get(pk)!), data: { promoted: [] } });
          set(pk, promo, empty);
          set(`${NAMESPACE}project.${id}.restore`, rest);
          const gate = await approve(id, composition, 1);
          const unknown = gate.blockers.some((b) => /block information can’t be read/.test(b));
          const p = await prepareCopy(id, saveDeps());
          const stop = p.kind === "blocked" ? p.stops.filter((s) => s.code === "promotions-unreadable") : [];
          const other = p.kind === "blocked" ? p.stops.filter((s) => s.code !== "promotions-unreadable").map((s) => s.code) : [];
          const carried = p.kind === "ready" ? JSON.parse(p.text).compositions?.items?.find((i: Json) => i.composition === composition)?.promotedFrom !== undefined : null;
          note(`H | ${made} | promotions=${promo} restore=${rest} | gate unknown=${unknown} approved=${gate.approved} | save=${p.kind} stop=${JSON.stringify(stop)} other stops=${JSON.stringify(other)} | copy carries promotedFrom=${carried}`);
          // The invariant: Save a copy offers a copy with compositions only when the gate knows.
          if (unknown) {
            expect(p.kind).toBe("blocked");
            expect(stop).toHaveLength(1);
          } else {
            expect(stop).toEqual([]);
          }
          // Whenever a ready copy is offered and the gate held the draft by its block items, the copy carries the promotion.
          if (p.kind === "ready" && !gate.approved && !unknown && gate.blockers.length > 0) expect(carried).toBe(true);
          // No approval happened while the block information could not be known.
          if (unknown) expect(gate.approved).toBe(false);
        });

  it("A6.3-D8: losing the promotions record between preparing and downloading changes the copy's inputs", async () => {
    const o = await restoreCopy(copyOf(), deps());
    if (o.kind !== "restored") throw new Error(JSON.stringify(o));
    const p = await prepareCopy(o.id, saveDeps());
    if (p.kind !== "ready") throw new Error("not ready");
    base.data.delete(`${NAMESPACE}project.${o.id}.promotions`);
    expect(inputsOf(o.id, base)).not.toBe(p.inputs);
    const again = await prepareCopy(o.id, saveDeps());
    note(`H | D8 | prepared ready, then the promotions record lost: inputs differ; prepared again: ${again.kind}`);
    expect(again.kind).toBe("blocked");
  });
});

/* ------------------------------------------------------------------ I: second round, F-3: an exception at every awaited point of a restore */

describe("I: restoreCopy with a rejection injected at each awaited dependency, then the sweep (what the corrected catch runs)", () => {
  type Fault = { name: string; over: (n: { count: number }) => Partial<RestoreDeps> };
  const rejecting = <A extends unknown[], R>(n: { count: number }, at: number, real: (...a: A) => Promise<R> | R, label: string) => async (...a: A): Promise<R> => {
    if (++n.count === at) throw new TypeError(`injected: ${label} #${at}`);
    return real(...a);
  };
  const run = async (label: string, make: (n: { count: number }, at: number) => Partial<RestoreDeps>) => {
    const seen: string[] = [];
    for (let at = 1; at <= 60; at++) {
      base = new Base();
      locks = new FakeLocks();
      ids = 0;
      (globalThis as { window?: unknown }).window = { localStorage: base };
      seedWorld();
      const before = others("rev-1");
      const entriesBefore = otherEntries("rev-1");
      const n = { count: 0 };
      let threw = "";
      let outcome = "";
      try {
        outcome = (await restoreCopy(copyOf(), deps(make(n, at)))).kind;
      } catch (e) {
        threw = String(e);
      }
      if (n.count < at) break; // the dependency is not called this many times
      const stage = journalOf("rev-1")?.stage ?? "none";
      const isListed = listed().some((p) => p.id === "rev-1");
      const content = new Map(contentOf("rev-1").map((k) => [k, base.data.get(k)]));
      const rows = await sweepRestores(deps());
      const after = new Map(contentOf("rev-1").map((k) => [k, base.data.get(k)]));
      const line = `${label} #${at}: ${threw ? "threw" : `outcome ${outcome}`} | journal ${stage} | listed ${isListed} | content keys ${content.size} | sweep rows ${rows.map((r) => r.kind).join(",") || "none"} | content keys after sweep ${after.size} | journal after ${journalOf("rev-1")?.stage ?? "none"}`;
      seen.push(line);
      // Never: another project's key or entry changed.
      expect(others("rev-1"), line).toEqual(before);
      expect(otherEntries("rev-1"), line).toBe(entriesBefore);
      if (threw) {
        if (isListed) {
          // Listed: everything it holds stays.
          expect(after, line).toEqual(content);
          expect(listed().some((p) => p.id === "rev-1"), line).toBe(true);
        } else if (stage === "staged" || stage === "unconfirmed") {
          // Reached "staged": kept whole and offered.
          expect(after, line).toEqual(content);
          expect(rows.some((r) => "id" in r && r.id === "rev-1"), line).toBe(true);
        } else {
          // Never reached "staged", never listed: the sweep's own rule removes it, and only it.
          expect(keysOf("rev-1"), line).toEqual([]);
        }
      }
    }
    for (const l of seen) note(`I | ${l}`);
    return seen;
  };

  it("digest", async () => {
    const seen = await run("digest", (n, at) => ({ digest: rejecting(n, at, sha256, "digest") }));
    expect(seen.filter((l) => l.includes("threw")).length).toBeGreaterThan(3);
  });
  it("the settling wait", async () => {
    const seen = await run("wait", (n, at) => ({ wait: rejecting(n, at, async () => {}, "wait") }));
    expect(seen.some((l) => l.includes("threw"))).toBe(true);
  });
  it("the provenance reader", async () => {
    await run("provenance", (n, at) => ({ provenance: rejecting(n, at, async (raw: unknown) => (raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}), "provenance") }));
  });
  it("the lock manager: exclusive (the registry lock)", async () => {
    await run("locks.exclusive", (n, at) => {
      const l = new FakeLocks();
      return { locks: { ifAvailable: (name, work) => l.ifAvailable(name, work), exclusive: async (name, work) => { if (++n.count === at) throw new TypeError("injected: exclusive"); return l.exclusive(name, work); } } };
    });
  });
  it("the lock manager: ifAvailable (the restore's own lock)", async () => {
    await run("locks.ifAvailable", (n, at) => {
      const l = new FakeLocks();
      return { locks: { exclusive: (name, work) => l.exclusive(name, work), ifAvailable: async (name, work) => { if (++n.count === at) throw new TypeError("injected: ifAvailable"); return l.ifAvailable(name, work); } } };
    });
  });
  it("the id minter and the clock (synchronous throws)", async () => {
    await run("newId", (n, at) => ({ newId: () => { if (++n.count === at) throw new TypeError("injected: newId"); return `rev-${++ids}`; } }));
    await run("now", (n, at) => ({ now: () => { if (++n.count === at) throw new TypeError("injected: now"); return new Date("2026-12-19T09:00:00.000Z"); } }));
  });
});

/* ------------------------------------------------------------------ J: second round: exceptions in Finish restoring and Remove what was copied */

describe("J: an exception inside Finish restoring or Remove what was copied (not caught by the page at 14d14c3)", () => {
  /** A restore stopped after "staged" with nothing listed: the state Finish restoring and Remove what was copied are offered for. */
  async function stagedUnlisted() {
    seedWorld();
    const l = new FakeLocks();
    await restoreCopy(copyOf(), deps({ locks: { ifAvailable: (n, w) => l.ifAvailable(n, w), exclusive: async () => Promise.reject(new TypeError("setup: registry lock")) } })).catch(() => {});
    if (journalOf("rev-1")?.stage !== "staged" || listed().some((p) => p.id === "rev-1")) throw new Error("setup did not reach staged, unlisted");
  }
  const snapshot = () => new Map(base.data);
  const diff = (a: Map<string, string>, b: Map<string, string>) => {
    const out: string[] = [];
    for (const k of new Set([...a.keys(), ...b.keys()])) if (a.get(k) !== b.get(k)) out.push(`${!b.has(k) ? "removed" : !a.has(k) ? "added" : "changed"} ${k.replace(NAMESPACE, "ws:")}`);
    return out.sort();
  };

  const FINISH: Array<{ name: string; over: () => Partial<RestoreDeps> }> = [
    { name: "the restore's own lock cannot be requested", over: () => ({ locks: { exclusive: (n, w) => locks.exclusive(n, w), ifAvailable: async () => Promise.reject(new TypeError("injected: ifAvailable")) } }) },
    { name: "the digest rejects on the first key", over: () => ({ digest: async () => Promise.reject(new TypeError("injected: digest")) }) },
    { name: "the digest rejects on the last key", over: () => { let c = 0; const total = journalOf("rev-1")!.keys.length; return { digest: async (t: string) => { if (++c === total) throw new TypeError("injected: digest last"); return sha256(t); } }; } },
    { name: "the registry lock cannot be requested", over: () => ({ locks: { ifAvailable: (n, w) => locks.ifAvailable(n, w), exclusive: async () => Promise.reject(new TypeError("injected: exclusive")) } }) },
    { name: "the settling wait rejects (after the add)", over: () => ({ wait: async () => Promise.reject(new TypeError("injected: wait")) }) },
    { name: "the clock throws", over: () => ({ now: () => { throw new TypeError("injected: now"); } }) },
  ];
  for (const f of FINISH)
    it(`Finish restoring: ${f.name}`, async () => {
      await stagedUnlisted();
      const before = snapshot();
      const othersBefore = others("rev-1");
      let threw = "", outcome = "";
      try {
        outcome = JSON.stringify(await finishRestoring("rev-1", deps(f.over())));
      } catch (e) {
        threw = String(e);
      }
      const changed = diff(before, snapshot());
      const isListed = listed().some((p) => p.id === "rev-1");
      const removed = changed.filter((c) => c.startsWith("removed"));
      const rows = await sweepRestores(deps());
      const afterSweep = diff(before, snapshot());
      let again = "";
      if (!isListed) again = (await finishRestoring("rev-1", deps())).kind;
      note(`J | Finish restoring | ${f.name}: ${threw ? `threw (${threw})` : `outcome ${outcome}`} | changed by the call: ${changed.join("; ") || "nothing"} | listed ${isListed} | next sweep rows: ${rows.map((r) => r.kind).join(",") || "none"} | changed after the sweep: ${afterSweep.join("; ") || "nothing"} | Finish restoring again without the fault: ${again || "n/a (listed)"} | lock left held: ${[...locks.held].join(",") || "none"}`);
      expect(threw, "this fault is expected to surface as an exception").not.toBe("");
      expect(removed, "an exception removes nothing").toEqual([]);
      expect(others("rev-1")).toEqual(othersBefore);
      expect(afterSweep.filter((c) => c.startsWith("removed") && !c.endsWith(".restoring")), "the next sweep removes no content").toEqual([]);
      expect(locks.held.size, "no lock left held").toBe(0);
      if (isListed) {
        // Listed by the add before the exception: all content present, and the sweep only drops the journal.
        for (const k of journalOf("rev-1")?.keys ?? []) expect(base.data.has(k.key)).toBe(true);
        expect(rows.some((r) => "id" in r && r.id === "rev-1")).toBe(false);
      } else {
        expect(rows.some((r) => r.kind === "did-not-finish" && r.id === "rev-1")).toBe(true);
        expect(again).toBe("restored");
      }
    });

  it("Remove what was copied: the restore's own lock cannot be requested", async () => {
    await stagedUnlisted();
    const before = snapshot();
    let threw = "";
    try {
      await removeCopied("rev-1", deps({ locks: { exclusive: (n, w) => locks.exclusive(n, w), ifAvailable: async () => Promise.reject(new TypeError("injected: ifAvailable")) } }));
    } catch (e) {
      threw = String(e);
    }
    const changed = diff(before, snapshot());
    const rows = await sweepRestores(deps());
    const again = await removeCopied("rev-1", deps());
    note(`J | Remove what was copied | the restore's own lock cannot be requested: ${threw ? `threw (${threw})` : "no exception"} | changed by the call: ${changed.join("; ") || "nothing"} | next sweep rows: ${rows.map((r) => r.kind).join(",") || "none"} | Remove again without the fault: ${JSON.stringify(again)} | keys left: ${keysOf("rev-1").length}`);
    expect(threw).not.toBe("");
    expect(changed).toEqual([]);
    expect(rows.some((r) => r.kind === "did-not-finish" && r.id === "rev-1")).toBe(true);
    expect(again).toEqual({ kind: "removed", id: "rev-1", leftover: false });
    expect(keysOf("rev-1")).toEqual([]);
  });

  it("Remove what was copied: storage that throws on reading or removing is answered, not thrown (no exception path through storage)", async () => {
    for (const [name, arm] of [
      ["removeItem throws for every key", () => (base.failRemove = () => true)],
      ["removeItem throws for one content key", () => (base.failRemove = (k) => k.endsWith(".rev-1.versions"))],
      ["removeItem throws for the journal", () => (base.failRemove = (k) => k.endsWith(".rev-1.restoring"))],
      ["getItem throws for the project list", () => (base.failGet = (k) => k === REGISTRY)],
      ["getItem throws for every key", () => (base.failGet = () => true)],
    ] as const) {
      base = new Base();
      locks = new FakeLocks();
      ids = 0;
      (globalThis as { window?: unknown }).window = { localStorage: base };
      await stagedUnlisted();
      const othersBefore = others("rev-1");
      arm();
      let threw = "", outcome = "";
      try {
        outcome = JSON.stringify(await removeCopied("rev-1", deps()));
      } catch (e) {
        threw = String(e);
      }
      base.failRemove = () => false;
      base.failGet = () => false;
      note(`J | Remove what was copied | ${name}: ${threw ? `threw (${threw})` : `outcome ${outcome}`} | keys left ${keysOf("rev-1").length} | journal ${journalOf("rev-1")?.stage ?? "none"}`);
      expect(threw, name).toBe("");
      expect(others("rev-1"), name).toEqual(othersBefore);
      // What is left always keeps its journal, so a later showing still offers it.
      if (contentOf("rev-1").length > 0) expect(journalOf("rev-1"), name).not.toBeNull();
    }
  });

  it("Finish restoring: storage that throws is answered, not thrown", async () => {
    for (const [name, arm] of [
      ["getItem throws for a content key", () => (base.failGet = (k) => k.endsWith(".rev-1.versions"))],
      ["getItem throws for the project list", () => (base.failGet = (k) => k === REGISTRY)],
      ["getItem throws for the journal", () => (base.failGet = (k) => k.endsWith(".rev-1.restoring"))],
    ] as const) {
      base = new Base();
      locks = new FakeLocks();
      ids = 0;
      (globalThis as { window?: unknown }).window = { localStorage: base };
      await stagedUnlisted();
      const before = snapshot();
      arm();
      let threw = "", outcome = "";
      try {
        outcome = JSON.stringify(await finishRestoring("rev-1", deps()));
      } catch (e) {
        threw = String(e);
      }
      base.failGet = () => false;
      note(`J | Finish restoring | ${name}: ${threw ? `threw (${threw})` : `outcome ${outcome}`} | changed: ${diff(before, snapshot()).join("; ") || "nothing"}`);
      expect(threw, name).toBe("");
      expect(diff(before, snapshot()).filter((c) => c.startsWith("removed")), name).toEqual([]);
    }
  });
});

/* a helper kept referenced so unused-import rules stay quiet in editors */
export const __unused: Array<RestoreOutcome | undefined> = [];
