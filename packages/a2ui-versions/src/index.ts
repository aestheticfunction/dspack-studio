/**
 * Which A2UI protocol versions Composer supports, in one place (P2b remediation N5).
 *
 * The specification's own definitions, at the pinned upstream (fixtures/a2ui/PIN.md in dspack-emit;
 * docs/repositioning/protocol-check/p0/pin.json here):
 * - **0.9.1** (`specification/v0_9_1`): every message's `version` is `{ "enum": ["v0.9", "v0.9.1"] }`. Both spellings
 *   are valid 0.9.1 envelopes; `specification/versions.json` lists v0.9.1 and v0.9 as "previous" versions.
 *   Composer's emitter (dspack-emit 0.9.0) writes `"v0.9"`, and a renderer answers a surface in the spelling the
 *   surface was created with, so either can arrive.
 * - **1.0** (`specification/v1_0`): `{ "const": "1.0" }`.
 * - **0.8** is deprecated and not supported.
 *
 * So a version is identified by its **line**: `"0.9.1"` or `"1.0"`. Two envelopes of the same line are one version;
 * envelopes of two lines in one stream are mixed. Every boundary reads its version through `lineOfEnvelope` and
 * `streamLine`; none spells the supported set itself.
 */

/** The protocol lines Composer renders and governs. */
export const A2UI_LINES = ["0.9.1", "1.0"] as const;
export type A2uiLine = (typeof A2UI_LINES)[number];

/** Every envelope `version` value Composer accepts, and its line. */
export const ENVELOPE_LINE: Readonly<Record<string, A2uiLine>> = Object.freeze({ "v0.9": "0.9.1", "v0.9.1": "0.9.1", "1.0": "1.0" });

/** The envelope values, in a stable order. */
export const SUPPORTED_ENVELOPES: readonly string[] = Object.freeze(Object.keys(ENVELOPE_LINE));

/** What Composer itself writes for each line (dspack-emit's dialect): never the alias. */
export const CANONICAL_ENVELOPE: Readonly<Record<A2uiLine, string>> = Object.freeze({ "0.9.1": "v0.9", "1.0": "1.0" });

export function isA2uiLine(v: unknown): v is A2uiLine {
  return typeof v === "string" && (A2UI_LINES as readonly string[]).includes(v);
}

/** The line an envelope `version` value belongs to, or undefined when it is missing or unsupported. */
export function lineOfEnvelope(version: unknown): A2uiLine | undefined {
  return typeof version === "string" && Object.prototype.hasOwnProperty.call(ENVELOPE_LINE, version) ? ENVELOPE_LINE[version] : undefined;
}

/** Whether two envelope values are the same version (the same line). */
export function sameLine(a: unknown, b: unknown): boolean {
  const x = lineOfEnvelope(a);
  return x !== undefined && x === lineOfEnvelope(b);
}

export type StreamLine =
  | { ok: true; line: A2uiLine; envelopes: string[] }
  | { ok: false; code: "missing" | "unsupported" | "mixed"; reason: string };

/**
 * The one line a list of messages (or operations) is written in. Null for an empty list. Every item must declare a
 * supported version, and all must be of one line: the two 0.9.1 spellings together are one line, not mixed.
 */
export function streamLine(items: readonly unknown[], noun = "message"): StreamLine | null {
  if (items.length === 0) return null;
  let line: A2uiLine | undefined;
  let first: string | undefined;
  const envelopes = new Set<string>();
  for (const [i, item] of items.entries()) {
    const declared = item && typeof item === "object" && !Array.isArray(item) ? (item as Record<string, unknown>).version : undefined;
    if (declared === undefined) return { ok: false, code: "missing", reason: `${noun} ${i + 1} declares no A2UI version` };
    const l = lineOfEnvelope(declared);
    if (!l) return { ok: false, code: "unsupported", reason: `${noun} ${i + 1} declares A2UI version ${JSON.stringify(declared)}, which is not supported (supported: ${SUPPORTED_ENVELOPES.join(", ")})` };
    if (line !== undefined && l !== line) return { ok: false, code: "mixed", reason: `the ${noun}s mix A2UI versions: ${noun} ${i + 1} is ${JSON.stringify(declared)}, earlier ones ${JSON.stringify(first)}` };
    line = l;
    first ??= declared as string;
    envelopes.add(declared as string);
  }
  return { ok: true, line: line!, envelopes: [...envelopes] };
}
