/**
 * The sample world (D1.1a, decision 223; PLAN.md §3.1 item 10): the authority's synthetic, non-private and reviewed test
 * definitions beside the packaged ones. AC18: the reviewed Hotel results v3 and v4 hash to the confirmation registry's
 * exact entries. AC33: a device version is never overwritten, and each collision is named. AC34: the packaged sidecar
 * and Hotel search v1 are unchanged.
 *
 * The registry is read as text (apps/authority/src/confirmation-contracts.ts), never imported: no Composer file
 * imports the authority (apps/authority/test/boundaries.test.ts).
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { versionKey, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import sidecar from "../compositions/astryx.compositions.json";
import { createDraft } from "./authoring";
import { loadLibrary } from "./runtime";
import { hotelResultsReviewed, hotelSearchV2, placeSample, sampleAdditions, skipSentence } from "./sample-world";
import { writeRecord, type KeyValueStore } from "./storage";
import { shaOf } from "./withdrawal";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

type Json = Record<string, any>;
const ROOT = join(__dirname, "../../../..");

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

/** The registry's reviewed hotel entries, read from the authority's source text: version → definition hash. */
function registryHotelHashes(): Map<number, string> {
  const text = readFileSync(join(ROOT, "apps/authority/src/confirmation-contracts.ts"), "utf8");
  const found = new Map<number, string>();
  for (const m of text.matchAll(/\bhotel\((\d+),\s*"([0-9a-f]{64})"\)/g)) found.set(Number(m[1]), m[2]!);
  return found;
}

const entries = (l: Awaited<ReturnType<typeof loadLibrary>>) => l.library.entries.map((e) => [e.id, e.versions.map((v) => `${v.version}:${v.status}`).join(" ")]);

describe("the sample world", () => {
  it("AC18: Hotel results v3 and v4 hash to the confirmation registry's exact entries, as loaded", async () => {
    const registry = registryHotelHashes();
    expect([...registry.keys()]).toEqual([3, 4]);
    const { library, issues } = await loadLibrary(memory(), { world: "sample" });
    expect(issues).toEqual([]);
    for (const version of [3, 4] as const) {
      const d = library.get("hotel-results", version)!;
      expect(d.status).toBe("approved");
      // The workspace's identity of a definition (its withdrawals and approvals are keyed by it), which is the hash the
      // authority takes of a candidate as its loader reads it back: SHA-256 of its JSON.
      expect(await shaOf(d), `hotel-results v${version}`).toBe(registry.get(version));
    }
  });

  it("AC18: the hash fails if either reviewed definition drifts", async () => {
    const registry = registryHotelHashes();
    const drifted = hotelResultsReviewed(sidecar as Json, 4);
    drifted.states.find((s: Json) => s.id === "confirm").template.children[0].text = "Review your booking";
    const { library } = await loadLibrary(memory(), { world: "sample" });
    const changed = { ...library.get("hotel-results", 4)!, states: drifted.states } as CompositionDefinition;
    expect(await shaOf(changed)).not.toBe(registry.get(4));
  });

  it("adds Hotel search v2 and Hotel results v3 and v4; keeps every other packaged version; leaves out the packaged v2 draft", async () => {
    const l = await loadLibrary(memory(), { world: "sample" });
    expect(entries(l)).toEqual([
      ["conversion-review", "1:draft"],
      ["estimate-review", "1:draft"],
      ["hotel-results", "1:approved 3:approved 4:approved"],
      ["hotel-search", "1:approved 2:approved"],
      ["project-setup", "1:draft"],
    ]);
    expect(l.sample).toEqual({ added: ["hotel-search@2", "hotel-results@3", "hotel-results@4"], skipped: [], excluded: [{ key: "hotel-results@2", reason: expect.any(String) }] });
    for (const k of l.sample!.added) expect(l.origin.get(k)).toBe("packaged");
    // The default load is the packaged sidecar alone, unchanged.
    expect(entries(await loadLibrary(memory()))).toEqual([
      ["conversion-review", "1:draft"],
      ["estimate-review", "1:draft"],
      ["hotel-results", "1:approved 2:draft"],
      ["hotel-search", "1:approved"],
      ["project-setup", "1:draft"],
    ]);
  });

  it("AC34: the packaged definitions stay byte-identical, Hotel search v1 keeps its private member number", async () => {
    const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
    const here = readFileSync(join(ROOT, "apps/composer/experimental/compositions/astryx.compositions.json"));
    const pinned = readFileSync(join(ROOT, "packages/contracts/astryx.compositions.json"));
    expect(sha(here)).toBe(sha(pinned));
    const sampleLib = (await loadLibrary(memory(), { world: "sample" })).library;
    const packagedLib = (await loadLibrary(memory())).library;
    for (const [id, v] of [["hotel-search", 1], ["hotel-results", 1], ["conversion-review", 1], ["estimate-review", 1], ["project-setup", 1]] as const) {
      expect(JSON.stringify(sampleLib.get(id, v)), `${id} v${v}`).toBe(JSON.stringify(packagedLib.get(id, v)));
    }
    const v1 = sampleLib.get("hotel-search", 1)!;
    expect(v1.inputs.map((i) => i.name)).toContain("memberNumber");
  });

  it("Hotel search v2 is v1 without the member number, and nothing else", () => {
    const v1 = (sidecar as Json).compositions.find((c: Json) => c.id === "hotel-search" && c.version === 1);
    const v2 = hotelSearchV2(sidecar as Json);
    expect(v2.version).toBe(2);
    expect(v2.status).toBe("approved");
    expect(JSON.stringify(v2)).not.toContain("memberNumber");
    expect(JSON.stringify(v2)).not.toContain("member-number");
    const mentions = (s: string) => (JSON.stringify(v1).match(new RegExp(s, "g")) ?? []).length;
    expect(mentions("memberNumber") + mentions("member-number")).toBeGreaterThan(0);
    // Put the member number back and it is v1 again.
    const restored = structuredClone(v2);
    restored.version = 1;
    restored.inputs = v1.inputs;
    restored.actions = v1.actions;
    restored.states = v1.states;
    expect(restored).toEqual(v1);
  });

  it("the sample additions are the authority's candidates: the reviewed confirmation, its scenario and its consequential action", () => {
    const [search, v3, v4] = sampleAdditions(sidecar as Json);
    expect([search.id, search.version, v3.id, v3.version, v4.id, v4.version]).toEqual(["hotel-search", 2, "hotel-results", 3, "hotel-results", 4]);
    for (const d of [v3, v4]) {
      expect(d.actions.find((a: Json) => a.name === "reserve")).toEqual({ ...d.actions.find((a: Json) => a.name === "reserve"), payload: { hotelId: { $prop: "confirmation.hotelId" } }, consequential: true });
      expect(d.states.find((s: Json) => s.id === "confirm").guard).toEqual({ present: "confirmation" });
    }
    expect({ ...v3, version: 4 }).toEqual(v4);
  });
});

describe("AC33: a device version is never overwritten by a sample version", () => {
  const additions = () => sampleAdditions(sidecar as Json) as CompositionDefinition[];

  it("a device version with the same number is kept; the sample's is not loaded, and the sentence says so", () => {
    const mine = { ...(hotelSearchV2(sidecar as Json) as CompositionDefinition), status: "draft" } as CompositionDefinition;
    const placed = placeSample(additions(), { drafts: [mine], approved: [] });
    expect(placed.load.map((c) => versionKey(c.id, c.version))).toEqual(["hotel-results@3", "hotel-results@4"]);
    expect(placed.skipped).toEqual([{ key: "hotel-search@2", composition: "hotel-search", version: 2, because: "same-number", kept: { version: 2, status: "draft" } }]);
    expect(skipSentence(placed.skipped[0]!, "Hotel search")).toBe("Your Hotel search v2 on this device has the same number as the sample's. Yours is kept; the sample's v2 is not loaded.");
  });

  it("a device draft a sample version would leave numbered below is kept; those sample versions are not loaded", () => {
    const draft = { ...(sidecar as Json).compositions.find((c: Json) => c.id === "hotel-results" && c.version === 2) } as CompositionDefinition;
    const placed = placeSample(additions(), { drafts: [draft], approved: [] });
    expect(placed.load.map((c) => versionKey(c.id, c.version))).toEqual(["hotel-search@2"]);
    expect(placed.skipped.map((s) => [s.key, s.because, s.kept.version])).toEqual([
      ["hotel-results@3", "draft-below", 2],
      ["hotel-results@4", "draft-below", 2],
    ]);
    expect(skipSentence(placed.skipped[0]!, "Hotel results")).toBe("Your Hotel results draft v2 on this device would be numbered below the sample's v3. Your draft is kept; the sample's v3 is not loaded.");
  });

  it("through the loader: a stored device draft keeps its content and number, and the library reports what it kept out", async () => {
    const store = memory();
    const base = await loadLibrary(store);
    // A designer's earlier edit of the packaged Hotel results v2 draft, kept on this device.
    const edited = structuredClone(base.library.get("hotel-results", 2)!) as Json;
    edited.summary = "My own wording, kept on this device.";
    expect(writeRecord("drafts", { drafts: [edited as CompositionDefinition] }, store).ok).toBe(true);
    const l = await loadLibrary(store, { world: "sample" });
    expect(l.issues).toEqual([]);
    expect(l.library.get("hotel-results", 2)!.summary).toBe("My own wording, kept on this device.");
    expect(l.origin.get("hotel-results@2")).toBe("device");
    expect(entries(l).find(([id]) => id === "hotel-results")).toEqual(["hotel-results", "1:approved 2:draft"]);
    expect(l.sample!.added).toEqual(["hotel-search@2"]);
    expect(l.sample!.skipped.map((s) => s.key)).toEqual(["hotel-results@3", "hotel-results@4"]);
  });

  it("a draft made in the sample world is numbered above the sample's versions, from the version on screen", async () => {
    const store = memory();
    const l = await loadLibrary(store, { world: "sample" });
    const r = await createDraft(l, "hotel-results", store, 4);
    expect(r.ok && r.version).toBe(5);
    if (!r.ok) return;
    const draft = r.loaded.library.get("hotel-results", 5)!;
    expect({ ...draft, version: 4, status: "approved" }).toEqual(l.library.get("hotel-results", 4));
    // Reloaded: the draft is the device's, and every sample version still loads.
    const again = await loadLibrary(store, { world: "sample" });
    expect(entries(again).find(([id]) => id === "hotel-results")).toEqual(["hotel-results", "1:approved 3:approved 4:approved 5:draft"]);
    expect(again.sample!.skipped).toEqual([]);
  });
});
