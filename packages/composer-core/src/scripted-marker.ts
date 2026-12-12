/**
 * Where scripted refinement writes its marker, in one place (A1, condition C-A1-1).
 *
 * Scripted mode, the zero-model twin of a chat run, refines a surface with one deterministic, gate-neutral change: it
 * appends " (refined)", then " (refined N)", to the surface's FIRST text node, found depth-first in the surface's own
 * key order. Only when the surface has no text node does it set the top-level `id` to "refined" or "refined N" instead.
 * The change is monotonic, never idempotent, so a refinement is never a byte-identical no-op (#43).
 *
 * The browser's scripted adapter (apps/composer/app/hosted-build.ts), the agent's (apps/agent/src/project.ts) and the
 * replay comparison (build.ts) all use this module, so what is written and what is ignored can never drift apart.
 */

const MARKER = / \(refined(?: (\d+))?\)$/;
const MARKER_ID = /^refined(?: (\d+))?$/;

/** The first node carrying visible text, depth-first in the surface's own key order; null when there is none. */
export function firstTextNode(node: unknown): { text: string } | null {
  if (!node || typeof node !== "object") return null;
  const record = node as Record<string, unknown>;
  if (typeof record.text === "string") return record as { text: string };
  for (const value of Object.values(record)) {
    if (Array.isArray(value)) {
      for (const child of value) {
        const found = firstTextNode(child);
        if (found) return found;
      }
    } else if (value && typeof value === "object") {
      const found = firstTextNode(value);
      if (found) return found;
    }
  }
  return null;
}

/** Apply one scripted refinement to `surface`, in place. */
export function markScriptedRefinement(surface: Record<string, unknown>): void {
  const textNode = firstTextNode(surface);
  if (textNode) {
    const existing = MARKER.exec(textNode.text);
    const base = existing ? textNode.text.slice(0, existing.index) : textNode.text;
    const next = existing ? Number(existing[1] ?? 1) + 1 : 1;
    textNode.text = next === 1 ? `${base} (refined)` : `${base} (refined ${next})`;
  } else {
    const previous = MARKER_ID.exec(String((surface as { id?: unknown }).id ?? ""));
    const next = previous ? Number(previous[1] ?? 1) + 1 : 1;
    surface.id = next === 1 ? "refined" : `refined ${next}`;
  }
}

/**
 * A copy of `surface` without what scripted refinement writes: the marker at the end of its first text node, or,
 * only when it has no text node, a top-level `id` of the marker's form. Nothing else is touched, and the surface
 * given is never changed. A marker-shaped string anywhere else is the surface's own content.
 */
export function withoutScriptedMarker(surface: unknown): unknown {
  if (!surface || typeof surface !== "object" || Array.isArray(surface)) return surface;
  const copy = structuredClone(surface) as Record<string, unknown>;
  const textNode = firstTextNode(copy);
  if (textNode) textNode.text = textNode.text.replace(MARKER, "");
  else if (typeof copy.id === "string" && MARKER_ID.test(copy.id)) delete copy.id;
  return copy;
}
