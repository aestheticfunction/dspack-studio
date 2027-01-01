/**
 * Experimental workspace storage (M1 Slice A; owner decision 14: separate storage keys for the experimental
 * application).
 *
 * Every key lives under one namespace, `composer.experimental.workspace.`, and only this module reads or
 * writes it. This directory is aliased to nothing in a default build (next.config.mjs), so the default
 * application cannot read, write or migrate these keys, and it never touches them by enumeration either
 * (it reads and writes its own keys by name). Production project data (`composer.projects.v1` and the keys
 * beside it) is never read or written here.
 *
 * Each record is an envelope `{ schema, version, data }`, validated field by field on read:
 *
 *   missing       no record: the default, nothing written;
 *   ok            valid at this version;
 *   malformed     not JSON, or not this schema's shape: the default is used, and the record is left where it
 *                 is. Before anything overwrites it, it is copied once to `<key>.preserved`;
 *   incompatible  a version this build does not know (a newer build wrote it): the default is used, and this
 *                 build never overwrites it;
 *   unavailable   storage cannot be read (blocked, private mode): the default, in memory only.
 *
 * Writes that fail (quota, blocked) report it and change nothing stored.
 *
 * What may be stored is closed by the shapes below: the Library's selection and panel, whether the first-run
 * guide was put away, whether the Library was the view on screen, versions approved on this device and
 * packaged drafts discarded here, the workspace appearance (a closed-enum proposal, never token values), approval records
 * (pins and scenario outcomes, which are evidence, never authorizations: see versions.ts), drafts, and the journey
 * Build showed last in a project, by its id and its selected step's id (V6e, O5), and where a composition made from
 * a kept screen came from (A3: ids, names as they were, a date and a digest; provenance, never evidence). None
 * of them has room for a typed input value, an action event, a session or surface id, a commitment or
 * renderer state (Part B decisions; checked by storage.test.ts).
 */
import { exampleSourceProblems, type ExampleSource } from "@dspack-studio/composer-core";
import { CONVERSION_DIGEST_FORM, parseCompositionsSidecar, type ApprovalRecord, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { BASES, CUSTOM_ENUMS, WORKSPACE_ENUMS, type AppearanceRecord } from "./appearance-enums";
import { COMPOSITION_CODES, CONVERSION_CODES, SECTION_CODES, type CompositionCode, type ConversionCode, type Refusal, type SectionCode } from "../portability/contract";

export const NAMESPACE = "composer.experimental.workspace.";
export const KEYS = {
  library: `${NAMESPACE}library`,
  approvals: `${NAMESPACE}approvals`,
  drafts: `${NAMESPACE}drafts`,
  onboarding: `${NAMESPACE}onboarding`,
  buildIntro: `${NAMESPACE}buildIntro`,
  view: `${NAMESPACE}view`,
  versions: `${NAMESPACE}versions`,
  appearance: `${NAMESPACE}appearance`,
  authorization: `${NAMESPACE}authorization`,
  promotions: `${NAMESPACE}promotions`,
  context: `${NAMESPACE}context`,
  journeyPlace: `${NAMESPACE}journeyPlace`,
  conversions: `${NAMESPACE}conversions`,
  restoring: `${NAMESPACE}restoring`,
  restore: `${NAMESPACE}restore`,
  restoreNotice: `${NAMESPACE}restore-notice`,
} as const;
export type RecordKind = keyof typeof KEYS;

/** The schema version this build reads and writes, per record. */
export const VERSIONS: Record<RecordKind, number> = { library: 1, approvals: 1, drafts: 1, onboarding: 1, buildIntro: 1, view: 1, versions: 1, appearance: 1, authorization: 1, promotions: 1, context: 1, journeyPlace: 1, conversions: 1, restoring: 1, restore: 1, restoreNotice: 1 };

export interface LibraryPrefs {
  composition: string | null;
  version: number | null;
  scenario: string | null;
  state: string | null;
  /** Which side panel was open: the rest of the layout follows the viewport. */
  panel: "library" | "inspector";
  /** V4: whether Compositions last showed the gallery or a composition; absent, the context's own default. */
  opened?: "gallery" | "editor";
}

export const DEFAULT_PREFS: LibraryPrefs = { composition: null, version: null, scenario: null, state: null, panel: "library" };

export interface StoredApprovals {
  records: ApprovalRecord[];
}

export interface StoredDrafts {
  drafts: CompositionDefinition[];
}

/** Whether the first-run guide was put away (D0). */
export interface Onboarding {
  dismissed: boolean;
}

/** Whether Build's introduction was put away (V4). One flag; every context shares it. */
export interface BuildIntro {
  dismissed: boolean;
}

/**
 * The device's own changes to the version list (M1 authoring): versions a person approved here, and packaged
 * drafts discarded here (by `<id>@<version>`). Approved versions are written only after their re-check
 * passed, in one write, so a version is either fully approved on this device or not at all.
 */
export interface DeviceVersions {
  approved: CompositionDefinition[];
  retired: string[];
}

/**
 * Approvals withdrawn on this device (decision 34): an authorization-lifecycle decision, never a change to the
 * approved definition, which stays exactly as it is, nor to its recorded check evidence. Each entry names the
 * exact definition it withdraws (its sha256), so it cannot apply to any other. A packaged approval is withdrawn
 * here by this local record alone: the packaged definition is never changed.
 */
export interface Withdrawal {
  composition: string;
  version: number;
  compositionSha256: string;
  origin: "packaged" | "device";
}
export interface StoredAuthorization {
  withdrawn: Withdrawal[];
}

/**
 * Compositions promoted from a block on this device (slice D): where each came from. Provenance only: it never
 * changes the composition or the block, and approval reads it to know which block actions must be resolved.
 */
export interface Promotion {
  composition: string;
  block: string;
  version: number;
  reference: string;
  /**
   * D1.3a, in a project only: the accepted Build surface the composition was promoted from (its example id in the
   * project) and that surface's expansion digest, as its provenance record proved it. The sample never writes it.
   */
  source?: { surface: string; expansionDigest: string };
}
export interface StoredPromotions {
  promoted: Promotion[];
}

/**
 * A3: compositions made from a screen kept in Build on this device, and where each came from (CONVERSION.md section 4).
 * Per project. Provenance only: it is shown in the composition's Inspector and on the screen, and nothing that checks,
 * approves or authorizes a composition reads it. The definition itself carries none of this.
 *
 * `screen` is the screen's own identity in the project, as it was converted. `source` is a different thing: where that
 * screen itself had come from, when A1's record says (a copy of an example, or a kept replay), copied as it was.
 * `surface` is the digest of the screen's stored surface at conversion, in a definition hash's form, so that a later
 * change to the screen can be told. A date and ids: no layout, no text of the screen, nothing typed.
 */
export interface Conversion {
  composition: string;
  screen: { id: string; name: string };
  project: string;
  /** When it was converted, as an ISO 8601 instant. */
  at: string;
  surface: { form: typeof CONVERSION_DIGEST_FORM; sha256: string };
  source?: ExampleSource;
}
export interface StoredConversions {
  converted: Conversion[];
}

/** Whether the Library was the view on screen, so a reload returns to it (D0.1). */
export interface ViewRecord {
  library: boolean;
}

/** D1.3a: the context the workspace last showed, so a reload returns to it (context.ts). Global. */
export type ContextRecord = { kind: "sample" } | { kind: "project"; id: string };

/**
 * V6e (owner decision O5): the journey Build showed last in a project and its selected step, so a reload reopens it.
 * Per project, on this device only; ids and a position, never a title, sentence, screen or anything typed.
 */
export interface JourneyPlace {
  place: { journey: string; step: string; at: number } | null;
}

/**
 * A6.3b (A6.3-ARCHITECTURE.md section 10; A6.3b.md RD-3): a restore in progress, or one that did not finish, under the
 * project id the restore minted. Only a restore writes it, and only the restore, the sweep and the designer's recovery
 * actions read it. `keys` is every storage key the restore wrote, each with the SHA-256 of its stored text, recorded
 * once staging finished, so that recovery can establish whether the staged content is still intact. Every key named is
 * one of the id's own (`restoreKeys`), so nothing recorded here can lead a removal outside the restore's own project.
 * `startedAt` is shown, never used to decide anything.
 */
export type RestoreStage = "staging" | "staged" | "unconfirmed" | "rollback-incomplete";
export interface RestoreJournal {
  id: string;
  name: string;
  description: string;
  startedAt: string;
  stage: RestoreStage;
  keys: Array<{ key: string; sha256: string }>;
}

/** A6.3b: the keys a restore under `id` may write, outside the workspace's own records and inside them. */
export function restoreKeys(id: string): { plain: string[]; records: string[] } {
  return {
    plain: ["vocab", "examples", "flows", "blocks"].map((k) => `composer.project.${k}.${id}`),
    records: ["promotions", "versions", "drafts", "conversions", "restore"].map((k) => `${NAMESPACE}project.${id}.${k}`),
  };
}

/**
 * A6.3b (section 10; RD-4): what a restore brought into the project it made, written once by the restore and never
 * edited. Counts, ids, hashes, codes and the names the copy carried. `opens` says the receiving build's loader accepted a
 * definition: it is not a passed check, and nothing derived from this record says "verified", "authentic", "approved"
 * or "complete". `release` keeps the planner's "not-stated" (A6.3-D14).
 */
export interface RestoreRecord {
  at: string;
  name: string;
  reference: "astryx" | "shadcn" | null;
  section: "restored" | "absent" | "refused";
  base: { file: string; here: string; previous: string[]; incomplete: boolean } | null;
  release: { packagedVersion: "same" | "different"; upstreamVersion: "same" | "different" | "not-stated"; dspackFormat: "same" | "different" | "not-stated" } | null;
  counts: { screens: number; journeys: number; blockRecords: number; compositions: number; finalized: number; drafts: number; promoted: number; converted: number };
  compositions: Array<{
    composition: string;
    name: string;
    promoted: boolean;
    converted: boolean;
    versions: Array<{ version: number; finalized: boolean; contentHash: string; identity: string | null; opens: boolean }>;
  }>;
  refused: Refusal[];
}

/** A6.3b: the designer put away the Compositions line about a restore. A device preference; never saved into a copy. */
export interface RestoreNotice {
  dismissedAt: string;
}

interface Shapes {
  library: LibraryPrefs;
  approvals: StoredApprovals;
  drafts: StoredDrafts;
  onboarding: Onboarding;
  buildIntro: BuildIntro;
  view: ViewRecord;
  versions: DeviceVersions;
  appearance: AppearanceRecord;
  authorization: StoredAuthorization;
  promotions: StoredPromotions;
  context: ContextRecord;
  journeyPlace: JourneyPlace;
  conversions: StoredConversions;
  restoring: RestoreJournal;
  restore: RestoreRecord;
  restoreNotice: RestoreNotice;
}

const DEFAULTS: { [K in RecordKind]: Shapes[K] } = {
  library: DEFAULT_PREFS,
  approvals: { records: [] },
  drafts: { drafts: [] },
  onboarding: { dismissed: false },
  buildIntro: { dismissed: false },
  view: { library: false },
  versions: { approved: [], retired: [] },
  authorization: { withdrawn: [] },
  promotions: { promoted: [] },
  context: { kind: "sample" },
  journeyPlace: { place: null },
  conversions: { converted: [] },
  // A6.3b: never used as such. Each is read only for an `ok` status; these exist so that every kind has a value.
  restoring: { id: "none", name: "", description: "", startedAt: "1970-01-01T00:00:00.000Z", stage: "staging", keys: [] },
  restore: { at: "1970-01-01T00:00:00.000Z", name: "", reference: null, section: "absent", base: null, release: null, counts: { screens: 0, journeys: 0, blockRecords: 0, compositions: 0, finalized: 0, drafts: 0, promoted: 0, converted: 0 }, compositions: [], refused: [] },
  restoreNotice: { dismissedAt: "1970-01-01T00:00:00.000Z" },
  // Never used as such: a missing appearance record starts from the default build's preference (appearance.ts).
  appearance: {
    base: "default",
    custom: { scheme: "dark", surfaceHue: "sky", tint: "whisper", depth: "dim", warmth: "neutral", contrast: "standard", accentHue: "teal", chroma: "clear", presence: "balance", weight: "medium", elevation: "soft" },
    workspace: { density: "comfortable", textScale: "standard", labelCase: "sentence", display: "brand", surround: "workspace" },
  },
};

export type ReadResult<T> =
  | { status: "ok"; value: T }
  | { status: "missing"; value: T }
  | { status: "malformed"; value: T; reason: string }
  | { status: "incompatible"; value: T; found: unknown }
  | { status: "unavailable"; value: T };

export type WriteResult = { ok: true } | { ok: false; reason: string };

/** The storage the module uses: localStorage in the browser, injected in tests. */
export type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

export function browserStore(): KeyValueStore | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const HEX64 = /^[0-9a-f]{64}$/;
const KEY = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*@[1-9][0-9]*$/;
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const onlyKeys = (o: Record<string, unknown>, allowed: string[]) => Object.keys(o).every((k) => allowed.includes(k));
const nullableId = (v: unknown) => v === null || (typeof v === "string" && ID.test(v));
const nullableVersion = (v: unknown) => v === null || (Number.isSafeInteger(v) && (v as number) >= 1);
/** A6.3b: as context.ts PROJECT_ID, which this module cannot import (context.ts imports it). */
const PROJECT_ID_FORM = /^[A-Za-z0-9_-]{1,64}$/;
/** A6.3b: a name or description as the copy carried it. The import parser accepts any string, so these do too; they are bounded and escaped where shown. */
const text = (v: unknown): v is string => typeof v === "string";
const instant = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v) && !Number.isNaN(Date.parse(v));

/** Each validator returns the value, rebuilt from the fields it allows, or a reason. Unknown fields are refused. */
const VALIDATE: { [K in RecordKind]: (data: unknown) => { ok: true; value: Shapes[K] } | { ok: false; reason: string } } = {
  library(data) {
    if (!isObject(data) || !onlyKeys(data, ["composition", "version", "scenario", "state", "panel", "opened"])) return { ok: false, reason: "library: not the preferences shape" };
    if (!nullableId(data.composition) || !nullableVersion(data.version) || !nullableId(data.scenario) || !nullableId(data.state)) return { ok: false, reason: "library: a selection field is invalid" };
    if (data.panel !== "library" && data.panel !== "inspector") return { ok: false, reason: "library: panel is invalid" };
    if (data.opened !== undefined && data.opened !== "gallery" && data.opened !== "editor") return { ok: false, reason: "library: opened is invalid" };
    const value: LibraryPrefs = { composition: data.composition as string | null, version: data.version as number | null, scenario: data.scenario as string | null, state: data.state as string | null, panel: data.panel };
    if (data.opened !== undefined) value.opened = data.opened;
    return { ok: true, value };
  },
  approvals(data) {
    if (!isObject(data) || !onlyKeys(data, ["records"]) || !Array.isArray(data.records)) return { ok: false, reason: "approvals: not the records shape" };
    const records: ApprovalRecord[] = [];
    for (const [i, r] of data.records.entries()) {
      const pins = isObject(r) ? r.pins : undefined;
      const ok =
        isObject(r) &&
        onlyKeys(r, ["composition", "version", "compositionSha256", "pins", "scenarios"]) &&
        typeof r.composition === "string" && ID.test(r.composition) &&
        nullableVersion(r.version) && r.version !== null &&
        typeof r.compositionSha256 === "string" && HEX64.test(r.compositionSha256) &&
        isObject(pins) &&
        // messageVersion (P2b) names the A2UI version the check gated. A record written before it has none: it is kept
        // as evidence, and matches no current pins, so it reads as needing a re-check rather than as approved.
        onlyKeys(pins, ["contractSha256", "profileSha256", "toolchainSha256", "interactionSha256", "compositionSha256", "composition", "version", "messageVersion"]) &&
        (pins.messageVersion === undefined || pins.messageVersion === "0.9.1" || pins.messageVersion === "1.0") &&
        ["contractSha256", "profileSha256", "toolchainSha256", "interactionSha256", "compositionSha256"].every((k) => typeof pins[k] === "string" && HEX64.test(pins[k] as string)) &&
        pins.composition === r.composition && pins.version === r.version && pins.compositionSha256 === r.compositionSha256 &&
        Array.isArray(r.scenarios) &&
        r.scenarios.every(
          (s) =>
            isObject(s) &&
            onlyKeys(s, ["id", "expect", "outcome", "matches", "refusedBy"]) &&
            typeof s.id === "string" && ID.test(s.id) &&
            (s.expect === "ok" || s.expect === "refused") &&
            (s.outcome === "ok" || s.outcome === "refused") &&
            typeof s.matches === "boolean" &&
            (s.refusedBy === undefined || typeof s.refusedBy === "string"),
        );
      if (!ok) return { ok: false, reason: `approvals: record ${i} is invalid` };
      records.push(structuredClone(r) as unknown as ApprovalRecord);
    }
    return { ok: true, value: { records } };
  },
  versions(data) {
    if (!isObject(data) || !onlyKeys(data, ["approved", "retired"]) || !Array.isArray(data.approved) || !Array.isArray(data.retired)) return { ok: false, reason: "versions: not the versions shape" };
    if (!data.retired.every((k) => typeof k === "string" && KEY.test(k))) return { ok: false, reason: "versions: a retired version is not <id>@<version>" };
    let approved: CompositionDefinition[] = [];
    if (data.approved.length > 0) {
      // The one composition language: an approved version is checked by the parser, as a packaged one is (0.3 reads 0.2).
      const probe = parseCompositionsSidecar({ compositionsSidecar: "0.3", status: "approved", reference: { name: "probe", dspack: "0", version: "0" }, baseSha256: "0".repeat(64), blocks: [], compositions: data.approved });
      if (!probe.ok) return { ok: false, reason: `versions: ${probe.issues[0]?.path}: ${probe.issues[0]?.message}` };
      if (probe.sidecar.compositions.some((c) => c.status !== "approved")) return { ok: false, reason: "versions: only approved versions are kept here; drafts have their own record" };
      approved = probe.sidecar.compositions;
    }
    return { ok: true, value: { approved, retired: [...data.retired] as string[] } };
  },
  authorization(data) {
    if (!isObject(data) || !onlyKeys(data, ["withdrawn"]) || !Array.isArray(data.withdrawn)) return { ok: false, reason: "authorization: not the authorization shape" };
    const seen = new Set<string>();
    for (const w of data.withdrawn) {
      if (!isObject(w) || !onlyKeys(w, ["composition", "version", "compositionSha256", "origin"])) return { ok: false, reason: "authorization: a withdrawal has unknown fields" };
      if (typeof w.composition !== "string" || !Number.isInteger(w.version) || (w.version as number) < 1) return { ok: false, reason: "authorization: a withdrawal does not name a version" };
      if (typeof w.compositionSha256 !== "string" || !/^[0-9a-f]{64}$/.test(w.compositionSha256)) return { ok: false, reason: "authorization: a withdrawal does not name its exact definition" };
      if (w.origin !== "packaged" && w.origin !== "device") return { ok: false, reason: "authorization: a withdrawal's origin is packaged or device" };
      const k = `${w.composition}@${w.version}`;
      if (seen.has(k)) return { ok: false, reason: `authorization: ${k} is withdrawn twice` };
      seen.add(k);
    }
    return { ok: true, value: { withdrawn: structuredClone(data.withdrawn) as Withdrawal[] } };
  },
  promotions(data) {
    if (!isObject(data) || !onlyKeys(data, ["promoted"]) || !Array.isArray(data.promoted)) return { ok: false, reason: "promotions: not the promotions shape" };
    const seen = new Set<string>();
    for (const p of data.promoted) {
      if (!isObject(p) || !onlyKeys(p, ["composition", "block", "version", "reference", "source"])) return { ok: false, reason: "promotions: a promotion has unknown fields" };
      if (p.source !== undefined) {
        const src = p.source;
        if (!isObject(src) || !onlyKeys(src, ["surface", "expansionDigest"]) || typeof src.surface !== "string" || !/^[A-Za-z0-9._-]{1,80}$/.test(src.surface) || typeof src.expansionDigest !== "string" || !HEX64.test(src.expansionDigest))
          return { ok: false, reason: "promotions: a promotion's source is an accepted surface and its expansion digest" };
      }
      if (typeof p.composition !== "string" || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(p.composition)) return { ok: false, reason: "promotions: a promotion does not name a composition" };
      if (typeof p.block !== "string" || !Number.isInteger(p.version) || (p.version as number) < 1 || typeof p.reference !== "string") return { ok: false, reason: "promotions: a promotion does not name its block" };
      if (seen.has(p.composition)) return { ok: false, reason: `promotions: ${p.composition} is listed twice` };
      seen.add(p.composition);
    }
    return { ok: true, value: { promoted: structuredClone(data.promoted) as Promotion[] } };
  },
  appearance(data) {
    // A workspace appearance is a closed-enum proposal, never token values (T4): every field is checked here, and
    // the compiler checks it again before anything is applied.
    if (!isObject(data) || !onlyKeys(data, ["base", "custom", "workspace"])) return { ok: false, reason: "appearance: not the appearance shape" };
    if (!(BASES as readonly unknown[]).includes(data.base)) return { ok: false, reason: "appearance: unknown base appearance" };
    const custom = data.custom;
    if (!isObject(custom) || !onlyKeys(custom, Object.keys(CUSTOM_ENUMS)) || Object.keys(custom).length !== Object.keys(CUSTOM_ENUMS).length) return { ok: false, reason: "appearance: the custom direction is incomplete or has unknown fields" };
    for (const [k, allowed] of Object.entries(CUSTOM_ENUMS)) if (!(allowed as readonly unknown[]).includes(custom[k])) return { ok: false, reason: `appearance: custom ${k} is not one of the compiler's choices` };
    const ws = data.workspace;
    if (!isObject(ws) || !onlyKeys(ws, Object.keys(WORKSPACE_ENUMS)) || Object.keys(ws).length !== Object.keys(WORKSPACE_ENUMS).length) return { ok: false, reason: "appearance: the workspace choices are incomplete or have unknown fields" };
    for (const [k, allowed] of Object.entries(WORKSPACE_ENUMS)) if (!(allowed as readonly unknown[]).includes(ws[k])) return { ok: false, reason: `appearance: workspace ${k} is not one of its choices` };
    return { ok: true, value: structuredClone(data) as unknown as AppearanceRecord };
  },
  view(data) {
    if (!isObject(data) || !onlyKeys(data, ["library"]) || typeof data.library !== "boolean") return { ok: false, reason: "view: not the view shape" };
    return { ok: true, value: { library: data.library } };
  },
  context(data) {
    if (isObject(data) && onlyKeys(data, ["kind"]) && data.kind === "sample") return { ok: true, value: { kind: "sample" } };
    if (isObject(data) && onlyKeys(data, ["kind", "id"]) && data.kind === "project" && typeof data.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(data.id)) return { ok: true, value: { kind: "project", id: data.id } };
    return { ok: false, reason: "context: the sample, or a project by its id" };
  },
  journeyPlace(data) {
    // Flow and step ids are the project's own strings: bounded, printable, and nothing else beside them.
    const anId = (v: unknown): v is string => typeof v === "string" && v.length >= 1 && v.length <= 128 && !/[\u0000-\u001f\u007f]/.test(v);
    if (!isObject(data) || !onlyKeys(data, ["place"]) || !("place" in data)) return { ok: false, reason: "journeyPlace: not the place's shape" };
    const p = data.place;
    if (p === null) return { ok: true, value: { place: null } };
    if (!isObject(p) || !onlyKeys(p, ["journey", "step", "at"]) || !anId(p.journey) || !anId(p.step) || !Number.isSafeInteger(p.at) || (p.at as number) < 0 || (p.at as number) > 999)
      return { ok: false, reason: "journeyPlace: a journey's id, a step's id and a position, and nothing else" };
    return { ok: true, value: { place: { journey: p.journey, step: p.step, at: p.at as number } } };
  },
  conversions(data) {
    if (!isObject(data) || !onlyKeys(data, ["converted"]) || !Array.isArray(data.converted)) return { ok: false, reason: "conversions: not the conversions shape" };
    // Names are the project's own strings: bounded, printable, and nothing else beside them.
    const aName = (v: unknown): v is string => typeof v === "string" && v.trim().length >= 1 && v.length <= 200 && !/[\u0000-\u001f\u007f]/.test(v);
    const seen = new Set<string>();
    const converted: Conversion[] = [];
    for (const c of data.converted) {
      if (!isObject(c) || !onlyKeys(c, ["composition", "screen", "project", "at", "surface", "source"])) return { ok: false, reason: "conversions: a conversion has unknown fields" };
      if (typeof c.composition !== "string" || !ID.test(c.composition)) return { ok: false, reason: "conversions: a conversion does not name a composition" };
      const screen = c.screen;
      if (!isObject(screen) || !onlyKeys(screen, ["id", "name"]) || typeof screen.id !== "string" || !/^[A-Za-z0-9._-]{1,128}$/.test(screen.id) || !aName(screen.name)) return { ok: false, reason: "conversions: a conversion names its screen by id and name" };
      if (typeof c.project !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(c.project)) return { ok: false, reason: "conversions: a conversion does not name its project" };
      if (typeof c.at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(c.at) || Number.isNaN(Date.parse(c.at))) return { ok: false, reason: "conversions: a conversion's date is an ISO 8601 instant" };
      const surface = c.surface;
      if (!isObject(surface) || !onlyKeys(surface, ["form", "sha256"]) || surface.form !== CONVERSION_DIGEST_FORM || typeof surface.sha256 !== "string" || !HEX64.test(surface.sha256))
        return { ok: false, reason: `conversions: a conversion's surface digest is ${CONVERSION_DIGEST_FORM}` };
      if (c.source !== undefined && exampleSourceProblems(c.source).length > 0) return { ok: false, reason: "conversions: a conversion's source is not a source record" };
      if (seen.has(c.composition)) return { ok: false, reason: `conversions: ${c.composition} is listed twice` };
      seen.add(c.composition);
      const source = c.source as ExampleSource | undefined;
      converted.push({
        composition: c.composition,
        screen: { id: screen.id, name: screen.name },
        project: c.project,
        at: c.at,
        surface: { form: CONVERSION_DIGEST_FORM, sha256: surface.sha256 },
        ...(source ? { source: { kind: source.kind, example: { id: source.example.id, name: source.example.name }, system: { name: source.system.name, ...(source.system.version !== undefined ? { version: source.system.version } : {}) } } } : {}),
      });
    }
    return { ok: true, value: { converted } };
  },
  onboarding(data) {
    if (!isObject(data) || !onlyKeys(data, ["dismissed"]) || typeof data.dismissed !== "boolean") return { ok: false, reason: "onboarding: not the onboarding shape" };
    return { ok: true, value: { dismissed: data.dismissed } };
  },
  buildIntro(data) {
    if (!isObject(data) || !onlyKeys(data, ["dismissed"]) || typeof data.dismissed !== "boolean") return { ok: false, reason: "buildIntro: not the introduction's shape" };
    return { ok: true, value: { dismissed: data.dismissed } };
  },
  restoring(data) {
    const no = (why: string) => ({ ok: false as const, reason: `restoring: ${why}` });
    if (!isObject(data) || !onlyKeys(data, ["id", "name", "description", "startedAt", "stage", "keys"])) return no("not the journal's shape");
    if (typeof data.id !== "string" || !PROJECT_ID_FORM.test(data.id)) return no("the id is not a project id");
    if (!text(data.name) || !text(data.description)) return no("the name or description is not text");
    if (!instant(data.startedAt)) return no("startedAt is not an ISO 8601 instant");
    if (!(["staging", "staged", "unconfirmed", "rollback-incomplete"] as const).includes(data.stage as never)) return no("an unknown stage");
    if (!Array.isArray(data.keys) || data.keys.length > 16) return no("keys is not a short list");
    const own = restoreKeys(data.id);
    const allowed = new Set([...own.plain, ...own.records]);
    const keys: RestoreJournal["keys"] = [];
    for (const k of data.keys) {
      if (!isObject(k) || !onlyKeys(k, ["key", "sha256"]) || typeof k.key !== "string" || !allowed.has(k.key) || typeof k.sha256 !== "string" || !HEX64.test(k.sha256)) return no("a key is not one of this restore's own, with its digest");
      if (keys.some((x) => x.key === k.key)) return no("a key is listed twice");
      keys.push({ key: k.key, sha256: k.sha256 });
    }
    return { ok: true, value: { id: data.id, name: data.name, description: data.description, startedAt: data.startedAt, stage: data.stage as RestoreStage, keys } };
  },
  restore(data) {
    const no = (why: string) => ({ ok: false as const, reason: `restore: ${why}` });
    if (!isObject(data) || !onlyKeys(data, ["at", "name", "reference", "section", "base", "release", "counts", "compositions", "refused"])) return no("not the restore record's shape");
    if (!instant(data.at) || !text(data.name)) return no("its date or name");
    if (!(data.reference === null || data.reference === "astryx" || data.reference === "shadcn")) return no("an unknown reference");
    if (!(["restored", "absent", "refused"] as const).includes(data.section as never)) return no("an unknown section state");
    if ((data.section === "restored") !== (data.reference !== null)) return no("a reference only for a restored section");
    let base: RestoreRecord["base"] = null;
    if (data.base !== null) {
      const b = data.base;
      if (!isObject(b) || !onlyKeys(b, ["file", "here", "previous", "incomplete"]) || typeof b.file !== "string" || !HEX64.test(b.file) || typeof b.here !== "string" || !HEX64.test(b.here) || typeof b.incomplete !== "boolean") return no("its base digests");
      if (!Array.isArray(b.previous) || b.previous.length > 8 || b.previous.some((x) => typeof x !== "string" || !HEX64.test(x))) return no("its earlier digests");
      base = { file: b.file, here: b.here, previous: [...(b.previous as string[])], incomplete: b.incomplete };
    }
    let release: RestoreRecord["release"] = null;
    if (data.release !== null) {
      const r = data.release;
      const cmp = (v: unknown, stated: boolean) => v === "same" || v === "different" || (stated && v === "not-stated");
      if (!isObject(r) || !onlyKeys(r, ["packagedVersion", "upstreamVersion", "dspackFormat"]) || !cmp(r.packagedVersion, false) || !cmp(r.upstreamVersion, true) || !cmp(r.dspackFormat, true)) return no("its release comparison");
      release = { packagedVersion: r.packagedVersion as "same" | "different", upstreamVersion: r.upstreamVersion as "same" | "different" | "not-stated", dspackFormat: r.dspackFormat as "same" | "different" | "not-stated" };
    }
    if ((data.section === "restored") !== (base !== null && release !== null)) return no("base and release only for a restored section");
    const c = data.counts;
    const COUNTS = ["screens", "journeys", "blockRecords", "compositions", "finalized", "drafts", "promoted", "converted"] as const;
    if (!isObject(c) || !onlyKeys(c, [...COUNTS]) || COUNTS.some((k) => !Number.isSafeInteger(c[k]) || (c[k] as number) < 0)) return no("its counts");
    const counts = Object.fromEntries(COUNTS.map((k) => [k, c[k] as number])) as RestoreRecord["counts"];
    if (!Array.isArray(data.compositions) || data.compositions.length > 2000) return no("its compositions");
    const compositions: RestoreRecord["compositions"] = [];
    for (const item of data.compositions) {
      if (!isObject(item) || !onlyKeys(item, ["composition", "name", "promoted", "converted", "versions"]) || typeof item.composition !== "string" || !ID.test(item.composition) || !text(item.name) || typeof item.promoted !== "boolean" || typeof item.converted !== "boolean" || !Array.isArray(item.versions)) return no("a composition's entry");
      const versions: RestoreRecord["compositions"][number]["versions"] = [];
      for (const v of item.versions) {
        if (!isObject(v) || !onlyKeys(v, ["version", "finalized", "contentHash", "identity", "opens"]) || !Number.isSafeInteger(v.version) || (v.version as number) < 1 || typeof v.finalized !== "boolean" || typeof v.contentHash !== "string" || !HEX64.test(v.contentHash) || !(v.identity === null || (typeof v.identity === "string" && HEX64.test(v.identity))) || typeof v.opens !== "boolean") return no("a version's entry");
        versions.push({ version: v.version as number, finalized: v.finalized, contentHash: v.contentHash, identity: v.identity as string | null, opens: v.opens });
      }
      compositions.push({ composition: item.composition, name: item.name, promoted: item.promoted, converted: item.converted, versions });
    }
    if (!Array.isArray(data.refused) || data.refused.length > 2000) return no("its refusals");
    const refused: Refusal[] = [];
    for (const r of data.refused) {
      const position = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;
      if (isObject(r) && r.scope === "section" && onlyKeys(r, ["scope", "code"]) && (SECTION_CODES as readonly unknown[]).includes(r.code)) refused.push({ scope: "section", code: r.code as SectionCode });
      else if (isObject(r) && r.scope === "composition" && onlyKeys(r, ["scope", "code", "position", "composition", "version"]) && (COMPOSITION_CODES as readonly unknown[]).includes(r.code) && position(r.position) && (r.composition === undefined || (typeof r.composition === "string" && ID.test(r.composition))) && (r.version === undefined || (Number.isSafeInteger(r.version) && (r.version as number) >= 1)))
        refused.push({ scope: "composition", code: r.code as CompositionCode, position: r.position as number, ...(r.composition !== undefined ? { composition: r.composition as string } : {}), ...(r.version !== undefined ? { version: r.version as number } : {}) });
      else if (isObject(r) && r.scope === "conversion" && onlyKeys(r, ["scope", "code", "position", "composition"]) && (CONVERSION_CODES as readonly unknown[]).includes(r.code) && position(r.position) && typeof r.composition === "string" && ID.test(r.composition))
        refused.push({ scope: "conversion", code: r.code as ConversionCode, position: r.position as number, composition: r.composition });
      else return no("a refusal is not one A6.2 makes");
    }
    return { ok: true, value: { at: data.at as string, name: data.name as string, reference: data.reference as RestoreRecord["reference"], section: data.section as RestoreRecord["section"], base, release, counts, compositions, refused } };
  },
  restoreNotice(data) {
    if (!isObject(data) || !onlyKeys(data, ["dismissedAt"]) || !instant(data.dismissedAt)) return { ok: false, reason: "restoreNotice: a date, and nothing else" };
    return { ok: true, value: { dismissedAt: data.dismissedAt as string } };
  },
  drafts(data) {
    if (!isObject(data) || !onlyKeys(data, ["drafts"]) || !Array.isArray(data.drafts)) return { ok: false, reason: "drafts: not the drafts shape" };
    if (data.drafts.length === 0) return { ok: true, value: { drafts: [] } };
    // The one composition language: a draft is checked by the parser, as a packaged composition is (0.3 reads 0.2).
    const probe = parseCompositionsSidecar({ compositionsSidecar: "0.3", status: "draft", reference: { name: "probe", dspack: "0", version: "0" }, baseSha256: "0".repeat(64), blocks: [], compositions: data.drafts });
    if (!probe.ok) return { ok: false, reason: `drafts: ${probe.issues[0]?.path}: ${probe.issues[0]?.message}` };
    if (probe.sidecar.compositions.some((c) => c.status !== "draft")) return { ok: false, reason: "drafts: only drafts are stored here; approved versions are packaged and immutable" };
    return { ok: true, value: { drafts: probe.sidecar.compositions } };
  },
};

const schemaName = (kind: RecordKind) => `composer.experimental.workspace/${kind}`;

/**
 * A3 (the review's N5): a conversion record names its project, and a project's store (context.ts scopedStore) says
 * which project it holds. A record there naming another project is not this project's: it is read as malformed (not
 * shown, never a screen's or a composition's source), kept once by the next write as every malformed record is, and
 * never written. The record's shape, its digest and the export are unchanged; carrying a record between projects is A6's.
 */
function foreign<K extends RecordKind>(kind: K, value: Shapes[K], store: KeyValueStore): string | null {
  const project = (store as { project?: unknown }).project;
  if (kind !== "conversions" || typeof project !== "string") return null;
  return (value as StoredConversions).converted.some((c) => c.project !== project) ? "conversions: a conversion names another project" : null;
}

/** SW-1: a record's text exactly as stored: null when there is none, undefined when storage refuses the read. */
export function storedText(kind: RecordKind, store: KeyValueStore): string | null | undefined {
  try {
    return store.getItem(KEYS[kind]);
  } catch {
    return undefined;
  }
}

/** Read and validate one record. Never writes. */
export function readRecord<K extends RecordKind>(kind: K, store: KeyValueStore | null = browserStore()): ReadResult<Shapes[K]> {
  const fallback = structuredClone(DEFAULTS[kind]) as Shapes[K];
  if (!store) return { status: "unavailable", value: fallback };
  let raw: string | null;
  try {
    raw = store.getItem(KEYS[kind]);
  } catch {
    return { status: "unavailable", value: fallback };
  }
  if (raw === null) return { status: "missing", value: fallback };
  let envelope: unknown;
  try {
    envelope = JSON.parse(raw);
  } catch {
    return { status: "malformed", value: fallback, reason: "not JSON" };
  }
  if (!isObject(envelope) || envelope.schema !== schemaName(kind) || !Number.isSafeInteger(envelope.version) || !onlyKeys(envelope, ["schema", "version", "data"])) {
    return { status: "malformed", value: fallback, reason: "not a workspace record envelope" };
  }
  if (envelope.version !== VERSIONS[kind]) return { status: "incompatible", value: fallback, found: envelope.version };
  const checked = VALIDATE[kind](envelope.data);
  if (!checked.ok) return { status: "malformed", value: fallback, reason: checked.reason };
  const elsewhere = foreign(kind, checked.value as Shapes[K], store);
  return elsewhere === null ? { status: "ok", value: checked.value as Shapes[K] } : { status: "malformed", value: fallback, reason: elsewhere };
}

/**
 * Validate and write one record. A record this build cannot read is never lost: a malformed one is copied
 * once to `<key>.preserved` first, and an incompatible one is not overwritten at all.
 */
export function writeRecord<K extends RecordKind>(kind: K, value: Shapes[K], store: KeyValueStore | null = browserStore()): WriteResult {
  const checked = VALIDATE[kind](value);
  if (!checked.ok) return { ok: false, reason: `refused before writing: ${checked.reason}` };
  if (!store) return { ok: false, reason: "storage is unavailable; kept for this session only" };
  const elsewhere = foreign(kind, checked.value as Shapes[K], store);
  if (elsewhere !== null) return { ok: false, reason: `refused before writing: ${elsewhere}` };
  const current = readRecord(kind, store);
  if (current.status === "incompatible") return { ok: false, reason: `a record written by another version (${String(current.found)}) is kept; this build does not overwrite it` };
  try {
    if (current.status === "malformed") {
      const preserved = `${KEYS[kind]}.preserved`;
      if (store.getItem(preserved) === null) store.setItem(preserved, store.getItem(KEYS[kind]) ?? "");
    }
    store.setItem(KEYS[kind], JSON.stringify({ schema: schemaName(kind), version: VERSIONS[kind], data: checked.value }));
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: `not saved (${error instanceof Error ? error.name : "storage error"}); kept for this session only` };
  }
}

/**
 * Keep the latest check record per composition version and A2UI version (P2b review N1). A record is replaced
 * only by a newer passing check of the same version in the same A2UI version, which recheck issued and the caller
 * converted with approvalRecord; a failed re-check produces no record, so it never replaces the last valid one.
 * Records of the same composition version in other A2UI versions coexist: checking one never overwrites
 * another's. A historical record that names no A2UI version (written before P2b) is kept as evidence and never
 * replaced. A record is evidence of a check, never a person's approval (authority.ts).
 */
export function withApproval(stored: StoredApprovals, record: ApprovalRecord): StoredApprovals {
  const same = (r: ApprovalRecord) => r.composition === record.composition && r.version === record.version && r.pins.messageVersion === record.pins.messageVersion;
  const others = stored.records.filter((r) => !same(r));
  const order = (r: ApprovalRecord) => `${r.composition}@${String(r.version).padStart(6, "0")}/${r.pins.messageVersion ?? ""}`;
  return { records: [...others, record].sort((a, b) => order(a).localeCompare(order(b))) };
}

/**
 * The stored check record of a composition version in an A2UI version, and the A2UI versions other records of it
 * name. Without a record for that version, a historical record naming none is returned (it reads as needing a
 * re-check, never as current).
 */
export function approvalRecordFor(stored: StoredApprovals, c: { id: string; version: number }, messageVersion: string): { record: ApprovalRecord | undefined; others: string[] } {
  const mine = stored.records.filter((r) => r.composition === c.id && r.version === c.version);
  const record = mine.find((r) => r.pins.messageVersion === messageVersion) ?? mine.find((r) => r.pins.messageVersion === undefined);
  const others = [...new Set(mine.map((r) => r.pins.messageVersion).filter((v): v is NonNullable<typeof v> => v !== undefined && v !== messageVersion))].sort();
  return { record, others };
}
