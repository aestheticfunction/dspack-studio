/**
 * A3: what Build's conversion dialog asks of the workspace (conversion.ts holds the rules; this is the one place that
 * puts a project's own records in front of them). Build imports this only when the dialog opens, so Build itself does
 * not carry the composition runtime.
 *
 * `openConversion` reads: the project's compositions, what was made from this screen before, whether the screen is a
 * block's own expansion, and the plan. It writes nothing. `make` reads the project's records again (another tab may
 * have changed them), and stores the planned draft and its record together, or neither.
 */
import { conversionRefusalWords, conversionWords, type ConversionWords } from "@dspack-studio/composer-core/compositions";
import { acceptedSurfaces } from "./build-blocks";
import { contextKey, scopedStore, type WorkspaceContext } from "./context";
import { a2uiVersionInUse, conversionDay, conversionRecord, conversionsFrom, planConversion, storeConversion, type ConversionPlan, type ConvertibleScreen } from "./conversion";
import { afterOwn } from "../../app/page-writes";
import { bindingFor, governorFor, loadLibrary, takenIds } from "./runtime";
import { browserStore, type KeyValueStore } from "./storage";

/** A composition made from this screen before, that the project still has. */
export interface MadeBefore {
  id: string;
  version: number;
  name: string;
  day: string;
}

export interface ConversionSession {
  plan: ConversionPlan;
  /** The report in the designer's words, when a draft can be made. */
  words: ConversionWords | null;
  /** Why the screen is not converted and what to do instead, when it is refused. */
  refusals: Array<{ reason: string; offer: string | null; way: "block" | null }>;
  already: MadeBefore[];
  /** The design system's name, as the workspace's binding knows it. */
  system: string;
  /** The A2UI version the draft was checked in: the one Compositions has in use. */
  a2ui: "0.9.1" | "1.0";
  /** Store the planned draft and where it came from. Refused, with nothing written, when either cannot be kept. */
  make(): Promise<{ ok: true; id: string; version: number } | { ok: false; reason: string }>;
}

export interface ConversionInput {
  context: WorkspaceContext;
  screen: ConvertibleScreen;
  /** What the project accepted in Build: its block provenance and its examples (project-compositions.tsx). */
  accepted: { provenance: Record<string, unknown>; examples: ReadonlyArray<{ id?: unknown; name?: unknown; surface?: unknown }> };
  store?: KeyValueStore | null;
  now?: () => Date;
}

const projectStore = (context: WorkspaceContext): KeyValueStore | null => scopedStore(browserStore() as never, context) as KeyValueStore | null;

export async function openConversion(input: ConversionInput): Promise<ConversionSession> {
  const { context, screen } = input;
  const store = input.store === undefined ? projectStore(context) : input.store;
  const binding = bindingFor(context);
  const a2ui = a2uiVersionInUse();
  const [loaded, governor, surfaces] = await Promise.all([loadLibrary(store, { world: "sample", binding }), governorFor("none", undefined, a2ui, binding), acceptedSurfaces(binding, input.accepted).catch(() => [])]);
  const built = surfaces.find((s) => s.surface === screen.id);
  const versions = loaded.library.entries.flatMap((e) => e.versions);
  const plan = await planConversion({
    screen,
    binding,
    governor,
    taken: [...takenIds(loaded)],
    names: versions.map((v) => v.name),
    block: built ? { id: built.block.id, name: built.block.name } : null,
  });
  const already = conversionsFrom(loaded, screen.id).map((c): MadeBefore => {
    const latest = loaded.library.entry(c.composition)!.versions.reduce((a, b) => (b.version > a.version ? b : a));
    return { id: latest.id, version: latest.version, name: latest.name, day: conversionDay(c) };
  });
  return {
    plan,
    words: plan.outcome === "made" ? conversionWords(plan.report) : null,
    refusals: plan.outcome === "refused" ? plan.refusals.map((r) => conversionRefusalWords(r, binding.label)) : [],
    already,
    system: binding.label,
    a2ui,
    make: async () => {
      if (plan.outcome !== "made") return { ok: false, reason: "this screen is not converted" };
      if (context.kind !== "project") return { ok: false, reason: "only a project keeps compositions" };
      // SW-1: after any edit this page began in Compositions and has not stored yet.
      const stored = await afterOwn(contextKey(context), async () => {
        const fresh = await loadLibrary(store, { world: "sample", binding });
        const record = await conversionRecord(plan.definition!, screen, context.id, (input.now ?? (() => new Date()))());
        return storeConversion(fresh, plan.definition!, record, store);
      });
      return stored.ok ? { ok: true, id: stored.id, version: stored.version } : { ok: false, reason: stored.reason };
    },
  };
}
