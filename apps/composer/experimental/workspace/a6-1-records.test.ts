/**
 * A6.1, M1 (docs/repositioning/d1-publication/functional/A6.1.md; A6-ARCHITECTURE.md, section 12.1): every existing
 * stored record kind still reads `ok` after A6.1, and a load rewrites nothing, a stored definition this build cannot open
 * included.
 *
 * A characterization, written with the implementation: A6.1 changes no record schema, envelope or version (storage.ts
 * is byte-identical to main's), so before A6.1 this held too. What it guards is the new path: the loader now keeps an
 * unopenable definition aside (G2) and must still never write while loading. Every record is written by the workspace's
 * own writer, the one main has, with the values its operations write.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { scopedStore, type WorkspaceContext } from "./context";
import { promoteBlockDraft } from "./authoring";
import { bindingFor, loadLibrary, promotableBlocks } from "./runtime";
import { KEYS, readRecord, writeRecord, type KeyValueStore, type RecordKind } from "./storage";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

type System = "shadcn" | "astryx";
const ID: Record<System, string> = { shadcn: "a6100000-0b5e-4b8a-9f2c-1e7d4a5b6c21", astryx: "a6100000-0b5e-4b8a-9f2c-1e7d4a5b6c22" };
const project = (system: System): WorkspaceContext => ({ kind: "project", id: ID[system], name: "A6.1 M1", referenceId: system });
const TEMPLATE: Record<System, object> = {
  shadcn: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] },
  astryx: { component: "card", children: [{ component: "text", props: { type: "display-3" }, text: "Newsletter" }] },
};
const PURPOSE: Record<System, string> = { shadcn: "preference-settings", astryx: "structured-editing" };
const definition = (system: System, id: string, version: number, status: "draft" | "approved") =>
  ({ id, version, status, name: id, summary: "A synthetic composition.", parameters: [], data: [], inputs: [], actions: [], states: [{ id: "start", purpose: PURPOSE[system], guard: { always: true }, template: structuredClone(TEMPLATE[system]) }], scenarios: [{ id: "example", data: {}, expect: "ok" }] }) as unknown as CompositionDefinition;

function memory() {
  const data = new Map<string, string>();
  const store: KeyValueStore & { writes: number } = { writes: 0, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void (store.writes++, data.set(k, String(v))) };
  return { data, store };
}

for (const system of ["shadcn", "astryx"] as const) {
  describe(`A6.1 M1 (${system} project): existing records read ok, and a load writes nothing`, () => {
    it("every record kind, with content, an unopenable draft and an unopenable finalized version among them", async () => {
      const { data, store: base } = memory();
      const store = scopedStore(base, project(system))!;
      const other: System = system === "shadcn" ? "astryx" : "shadcn";
      // Every kind with the value a fresh workspace writes for it, then the authoring records with content.
      const empty = memory().store;
      for (const kind of Object.keys(KEYS) as RecordKind[]) expect(writeRecord(kind, readRecord(kind, empty).value as never, store).ok, kind).toBe(true);
      expect(writeRecord("versions", { approved: [definition(system, "kept-final", 1, "approved"), definition(other, "final-from-elsewhere", 1, "approved")], retired: [] }, store).ok).toBe(true);
      expect(writeRecord("drafts", { drafts: [definition(system, "kept-final", 2, "draft"), definition(other, "from-elsewhere", 1, "draft")] }, store).ok).toBe(true);
      const binding = bindingFor(project(system));
      const first = await loadLibrary(store, { world: "sample", binding });
      const promoted = await promoteBlockDraft(first, (await promotableBlocks(binding))[0]!, binding.label, store);
      expect(promoted.ok).toBe(true);
      const before = new Map(data);
      const writes = base.writes;
      // Loading, twice, and reading every kind: nothing is written, and every record reads ok.
      const loaded = await loadLibrary(store, { world: "sample", binding });
      await loadLibrary(store, { world: "sample", binding });
      for (const kind of Object.keys(KEYS) as RecordKind[]) expect(readRecord(kind, store).status, kind).toBe("ok");
      expect(base.writes, "no write during a load").toBe(writes);
      expect(new Map(data)).toEqual(before);
      // The new path is the one exercised: both unopenable definitions are kept aside, and reported as kept.
      expect(loaded.stored.unopened?.drafts.map((c) => c.id)).toEqual(["from-elsewhere"]);
      expect(loaded.stored.unopened?.approved.map((c) => c.id)).toEqual(["final-from-elsewhere"]);
      expect(loaded.issues.filter((i) => i.includes("kept as stored"))).toHaveLength(2);
      expect(loaded.issues.some((i) => i.startsWith("finalized version final-from-elsewhere@1 on this device was left out of the library and kept as stored"))).toBe(true);
    });
  });
}
