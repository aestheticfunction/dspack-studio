/**
 * withNativeForms: what the experimental workspace's shadcn/ui registry becomes (apps/composer/experimental/workspace/
 * registries.ts). A1 and A2 are added, the Select is presented (not replaced), and nothing else changes, including the
 * registry it is given, which the default build and every other view keep drawing with.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Registry } from "@dspack-studio/a2ui-ingest";
import { shadcnRegistry } from "@dspack-studio/shadcn-renderers";
import { withNativeLoading } from "@dspack-studio/shadcn-renderers/native-loading";
import { NATIVE_FORM_NAMES, withNativeForms } from "./index";

describe("withNativeForms", () => {
  it("adds A1 and A2, and presents the registry's own Select", () => {
    const r = withNativeForms(shadcnRegistry);
    for (const name of NATIVE_FORM_NAMES) expect(r.custom[name], name).toBeTypeOf("function");
    expect(r.custom.Select).not.toBe(shadcnRegistry.custom.Select);
    expect((r.custom.Select as { displayName?: string }).displayName).toBe("Presented(Select)");
  });

  it("keeps every other render, and the names drawn by the basic catalog, as they were", () => {
    const r = withNativeForms(withNativeLoading(shadcnRegistry));
    const base = withNativeLoading(shadcnRegistry);
    for (const [name, render] of Object.entries(base.custom)) if (name !== "Select") expect(r.custom[name], name).toBe(render);
    expect(r.reuseBasic).toBe(base.reuseBasic);
    // P2b's native Spinner and Skeleton survive C5's activation.
    expect(r.custom.Spinner).toBe(base.custom.Spinner);
    expect(r.custom.Skeleton).toBe(base.custom.Skeleton);
  });

  it("never changes the registry it is given", () => {
    const before = { ...shadcnRegistry.custom };
    withNativeForms(shadcnRegistry);
    expect(shadcnRegistry.custom).toEqual(before);
    for (const name of NATIVE_FORM_NAMES) expect(shadcnRegistry.custom[name], name).toBeUndefined();
  });

  it("a registry without a Select gets none", () => {
    const bare: Registry = { reuseBasic: new Set(), custom: {} };
    expect(withNativeForms(bare).custom.Select).toBeUndefined();
  });

  it("each render carries its provenance, as every registry render does (Select mode and Layers find it by it)", () => {
    const r = withNativeForms(shadcnRegistry);
    const m = renderToStaticMarkup(createElement(r.custom.Switch!, { props: { label: "x" }, context: { componentModel: { id: "notify" } } } as any));
    expect(m).toMatch(/^<span style="display:contents" data-a2ui-id="notify" data-a2ui-component="Switch">/);
  });
});
