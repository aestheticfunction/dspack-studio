/**
 * A6.1, own-project origin safety (docs/repositioning/d1-publication/functional/A6.1.md; A6-ARCHITECTURE.md, section
 * 14 and probe 3, M3 and M4): an own-project version never carries the packaged approval, whatever its origin metadata
 * says: present and "device", missing, an unexpected value, or wrongly "packaged".
 *
 * Before A6.1 every reader turned the origin into an approval with `origin.get(k) === "device" ? "device" : "packaged"`,
 * so a missing or unexpected origin read as packaged, and a packaged definition carries a person's approval at A2UI
 * 0.9.1 (workspace authority.ts, browserPackagedApproval). In a project that is never true: a project has no packaged
 * composition (D1.3a). The negative control is the strongest case: the Sample's own Hotel results v1, byte for byte, the
 * same composition id, version and content hash, stored in an Astryx project.
 *
 * Everything goes through the authoritative paths: local discovery, exact-reference authorization and resolution
 * through the governed host, and the simulated agent, at A2UI 0.9.1 and 1.0. The Sample's genuine packaged approval is
 * the positive control, and a person's approval recorded in the project's own authority is the legitimate path.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { compositionPins, type CompositionDefinition, type Host } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../../lib/toolchain.mjs";
import sidecar from "../compositions/astryx.compositions.json";
import { approveProtocolChange, memoryAuthority, sharedMemory } from "./authority";
import { scopedStore, type WorkspaceContext } from "./context";
import { authorizeReference, discover, resolve, simulatedAgent, type DiscoveryContext } from "./discovery";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { writeRecord, type KeyValueStore } from "./storage";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

type Line = "0.9.1" | "1.0";
const LINES: Line[] = ["0.9.1", "1.0"];

function memory(): KeyValueStore {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, String(v)) };
}

const ASTRYX: WorkspaceContext = { kind: "project", id: "a6100000-0b5e-4b8a-9f2c-1e7d4a5b6c11", name: "Twin", referenceId: "astryx" };
/** The Sample's Hotel results v1, exactly as packaged (status approved). */
const sampleHotelResults = () => structuredClone((sidecar as { compositions: CompositionDefinition[] }).compositions.find((c) => c.id === "hotel-results" && c.version === 1)!);

/** The ways a version's origin can be wrong. */
const ORIGINS: Array<{ label: string; set: (origin: Map<string, "packaged" | "device">, key: string) => void }> = [
  { label: "as loaded (device)", set: () => {} },
  { label: "missing", set: (o, k) => void o.delete(k) },
  { label: "unexpected (\"restored\")", set: (o, k) => void o.set(k, "restored" as never) },
  { label: "wrongly packaged", set: (o, k) => void o.set(k, "packaged") },
];

/** A Library-like context at one A2UI version: one check and host per version, every approval at generation 0. */
async function contextFor(loaded: LoadedLibrary, line: Line, store: KeyValueStore | null, shared = sharedMemory()): Promise<DiscoveryContext & { shared: typeof shared }> {
  const governor = await governorFor("none", undefined, line, loaded.binding);
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, store);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  return { loaded, hosts, checks, governor, authority: memoryAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])), shared };
}

/** The twin in an Astryx project, loaded as this build loads it, with its origin then set as the case says. */
async function projectTwin(setOrigin: (origin: Map<string, "packaged" | "device">, key: string) => void) {
  const store = scopedStore(memory(), ASTRYX)!;
  expect(writeRecord("versions", { approved: [sampleHotelResults()], retired: [] }, store).ok).toBe(true);
  const loaded = await loadLibrary(store, { world: "sample", binding: bindingFor(ASTRYX) });
  expect(loaded.library.get("hotel-results", 1), "the twin opens in the project").toBeDefined();
  const origin = new Map(loaded.origin);
  setOrigin(origin, "hotel-results@1");
  return { store, loaded: { ...loaded, origin } as LoadedLibrary };
}

const refOf = async (c: CompositionDefinition) => ({ composition: c.id, version: c.version, definitionSha256: (await compositionPins(c)).compositionSha256 });
const exampleData = (c: CompositionDefinition) => structuredClone(c.scenarios.find((s) => s.expect === "ok")!.data) as Record<string, unknown>;

describe("A6.1 origin safety: the negative control is the Sample's own composition, byte for byte", () => {
  it("the project's twin has the Sample's composition id, version and content hash", async () => {
    const { loaded } = await projectTwin(() => {});
    const sample = await loadLibrary(null, { world: "sample" });
    const twin = loaded.library.get("hotel-results", 1)!;
    const packaged = sample.library.get("hotel-results", 1)!;
    expect((await compositionPins(twin)).compositionSha256).toBe((await compositionPins(packaged)).compositionSha256);
    expect(sample.origin.get("hotel-results@1")).toBe("packaged");
    expect(loaded.origin.get("hotel-results@1")).toBe("device");
  });
});

for (const line of LINES) {
  describe(`A6.1 origin safety at A2UI ${line}: an own-project version never carries the packaged approval`, () => {
    for (const o of ORIGINS) {
      it(`origin ${o.label}: discovery excludes it for want of a person's approval here; authorization, resolution and the simulated agent refuse it`, async () => {
        const { loaded, store } = await projectTwin(o.set);
        const ctx = await contextFor(loaded, line, store);
        const twin = loaded.library.get("hotel-results", 1)!;
        expect(ctx.checks.get("hotel-results@1")!.approval, "its checks pass here: only the approval is missing").not.toBeNull();
        const d = await discover(ctx);
        expect(d.eligible.map((e) => e.reference.composition)).toEqual([]);
        const excluded = d.excluded.find((x) => x.reference.composition === "hotel-results")!;
        expect(excluded.reasons.map((r) => r.kind)).toEqual(["protocol"]);
        expect(excluded.reasons[0]!.text).toBe(`A person has not approved it for A2UI ${line}. Passing checks at ${line} does not approve it.`);
        const ref = await refOf(twin);
        const auth = await authorizeReference(ctx, ref);
        expect(auth.ok).toBe(false);
        if (!auth.ok) expect(auth.code).toBe("ineligible");
        const r = await resolve(ctx, ref, { data: exampleData(twin) });
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.code).toBe("ineligible");
        const agent = await simulatedAgent(ctx);
        expect(agent.chosen).toBeNull();
        expect(agent.resolution).toBeNull();
      });
    }

    it("legitimate path: a person's approval recorded in the project's own authority makes it eligible, at this A2UI version only, whatever the origin says", async () => {
      for (const o of ORIGINS) {
        const { loaded, store } = await projectTwin(o.set);
        const shared = sharedMemory();
        const twin = loaded.library.get("hotel-results", 1)!;
        const ref = await refOf(twin);
        const u = await memoryAuthority(shared).update(approveProtocolChange(twin, ref.definitionSha256, line, "device"));
        expect(u.ok).toBe(true);
        const ctx = await contextFor(loaded, line, store, shared);
        expect((await discover(ctx)).eligible.map((e) => e.reference.composition), o.label).toEqual(["hotel-results"]);
        const r = await resolve(ctx, ref, { data: exampleData(twin) });
        expect(r.ok, o.label).toBe(true);
        const elsewhere = await contextFor(loaded, line === "1.0" ? "0.9.1" : "1.0", store, shared);
        expect((await discover(elsewhere)).eligible, `${o.label}: not at the other A2UI version`).toEqual([]);
      }
    });
  });
}

describe("A6.1 origin safety, positive control: the Sample's genuine packaged approval is unchanged", () => {
  it("Hotel results v1 in the Sample is eligible at A2UI 0.9.1 with no record entry, resolves through the governed host, and is chosen by the simulated agent", async () => {
    const loaded = await loadLibrary(memory());
    const ctx = await contextFor(loaded, "0.9.1", null);
    expect((await discover(ctx)).eligible.map((e) => `${e.reference.composition}@${e.reference.version}`)).toEqual(["hotel-results@1"]);
    const c = loaded.library.get("hotel-results", 1)!;
    const r = await resolve(ctx, await refOf(c), { data: exampleData(c) });
    expect(r.ok).toBe(true);
    expect((await simulatedAgent(ctx)).chosen?.composition).toBe("hotel-results");
    expect(ctx.shared.record.approvals ?? [], "no entry was needed: the packaged approval").toEqual([]);
  });

  it("at A2UI 1.0 the packaged approval does not reach: Hotel results v1 needs a person's approval there (unchanged)", async () => {
    const loaded = await loadLibrary(memory());
    const ctx = await contextFor(loaded, "1.0", null);
    const d = await discover(ctx);
    expect(d.eligible).toEqual([]);
    expect(d.excluded.find((x) => x.reference.composition === "hotel-results" && x.reference.version === 1)!.reasons.map((r) => r.kind)).toEqual(["protocol"]);
  });
});
