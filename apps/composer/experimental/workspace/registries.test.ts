/**
 * The experimental workspace's registries (registries.ts): what C5a and C5b, and P2b before them, activate for
 * shadcn/ui, and only there. The application's registries, which the default build and every view outside the
 * workspace draw with, are unchanged.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nativeRegistryFor, registryFor as applicationRegistryFor, wireframeFallbackNames as applicationFallback } from "../../app/registries";
import { componentsIn, wireframeLabel } from "./gallery";
import { registryFor, wireframeFallbackNames } from "./registries";

const catalog = (v: "v0_9_1" | "v1_0") => JSON.parse(readFileSync(new URL(`../../../../packages/contracts/out/catalog.shadcn-v3.${v}.json`, import.meta.url), "utf8"));
const A1_A2 = ["Label", "Separator", "Textarea", "Checkbox", "Switch", "RadioGroup"];
// The catalog plan's later groups: not drawn natively by anything yet, so still a wireframe, and said so.
const STILL_WIREFRAME = ["DropdownMenu", "Popover", "Sheet", "Avatar", "AspectRatio", "Tabs", "Progress", "Sonner"];

describe.each(["v0_9_1", "v1_0"] as const)("the workspace's shadcn/ui registry, catalog %s", (v) => {
  const cat = catalog(v);

  it("draws A1 and A2 natively, and P2b's Spinner and Skeleton; the later groups stay wireframes", () => {
    expect(wireframeFallbackNames("shadcn", cat)).toEqual(STILL_WIREFRAME);
    for (const name of [...A1_A2, "Spinner", "Skeleton", "Select"]) expect(registryFor("shadcn", cat).custom[name], name).toBeTypeOf("function");
  });

  it("leaves the application's registry as it was: the default build still draws A1 and A2 as wireframes", () => {
    const app = applicationFallback("shadcn", cat);
    for (const name of [...A1_A2, "Spinner", "Skeleton"]) expect(app, name).toContain(name);
    // The application's registry draws them with its wireframe fallback, never with the workspace's renders.
    const appRegistry = applicationRegistryFor("shadcn", cat);
    for (const name of [...A1_A2, "Select"]) expect(appRegistry.custom[name], name).not.toBe(registryFor("shadcn", cat).custom[name]);
    for (const name of A1_A2) expect(nativeRegistryFor("shadcn")!.custom[name], name).toBeUndefined();
  });

  it("is one registry per catalog, so the canvas does not rebuild on every render", () => {
    expect(registryFor("shadcn", cat)).toBe(registryFor("shadcn", cat));
  });

  it("a composition is 'Partly a wireframe' in the gallery only for what the canvas still draws as one", () => {
    const fallback = new Set(wireframeFallbackNames("shadcn", cat));
    const messages = [{ version: "v0.9", updateComponents: { surfaceId: "s", components: ["Card", "Switch", "Checkbox", "Textarea", "Separator"].map((component, i) => ({ id: `c${i}`, component })) } }];
    expect(wireframeLabel(componentsIn(messages), fallback)).toBeNull();
    const withTabs = [{ version: "v0.9", updateComponents: { surfaceId: "s", components: [{ id: "a", component: "Card" }, { id: "b", component: "Tabs" }] } }];
    expect(wireframeLabel(componentsIn(withTabs), fallback)).toBe("Partly a wireframe");
  });
});

describe("other design systems", () => {
  it("Astryx is drawn by the application's registry, untouched", () => {
    const astryx = JSON.parse(readFileSync(new URL("../../../../packages/contracts/out/catalog.v0_9_1.json", import.meta.url), "utf8"));
    expect(registryFor("astryx", astryx)).toBe(applicationRegistryFor("astryx", astryx));
    expect(wireframeFallbackNames("astryx", astryx)).toEqual(applicationFallback("astryx", astryx));
  });
});
