/**
 * D1.3a: From a block, in a project (docs/repositioning/d1-publication/d13a/DESIGN.md, section 8, AC54). A project
 * offers exactly its own accepted Build surfaces whose provenance proves them a block expansion of its own packaged
 * reference. Promotion makes a draft in that project, records the surface and its expansion digest, opens with what
 * was accepted as its first example, keeps the report, and approves nothing.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { expandBlock, expansionDigest, type BlockDefinition } from "@dspack-studio/composer-core/blocks";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { acceptedSurfaces, promoteAcceptedSurface } from "./build-blocks";
import { scopedStore, type WorkspaceContext } from "./context";
import { bindingFor, loadLibrary, promotionBlockers } from "./runtime";
import { readRecord, type KeyValueStore } from "./storage";

type Json = Record<string, any>;

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

function memory(): KeyValueStore & { data: Map<string, string>; length: number; key(i: number): string | null } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const shadcnP: WorkspaceContext = { kind: "project", id: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c11", name: "Account", referenceId: "shadcn" };
const otherShadcn: WorkspaceContext = { kind: "project", id: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c12", name: "Other", referenceId: "shadcn" };
const astryxP: WorkspaceContext = { kind: "project", id: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c13", name: "Onboarding", referenceId: "astryx" };

/** What Build records when a block surface is accepted: the example, and its provenance entry (buildProvenanceEntry). */
async function accepted(context: WorkspaceContext, blockId: string, exampleId: string, call?: Json) {
  const binding = bindingFor(context);
  const sidecar = binding.blocks as Json;
  const block = (sidecar.blocks as BlockDefinition[]).find((b) => b.id === blockId)!;
  const example = block.examples[0]!;
  const theCall = call ?? (example.call as Json);
  const expanded = expandBlock(block, theCall as never, { reference: sidecar.reference, intent: example.intent });
  if (!expanded.ok) throw new Error(expanded.message);
  const surface = expanded.surface as unknown as Json;
  const record = {
    v: 1,
    reference: sidecar.reference,
    baseSha256: sidecar.baseSha256,
    block: blockId,
    version: block.version,
    intent: example.intent,
    blockSchemaSha256: "a".repeat(64),
    encoding: "named",
    call: theCall,
    expansionDigest: await expansionDigest(surface),
  };
  return { example: { id: exampleId, intent: example.intent, name: "Sign in to Acme", surface }, record };
}

describe("From a block: what a project offers (D1.3a, AC54)", () => {
  it("offers an accepted surface that is exactly its block's expansion, from the project's own reference", async () => {
    const a = await accepted(shadcnP, "auth-form", "ex.chat-1");
    const offered = await acceptedSurfaces(bindingFor(shadcnP), { provenance: { "ex.chat-1": a.record }, examples: [a.example] });
    expect(offered.map((o) => [o.surface, o.block.id, o.block.version, o.intent])).toEqual([["ex.chat-1", "auth-form", 1, "structured-input"]]);
    expect(offered[0]!.name).toBe("Sign in to Acme");
    expect(offered[0]!.expansionDigest).toBe(a.record.expansionDigest);
  });

  it("offers nothing for a surface edited after it was accepted, a record without its example, or a record of another reference", async () => {
    const a = await accepted(shadcnP, "auth-form", "ex.chat-1");
    const edited = structuredClone(a.example);
    (edited.surface as Json).root.children[0].text = "Edited by hand";
    expect(await acceptedSurfaces(bindingFor(shadcnP), { provenance: { "ex.chat-1": a.record }, examples: [edited] })).toEqual([]);
    expect(await acceptedSurfaces(bindingFor(shadcnP), { provenance: { "ex.chat-1": a.record }, examples: [] })).toEqual([]);
    // An Astryx surface's record, held by a shadcn/ui project, is not this project's design system.
    const astryx = await accepted(astryxP, "auth-form", "ex.chat-2");
    expect(await acceptedSurfaces(bindingFor(shadcnP), { provenance: { "ex.chat-2": astryx.record }, examples: [astryx.example] })).toEqual([]);
    // And the other way round.
    expect(await acceptedSurfaces(bindingFor(astryxP), { provenance: { "ex.chat-1": a.record }, examples: [a.example] })).toEqual([]);
  });

  it("offers nothing for an inert record, or one whose call does not expand to its digest", async () => {
    const a = await accepted(shadcnP, "auth-form", "ex.chat-1");
    const inert = { block: "auth-form", version: 1, status: "inert", reason: "stored" };
    expect(await acceptedSurfaces(bindingFor(shadcnP), { provenance: { "ex.chat-1": inert }, examples: [a.example] })).toEqual([]);
    const forged = { ...a.record, expansionDigest: "b".repeat(64) };
    expect(await acceptedSurfaces(bindingFor(shadcnP), { provenance: { "ex.chat-1": forged }, examples: [a.example] })).toEqual([]);
  });
});

describe("From a block: what a promotion makes (D1.3a, AC54)", () => {
  it("a draft in the active project, with the accepted values first, its Build source recorded, its report kept, and nothing approved", async () => {
    const base = memory();
    const call = { block: "auth-form", version: 1, mode: "sign-in", title: "Welcome back to Acme", fields: ["email", "password"], providers: [], recovery: false };
    const a = await accepted(shadcnP, "auth-form", "ex.chat-1", call);
    const [surface] = await acceptedSurfaces(bindingFor(shadcnP), { provenance: { "ex.chat-1": a.record }, examples: [a.example] });
    const loaded = await loadLibrary(scopedStore(base, shadcnP), { binding: bindingFor(shadcnP) });
    const r = await promoteAcceptedSurface(loaded, surface!, scopedStore(base, shadcnP));
    if (!r.ok) throw new Error(r.reason);
    const draft = r.loaded.library.get(r.id, 1)!;
    expect(draft.status).toBe("draft");
    expect(draft.states[0]!.purpose).toBe("structured-input");
    // What was accepted is the first example, in its own words; the block's own examples follow.
    expect(draft.scenarios[0]).toMatchObject({ id: "as-accepted-in-build", title: "As accepted in Build", data: { mode: "sign-in", title: "Welcome back to Acme", fields: ["email", "password"], providers: [], recovery: false }, expect: "ok" });
    expect(draft.scenarios.length).toBeGreaterThan(1);
    // The provenance names the block, the design system and the surface it came from, with its digest.
    const promotions = readRecord("promotions", scopedStore(base, shadcnP));
    expect(promotions.value.promoted).toEqual([{ composition: r.id, block: "auth-form", version: 1, reference: "shadcn/ui", source: { surface: "ex.chat-1", expansionDigest: a.record.expansionDigest } }]);
    // The report: the block's actions still to resolve, so it cannot be approved as it is.
    expect(r.report.mappings.length).toBeGreaterThan(0);
    expect((await promotionBlockers(r.loaded, draft)).length).toBeGreaterThan(0);
    // Nothing approved; nothing written anywhere else.
    expect(readRecord("versions", scopedStore(base, shadcnP)).value.approved).toEqual([]);
    expect((await loadLibrary(scopedStore(base, otherShadcn), { binding: bindingFor(otherShadcn) })).library.entries).toEqual([]);
    expect((await loadLibrary(base, { world: "sample" })).library.get(r.id, 1)).toBeUndefined();
    for (const key of base.data.keys()) expect(key.startsWith(`composer.experimental.workspace.project.${shadcnP.id}.`), key).toBe(true);
  });

  it("reloads with its source, and a second promotion of the same surface gets its own id", async () => {
    const base = memory();
    const a = await accepted(shadcnP, "auth-form", "ex.chat-1");
    const [surface] = await acceptedSurfaces(bindingFor(shadcnP), { provenance: { "ex.chat-1": a.record }, examples: [a.example] });
    const first = await promoteAcceptedSurface(await loadLibrary(scopedStore(base, shadcnP), { binding: bindingFor(shadcnP) }), surface!, scopedStore(base, shadcnP));
    if (!first.ok) throw new Error(first.reason);
    const reloaded = await loadLibrary(scopedStore(base, shadcnP), { binding: bindingFor(shadcnP) });
    expect(reloaded.stored.promotions?.[0]?.source).toEqual({ surface: "ex.chat-1", expansionDigest: a.record.expansionDigest });
    const second = await promoteAcceptedSurface(reloaded, surface!, scopedStore(base, shadcnP));
    if (!second.ok) throw new Error(second.reason);
    expect(second.id).not.toBe(first.id);
    expect(second.loaded.library.entries.map((e) => e.id)).toEqual([first.id, second.id]);
  });
});
