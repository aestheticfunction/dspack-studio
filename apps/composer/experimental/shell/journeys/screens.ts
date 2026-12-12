/**
 * V5: the project's screens as Build's list shows them (V5.0 section 2, D1). A screen is a kept example; the design
 * system's own examples are listed apart, behind their disclosure, and only those it can draw now. Each is drawn from
 * the project's own emit (the pipeline every surface goes through), so a screen the design system refuses now carries
 * the reason and is never drawn.
 *
 * Each screen also carries the names the workspace draws as a wireframe for the project's registry (the V5 review,
 * condition V3): a control drawn as one is a disabled sketch, so it is never offered as what moves a step on.
 */
import { useMemo } from "react";
import { exampleSourceOf, intentLabel, type ExampleSourceRead } from "@dspack-studio/composer-core";
import { useComposer } from "../../../app/state";
import { wireframedNames } from "../../workspace/registries";
import { drawScreen, type Drawn } from "./canvas";

export interface Screen {
  id: string;
  name: string;
  intent: string;
  purpose: string;
  prompt?: string;
  description?: string;
  surface: unknown;
  /** One of the design system's own examples, not a kept screen. */
  reference: boolean;
  /** A1: where a kept screen came from (its `x-source` record, or the sentence kept before A1); null for none. */
  source?: ExampleSourceRead | null;
  drawn: Drawn;
  /** The component names drawn as a wireframe here, for the project's registry: none of their controls can be pressed. */
  wireframed: ReadonlySet<string>;
}

export interface Screens {
  /** Kept screens, in the order they were kept. */
  kept: Screen[];
  /** The design system's examples it can draw now. */
  examples: Screen[];
  byId: Map<string, Screen>;
}

const NONE: ReadonlySet<string> = new Set();

type Example = { id: string; name?: unknown; intent?: unknown; prompt?: unknown; description?: unknown; surface?: unknown; [key: string]: unknown };

export function useScreens(): Screens {
  const { contract, profile, emit, referenceExampleIds, isExample, manifest } = useComposer();
  const registryId = manifest?.previewRegistry as string | undefined;
  return useMemo(() => {
    const byCatalog = new Map<unknown, ReadonlySet<string>>();
    const wireframedFor = (drawn: Drawn): ReadonlySet<string> => {
      if (!drawn.ok) return NONE;
      const catalog = drawn.emitted.catalog;
      let names = byCatalog.get(catalog);
      if (!names) byCatalog.set(catalog, (names = new Set(wireframedNames(registryId, catalog))));
      return names;
    };
    const examples = ((contract?.examples ?? []) as Example[]).filter((e) => e && typeof e.id === "string");
    const emitted = new Map((emit?.surfaces ?? []).map((s) => [s.name, s]));
    const all = examples.map((e): Screen => {
      const s = emitted.get(e.id);
      const drawn: Drawn =
        s && s.messages && s.messages.length
          ? { ok: true, emitted: { messages: s.messages, catalog: emit?.catalog } }
          : s?.error
            ? { ok: false, reason: s.error, casualties: [...s.error.matchAll(/component '([\w-]+)' is a declared casualty/g)].map((m) => m[1]!) }
            : drawScreen(contract, profile, e.id, e.surface);
      const intent = typeof e.intent === "string" ? e.intent : "";
      return {
        id: e.id,
        name: typeof e.name === "string" && e.name.trim() ? e.name : e.id,
        intent,
        purpose: intent ? intentLabel((contract ?? {}) as Record<string, unknown>, intent) : "",
        ...(typeof e.prompt === "string" ? { prompt: e.prompt } : {}),
        ...(typeof e.description === "string" ? { description: e.description } : {}),
        surface: e.surface,
        reference: !isExample && referenceExampleIds !== null && referenceExampleIds.has(e.id),
        source: exampleSourceOf(e),
        drawn,
        wireframed: wireframedFor(drawn),
      };
    });
    return {
      kept: all.filter((s) => !s.reference),
      examples: all.filter((s) => s.reference && s.drawn.ok),
      byId: new Map(all.map((s) => [s.id, s])),
    };
  }, [contract, profile, emit, referenceExampleIds, isExample, registryId]);
}
