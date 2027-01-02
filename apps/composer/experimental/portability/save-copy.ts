/**
 * A6.3b: Save a copy (A6.3-ARCHITECTURE.md sections 9.1, 9.3, 9.4 and 11.1, as qualified by A6.3-D8 and D9; A6.3b.md
 * RD-9).
 *
 * A6.2's saver is the boundary: this module decides nothing about compositions. It reads the project's stored state,
 * hands the saver its four records, and assembles the file once. The dialog's counts, qualifications and notes come from
 * that same prepared object, so what the designer is shown and the bytes downloaded cannot disagree.
 *
 * - Stored state only, for the open project as for any other (RD-9): what this session holds and has not kept is not in
 *   the copy, and the dialog says so.
 * - A6.3-D8: the raw text of every key the copy is made from is snapshotted before and after preparing; if it changed,
 *   the copy is prepared again (at most three times). At download it is compared once more: changed, nothing downloads.
 * - A6.3-D9: a project the saver stops on gets no copy; the separately chosen fallback is exactly today's export.
 * - RD-5 (correction F-1): the promotions record is read as the gate reads it (`promotionsRead`), so a restored project
 *   whose record is missing is stopped as for one that cannot be read, never saved as if nothing had been promoted.
 * - What it never reads (A6.2-D5, 9.4): approvals, authorization and withdrawals, check evidence, the authority, sessions,
 *   commitments, preferences, the restore journal, the notice dismissal, any other project's keys and the Sample's.
 */
import { REFERENCES } from "../../app/demo-data";
import { loadBlockProvenance } from "../../app/block-provenance";
import { loadFlows } from "../../app/flows";
import { buildProjectExport, exportFilename } from "../../app/project-portability";
import { loadExamplesDelta, loadVocab, mergeExamples, type PreviewRegistry, type ProjectVocab, type StoredProject } from "../../app/projects";
import { PROJECT_ID, scopedStore } from "../workspace/context";
import { promotionsRead } from "../workspace/runtime";
import { browserStore, NAMESPACE, readRecord, type KeyValueStore, type ReadResult, type StoredPromotions } from "../workspace/storage";
import { HASH_FORM, REFERENCE_IDS, type PackagedReferences, type ReferenceId } from "./contract";
import { packagedReferences } from "./env";
import { historyForSave, type RestoredHistory } from "./history";
import type { Base } from "./restore";
import { buildCompositionsSection, type SaveNote, type SaveQualification, type SaveStop } from "./save";

export interface SaveDeps {
  base: Base;
  now: () => Date;
  packaged: PackagedReferences;
  references: Record<string, { contract: Record<string, unknown>; profile: Record<string, unknown>; manifest?: { previewRegistry?: string } | null }>;
}

export interface CopyCounts {
  screens: number;
  designSystemExamples: number;
  journeys: number;
  compositions: number;
  finalized: number;
  drafts: number;
  promoted: number;
  converted: number;
}

export interface CopyDetails {
  reference: ReferenceId;
  label: string;
  baseSha256: string;
  previousBases: string[];
  incomplete: boolean;
  hashForm: string;
}

/**
 * What stopped a save: A6.2's saver's stops, and RD-5's state of a restored project's promotions record, which the saver
 * is handed as unreadable (correction F-1) and which the technical details name as it is.
 */
export type CopyStop = SaveStop | { code: "promotions-unreadable"; status: "expected-missing" };

export type Prepared =
  | { kind: "unavailable"; why: "not-found" | "agent" | "vocabulary" }
  | { kind: "ready"; name: string; text: string; filename: string; bytes: number; counts: CopyCounts; qualifications: SaveQualification[]; notes: SaveNote[]; details: CopyDetails | null; names: Record<string, string>; inputs: string }
  | { kind: "blocked"; name: string; stops: CopyStop[]; names: Record<string, string>; fallback: { text: string; filename: string; bytes: number }; inputs: string }
  | { kind: "unsettled"; name: string };

const REGISTRY = "composer.projects.v1";
const ATTEMPTS = 3;
/** RD-5's missing record, as the saver is handed it: one it cannot read (its status is replaced in the stop it causes). */
const EXPECTED_MISSING: ReadResult<StoredPromotions> = { status: "unavailable", value: { promoted: [] } };

const read = (base: Base, key: string): string => {
  try {
    return base.getItem(key) ?? "<absent>";
  } catch {
    return "<unreadable>";
  }
};
function entryOf(base: Base, id: string): StoredProject | null | "unreadable" {
  try {
    const parsed: unknown = JSON.parse(base.getItem(REGISTRY) ?? "[]");
    if (!Array.isArray(parsed)) return "unreadable";
    const found = parsed.find((e) => !!e && typeof e === "object" && (e as { id?: unknown }).id === id);
    return (found as StoredProject | undefined) ?? null;
  } catch {
    return "unreadable";
  }
}
const contextOf = (id: string) => ({ kind: "project" as const, id, name: "", referenceId: "astryx" as const });

/**
 * A6.3-D8: the raw text of everything a copy of this project is made from: its registry entry, its plain keys and its
 * four records and restore record. Compared as text, so it needs no second parser. Another project's keys, and another
 * project's entry in the same list, are not part of it.
 */
export function inputsOf(id: string, base: Base): string {
  const entry = entryOf(base, id);
  return JSON.stringify([
    // When it was last opened is not part of a copy: a project that was only opened, here or in another tab, has not changed.
    entry === "unreadable" ? "<unreadable>" : JSON.stringify(entry && { ...entry, lastOpenedAt: undefined }),
    ...["vocab", "examples", "flows", "blocks"].map((k) => read(base, `composer.project.${k}.${id}`)),
    ...["versions", "drafts", "promotions", "conversions", "restore"].map((k) => read(base, `${NAMESPACE}project.${id}.${k}`)),
  ]);
}

const bytesOf = (text: string) => new TextEncoder().encode(text).length;
const fallbackName = (name: string) => exportFilename(name).replace(/\.composerproject\.json$/, "-screens-and-journeys.composerproject.json");
type Example = { id: string };
const examplesOf = (contract: Record<string, unknown>): Example[] => ((contract.examples as unknown[] | undefined) ?? []).filter((e): e is Example => !!e && typeof e === "object" && typeof (e as { id?: unknown }).id === "string");

/** The outer file's vocabulary, as Export reads a closed project today: a reference's contract with the kept delta, or the stored one. */
function vocabularyOf(project: StoredProject, deps: SaveDeps): { vocab: ProjectVocab; screens: number; designSystemExamples: number } | null {
  if (project.source.kind === "reference") {
    const ref = deps.references[project.source.referenceId];
    if (!ref) return null;
    const base = examplesOf(ref.contract);
    const merged = mergeExamples(base as never, loadExamplesDelta(project.id));
    const baseIds = new Set(base.map((e) => e.id));
    const kept = merged.filter((e) => !baseIds.has(e.id)).length;
    return { vocab: { contract: { ...ref.contract, examples: merged }, profile: ref.profile, previewRegistry: (ref.manifest?.previewRegistry ?? "wireframe") as PreviewRegistry }, screens: kept, designSystemExamples: merged.length - kept };
  }
  if (project.source.kind === "imported") {
    const stored = loadVocab(project.id);
    if (!stored) return null;
    const merged = mergeExamples(examplesOf(stored.contract) as never, loadExamplesDelta(project.id));
    return { vocab: { ...stored, contract: { ...stored.contract, examples: merged } }, screens: merged.length, designSystemExamples: 0 };
  }
  return null;
}

/** The packaged reference a copy's compositions are bound to: a reference project's own, or what a restore recorded. */
function referenceOf(project: StoredProject): ReferenceId | null {
  const source = project.source as { kind: string; referenceId?: unknown; compositions?: { reference?: unknown } };
  const ref = source.kind === "reference" ? source.referenceId : source.kind === "imported" ? source.compositions?.reference : undefined;
  return (REFERENCE_IDS as readonly unknown[]).includes(ref) ? (ref as ReferenceId) : null;
}

async function prepareOnce(id: string, deps: SaveDeps): Promise<Exclude<Prepared, { kind: "unsettled" }>> {
  const project = entryOf(deps.base, id);
  if (project === "unreadable" || project === null || !PROJECT_ID.test(id)) return { kind: "unavailable", why: "not-found" };
  if (project.source.kind === "agent") return { kind: "unavailable", why: "agent" };
  const outer = vocabularyOf(project, deps);
  if (!outer) return { kind: "unavailable", why: "vocabulary" };
  const flows = loadFlows(id);
  const blockProvenance = loadBlockProvenance(id);
  const exportedAt = deps.now().toISOString();
  const file = buildProjectExport({ name: project.name, description: project.description, vocab: outer.vocab, exportedAt, flows, blockProvenance });
  const plainText = JSON.stringify(file, null, 2);
  const counts: CopyCounts = { screens: outer.screens, designSystemExamples: outer.designSystemExamples, journeys: flows.length, compositions: 0, finalized: 0, drafts: 0, promoted: 0, converted: 0 };
  const reference = referenceOf(project);
  if (!reference) {
    return { kind: "ready", name: project.name, text: plainText, filename: exportFilename(project.name), bytes: bytesOf(plainText), counts, qualifications: [], notes: [], details: null, names: {}, inputs: "" };
  }
  const store = scopedStore(deps.base, contextOf(id)) as KeyValueStore;
  const restoreRecord = readRecord("restore", store);
  const restored: RestoredHistory =
    restoreRecord.status === "missing" ? null : restoreRecord.status === "ok" ? (restoreRecord.value.base ? { file: restoreRecord.value.base.file, previous: restoreRecord.value.base.previous, incomplete: restoreRecord.value.base.incomplete } : null) : "unreadable";
  const packaged = deps.packaged[reference];
  const history = historyForSave(packaged.baseSha256, restored);
  // A6.3b correction F-1 (RD-5 reaches Save a copy): the promotions record as the gate and its writers read it. For a
  // project a restore made, a missing record is not a genuine absence; the saver is handed it as a record that cannot be
  // read, so A6.2's own stop and the dialog's blocked state apply, with the screens-and-journeys file the separate choice
  // (A6.3-D9). Every other project, and every other record, reads exactly as before.
  const expectedMissing = promotionsRead(store).status === "expected-missing";
  const records = { versions: readRecord("versions", store), drafts: readRecord("drafts", store), promotions: expectedMissing ? EXPECTED_MISSING : readRecord("promotions", store), conversions: readRecord("conversions", store) };
  const names: Record<string, string> = {};
  for (const d of [...records.versions.value.approved, ...records.drafts.value.drafts].sort((a, b) => a.version - b.version)) names[d.id] = d.name;
  const result = await buildCompositionsSection({ reference, baseSha256: packaged.baseSha256, history, read: (kind) => records[kind], packaged: deps.packaged, vocabulary: outer.vocab.contract });
  if (!result.ok) {
    // The technical details name the record's real state, so a missing record is told apart from one that does not parse.
    const stops: CopyStop[] = result.stops.map((s) => (expectedMissing && s.code === "promotions-unreadable" ? { code: "promotions-unreadable", status: "expected-missing" } : s));
    return { kind: "blocked", name: project.name, stops, names, fallback: { text: plainText, filename: fallbackName(project.name), bytes: bytesOf(plainText) }, inputs: "" };
  }
  for (const item of result.section.items) names[item.composition] = item.versions.at(-1)?.definition.name ?? names[item.composition] ?? item.composition;
  const text = JSON.stringify({ ...file, compositions: result.section }, null, 2);
  return {
    kind: "ready",
    name: project.name,
    text,
    filename: exportFilename(project.name),
    bytes: bytesOf(text),
    counts: { ...counts, compositions: result.counts.compositions, finalized: result.counts.finalized, drafts: result.counts.drafts, promoted: result.counts.promoted, converted: result.counts.converted },
    qualifications: result.qualifications,
    notes: result.notes,
    details: { reference, label: packaged.label, baseSha256: result.section.baseSha256, previousBases: [...(result.section.previousBases ?? [])], incomplete: result.section.previousBasesIncomplete === true, hashForm: HASH_FORM },
    names,
    inputs: "",
  };
}

/**
 * Prepare the copy, once its inputs held still across the preparation (A6.3-D8). The returned object is the whole truth
 * of the dialog: its text is what downloads, its counts and sentences are taken from the same result.
 */
export async function prepareCopy(id: string, deps: SaveDeps): Promise<Prepared> {
  let name = "";
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const before = inputsOf(id, deps.base);
    const prepared = await prepareOnce(id, deps);
    const after = inputsOf(id, deps.base);
    if (prepared.kind === "unavailable") return prepared;
    name = prepared.name;
    if (before === after) return { ...prepared, inputs: after };
  }
  return { kind: "unsettled", name };
}

/** The browser download of exactly the prepared text. The browser gives no signal that it reached the disk. */
export function downloadCopy(text: string, filename: string): void {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function browserSaveDeps(): SaveDeps | null {
  const base = browserStore() as Base | null;
  if (!base) return null;
  return { base, now: () => new Date(), packaged: packagedReferences(), references: REFERENCES as unknown as SaveDeps["references"] };
}
