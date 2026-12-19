/**
 * A6.3b targeted corrections (A6-DECISIONS.md section 16; A6.3b.md section 22): F-1, F-2 and, for its data-preservation
 * boundary, F-3. Written before the corrections, against the reviewed head 6c9f2fe (failing first).
 *
 * C1, C6 (F-1): RD-5 reaches Save a copy. A restored project whose promotions record is missing is held by the gate;
 *   it is not prepared as ready either, but stopped by A6.2's own `promotions-unreadable` stop, with the
 *   screens-and-journeys file as the separate choice (A6.3-D9). For every state of the record, the save stops exactly
 *   when the gate cannot know.
 * C3, C4, C5: the controls. A restored project with its record saves as before; a project made here whose record is
 *   absent saves as before (A6.3-D6's genuine absence); an optional record's absence stops nothing.
 * C7 (F-2): the prepared copy carries every note and every qualification the saver returns (the review's mutants S04
 *   and S05).
 * C12 (F-3): around an exception after "staged" or after the registry add, nothing is removed; what the sweep removes
 *   after an exception while staging is only what never reached "staged" (A6.3-D3), as on any showing.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { REFERENCES } from "../../app/demo-data";
import { addProjectEntry } from "../../app/project-registry";
import type { StoredProject } from "../../app/projects";
import { scopedStore } from "../workspace/context";
import { bindingFor, loadLibrary, promotionBlockers, promotionsRead } from "../workspace/runtime";
import { NAMESPACE, readRecord, type KeyValueStore } from "../workspace/storage";
import { packagedReferences, receivingEnv } from "./env";
import { historyForSave } from "./history";
import type { Locks } from "./locks";
import { restoreCopy, sweepRestores, type RestoreDeps } from "./restore";
import { buildCompositionsSection } from "./save";
import { prepareCopy, type Prepared, type SaveDeps } from "./save-copy";
import { clone, deleteAccount, fileWith, memory, PROJECT_ID, readJson, scoped, textOf, TWELVE_STEPS, writeAstryx, writeShadcn, type Json, type Memory } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

type Ref = "astryx" | "shadcn";
const REFS: Ref[] = ["astryx", "shadcn"];
const REGISTRY = "composer.projects.v1";
const AT = new Date("2026-12-19T12:00:00.000Z");
const UNKNOWN = /block information can’t be read/;
const SECTION: Record<Ref, Json> = { astryx: readJson("./fixtures/astryx.compositions-section.json"), shadcn: readJson("./fixtures/shadcn.compositions-section.json") };
const PROMOTED: Record<Ref, string> = { astryx: "records-table", shadcn: "guide-steps" };

let m: Memory;
let failGet: (key: string) => boolean;
let base: Memory["store"];
let ids: number;
beforeEach(() => {
  m = memory();
  failGet = () => false;
  ids = 0;
  base = {
    getItem: (k: string) => {
      if (failGet(k)) throw new DOMException("refused", "UnknownError");
      return m.store.getItem(k);
    },
    setItem: (k: string, v: string) => m.store.setItem(k, v),
    removeItem: (k: string) => m.store.removeItem(k),
    key: (i: number) => m.store.key(i),
    get length() {
      return m.store.length;
    },
  };
  (globalThis as { window?: unknown }).window = { localStorage: base };
});
afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

const granting: Locks = { ifAvailable: async (_n, work) => ({ granted: true, value: await work() }), exclusive: async (_n, work) => work() };
const restoreDeps = (over: Partial<RestoreDeps> = {}): RestoreDeps => ({
  base,
  locks: granting,
  plan: receivingEnv(),
  now: () => AT,
  newId: () => `restored-${++ids}`,
  wait: async () => {},
  add: addProjectEntry,
  provenance: async () => ({}),
  digest: async () => "0".repeat(64),
  ...over,
});
const saveDeps = (): SaveDeps => ({ base, now: () => AT, packaged: packagedReferences(), references: REFERENCES as never });
const key = (id: string, kind: string) => `${NAMESPACE}project.${id}.${kind}`;
const storeOf = (id: string, ref: Ref) => scopedStore(base, { kind: "project", id, name: id, referenceId: ref }) as KeyValueStore;
const listed = () => (JSON.parse(m.store.getItem(REGISTRY) ?? "[]") as StoredProject[]).map((p) => p.id);
const keysOf = (id: string) => {
  const out: string[] = [];
  for (let i = 0; i < m.store.length; i++) {
    const k = m.store.key(i)!;
    if (k.endsWith(`.${id}`) || k.includes(`.project.${id}.`)) out.push(k);
  }
  return out.sort();
};
const snapshot = () => {
  const out = new Map<string, string>();
  for (let i = 0; i < m.store.length; i++) out.set(m.store.key(i)!, m.store.getItem(m.store.key(i)!)!);
  return out;
};

/** A project restored by the real restore from the design system's fixture copy (a block-made draft among its compositions). */
async function restored(ref: Ref, text = textOf(fileWith(ref, clone(SECTION[ref])))) {
  const o = await restoreCopy(text, restoreDeps());
  if (o.kind !== "restored") throw new Error(JSON.stringify(o));
  return o.id;
}
/** A project made here, with the records the real writers store (a promoted draft among them). */
async function madeHere(ref: Ref) {
  const id = PROJECT_ID[ref];
  m.store.setItem(REGISTRY, JSON.stringify([{ id, name: "Pilot", description: "A pilot project.", source: { kind: "reference", referenceId: ref }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]));
  m.store.setItem(`composer.project.flows.${id}`, JSON.stringify(TWELVE_STEPS(REFERENCES[ref]!.contract as Json)));
  await (ref === "astryx" ? writeAstryx : writeShadcn)(scoped(m, id, ref));
  return id;
}
/** The gate's blockers for the project's block-made draft. */
async function gateOf(id: string, ref: Ref) {
  const ctx = { kind: "project" as const, id, name: id, referenceId: ref };
  const loaded = await loadLibrary(storeOf(id, ref), { binding: bindingFor(ctx) });
  const draft = loaded.library.get(PROMOTED[ref], 1);
  if (!draft) throw new Error(`no ${PROMOTED[ref]} v1 in ${id}`);
  return promotionBlockers(loaded, draft);
}
const ready = (p: Prepared) => {
  if (p.kind !== "ready") throw new Error(`not ready: ${JSON.stringify(p).slice(0, 400)}`);
  return p;
};
const blocked = (p: Prepared) => {
  if (p.kind !== "blocked") throw new Error(`not blocked: ${p.kind}${p.kind === "ready" ? ` (promoted ${p.counts.promoted}, notes ${JSON.stringify(p.notes)})` : ""}`);
  return p;
};

/* ------------------------------------------------------------------ F-1 */

describe("C1 (F-1): a restored project whose promotions record is missing is not saved as ready", () => {
  for (const ref of REFS) {
    it(`${ref}: held by the gate (RD-5), and Save a copy stops with A6.2's own stop; the fallback is the screens-and-journeys file, with no compositions`, async () => {
      const id = await restored(ref);
      m.store.removeItem(key(id, "promotions"));
      expect(await gateOf(id, ref), "RD-5: the gate holds the block-made draft").toEqual([expect.stringMatching(UNKNOWN)]);
      const p = blocked(await prepareCopy(id, saveDeps()));
      expect(p.stops).toEqual([{ code: "promotions-unreadable", status: "expected-missing" }]);
      const fallback = JSON.parse(p.fallback.text);
      expect("compositions" in fallback).toBe(false);
      expect(p.fallback.filename).toMatch(/-screens-and-journeys\.composerproject\.json$/);
      expect(m.store.getItem(key(id, "promotions")), "Save a copy writes nothing").toBeNull();
    });
  }

  it("the only file Save a copy then offers holds nothing to approve: restored, it is a project with no compositions", async () => {
    const id = await restored("shadcn");
    m.store.removeItem(key(id, "promotions"));
    const p = blocked(await prepareCopy(id, saveDeps()));
    const again = await restoreCopy(p.fallback.text, restoreDeps());
    if (again.kind !== "restored") throw new Error(JSON.stringify(again));
    const entry = (JSON.parse(m.store.getItem(REGISTRY)!) as StoredProject[]).find((e) => e.id === again.id)!;
    expect((entry.source as { compositions?: unknown }).compositions).toBeUndefined();
    const store = storeOf(again.id, "shadcn");
    expect(readRecord("drafts", store).value.drafts).toEqual([]);
    expect(readRecord("versions", store).value.approved).toEqual([]);
  });
});

describe("C6 (F-1): for every state of a restored project's promotions record, Save a copy stops exactly when the gate cannot know", () => {
  const STATES = ["present", "missing", "malformed", "incompatible", "unavailable"] as const;
  const put = (id: string, state: (typeof STATES)[number], kept: string) => {
    const k = key(id, "promotions");
    if (state === "missing") m.store.removeItem(k);
    if (state === "malformed") m.store.setItem(k, "{cut");
    if (state === "incompatible") m.store.setItem(k, JSON.stringify({ ...JSON.parse(kept), version: 99 }));
    if (state === "unavailable") failGet = (x) => x === k;
  };
  for (const made of ["restored", "made here"] as const) {
    for (const state of STATES) {
      it(`${made}, record ${state}`, async () => {
        const id = made === "restored" ? await restored("shadcn") : await madeHere("shadcn");
        put(id, state, m.store.getItem(key(id, "promotions"))!);
        const gate = promotionsRead(storeOf(id, "shadcn")).status;
        const knows = gate === "ok" || gate === "missing";
        const p = await prepareCopy(id, saveDeps());
        const stop = p.kind === "blocked" ? p.stops.find((s) => s.code === "promotions-unreadable") : undefined;
        expect({ gate, saved: p.kind, stop }).toEqual(knows ? { gate, saved: "ready", stop: undefined } : { gate, saved: "blocked", stop: { code: "promotions-unreadable", status: gate } });
      });
    }
  }
});

describe("C3, C4, C5: the controls, unchanged by the correction", () => {
  for (const ref of REFS) {
    it(`C3 ${ref}: a restored project with its record is saved as ready; the promotion travels; restored again, the draft is still held`, async () => {
      const id = await restored(ref);
      const p = ready(await prepareCopy(id, saveDeps()));
      const item = JSON.parse(p.text).compositions.items.find((i: Json) => i.composition === PROMOTED[ref]);
      expect(item.promotedFrom).toBeTruthy();
      expect([p.qualifications, p.notes]).toEqual([[], []]);
      const again = await restored(ref, p.text);
      const blockers = await gateOf(again, ref);
      expect(blockers.length).toBeGreaterThan(0);
      expect(blockers).not.toEqual([expect.stringMatching(UNKNOWN)]);
    });

    it(`C4 ${ref}: a project made here whose promotions record is absent is saved as ready, as before (A6.3-D6)`, async () => {
      const id = await madeHere(ref);
      m.store.removeItem(key(id, "promotions"));
      expect(promotionsRead(storeOf(id, ref)).status).toBe("missing");
      const p = ready(await prepareCopy(id, saveDeps()));
      expect([p.counts.promoted, p.qualifications]).toEqual([0, []]);
    });
  }

  it("C5: a restored project whose optional conversions record is missing is saved as ready, with nothing stopped", async () => {
    const id = await restored("shadcn");
    m.store.removeItem(key(id, "conversions"));
    const p = ready(await prepareCopy(id, saveDeps()));
    expect([p.qualifications, p.notes, p.counts.converted]).toEqual([[], [], 0]);
    expect(JSON.parse(p.text).compositions.items.find((i: Json) => i.composition === PROMOTED.shadcn).promotedFrom).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ F-2 */

describe("C7 (F-2): the prepared copy carries every note and every qualification the saver returns", () => {
  /** The saver's own answer for the same records, as Save a copy hands them over. */
  async function saverOf(id: string, ref: Ref, restoredHistory: Parameters<typeof historyForSave>[1]) {
    const store = storeOf(id, ref);
    const packaged = packagedReferences()[ref];
    const vocab = REFERENCES[ref]!.contract as Json;
    return buildCompositionsSection({ reference: ref, baseSha256: packaged.baseSha256, history: historyForSave(packaged.baseSha256, restoredHistory), read: (kind) => readRecord(kind, store), packaged: packagedReferences(), vocabulary: { ...vocab, examples: JSON.parse(JSON.stringify(vocab.examples ?? [])) } });
  }

  it("every note: an identical duplicate, a leftover draft copy, and provenance without a composition for promotions and for conversions", async () => {
    const id = await madeHere("shadcn");
    const versions = JSON.parse(m.store.getItem(key(id, "versions"))!);
    versions.data.approved.push(clone(versions.data.approved[0]));
    m.store.setItem(key(id, "versions"), JSON.stringify(versions));
    const drafts = JSON.parse(m.store.getItem(key(id, "drafts"))!);
    drafts.data.drafts.push(deleteAccount(2, "draft", { actionVariant: "destructive" }));
    m.store.setItem(key(id, "drafts"), JSON.stringify(drafts));
    const promotions = JSON.parse(m.store.getItem(key(id, "promotions"))!);
    promotions.data.promoted.push({ ...promotions.data.promoted[0], composition: "ghost-promoted" });
    m.store.setItem(key(id, "promotions"), JSON.stringify(promotions));
    const conversions = JSON.parse(m.store.getItem(key(id, "conversions"))!);
    conversions.data.converted.push({ ...conversions.data.converted[0], composition: "ghost-converted" });
    m.store.setItem(key(id, "conversions"), JSON.stringify(conversions));

    const own = await saverOf(id, "shadcn", null);
    if (!own.ok) throw new Error(JSON.stringify(own.stops));
    expect(own.notes.map((n) => `${n.code}${"record" in n ? `:${n.record}` : ""}`).sort()).toEqual(["identical-duplicate:versions", "leftover-draft-copy", "provenance-without-composition:conversions", "provenance-without-composition:promotions"]);
    const p = ready(await prepareCopy(id, saveDeps()));
    expect(p.notes).toEqual(own.notes);
    expect(p.qualifications).toEqual(own.qualifications);
    expect(p.text).not.toContain("ghost-promoted");
    expect(p.text).not.toContain("ghost-converted");
  });

  it("every qualification: conversions not included, and incomplete release history", async () => {
    const id = await restored("shadcn");
    const record = JSON.parse(m.store.getItem(key(id, "restore"))!);
    record.data.base.incomplete = true;
    m.store.setItem(key(id, "restore"), JSON.stringify(record));
    m.store.setItem(key(id, "conversions"), "{cut");
    const r = readRecord("restore", storeOf(id, "shadcn"));
    if (r.status !== "ok" || !r.value.base) throw new Error("the restore record does not read");
    const own = await saverOf(id, "shadcn", { file: r.value.base.file, previous: r.value.base.previous, incomplete: r.value.base.incomplete });
    if (!own.ok) throw new Error(JSON.stringify(own.stops));
    expect(own.qualifications).toEqual([{ code: "conversions-not-included", status: "malformed" }, { code: "history-incomplete" }]);
    const p = ready(await prepareCopy(id, saveDeps()));
    expect(p.qualifications).toEqual(own.qualifications);
    expect(p.notes).toEqual(own.notes);
  });
});

/* ------------------------------------------------------------------ F-3's boundary */

describe("C12 (F-3): an exception inside a restore authorizes no uncertain cleanup", () => {
  const copy = () => textOf(fileWith("shadcn", clone(SECTION.shadcn)));
  const seedOther = () => {
    m.store.setItem(REGISTRY, JSON.stringify([{ id: "keep-me", name: "Kept", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]));
    m.store.setItem("composer.project.flows.keep-me", "[]");
    m.store.setItem(key("keep-me", "drafts"), '{"kept":true}');
  };
  const others = (id: string) => new Map([...snapshot()].filter(([k]) => !(k.endsWith(`.${id}`) || k.includes(`.project.${id}.`)) && k !== REGISTRY));

  it("after \"staged\", before the add (the registry lock cannot be had): it rejects; every copied key is kept; the sweep offers the restore and removes nothing", async () => {
    seedOther();
    const before = others("restored-1");
    const locks: Locks = { ifAvailable: granting.ifAvailable, exclusive: async () => Promise.reject(new TypeError("lock manager went away")) };
    await expect(restoreCopy(copy(), restoreDeps({ locks }))).rejects.toThrow("lock manager went away");
    const journal = readRecord("restoring", storeOf("restored-1", "shadcn"));
    if (journal.status !== "ok") throw new Error(journal.status);
    expect(journal.value.stage).toBe("staged");
    const kept = keysOf("restored-1");
    const text = new Map(kept.map((k) => [k, m.store.getItem(k)]));
    expect(listed()).not.toContain("restored-1");
    const rows = await sweepRestores(restoreDeps());
    expect(rows).toEqual([{ kind: "did-not-finish", id: "restored-1", name: expect.any(String), actions: true }]);
    expect(new Map(keysOf("restored-1").map((k) => [k, m.store.getItem(k)]))).toEqual(text);
    expect(others("restored-1")).toEqual(before);
  });

  it("after the registry add (the settling wait rejects): it rejects; the project stays listed with all its content; the sweep removes only the journal of a listed restore", async () => {
    seedOther();
    await expect(restoreCopy(copy(), restoreDeps({ wait: () => Promise.reject(new TypeError("timer failed")) }))).rejects.toThrow("timer failed");
    expect(listed()).toContain("restored-1");
    const content = keysOf("restored-1").filter((k) => !k.endsWith(".restoring"));
    const text = new Map(content.map((k) => [k, m.store.getItem(k)]));
    expect(await sweepRestores(restoreDeps())).toEqual([]);
    expect(new Map(keysOf("restored-1").map((k) => [k, m.store.getItem(k)]))).toEqual(text);
    expect(listed()).toContain("restored-1");
  });

  it("while staging (the digest rejects): it rejects; the sweep removes, under the held lock, only what never reached \"staged\" and was never listed", async () => {
    seedOther();
    const before = others("restored-1");
    await expect(restoreCopy(copy(), restoreDeps({ digest: () => Promise.reject(new TypeError("no digest")) }))).rejects.toThrow("no digest");
    const journal = readRecord("restoring", storeOf("restored-1", "shadcn"));
    expect(journal.status === "ok" && journal.value.stage).toBe("staging");
    expect(listed()).not.toContain("restored-1");
    expect(await sweepRestores(restoreDeps())).toEqual([]);
    expect(keysOf("restored-1")).toEqual([]);
    expect(others("restored-1")).toEqual(before);
  });
});
