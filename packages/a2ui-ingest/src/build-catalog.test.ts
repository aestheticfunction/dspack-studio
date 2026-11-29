/**
 * buildCatalog on @a2ui/react 0.16: every name in the catalog enters the renderable Catalog, and a registry that asks
 * to reuse the basic catalog is refused, because no React implementation of it is published any more.
 */
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCatalog, catalogFor } from "./buildCatalog";

const catalog = JSON.parse(readFileSync(new URL("../../contracts/out/catalog.v0_9_1.json", import.meta.url), "utf8"));
const names = Object.keys(catalog.components);

describe("buildCatalog", () => {
  it("accepts every catalog name, with custom visuals and placeholders for the rest", () => {
    const built = buildCatalog(catalog, { reuseBasic: new Set(), custom: { Text: (p: any) => createElement("p", null, p.props?.text) } });
    expect(built.names).toEqual(names);
    expect(built.unimplemented).toEqual(names.filter((n) => n !== "Text"));
    for (const n of names) expect(built.catalog.components.get(n)?.name).toBe(n);
  });

  it("refuses reuseBasic rather than drawing nothing: no React basic catalog exists upstream any more", () => {
    expect(() => buildCatalog(catalog, { reuseBasic: new Set(["Text"]), custom: {} })).toThrow(/reuseBasic is not supported.*Text/);
  });

  it("builds once per registry and catalog content, so remounting a canvas defines no new custom elements", () => {
    const registry = { reuseBasic: new Set<string>(), custom: {} };
    const first = catalogFor(catalog, registry);
    expect(catalogFor(catalog, registry)).toBe(first);
    // Each fresh build gives every component a new implementation, which upstream hosts in a new custom element.
    expect(buildCatalog(catalog, registry).catalog.components.get(names[0]!)).not.toBe(first.catalog.components.get(names[0]!));
    expect(catalogFor(catalog, { reuseBasic: new Set<string>(), custom: {} })).not.toBe(first);
    // An equal catalog derived again (the surface editor does this on every edit) shares the build; new content does not.
    expect(catalogFor(JSON.parse(JSON.stringify(catalog)), registry)).toBe(first);
    expect(catalogFor({ ...catalog, title: "changed" }, registry)).not.toBe(first);
  });
});
