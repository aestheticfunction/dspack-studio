/**
 * P2b: Spinner and Skeleton, with the approved accessibility mapping (dspack-emit docs/A2UI-1.0-MESSAGES.md,
 * "For P2b"), from the real shadcn/ui v3 example (ex.orders-table-loading) emitted at 0.9.1 and at 1.0.
 *
 * Static markup here proves what each render writes on its own element. What `@a2ui/react` adds through
 * `accessibilityRef` and on the component's host, and what assistive technology is given, is checked in the
 * browser (e2e/composer-p2b.spec.ts).
 */
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { emitSurface, loadProfile } from "@aestheticfunction/dspack-emit";
import { nativeLoadingRenders, SkeletonRender, SpinnerRender, withNativeLoading } from "./native-loading";
import { shadcnRegistry } from "./registry";

const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));
const contract = read("../../contracts/shadcn-v3.dspack.json");
const profile = loadProfile(read("../../contracts/shadcn-v3.profile.json"));

const spinner = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(SpinnerRender, { props }));
const skeleton = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(SkeletonRender, { props }));

/** The emitted props of every component of one type in ex.orders-table-loading, at one version. */
function emitted(component: string, a2uiVersion: "0.9.1" | "1.0"): Array<Record<string, unknown>> {
  const example = contract.examples.find((e: any) => e.id === "ex.orders-table-loading");
  const { messages } = emitSurface(example.surface, contract, { profile, a2uiVersion });
  return (messages as any[]).flatMap((m) => m.updateComponents?.components ?? []).filter((c: any) => c.component === component);
}

describe("Spinner", () => {
  it("is the shadcn/ui status icon: role=status, Loading by default, spinning", () => {
    const html = spinner({});
    expect(html).toMatch(/^<svg[^>]*role="status"/);
    expect(html).toContain('aria-label="Loading"');
    expect(html).toContain("animate-spin");
    // Reduced motion: it stops spinning and stays a visible arc with its status name (computed in the browser:
    // e2e/composer-p2b.spec.ts).
    expect(html).toContain("motion-reduce:animate-none");
    expect(html).not.toContain("aria-hidden");
  });

  it("a label the surface gives replaces Loading, and adds no second name: 0.9.1 aria-label, 1.0 @accessibility.label", () => {
    for (const props of [{ "aria-label": "Loading orders" }, { "@accessibility": { label: "Loading orders" } }]) {
      const html = spinner(props);
      expect(html.match(/aria-label=/g)).toHaveLength(1);
      expect(html).toContain('aria-label="Loading orders"');
      expect(html).not.toContain(">Loading<");
    }
  });

  it("hidden goes on the status element itself: 0.9.1 aria-hidden, 1.0 @accessibility.hidden", () => {
    for (const props of [{ "aria-hidden": true }, { "@accessibility": { hidden: true } }]) expect(spinner(props)).toMatch(/^<svg[^>]*aria-hidden="true"/);
  });

  it("the real example's Spinner, emitted in each version, renders the same accessible element", () => {
    const v09 = emitted("Spinner", "0.9.1");
    const v10 = emitted("Spinner", "1.0");
    expect(v09).toHaveLength(1);
    expect(v09[0]).toMatchObject({ "aria-label": "Loading orders" });
    expect(v10[0]).toMatchObject({ "@accessibility": { label: "Loading orders" } });
    expect(v10[0]).not.toHaveProperty("aria-label");
    const strip = ({ id: _i, component: _c, ...p }: Record<string, unknown>) => p;
    expect(spinner(strip(v10[0]!))).toBe(spinner(strip(v09[0]!)));
  });
});

describe("Skeleton", () => {
  it("a sized, pulsing placeholder with no role, and no aria-hidden unless asked for", () => {
    const html = skeleton({ className: "h-4 w-40" });
    expect(html).toBe('<div data-slot="skeleton" class="bg-accent animate-pulse motion-reduce:animate-none rounded-md h-4 w-40"></div>');
    expect(html).not.toContain("role=");
  });

  it("hidden goes on the placeholder itself: 0.9.1 aria-hidden, 1.0 @accessibility.hidden", () => {
    for (const props of [{ className: "h-4 w-16", "aria-hidden": true }, { className: "h-4 w-16", "@accessibility": { hidden: true } }]) {
      expect(skeleton(props)).toBe('<div data-slot="skeleton" aria-hidden="true" class="bg-accent animate-pulse motion-reduce:animate-none rounded-md h-4 w-16"></div>');
    }
  });

  it("is activated beside Spinner only through native-loading, with provenance tagging; the default registry has neither (P2b review B1)", () => {
    expect(shadcnRegistry.custom.Spinner).toBeUndefined();
    expect(shadcnRegistry.custom.Skeleton).toBeUndefined();
    const activated = withNativeLoading(shadcnRegistry);
    expect(activated.custom.Spinner).toBe(nativeLoadingRenders.Spinner);
    expect(Object.keys(activated.custom).sort()).toEqual([...Object.keys(shadcnRegistry.custom), "Skeleton", "Spinner"].sort());
    for (const name of ["Spinner", "Skeleton"]) {
      const html = renderToStaticMarkup(createElement((activated.custom as any)[name], { props: {}, context: { componentModel: { id: `x-${name}` } } }));
      expect(html).toContain(`data-a2ui-component="${name}"`);
      expect(html).toContain(`data-a2ui-id="x-${name}"`);
    }
  });
});
