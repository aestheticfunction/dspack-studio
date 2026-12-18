/**
 * A6.3b RD-5 (A6.3b.md; A6.3-D14's open question, kept separate in A6-DECISIONS 11.2): a restored project always
 * receives its promotions record, so its later absence is not a genuine absence (A6-D12: a missing required promotion
 * entry must not bypass a gate). For a project that holds a restore record, a missing promotions record is treated as
 * one that cannot be read: the gate holds every composition of the project, and the protected writers do not replace
 * it. Every other project keeps A6.3a's behaviour for a genuinely absent record (the negative controls).
 *
 * Written before the change (failing first), against a project made by the real restore of the shadcn/ui fixture copy.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { addProjectEntry } from "../../app/project-registry";
import { receivingEnv } from "../portability/env";
import type { Locks } from "../portability/locks";
import { restoreCopy } from "../portability/restore";
import { itemHash } from "../portability/hash";
import { clone, fileWith, readJson, textOf } from "../portability/test-world";
import { approveVersion, discardDraftVersion, promoteBlockDraft } from "./authoring";
import { scopedStore } from "./context";
import { bindingFor, checkVersion, governorFor, loadLibrary, promotableBlocks, promotionBlockers } from "./runtime";
import { NAMESPACE, readRecord, writeRecord, type KeyValueStore } from "./storage";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const UNKNOWN = /block information can’t be read/;

function memory() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
}
const locks: Locks = { ifAvailable: async (_n, work) => ({ granted: true, value: await work() }), exclusive: async (_n, work) => work() };
let base: ReturnType<typeof memory>;
beforeEach(() => {
  base = memory();
  (globalThis as { window?: unknown }).window = { localStorage: base };
});
afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

async function restored(edit?: (section: Record<string, any>) => Promise<void>) {
  const section = clone(readJson("../portability/fixtures/shadcn.compositions-section.json")) as Record<string, any>;
  if (edit) await edit(section);
  const text = textOf(fileWith("shadcn", section));
  const o = await restoreCopy(text, { base, locks, plan: receivingEnv(), now: () => new Date("2026-12-18T12:00:00.000Z"), newId: () => "restored-rd5", wait: async () => {}, add: addProjectEntry, provenance: async () => ({}), digest: async () => "0".repeat(64) });
  if (o.kind !== "restored") throw new Error(JSON.stringify(o));
  const ctx = { kind: "project" as const, id: o.id, name: o.name, referenceId: "shadcn" as const };
  const binding = bindingFor(ctx);
  const store = scopedStore(base, ctx) as KeyValueStore;
  return { id: o.id, binding, store, promotionsKey: `${NAMESPACE}project.${o.id}.promotions`, restoreKey: `${NAMESPACE}project.${o.id}.restore` };
}

describe("A6.3b RD-5: a restored project whose promotions record is later missing fails closed", () => {
  it("the gate holds every composition of the project (a promoted draft and an ordinary one), with the unreadable-record reason", async () => {
    const p = await restored();
    base.removeItem(p.promotionsKey);
    const loaded = await loadLibrary(p.store, { binding: p.binding });
    const ordinary = loaded.library.get("delete-account", 3)!;
    const promoted = loaded.library.get("guide-steps", 1)!;
    expect(await promotionBlockers(loaded, ordinary)).toEqual([expect.stringMatching(UNKNOWN)]);
    expect(await promotionBlockers(loaded, promoted)).toEqual([expect.stringMatching(UNKNOWN)]);
    expect(await promotionBlockers(loaded, loaded.library.get("delete-account", 2)!), "a finalized version too").toEqual([expect.stringMatching(UNKNOWN)]);
  });

  it("the real approval refuses, and nothing is written", async () => {
    const p = await restored();
    base.removeItem(p.promotionsKey);
    const loaded = await loadLibrary(p.store, { binding: p.binding });
    const governor = await governorFor("none", undefined, "0.9.1", p.binding);
    const draft = loaded.library.get("delete-account", 3)!;
    const before = new Map(base.data);
    const r = await approveVersion(loaded, governor, "delete-account", 3, await checkVersion(governor, draft, null), p.store);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(UNKNOWN);
    expect(new Map(base.data)).toEqual(before);
  });

  it("promote and discard do not write a promotions record in its place", async () => {
    const p = await restored();
    base.removeItem(p.promotionsKey);
    const loaded = await loadLibrary(p.store, { binding: p.binding });
    const block = (await promotableBlocks(p.binding)).find((b) => b.id === "guide-steps")!;
    const made = await promoteBlockDraft(loaded, block, p.binding.label, p.store);
    expect(made.ok).toBe(false);
    expect(base.getItem(p.promotionsKey)).toBeNull();
    await discardDraftVersion(loaded, "guide-steps", 1, p.store);
    expect(base.getItem(p.promotionsKey)).toBeNull();
  });

  it("once a promotions record reads again, the existing rules decide again", async () => {
    const p = await restored();
    const kept = base.getItem(p.promotionsKey)!;
    base.removeItem(p.promotionsKey);
    const loaded = await loadLibrary(p.store, { binding: p.binding });
    expect(await promotionBlockers(loaded, loaded.library.get("delete-account", 3)!)).toEqual([expect.stringMatching(UNKNOWN)]);
    base.setItem(p.promotionsKey, kept);
    expect(await promotionBlockers(loaded, loaded.library.get("delete-account", 3)!)).toEqual([]);
    expect((await promotionBlockers(loaded, loaded.library.get("guide-steps", 1)!)).length).toBeGreaterThan(0);
    expect(await promotionBlockers(loaded, loaded.library.get("guide-steps", 1)!)).not.toEqual([expect.stringMatching(UNKNOWN)]);
  });
});

describe("A6.3b RD-5, negative controls: a genuinely absent record is unchanged (A6.3-D6)", () => {
  it("the same project without its restore record: a missing promotions record is never promoted, as before", async () => {
    const p = await restored();
    base.removeItem(p.promotionsKey);
    base.removeItem(p.restoreKey);
    const loaded = await loadLibrary(p.store, { binding: p.binding });
    expect(await promotionBlockers(loaded, loaded.library.get("delete-account", 3)!)).toEqual([]);
  });

  it("a project made here (no restore record) with no promotions record can promote, as before", async () => {
    const ctx = { kind: "project" as const, id: "made-here", name: "Made here", referenceId: "shadcn" as const };
    const binding = bindingFor(ctx);
    const store = scopedStore(base, ctx) as KeyValueStore;
    expect(readRecord("promotions", store).status).toBe("missing");
    const loaded = await loadLibrary(store, { binding });
    const block = (await promotableBlocks(binding)).find((b) => b.id === "guide-steps")!;
    expect((await promoteBlockDraft(loaded, block, binding.label, store)).ok).toBe(true);
  });

  it("a restored project with its promotions record present is unchanged", async () => {
    const p = await restored();
    const loaded = await loadLibrary(p.store, { binding: p.binding });
    expect(await promotionBlockers(loaded, loaded.library.get("delete-account", 3)!)).toEqual([]);
    expect(writeRecord("promotions", readRecord("promotions", p.store).value, p.store).ok).toBe(true);
  });
});

describe("A6.3b R13: a promoted draft whose block this build lacks stays closed in the restored project", () => {
  it("the copy names a block this build does not bundle: the draft restores, and its gate holds it", async () => {
    const p = await restored(async (section) => {
      const item = section.items.find((i: { composition: string }) => i.composition === "guide-steps");
      item.promotedFrom = { ...item.promotedFrom, block: "retired-steps" };
      delete item.itemHash;
      item.itemHash = await itemHash(item);
    });
    const loaded = await loadLibrary(p.store, { binding: p.binding });
    const promoted = loaded.library.get("guide-steps", 1)!;
    expect(promoted, "the draft arrived").toBeTruthy();
    const blockers = await promotionBlockers(loaded, promoted);
    expect(blockers.length, "held by its gate").toBeGreaterThan(0);
    expect(blockers).toContain("The block it was promoted from (retired-steps v1) is not available, so its actions cannot be checked.");
    // Control: the same copy with the block this build has. Held too (by the items it must resolve), but not for
    // a missing block: the reason above is the missing block's.
    base = memory();
    (globalThis as { window?: unknown }).window = { localStorage: base };
    const control = await restored();
    const loadedControl = await loadLibrary(control.store, { binding: control.binding });
    const held = await promotionBlockers(loadedControl, loadedControl.library.get("guide-steps", 1)!);
    expect(held.length).toBeGreaterThan(0);
    expect(held.join(" ")).not.toContain("is not available");
  });
});
