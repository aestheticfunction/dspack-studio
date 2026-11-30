/**
 * The authorization record's rules (S1a): what an authority record is, how it is validated, the questions every
 * caller asks of it, and the changes that may be applied to it. Moved here unchanged from the experimental
 * workspace (apps/composer/experimental/workspace/authority.ts, which re-exports them and keeps the browser's
 * storage, its migration and its packaged approval), so that a server authority applies the same rules to the
 * same shapes. Pure: no storage, no clock except the default timestamps people read, no I/O.
 *
 * - `generation` orders everything. It is raised by every withdrawal and restoration; the wall clock is never used
 *   for ordering.
 * - A withdrawal binds one exact definition (composition, version and hash) and applies in every A2UI version.
 * - `history` keeps every restored withdrawal, so an approval obtained before a withdrawal never becomes valid
 *   again after a restoration.
 * - A protocol approval is a person's approval of an exact definition for one A2UI version, at a generation. It
 *   counts only while the definition is not withdrawn and only if it was recorded at or after the latest
 *   withdrawal. A check never writes one.
 * - The packaged approval is not part of the record. It counts only where the caller passes it explicitly
 *   (`PackagedApproval`).
 */
import { A2UI_LINES, type A2uiLine } from "@dspack-studio/a2ui-versions";

export interface WithdrawalEntry {
  composition: string;
  version: number;
  compositionSha256: string;
  origin: "packaged" | "device";
  /** The generation of the change that withdrew it. */
  generation: number;
  /** When, for people; never used for ordering. */
  withdrawnAt: string;
  /** Migrated from a version-1 record: applies to its composition and version whatever the hash (fail closed). */
  legacy?: true;
}

export interface RestoredEntry {
  composition: string;
  version: number;
  compositionSha256: string;
  withdrawnGeneration: number;
  restoredGeneration: number;
  legacy?: true;
}

/** A person approved an exact definition for one A2UI version, at a generation. */
export interface ProtocolApprovalEntry {
  composition: string;
  version: number;
  compositionSha256: string;
  messageVersion: A2uiLine;
  /** The record's generation when it was approved: a later withdrawal of the definition voids it. */
  generation: number;
  /** When, for people; never used for ordering. */
  approvedAt: string;
}

export interface AuthorityRecord {
  version: 2;
  generation: number;
  withdrawn: WithdrawalEntry[];
  history: RestoredEntry[];
  /** Protocol-specific human approvals (P2b review). Optional: a record written before them has none. */
  approvals?: ProtocolApprovalEntry[];
}

export const EMPTY_AUTHORITY: AuthorityRecord = { version: 2, generation: 0, withdrawn: [], history: [] };

/** One change: return the next record, or null to change nothing. It sees the record as committed, never a copy. */
export type AuthorityChange = (current: AuthorityRecord) => AuthorityRecord | null;

export type AuthorityUpdate = { ok: true; record: AuthorityRecord; changed: boolean } | { ok: false; reason: string };

// ---- Validation ---------------------------------------------------------------------------------------------

const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const SHA = /^[0-9a-f]{64}$/;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nat = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

/** A stored record, or null if it is not exactly the version-2 shape (then the authority fails closed). */
export function validAuthority(raw: unknown): AuthorityRecord | null {
  if (!isObject(raw) || raw.version !== 2 || !nat(raw.generation) || !Array.isArray(raw.withdrawn) || !Array.isArray(raw.history)) return null;
  for (const w of raw.withdrawn) {
    if (!isObject(w) || typeof w.composition !== "string" || !ID.test(w.composition) || !Number.isInteger(w.version) || (w.version as number) < 1) return null;
    if (typeof w.compositionSha256 !== "string" || !SHA.test(w.compositionSha256) || (w.origin !== "packaged" && w.origin !== "device")) return null;
    if (!nat(w.generation) || (w.generation as number) > (raw.generation as number) || typeof w.withdrawnAt !== "string") return null;
    if (w.legacy !== undefined && w.legacy !== true) return null;
  }
  for (const h of raw.history) {
    if (!isObject(h) || typeof h.composition !== "string" || !Number.isInteger(h.version) || typeof h.compositionSha256 !== "string" || !SHA.test(h.compositionSha256)) return null;
    if (!nat(h.withdrawnGeneration) || !nat(h.restoredGeneration) || (h.restoredGeneration as number) <= (h.withdrawnGeneration as number) || (h.restoredGeneration as number) > (raw.generation as number)) return null;
    if (h.legacy !== undefined && h.legacy !== true) return null;
  }
  // One entry per exact definition: composition, version and hash.
  const keys = raw.withdrawn.map((w) => `${(w as WithdrawalEntry).composition}@${(w as WithdrawalEntry).version}#${(w as WithdrawalEntry).compositionSha256}`);
  if (new Set(keys).size !== keys.length) return null;
  if (raw.approvals !== undefined) {
    if (!Array.isArray(raw.approvals)) return null;
    for (const a of raw.approvals) {
      if (!isObject(a) || Object.keys(a).some((k) => !["composition", "version", "compositionSha256", "messageVersion", "generation", "approvedAt"].includes(k))) return null;
      if (typeof a.composition !== "string" || !ID.test(a.composition) || !Number.isInteger(a.version) || (a.version as number) < 1) return null;
      if (typeof a.compositionSha256 !== "string" || !SHA.test(a.compositionSha256) || !(A2UI_LINES as readonly unknown[]).includes(a.messageVersion)) return null;
      if (!nat(a.generation) || (a.generation as number) > (raw.generation as number) || typeof a.approvedAt !== "string") return null;
    }
    // One entry per exact definition and protocol version.
    const approvalKeys = raw.approvals.map((a) => approvalKey(a as ProtocolApprovalEntry));
    if (new Set(approvalKeys).size !== approvalKeys.length) return null;
  }
  return structuredClone(raw) as unknown as AuthorityRecord;
}

// ---- Questions every caller asks ----------------------------------------------------------------------------

/** Whether an entry applies to this definition: its exact hash, or a legacy entry for its composition and version. */
const applies = (x: { composition: string; version: number; compositionSha256: string; legacy?: true }, c: { id: string; version: number }, sha: string) =>
  x.composition === c.id && x.version === c.version && (x.compositionSha256 === sha || x.legacy === true);

/** Every current withdrawal that applies to this definition. */
export function withdrawalsFor(record: AuthorityRecord, c: { id: string; version: number }, sha: string): WithdrawalEntry[] {
  return record.withdrawn.filter((w) => applies(w, c, sha));
}

/** A current withdrawal of this definition, if any. */
export function withdrawalFor(record: AuthorityRecord, c: { id: string; version: number }, sha: string): WithdrawalEntry | undefined {
  return withdrawalsFor(record, c, sha)[0];
}

/** The generation of the latest withdrawal of this definition, current or restored; 0 if never withdrawn. */
export function lastWithdrawalGeneration(record: AuthorityRecord, c: { id: string; version: number }, sha: string): number {
  return Math.max(0, ...record.withdrawn.filter((w) => applies(w, c, sha)).map((w) => w.generation), ...record.history.filter((h) => applies(h, c, sha)).map((h) => h.withdrawnGeneration));
}

/**
 * Whether an approval a caller holds is still good: the definition is not withdrawn now, and the approval was
 * obtained at or after the latest withdrawal of it (by the generation read before its check ran).
 */
export function approvalStanding(record: AuthorityRecord, c: { id: string; version: number }, sha: string, approvalGeneration: number): "current" | "withdrawn" | "stale" {
  if (withdrawalFor(record, c, sha)) return "withdrawn";
  return approvalGeneration >= lastWithdrawalGeneration(record, c, sha) ? "current" : "stale";
}

// ---- Protocol-specific human approval --------------------------------------------------------------------------

const approvalKey = (a: { composition: string; version: number; compositionSha256: string; messageVersion: string }) => `${a.composition}@${a.version}#${a.compositionSha256}/${a.messageVersion}`;

/** The identity of a protocol approval, for people and traces: the exact definition, the protocol and the generation. */
export const approvalIdOf = (a: { composition: string; version: number; compositionSha256: string; messageVersion: string; generation: number }) =>
  `${a.composition}@${a.version}#${a.compositionSha256.slice(0, 12)} A2UI ${a.messageVersion} g${a.generation}`;

export type ProtocolApproval =
  | { approved: true; messageVersion: A2uiLine; generation: number; id: string; source: "person-here" | "packaged" }
  | { approved: false; messageVersion: A2uiLine; why: "withdrawn" | "voided" | "none" };

/**
 * The packaged approval, made explicit (S1a). Composer's packaged approved definitions were approved by a person
 * outside any authority record, in one A2UI version. A caller that chooses to count that approval names its
 * protocol here; it then stands for that definition at generation 0, in that protocol only, until the definition's
 * first withdrawal. `null` counts no such approval: only entries in the record approve anything.
 *
 * There is no default. The browser workspace passes its packaged approval for a packaged definition and `null`
 * for anything else (apps/composer/experimental/workspace/authority.ts). A server authority passes `null` always:
 * nothing it did not record itself is an approval (decision 126).
 */
export type PackagedApproval = A2uiLine | null;

/**
 * Whether a person approved this exact definition for this A2UI version, as it stands now. A packaged approval
 * (when the caller counts one) applies only in its own protocol, and only until a withdrawal.
 */
export function protocolApproval(record: AuthorityRecord, c: { id: string; version: number }, sha: string, messageVersion: A2uiLine, packaged: PackagedApproval): ProtocolApproval {
  if (withdrawalFor(record, c, sha)) return { approved: false, messageVersion, why: "withdrawn" };
  const since = lastWithdrawalGeneration(record, c, sha);
  const entry = (record.approvals ?? []).find((a) => a.composition === c.id && a.version === c.version && a.compositionSha256 === sha && a.messageVersion === messageVersion);
  if (entry && entry.generation >= since) return { approved: true, messageVersion, generation: entry.generation, id: approvalIdOf(entry), source: "person-here" };
  if (packaged !== null && messageVersion === packaged && since === 0) {
    return { approved: true, messageVersion, generation: 0, id: approvalIdOf({ composition: c.id, version: c.version, compositionSha256: sha, messageVersion, generation: 0 }), source: "packaged" };
  }
  return { approved: false, messageVersion, why: entry || (packaged !== null && messageVersion === packaged) ? "voided" : "none" };
}

/** Every A2UI version a person has approved this exact definition for, as it stands now. */
export function approvedProtocols(record: AuthorityRecord, c: { id: string; version: number }, sha: string, packaged: PackagedApproval): A2uiLine[] {
  return A2UI_LINES.filter((v) => protocolApproval(record, c, sha, v, packaged).approved);
}

const withProtocolApproval = (r: AuthorityRecord, c: { id: string; version: number }, sha: string, messageVersion: A2uiLine, generation: number, at: string): AuthorityRecord => {
  const entry: ProtocolApprovalEntry = { composition: c.id, version: c.version, compositionSha256: sha, messageVersion, generation, approvedAt: at };
  // The entry for exactly this definition and protocol is replaced (a voided one becomes the new one); every
  // other protocol's approval is kept as it is, valid or not, so checking or approving one never erases another.
  return { ...r, approvals: [...(r.approvals ?? []).filter((a) => approvalKey(a) !== approvalKey(entry)), entry] };
};

/**
 * A person approves an exact, approved definition for one A2UI version. Refused (no change) while the definition
 * is withdrawn: only a restoration authorizes it again. No change when a current approval for that protocol
 * already exists. Recorded at the current generation, which a later withdrawal exceeds.
 */
export const approveProtocolChange =
  (c: { id: string; version: number }, sha: string, messageVersion: A2uiLine, packaged: PackagedApproval, at = new Date().toISOString()): AuthorityChange =>
  (r) => {
    if (withdrawalFor(r, c, sha)) return null;
    if (protocolApproval(r, c, sha, messageVersion, packaged).approved) return null;
    return withProtocolApproval(r, c, sha, messageVersion, r.generation, at);
  };

// ---- Changes ------------------------------------------------------------------------------------------------

/**
 * Withdraw exactly this definition. No change if a withdrawal already applies to it. Withdrawals of other
 * definitions under the same composition and version are kept: one never erases another.
 */
export const withdrawChange =
  (c: { id: string; version: number }, sha: string, origin: "packaged" | "device", at = new Date().toISOString()): AuthorityChange =>
  (r) => {
    if (withdrawalFor(r, c, sha)) return null;
    const generation = r.generation + 1;
    return { ...r, generation, withdrawn: [...r.withdrawn, { composition: c.id, version: c.version, compositionSha256: sha, origin, generation, withdrawnAt: at }] };
  };

const sameEntry = (a: WithdrawalEntry, b: WithdrawalEntry) => a.composition === b.composition && a.version === b.version && a.compositionSha256 === b.compositionSha256 && a.generation === b.generation;
const toHistory = (w: WithdrawalEntry, restoredGeneration: number): RestoredEntry => ({ composition: w.composition, version: w.version, compositionSha256: w.compositionSha256, withdrawnGeneration: w.generation, restoredGeneration, ...(w.legacy ? { legacy: true as const } : {}) });

/**
 * Restore exactly the withdrawals that were seen to apply to this definition (compare and set): if any of them is
 * no longer there, or any other withdrawal now applies to it, nothing changes. A restoration never removes a
 * withdrawal it did not see, and never touches another definition's.
 */
export const restoreChange =
  (c: { id: string; version: number }, sha: string, seen: WithdrawalEntry[], approveFor?: A2uiLine, at = new Date().toISOString()): AuthorityChange =>
  (r) => {
    const now = withdrawalsFor(r, c, sha);
    if (seen.length === 0 || now.length !== seen.length || !seen.every((s) => now.some((n) => sameEntry(n, s)))) return null;
    const generation = r.generation + 1;
    const restored: AuthorityRecord = { ...r, generation, withdrawn: r.withdrawn.filter((w) => !now.includes(w)), history: [...r.history, ...now.map((w) => toHistory(w, generation))] };
    // The person's restoration is their approval of the protocol version it was made in, in the same transaction,
    // and of no other: every other protocol's approval stays voided by the withdrawal until approved there.
    return approveFor ? withProtocolApproval(restored, c, sha, approveFor, generation, at) : restored;
  };

/** Undo exactly one withdrawal the caller just made (its host refused): only if it is still the one it made. */
export const undoWithdrawChange =
  (made: WithdrawalEntry): AuthorityChange =>
  (r) => {
    const current = r.withdrawn.find((w) => sameEntry(w, made));
    if (!current) return null;
    // Kept in history, so an approval from before it stays stale.
    const generation = r.generation + 1;
    return { ...r, generation, withdrawn: r.withdrawn.filter((w) => w !== current), history: [...r.history, toHistory(current, generation)] };
  };

/** Put back the withdrawals the caller removed (its host then refused the restoration), as new withdrawals. */
export const reinstateChange =
  (c: { id: string; version: number }, sha: string, removed: WithdrawalEntry[]): AuthorityChange =>
  (r) => {
    if (removed.length === 0 || withdrawalsFor(r, c, sha).length > 0) return null;
    const generation = r.generation + 1;
    return { ...r, generation, withdrawn: [...r.withdrawn, ...removed.map((w) => ({ ...w, generation, withdrawnAt: new Date().toISOString() }))] };
  };
