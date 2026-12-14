/**
 * A5 INDEPENDENT REVIEW (reviewer's probe; not part of the candidate). References across projects on one device, and a
 * reference whose definition is altered: what authorizeReference and resolve answer. Helpers copied from
 * project-agents.test.ts (the candidate's own), unchanged. Discovery is not extended; nothing here changes the candidate.
 */
import { type CompositionDefinition, type Host } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { approveVersion } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { scopedStore, type WorkspaceContext } from "./context";
import { authorizeReference, discover, resolve, type DiscoveryContext } from "./discovery";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { writeRecord, type KeyValueStore } from "./storage";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
type Json = Record<string, any>;

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

function memory(): KeyValueStore & { data: Map<string, string>; length: number; key(i: number): string | null; removeItem(k: string): void } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const ASTRYX: WorkspaceContext = { kind: "project", id: "a5000000-0000-4000-8000-000000000001", name: "Consultations", referenceId: "astryx" };
const ASTRYX_OTHER: WorkspaceContext = { kind: "project", id: "a5000000-0000-4000-8000-000000000003", name: "Another", referenceId: "astryx" };
const SHADCN: WorkspaceContext = { kind: "project", id: "a5000000-0000-4000-8000-000000000002", name: "Imports", referenceId: "shadcn" };



/** shadcn/ui: an import run's name and its rejected rows, and one consequential action. */
const IMPORT = (): CompositionDefinition =>
  ({
    id: "import-status",
    version: 1,
    status: "draft",
    name: "Import status",
    summary: "How an import run went, and a way to retry its rejected rows.",
    parameters: [],
    data: [
      { name: "runName", type: "string", required: true, minLength: 1, maxLength: 80 },
      { name: "rejected", type: "integer", required: true, minimum: 0, maximum: 100000 },
    ],
    inputs: [],
    actions: [{ name: "retry", node: "retry", states: ["start"], consequential: true }],
    states: [
      {
        id: "start",
        purpose: "status-feedback",
        guard: { always: true },
        template: {
          component: "card",
          children: [
            { component: "card-header", children: [{ component: "card-title", text: { $prop: "runName" } }] },
            { component: "card-content", children: [{ component: "alert", children: [{ component: "alert-title", text: { $concat: [{ $prop: "rejected" }, " rows rejected"] } }] }] },
            { component: "card-footer", children: [{ component: "button", id: "retry", text: "Retry rejected rows" }] },
          ],
        },
      },
    ],
    scenarios: [{ id: "march", title: "March run", data: { runName: "March customers", rejected: 12 }, expect: "ok" }],
  }) as unknown as CompositionDefinition;

/** A device and a project on it: its own scoped store and its own authority. */
interface Project {
  context: WorkspaceContext;
  store: KeyValueStore;
  shared: ReturnType<typeof sharedMemory>;
}
const projectOn = (base: ReturnType<typeof memory>, context: WorkspaceContext): Project => ({ context, store: scopedStore(base, context) as KeyValueStore, shared: sharedMemory() });

async function load(p: Project): Promise<LoadedLibrary> {
  return loadLibrary(p.store, { binding: bindingFor(p.context) });
}

/** The project's discovery context, as its workspace builds it: one host and check per version, at one A2UI version. */
async function contextOf(p: Project, loaded: LoadedLibrary, messageVersion: "0.9.1" | "1.0" = "0.9.1"): Promise<DiscoveryContext> {
  const governor = await governorFor("none", undefined, messageVersion, bindingFor(p.context));
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  return { loaded, hosts, checks, governor, authority: memoryAuthority(p.shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, p.shared.record.generation])) };
}

/** Write drafts into a project, as authoring does, and approve the ones named at an A2UI version, as a person does. */
async function withDrafts(p: Project, drafts: CompositionDefinition[], approve: string[] = [], messageVersion: "0.9.1" | "1.0" = "0.9.1"): Promise<LoadedLibrary> {
  expect(writeRecord("drafts", { drafts: drafts as never }, p.store).ok).toBe(true);
  let loaded = await load(p);
  expect(loaded.issues).toEqual([]);
  const governor = await governorFor("none", undefined, messageVersion, bindingFor(p.context));
  for (const id of approve) {
    const draft = loaded.library.get(id, 1)!;
    const r = await approveVersion(loaded, governor, id, 1, await checkVersion(governor, draft, null), p.store, memoryAuthority(p.shared));
    if (!r.ok) throw new Error(`${id}: ${r.reason}`);
    loaded = r.loaded;
  }
  return loaded;
}

/** Astryx: a heading, a repeated row that joins each slot's time with an optional venue, and a true-or-false field nothing reads. */
const SLOTS = (): CompositionDefinition =>
  ({
    id: "open-slots",
    version: 1,
    status: "draft",
    name: "Open slots",
    summary: "The open slots for a consultation, where each is held.",
    parameters: [],
    data: [
      { name: "heading", type: "string", required: true, minLength: 1, maxLength: 80 },
      { name: "slots", type: "array", required: true, maxItems: 20, items: { type: "object", props: [{ name: "time", type: "string", required: true, minLength: 1, maxLength: 80 }] } },
      { name: "remote", type: "boolean" },
      { name: "venue", type: "string", maxLength: 80 },
    ],
    inputs: [],
    actions: [],
    states: [
      {
        id: "start",
        purpose: "scheduling",
        guard: { always: true },
        template: {
          component: "card",
          children: [
            { component: "text", id: "title", props: { type: "display-3" }, text: { $prop: "heading" } },
            { $each: "slots", as: "slot", children: [{ component: "card", children: [{ component: "text", text: { $concat: [{ $prop: "slot.time" }, " at ", { $prop: "venue" }] } }] }] },
          ],
        },
      },
    ],
    scenarios: [
      { id: "two-slots", title: "Two slots", data: { heading: "Open slots", slots: [{ time: "Tuesday 10:00" }, { time: "Friday 09:30" }], venue: "Room 2" }, expect: "ok" },
      { id: "no-slots", title: "No slots", data: { heading: "Nothing open", slots: [] }, expect: "ok" },
    ],
  }) as unknown as CompositionDefinition;

const log = (k: string, v: unknown) => console.log(`A5R-REF ${k}: ${JSON.stringify(v)}`);

describe("A5 review: references across projects and altered definitions", () => {
  it("a reference from project P, used in project Q on the same device", async () => {
    const base = memory();
    const p = projectOn(base, ASTRYX);
    const q = projectOn(base, ASTRYX_OTHER);
    const lp = await withDrafts(p, [SLOTS()], ["open-slots"]);
    const cp = await contextOf(p, lp);
    const [ref] = (await discover(cp)).eligible.map((d) => d.reference);
    log("P's reference", ref);
    // Q has nothing: unknown.
    const lq0 = await load(q);
    const r0 = await authorizeReference(await contextOf(q, lq0), ref!);
    log("Q empty: authorizeReference", { ok: r0.ok, code: (r0 as any).code, reason: (r0 as any).reason });
    expect(r0).toMatchObject({ ok: false, code: "unknown" });
    // Q has its own open-slots v1 with a different summary: the same id and version, another definition: altered.
    const changed = { ...SLOTS(), summary: "Q's own open slots." } as CompositionDefinition;
    const lq1 = await withDrafts(q, [changed], ["open-slots"]);
    const r1 = await authorizeReference(await contextOf(q, lq1), ref!);
    log("Q with a different open-slots v1, approved: authorizeReference", { ok: r1.ok, code: (r1 as any).code, reason: (r1 as any).reason });
    expect(r1).toMatchObject({ ok: false, code: "altered" });
  });

  it("a byte-identical definition approved in another project resolves there under that project's own approval", async () => {
    const base = memory();
    const p = projectOn(base, ASTRYX);
    const q = projectOn(base, ASTRYX_OTHER);
    const lp = await withDrafts(p, [SLOTS()], ["open-slots"]);
    const [ref] = (await discover(await contextOf(p, lp))).eligible.map((d) => d.reference);
    const lq = await withDrafts(q, [SLOTS()], []);
    const cq = await contextOf(q, lq);
    const notApproved = await authorizeReference(cq, ref!);
    log("Q with the same definition as a draft: authorizeReference", { ok: notApproved.ok, code: (notApproved as any).code, reason: (notApproved as any).reason });
    const lq2 = await withDrafts(q, [SLOTS()], ["open-slots"]);
    const cq2 = await contextOf(q, lq2);
    const approved = await authorizeReference(cq2, ref!);
    log("Q with the same definition approved in Q: authorizeReference", { ok: approved.ok, code: (approved as any).code });
    const r = await resolve(cq2, ref!, { data: { heading: "Open", slots: [] } });
    log("Q: resolve P's reference", { ok: r.ok, code: (r as any).code });
    // Recorded, not asserted as right or wrong: a reference names a composition id, version and content hash, not a project.
  });
});
