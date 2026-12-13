/**
 * Compositions: making a composition from a screen kept in Build (A3; docs/repositioning/d1-publication/v5/CONVERSION.md,
 * as amended by the owner's decisions A3-I = I1 and A3-D = D1, functional/A3.md).
 *
 * Not implemented yet: this file holds the conversion's types so that its tests can be written first.
 */
import type { CompositionDefinition } from "./schema";

type Json = Record<string, any>;

/** The longest a typed field can be when the design system's contract gives no limit: set by the conversion, and said so. */
export const CONVERSION_INPUT_LIMIT = 120;
/** The form of a source surface's digest: a definition hash's form (apps/authority/src/engine.ts HASH_ALG). */
export const CONVERSION_DIGEST_FORM = "sha256:loader-json/1";
export const CONVERSION_EXAMPLE = { id: "as-kept-from-build", title: "As kept from Build" } as const;

/** A screen as the project stores it: one of its contract's examples. */
export interface ConversionScreen {
  id: string;
  name: string;
  intent: string;
  prompt?: string;
  description?: string;
  surface: unknown;
}

/** One emitted component that sends an action, read from the screen's own emission: never guessed from a name. */
export interface ConversionSender {
  /** The catalog component ("Button", "AlertDialog"). */
  component: string;
  /** The action it sends. */
  action: string;
}

/** What the caller knows that the screen's stored form does not say. The conversion draws and stores nothing itself. */
export interface ConversionFacts {
  /** The design system's contract: a text field's limit and date type are read from it. */
  contract: Json;
  /** The composition ids the project already uses. */
  taken: Iterable<string>;
  /** Whether the screen passes the design system's rules now, by the caller's own lint and emission. */
  rules: { ok: true } | { ok: false; reason: string; casualties: string[] };
  /** The block the project's own record proves the screen was built from, if any. */
  block: { id: string; name: string } | null;
  /** Every component of the screen's emission that sends an action. */
  sends: ConversionSender[];
  /** The component names the caller's renderer draws as a wireframe, of those this screen uses. */
  wireframed: string[];
  /** Parts the caller's renderer does not draw that hold something that sends an action. */
  undrawn: Array<{ part: string; actions: string[] }>;
}

export type ConversionRefusal =
  | { kind: "block"; block: { id: string; name: string } }
  | { kind: "rules"; reason: string; casualties: string[] }
  | { kind: "radio-group"; count: number }
  /** Literal ids used by more than one part (A3-D = D1), and ids that would be one id once emitted. */
  | { kind: "shared-ids"; ids: string[]; emittedAlike: Array<[string, string]> }
  | { kind: "undrawn"; parts: string[] };

export interface ConversionReport {
  /** How many parts the layout has. */
  parts: number;
  cut: { name: boolean; summary: boolean };
  inputs: Array<{ name: string; node: string; label: string; kind: "text" | "date"; maxLength: number; limit: "contract" | "conversion"; private: boolean }>;
  actions: Array<{ name: string; node: string; label: string; consequential: boolean }>;
  /** Controls carried as they are drawn, whose value no action sends. `typedInputLater`: a text field that cannot take typed input in a composition yet (A3-I = I1). */
  notSent: Array<{ component: string; label: string; value: string; typedInputLater: boolean }>;
  /** Parts that send an action and have no id, so nothing declares them. */
  undeclared: Array<{ kind: "button" | "confirmation" | "other"; label: string; action: string }>;
  /** Text fields that could take typed input, without an id. */
  fieldsWithoutId: string[];
  /** A declared action that more than one part sends. */
  sameAction: Array<{ action: string; count: number }>;
  /** Buttons with an id that send nothing as they are drawn: no action is declared for them. */
  silent: Array<{ node: string; label: string }>;
  /** Rows written one by one: the same shape more than once under one part, or a list written into a value. */
  rows: Array<{ component: string; count: number }>;
  wireframed: string[];
  /** As far as the report can tell: nothing sends an undeclared action and no action has two senders. The draft's own checks decide. */
  checksCanPass: boolean;
}

export type ConversionResult = { made: false; refusals: ConversionRefusal[] } | { made: true; definition: CompositionDefinition; report: ConversionReport };

export interface ConversionWords {
  carried: string[];
  notSent: string[];
  authoring: string[];
  approval: string[];
}

const pending = (): never => {
  throw new Error("A3: the conversion is not implemented yet");
};

export function convertScreen(_screen: ConversionScreen, _facts: ConversionFacts): ConversionResult {
  return pending();
}

export function conversionWords(_report: ConversionReport): ConversionWords {
  return pending();
}

export function conversionRefusalWords(_refusal: ConversionRefusal, _system: string): { reason: string; offer: string; way: "block" | "screen" } {
  return pending();
}

export async function conversionDigest(_surface: unknown): Promise<{ form: typeof CONVERSION_DIGEST_FORM; sha256: string }> {
  return pending();
}
