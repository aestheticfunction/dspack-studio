/**
 * What a save through the local agent actually did, and how Composer may describe it.
 *
 * The agent's /project/save answers in one of these ways (apps/agent/src/project.ts):
 *   - 200 with ok: the document was written;
 *   - 200 with findings: refused before writing;
 *   - 4xx: rejected before writing;
 *   - 5xx: the handler threw, possibly after the write (the ledger is computed after it);
 *   - no answer (a dropped connection, a timeout, an unreadable body): unknown.
 * The last two are uncertain. Composer never presents an uncertain save as made or as failed. It first reads the
 * project back and compares it with what it tried to write.
 */
import type { ComposerFinding } from "@dspack-studio/composer-core";
import type { AgentResult, ConnectPayload } from "./agent-client";

export type AgentSaveClass<V> =
  | { kind: "saved"; value: V }
  | { kind: "refused"; messages: string[]; findings: ComposerFinding[] }
  | { kind: "failed"; message: string; findings?: ComposerFinding[] }
  | { kind: "uncertain"; message: string };

export function classifyAgentSave<V extends { ok: boolean; findings?: Array<{ message: string }> }>(result: AgentResult<V>): AgentSaveClass<V> {
  if (result.ok) {
    if (result.value.ok) return { kind: "saved", value: result.value };
    const findings = (result.value.findings ?? []) as ComposerFinding[];
    return { kind: "refused", messages: findings.map((f) => f.message), findings };
  }
  if (result.status !== undefined && result.status >= 400 && result.status < 500) {
    return { kind: "failed", message: result.error, ...(result.findings?.length ? { findings: result.findings } : {}) };
  }
  return { kind: "uncertain", message: result.error };
}

/** A fresh identity for one write operation (see apps/agent/src/operations.ts). */
export function newOperationId(): string {
  return crypto.randomUUID();
}

/** JSON with object keys in a fixed order, so two equal documents compare equal however they were built. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v as Record<string, unknown>).sort().map((k) => [k, (v as Record<string, unknown>)[k]]))
      : v,
  );
}

/**
 * After an uncertain save: is the document on disk the one Composer tried to write ("saved"), the one it had before
 * ("not-saved"), or something else ("changed": another window or an editor wrote in between)?
 */
export function reconcileSave(persisted: unknown, intended: unknown, previous: unknown): "saved" | "not-saved" | "changed" {
  const disk = canonicalJson(persisted);
  if (disk === canonicalJson(intended)) return "saved";
  if (disk === canonicalJson(previous)) return "not-saved";
  return "changed";
}

export type Verdict = "saved" | "not-saved" | "changed";

/** A save Composer could not confirm. Saves stay paused until the operation is settled and the project read back. */
export interface UnconfirmedSave {
  /** What was being saved, in words: "tombstoning 'spark-line'". */
  label: string;
  /** The write operation to settle. */
  opId: string;
  /** Read the project and say whether this save landed. */
  judge: (persisted: ConnectPayload) => Verdict;
  /** Show what the project holds, whatever the verdict. */
  adopt: (persisted: ConnectPayload) => void;
  /** Runs once the save is found to have landed (for example, to retire the decided row). */
  /** Returns what the confirmation adds, if anything (A1, C-A1-2: the source record was not kept). */
  onConfirmed?: () => void | string | Promise<void | string>;
}

/** The outcome a caller acts on. Only `saved: true` may be described as done. */
export type SaveOutcome =
  | { saved: true; inMemory?: true; reconciled?: true }
  | { saved: false; reason: "refused"; messages: string[]; findings?: ComposerFinding[] }
  /** `answered`: the agent itself answered that it did not write (rather than Composer finding so afterwards). */
  | { saved: false; reason: "failed"; message: string; answered?: true; findings?: ComposerFinding[] }
  | { saved: false; reason: "unconfirmed"; message: string };

/** The notice for a decision that was not saved. It never reads as success. */
export function notSavedNotice(label: string, outcome: Exclude<SaveOutcome, { saved: true }>): string {
  switch (outcome.reason) {
    case "refused":
      return `Not saved: the project refused ${label} (${outcome.messages.join("; ")}). Nothing changed.`;
    case "failed":
      return `Not saved: ${label} did not complete (${outcome.message}). It is still open; you can try again.`;
    case "unconfirmed":
      return `Not confirmed: Composer could not tell whether ${label} was saved (${outcome.message}). Decisions are paused until you check what was saved.`;
  }
}

/** The inline issue a view shows for a save that did not complete. */
export function saveIssue(outcome: Exclude<SaveOutcome, { saved: true }>): string {
  switch (outcome.reason) {
    case "refused":
      return outcome.messages.join("; ");
    case "failed":
      return `Not saved: ${outcome.message}`;
    case "unconfirmed":
      return `Not confirmed: Composer could not tell whether this was saved (${outcome.message}). Saves are paused until you check what was saved.`;
  }
}
