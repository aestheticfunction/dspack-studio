/**
 * The authority's only log: a closed set of events, each with a closed set of fields. Every value is either a code
 * from a closed set, a number, or an identifier the server itself generated and resolved (never a value a request
 * carried before the server resolved it). Invocation logs are off in the proposed configuration (wrangler.jsonc), so
 * nothing else about a request is logged: not its path, headers, query or body.
 *
 * One catch-all logs an unexpected error by its class name only, never its message (a message can quote input).
 */
export const LOG_EVENTS = ["request", "refused", "changed", "fence.fanout", "directory.index", "execution.dispatch", "error"] as const;
export type LogEvent = (typeof LOG_EVENTS)[number];

const FIELDS = ["requestId", "route", "status", "code", "op", "tenantId", "projectId", "personId", "generation", "sequence", "fenced", "of", "errorClass"] as const;
type Field = (typeof FIELDS)[number];

export function log(event: LogEvent, fields: Partial<Record<Field, string | number | boolean>> = {}): void {
  const line: Record<string, unknown> = { event };
  for (const key of FIELDS) if (fields[key] !== undefined) line[key] = fields[key];
  console.log(JSON.stringify(line));
}

/** The class of an unexpected error, as long as it looks like a class name; never its message. */
export function errorClass(error: unknown): string {
  const name = (error as { constructor?: { name?: unknown } })?.constructor?.name;
  return typeof name === "string" && /^[A-Za-z][A-Za-z0-9]{0,40}$/.test(name) ? name : "Unknown";
}
