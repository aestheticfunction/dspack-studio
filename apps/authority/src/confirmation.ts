/**
 * B2 of the S2b review: a confirmation surface binds the business details it shows.
 *
 * A surface carrying the task's consequential action is a confirmation surface. At its issuance the server derives the
 * task's confirmation snapshot from its own records (tasks.ts, `confirm`), and:
 *   1. the agent's data must state exactly the snapshot's material data: the agent never determines what is confirmed;
 *   2. the emitted messages must show each material detail as text a person reads, not only in an action's context;
 *   3. the snapshot's canonical form, with the surface's identity, is stored on the surface with its SHA-256.
 * At acceptance the snapshot is derived again, in the acceptance's own commit, and must equal what was stored; the
 * commitment carries the digest, and the adapter executes exactly the snapshot's parameters.
 */
import type { ServerTask, Snapshot } from "./tasks";

type Json = Record<string, unknown>;

/** JSON with every object's keys in order: one spelling per value. */
export function canonical(v: unknown): string {
  return JSON.stringify(sortKeys(v));
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v as Json).sort().map((k) => [k, sortKeys((v as Json)[k])]));
  return v;
}

export interface ConfirmedSurface {
  surfaceId: string;
  composition: string;
  version: number;
  definitionSha256: string;
  state: string;
}

/** The snapshot's canonical form: the task, the operation, its records, parameters and data, and the issued surface. */
export function confirmationCanonical(task: ServerTask, surface: ConfirmedSurface, s: Snapshot): string {
  return canonical({
    scheme: "composer.confirmation/1",
    task: { id: task.contract.id, version: task.contract.version },
    operation: { kind: task.operation.kind, action: task.operation.action, entity: s.entity },
    records: s.records,
    parameters: s.parameters,
    data: s.data,
    surface,
  });
}

/** Keys of an emitted component that are not text a person reads: identity, structure, styling and action wiring. */
const NOT_SHOWN = new Set(["id", "component", "child", "children", "action", "variant", "surfaceId", "catalogId", "version", "componentId", "path", "checks", "accessibility"]);

/**
 * The text an emitted surface shows: every string a component carries in its presentational properties, across both
 * protocol lines. Action events and their context are never counted, so an id bound only to an action is not shown.
 */
export function visibleText(messages: readonly unknown[]): string[] {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v as Json)) if (!NOT_SHOWN.has(k)) walk(x);
  };
  const components = (m: unknown): unknown[] => {
    const u = (m as { updateComponents?: { components?: unknown[] } })?.updateComponents;
    return Array.isArray(u?.components) ? u!.components! : [];
  };
  for (const m of messages) for (const c of components(m)) walk(c);
  return out;
}

const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether some shown text contains the token as a whole: not inside a longer word or number. */
export function shows(text: readonly string[], token: string): boolean {
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escape(token)}($|[^\\p{L}\\p{N}])`, "u");
  return text.some((t) => re.test(t));
}
