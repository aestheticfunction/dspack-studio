/**
 * Recovery UX review only (not part of any suite; copy into apps/composer/experimental/portability/ to run).
 *
 * The data question behind R-1's two sentences, asked independently of the candidate's D1 to D5: for **every** call that
 * `finishRestoring` and `removeCopied` make to anything outside themselves (each lock request, each digest, the wait,
 * the clock, the registry's add, and every single storage read, write, removal and key listing), what happens when that
 * one call fails, and what is in storage after the sweep the page's handler then runs?
 *
 * The staged, unlisted restore is made by a different route from the candidate's (a registry add that answers ok and
 * writes nothing: a returned "did not finish", RD-1), and a second staged restore and a listed project stand beside it.
 * A lock request can fail before its work runs, or after it (the request's promise rejecting once the work is done).
 * Each fault is tried once (that call only) and persisting (that call and every later one of its kind, so the handler's
 * own sweep meets it too, as it does in the page when the fault is still present).
 *
 * Writes its findings to REVIEW_NOTES when set.
 */
import { appendFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { addProjectEntry } from "../../app/project-registry";
import type { StoredProject } from "../../app/projects";
import { receivingEnv } from "./env";
import type { Locks } from "./locks";
import { finishRestoring, removeCopied, restoreCopy, sweepRestores, type RestoreDeps } from "./restore";
import { clone, fileWith, memory, readJson, textOf, type Json, type Memory } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

const NOTES = process.env.REVIEW_NOTES;
const note = (s = "") => {
  if (NOTES) appendFileSync(NOTES, s + "\n");
};

type Ref = "astryx" | "shadcn";
const REGISTRY = "composer.projects.v1";
const AT = new Date("2026-12-20T16:00:00.000Z");
const SECTION: Record<Ref, Json> = { astryx: readJson("./fixtures/astryx.compositions-section.json"), shadcn: readJson("./fixtures/shadcn.compositions-section.json") };
const A = "rev-a";
const B = "rev-b";

type Fault = { label: string; index: number; persist: boolean };
type World = { m: Memory; counts: Map<string, number>; fault: Fault | null; armed: boolean; deps: RestoreDeps };

function world(): World {
  const m = memory();
  const w = { m, counts: new Map<string, number>(), fault: null as Fault | null, armed: false } as World;
  const hit = (label: string) => {
    if (!w.armed) return;
    const n = (w.counts.get(label) ?? 0) + 1;
    w.counts.set(label, n);
    const f = w.fault;
    if (f && f.label === label && (f.persist ? n >= f.index : n === f.index)) throw new TypeError(`injected: ${label}#${n}`);
  };
  const store = {
    getItem: (k: string) => (hit("getItem"), m.store.getItem(k)),
    setItem: (k: string, v: string) => (hit("setItem"), m.store.setItem(k, v)),
    removeItem: (k: string) => (hit("removeItem"), m.store.removeItem(k)),
    key: (i: number) => (hit("key"), m.store.key(i)),
    get length() {
      hit("length");
      return m.store.length;
    },
  };
  (globalThis as { window?: unknown }).window = { localStorage: store };
  const kind = (name: string) => (name === REGISTRY ? "registry" : "restore");
  const locks: Locks = {
    ifAvailable: async (name, work) => {
      hit(`lock.ifAvailable(${kind(name)}) before its work`);
      const value = await work();
      hit(`lock.ifAvailable(${kind(name)}) after its work`);
      return { granted: true, value };
    },
    exclusive: async (name, work) => {
      hit(`lock.exclusive(${kind(name)}) before its work`);
      const value = await work();
      hit(`lock.exclusive(${kind(name)}) after its work`);
      return value;
    },
  };
  w.deps = {
    base: store,
    locks,
    plan: receivingEnv(),
    now: () => (hit("now"), AT),
    newId: () => "unused",
    wait: async () => {
      hit("wait");
    },
    add: (p: StoredProject) => (hit("add"), addProjectEntry(p)),
    provenance: async () => ({}),
    digest: async (text: string) => (hit("digest"), String(text.length).padStart(64, "0")),
  };
  return w;
}

/** A listed project with content, and two restores staged and not listed, each by an add that answers ok and writes nothing. */
async function seed(w: World, ref: Ref) {
  w.m.store.setItem(REGISTRY, JSON.stringify([{ id: "keep-me", name: "Kept", description: "", source: { kind: "reference", referenceId: ref }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]));
  w.m.store.setItem("composer.project.flows.keep-me", "[]");
  w.m.store.setItem("composer.project.vocab.keep-me", '{"kept":true}');
  for (const id of [A, B]) {
    const o = await restoreCopy(textOf(fileWith(ref, clone(SECTION[ref]))), { ...w.deps, newId: () => id, add: (p: StoredProject) => ({ ok: true, project: p }) });
    expect(o.kind, "a returned did-not-finish (RD-1)").toBe("did-not-finish");
  }
  expect(await sweepRestores(w.deps)).toEqual([
    { kind: "did-not-finish", id: A, name: expect.any(String), actions: true },
    { kind: "did-not-finish", id: B, name: expect.any(String), actions: true },
  ]);
  return new Map(w.m.data);
}
const reset = (w: World, data: Map<string, string>) => {
  w.m.data.clear();
  for (const [k, v] of data) w.m.data.set(k, v);
  w.counts.clear();
  w.fault = null;
  w.armed = false;
};
const mine = (k: string, id: string) => k.endsWith(`.${id}`) || k.includes(`.project.${id}.`);
const journal = (k: string) => k.endsWith(".restoring");
const part = (data: Map<string, string>, keep: (k: string) => boolean) => JSON.stringify([...data].filter(([k]) => keep(k)).sort());
const copiedOf = (data: Map<string, string>, id: string) => part(data, (k) => mine(k, id) && !journal(k));
const othersOf = (data: Map<string, string>) => part(data, (k) => !mine(k, A) && k !== REGISTRY);
const listedIds = (data: Map<string, string>) => (JSON.parse(data.get(REGISTRY) ?? "[]") as StoredProject[]).map((p) => p.id);
const stageOf = (data: Map<string, string>, id: string) => {
  const raw = [...data].find(([k]) => mine(k, id) && journal(k))?.[1];
  if (raw === undefined) return "no journal";
  try {
    return String((JSON.parse(raw) as { data?: { stage?: string } }).data?.stage);
  } catch {
    return "unreadable";
  }
};

/** Every label the action reaches and how many times, on the seeded world with no fault. */
async function census(w: World, data: Map<string, string>, action: (d: RestoreDeps) => Promise<unknown>) {
  reset(w, data);
  w.armed = true;
  const result = await action(w.deps);
  w.armed = false;
  return { result, counts: new Map(w.counts) };
}

for (const ref of ["astryx", "shadcn"] as Ref[]) {
  describe(`review ${ref}: one failing call at a time`, () => {
    it("Finish restoring: whatever fails, nothing copied is removed or changed, nothing else changes, at most one entry is added, and the same action then succeeds or refuses a listed project", async () => {
      const w = world();
      const seeded = await seed(w, ref);
      const clean = await census(w, seeded, (d) => finishRestoring(A, d));
      expect((clean.result as { kind: string }).kind).toBe("restored");
      note(`\n== Finish restoring, ${ref}: calls made with no fault: ${[...clean.counts].map(([k, n]) => `${k} x${n}`).join("; ")}`);
      const tally = new Map<string, { rejected: number; outcomes: Map<string, number>; listedAfter: number; cases: number }>();
      let cases = 0;
      for (const [label, n] of clean.counts) {
        for (const persist of [false, true]) {
          for (let index = 1; index <= n; index++) {
            reset(w, seeded);
            w.fault = { label, index, persist };
            w.armed = true;
            let said: string;
            try {
              const o = await finishRestoring(A, w.deps);
              said = o.kind === "refused" ? `refused:${o.why}` : o.kind;
            } catch (e) {
              said = `REJECTED`;
              expect(String(e)).toContain("injected");
            }
            // What the action alone left.
            const afterAction = new Map(w.m.data);
            expect(copiedOf(afterAction, A), `${label}#${index}${persist ? "+" : ""}: A's copied keys after the action`).toBe(copiedOf(seeded, A));
            expect(othersOf(afterAction), `${label}#${index}: everything else after the action`).toBe(othersOf(seeded));
            const listedNow = listedIds(afterAction);
            expect(listedNow.filter((x) => x !== A), "the list's other entries").toEqual(["keep-me"]);
            expect(listedNow.filter((x) => x === A).length).toBeLessThanOrEqual(1);
            // The handler's sweep, with the fault as the page meets it (still present when persisting), never rejecting the handler.
            await sweepRestores(w.deps).catch(() => []);
            const afterFaultySweep = new Map(w.m.data);
            expect(copiedOf(afterFaultySweep, A), `${label}#${index}${persist ? "+" : ""}: A's copied keys after the handler's sweep`).toBe(copiedOf(seeded, A));
            expect(part(afterFaultySweep, (k) => mine(k, B)), "B, the other staged restore, journal included").toBe(part(seeded, (k) => mine(k, B)));
            expect(part(afterFaultySweep, (k) => k.includes("keep-me"))).toBe(part(seeded, (k) => k.includes("keep-me")));
            // Then with no fault: the sweep on the next showing, and the same action again.
            w.armed = false;
            const rows = await sweepRestores(w.deps);
            const isListed = listedIds(w.m.data).includes(A);
            if (isListed) {
              expect(rows.some((r) => "id" in r && r.id === A), "a listed project has no row").toBe(false);
              expect(stageOf(w.m.data, A)).toBe("no journal");
              expect(await finishRestoring(A, w.deps)).toEqual({ kind: "refused", id: A, why: "listed" });
            } else {
              expect(rows.find((r) => "id" in r && r.id === A), `${label}#${index}: still offered`).toEqual({ kind: "did-not-finish", id: A, name: expect.any(String), actions: true });
              expect((await finishRestoring(A, w.deps)).kind, `${label}#${index}: the retry`).toBe("restored");
            }
            expect(listedIds(w.m.data).filter((x) => x === A)).toHaveLength(1);
            expect(copiedOf(w.m.data, A)).toBe(copiedOf(seeded, A));
            expect(othersOf(w.m.data)).toBe(othersOf(seeded));
            const t = tally.get(label) ?? { rejected: 0, outcomes: new Map(), listedAfter: 0, cases: 0 };
            t.cases++;
            if (said === "REJECTED") t.rejected++;
            else t.outcomes.set(said, (t.outcomes.get(said) ?? 0) + 1);
            if (listedNow.includes(A) && said !== "restored") t.listedAfter++;
            tally.set(label, t);
            cases++;
          }
        }
      }
      note(`${cases} fault cases (each call once, and persisting). Per kind of call: cases; how many rejected (the handler's catch); the returned outcomes; in how many the project was listed although the action did not answer "restored".`);
      for (const [label, t] of tally) note(`  ${label}: ${t.cases} cases; rejected ${t.rejected}; outcomes ${[...t.outcomes].map(([k, n]) => `${k} x${n}`).join(", ") || "none"}; listed without "restored" ${t.listedAfter}`);
      note(`In every case: A's copied keys identical after the action, after the handler's sweep and after the retry; B and the listed project untouched; A listed at most once; the retry "restored" or, when already listed, refused as listed.`);
    }, 600_000);

    it("Remove what was copied: a failing call either leaves everything or is answered as an outcome; nothing of another restore or project goes; the list is never written", async () => {
      const w = world();
      const seeded = await seed(w, ref);
      const clean = await census(w, seeded, (d) => removeCopied(A, d));
      expect(clean.result).toEqual({ kind: "removed", id: A, leftover: false });
      note(`\n== Remove what was copied, ${ref}: calls made with no fault: ${[...clean.counts].map(([k, n]) => `${k} x${n}`).join("; ")}`);
      const tally = new Map<string, { cases: number; rejectedNothingGone: number; rejectedAllGone: number; rejectedPartly: number; outcomes: Map<string, number> }>();
      let cases = 0;
      const all = [...seeded.keys()].filter((k) => mine(k, A)).length;
      for (const [label, n] of clean.counts) {
        for (const persist of [false, true]) {
          for (let index = 1; index <= n; index++) {
            reset(w, seeded);
            w.fault = { label, index, persist };
            w.armed = true;
            let said: string;
            try {
              const o = await removeCopied(A, w.deps);
              said = o.kind === "refused" ? `refused:${o.why}` : `removed, leftover ${o.leftover}`;
            } catch (e) {
              said = "REJECTED";
              expect(String(e)).toContain("injected");
            }
            const left = [...w.m.data.keys()].filter((k) => mine(k, A)).length;
            expect(w.m.data.get(REGISTRY), `${label}#${index}: the project list's text`).toBe(seeded.get(REGISTRY));
            expect(part(w.m.data, (k) => !mine(k, A)), `${label}#${index}: everything that is not A's`).toBe(part(seeded, (k) => !mine(k, A)));
            await sweepRestores(w.deps).catch(() => []);
            expect(part(w.m.data, (k) => !mine(k, A)), `${label}#${index}: everything that is not A's, after the handler's sweep`).toBe(part(seeded, (k) => !mine(k, A)));
            expect(w.m.data.get(REGISTRY)).toBe(seeded.get(REGISTRY));
            const leftAfterSweep = [...w.m.data.keys()].filter((k) => mine(k, A)).length;
            // Then with no fault: the designer's action again finishes the removal.
            w.armed = false;
            await sweepRestores(w.deps);
            const again = await removeCopied(A, w.deps);
            expect(again.kind).toBe("removed");
            expect([...w.m.data.keys()].filter((k) => mine(k, A)), `${label}#${index}: after the designer's action again`).toEqual([]);
            expect(part(w.m.data, (k) => !mine(k, A))).toBe(part(seeded, (k) => !mine(k, A)));
            const t = tally.get(label) ?? { cases: 0, rejectedNothingGone: 0, rejectedAllGone: 0, rejectedPartly: 0, outcomes: new Map() };
            t.cases++;
            if (said === "REJECTED") {
              if (left === all) t.rejectedNothingGone++;
              else if (left === 0) t.rejectedAllGone++;
              else t.rejectedPartly++;
            } else t.outcomes.set(`${said} (${left} of ${all} keys left; ${leftAfterSweep} after the sweep)`, (t.outcomes.get(`${said} (${left} of ${all} keys left; ${leftAfterSweep} after the sweep)`) ?? 0) + 1);
            tally.set(label, t);
            cases++;
          }
        }
      }
      note(`${cases} fault cases. Per kind of call: cases; rejected with nothing removed / everything removed / part removed; the returned outcomes.`);
      for (const [label, t] of tally) note(`  ${label}: ${t.cases} cases; rejected: nothing removed ${t.rejectedNothingGone}, everything removed ${t.rejectedAllGone}, part removed ${t.rejectedPartly}; outcomes ${[...t.outcomes].map(([k, n]) => `${k} x${n}`).join(", ") || "none"}`);
      note(`In every case: the project list's text unchanged; B and the listed project untouched, also after the handler's sweep; the designer's action again removes what is left.`);
    }, 600_000);
  });
}
