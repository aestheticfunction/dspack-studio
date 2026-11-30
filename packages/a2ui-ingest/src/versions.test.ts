/**
 * P2b: the canvas renders one explicitly selected A2UI version. Its catalog is loaded by the version's own rules
 * (1.0 through `@a2ui/web_core`'s 1.0 loader, its common types checked against the renderer's), its messages must
 * all declare that version, and the renderer-generated action message is written in the surface's version.
 */
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MessageProcessor } from "@a2ui/web_core";
import { buildCatalog, buildCatalogV1_0, catalogFor, companionIssues, COMMON_TYPES_V1_0_ID, type Registry } from "./buildCatalog";
import { catalogVersion, checkVersions, messagesVersion } from "./version";

const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));
const catalogs = {
  astryx: { "0.9.1": read("../../contracts/out/catalog.v0_9_1.json"), "1.0": read("../../contracts/out/catalog.v1_0.json") },
  "shadcn-v3": { "0.9.1": read("../../contracts/out/catalog.shadcn-v3.v0_9_1.json"), "1.0": read("../../contracts/out/catalog.shadcn-v3.v1_0.json") },
};
/** The pinned 1.0 common types, as @a2ui/web_core 0.16.1 ships them (the same definitions as dspack-emit's companion). */
const upstreamCommonTypes = read("../node_modules/@a2ui/web_core/src/v1_0/schemas/common_types.json");
/** The companion as dspack-emit ships it: those definitions, under the $id the catalog's relative references name. */
const companionOf = (doc: any) => ({ ...upstreamCommonTypes, $id: new URL("common_types.json", doc.$id).href });
const cases = {
  "0.9.1": read("../../../docs/repositioning/protocol-check/p0/cases/instances.json").cases as Array<{ id: string; messages: any[] }>,
  "1.0": read("../../../docs/repositioning/protocol-check/p0/cases/instances.v1_0.json").cases as Array<{ id: string; messages: any[] }>,
};
const visual = (name: string) => (() => createElement("i", null, name)) as never;
const registryOf = (catalog: any): Registry => ({ reuseBasic: new Set(), custom: Object.fromEntries(Object.keys(catalog.components).map((n) => [n, visual(n)])) });

describe("version selection", () => {
  it("reads each message's declared version and refuses missing, unsupported and mixed versions", () => {
    expect(messagesVersion([])).toBeNull();
    expect(messagesVersion([{ version: "v0.9" }, { version: "v0.9" }])).toEqual({ ok: true, version: "0.9.1" });
    expect(messagesVersion([{ version: "1.0" }])).toEqual({ ok: true, version: "1.0" });
    expect(messagesVersion([{ version: "1.0" }, { createSurface: {} }])).toMatchObject({ ok: false, reason: "message 2 declares no A2UI version" });
    expect(messagesVersion([{ version: "v0.8" }])).toMatchObject({ ok: false, reason: expect.stringMatching(/is not supported/) });
    // The specification's two 0.9.1 spellings are one line, together or apart.
    expect(messagesVersion([{ version: "v0.9" }, { version: "v0.9.1" }])).toEqual({ ok: true, version: "0.9.1" });
    expect(messagesVersion([{ version: 1 }])).toMatchObject({ ok: false });
    expect(messagesVersion([{ version: "v0.9" }, { version: "1.0" }])).toMatchObject({ ok: false, reason: expect.stringMatching(/mix A2UI versions/) });
  });

  it("reads a catalog's declared protocol version: none is the 0.9.1 line", () => {
    expect(catalogVersion(catalogs.astryx["0.9.1"])).toEqual({ ok: true, version: "0.9.1" });
    expect(catalogVersion(catalogs.astryx["1.0"])).toEqual({ ok: true, version: "1.0" });
    expect(catalogVersion({ protocolVersion: "1.1" })).toMatchObject({ ok: false, about: "catalog" });
  });

  it("a canvas renders only its selected version: catalog and messages must both be of it", () => {
    const v10 = cases["1.0"][0]!.messages;
    const v09 = cases["0.9.1"][0]!.messages;
    expect(checkVersions("1.0", catalogs.astryx["1.0"], v10)).toEqual({ ok: true, version: "1.0" });
    expect(checkVersions("0.9.1", catalogs.astryx["0.9.1"], v09)).toEqual({ ok: true, version: "0.9.1" });
    expect(checkVersions("1.0", catalogs.astryx["0.9.1"], v10)).toMatchObject({ ok: false, about: "catalog" });
    expect(checkVersions("1.0", catalogs.astryx["1.0"], v09)).toMatchObject({ ok: false, about: "messages", reason: "the messages are A2UI 0.9.1, but this canvas renders 1.0" });
    expect(checkVersions("0.9.1", catalogs.astryx["0.9.1"], v10)).toMatchObject({ ok: false, about: "messages" });
    expect(checkVersions("0.8", catalogs.astryx["0.9.1"], v09)).toMatchObject({ ok: false, about: "selection" });
    expect(checkVersions(undefined, catalogs.astryx["0.9.1"], v09)).toMatchObject({ ok: false, about: "selection" });
    expect(checkVersions("1.0", catalogs.astryx["1.0"], [...v10, ...v09])).toMatchObject({ ok: false, about: "messages", reason: expect.stringMatching(/mix/) });
  });
});

describe("1.0 catalog ingestion", () => {
  for (const ref of ["astryx", "shadcn-v3"] as const) {
    it(`${ref}: every component of the 1.0 catalog is renderable, as at 0.9.1, by the 1.0 loader`, () => {
      const doc = catalogs[ref]["1.0"];
      const built = buildCatalogV1_0(doc, registryOf(doc), [companionOf(doc)]);
      expect(built.names).toEqual(Object.keys(doc.components));
      expect(built.names).toEqual(buildCatalog(catalogs[ref]["0.9.1"], registryOf(catalogs[ref]["0.9.1"])).names);
      expect(built.unimplemented).toEqual([]);
      expect(built.catalog.protocolVersion).toBe("1.0");
      expect(built.catalog.id).toBe(doc.catalogId);
      expect(built.catalog.functions.size).toBe(0);
    });
  }

  it("resolves the common types against the renderer's own, and refuses a catalog emitted against others", () => {
    const doc = catalogs.astryx["1.0"];
    const commonTypes = companionOf(doc);
    expect(commonTypes.$id).toBe("https://aestheticfunction.github.io/dspack-studio/catalogs/astryx/v1_0/common_types.json");
    expect(companionIssues(doc, [commonTypes])).toEqual([]);
    expect(companionIssues(doc)).toEqual([]);
    // Not the document the references resolve to: the upstream copy itself, or a 0.9 one.
    expect(companionIssues(doc, [upstreamCommonTypes])).toEqual([expect.stringMatching(/is not the document the catalog's common_types.json references resolve to/)]);
    expect(companionIssues(doc, [{ ...commonTypes, $id: "https://a2ui.org/specification/v0_9/common_types.json" }])).toHaveLength(1);
    // The right place, other definitions: the 0.9 common types, or an edited copy.
    const v09 = read("../node_modules/@a2ui/web_core/src/v0_9/schemas/common_types.json");
    expect(companionIssues(doc, [{ ...v09, $id: commonTypes.$id }]).join(" ")).toMatch(/differs from this renderer's A2UI 1.0 definition/);
    const tampered = structuredClone(commonTypes);
    tampered.$defs.DynamicString.description = "changed";
    expect(companionIssues(doc, [tampered]).join(" ")).toMatch(/DynamicString differs from this renderer's/);
    const elsewhere = JSON.parse(JSON.stringify(doc).replace("common_types.json#/$defs/DynamicString", "other.json#/$defs/DynamicString"));
    expect(companionIssues(elsewhere).join(" ")).toMatch(/is not to a 1.0 common type/);
    const unknown = JSON.parse(JSON.stringify(doc).replace("common_types.json#/$defs/DynamicString", "common_types.json#/$defs/NoSuchType"));
    expect(companionIssues(unknown).join(" ")).toMatch(/does not have/);
    expect(() => buildCatalogV1_0(doc, registryOf(doc), [tampered])).toThrow(/cannot be resolved/);
    expect(() => buildCatalogV1_0(catalogs.astryx["0.9.1"], registryOf(doc))).toThrow(/not 1\.0/);
    expect(COMMON_TYPES_V1_0_ID).toBe(upstreamCommonTypes.$id);
  });

  it("catalogFor builds once per version and content, and keys 0.9.1 exactly as before", () => {
    const reg = registryOf(catalogs.astryx["1.0"]);
    const a = catalogFor(catalogs.astryx["1.0"], reg, "1.0", [companionOf(catalogs.astryx["1.0"])]);
    expect(catalogFor(structuredClone(catalogs.astryx["1.0"]), reg, "1.0", [structuredClone(companionOf(catalogs.astryx["1.0"]))])).toBe(a);
    const b = catalogFor(catalogs.astryx["0.9.1"], reg);
    expect(catalogFor(catalogs.astryx["0.9.1"], reg, "0.9.1")).toBe(b);
    expect(() => catalogFor(catalogs.astryx["0.9.1"], reg, "0.8" as never)).toThrow(/unsupported/);
  });
});

describe("processing and renderer-generated actions in both versions", () => {
  for (const v of ["0.9.1", "1.0"] as const) {
    it(`${v}: the seven governed cases process without error, each surface in its own protocol version`, () => {
      const doc = catalogs.astryx[v];
      const built = catalogFor(doc, registryOf(doc), v, v === "1.0" ? [companionOf(doc)] : undefined);
      expect(cases[v].map((c) => c.id)).toHaveLength(7);
      for (const c of cases[v]) {
        expect(checkVersions(v, doc, c.messages)).toEqual({ ok: true, version: v });
        const p = new MessageProcessor<any>([built.catalog]);
        expect(() => p.processMessages(structuredClone(c.messages))).not.toThrow();
        const surfaces = [...p.model.surfacesMap.values()] as any[];
        expect(surfaces).toHaveLength(1);
        expect(String(surfaces[0].protocolVersion)).toBe(v === "1.0" ? "1.0" : "v0.9");
        p.model.dispose();
      }
    });

    it(`${v}: an action is sent as the renderer-to-agent message of the surface's version`, async () => {
      const doc = catalogs.astryx[v];
      const built = catalogFor(doc, registryOf(doc), v, v === "1.0" ? [companionOf(doc)] : undefined);
      const c = cases[v].find((x) => x.id === "hotel-results-repeated")!;
      const sent: any[] = [];
      const actions: any[] = [];
      const p = new MessageProcessor<any>([built.catalog], async (a) => void actions.push(a), { outboundListener: (m: unknown) => void sent.push(m), unifiedOutbound: true });
      p.processMessages(structuredClone(c.messages));
      const surface = [...p.model.surfacesMap.values()][0] as any;
      await surface.dispatchAction({ event: { name: "choose", context: { hotelId: "h-101" } } }, "choose");
      expect(actions).toHaveLength(1);
      expect(sent).toHaveLength(1);
      const m = sent[0];
      expect(Object.keys(m).sort()).toEqual(["action", "version"]);
      expect(m.version).toBe(v === "1.0" ? "1.0" : "v0.9");
      expect(m.action).toMatchObject({ name: "choose", surfaceId: c.messages[0].createSurface.surfaceId, sourceComponentId: "choose", context: { hotelId: "h-101" } });
      p.model.dispose();
    });
  }
});

describe("replays", () => {
  const opsOf = (file: string) =>
    (read(file).events as Array<{ event: { type: string; content?: string } }>)
      .filter((e) => e.event.type === "TOOL_CALL_RESULT" && typeof e.event.content === "string")
      .flatMap((e) => JSON.parse(e.event.content!).a2ui_operations ?? []);

  for (const f of ["v1_0-hotel-journey.json", "v1_0-convert-estimate.json"]) {
    it(`${f}: every delivery processes at 1.0, and a 0.9.1 canvas refuses the replay`, () => {
      const ops = opsOf(`../../replay/fixtures/v1_0/${f}`);
      expect(ops.length).toBeGreaterThan(0);
      const doc = catalogs.astryx["1.0"];
      expect(checkVersions("1.0", doc, ops)).toEqual({ ok: true, version: "1.0" });
      expect(checkVersions("0.9.1", catalogs.astryx["0.9.1"], ops)).toMatchObject({ ok: false, reason: "the messages are A2UI 1.0, but this canvas renders 0.9.1" });
      const p = new MessageProcessor<any>([catalogFor(doc, registryOf(doc), "1.0", [companionOf(doc)]).catalog]);
      expect(() => p.processMessages(structuredClone(ops))).not.toThrow();
      // Each replacement deleted the surface before it: one surface is live at the end.
      expect([...p.model.surfacesMap.values()]).toHaveLength(1);
      p.model.dispose();
    });
  }

  it("the 0.9.1 corpus still renders at 0.9.1 and is refused by a 1.0 canvas", () => {
    const ops = opsOf("../../replay/fixtures/fixture-001.json");
    expect(checkVersions("0.9.1", catalogs.astryx["0.9.1"], ops)).toEqual({ ok: true, version: "0.9.1" });
    expect(checkVersions("1.0", catalogs.astryx["1.0"], ops)).toMatchObject({ ok: false, about: "messages" });
  });
});
