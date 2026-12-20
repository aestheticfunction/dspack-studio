/**
 * The pre-Pilot recovery UX correction, R-1 (docs/repositioning/d1-publication/functional/RECOVERY-UX.md; A6-DECISIONS.md
 * section 21). Written before the correction, against L-2's closure 4e6d683 (failing first for RU-RD-5's sentences).
 *
 * S1 (RU-RD-5): what the designer is told when Finish restoring or Remove what was copied stops on something no outcome
 *   names: what happened, what is safe, and what to do, true in every state they can then be in; named and unnamed.
 * D1 to D5 (RU-AC-5, positive controls of the data rules the correction must keep): an exception at each awaited point
 *   of `finishRestoring` and of `removeCopied`, then the sweep the page's handler runs. Nothing is removed that the sweep
 *   would not remove on any showing; every copied key keeps its text; nothing is listed unless the commit had added it;
 *   another project and the project list are unchanged; and the same action again, without the fault, succeeds. These
 *   pass before and after the correction, which changes no part of restore.ts: they pin that it need not.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { addProjectEntry } from "../../app/project-registry";
import type { StoredProject } from "../../app/projects";
import { scopedStore } from "../workspace/context";
import { NAMESPACE, readRecord, type KeyValueStore } from "../workspace/storage";
import { receivingEnv } from "./env";
import type { Locks } from "./locks";
import { finishRestoring, removeCopied, restoreCopy, sweepRestores, type RestoreDeps } from "./restore";
import { RESTORE } from "./words";
import { clone, fileWith, memory, readJson, textOf, type Json, type Memory } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

type Ref = "astryx" | "shadcn";
const REFS: Ref[] = ["astryx", "shadcn"];
const REGISTRY = "composer.projects.v1";
const AT = new Date("2026-12-20T12:00:00.000Z");
const SECTION: Record<Ref, Json> = { astryx: readJson("./fixtures/astryx.compositions-section.json"), shadcn: readJson("./fixtures/shadcn.compositions-section.json") };
const ID = "restored-1";

/* ------------------------------------------------------------------ S1: the sentences */

describe("S1 (RU-RD-5): what an unexpected failure of Finish restoring or Remove what was copied says", () => {
  it("Finish restoring, named: what happened, that nothing copied was removed, and what to do in each state", () => {
    expect(RESTORE.unexpectedFinish("Pilot copy")).toEqual({
      text: "Finishing the restore of “Pilot copy” stopped because of a problem Composer didn’t expect. Nothing that was copied was removed.",
      next: "Check your projects below. If “Pilot copy” isn’t there and its restore is still shown, use Finish restoring again.",
    });
  });
  it("Finish restoring, unnamed (a restore whose name cannot be read): no empty quotation marks", () => {
    expect(RESTORE.unexpectedFinish("")).toEqual({
      text: "Finishing a restore stopped because of a problem Composer didn’t expect. Nothing that was copied was removed.",
      next: "Check your projects below. If the project isn’t there and its restore is still shown, use Finish restoring again.",
    });
  });
  it("Remove what was copied, named: what happened, that the file is not affected, and what to do", () => {
    expect(RESTORE.unexpectedRemove("Pilot copy")).toEqual({
      text: "Removing what was copied from “Pilot copy” stopped because of a problem Composer didn’t expect. The file you chose is not affected.",
      next: "If the restore is still shown below, use Remove what was copied again.",
    });
  });
  it("Remove what was copied, unnamed", () => {
    expect(RESTORE.unexpectedRemove("")).toEqual({
      text: "Removing what this restore copied stopped because of a problem Composer didn’t expect. The file you chose is not affected.",
      next: "If the restore is still shown below, use Remove what was copied again.",
    });
  });
  it("neither says the copy was restored or added; Remove claims nothing about what was removed, which it cannot know", () => {
    for (const s of [RESTORE.unexpectedFinish("X"), RESTORE.unexpectedRemove("X")]) {
      expect(s.text).not.toMatch(/Restored|was added/);
      expect(s.text).toContain("didn’t expect");
    }
    expect(RESTORE.unexpectedRemove("X").text).not.toMatch(/removed/);
    expect(RESTORE.unexpectedRemove("").text).not.toMatch(/removed/);
  });
});

/* ------------------------------------------------------------------ the world */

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
const listed = () => (JSON.parse(m.store.getItem(REGISTRY) ?? "[]") as StoredProject[]).map((p) => p.id);
const snapshot = () => {
  const out = new Map<string, string>();
  for (let i = 0; i < m.store.length; i++) out.set(m.store.key(i)!, m.store.getItem(m.store.key(i)!)!);
  return out;
};
const mine = (k: string, id: string) => k.endsWith(`.${id}`) || k.includes(`.project.${id}.`);
const copied = (id: string) => new Map([...snapshot()].filter(([k]) => mine(k, id) && !k.endsWith(".restoring")));
const others = (id: string) => new Map([...snapshot()].filter(([k]) => !mine(k, id) && k !== REGISTRY));
const journalStage = (id: string, ref: Ref) => {
  const j = readRecord("restoring", scopedStore(base, { kind: "project", id, name: id, referenceId: ref }) as KeyValueStore);
  return j.status === "ok" ? j.value.stage : j.status;
};
const seedOther = () => {
  m.store.setItem(REGISTRY, JSON.stringify([{ id: "keep-me", name: "Kept", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]));
  m.store.setItem("composer.project.flows.keep-me", "[]");
  m.store.setItem(`${NAMESPACE}project.keep-me.drafts`, '{"kept":true}');
};
/** A restore stopped after "staged", unlisted: the registry lock could not be had (A6.3b's C12). Its row is offered. */
async function staged(ref: Ref) {
  seedOther();
  const locks: Locks = { ifAvailable: granting.ifAvailable, exclusive: () => Promise.reject(new TypeError("lock manager went away")) };
  await expect(restoreCopy(textOf(fileWith(ref, clone(SECTION[ref]))), deps({ locks }))).rejects.toThrow();
  expect(journalStage(ID, ref)).toBe("staged");
  expect(listed()).not.toContain(ID);
  expect(await sweepRestores(deps())).toEqual([{ kind: "did-not-finish", id: ID, name: expect.any(String), actions: true }]);
  return { copied: copied(ID), others: others(ID), registry: m.store.getItem(REGISTRY) };
}
const rejectRestoreLock: Locks = { ifAvailable: () => Promise.reject(new TypeError("injected: restore lock")), exclusive: granting.exclusive };
const rejectRegistryLock: Locks = { ifAvailable: granting.ifAvailable, exclusive: () => Promise.reject(new TypeError("injected: registry lock")) };

/* ------------------------------------------------------------------ D: the data rules around an exception */

for (const ref of REFS) {
  describe(`D (RU-AC-5) ${ref}: an exception inside Finish restoring or Remove what was copied authorizes no cleanup`, () => {
    const unlisted: Array<[string, Partial<RestoreDeps>]> = [
      ["D1 the restore's own lock cannot be requested (before anything)", { locks: rejectRestoreLock }],
      ["D2 the digest rejects while the copied content is checked", { digest: () => Promise.reject(new TypeError("injected: digest")) }],
      ["D3 the registry lock cannot be requested (inside the commit, before the add)", { locks: rejectRegistryLock }],
    ];
    for (const [name, fault] of unlisted) {
      it(`${name}: Finish restoring rejects; nothing changes; the sweep offers the same row; Finish restoring again lists it`, async () => {
        const was = await staged(ref);
        await expect(finishRestoring(ID, deps(fault))).rejects.toThrow("injected");
        expect(copied(ID)).toEqual(was.copied);
        expect(journalStage(ID, ref)).toBe("staged");
        expect(m.store.getItem(REGISTRY)).toBe(was.registry);
        expect(await sweepRestores(deps())).toEqual([{ kind: "did-not-finish", id: ID, name: expect.any(String), actions: true }]);
        expect(copied(ID)).toEqual(was.copied);
        expect(others(ID)).toEqual(was.others);
        // Retry, as the page offers it: the same action, without the fault.
        expect((await finishRestoring(ID, deps())).kind).toBe("restored");
        expect(listed().sort()).toEqual([ID, "keep-me"].sort());
        expect(copied(ID)).toEqual(was.copied);
        expect(others(ID)).toEqual(was.others);
      });
    }

    it("D4 the settling wait rejects after the add (the commit could not be confirmed): listed with all its content; the sweep drops only the journal; nothing is added twice", async () => {
      const was = await staged(ref);
      await expect(finishRestoring(ID, deps({ wait: () => Promise.reject(new TypeError("injected: timer")) }))).rejects.toThrow("injected");
      expect(listed().sort()).toEqual([ID, "keep-me"].sort());
      expect(copied(ID)).toEqual(was.copied);
      expect(await sweepRestores(deps())).toEqual([]);
      expect(journalStage(ID, ref)).toBe("missing");
      expect(copied(ID)).toEqual(was.copied);
      expect(listed().sort()).toEqual([ID, "keep-me"].sort());
      expect(others(ID)).toEqual(was.others);
      // Finish restoring again refuses a listed project; it never adds a second entry.
      expect(await finishRestoring(ID, deps())).toEqual({ kind: "refused", id: ID, why: "listed" });
      expect(listed().sort()).toEqual([ID, "keep-me"].sort());
    });

    it("D5 Remove what was copied: the restore's own lock cannot be requested; it rejects before any removal; the sweep offers the same row; removed only by the designer's action again", async () => {
      const was = await staged(ref);
      await expect(removeCopied(ID, deps({ locks: rejectRestoreLock }))).rejects.toThrow("injected");
      expect(copied(ID)).toEqual(was.copied);
      expect(journalStage(ID, ref)).toBe("staged");
      expect(await sweepRestores(deps())).toEqual([{ kind: "did-not-finish", id: ID, name: expect.any(String), actions: true }]);
      expect(copied(ID)).toEqual(was.copied);
      expect(m.store.getItem(REGISTRY)).toBe(was.registry);
      expect(others(ID)).toEqual(was.others);
      expect(await removeCopied(ID, deps())).toEqual({ kind: "removed", id: ID, leftover: false });
      expect([...snapshot().keys()].filter((k) => mine(k, ID))).toEqual([]);
      expect(others(ID)).toEqual(was.others);
      expect(m.store.getItem(REGISTRY)).toBe(was.registry);
    });
  });
}
