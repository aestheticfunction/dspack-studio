/**
 * A6.3 ARCHITECTURE EVIDENCE ONLY. A disposable prototype of how "Save a copy…" would assemble its file from the
 * integrated functions, so that the summary a designer reads and the bytes downloaded are one prepared object.
 * Not the A6.3 implementation; imported by nothing in apps/ or packages/.
 */
import { buildProjectExport } from "../../../../../../apps/composer/app/project-portability";
import { getProject, loadExamplesDelta, loadVocab, mergeExamples, type ExampleEntry, type ProjectVocab } from "../../../../../../apps/composer/app/projects";
import { loadFlows } from "../../../../../../apps/composer/app/flows";
import { blockProvenanceKey, loadBlockProvenance } from "../../../../../../apps/composer/app/block-provenance";
import { scopedStore, type WorkspaceContext } from "../../../../../../apps/composer/experimental/workspace/context";
import { bindingFor } from "../../../../../../apps/composer/experimental/workspace/runtime";
import { NAMESPACE, readRecord } from "../../../../../../apps/composer/experimental/workspace/storage";
import { buildCompositionsSection } from "../../../../../../apps/composer/experimental/portability/save";
import { packagedReferences } from "../../../../../../apps/composer/experimental/portability/env";
import { historyForSave, type RestoredHistory } from "../../../../../../apps/composer/experimental/portability/history";
import { recordKey, REGISTRY } from "./restore";

type Reference = "astryx" | "shadcn";
const FOUR = ["versions", "drafts", "promotions", "conversions"] as const;

/** The bound reference of a project: a packaged-reference project, or a restored one that names its binding. */
export function boundReference(source: { kind: string; referenceId?: string; compositions?: { reference?: unknown } }): Reference | null {
  const r = source.kind === "reference" ? source.referenceId : source.kind === "imported" ? source.compositions?.reference : undefined;
  return r === "astryx" || r === "shadcn" ? r : null;
}

/** The raw text of every key the prepared copy was made from: what must be unchanged at the moment of download. */
export function inputs(id: string, ls: Storage = localStorage): Record<string, string | null> {
  const keys = [`composer.project.vocab.${id}`, `composer.project.examples.${id}`, `composer.project.flows.${id}`, blockProvenanceKey(id), ...FOUR.map((k) => `${NAMESPACE}project.${id}.${k}`), recordKey(id)];
  const out: Record<string, string | null> = {};
  for (const k of keys) out[k] = ls.getItem(k);
  // Only this project's entry, not the whole list: another project's rename is not a change to this copy.
  try {
    const entry = (JSON.parse(ls.getItem(REGISTRY) ?? "[]") as Array<{ id?: string; name?: string; description?: string; source?: unknown }>).find((p) => p?.id === id);
    out["(entry)"] = entry ? JSON.stringify({ name: entry.name, description: entry.description, source: entry.source }) : null;
  } catch {
    out["(entry)"] = "(unreadable)";
  }
  return out;
}

function restoredHistory(id: string, ls: Storage): RestoredHistory {
  const raw = ls.getItem(recordKey(id));
  if (raw === null) return null;
  try {
    const base = (JSON.parse(raw) as { data?: { base?: { file?: unknown; previous?: unknown; incomplete?: unknown } | null } }).data?.base;
    if (base === null) return null;
    if (!base || typeof base.file !== "string" || !Array.isArray(base.previous) || typeof base.incomplete !== "boolean") return "unreadable";
    return { file: base.file, previous: base.previous as string[], incomplete: base.incomplete };
  } catch {
    return "unreadable";
  }
}

export type Prepared =
  | { ok: false; reason: "not-found" | "no-vocabulary" }
  | { ok: false; reason: "stopped"; stops: unknown[] }
  | {
      ok: true;
      /** Exactly what will be downloaded. */
      text: string;
      filename: string;
      summary: { name: string; screens: number; journeys: number; blockRecords: number; bound: Reference | null; compositions: number; versions: number; finalized: number; drafts: number; promoted: number; converted: number; qualifications: unknown[]; notes: unknown[]; bytes: number };
      /** What the copy was made from. */
      from: Record<string, string | null>;
    };

export async function prepare(id: string, at = new Date().toISOString(), ls: Storage = localStorage): Promise<Prepared> {
  const from = inputs(id, ls);
  const p = getProject(id);
  if (!p) return { ok: false, reason: "not-found" };
  const source = p.source as { kind: string; referenceId?: string; compositions?: { reference?: unknown } };
  const reference = boundReference(source);
  let vocab: ProjectVocab | null = null;
  if (source.kind === "reference" && reference) {
    const b = bindingFor({ kind: "project", id, name: p.name, referenceId: reference });
    const base = ((b.contract as { examples?: ExampleEntry[] }).examples ?? []) as ExampleEntry[];
    vocab = { contract: { ...(b.contract as Record<string, unknown>), examples: mergeExamples(base, loadExamplesDelta(id)) }, profile: b.profile as Record<string, unknown>, previewRegistry: reference as never };
  } else if (source.kind === "imported") {
    const stored = loadVocab(id);
    if (stored) vocab = { ...stored, contract: { ...stored.contract, examples: mergeExamples(((stored.contract.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[], loadExamplesDelta(id)) } };
  }
  if (!vocab) return { ok: false, reason: "no-vocabulary" };
  const flows = loadFlows(id);
  const blockProvenance = loadBlockProvenance(id);
  const file = buildProjectExport({ name: p.name, description: p.description, vocab, exportedAt: at, flows, blockProvenance }) as unknown as Record<string, unknown>;
  const screens = ((vocab.contract.examples ?? []) as unknown[]).length;
  let section: { counts: { compositions: number; versions: number; finalized: number; drafts: number; promoted: number; converted: number }; qualifications: unknown[]; notes: unknown[] } = { counts: { compositions: 0, versions: 0, finalized: 0, drafts: 0, promoted: 0, converted: 0 }, qualifications: [], notes: [] };
  if (reference) {
    const packaged = packagedReferences();
    const context: WorkspaceContext = { kind: "project", id, name: p.name, referenceId: reference };
    const store = scopedStore(ls, context);
    const built = await buildCompositionsSection({
      reference,
      baseSha256: packaged[reference].baseSha256,
      history: historyForSave(packaged[reference].baseSha256, restoredHistory(id, ls)),
      read: ((kind: (typeof FOUR)[number]) => readRecord(kind, store)) as never,
      packaged,
      vocabulary: vocab.contract,
    });
    if (!built.ok) return { ok: false, reason: "stopped", stops: built.stops };
    file.compositions = built.section;
    section = built;
  }
  const text = JSON.stringify(file, null, 2);
  return {
    ok: true,
    text,
    filename: `${(p.name || "project").replace(/[^a-z0-9-]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase() || "project"}.composerproject.json`,
    summary: { name: p.name, screens, journeys: flows.length, blockRecords: Object.keys(blockProvenance).length, bound: reference, ...section.counts, qualifications: section.qualifications, notes: section.notes, bytes: new Blob([text]).size },
    from,
  };
}

/** At the moment of download: is the prepared copy still a copy of what is stored? If not, it is prepared again. */
export function stillCurrent(id: string, prepared: Extract<Prepared, { ok: true }>, ls: Storage = localStorage): { current: boolean; changed: string[] } {
  const now = inputs(id, ls);
  const changed = Object.keys({ ...now, ...prepared.from }).filter((k) => now[k] !== prepared.from[k]);
  return { current: changed.length === 0, changed };
}
