/**
 * The version-aware A2UI delivery (P2b; docs/repositioning/p2a/AGUI-P2B-RECOMMENDATION.md).
 *
 * AG-UI does not read a tool result's content, and the a2ui-toolkit envelope (`{"a2ui_operations": [...]}`) is
 * version-neutral, so an A2UI 1.0 operation travels in the same envelope as a 0.9 one. What is versioned is
 * Composer's own boundary: every operation in one delivery must declare the same supported A2UI version. An
 * operation with no version, an unsupported one, or a delivery that mixes versions is refused, and an error
 * envelope goes in its place: it is never sent on a guess. No toolkit code is copied and nothing is forked; the
 * toolkit's 0.9-only generation helpers are not used.
 */

/** The A2UI envelope versions a delivery may carry. */
export const A2UI_ENVELOPE_VERSIONS = ["v0.9", "v0.9.1", "1.0"] as const;
export type A2uiEnvelopeVersion = (typeof A2UI_ENVELOPE_VERSIONS)[number];

export type OperationsVersion = { ok: true; version: A2uiEnvelopeVersion } | { ok: false; reason: string };

/** The one A2UI version a list of operations is written in, or why there is none. Null for an empty list. */
export function operationsVersion(ops: ReadonlyArray<unknown>): OperationsVersion | null {
  if (ops.length === 0) return null;
  let version: A2uiEnvelopeVersion | undefined;
  for (const [i, op] of ops.entries()) {
    const declared = op && typeof op === "object" && !Array.isArray(op) ? (op as Record<string, unknown>).version : undefined;
    if (declared === undefined) return { ok: false, reason: `operation ${i + 1} declares no A2UI version` };
    if (!(A2UI_ENVELOPE_VERSIONS as readonly unknown[]).includes(declared)) return { ok: false, reason: `operation ${i + 1} declares A2UI version ${JSON.stringify(declared)}, which is not supported (${A2UI_ENVELOPE_VERSIONS.join(", ")})` };
    if (version !== undefined && declared !== version) return { ok: false, reason: `the operations mix A2UI versions (${JSON.stringify(version)} and ${JSON.stringify(declared)})` };
    version = declared as A2uiEnvelopeVersion;
  }
  return { ok: true, version: version! };
}
