/**
 * The one form in which a renderer-to-agent action message is kept for inspection (P2b review N6).
 *
 * A message is validated transiently, as it arrives, by the governed host (composer-core host.ts actMessage,
 * ACTION_FIELDS); nothing of it is spread into a diagnostic, a trace, the agent's context or stored evidence. What
 * is kept is an allowlist: the A2UI version (only as a string), the four identifying fields (only as strings) and
 * the context in its recordable form, every sensitive value already replaced by the host's redaction. Any other
 * field the message carried is named, never valued.
 */
type Json = Record<string, unknown>;

const KEPT = ["name", "surfaceId", "sourceComponentId", "timestamp"] as const;

export interface ActionDiagnostic {
  version: string | null;
  action: { name?: string; surfaceId?: string; sourceComponentId?: string; timestamp?: string; context: Json };
  /** Fields of the message's action that are not kept: names only, never values. */
  notKept?: string[];
}

export function actionDiagnostic(message: unknown, recordableContext: Json): ActionDiagnostic {
  const m = message && typeof message === "object" ? (message as { version?: unknown; action?: unknown }) : {};
  const a = m.action && typeof m.action === "object" && !Array.isArray(m.action) ? (m.action as Json) : {};
  const action: ActionDiagnostic["action"] = { context: recordableContext };
  for (const k of KEPT) if (typeof a[k] === "string") action[k] = a[k] as string;
  const notKept = Object.keys(a).filter((k) => k !== "context" && !(KEPT as readonly string[]).includes(k)).sort();
  return { version: typeof m.version === "string" ? m.version : null, action, ...(notKept.length ? { notKept } : {}) };
}

/** The keys of a context, for a display that must show no value at all (the Corpus, which has no host to redact). */
export const contextKeys = (context: unknown): string[] => (context && typeof context === "object" && !Array.isArray(context) ? Object.keys(context).sort() : []);
