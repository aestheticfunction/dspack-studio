/**
 * P2b: the companions the experimental 1.0 canvas passes are dspack-emit's own (catalogCompanionSchemas), and the
 * renderer accepts them for both packaged references' 1.0 catalogs; their 0.9.1 catalogs carry none.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { catalogCompanionSchemas } from "@aestheticfunction/dspack-emit";
import { buildCatalogV1_0, companionIssues } from "@dspack-studio/a2ui-ingest";
import { registryFor } from "../../app/registries";

const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));

describe("the 1.0 canvas's companions", () => {
  for (const [ref, file, registry] of [["Astryx", "catalog.v1_0.json", "astryx"], ["shadcn/ui v3", "catalog.shadcn-v3.v1_0.json", "shadcn"]] as const) {
    it(`${ref}: dspack-emit's companion resolves, and the catalog builds with Composer's registry`, () => {
      const catalog = read(`../../../../packages/contracts/out/${file}`);
      const companions = catalogCompanionSchemas(catalog as never) as Array<Record<string, unknown>>;
      expect(companions).toHaveLength(1);
      expect(companionIssues(catalog, companions)).toEqual([]);
      const built = buildCatalogV1_0(catalog, registryFor(registry, catalog), companions);
      expect(built.names).toEqual(Object.keys(catalog.components));
      expect(built.unimplemented).toEqual([]);
    });
  }
});
