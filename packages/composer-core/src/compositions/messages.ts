/**
 * The renderer's action message, checked over data (S2b; docs/repositioning/s2b/DESIGN.md, section 5).
 *
 * `parseActionMessage` holds the checks the host's `actionOfMessage` made, in the same order. It reads the surface it
 * is checked against as plain data: the surface's id, the envelope version its messages were written in, and the
 * catalog it was created with. These are what a server records when it issues a surface, so no emitted message has to
 * be kept and no client's reconstruction of the surface is trusted.
 *
 * A refusal is a code with a structured issue: a reason from a closed set, an action field from the closed action
 * vocabulary (ACTION_FIELDS), or a count. It never carries a value or a field name the message sent. The host builds
 * its existing wording from the issue and the message it holds (host.ts); a server uses the issue alone.
 *
 * Pure: no state, no storage, no clock.
 */
import { lineOfEnvelope, sameLine } from "@dspack-studio/a2ui-versions";
import type { ActionEvent } from "./host";

/**
 * The action fields an issued surface produces (P2b review N6). The specification's action object also allows
 * `userMessage` and `metadata`; `@a2ui/web_core` writes them only when a surface's action names them, and no surface
 * Composer issues does. `catalogId` is accepted only as the surface's own catalog.
 */
export const ACTION_FIELDS: readonly string[] = Object.freeze(["name", "surfaceId", "sourceComponentId", "timestamp", "context", "catalogId"]);
const ACTION_KEYS = new Set(ACTION_FIELDS);
const STRING_FIELDS = ["name", "surfaceId", "sourceComponentId", "timestamp"] as const;
export type ActionStringField = (typeof STRING_FIELDS)[number];

/** What a message is checked against: the surface as issued. Null when no surface is shown. */
export interface IssuedMessageFacts {
  readonly surfaceId: string;
  /** The envelope `version` the surface's messages were written in. */
  readonly envelope: string | undefined;
  /** The catalog the surface was created with. */
  readonly catalogId: string | undefined;
}

/** Why a message is refused. Closed reasons, closed field names, counts; never a value or a name the message sent. */
export type MessageIssue =
  | { code: "malformed"; reason: "not-object" | "not-one-envelope" | "action-not-object" | "context-not-object" | "catalog-not-string" | "catalog-mismatch" }
  | { code: "malformed"; reason: "unexpected-fields"; count: number }
  | { code: "malformed"; reason: "field-not-string"; field: ActionStringField }
  | { code: "wrong-version"; reason: "no-version" | "unsupported-version" | "other-line" };

export type ParsedMessage =
  | { ok: true; event: ActionEvent }
  | {
      ok: false;
      issue: MessageIssue;
      /**
       * The surface id and action name the message claims, where it is an object with an action object: for the host's
       * own log only. Unchecked client values: never put them in a refusal, a stored record or a log line on a server.
       */
      claimed: { surfaceId?: string; name?: string };
    };

/**
 * The action event a renderer-to-agent message carries, when it is exactly one action envelope written in the A2UI line
 * of the issued surface it names. Refusals in the order the host has always made them.
 */
export function parseActionMessage(message: unknown, issued: IssuedMessageFacts | null): ParsedMessage {
  const refuse = (issue: MessageIssue, claimed: { surfaceId?: string; name?: string } = {}): ParsedMessage => ({ ok: false, issue, claimed });
  if (!message || typeof message !== "object" || Array.isArray(message)) return refuse({ code: "malformed", reason: "not-object" });
  const m = message as Record<string, unknown>;
  const keys = Object.keys(m);
  const a = m.action as Record<string, unknown> | undefined;
  const claimed = a && typeof a === "object" && !Array.isArray(a) ? { surfaceId: typeof a.surfaceId === "string" ? a.surfaceId : undefined, name: typeof a.name === "string" ? a.name : undefined } : {};
  if (m.version === undefined) return refuse({ code: "wrong-version", reason: "no-version" }, claimed);
  if (typeof m.version !== "string" || !lineOfEnvelope(m.version)) return refuse({ code: "wrong-version", reason: "unsupported-version" }, claimed);
  if (keys.length !== 2 || !("action" in m)) return refuse({ code: "malformed", reason: "not-one-envelope" }, claimed);
  if (!a || typeof a !== "object" || Array.isArray(a)) return refuse({ code: "malformed", reason: "action-not-object" });
  const extra = Object.keys(a).filter((k) => !ACTION_KEYS.has(k));
  if (extra.length > 0) return refuse({ code: "malformed", reason: "unexpected-fields", count: extra.length }, claimed);
  for (const field of STRING_FIELDS) {
    if (typeof a[field] !== "string") return refuse({ code: "malformed", reason: "field-not-string", field }, claimed);
  }
  if (!a.context || typeof a.context !== "object" || Array.isArray(a.context)) return refuse({ code: "malformed", reason: "context-not-object" }, claimed);
  if ("catalogId" in a) {
    if (typeof a.catalogId !== "string") return refuse({ code: "malformed", reason: "catalog-not-string" }, claimed);
    if (issued && a.surfaceId === issued.surfaceId && a.catalogId !== issued.catalogId) return refuse({ code: "malformed", reason: "catalog-mismatch" }, claimed);
  }
  if (issued && a.surfaceId === issued.surfaceId && !sameLine(m.version, issued.envelope)) return refuse({ code: "wrong-version", reason: "other-line" }, claimed);
  return { ok: true, event: { name: a.name as string, surfaceId: a.surfaceId as string, sourceComponentId: a.sourceComponentId as string, context: a.context as Record<string, unknown>, timestamp: a.timestamp as string } };
}
