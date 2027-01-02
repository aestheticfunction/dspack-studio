/**
 * D1.3a: the context the workspace works in (docs/repositioning/d1-publication/d13a/DESIGN.md, sections 4 and 5).
 *
 * The workspace always works in exactly one context, resolved once by the shell and passed in: the synthetic Astryx
 * sample (the connected demonstration's world), or one saved project on a packaged design system. The context alone
 * decides where records are kept, which contract compositions are bound to (runtime.ts), and which features exist.
 *
 * Storage rule. Every unscoped record is the sample's: it was written by a workspace that could show nothing but the
 * sample. So the sample keeps the legacy keys themselves (its store is the browser's, unwrapped), and a project reads
 * and writes only `composer.experimental.workspace.project.<its id>.<kind>`. Nothing is moved, copied or renamed, so
 * there is no migration that could be interrupted, and historical work is never given to whichever project is open.
 * Global records (onboarding, buildIntro, view, appearance, context) are shared by every context.
 */
import { SAMPLE, watchCompositions } from "../../app/external-changes";
import { isListed } from "../../app/page-writes";
import { NAMESPACE, type KeyValueStore } from "./storage";

export type ReferenceId = "astryx" | "shadcn";

export type WorkspaceContext = { kind: "sample" } | { kind: "project"; id: string; name: string; referenceId: ReferenceId };

export const SAMPLE_CONTEXT: WorkspaceContext = Object.freeze({ kind: "sample" });

/** The packaged design systems a project's compositions can be bound to. */
export const COMPOSABLE_REFERENCES: readonly ReferenceId[] = ["astryx", "shadcn"];

/** A project id as projects.ts makes them (a UUID, or its `p_…` fallback): nothing that could leave its scope. */
export const PROJECT_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** The records every context shares. Everything else is per context. */
export const GLOBAL_KINDS: ReadonlySet<string> = new Set(["onboarding", "buildIntro", "view", "appearance", "context"]);

/** One string per context: "sample", or "project:<id>". Never a name or a reference. */
export const contextKey = (c: WorkspaceContext): string => (c.kind === "sample" ? "sample" : `project:${c.id}`);

/** Where a context's per-context records live. */
export const scopePrefix = (c: WorkspaceContext): string => (c.kind === "sample" ? NAMESPACE : `${NAMESPACE}project.${c.id}.`);

// F-1: where a page looks for another tab's changes to compositions (external-changes.ts), which may not name these keys itself.
watchCompositions((project) => {
  const prefix = project === SAMPLE ? NAMESPACE : `${NAMESPACE}project.${project}.`;
  return { drafts: `${prefix}drafts`, approved: `${prefix}versions` };
});

/** The device authority's IndexedDB database for a context (authority.ts); the sample keeps the existing one. */
export const authorityDatabase = (c: WorkspaceContext): string => (c.kind === "sample" ? "composer.experimental.workspace" : `composer.experimental.workspace.project.${c.id}`);

type ProjectLike = { id: string; name: string; source: { kind: string; referenceId?: string; [field: string]: unknown } };

/**
 * A6.3b (A6.3-ARCHITECTURE.md 9.2 step 12, RD-12): a restore of a copy whose compositions arrived lists the project as
 * `{ kind: "imported", compositions: { reference } }`, binding it to the packaged design system they were made with.
 * Only an own `reference` of a plain object is read; anything else leaves the project unbound, as every import was.
 */
function restoredReference(member: unknown): string | undefined {
  if (!member || typeof member !== "object" || Array.isArray(member) || !Object.prototype.hasOwnProperty.call(member, "reference")) return undefined;
  const ref = (member as { reference: unknown }).reference;
  return typeof ref === "string" ? ref : undefined;
}

/**
 * The context for an open project, or why it has none: an Example session is not kept ("example"); an imported project
 * without the binding member a restore writes, a repository project, or one on another reference, has no packaged
 * binding ("source"); an id that could step outside its scope is refused ("id").
 */
export function projectContext(project: ProjectLike, options: { example?: boolean } = {}): { ok: true; context: WorkspaceContext } | { ok: false; reason: "example" | "source" | "id" } {
  if (!PROJECT_ID.test(project.id)) return { ok: false, reason: "id" };
  if (options.example) return { ok: false, reason: "example" };
  const ref = project.source.kind === "reference" ? project.source.referenceId : project.source.kind === "imported" ? restoredReference(project.source.compositions) : undefined;
  if (!ref || !(COMPOSABLE_REFERENCES as readonly string[]).includes(ref)) return { ok: false, reason: "source" };
  return { ok: true, context: { kind: "project", id: project.id, name: project.name, referenceId: ref as ReferenceId } };
}

type Listable = KeyValueStore & { readonly length?: number; key?(index: number): string | null; removeItem?(key: string): void };
/**
 * `project`: the project whose records the store holds, so a record that names another project is not taken as its own (A3,
 * the review's N5). `listed` (SW-1): whether the list of projects, as stored now, still has it; null when it cannot say.
 */
export type ScopedStore = KeyValueStore & { readonly length: number; key(index: number): string | null; removeItem(key: string): void; readonly project: string; listed(): boolean | null };

/**
 * The store a context's records go through. The sample's is the base store itself. A project's maps each
 * per-context key under its prefix, passes global records through, refuses any key outside the workspace's
 * namespace, and lists only its own keys (mapped back), so `keptCommitments` sees the project's alone.
 */
export function scopedStore<S extends Listable>(base: S | null, c: WorkspaceContext): S | ScopedStore | null {
  if (!base) return null;
  if (c.kind === "sample") return base;
  if (!PROJECT_ID.test(c.id)) return null;
  const prefix = scopePrefix(c);
  const map = (key: string): string => {
    if (!key.startsWith(NAMESPACE)) throw new Error(`outside the workspace's storage: ${key}`);
    const rest = key.slice(NAMESPACE.length);
    return GLOBAL_KINDS.has(rest.split(".")[0]!) ? key : `${prefix}${rest}`;
  };
  const own = (): string[] => {
    const out: string[] = [];
    const n = typeof base.length === "number" && base.key ? base.length : 0;
    for (let i = 0; i < n; i++) {
      const k = base.key!(i);
      if (k?.startsWith(prefix)) out.push(`${NAMESPACE}${k.slice(prefix.length)}`);
    }
    return out;
  };
  return {
    getItem: (key) => base.getItem(map(key)),
    setItem: (key, value) => base.setItem(map(key), value),
    removeItem: (key) => base.removeItem?.(map(key)),
    get length() {
      return own().length;
    },
    key: (index) => own()[index] ?? null,
    project: c.id,
    listed: () => isListed(c.id, base),
  };
}

/** Every key a project's records occupy on this device, for deletion after the project itself is gone. */
export function projectKeys(base: Listable | null, projectId: string): string[] {
  if (!base || !PROJECT_ID.test(projectId) || typeof base.length !== "number" || !base.key) return [];
  const prefix = `${NAMESPACE}project.${projectId}.`;
  const out: string[] = [];
  for (let i = 0; i < base.length; i++) {
    const k = base.key(i);
    if (k?.startsWith(prefix)) out.push(k);
  }
  return out;
}
