/**
 * Native Spinner and Skeleton (P2b), with the approved accessibility mapping, kept OUT of `shadcnRegistry`.
 *
 * Product decision (independent P2b review, B1): the native implementations are kept, but only an experimental
 * build activates them, until a manual screen-reader evaluation (NVDA, JAWS or VoiceOver) confirms each Spinner is
 * announced once. The public default keeps its earlier behaviour: these two names fall back to the wireframe
 * visual. This module is its own entry point (`@dspack-studio/shadcn-renderers/native-loading`) so a default build
 * never imports it; Composer imports it only from its experimental workspace, which a default build aliases to
 * nothing.
 *
 * Reduced motion: under `prefers-reduced-motion: reduce` neither animates (`motion-reduce:animate-none`). The
 * Spinner stays a visible arc with its status name, and the Skeleton a muted placeholder of its size: a static
 * loading indication, never continuous motion.
 */
import type { Registry } from "@dspack-studio/a2ui-ingest";
import { withProvenance } from "@dspack-studio/a2ui-ingest";
import { SkeletonRender } from "./components/SkeletonRender";
import { SpinnerRender } from "./components/SpinnerRender";

export const nativeLoadingRenders: Registry["custom"] = {
  Spinner: withProvenance("Spinner", SpinnerRender),
  Skeleton: withProvenance("Skeleton", SkeletonRender),
};

/** The registry with native Spinner and Skeleton drawn in place of whatever it had for them. */
export function withNativeLoading(registry: Registry): Registry {
  return { reuseBasic: registry.reuseBasic, custom: { ...registry.custom, ...nativeLoadingRenders } };
}

export { SkeletonRender, SpinnerRender };
