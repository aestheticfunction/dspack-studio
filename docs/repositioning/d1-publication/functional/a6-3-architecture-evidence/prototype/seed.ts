/**
 * A6.3 ARCHITECTURE EVIDENCE ONLY. Synthetic projects for the browser experiments, written through the application's
 * own functions and validators into the real browser store. The recipes are those of
 * apps/composer/experimental/portability/test-world.ts (A6.2's tests), without its node:fs reads.
 */
import sidecar from "../../../../../../apps/composer/experimental/compositions/astryx.compositions.json";
import { createProject, saveExamplesDelta, type ExampleEntry } from "../../../../../../apps/composer/app/projects";
import { saveFlows, type Flow } from "../../../../../../apps/composer/app/flows";
import { promoteBlockFrom } from "../../../../../../apps/composer/experimental/workspace/authoring";
import { scopedStore, type WorkspaceContext } from "../../../../../../apps/composer/experimental/workspace/context";
import { bindingFor, promotableBlocks } from "../../../../../../apps/composer/experimental/workspace/runtime";
import { writeRecord, type KeyValueStore, type RecordKind } from "../../../../../../apps/composer/experimental/workspace/storage";

type Json = Record<string, any>;
type Reference = "astryx" | "shadcn";
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const packaged = (id: string, version: number): Json => clone((sidecar as Json).compositions.find((c: Json) => c.id === id && c.version === version));
const write = (kind: RecordKind, value: unknown, store: KeyValueStore) => {
  const r = writeRecord(kind, value as never, store);
  if (!r.ok) throw new Error(`${kind}: ${r.reason}`);
};

const dialog = (props?: Json) => ({
  component: "alert-dialog",
  id: "confirm-delete",
  ...(props ? { props } : {}),
  children: [
    { component: "alert-dialog-trigger", children: [{ component: "button", props: { variant: "destructive" }, text: "Delete account" }] },
    { component: "alert-dialog-content", children: [{ component: "alert-dialog-title", text: "Delete your account?" }, { component: "alert-dialog-description", text: "This cannot be undone." }, { component: "alert-dialog-footer", children: [{ component: "alert-dialog-cancel", text: "Cancel" }, { component: "alert-dialog-action", text: "Delete account" }] }] },
  ],
});
export const deleteAccount = (version: number, status: "draft" | "approved", props?: Json, name = "Delete account", id = "delete-account"): Json => ({
  id,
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

export interface SeedOptions {
  reference: Reference;
  name: string;
  /** The A6.2 fixture project's compositions (finalized versions, drafts, a promotion, a conversion). */
  fixture?: boolean;
  /** Further compositions, each with `finalized` finalized versions and one draft. */
  extra?: number;
  finalized?: number;
  /** Screens kept in Build, added to the packaged ones. */
  screens?: number;
  /** Journeys of twelve steps. */
  journeys?: number;
}

export async function seed(o: SeedOptions): Promise<{ id: string; context: WorkspaceContext }> {
  const p = createProject({ name: o.name, description: "A synthetic project for the A6.3 checkpoint.", source: { kind: "reference", referenceId: o.reference } });
  const context: WorkspaceContext = { kind: "project", id: p.id, name: p.name, referenceId: o.reference };
  const store = scopedStore(localStorage, context);
  const b = bindingFor(context);
  const approved: Json[] = [];
  const drafts: Json[] = [];
  const promoted: Json[] = [];
  const converted: Json[] = [];
  const AT = "2026-12-14T10:02:11.000Z";
  if (o.fixture && o.reference === "astryx") {
    const authored = packaged("conversion-review", 1);
    authored.data[0].props.push({ name: "status", type: "string", required: true, minLength: 1, maxLength: 20 }, { name: "approval", type: "string", required: true, minLength: 1, maxLength: 20 }, { name: "value", type: "string", required: true, minLength: 1, maxLength: 20 });
    Object.assign(authored.scenarios[0].data.estimate, { status: "approved", approval: "pending", value: "42" });
    const block = (await promotableBlocks(b)).find((x) => x.id === "records-table")!;
    const fromBlock = promoteBlockFrom(block, b.label, new Set(["hotel-search", "hotel-results", "conversion-review"])).composition;
    approved.push({ ...packaged("hotel-search", 1), status: "approved" }, { ...packaged("hotel-results", 1), status: "approved" }, { ...packaged("hotel-results", 2), status: "approved" });
    drafts.push({ ...packaged("hotel-results", 2), version: 3, status: "draft", name: "Hotel results (wider)" }, { ...authored, status: "draft" }, fromBlock);
    promoted.push({ composition: fromBlock.id, block: "records-table", version: 1, reference: b.label });
    converted.push({ composition: "conversion-review", screen: { id: "ex.review", name: "Review the conversion" }, project: p.id, at: AT, surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } });
  }
  if (o.fixture && o.reference === "shadcn") {
    const block = (await promotableBlocks(b)).find((x) => x.id === "guide-steps")!;
    const fromBlock = promoteBlockFrom(block, b.label, new Set(["delete-account"])).composition;
    approved.push(deleteAccount(1, "approved"), deleteAccount(2, "approved", { actionVariant: "destructive" }));
    drafts.push(deleteAccount(3, "draft", { actionVariant: "destructive" }, "Delete account (clearer)"), fromBlock);
    promoted.push({ composition: fromBlock.id, block: "guide-steps", version: 1, reference: b.label, source: { surface: "chat.example-1", expansionDigest: "0ddba11f".repeat(8) } });
    converted.push({ composition: "delete-account", screen: { id: "danger-zone", name: "Danger zone" }, project: p.id, at: AT, surface: { form: "sha256:loader-json/1", sha256: "cd".repeat(32) } });
  }
  const finalized = o.finalized ?? 2;
  for (let i = 1; i <= (o.extra ?? 0); i++) {
    const id = `synthetic-${i}`;
    for (let v = 1; v <= finalized + 1; v++) {
      const status = v <= finalized ? "approved" : "draft";
      const d = o.reference === "shadcn" ? deleteAccount(v, status, { actionVariant: "destructive" }, `Synthetic ${i}`, id) : { ...packaged("hotel-results", 2), id, version: v, status, name: `Synthetic ${i}` };
      (status === "approved" ? approved : drafts).push(d);
    }
  }
  // Provenance first, as the application writes it (authoring.ts).
  write("promotions", { promoted }, store);
  write("versions", { approved, retired: [] }, store);
  write("drafts", { drafts }, store);
  if (converted.length > 0) write("conversions", { converted }, store);

  const base = ((b.contract as Json).examples ?? []) as ExampleEntry[];
  if ((o.screens ?? 0) > 0) {
    const kept: ExampleEntry[] = Array.from({ length: o.screens! }, (_, i) => ({ ...clone(base[i % base.length]!), id: `ex.kept-${i + 1}`, title: `Kept screen ${i + 1}` }));
    if (!saveExamplesDelta(p.id, kept)) throw new Error("screens: not saved");
  }
  if ((o.journeys ?? 0) > 0) {
    const ids = base.map((e) => String(e.id));
    const flows = Array.from({ length: o.journeys! }, (_, j) => ({ id: `flow.flow-${j + 1}`, name: `Twelve steps ${j + 1}`, steps: Array.from({ length: 12 }, (_, i) => ({ id: `step-${i + 1}`, title: `Step ${i + 1}`, surfaceId: ids[i % ids.length]! })) })) as unknown as Flow[];
    if (!saveFlows(p.id, flows)) throw new Error("journeys: not saved");
  }
  return { id: p.id, context };
}

/** Sizes, in UTF-16 code units (the unit of `String.length`), of every key that belongs to a project id. */
export function sizes(id: string): { keys: Record<string, number>; total: number } {
  const keys: Record<string, number> = {};
  let total = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.includes(id)) {
      const n = k.length + (localStorage.getItem(k) ?? "").length;
      keys[k.replace(id, "<id>")] = n;
      total += n;
    }
  }
  return { keys, total };
}
