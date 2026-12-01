/**
 * The closed set of refusal codes (S0 section 5), as far as S1b and S1c use them. A refusal is a code, optionally with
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
] as const;
export type RefusalCode = (typeof REFUSAL_CODES)[number];

/** Codes a field can be refused with: closed too. */
export const FIELD_CODES = ["required", "type", "format", "range", "unexpected", "mismatch", "unknown", "private-unmasked", "password-not-private", "password-undeclared"] as const;
export type FieldCode = (typeof FIELD_CODES)[number];

export interface FieldIssue {
  field: string;
  code: FieldCode;
}

export class Refusal extends Error {
  constructor(
    readonly code: RefusalCode,
    readonly fields: FieldIssue[] = [],
    readonly unknownFields = 0,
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
};

/** The JSON a refusal is sent as: the code, the server's own field names, a count of unknown ones. */
export function refusalBody(r: Refusal): { code: RefusalCode; fields?: FieldIssue[]; unknownFields?: number } {
  return { code: r.code, ...(r.fields.length > 0 ? { fields: r.fields } : {}), ...(r.unknownFields > 0 ? { unknownFields: r.unknownFields } : {}) };
}
