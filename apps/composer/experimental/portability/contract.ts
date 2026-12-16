/**
 * A6.2: the portable file contract (docs/repositioning/d1-publication/functional/A6.2-ARCHITECTURE.md, section 6;
 * the owner's decisions A6.2-D1 to A6.2-D6 in A6-DECISIONS.md, section 8).
 *
 * The additive `compositions` section of a `composerProjectExport` "0.1" file: its types, its closed refusal codes and
 * the small predicates both the saver and the validator use. Declarations only: nothing here reads or writes anything.
 *
 * Nothing outside this directory's tests imports this directory (A6.2 is unexposed; A6.3 wires it). A default build
 * aliases experimental/ to nothing (next.config.mjs), and no experimental module imports it either.
 */
import type { ExampleSource } from "@dspack-studio/composer-core";
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";

/** The only hash form format 0.1 knows (A6.2-D2). Any other form is a different contract and refuses the section. */
export const HASH_FORM = "sha256:json-stringify/1" as const;
/** At most eight earlier saving digests (A6.2-D6). */
export const HISTORY_LIMIT = 8;

/** The packaged design systems a section can be bound to (A6.2-D3): only these two. */
export type ReferenceId = "astryx" | "shadcn";
export const REFERENCE_IDS: readonly ReferenceId[] = ["astryx", "shadcn"];

/**
 * What a build packages for one reference: the design system's name (its identity, compared exactly with the
 * travelling vocabulary's `name`), the label a promotion entry records, the upstream release, the DSPack format and the
 * packaged base digest. Only `name` and `label` decide anything; the rest is reported.
 */
export interface PackagedReference {
  name: string;
  label: string;
  version: string;
  dspack: string;
  baseSha256: string;
}
export type PackagedReferences = Readonly<Record<ReferenceId, PackagedReference>>;

/** A definition as it travels: the record parser's output without its legacy top-level `status`. */
export type TravellingDefinition = Omit<CompositionDefinition, "status">;

export interface PromotedFrom {
  block: string;
  version: number;
  reference: string;
  source?: { surface: string; expansionDigest: string };
}

export interface ConvertedFrom {
  screen: { id: string; name: string };
  at: string;
  surface: { form: "sha256:loader-json/1"; sha256: string };
  source?: ExampleSource;
}

/** Strict: no other key. */
export interface CompositionItem {
  composition: string;
  versions: Array<{ definition: TravellingDefinition; contentHash: string }>;
  finalized: number[];
  promotedFrom?: PromotedFrom;
  convertedFrom?: ConvertedFrom;
  itemHash: string;
}

/** Strict: no other key. */
export interface CompositionsSection {
  reference: ReferenceId;
  baseSha256: string;
  previousBases?: string[];
  previousBasesIncomplete?: true;
  hashForm: typeof HASH_FORM;
  items: CompositionItem[];
}

/* ------------------------------------------------------------------ the closed refusal codes (section 8.4) */

export const SECTION_CODES = [
  "section-not-object",
  "section-missing-field",
  "section-unknown-key",
  "reference-unknown",
  "hash-form-unknown",
  "base-malformed",
  "history-malformed",
  "items-not-array",
  "vocabulary-unnamed",
  "vocabulary-other-system",
] as const;

/**
 * The 22 codes of the addendum's section 8.2, in its order, and one more: `number-not-representable` (A6.2-D2's
 * qualification). A number the file holds that serialization cannot write back faithfully (a non-finite number such as
 * `1e400` parsed as Infinity) refuses its composition before any hash is taken, so it never silently becomes `null`.
 */
export const COMPOSITION_CODES = [
  "item-not-object",
  "item-unknown-key",
  "item-missing-field",
  "item-id-invalid",
  "versions-empty",
  "version-entry-malformed",
  "version-number-invalid",
  "content-hash-malformed",
  "item-hash-malformed",
  "finalized-malformed",
  "content-hash-mismatch",
  "item-hash-mismatch",
  "definition-status-present",
  "definition-id-mismatch",
  "versions-not-ascending",
  "finalized-unknown-version",
  "more-than-one-draft",
  "draft-not-highest",
  "duplicate-composition",
  "definition-unrepresentable",
  "promotion-malformed",
  "promotion-other-system",
  "number-not-representable",
] as const;

export const CONVERSION_CODES = ["conversion-malformed"] as const;

export type SectionCode = (typeof SECTION_CODES)[number];
export type CompositionCode = (typeof COMPOSITION_CODES)[number];
export type ConversionCode = (typeof CONVERSION_CODES)[number];
export type RefusalCode = SectionCode | CompositionCode | ConversionCode;

/**
 * One refusal, as ids, numbers and a code from the closed list: never a sentence from the file. `position` is the
 * item's index in `items` (two duplicates share a name; their positions tell them apart); `composition` is given only
 * when the item names a valid composition id.
 */
export type Refusal =
  | { scope: "section"; code: SectionCode }
  | { scope: "composition"; code: CompositionCode; position: number; composition?: string; version?: number }
  | { scope: "conversion"; code: ConversionCode; position: number; composition: string };

/* ------------------------------------------------------------------ shared predicates */

export const COMPOSITION_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
export const HEX64 = /^[0-9a-f]{64}$/;

export const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
export const onlyKeys = (value: Record<string, unknown>, allowed: readonly string[]): boolean => Object.keys(value).every((k) => allowed.includes(k));
/** Whether the object has the key as its own: a key the file holds, never one inherited. */
export const own = (value: object, key: string): boolean => Object.prototype.hasOwnProperty.call(value, key);
export const hasKeys = (value: Record<string, unknown>, needed: readonly string[]): boolean => needed.every((k) => own(value, k));
/** A version number that names one version exactly: a safe integer of at least 1 (A6.2-D2). */
export const versionNumber = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 1;
