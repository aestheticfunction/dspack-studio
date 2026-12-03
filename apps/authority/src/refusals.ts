/**
 * The closed set of refusal codes (S0 section 5), as far as S1b, S1c and S2b use them. A refusal is a code, optionally with
 * `fields`: each a field name from the server's own request schema (never one a client invented) and a code. Unknown
 * client fields are counted, never named. No refusal carries a value a client sent.
 */
export const REFUSAL_CODES = [
  // Request
  "invalid-request",
  "too-large",
  "unsupported-media-type",
  "unsupported-version",
  // Principal
  "unauthenticated",
  "forbidden",
  "authority-unavailable",
  // Definition
  "unknown",
  "altered",
  "version-conflict",
  "not-final",
  "unsupported-contract",
  "invalid-definition",
  // Lifecycle
  "conflict",
  "not-validated",
  "stale-validation",
  "withdrawn",
  "not-withdrawn",
  "needs-recheck",
  "unsafe",
  // S1c: a publication whose approval is not the one that stands, or a credential operation with nothing to act on
  "ineligible",
  // S2b: sessions and surfaces
  "not-published",
  "expired",
  "mixed-version",
  "outcome-pending",
  "private-input-unsupported",
  "no-adapter",
  "capacity",
  // S2b: the pipeline's stages, when a surface cannot be issued
  "data",
  "state",
  "expand",
  "lint",
  "emit",
  "attach",
  "layout",
  "gates",
  // S2b: the host's action codes, unchanged (S2a acceptance.ts), and settlement
  "stale",
  "duplicate",
  "locked",
  "needs-confirmation",
  "unauthorized",
  "payload-mismatch",
  "invalid-input",
  "unrecorded",
  "wrong-version",
  "malformed",
  "unknown-key",
  "invalid-outcome",
] as const;
export type RefusalCode = (typeof REFUSAL_CODES)[number];

/** Codes a field can be refused with: closed too. */
export const FIELD_CODES = ["required", "type", "format", "range", "unexpected", "mismatch", "unknown", "private-unmasked", "password-not-private", "password-undeclared"] as const;
export type FieldCode = (typeof FIELD_CODES)[number];

export interface FieldIssue {
  field: string;
  code: FieldCode;
}

/**
 * S2b: what an agent's refusal may add to its code. Every member is closed: a discriminator from a fixed list, a
 * declared input's name with its issue code and declared limit, a field from the closed action vocabulary, a count, a
 * pipeline stage, or a commitment key and status of the caller's own session. Never a value a client sent, an issued
 * literal a client could have supplied, a reason string or a field name a client invented (decision 182).
 */
export const DETAIL_REASONS = [
  // Messages (composer-core messages.ts)
  "not-object", "no-version", "unsupported-version", "not-one-envelope", "action-not-object", "unexpected-fields", "field-not-string", "context-not-object", "catalog-not-string", "catalog-mismatch", "other-line",
  // Actions (acceptance.ts)
  "accepted-here", "earlier-open", "withdrawn", "shown-before-withdrawal", "approval", "surface-pins", "unexpected-keys", "payload-value",
  // S2b
  "operation", "replaced", "ended", "session", "surface", "toolchain", "prerequisites", "intent", "no-evidence", "status",
  // The S2b remediation
  "settlement", "confirmation", "selection",
  // The S2b follow-up: no reviewed confirmation contract (confirmation-contracts.ts)
  "contract",
] as const;
export type DetailReason = (typeof DETAIL_REASONS)[number];
export const INPUT_ISSUE_CODES = ["not-text", "too-long", "required", "too-short", "not-a-date", "not-a-real-date", "not-a-whole-number", "out-of-range"] as const;
export const OUTCOMES = ["pending", "succeeded", "failed", "unknown"] as const;

export interface RefusalDetail {
  reason?: DetailReason;
  /** A commitment key: only one of the caller's own session. */
  key?: string;
  status?: (typeof OUTCOMES)[number];
  /** Declared inputs, each with its issue code and the declared limit it broke. */
  inputs?: Array<{ input: string; code: (typeof INPUT_ISSUE_CODES)[number]; maxLength?: number; minLength?: number; minimum?: number; maximum?: number }>;
  /** A field of the closed action vocabulary, or a count of fields a message should not have had. */
  field?: "name" | "surfaceId" | "sourceComponentId" | "timestamp";
  count?: number;
}

export class Refusal extends Error {
  constructor(
    readonly code: RefusalCode,
    readonly fields: FieldIssue[] = [],
    readonly unknownFields = 0,
    readonly detail?: RefusalDetail,
  ) {
    super(code);
  }
}

export const HTTP_STATUS: Record<RefusalCode, number> = {
  "invalid-request": 400,
  "too-large": 413,
  "unsupported-media-type": 415,
  "unsupported-version": 400,
  unauthenticated: 401,
  forbidden: 403,
  "authority-unavailable": 503,
  unknown: 404,
  altered: 409,
  "version-conflict": 409,
  "not-final": 422,
  "unsupported-contract": 422,
  "invalid-definition": 422,
  conflict: 409,
  "not-validated": 422,
  "stale-validation": 422,
  withdrawn: 409,
  "not-withdrawn": 409,
  "needs-recheck": 422,
  unsafe: 422,
  ineligible: 422,
  "not-published": 409,
  expired: 410,
  "mixed-version": 409,
  "outcome-pending": 409,
  "private-input-unsupported": 422,
  "no-adapter": 422,
  capacity: 429,
  data: 422,
  state: 422,
  expand: 422,
  lint: 422,
  emit: 422,
  attach: 422,
  layout: 422,
  gates: 422,
  stale: 409,
  duplicate: 409,
  locked: 409,
  "needs-confirmation": 409,
  unauthorized: 403,
  "payload-mismatch": 422,
  "invalid-input": 422,
  unrecorded: 503,
  "wrong-version": 422,
  malformed: 400,
  "unknown-key": 404,
  "invalid-outcome": 422,
};

const INPUT_NAME = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const ACTION_FIELDS = ["name", "surfaceId", "sourceComponentId", "timestamp"] as const;

/**
 * A refusal's detail, read again member by member against the closed vocabulary above, for a channel that carries it
 * outside the JSON answer (the AG-UI stream). Anything not in the vocabulary is dropped; a key must have the form of a
 * commitment key (the project adds one only for the caller's own session).
 */
export function allowedDetail(d: unknown, keyForm: RegExp): RefusalDetail | undefined {
  if (!d || typeof d !== "object" || Array.isArray(d)) return undefined;
  const x = d as Record<string, unknown>;
  const out: RefusalDetail = {};
  if ((DETAIL_REASONS as readonly unknown[]).includes(x.reason)) out.reason = x.reason as DetailReason;
  if (typeof x.key === "string" && keyForm.test(x.key)) out.key = x.key;
  if ((OUTCOMES as readonly unknown[]).includes(x.status)) out.status = x.status as RefusalDetail["status"];
  if ((ACTION_FIELDS as readonly unknown[]).includes(x.field)) out.field = x.field as RefusalDetail["field"];
  if (Number.isSafeInteger(x.count) && (x.count as number) >= 0) out.count = x.count as number;
  if (Array.isArray(x.inputs)) {
    const inputs: NonNullable<RefusalDetail["inputs"]> = [];
    for (const i of x.inputs as Array<Record<string, unknown>>) {
      if (!i || typeof i.input !== "string" || !INPUT_NAME.test(i.input) || !(INPUT_ISSUE_CODES as readonly unknown[]).includes(i.code)) continue;
      const limits = Object.fromEntries((["maxLength", "minLength", "minimum", "maximum"] as const).filter((k) => typeof i[k] === "number" && Number.isFinite(i[k])).map((k) => [k, i[k] as number]));
      inputs.push({ input: i.input, code: i.code as (typeof INPUT_ISSUE_CODES)[number], ...limits });
    }
    if (inputs.length > 0) out.inputs = inputs;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** The JSON a refusal is sent as: the code, the server's own field names, a count of unknown ones. */
export function refusalBody(r: Refusal): { code: RefusalCode; fields?: FieldIssue[]; unknownFields?: number; detail?: RefusalDetail } {
  return { code: r.code, ...(r.fields.length > 0 ? { fields: r.fields } : {}), ...(r.unknownFields > 0 ? { unknownFields: r.unknownFields } : {}), ...(r.detail && Object.keys(r.detail).length > 0 ? { detail: r.detail } : {}) };
}
