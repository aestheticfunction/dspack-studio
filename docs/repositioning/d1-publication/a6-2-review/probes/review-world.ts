/**
 * A6.2 independent review: the reviewer's own world for the probes in this folder.
 *
 * Written by the reviewer. It does not import the candidate's `test-world.ts`, the architecture's prototype or the
 * architecture's probes. What it imports from the candidate is only what is under review (the seven portability
 * modules) and the integrated, unchanged modules they sit on (the storage reader and writer, the scoped store, the
 * workspace bindings and loader, the shared project parser and exporter, the definition parser).
 *
 * Hashing here is independent of `hash.ts`: `JSON.stringify` (the specification's S, section 5.3.1) and node:crypto,
 * not WebCrypto, with the reviewer's own manifest builder (A6.2-D1).
 *
 * The probes run from `apps/composer/review-probes/` of an isolated worktree of the candidate (see ../README.md).
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { convertScreen, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { buildProjectExport } from "../app/project-portability";
import { promoteBlockFrom } from "../experimental/workspace/authoring";
import { scopedStore, type WorkspaceContext } from "../experimental/workspace/context";
import { bindingFor, promotableBlocks, type Binding } from "../experimental/workspace/runtime";
import { KEYS, NAMESPACE, readRecord, writeRecord, type KeyValueStore, type RecordKind } from "../experimental/workspace/storage";

export type Json = Record<string, any>;
export type Ref = "astryx" | "shadcn";
export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/* ---------------------------------------------------------------- output */

export const OUT = process.env.REVIEW_OUT ?? "/tmp/review-out";
export function record(name: string, lines: string[]): void {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${name}`, lines.join("\n") + "\n");
}
/** A table of cases: every row is printed whether it holds or not; the probe fails afterwards if any row did not. */
export class Table {
  rows: string[] = [];
  failed = 0;
  constructor(public title: string) {
    this.rows.push(`# ${title}`);
  }
  note(text: string) {
    this.rows.push(text);
  }
  row(label: string, expected: unknown, got: unknown) {
    const e = JSON.stringify(expected);
    const g = JSON.stringify(got);
    const ok = e === g;
    if (!ok) this.failed++;
    this.rows.push(`${ok ? "ok  " : "FAIL"} | ${label} | ${ok ? g : `expected ${e} got ${g}`}`);
    return ok;
  }
  /** An observation with no expectation: recorded as found. */
  seen(label: string, got: unknown) {
    this.rows.push(`seen | ${label} | ${typeof got === "string" ? got : JSON.stringify(got)}`);
  }
  write(name: string) {
    this.rows.push(`## ${this.rows.filter((r) => r.startsWith("ok  ")).length} held, ${this.failed} did not`);
    record(name, this.rows);
  }
}

/* ---------------------------------------------------------------- independent hashing */

export const sha256 = (text: string): string => createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex");
/** H(v) by the specification: SHA-256 of the UTF-8 of JSON.stringify(v). Not hash.ts. */
export const H = (value: unknown): string => sha256(JSON.stringify(value));
/** The item manifest, built here from A6.2-D1's description. */
export const manifestOf = (item: Json): string =>
  JSON.stringify({
    composition: item.composition,
    versions: (item.versions as Json[]).map((v) => ({ version: v.definition.version, contentHash: v.contentHash })),
    finalized: item.finalized,
    promotedFrom: item.promotedFrom === undefined ? null : item.promotedFrom,
    convertedFrom: item.convertedFrom === undefined ? null : item.convertedFrom,
  });
/** Recompute both hashes of an item, as someone who edits a file and recomputes would. */
export function rehash(item: Json): Json {
  for (const v of item.versions) v.contentHash = H(v.definition);
  item.itemHash = sha256(manifestOf(item));
  return item;
}

/* ---------------------------------------------------------------- stores */

export interface Mem {
  data: Map<string, string>;
  reads: string[];
  writes: string[];
  store: KeyValueStore & { removeItem(k: string): void; key(i: number): string | null; readonly length: number };
}
/** A store in memory that logs every key read, written, removed or listed. */
export function mem(): Mem {
  const data = new Map<string, string>();
  const reads: string[] = [];
  const writes: string[] = [];
  const store = {
    getItem: (k: string) => (reads.push(k), data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void (writes.push(k), data.set(k, String(v))),
    removeItem: (k: string) => void (writes.push(`remove:${k}`), data.delete(k)),
    key: (i: number) => (reads.push(`key(${i})`), [...data.keys()][i] ?? null),
    get length() {
      reads.push("length");
      return data.size;
    },
  };
  return { data, reads, writes, store };
}
export const ctx = (id: string, referenceId: Ref): WorkspaceContext => ({ kind: "project", id, name: id, referenceId });
export const scoped = (m: Mem, id: string, ref: Ref) => scopedStore(m.store, ctx(id, ref)) as KeyValueStore & { project: string };
export const binding = (ref: Ref): Binding => bindingFor(ctx("review", ref));
export function put(kind: RecordKind, value: unknown, store: KeyValueStore): void {
  const r = writeRecord(kind, value as never, store);
  if (!r.ok) throw new Error(`${kind}: ${r.reason}`);
}
/** Stored text written past the validator: the states older builds and other tabs leave behind. */
export const putRaw = (store: KeyValueStore, kind: RecordKind, data: unknown, version = 1) => store.setItem(KEYS[kind], JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version, data }));
export const fourReader = (store: KeyValueStore | null) => (kind: "versions" | "drafts" | "promotions" | "conversions") => readRecord(kind, store);
export const projectKey = (id: string, kind: string) => `${NAMESPACE}project.${id}.${kind}`;

/* ---------------------------------------------------------------- definitions */

const sidecarPath = new URL("../experimental/compositions/astryx.compositions.json", import.meta.url);
export const astryxSidecar = (): Json => JSON.parse(readFileSync(sidecarPath, "utf8"));
export const packagedAstryx = (id: string, version: number): Json => clone(astryxSidecar().compositions.find((c: Json) => c.id === id && c.version === version));

/** Every example of a packaged contract that converts (A3), as a draft definition: real conversion output. */
export function convertedExamples(ref: Ref, limit = 200): CompositionDefinition[] {
  const contract = binding(ref).contract as Json;
  const out: CompositionDefinition[] = [];
  const taken = new Set<string>();
  const names = new Set<string>();
  for (const e of (contract.examples ?? []) as Json[]) {
    if (out.length >= limit) break;
    const r = convertScreen(
      { id: String(e.id), name: String(e.name ?? e.id), intent: String(e.intent ?? e.name ?? e.id), surface: e.surface },
      { contract, taken, names, rules: { ok: true }, block: null, sends: [], wireframed: [], undrawn: [] },
    );
    if (r.made) {
      out.push(r.definition);
      taken.add(r.definition.id);
      names.add(r.definition.name);
    }
  }
  return out;
}

/** Every promotable packaged block of a reference, promoted (slice D): real promotion output and its entry. */
export async function promotedBlocks(ref: Ref, taken: Set<string>): Promise<Array<{ definition: CompositionDefinition; entry: Json }>> {
  const b = binding(ref);
  const out: Array<{ definition: CompositionDefinition; entry: Json }> = [];
  for (const block of await promotableBlocks(b)) {
    const promoted = promoteBlockFrom(block, b.label, taken).composition as CompositionDefinition;
    taken.add(promoted.id);
    out.push({ definition: promoted, entry: { composition: promoted.id, block: block.id, version: block.version, reference: b.label } });
  }
  return out;
}

/** A small shadcn/ui composition the reviewer wrote: an alert dialog, with or without F2's `actionVariant`. */
export const dangerZone = (id: string, version: number, status: "draft" | "approved", f2: boolean, name = "Close workspace"): Json => ({
  id,
  version,
  status,
  name,
  summary: "Confirm closing the workspace.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [{ name: "confirm_close", node: "confirm-close", states: ["start"], consequential: true }],
  states: [
    {
      id: "start",
      purpose: "preference-settings",
      guard: { always: true },
      template: {
        component: "card",
        children: [
          { component: "card-header", children: [{ component: "card-title", text: "Workspace" }] },
          {
            component: "card-content",
            children: [
              {
                component: "alert-dialog",
                id: "confirm-close",
                ...(f2 ? { props: { actionVariant: "destructive" } } : {}),
                children: [
                  { component: "alert-dialog-trigger", children: [{ component: "button", props: { variant: "destructive" }, text: "Close workspace" }] },
                  {
                    component: "alert-dialog-content",
                    children: [
                      { component: "alert-dialog-title", text: "Close this workspace?" },
                      { component: "alert-dialog-description", text: "Everyone loses access." },
                      { component: "alert-dialog-footer", children: [{ component: "alert-dialog-cancel", text: "Keep it" }, { component: "alert-dialog-action", text: "Close workspace" }] },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
});

/* ---------------------------------------------------------------- worlds */

export const AT = "2026-11-02T08:15:30.250Z";
export const DIGEST = (c: string) => c.repeat(64 / c.length);

/**
 * The reviewer's Astryx project: three finalized versions and a draft above them of one composition (converted, from
 * a kept replay), a finalized single version, an A4-authored converted draft whose data has fields named status,
 * approval and value (converted, from a copy of an example), and a draft promoted from a real packaged block.
 */
export async function astryxWorld(store: KeyValueStore, project: string): Promise<void> {
  const b = binding("astryx");
  const results = (v: number, status: string, name = "Hotel results") => ({ ...packagedAstryx("hotel-results", v <= 2 ? v : 2), version: v, status, name });
  const authored = packagedAstryx("project-setup", 1);
  authored.data[0].props.push({ name: "status", type: "string", required: true, minLength: 1, maxLength: 24 }, { name: "approval", type: "string", required: true, minLength: 1, maxLength: 24 }, { name: "value", type: "string", required: true, minLength: 1, maxLength: 24 });
  for (const s of authored.scenarios) if (s.data?.estimate) Object.assign(s.data.estimate, { status: "approved", approval: "withdrawn", value: "review-value-ünï" });
  const block = (await promotableBlocks(b))[0]!;
  const promoted = promoteBlockFrom(block, b.label, new Set(["hotel-results", "hotel-search", "project-setup"])).composition;
  put("versions", { approved: [results(1, "approved"), results(2, "approved"), results(3, "approved", "Hotel results (three)"), { ...packagedAstryx("hotel-search", 1), status: "approved" }], retired: [] }, store);
  put("drafts", { drafts: [results(4, "draft", "Hotel results (four)"), { ...authored, status: "draft" }, promoted] }, store);
  put("promotions", { promoted: [{ composition: promoted.id, block: block.id, version: block.version, reference: b.label }] }, store);
  put(
    "conversions",
    {
      converted: [
        { composition: "project-setup", screen: { id: "kept.estimate", name: "Estimate, as kept" }, project, at: AT, surface: { form: "sha256:loader-json/1", sha256: DIGEST("5e") }, source: { kind: "example-copy", example: { id: "ex.estimate", name: "Estimate" }, system: { name: "Astryx", version: "0.1.4" } } },
        { composition: "hotel-results", screen: { id: "kept.results", name: "Results, as kept" }, project, at: AT, surface: { form: "sha256:loader-json/1", sha256: DIGEST("3b") }, source: { kind: "example-replay", example: { id: "ex.results", name: "Results" }, system: { name: "Astryx" } } },
      ],
    },
    store,
  );
}

/**
 * The reviewer's shadcn/ui project: `close-workspace` v1 (no actionVariant) and v2 (with it) finalized, v3 a draft,
 * converted; a draft promoted from a real packaged block with an accepted Build surface.
 */
export async function shadcnWorld(store: KeyValueStore, project: string): Promise<void> {
  const b = binding("shadcn");
  const block = (await promotableBlocks(b))[0]!;
  const promoted = promoteBlockFrom(block, b.label, new Set(["close-workspace"])).composition;
  put("versions", { approved: [dangerZone("close-workspace", 1, "approved", false), dangerZone("close-workspace", 2, "approved", true)], retired: [] }, store);
  put("drafts", { drafts: [dangerZone("close-workspace", 3, "draft", true, "Close workspace (plainer)"), promoted] }, store);
  put("promotions", { promoted: [{ composition: promoted.id, block: block.id, version: block.version, reference: b.label, source: { surface: "build.surface-7", expansionDigest: DIGEST("9c") } }] }, store);
  put("conversions", { converted: [{ composition: "close-workspace", screen: { id: "kept.workspace", name: "Workspace settings" }, project, at: AT, surface: { form: "sha256:loader-json/1", sha256: DIGEST("7a") } }] }, store);
}

/* ---------------------------------------------------------------- files */

/** Twelve steps over the contract's own examples. */
export function twelveSteps(contract: Json): Json[] {
  const ids = ((contract.examples ?? []) as Json[]).map((e) => String(e.id));
  return [{ id: "flow.review-journey", name: "Review journey", steps: Array.from({ length: 12 }, (_, i) => ({ id: `s${i + 1}`, title: `Stage ${i + 1}`, surfaceId: ids[(i * 3) % ids.length]! })) }];
}

/** A complete project file through the real, unchanged exporter, with `compositions` added as A6.3 would add it. */
export function projectFile(ref: Ref, section: unknown, vocab?: { contract: Json; profile: Json }, extra: Json = {}): Json {
  const b = binding(ref);
  const contract = clone(vocab?.contract ?? (b.contract as Json));
  const file = buildProjectExport({
    name: `Review copy (${ref})`,
    description: "A synthetic project for the independent A6.2 review.",
    vocab: { contract, profile: clone(vocab?.profile ?? (b.profile as Json)), previewRegistry: ref },
    exportedAt: "2026-12-16T12:00:00.000Z",
    flows: twelveSteps(contract) as never,
  }) as Json;
  return { ...file, ...extra, ...(section === undefined ? {} : { compositions: section }) };
}
export const text = (file: Json): string => JSON.stringify(file, null, 2) + "\n";

/** The genuine pre-F2 shadcn/ui contract, profile and blocks sidecar: `git show 92eac91^:<path>`, extracted by run.sh. */
export function preF2(): { contract: Json; profile: Json; blocks: Json } {
  const dir = process.env.REVIEW_F2OLD;
  if (!dir) throw new Error("REVIEW_F2OLD is not set");
  const read = (f: string) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8"));
  return { contract: read("shadcn-ui.dspack.json"), profile: read("shadcn-v3.profile.json"), blocks: read("shadcn-v3.blocks.json") };
}
