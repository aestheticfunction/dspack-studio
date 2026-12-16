/**
 * A6.2 tests only: a world of stored records, written through the workspace's own validators into stores in memory,
 * the way the architecture checkpoint's probe built its fixtures (A6.2-ARCHITECTURE.md, section 6; the probe's
 * recipe, re-written here). Nothing here is imported by a module that ships; only `*.test.ts` files in this directory
 * import it (a6-2-isolation.test.ts checks that).
 */
import { readFileSync } from "node:fs";
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { contractDigest } from "@dspack-studio/composer-core/blocks";
import { buildProjectExport, type ProjectExport } from "../../app/project-portability";
import type { Flow } from "../../app/flows";
import { promoteBlockFrom } from "../workspace/authoring";
import { scopedStore, type ReferenceId as WorkspaceReference, type WorkspaceContext } from "../workspace/context";
import { bindingFor, definitionIssues, promotableBlocks, type Binding } from "../workspace/runtime";
import { KEYS, NAMESPACE, readRecord, writeRecord, type KeyValueStore, type RecordKind } from "../workspace/storage";
import type { PackagedReferences, ReferenceId } from "./contract";
import type { PlanEnv } from "./plan";

export type Json = Record<string, any>;
export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const here = (path: string) => new URL(path, import.meta.url);
export const readJson = (path: string): any => JSON.parse(readFileSync(here(path), "utf8"));
export const readText = (path: string): string => readFileSync(here(path), "utf8");
export const ARCHITECTURE_EVIDENCE = "../../../../docs/repositioning/d1-publication/functional/a6-2-architecture-evidence/";

/* ------------------------------------------------------------------ stores */

/** A base store in memory that records every key read and every key written. */
export function memory() {
  const data = new Map<string, string>();
  const reads: string[] = [];
  const writes: string[] = [];
  const store = {
    getItem: (k: string) => (reads.push(k), data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void (writes.push(k), data.set(k, String(v))),
    removeItem: (k: string) => void (writes.push(k), data.delete(k)),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
  return { data, reads, writes, store };
}
export type Memory = ReturnType<typeof memory>;

export const project = (id: string, referenceId: WorkspaceReference): WorkspaceContext => ({ kind: "project", id, name: id, referenceId });
export const scoped = (base: Memory, id: string, reference: ReferenceId) => scopedStore(base.store, project(id, reference)) as KeyValueStore & { project: string };
export const binding = (reference: ReferenceId): Binding => bindingFor(project("a6-2", reference));
export const reader = (store: KeyValueStore | null) => (kind: "versions" | "drafts" | "promotions" | "conversions") => readRecord(kind, store);

export function write(kind: RecordKind, value: unknown, store: KeyValueStore): void {
  const r = writeRecord(kind, value as never, store);
  if (!r.ok) throw new Error(`${kind}: ${r.reason}`);
}
/** An envelope written as stored text, past the validator: for states older builds and other tabs leave behind. */
export const raw = (store: KeyValueStore, kind: RecordKind, data: unknown) => store.setItem(KEYS[kind], JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version: 1, data }));

/* ------------------------------------------------------------------ definitions */

const packagedSidecar = () => readJson("../compositions/astryx.compositions.json");
export const astryxPackaged = (id: string, version: number): Json => clone(packagedSidecar().compositions.find((c: Json) => c.id === id && c.version === version));

const dialog = (props?: Json) => ({
  component: "alert-dialog",
  id: "confirm-delete",
  ...(props ? { props } : {}),
  children: [
    { component: "alert-dialog-trigger", children: [{ component: "button", props: { variant: "destructive" }, text: "Delete account" }] },
    {
      component: "alert-dialog-content",
      children: [
        { component: "alert-dialog-title", text: "Delete your account?" },
        { component: "alert-dialog-description", text: "This cannot be undone." },
        { component: "alert-dialog-footer", children: [{ component: "alert-dialog-cancel", text: "Cancel" }, { component: "alert-dialog-action", text: "Delete account" }] },
      ],
    },
  ],
});
/** A shadcn/ui composition: version 1 without, and later versions with, the `actionVariant` F2 added. */
export const deleteAccount = (version: number, status: "draft" | "approved", props?: Json, name = "Delete account"): Json => ({
  id: "delete-account",
  version,
  status,
  name,
  summary: "Confirm deleting the account.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [{ name: "confirm_delete", node: "confirm-delete", states: ["start"], consequential: true }],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Danger zone" }] }, { component: "card-content", children: [dialog(props)] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
});

/* ------------------------------------------------------------------ the two projects of the fixtures */

export const PROJECT_ID: Record<ReferenceId, string> = { astryx: "proj-astryx", shadcn: "proj-shadcn" };
export const AT = "2026-12-14T10:02:11.000Z";
export const EXPANSION = "0ddba11f".repeat(8);

/** The Astryx project: hotel-search v1 and hotel-results v1, v2 finalized; hotel-results v3, conversion-review and a promoted records-table as drafts. */
export async function writeAstryx(store: KeyValueStore): Promise<void> {
  const authored = astryxPackaged("conversion-review", 1);
  // A4: designer-authored fields that happen to be named status, approval and value.
  authored.data[0].props.push(
    { name: "status", type: "string", required: true, minLength: 1, maxLength: 20 },
    { name: "approval", type: "string", required: true, minLength: 1, maxLength: 20 },
    { name: "value", type: "string", required: true, minLength: 1, maxLength: 20 },
  );
  Object.assign(authored.scenarios[0].data.estimate, { status: "approved", approval: "pending", value: "42" });
  const b = binding("astryx");
  const block = (await promotableBlocks(b)).find((x) => x.id === "records-table")!;
  const promoted = promoteBlockFrom(block, b.label, new Set(["hotel-search", "hotel-results", "conversion-review"])).composition;
  write("versions", { approved: [{ ...astryxPackaged("hotel-search", 1), status: "approved" }, { ...astryxPackaged("hotel-results", 1), status: "approved" }, { ...astryxPackaged("hotel-results", 2), status: "approved" }], retired: ["sentinel-retired@9"] }, store);
  write("drafts", { drafts: [{ ...astryxPackaged("hotel-results", 2), version: 3, status: "draft", name: "Hotel results (wider)" }, { ...authored, status: "draft" }, promoted] }, store);
  write("promotions", { promoted: [{ composition: promoted.id, block: "records-table", version: 1, reference: b.label }] }, store);
  write("conversions", { converted: [{ composition: "conversion-review", screen: { id: "ex.review", name: "Review the conversion" }, project: PROJECT_ID.astryx, at: AT, surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } }] }, store);
}

/** The shadcn/ui project: delete-account v1, v2 finalized and v3 a draft, converted; guide-steps promoted from a Build surface. */
export async function writeShadcn(store: KeyValueStore): Promise<void> {
  const b = binding("shadcn");
  const block = (await promotableBlocks(b)).find((x) => x.id === "guide-steps")!;
  const promoted = promoteBlockFrom(block, b.label, new Set(["delete-account"])).composition;
  write("versions", { approved: [deleteAccount(1, "approved"), deleteAccount(2, "approved", { actionVariant: "destructive" })], retired: [] }, store);
  write("drafts", { drafts: [deleteAccount(3, "draft", { actionVariant: "destructive" }, "Delete account (clearer)"), promoted] }, store);
  write("promotions", { promoted: [{ composition: promoted.id, block: "guide-steps", version: 1, reference: b.label, source: { surface: "chat.example-1", expansionDigest: EXPANSION } }] }, store);
  write("conversions", { converted: [{ composition: "delete-account", screen: { id: "danger-zone", name: "Danger zone" }, project: PROJECT_ID.shadcn, at: AT, surface: { form: "sha256:loader-json/1", sha256: "cd".repeat(32) } }] }, store);
}

/** The project the pre-F2 build saved: delete-account v1 finalized and v2 a draft, both without `actionVariant`. */
export function writePreF2(store: KeyValueStore): void {
  write("versions", { approved: [deleteAccount(1, "approved")], retired: [] }, store);
  write("drafts", { drafts: [deleteAccount(2, "draft", undefined, "Delete account (clearer)")] }, store);
}

/* ------------------------------------------------------------------ records the saver must never open */

export const SENTINEL = {
  approval: "a1".repeat(32),
  withdrawal: "b2".repeat(32),
  commitment: "c3".repeat(32),
  authority: "sentinel-authority-record",
  checkEvidence: "sentinel-check-evidence",
  session: "sentinel-runtime-session",
  event: "sentinel-runtime-event",
  typed: "sentinel-typed-value",
  preference: "sentinel-preference",
  journey: "sentinel-journey",
  retired: "sentinel-retired",
  retiredDraft: "sentinel-retired-draft",
  otherProject: "sentinel-other-project",
  sample: "sentinel-sample",
  preserved: "sentinel-preserved-copy",
} as const;

/**
 * Plants a sentinel in every record the saver must never read: approvals and check evidence, the withdrawal and
 * authorization record, authority and runtime keys, a commitment, every device preference, retired packaged-draft
 * state, a `.preserved` copy, another project's and the Sample's authored records.
 */
export function plantSentinels(base: Memory, id: string, reference: ReferenceId): void {
  const store = scoped(base, id, reference);
  const pins = { contractSha256: SENTINEL.approval, profileSha256: SENTINEL.approval, toolchainSha256: SENTINEL.approval, interactionSha256: SENTINEL.approval, compositionSha256: SENTINEL.approval, composition: "sentinel-approved", version: 1, messageVersion: "1.0" };
  write("approvals", { records: [{ composition: "sentinel-approved", version: 1, compositionSha256: SENTINEL.approval, pins, scenarios: [{ id: "sentinel-check-evidence", expect: "ok", outcome: "ok", matches: true }] }] }, store);
  write("authorization", { withdrawn: [{ composition: "sentinel-withdrawn", version: 1, compositionSha256: SENTINEL.withdrawal, origin: "device" }] }, store);
  write("library", { composition: "sentinel-preference", version: 1, scenario: null, state: null, panel: "inspector" }, store);
  write("journeyPlace", { place: { journey: SENTINEL.journey, step: "sentinel-step", at: 3 } }, store);
  // Global preferences (not scoped): view, appearance, onboarding, the build introduction and the context.
  write("view", { library: true }, base.store);
  write("onboarding", { dismissed: true }, base.store);
  write("buildIntro", { dismissed: true }, base.store);
  write("context", { kind: "project", id }, base.store);
  base.store.setItem(`${NAMESPACE}project.${id}.commitment.sentinel`, JSON.stringify({ typed: SENTINEL.typed, commitment: SENTINEL.commitment }));
  base.store.setItem(`${NAMESPACE}project.${id}.authority`, JSON.stringify({ approved: [SENTINEL.authority] }));
  base.store.setItem(`${NAMESPACE}project.${id}.session`, JSON.stringify({ session: SENTINEL.session, events: [SENTINEL.event] }));
  base.store.setItem(`${NAMESPACE}project.${id}.versions.preserved`, JSON.stringify({ approved: [SENTINEL.preserved] }));
  // Another project's and the Sample's authored records, with retired packaged-draft state among them.
  const other = scoped(base, "proj-other", reference);
  write("drafts", { drafts: [{ ...deleteAccount(1, "draft"), id: SENTINEL.otherProject }] }, other);
  write("versions", { approved: [{ ...astryxPackaged("hotel-search", 1), status: "approved", id: SENTINEL.sample }], retired: [`${SENTINEL.retiredDraft}@1`] }, base.store);
}

/** Every key of the project's own four records: the only keys a saver may read. */
export const fourKeys = (id: string) => ["versions", "drafts", "promotions", "conversions"].map((k) => `${NAMESPACE}project.${id}.${k}`);

/* ------------------------------------------------------------------ files */

const exampleIds = (contract: Json): string[] => ((contract.examples ?? []) as Json[]).map((e) => String(e.id));
export const TWELVE_STEPS = (contract: Json): Flow[] => {
  const ids = exampleIds(contract);
  return [{ id: "flow.flow-1", name: "Twelve steps", steps: Array.from({ length: 12 }, (_, i) => ({ id: `step-${i + 1}`, title: `Step ${i + 1}`, surfaceId: ids[i % ids.length]! })) }] as unknown as Flow[];
};

/** A complete project file, as the architecture's fixtures were assembled: the shared exporter's output and the section. */
export function fileWith(reference: ReferenceId, section: unknown, vocab?: { contract: Json; profile: Json }): Json {
  const b = binding(reference);
  // Copies: a test that edits the file's vocabulary must never edit the packaged contract the binding holds.
  const contract = clone(vocab?.contract ?? (b.contract as Json));
  const file: ProjectExport = buildProjectExport({
    name: reference === "astryx" ? "Astryx pilot copy" : "shadcn pilot copy",
    description: "A synthetic project for the A6.2 checkpoint.",
    vocab: { contract, profile: clone(vocab?.profile ?? (b.profile as Json)), previewRegistry: reference },
    exportedAt: "2026-12-16T00:00:00.000Z",
    flows: TWELVE_STEPS(contract),
  });
  return section === undefined ? (file as Json) : { ...file, compositions: section };
}
export const textOf = (file: Json) => JSON.stringify(file, null, 2) + "\n";

/* ------------------------------------------------------------------ the real pre-F2 shadcn/ui */

type Op = { op: "remove" | "replace"; path: Array<string | number>; value?: unknown };
const apply = (doc: Json, ops: Op[]): Json => {
  const out = clone(doc);
  for (const { op, path, value } of ops) {
    const parent = path.slice(0, -1).reduce((o: any, k) => o[k], out);
    const key = path[path.length - 1]!;
    if (op === "remove") delete parent[key];
    else parent[key] = clone(value);
  }
  return out;
};

/**
 * The pre-F2 shadcn/ui vocabulary and a binding with it: this build's packaged files with F2 reversed
 * (fixtures/pre-f2-shadcn.reverse.json). `preF2()` checks the result's digests equal the real pre-F2 ones.
 */
export async function preF2() {
  const reverse = readJson("./fixtures/pre-f2-shadcn.reverse.json");
  const now = binding("shadcn");
  const contract = apply(now.contract as Json, reverse.contract.operations);
  const profile = apply(now.profile as Json, reverse.profile.operations);
  const digests = { contract: await contractDigest(contract as never), profile: await contractDigest(profile as never) };
  if (digests.contract !== reverse.contract.sha256 || digests.profile !== reverse.profile.sha256) throw new Error(`pre-F2 vocabulary not reproduced: ${JSON.stringify(digests)}`);
  const old: Binding = { ...now, contract, profile, baseSha256: reverse.contract.sha256 };
  return { contract, profile, binding: old, baseSha256: reverse.contract.sha256 as string };
}

/** The planner's environment of a build whose packaged shadcn/ui is the given binding (the pre-F2 build, for F20). */
export function envWith(packaged: PackagedReferences, shadcn: Binding): PlanEnv {
  return {
    packaged: { ...packaged, shadcn: { ...packaged.shadcn, baseSha256: shadcn.baseSha256 } },
    opens: async (definition: CompositionDefinition, reference: ReferenceId) => (await definitionIssues(definition, reference === "shadcn" ? shadcn : binding("astryx"))).length === 0,
  };
}

/* ------------------------------------------------------------------ side effects */

/** Every browser global through which a module could reach storage, a database, the network or the page. */
export const BROWSER_GLOBALS = ["window", "document", "localStorage", "sessionStorage", "indexedDB", "fetch", "XMLHttpRequest", "WebSocket", "navigator"] as const;

/** Runs `run` with each named global replaced by a spy that records any use, and puts every one back afterwards. */
export async function withGlobalSpies<T>(names: readonly string[], run: () => Promise<T>): Promise<{ result: T; touched: string[] }> {
  const touched: string[] = [];
  const spy = (name: string): unknown =>
    new Proxy(function () {}, {
      get: (_t, p) => (touched.push(`${name}.${String(p)}`), spy(`${name}.${String(p)}`)),
      apply: () => void touched.push(`${name}()`),
      construct: () => (touched.push(`new ${name}`), {}),
    });
  const kept = names.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)] as const);
  for (const n of names) Object.defineProperty(globalThis, n, { value: spy(n), configurable: true, writable: true });
  try {
    return { result: await run(), touched };
  } finally {
    for (const [n, d] of kept) {
      if (d) Object.defineProperty(globalThis, n, d);
      else delete (globalThis as Record<string, unknown>)[n];
    }
  }
}
