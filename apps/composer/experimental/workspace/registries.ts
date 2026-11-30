/**
 * The registries the experimental workspace draws with: the application's own (app/registries.ts), plus the native
 * Spinner and Skeleton for shadcn/ui (P2b), which only an experimental build activates (independent P2b review,
 * B1). A default build aliases this directory to nothing, so it never imports
 * `@dspack-studio/shadcn-renderers/native-loading`, and its shadcn/ui surfaces keep drawing those two names through
 * the wireframe fallback, as before P2b. The application's other views, in either build, are unchanged.
 */
import type { Registry } from "@dspack-studio/a2ui-ingest";
import { withNativeLoading } from "@dspack-studio/shadcn-renderers/native-loading";
import { registryFor as applicationRegistryFor } from "../../app/registries";

export { canvasScopeFor } from "../../app/registries";

const activated = new WeakMap<Registry, Registry>();

/** The same registry as the application's (one object per catalog), with native loading renders for shadcn/ui. */
export function registryFor(id: string | undefined, catalog: unknown): Registry {
  const base = applicationRegistryFor(id, catalog);
  if (id !== "shadcn") return base;
  let r = activated.get(base);
  if (!r) activated.set(base, (r = withNativeLoading(base)));
  return r;
}
