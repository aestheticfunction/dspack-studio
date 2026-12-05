/**
 * D1.3a: From a block, in a project (docs/repositioning/d1-publication/d13a/DESIGN.md, section 8, AC54).
 *
 * A project offers its own accepted Build surfaces whose provenance proves them an expansion of a block of the
 * project's packaged reference: the provenance verdict says "made with" (the trusted call re-expands to the digest it
 * recorded, and the surface is that expansion), and that exact block and version loads from the reference's bundled
 * sidecar against the base contract the project's compositions are bound to. Anything less is not offered.
 *
 * What is read is handed in by the caller: the open project's own provenance record and its own examples. Nothing here
 * reads storage, so nothing here can read another project's surfaces.
 */
import { loadBlocks, provenanceVerdict, type BlockDefinition, type LoadedBlocks } from "@dspack-studio/composer-core/blocks";
import { promoteBlockDraft } from "./authoring";
import type { Binding, LoadedLibrary } from "./runtime";
import type { KeyValueStore } from "./storage";

type Json = Record<string, any>;

export interface AcceptedSurface {
  /** The accepted example's id in the project. */
  surface: string;
  /** What the surface is called in the project (the goal that produced it). */
  name: string;
  block: BlockDefinition;
  intent: string;
  /** The block call that made it, as its provenance holds it. */
  call: Json;
  expansionDigest: string;
}

const loadedCache = new Map<string, Promise<LoadedBlocks>>();
const loadedFor = (binding: Binding): Promise<LoadedBlocks> => {
  let cached = loadedCache.get(binding.id);
  if (!cached) {
    cached = loadBlocks(binding.blocks, { baseContract: binding.contract, profile: binding.profile as never });
    loadedCache.set(binding.id, cached);
  }
  return cached;
};

/** The project's accepted surfaces that are proven expansions of its own reference's blocks, in provenance order. */
export async function acceptedSurfaces(
  binding: Binding,
  input: { provenance: Record<string, unknown>; examples: ReadonlyArray<{ id?: unknown; name?: unknown; surface?: unknown }> },
): Promise<AcceptedSurface[]> {
  const loaded = await loadedFor(binding);
  if (loaded.binding !== "ok" || !loaded.sidecar) return [];
  const out: AcceptedSurface[] = [];
  for (const [id, record] of Object.entries(input.provenance)) {
    const example = input.examples.find((e) => e.id === id);
    if (!example || !record || typeof record !== "object") continue;
    const verdict = await provenanceVerdict({ record, surface: example.surface, loaded: [loaded], project: { kind: "reference", reference: loaded.sidecar.reference } });
    if (!verdict?.madeWith) continue;
    const block = loaded.usable.find((b) => b.id === verdict.block && b.version === verdict.version);
    if (!block) continue;
    const entry = record as Json;
    out.push({ surface: id, name: typeof example.name === "string" && example.name ? example.name : id, block, intent: String(entry.intent), call: structuredClone(entry.call) as Json, expansionDigest: String(entry.expansionDigest) });
  }
  return out;
}

/** Promote an accepted surface into a draft in the library's own context, recording where it came from. */
export function promoteAcceptedSurface(loaded: LoadedLibrary, accepted: AcceptedSurface, store: KeyValueStore | null) {
  const binding = loaded.binding;
  if (!binding) return Promise.resolve({ ok: false as const, reason: "this library has no design system to promote into" });
  return promoteBlockDraft(loaded, accepted.block, binding.label, store, { surface: accepted.surface, expansionDigest: accepted.expansionDigest, intent: accepted.intent, call: accepted.call });
}
