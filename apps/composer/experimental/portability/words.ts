/**
 * A6.3b: every sentence the Save and Restore experience says (A6.3-ARCHITECTURE.md sections 6 and 11; A6.3-D9, D10,
 * D11). One table per kind of outcome, so a test can prove no code is left without a sentence (N21).
 *
 * The rules these sentences keep (A6.3-D10):
 * - an integrity mismatch is never described as proof that someone changed the file after saving it;
 * - a version this build cannot open is never promised to a later save;
 * - a loader's successful opening is never described as a passed check;
 * - "storage is full" is said only for the browser's quota error;
 * - "Nothing was added to your projects" is said only where the project list was read and does not list the id.
 * Historical restore facts and this device's approval state stay distinct (A6.3-D11): the Compositions line's count of
 * approved versions is handed in by the caller, read from this device's authority, never from the record.
 */
import type { RestoreRecord } from "../workspace/storage";
import type { Refusal } from "./contract";
import type { FinishOutcome, RecoveryRow, RemoveOutcome, RestoreOutcome } from "./restore";
import type { SaveNote, SaveQualification, SaveStop } from "./save";
import type { CopyStop } from "./save-copy";

/** Composition id to the name the designer gave it. */
export type Names = Readonly<Record<string, string>>;

const quoted = (s: string) => `“${s}”`;
const nameOf = (id: string, names: Names) => quoted(names[id] || id);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "N compositions: F finalized versions and D drafts", the Save dialog's and What arrived's one form. */
export function compositionsCount(compositions: number, finalized: number, drafts: number): string {
  const parts = [finalized > 0 ? plural(finalized, "finalized version") : null, drafts > 0 ? plural(drafts, "draft") : null].filter(Boolean);
  return `${plural(compositions, "composition")}${parts.length ? `: ${parts.join(" and ")}` : ""}`;
}
export const screensCount = (n: number) => plural(n, "screen");
export const journeysCount = (n: number) => plural(n, "journey");

/* ------------------------------------------------------------------ Saving */

/** The Save dialog's fixed sentences (A6.3-ARCHITECTURE.md 11.1, RD-9, A6.3-D9). */
export const SAVE = {
  title: (name: string) => `Save a copy of ${quoted(name)}`,
  lead: "A file you can keep, or open in another browser. Restoring it makes a new project; it never changes this one.",
  inHeading: "In this copy",
  /** Screens kept in Build; a reference project's copy also carries its design system's own example screens, which a restore lists as screens. */
  screensKept: (n: number) => `${screensCount(n)} kept in Build`,
  examples: (n: number) => `${plural(n, "example screen")} from the design system, which a restored copy lists among its screens`,
  notInHeading: "Not in this copy",
  notIn: ["Approvals and check results. They stay on this device; a restored copy is checked and approved again where it is opened.", "Anything kept for this session only, such as Build results you have not kept."],
  olderHeading: "Older builds",
  older: "Builds of Composer without Compositions open this file without its compositions, and say so.",
  beforeHeading: "Before you save",
  details: "Technical details",
  cancel: "Cancel",
  save: "Save a copy",
  changed: "This project changed in another tab. This is the copy as it is now.",
  unsettled: "This project kept changing in another tab while Composer prepared the copy, so nothing was downloaded. Try again when the other tab is done.",
  saved: (name: string) => `Saved a copy of ${quoted(name)}.`,
  blockedHeading: "This project cannot be saved yet",
  blockedNothing: "Nothing was downloaded. A copy that left this out would be missing work you made, so Composer does not make one.",
  blockedKept: "Everything in this project stays as it is on this device.",
  fallbackHeading: "Save screens and journeys only",
  fallback: "This file will have no compositions at all, not only the one above. It is what Export gave before.",
  fallbackAction: "Save screens and journeys only",
  unavailable: {
    "not-found": "This project is no longer in your list.",
    agent: "This project’s design system is on your computer, so Composer saves it with Export instead.",
    vocabulary: "This project’s screens could not be read on this device, so nothing was downloaded.",
  },
} as const;

const QUALIFICATIONS: { [C in SaveQualification["code"]]: (q: Extract<SaveQualification, { code: C }>, names: Names) => string } = {
  "conversions-not-included": () => "Which screen each composition was made from could not be read on this device, so this copy does not say. The compositions themselves are included.",
  "history-incomplete": () => "The list of earlier design-system releases this project has passed through is incomplete in this copy.",
};
export const qualificationSentence = (q: SaveQualification, names: Names): string => (QUALIFICATIONS[q.code] as (q: SaveQualification, n: Names) => string)(q, names);

const NOTES: { [C in SaveNote["code"]]: (n: Extract<SaveNote, { code: C }>, names: Names) => string } = {
  "identical-duplicate": (n, names) => `${nameOf(n.composition, names)} v${n.version} is stored twice on this device in the same form. This copy has it once.`,
  "leftover-draft-copy": (n, names) => `${nameOf(n.composition, names)} v${n.version} is finalized, and a draft of it was also left on this device. This copy has the finalized version only.`,
  "provenance-without-composition": (n) =>
    n.record === "promotions"
      ? `This device records that a composition ${quoted(n.composition)} came from a block, but that composition is no longer here. This copy leaves the record out.`
      : `This device records which screen a composition ${quoted(n.composition)} was made from, but that composition is no longer here. This copy leaves the record out.`,
};
export const noteSentence = (n: SaveNote, names: Names): string => (NOTES[n.code] as (n: SaveNote, m: Names) => string)(n, names);

const STOPS: { [C in SaveStop["code"]]: (s: Extract<SaveStop, { code: C }>, names: Names) => string } = {
  "content-unreadable": (s) => (s.record === "versions" ? "The finalized versions of this project’s compositions could not be read on this device." : "The drafts of this project’s compositions could not be read on this device."),
  "promotions-unreadable": () => "The record of which compositions came from blocks could not be read on this device.",
  // O-2: not said to differ in content, which the saver has not established.
  "conflicting-definitions": (s, names) => `${nameOf(s.composition, names)} v${s.version} is stored twice on this device in two forms, and Composer will not choose one for you.`,
  "version-rules": (s, names) =>
    s.rule === "more-than-one-draft"
      ? `${nameOf(s.composition, names)} has more than one draft on this device, and a copy holds one draft at most.`
      : `${nameOf(s.composition, names)} has a draft numbered below one of its finalized versions, which a copy cannot hold.`,
  "content-unrepresentable": (s, names) => `${nameOf(s.composition, names)} v${s.version} holds a value that a copy cannot write down exactly.`,
  "promotion-unrepresentable": (s, names) => `The record that ${nameOf(s.composition, names)} came from a block holds a value that a copy cannot write down exactly.`,
  "self-check": () => "This build could not read back the copy it prepared, so it did not offer it.",
};
/** A saver stop, or RD-5's missing record (correction F-1), which says what an unreadable promotions record says (P-5). */
export const stopSentence = (s: CopyStop, names: Names): string => (STOPS[s.code] as (s: CopyStop, n: Names) => string)(s, names);

/* ------------------------------------------------------------------ Refusals (what did not arrive) */

type SectionCode = Extract<Refusal, { scope: "section" }>["code"];
type CompositionCode = Extract<Refusal, { scope: "composition" }>["code"];
const SECTION_REASONS: Record<SectionCode, string> = {
  "section-not-object": "that part of the file is not in a form this build reads",
  "section-missing-field": "that part of the file is missing something this build needs",
  "section-unknown-key": "that part of the file holds something this build does not know",
  "reference-unknown": "they were made with a design system this build does not have",
  "hash-form-unknown": "the file records them in a form this build does not read",
  "base-malformed": "the record of the design system they were made with is not in a form this build reads",
  "history-malformed": "the list of earlier design-system releases is not in a form this build reads",
  "items-not-array": "the list of compositions is not in a form this build reads",
  "vocabulary-unnamed": "the file does not name the design system its screens use",
  "vocabulary-other-system": "the file’s screens use a different design system from the one the compositions were made with",
};
const COMPOSITION_REASONS: Record<CompositionCode, (v: string) => string> = {
  "item-not-object": () => "its entry is not in a form this build reads",
  "item-unknown-key": () => "its entry holds something this build does not know",
  "item-missing-field": () => "its entry is missing something this build needs",
  "item-id-invalid": () => "its identifier is not in a form this build reads",
  "versions-empty": () => "it has no versions",
  "version-entry-malformed": (v) => `${v || "one of its versions"} is not in a form this build reads`,
  "version-number-invalid": () => "one of its version numbers is not in a form this build reads",
  "content-hash-malformed": (v) => `the digest written beside ${v || "one of its versions"} is not in a form this build reads`,
  "item-hash-malformed": () => "the digest written beside it is not in a form this build reads",
  "finalized-malformed": () => "its list of finalized versions is not in a form this build reads",
  // A6.3-D10: a mismatch is a mismatch, not proof that anyone changed the file.
  "content-hash-mismatch": (v) => `the content of ${v || "one of its versions"} does not match the digest written beside it`,
  "item-hash-mismatch": () => "its entry does not match the digest written beside it",
  "definition-status-present": (v) => `${v || "one of its versions"} carries a status that a copy never holds`,
  "definition-id-mismatch": (v) => `${v || "one of its versions"} names a different composition`,
  "versions-not-ascending": () => "its versions are not in order",
  "finalized-unknown-version": () => "it lists as finalized a version it does not have",
  "more-than-one-draft": () => "it has more than one draft",
  "draft-not-highest": () => "its draft is numbered below one of its finalized versions",
  "duplicate-composition": () => "it appears in the file more than once",
  "definition-unrepresentable": (v) => `${v || "one of its versions"} holds a value this build cannot represent exactly`,
  "promotion-malformed": () => "the record that it came from a block is not in a form this build reads",
  "promotion-other-system": () => "the record that it came from a block names a different design system",
  "number-not-representable": () => "it holds a number this build cannot represent exactly",
};

/** The plain reason alone, lower case, no full stop. */
export function refusalReason(r: Refusal): string {
  if (r.scope === "section") return SECTION_REASONS[r.code];
  if (r.scope === "conversion") return "that record is not in a form this build reads";
  return COMPOSITION_REASONS[r.code](typeof r.version === "number" ? `v${r.version}` : "");
}

/** One sentence for one refusal, naming what did not arrive (by id: a refused composition has no name here). */
export function refusalSentence(r: Refusal): string {
  if (r.scope === "section") return `The compositions in this copy were not restored: ${refusalReason(r)}.`;
  const subject = r.composition ? quoted(r.composition) : `Composition ${r.position + 1} in the file`;
  if (r.scope === "conversion") return `Which screen ${subject} was made from did not arrive: ${refusalReason(r)}.`;
  return `${subject} did not arrive: ${refusalReason(r)}.`;
}

/* ------------------------------------------------------------------ Restoring (section 6) */

const NOTHING_ADDED = "Nothing was added to your projects.";
const NO_LOCKS = "This browser cannot keep restores in different tabs apart";
const LEFTOVER = "Part of what had been copied could not be removed yet; Composer will remove it when it next can.";
/** The shared parser's sentences that mean "not a project copy at all" (X1), worded as section 11.2 says. */
const NOT_A_COPY = new Set(["That file isn’t valid JSON.", "That file isn’t a Composer project export."]);

export const RESTORE = {
  action: "Restore a copy…",
  progress: (name: string) => `Restoring ${quoted(name)}…`,
  reading: "Reading the copy…",
  restored: (name: string) => `Restored ${quoted(name)}.`,
  checkAgain: "Check again",
  finish: "Finish restoring",
  remove: "Remove what was copied",
  removeFromList: "Remove from the list",
  removeConfirm: (name: string) => `Remove what was copied from ${quoted(name)}? The file you chose is not affected.`,
  removeFromListConfirm: (name: string) => `Remove ${quoted(name)} from your projects? It is empty here; the file you chose is not affected.`,
  dismiss: "Dismiss",
  keep: "Keep it",
  noLocksRow: `${NO_LOCKS}, so Composer cannot finish it or remove it here. Nothing has been removed.`,
  removeUnnamedConfirm: "Remove what this restore copied? The file you chose is not affected.",
  /**
   * Correction F-3: a restore that stopped on something no outcome names. What it wrote is not known here, so this says
   * only what is true in every case; the rows and the list shown after it say what there is.
   */
  unexpected: { text: "The restore stopped because of a problem Composer didn’t expect. The file you chose is not affected.", next: "Check your projects below. If the project isn’t there and no unfinished restore is shown, choose the file again." },
  /**
   * The recovery UX correction (R-1, RECOVERY-UX.md RU-RD-5): Finish restoring or Remove what was copied stopped on
   * something no outcome names. Each says only what is true in every case. Finish restoring removes no copied content on
   * any path; for Remove, what was removed before the stop is not claimed. The rows shown after it say what there is.
   */
  unexpectedFinish: (name: string) => ({
    text: `Finishing ${name ? `the restore of ${quoted(name)}` : "a restore"} stopped because of a problem Composer didn’t expect. Nothing that was copied was removed.`,
    next: `Check your projects below. If ${name ? quoted(name) : "the project"} isn’t there and its restore is still shown, use Finish restoring again.`,
  }),
  unexpectedRemove: (name: string) => ({
    text: `${name ? `Removing what was copied from ${quoted(name)}` : "Removing what this restore copied"} stopped because of a problem Composer didn’t expect. The file you chose is not affected.`,
    next: "If the restore is still shown below, use Remove what was copied again.",
  }),
  /**
   * RU-RL-1 (INTERACTION-READINESS.md RL1-D1): the check for unfinished restores (Check again, the check after an outcome,
   * and the check when Projects is shown) stopped on something no outcome names. Nothing is removed, finished or retried
   * in its place, and what the check may already have done is not known here, so this claims nothing about it: the rows
   * shown may be out of date, and a reload checks again.
   */
  checkStopped: {
    text: "Composer couldn’t check for unfinished restores, because of a problem it didn’t expect. What is shown below may be out of date.",
    next: "Reload the page to check again.",
  },
} as const;

function notRestored(name: string, reason: Extract<RestoreOutcome, { kind: "not-restored" }>["reason"], leftover: boolean): { text: string; next: string | null } {
  const n = quoted(name);
  const removed = leftover ? `${NOTHING_ADDED} ${LEFTOVER}` : `Nothing was added to your projects, and what had been copied was removed.`;
  switch (reason) {
    case "no-locks":
      return { text: `${NO_LOCKS}, so the copy was not restored. ${leftover ? `${NOTHING_ADDED} ${LEFTOVER}` : NOTHING_ADDED}`, next: "Try again in an up-to-date browser." };
    case "storage":
      return { text: "This browser is not letting Composer keep anything here, so the copy was not restored.", next: null };
    case "registry-unreadable":
      return { text: "Composer could not read your project list, so it did not start restoring. Nothing was changed.", next: "Reload the page, then try again." };
    case "quota":
      return { text: `${n} was not restored: this browser’s storage for Composer is full. ${removed}`, next: leftover ? null : "Remove a project you no longer need, then restore the file again." };
    case "write":
      return { text: `${n} was not restored: Composer could not keep part of it in this browser. ${removed}`, next: leftover ? null : "Restore the file again." };
    case "changed":
      return { text: `${n} was not restored: this browser’s storage for Composer changed while it was being copied. ${leftover ? `${NOTHING_ADDED} ${LEFTOVER}` : NOTHING_ADDED}`, next: "Restore the file again." };
  }
}

/** The status or alert line after a restore; `next` is what the designer can do, when there is anything. */
export function restoreSentence(o: RestoreOutcome): { text: string; next: string | null } {
  switch (o.kind) {
    case "refused-file":
      return { text: NOT_A_COPY.has(o.error) ? `That file isn’t a Composer project copy. ${NOTHING_ADDED}` : `${o.error} ${NOTHING_ADDED}`, next: null };
    case "not-restored":
      return notRestored(o.name, o.reason, o.leftover);
    case "unconfirmed":
      return { text: `Composer could not confirm that ${quoted(o.name)} was added to your projects. Nothing has been removed.`, next: "Use Check again below." };
    case "did-not-finish":
      return { text: `A restore of ${quoted(o.name)} did not finish. Everything in the file was copied to this browser, but the project was not added to your list.`, next: "Use Finish restoring below." };
    case "content-missing":
      return { text: contentMissing(o.name), next: "Remove it from the list, then restore the file again." };
    case "restored":
      return { text: RESTORE.restored(o.name), next: null };
  }
}

const contentMissing = (name: string) => `${quoted(name)} was added to your projects, but this browser’s storage for Composer was cleared while it was being restored, so the project is empty.`;

/** A recovery row on Projects, found again after a reload (derived from the journal and the registry). */
export function rowSentence(r: RecoveryRow): string {
  switch (r.kind) {
    case "did-not-finish": {
      const s = `A restore of ${quoted(r.name)} did not finish. Everything in the file was copied to this browser, but the project was not added to your list.`;
      return r.actions ? s : `${s} ${NO_LOCKS}, so Composer cannot finish it or remove it here. Nothing has been removed.`;
    }
    case "unconfirmed":
      return `Composer could not confirm that ${quoted(r.name)} was added to your projects. Nothing has been removed.`;
    case "unreadable-journal":
      return r.removable
        ? "A restore did not finish, and Composer cannot read which project it was for. What it copied is still in this browser; nothing has been removed."
        : "A restore did not finish, and Composer cannot read which project it was for. Nothing has been removed.";
    case "registry-unreadable":
      return "Composer could not read your project list, so it cannot tell whether earlier restores finished. Nothing has been removed.";
    case "orphan":
      return r.name
        ? `A restore of ${quoted(r.name)} did not finish. What was copied is in this browser, but the project was not added to your list.`
        : "A restore did not finish. What was copied is in this browser, but the project was not added to your list.";
    case "content-missing":
      return contentMissing(r.name);
  }
}

/** The group's accessible name for each row (section 11.4). */
export const rowLabel = (r: RecoveryRow): string =>
  r.kind === "unconfirmed" ? "A restore that could not be confirmed" : r.kind === "content-missing" ? "A restored project with no content" : r.kind === "registry-unreadable" ? "Your project list could not be read" : "A restore that did not finish";

export function finishSentence(o: FinishOutcome, name: string): string {
  const n = quoted(name);
  switch (o.kind) {
    case "restored":
      return `${n} was added to your projects.`;
    case "did-not-finish":
      return `${n} was still not added to your list. Everything that was copied is kept.`;
    case "unconfirmed":
      return `Composer could not confirm that ${n} was added to your projects. Nothing has been removed.`;
    case "not-added":
      return o.reason === "quota"
        ? `${n} could not be added to your projects: this browser’s storage for Composer is full. Everything that was copied is kept.`
        : `${n} could not be added to your projects: Composer could not write your project list. Everything that was copied is kept.`;
    case "refused":
      switch (o.why) {
        case "no-locks":
          return `${NO_LOCKS}, so Composer cannot finish this restore here. Nothing was changed.`;
        case "busy":
          return `Another tab is working on this restore. Nothing was changed; try again in a moment.`;
        case "listed":
          return `${n} is already in your projects. Nothing was changed.`;
        case "registry-unreadable":
          return "Composer could not read your project list, so it did not finish the restore. Nothing was changed.";
        case "journal-unreadable":
          return "Composer could not read what this restore recorded, so it did not finish it. Nothing was changed.";
        case "content-changed":
          return `What was copied from ${n} is no longer as it was copied, so Composer did not add it. Nothing was removed; restore the file again.`;
        case "content-unreadable":
          return `Part of what was copied from ${n} cannot be read, so Composer did not add it. Nothing was removed; restore the file again.`;
      }
  }
}

export function removeSentence(o: RemoveOutcome, name: string): string {
  const n = quoted(name);
  if (o.kind === "removed") return o.leftover ? `Part of what was copied from ${n} could not be removed. Nothing else changed; you can try again.` : `Removed what was copied from ${n}.`;
  switch (o.why) {
    case "no-locks":
      return `${NO_LOCKS}, so Composer cannot remove this here. Nothing was changed.`;
    case "busy":
      return "Another tab is working on this restore. Nothing was changed; try again in a moment.";
    case "listed":
      return `${n} is in your projects, so what was copied was not removed.`;
    case "registry-unreadable":
      return "Composer could not read your project list, so it removed nothing.";
  }
}

/* ------------------------------------------------------------------ What arrived (section 11.3) */

export interface Arrived {
  title: string;
  lead: string;
  arrived: string[];
  /** Shown when any composition arrived. */
  beforeAgents: string[] | null;
  /** Shown when any version arrived that this build cannot open. */
  kept: string[] | null;
  /** Shown when anything was refused. */
  didNotArrive: string[] | null;
  /** Shown when the copy was saved by a build with a different packaged release. */
  designSystem: string | null;
  /** Always present; the disclosure is open when `partial`. */
  details: string[];
  partial: boolean;
}

export const ARRIVED = {
  arrived: "Arrived",
  beforeAgents: "Before an agent can use them",
  kept: "Kept, but this build cannot open it",
  didNotArrive: "Did not arrive",
  designSystem: "Design system",
  details: "Technical details",
  close: "Close",
  chipItem: "What arrived…",
  chipHint: (date: string) => `From the copy restored on ${date}`,
  line: "What arrived",
  cardLabel: "Restored copy",
} as const;

const COMPARISON = { same: "the same as this build’s", different: "different from this build’s", "not-stated": "not stated in the copy" } as const;

/** What arrived, built from the restore record alone (N23). `label` is this build's name for the design system. */
export function arrivedOf(record: RestoreRecord, label: string | null, date: string): Arrived {
  const system = label ?? "design system";
  const c = record.counts;
  const partial = record.refused.length > 0;
  const arrived = [screensCount(c.screens), journeysCount(c.journeys)];
  if (record.compositions.length > 0) arrived.push(compositionsCount(c.compositions, c.finalized, c.drafts));

  const beforeAgents =
    record.compositions.length > 0
      ? [
          "Nothing is approved on this device yet. A copy never carries approval: run the checks here and approve each version you want agents to use.",
          ...record.compositions.filter((x) => x.promoted).map((x) => `${quoted(x.name || x.composition)} came from a block and has block items to resolve before it can be approved.`),
        ]
      : null;

  const unopened = record.compositions.flatMap((x) => x.versions.filter((v) => !v.opens).map((v) => ({ name: x.name || x.composition, ...v })));
  // A6.3-D10: kept, and not shown; no promise about a later save, and opening is not a check.
  const kept = unopened.length ? unopened.map((v) => `${quoted(v.name)} v${v.version} is kept exactly as it was saved. This build’s ${system} cannot open it, so it is not shown.`) : null;

  const didNotArrive = partial ? record.refused.map((r) => `${refusalSentence(r)} ${r.scope === "section" ? "The file still has them." : "The file you chose still has it."}`) : null;

  const designSystem = record.release?.packagedVersion === "different" ? `This copy was saved by a build with a different packaged release of ${system}. Everything here is checked and drawn with this build’s release.` : null;

  const details = [`Restored on ${date}.`];
  if (record.reference) details.push(`Design system: ${system}.`);
  for (const r of record.refused) details.push(`Refused (${r.scope}): ${r.code}${r.scope !== "section" && r.composition ? `, ${r.composition}` : ""}${r.scope === "composition" && typeof r.version === "number" ? ` v${r.version}` : ""}.`);
  for (const v of unopened) details.push(`Not opened here: ${quoted(v.name)} v${v.version}, content digest ${v.contentHash}.`);
  if (record.base) {
    details.push(`Packaged design-system digest when saved, as recorded in the copy: ${record.base.file}.`);
    details.push(`Packaged design-system digest in this build: ${record.base.here}.`);
    if (record.base.previous.length) details.push(`Earlier digests, as recorded in the copy: ${record.base.previous.join(", ")}.`);
    if (record.base.incomplete) details.push("The list of earlier digests is incomplete in the copy.");
  }
  if (record.release) {
    details.push(`Packaged release: ${COMPARISON[record.release.packagedVersion]}.`);
    details.push(`Upstream version: ${COMPARISON[record.release.upstreamVersion]}.`);
    details.push(`DSPack format: ${COMPARISON[record.release.dspackFormat]}.`);
  }

  return {
    title: `What arrived in ${quoted(record.name)}`,
    lead: partial ? "This project was made from a copy. Part of the copy did not arrive; the copy was not changed, and no other project was." : "This project was made from a copy. The copy was not changed, and no other project was.",
    arrived,
    beforeAgents,
    kept,
    didNotArrive,
    designSystem,
    details,
    partial,
  };
}

/**
 * The line above the gallery. `approved` is read from this device's authority at display, never from the record; null
 * when the authority cannot be read, and then no count is claimed either way.
 */
export function compositionsLine(record: RestoreRecord, approved: number | null, date: string): string {
  const n = record.compositions.length;
  const now =
    approved === null
      ? "whether any is approved on this device cannot be read right now."
      : approved === 0
        ? "none is approved on this device yet."
        : `${approved} ${approved === 1 ? "has a version" : "have a version"} approved on this device.`;
  return `Restored from a copy on ${date}. ${plural(n, "composition")} arrived; ${now}`;
}
