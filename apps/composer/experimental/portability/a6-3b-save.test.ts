/**
 * A6.3b: Save a copy (A6.3-ARCHITECTURE.md sections 9.1, 9.3, 9.4 and 11.1, as qualified by A6.3-D8 and D9; A6.3b.md
 * RD-9). Written before the implementation, against the declared interface (failing first).
 *
 * Rows: R19 and R24 in unit form, R25, N1, N21 (the saver's side), N22; A6.3-D8 and D9.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { REFERENCES } from "../../app/demo-data";
import { addProjectEntry } from "../../app/project-registry";
import { buildProjectExport, exportFilename } from "../../app/project-portability";
import type { StoredProject } from "../../app/projects";
import { NAMESPACE, readRecord } from "../workspace/storage";
import { packagedReferences, receivingEnv } from "./env";
import type { Locks } from "./locks";
import { planRestore } from "./plan";
import { restoreCopy } from "./restore";
import { inputsOf, prepareCopy, type Prepared, type SaveDeps } from "./save-copy";
import { clone, envWith, fileWith, memory, PROJECT_ID, plantSentinels, preF2, readJson, scoped, SENTINEL, textOf, TWELVE_STEPS, writeShadcn, writeAstryx, type Json, type Memory } from "./test-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const REGISTRY = "composer.projects.v1";
const AT = new Date("2026-12-18T12:00:00.000Z");
let m: Memory;
let hook: (key: string) => void;
let base: Memory["store"];
beforeEach(() => {
  m = memory();
  hook = () => {};
  base = {
    getItem: (k: string) => (hook(k), m.store.getItem(k)),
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

const deps = (): SaveDeps => ({ base, now: () => AT, packaged: packagedReferences(), references: REFERENCES as never });
const entry = (id: string, source: StoredProject["source"], name = "Pilot"): StoredProject => ({ id, name, description: "A pilot project.", source, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 });
const KEPT = { id: "chat.kept-1", name: "Kept screen", intent: "chat", surface: { root: "r", components: [] } };

async function madeHere(reference: "astryx" | "shadcn" = "shadcn") {
  const id = PROJECT_ID[reference];
  m.store.setItem(REGISTRY, JSON.stringify([entry(id, { kind: "reference", referenceId: reference })]));
  m.store.setItem(`composer.project.examples.${id}`, JSON.stringify([KEPT]));
  m.store.setItem(`composer.project.flows.${id}`, JSON.stringify(TWELVE_STEPS(REFERENCES[reference]!.contract as Json)));
  await (reference === "astryx" ? writeAstryx : writeShadcn)(scoped(m, id, reference));
  return id;
}
const ready = (p: Prepared) => {
  if (p.kind !== "ready") throw new Error(`not ready: ${JSON.stringify(p).slice(0, 400)}`);
  return p;
};

describe("A6.3b: a copy of a project made here (R24 in unit form, R25)", () => {
  for (const reference of ["astryx", "shadcn"] as const) {
    it(`${reference}: the copy holds the section; its counts are the file's own; it plans back accepted; the text is the file itself`, async () => {
      const id = await madeHere(reference);
      const p = ready(await prepareCopy(id, deps()));
      const file = JSON.parse(p.text);
      expect(p.text).toBe(JSON.stringify(file, null, 2));
      expect(p.filename).toBe(exportFilename("Pilot"));
      expect(p.bytes).toBe(new TextEncoder().encode(p.text).length);
      expect([file.name, file.description, file.exportedAt]).toEqual(["Pilot", "A pilot project.", AT.toISOString()]);
      expect(file.compositions.reference).toBe(reference);
      const versions = file.compositions.items.flatMap((i: Json) => i.versions);
      expect(p.counts.compositions).toBe(file.compositions.items.length);
      expect(p.counts.finalized + p.counts.drafts).toBe(versions.length);
      expect(p.counts.finalized).toBe(file.compositions.items.reduce((n: number, i: Json) => n + i.finalized.length, 0));
      expect(p.counts.promoted).toBe(file.compositions.items.filter((i: Json) => i.promotedFrom).length);
      expect(p.counts.converted).toBe(file.compositions.items.filter((i: Json) => i.convertedFrom).length);
      expect([p.counts.screens, p.counts.journeys]).toEqual([1, 1]);
      expect(p.counts.designSystemExamples).toBe(((REFERENCES[reference]!.contract as Json).examples ?? []).length);
      expect(p.details).toMatchObject({ reference, baseSha256: packagedReferences()[reference].baseSha256, previousBases: [], incomplete: false, hashForm: "sha256:json-stringify/1" });
      expect(p.qualifications).toEqual([]);
      const plan = await planRestore(p.text, receivingEnv());
      if (!plan.ok) throw new Error(plan.error);
      expect([plan.report.section, plan.report.refused]).toEqual(["accepted", []]);
      expect(p.names).toMatchObject(Object.fromEntries(file.compositions.items.map((i: Json) => [i.composition, i.versions.at(-1).definition.name])));
    });
  }

  it("N1: sentinels planted everywhere a copy must not read appear nowhere in it; the saver reads only the project's own keys", async () => {
    const id = await madeHere("shadcn");
    plantSentinels(m, id, "shadcn");
    m.reads.length = 0;
    const p = ready(await prepareCopy(id, deps()));
    for (const [name, value] of Object.entries(SENTINEL)) expect(p.text.includes(value), name).toBe(false);
    const allowed = new Set([REGISTRY, ...["vocab", "examples", "flows", "blocks"].map((k) => `composer.project.${k}.${id}`), ...["versions", "drafts", "promotions", "conversions", "restore"].map((k) => `${NAMESPACE}project.${id}.${k}`)]);
    expect([...new Set(m.reads)].filter((k) => !allowed.has(k))).toEqual([]);
  });

  it("a qualification (conversions unreadable) still makes a copy, and says so", async () => {
    const id = await madeHere("shadcn");
    m.store.setItem(`${NAMESPACE}project.${id}.conversions`, "{cut");
    const p = ready(await prepareCopy(id, deps()));
    expect(p.qualifications).toEqual([{ code: "conversions-not-included", status: "malformed" }]);
  });

  it("R25, N22: a project that cannot be saved faithfully is blocked; the fallback is today's export exactly, named apart (A6.3-D9)", async () => {
    const id = await madeHere("shadcn");
    m.store.setItem(`${NAMESPACE}project.${id}.drafts`, "{cut");
    const p = await prepareCopy(id, deps());
    if (p.kind !== "blocked") throw new Error(p.kind);
    expect(p.stops).toEqual([{ code: "content-unreadable", record: "drafts", status: "malformed" }]);
    const ref = REFERENCES.shadcn!;
    const today = buildProjectExport({
      name: "Pilot",
      description: "A pilot project.",
      vocab: { contract: { ...ref.contract, examples: [...((ref.contract.examples as Json[]) ?? []), KEPT] }, profile: ref.profile, previewRegistry: (ref.manifest?.previewRegistry ?? "wireframe") as never },
      exportedAt: AT.toISOString(),
      flows: TWELVE_STEPS(ref.contract as Json),
      blockProvenance: {},
    });
    expect(p.fallback.text).toBe(JSON.stringify(today, null, 2));
    expect("compositions" in JSON.parse(p.fallback.text)).toBe(false);
    expect(p.fallback.filename).toBe("pilot-screens-and-journeys.composerproject.json");
  });
});

describe("A6.3b: a copy of a restored project (R19 in unit form)", () => {
  const locks: Locks = { ifAvailable: async (_n, work) => ({ granted: true, value: await work() }), exclusive: async (_n, work) => work() };
  it("is saved with its binding, and carries the release history its restore recorded, unchanged by a second round", async () => {
    const old = await preF2();
    const section = readJson("./fixtures/shadcn-pre-f2.compositions-section.json");
    const text = textOf(fileWith("shadcn", clone(section), { contract: old.contract, profile: old.profile }));
    let n = 0;
    const restore = (t: string) =>
      restoreCopy(t, { base, locks, plan: receivingEnv(), now: () => AT, newId: () => `restored-${++n}`, wait: async () => {}, add: addProjectEntry, provenance: async () => ({}), digest: async () => "0".repeat(64) });
    const first = await restore(text);
    if (first.kind !== "restored") throw new Error(JSON.stringify(first));
    const p1 = ready(await prepareCopy(first.id, deps()));
    const s1 = JSON.parse(p1.text).compositions;
    expect(s1.baseSha256).toBe(packagedReferences().shadcn.baseSha256);
    expect(s1.previousBases).toEqual([old.baseSha256]);
    const second = await restore(p1.text);
    if (second.kind !== "restored") throw new Error(JSON.stringify(second));
    const s2 = JSON.parse(ready(await prepareCopy(second.id, deps())).text).compositions;
    expect(s2.previousBases).toEqual([old.baseSha256]);
    expect(s2.items.map((i: Json) => i.versions.map((v: Json) => v.contentHash))).toEqual(s1.items.map((i: Json) => i.versions.map((v: Json) => v.contentHash)));
  });

  it("an unbound imported project is saved as today, with no compositions", async () => {
    m.store.setItem(REGISTRY, JSON.stringify([entry("imp-1", { kind: "imported" })]));
    m.store.setItem("composer.project.vocab.imp-1", JSON.stringify({ contract: REFERENCES.shadcn!.contract, profile: REFERENCES.shadcn!.profile, previewRegistry: "shadcn" }));
    const p = ready(await prepareCopy("imp-1", deps()));
    expect("compositions" in JSON.parse(p.text)).toBe(false);
    expect([p.details, p.counts.compositions]).toEqual([null, 0]);
  });

  it("RD-9: a repository project is not saved here (its Export is unchanged)", async () => {
    m.store.setItem(REGISTRY, JSON.stringify([entry("agent-1", { kind: "agent", path: "/x" })]));
    expect(await prepareCopy("agent-1", deps())).toEqual({ kind: "unavailable", why: "agent" });
    expect(await prepareCopy("nobody", deps())).toEqual({ kind: "unavailable", why: "not-found" });
  });
});

describe("A6.3b: the preview describes the bytes, as the project is now (A6.3-D8)", () => {
  it("a change during preparation is prepared again; the copy is of the project as it is now", async () => {
    const id = await madeHere("shadcn");
    const key = `${NAMESPACE}project.${id}.drafts`;
    let reads = 0;
    hook = (k) => {
      if (k === key && ++reads === 2) {
        const drafts = readRecord("drafts", scoped(m, id, "shadcn")).value.drafts.filter((d) => d.id !== "delete-account");
        m.store.setItem(key, JSON.stringify({ schema: "composer.experimental.workspace/drafts", version: 1, data: { drafts } }));
      }
    };
    const p = ready(await prepareCopy(id, deps()));
    expect(reads).toBeGreaterThan(3);
    const file = JSON.parse(p.text);
    expect(file.compositions.items.find((i: Json) => i.composition === "delete-account").versions.length).toBe(2);
    expect(p.inputs).toBe(inputsOf(id, base));
  });

  it("a project that keeps changing is not offered", async () => {
    const id = await madeHere("shadcn");
    const key = `${NAMESPACE}project.${id}.conversions`;
    let n = 0;
    hook = (k) => {
      if (k === key) m.store.setItem(`composer.project.flows.${id}`, JSON.stringify([{ id: `f-${++n}`, name: "F", steps: [] }]));
    };
    expect(await prepareCopy(id, deps())).toEqual({ kind: "unsettled", name: "Pilot" });
  });

  it("the inputs change with the project's own keys and entry, and not with another project's", async () => {
    const id = await madeHere("shadcn");
    m.store.setItem(REGISTRY, JSON.stringify([...JSON.parse(m.store.getItem(REGISTRY)!), entry("other", { kind: "reference", referenceId: "astryx" })]));
    const before = inputsOf(id, base);
    m.store.setItem("composer.project.examples.other", "[]");
    m.store.setItem(`${NAMESPACE}project.other.drafts`, "{}");
    const list = JSON.parse(m.store.getItem(REGISTRY)!);
    list[1].lastOpenedAt = 99;
    m.store.setItem(REGISTRY, JSON.stringify(list));
    expect(inputsOf(id, base)).toBe(before);
    list[0].name = "Renamed";
    m.store.setItem(REGISTRY, JSON.stringify(list));
    expect(inputsOf(id, base)).not.toBe(before);
    const again = inputsOf(id, base);
    m.store.setItem(`${NAMESPACE}project.${id}.versions`, m.store.getItem(`${NAMESPACE}project.${id}.versions`)!.replace("delete-account", "delete-account"));
    expect(inputsOf(id, base)).toBe(again);
    m.store.setItem(`composer.project.blocks.${id}`, "{}");
    expect(inputsOf(id, base)).not.toBe(again);
  });

  // SW-1 (STALE-WRITES.md, section 11): opening a project writes when it was opened into its entry, a moment after the page shows it.
  it("when the project was last opened is no change of it, and not in the copy; everything a copy is made from still is", async () => {
    const id = await madeHere("shadcn");
    const set = (change: Json) => m.store.setItem(REGISTRY, JSON.stringify(JSON.parse(m.store.getItem(REGISTRY)!).map((e: Json) => ({ ...e, ...change }))));
    const before = inputsOf(id, base);
    const copy = ready(await prepareCopy(id, deps())).text;
    set({ lastOpenedAt: 99 });
    expect(inputsOf(id, base), "only opened").toBe(before);
    expect(ready(await prepareCopy(id, deps())).text, "the copy is the same, byte for byte").toBe(copy);
    // Opened again at every look: still no reason to call the project unsettled.
    let n = 100;
    hook = (k) => void (k === `composer.project.flows.${id}` && set({ lastOpenedAt: ++n }));
    expect(ready(await prepareCopy(id, deps())).inputs).toBe(before);
    expect(n).toBeGreaterThan(100);
    hook = () => {};

    const list = m.store.getItem(REGISTRY)!;
    for (const change of [{ name: "Renamed" }, { description: "Another description." }, { source: { kind: "reference", referenceId: "astryx" } }, { updatedAt: 2 }, { id: "another" }]) {
      set({ ...change, lastOpenedAt: 99 });
      expect(inputsOf(id, base), `its entry's ${Object.keys(change)[0]}`).not.toBe(before);
      m.store.setItem(REGISTRY, list);
    }
    const keys = [...["vocab", "examples", "flows", "blocks"].map((k) => `composer.project.${k}.${id}`), ...["versions", "drafts", "promotions", "conversions", "restore"].map((k) => `${NAMESPACE}project.${id}.${k}`)];
    for (const key of keys) {
      const was = m.store.getItem(key);
      m.store.setItem(key, `${was ?? ""} `);
      expect(inputsOf(id, base), key).not.toBe(before);
      if (was === null) m.store.removeItem(key);
      else m.store.setItem(key, was);
      expect(inputsOf(id, base), `${key}, as it was`).toBe(before);
    }
  });
});
