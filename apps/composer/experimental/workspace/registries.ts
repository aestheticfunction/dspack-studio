/**
 * The registries the experimental workspace draws with: the application's own (app/registries.ts), plus, for
 * shadcn/ui, what only an experimental build activates:
 *
 * - the native Spinner and Skeleton (P2b; independent P2b review, B1);
 * - C5a and C5b: catalog groups A1 (Label, Separator) and A2 (Textarea, Checkbox, Switch, RadioGroup) drawn natively,
 *   and the presentation mode that keeps a control whose value no action carries shown, not operable, starting with
 *   the existing Select (docs/repositioning/d1-publication/c5/C5-RECORD.md).
 *
 * Their stylesheet is loaded by the workspace's root module (library.tsx), as the application's layout loads the
 * default one, so a module that only reads these registries (and its unit tests) needs no compiled stylesheet.
 *
 * - the V5 review's condition V3: a wireframe drawn here prints no component ids (honest-wireframe.tsx).
 *
 * A default build aliases this directory to nothing, so it never imports `@dspack-studio/shadcn-renderers/native-loading`
 * or `@dspack-studio/shadcn-form-renderers`, and its shadcn/ui surfaces keep drawing those names through the
 * wireframe fallback, as before. The application's other views, in either build, are unchanged.
 */
import type { Registry } from "@dspack-studio/a2ui-ingest";
import { withNativeForms } from "@dspack-studio/shadcn-form-renderers";
import { withNativeLoading } from "@dspack-studio/shadcn-renderers/native-loading";
import { registryFor as applicationRegistryFor, nativeRegistryFor } from "../../app/registries";
import { withHonestWireframes } from "./honest-wireframe";

export { canvasScopeFor } from "../../app/registries";

const activated = new WeakMap<Registry, Registry>();

/** The experimental registry built on one of the application's (one object per catalog, so per base). */
function activate(base: Registry): Registry {
  let r = activated.get(base);
  if (!r) activated.set(base, (r = withNativeForms(withNativeLoading(base))));
  return r;
}

/** The same registry as the application's (one object per catalog), with what the experimental build activates. */
export function registryFor(id: string | undefined, catalog: unknown): Registry {
  const base = applicationRegistryFor(id, catalog);
  return withHonestWireframes(id === "shadcn" ? activate(base) : base, catalog, () => wireframedNames(id, catalog));
}

/** Every name the workspace draws as a wireframe: the fallback names, or all of them where there is no native registry. */
export function wireframedNames(id: string | undefined, catalog: unknown): string[] {
  if (nativeRegistryFor(id)) return wireframeFallbackNames(id, catalog);
  return Object.keys(((catalog as { components?: Record<string, unknown> } | null)?.components ?? {}) as Record<string, unknown>);
}

/**
 * The catalog's names this workspace draws as a wireframe: those its own registry has no render for. The same rule as
 * the application's `wireframeFallbackNames`, applied to the registry the workspace actually draws with, so the insert
 * list, the gallery's "Partly a wireframe" and the canvas always agree.
 */
export function wireframeFallbackNames(id: string | undefined, catalog: unknown): string[] {
  const application = nativeRegistryFor(id);
  if (!application || !catalog || typeof catalog !== "object") return [];
  const native = id === "shadcn" ? activate(application) : application;
  const names = Object.keys(((catalog as { components?: Record<string, unknown> }).components ?? {}) as Record<string, unknown>);
  return names.filter((n) => !native.reuseBasic.has(n) && !native.custom[n]);
}
