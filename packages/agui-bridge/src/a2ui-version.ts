/**
 * The version-aware A2UI delivery (P2b; docs/repositioning/p2a/AGUI-P2B-RECOMMENDATION.md).
 *
 * AG-UI does not read a tool result's content, and the a2ui-toolkit envelope (`{"a2ui_operations": [...]}`) is
 * version-neutral, so an A2UI 1.0 operation travels in the same envelope as a 0.9.1 one. What is versioned is
 * Composer's own boundary: every operation in one delivery must declare a supported version, all of one protocol
 * line. An operation with no version, an unsupported one, or a delivery that mixes lines is refused, and an error
 * envelope goes in its place: it is never sent on a guess. No toolkit code is copied and nothing is forked; the
 * toolkit's 0.9-only generation helpers are not used.
 *
 * Which versions are supported, and that "v0.9" and "v0.9.1" are the one 0.9.1 line, is the shared definition
 * (@dspack-studio/a2ui-versions), read here exactly as the canvas, replay and the governed host read it.
 */
import { SUPPORTED_ENVELOPES, streamLine, type A2uiLine } from "@dspack-studio/a2ui-versions";

/** The A2UI envelope versions a delivery may carry: the shared definition's. */
export const A2UI_ENVELOPE_VERSIONS: readonly string[] = SUPPORTED_ENVELOPES;

export type OperationsVersion = { ok: true; line: A2uiLine; envelopes: string[] } | { ok: false; reason: string };

/** The one protocol line a list of operations is written in, or why there is none. Null for an empty list. */
export function operationsVersion(ops: ReadonlyArray<unknown>): OperationsVersion | null {
  const r = streamLine(ops, "operation");
  if (r === null) return null;
  return r.ok ? { ok: true, line: r.line, envelopes: r.envelopes } : { ok: false, reason: r.reason };
}
