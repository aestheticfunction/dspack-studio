/**
 * Regression targets from the independent P2b review of PR #152 (reviewed head ec44df4), at the workspace level.
 *
 * Product decision: human approval is protocol-specific; the definition, version and hash stay protocol-neutral.
 * - N1: check evidence for one composition version coexists across A2UI versions; checking one never overwrites
 *   another's.
 * - N1b: a record of another A2UI version, or a historical one naming none, never reads as current; a check passing
 *   at 1.0 never makes a 0.9.1 approval count at 1.0. Agents need a person's approval for the version in use.
 * - Withdrawal is composition-wide across A2UI versions; restoration authorizes only the version it is made in.
 * - Surfaces shown before a withdrawal are never actionable again after a restoration.
 * - Duplicate prevention of consequential actions does not depend on the A2UI version.
 */
import { createHost, versionKey, type CompositionDefinition, type Governor, type Host } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it } from "vitest";
import { approvedProtocols, approveProtocolChange, memoryAuthority, PACKAGED_APPROVAL_PROTOCOL, protocolApproval, sharedMemory, validAuthority, type AuthorityRecord } from "./authority";
import { actionDiagnostic, contextKeys } from "./action-diagnostic";
import { approveVersion } from "./authoring";
import { commitmentJournal, keptCommitments, pendingFor, type ListableStore } from "./commitments";
import { discover, type DiscoveryContext } from "./discovery";
import { agentEligibility } from "./eligibility";
import { checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { readRecord, type KeyValueStore } from "./storage";
import { restoreApproval, shaOf, withdrawApproval } from "./withdrawal";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

function listable(): ListableStore {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

let g09: Governor;
let g10: Governor;
let packaged: LoadedLibrary;
let v1: CompositionDefinition;
let sha: string;
beforeAll(async () => {
  g09 = await governorFor("none", undefined, "0.9.1");
  g10 = await governorFor("none", undefined, "1.0");
  packaged = await loadLibrary(null);
  v1 = packaged.library.get("hotel-results", 1)!;
  sha = await shaOf(v1);
});

/** One tab at one A2UI version: its own checks and hosts, the device's authority. */
async function tab(governor: Governor, loaded: LoadedLibrary, shared = sharedMemory(), store: KeyValueStore | null = null): Promise<DiscoveryContext & { shared: typeof shared }> {
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, store);
      checks.set(versionKey(v.id, v.version), check);
      hosts.set(versionKey(v.id, v.version), await hostFor(governor, check));
    }
  return { loaded, hosts, checks, governor, authority: memoryAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])), shared };
}
const eligibleOf = async (ctx: DiscoveryContext) => (await discover(ctx)).eligible.map((e) => `${e.reference.composition}@${e.reference.version}`);
async function eligibilityOf(ctx: DiscoveryContext, c: CompositionDefinition) {
  const k = versionKey(c.id, c.version);
  return agentEligibility({ definition: c, host: ctx.hosts.get(k), check: ctx.checks.get(k), governor: ctx.governor, authority: ctx.authority, record: await ctx.authority.read(), approvalGeneration: ctx.approvalGen.get(k), promotionBlockers: [], origin: ctx.loaded.origin.get(k) === "device" ? "device" : "packaged" });
}

describe("N1: check evidence is kept per A2UI version, and versions coexist", () => {
  it("checking at 1.0 keeps the 0.9.1 record; checking at 0.9.1 again replaces only the 0.9.1 one", async () => {
    const store = listable();
    await checkVersion(g09, v1, store);
    await checkVersion(g10, v1, store);
    const records = () => readRecord("approvals", store).value.records.filter((r) => r.composition === "hotel-results" && r.version === 1);
    expect(records().map((r) => r.pins.messageVersion).sort()).toEqual(["0.9.1", "1.0"]);
    await checkVersion(g09, v1, store);
    expect(records().map((r) => r.pins.messageVersion).sort()).toEqual(["0.9.1", "1.0"]);
    // Each check reads only its own version's record: both are current, and each names the other separately.
    expect(await checkVersion(g10, v1, store)).toMatchObject({ previous: { status: "current" }, messageVersion: "1.0", otherProtocols: ["0.9.1"] });
    expect(await checkVersion(g09, v1, store)).toMatchObject({ previous: { status: "current" }, messageVersion: "0.9.1", otherProtocols: ["1.0"] });
  });

  it("the first check at 1.0, with only a 0.9.1 record, reads as no record at 1.0, never as the same as before", async () => {
    const store = listable();
    await checkVersion(g09, v1, store);
    expect(await checkVersion(g10, v1, store)).toMatchObject({ previous: { status: "none" }, otherProtocols: ["0.9.1"] });
  });
});

describe("N1b: historical evidence stays readable and fails closed", () => {
  it("a record written before P2b (no A2UI version) is read, kept, and counts for no version", async () => {
    const store = listable();
    await checkVersion(g09, v1, store);
    // The same record as a build before P2b wrote it: no messageVersion in its pins.
    const raw = JSON.parse(store.getItem("composer.experimental.workspace.approvals")!);
    for (const r of raw.data.records) delete r.pins.messageVersion;
    store.setItem("composer.experimental.workspace.approvals", JSON.stringify(raw));
    expect(readRecord("approvals", store).status).toBe("ok");
    for (const g of [g09, g10]) expect(await checkVersion(g, v1, store)).toMatchObject({ previous: { status: "needs-recheck", changed: ["protocol"] } });
    // The historical record is kept beside the new ones as evidence, never replaced.
    const kept = readRecord("approvals", store).value.records.filter((r) => r.composition === "hotel-results" && r.version === 1);
    expect(kept.map((r) => r.pins.messageVersion ?? "none").sort()).toEqual(["0.9.1", "1.0", "none"]);
  });
});

describe("agents need a person's approval for the A2UI version in use", () => {
  it("packaged Hotel results v1 is approved for 0.9.1 only: eligible at 0.9.1; at 1.0 its passing check does not approve it", async () => {
    const shared = sharedMemory();
    const at09 = await tab(g09, packaged, shared);
    const at10 = await tab(g10, packaged, shared);
    expect(await eligibleOf(at09)).toEqual(["hotel-results@1"]);
    expect(at10.checks.get("hotel-results@1")!.approval).not.toBeNull();
    expect(await eligibleOf(at10)).toEqual([]);
    const e = await eligibilityOf(at10, v1);
    expect(e.reasons).toEqual([{ kind: "protocol", text: "A person has not approved it for A2UI 1.0. Passing checks at 1.0 does not approve it." }]);
    expect(PACKAGED_APPROVAL_PROTOCOL).toBe("0.9.1");
    expect(approvedProtocols(shared.record, v1, sha, "packaged")).toEqual(["0.9.1"]);
  });

  it("a person's approval at 1.0 is recorded with its identity and generation, and the 0.9.1 approval is untouched", async () => {
    const shared = sharedMemory();
    const authority = memoryAuthority(shared);
    const u = await authority.update(approveProtocolChange(v1, sha, "1.0", "packaged", "2026-11-30T00:00:00.000Z"));
    expect(u).toMatchObject({ ok: true, changed: true });
    expect(shared.record.approvals).toEqual([{ composition: "hotel-results", version: 1, compositionSha256: sha, messageVersion: "1.0", generation: 0, approvedAt: "2026-11-30T00:00:00.000Z" }]);
    expect(protocolApproval(shared.record, v1, sha, "1.0", "packaged")).toMatchObject({ approved: true, source: "person-here", id: `hotel-results@1#${sha.slice(0, 12)} A2UI 1.0 g0` });
    expect(approvedProtocols(shared.record, v1, sha, "packaged")).toEqual(["0.9.1", "1.0"]);
    // Approving again changes nothing.
    expect(await authority.update(approveProtocolChange(v1, sha, "1.0", "packaged"))).toMatchObject({ ok: true, changed: false });
    expect(await eligibleOf(await tab(g10, packaged, shared))).toEqual(["hotel-results@1"]);
    expect(await eligibleOf(await tab(g09, packaged, shared))).toEqual(["hotel-results@1"]);
  });

  it("a version a person approves on this device is approved for the A2UI version they checked it in, and for no other", async () => {
    const store = listable();
    const shared = sharedMemory();
    // The packaged draft, Hotel results v2, approved by a person in the Library at 1.0.
    const loaded0 = await loadLibrary(store);
    const draft = loaded0.library.get("hotel-results", 2)!;
    expect(draft.status).toBe("draft");
    const r = await approveVersion(loaded0, g10, draft.id, draft.version, await checkVersion(g10, draft, store), store, memoryAuthority(shared));
    if (!r.ok) throw new Error(r.reason);
    const approvedSha = await shaOf(r.approved);
    expect(approvedProtocols(shared.record, r.approved, approvedSha, "device")).toEqual(["1.0"]);
    expect(await eligibleOf(await tab(g10, r.loaded, shared))).toContain(`hotel-results@${draft.version}`);
    const at09 = await tab(g09, r.loaded, shared);
    expect(await eligibleOf(at09)).not.toContain(`hotel-results@${draft.version}`);
    expect((await eligibilityOf(at09, r.approved)).reasons.map((x) => x.kind)).toEqual(["protocol"]);
  });

  it("a version approved on this device before protocol approvals existed stays approved as a definition, and fails closed until a person approves it for the version in use", async () => {
    const store = listable();
    const shared = sharedMemory();
    const loaded0 = await loadLibrary(store);
    const draft = loaded0.library.get("hotel-results", 2)!;
    // The earlier lifecycle: no authority given, so nothing records a protocol approval.
    const r = await approveVersion(loaded0, g09, draft.id, draft.version, await checkVersion(g09, draft, store), store);
    if (!r.ok) throw new Error(r.reason);
    expect(r.approved.status).toBe("approved");
    const at09 = await tab(g09, r.loaded, shared);
    expect((await eligibilityOf(at09, r.approved)).reasons).toEqual([{ kind: "protocol", text: "A person has not approved it for A2UI 0.9.1. Passing checks at 0.9.1 does not approve it." }]);
    await at09.authority.update(approveProtocolChange(r.approved, await shaOf(r.approved), "0.9.1", "device"));
    expect((await eligibilityOf(at09, r.approved)).eligible).toBe(true);
  });
});

describe("withdrawal is composition-wide; restoration authorizes only its own A2UI version", () => {
  it("withdrawn at 1.0: refused at both versions; restored at 1.0: eligible at 1.0 only, and 0.9.1 needs a person again", async () => {
    const shared = sharedMemory();
    await memoryAuthority(shared).update(approveProtocolChange(v1, sha, "1.0", "packaged"));
    const at10 = await tab(g10, packaged, shared);
    expect((await withdrawApproval({ definition: v1, host: at10.hosts.get("hotel-results@1")!, authority: at10.authority, origin: "packaged" })).ok).toBe(true);
    const at09 = await tab(g09, packaged, shared);
    for (const ctx of [at09, at10]) expect((await eligibilityOf(ctx, v1)).reasons.map((x) => x.kind)).toContain("withdrawn");
    // A person approving a withdrawn version for a protocol changes nothing: only a restoration authorizes it.
    expect(await at09.authority.update(approveProtocolChange(v1, sha, "0.9.1", "packaged"))).toMatchObject({ ok: true, changed: false });

    const restored = await restoreApproval({ governor: g10, definition: v1, host: at10.hosts.get("hotel-results@1")!, authority: at10.authority, origin: "packaged" });
    if (!restored.ok) throw new Error(restored.reason);
    at10.approvalGen.set("hotel-results@1", restored.approvalGeneration!);
    expect((await eligibilityOf(at10, v1)).eligible).toBe(true);
    expect(approvedProtocols(shared.record, v1, sha, "packaged")).toEqual(["1.0"]);
    // A tab at 0.9.1 loaded now: the packaged 0.9.1 approval ended with the withdrawal.
    const later09 = await tab(g09, packaged, shared);
    expect((await eligibilityOf(later09, v1)).reasons).toEqual([{ kind: "protocol", text: "Its approval for A2UI 0.9.1 ended when it was withdrawn. A person must approve it for A2UI 0.9.1 again." }]);
    await later09.authority.update(approveProtocolChange(v1, sha, "0.9.1", "packaged"));
    expect((await eligibilityOf(later09, v1)).eligible).toBe(true);
  });

  it("a surface shown before the withdrawal is never actionable after the restoration; a fresh one is", async () => {
    const shared = sharedMemory();
    const ctx = await tab(g09, packaged, shared);
    const host = ctx.hosts.get("hotel-results@1")!;
    const before = await host.show("hotel-results", { data: v1.scenarios.find((s) => s.id === "three")!.data });
    if (!before.ok) throw new Error("not shown");
    await withdrawApproval({ definition: v1, host, authority: ctx.authority, origin: "packaged" });
    const r = await restoreApproval({ governor: g09, definition: v1, host, authority: ctx.authority, origin: "packaged" });
    expect(r.ok).toBe(true);
    const a = before.instance.actions.find((x) => x.name === "choose")!;
    const press = (instance: typeof before.instance) => host.act({ name: "choose", surfaceId: instance.surfaceId, sourceComponentId: a.componentId, context: { ...instance.actions.find((x) => x.name === "choose")!.payload } });
    expect(press(before.instance)).toMatchObject({ accepted: false, code: "withdrawn", reason: expect.stringContaining("before its approval was withdrawn") });
    const fresh = await host.show("hotel-results", { data: v1.scenarios.find((s) => s.id === "three")!.data });
    if (!fresh.ok) throw new Error("not shown");
    expect(press(fresh.instance)).toMatchObject({ accepted: true });
  });
});

describe("duplicate prevention does not depend on the A2UI version", () => {
  async function hostAt(governor: Governor, store: ListableStore) {
    const host = await createHost({ governor, compositions: [v1], journal: commitmentJournal(store, () => 0), pending: pendingFor(keptCommitments(store), v1.id, v1.version) });
    expect(host.approve(v1.id, (await checkVersion(governor, v1, null)).approval!)).toEqual({ approved: true });
    return host;
  }
  async function reserve(host: Host) {
    const shown = await host.show(v1.id, { data: v1.scenarios.find((s) => s.id === "confirm")!.data });
    if (!shown.ok) throw new Error("not shown");
    const a = shown.instance.actions.find((x) => x.name === "reserve")!;
    return host.act({ name: a.name, surfaceId: shown.instance.surfaceId, sourceComponentId: a.componentId, context: { ...a.payload } });
  }

  it("a reservation pending at 0.9.1 refuses a second one at 1.0, in another tab and after a reload, and settles once", async () => {
    const store = listable();
    const first = await reserve(await hostAt(g09, store));
    expect(first).toMatchObject({ accepted: true, commitment: { status: "pending", messageVersion: "0.9.1" } });
    const key = first.accepted ? first.commitment!.key : "";
    // Another tab at 1.0, with no knowledge of the first beyond the device's journal.
    const other = await createHost({ governor: g10, compositions: [v1], journal: commitmentJournal(store, () => 0) });
    other.approve(v1.id, (await checkVersion(g10, v1, null)).approval!);
    expect(await reserve(other)).toMatchObject({ accepted: false, code: "duplicate", key });
    // A reload at 1.0: the 0.9.1 commitment is re-attached settle-only.
    const reloaded = await hostAt(g10, store);
    expect(reloaded.commitments()).toEqual([expect.objectContaining({ key, reattached: true, status: "pending" })]);
    expect(await reserve(reloaded)).toMatchObject({ accepted: false, code: "duplicate", key });
    expect(reloaded.settle(key, "succeeded")).toMatchObject({ ok: true });
    expect(keptCommitments(store).map((c) => [c.key, c.status])).toEqual([[key, "succeeded"]]);
  });
});

describe("the authority record with protocol approvals", () => {
  const base: AuthorityRecord = { version: 2, generation: 3, withdrawn: [], history: [] };
  const entry = { composition: "hotel-results", version: 1, compositionSha256: "a".repeat(64), messageVersion: "1.0", generation: 3, approvedAt: "2026-11-30T00:00:00.000Z" };
  it("reads a record written before protocol approvals, and one with them", () => {
    expect(validAuthority(base)).toEqual(base);
    expect(validAuthority({ ...base, approvals: [entry] })).toEqual({ ...base, approvals: [entry] });
  });
  it("fails closed on an approval it cannot read: unknown protocol, a generation from the future, an extra field, or two for one protocol", () => {
    for (const bad of [{ ...entry, messageVersion: "v0.9" }, { ...entry, messageVersion: "0.8" }, { ...entry, generation: 4 }, { ...entry, note: "x" }, { ...entry, compositionSha256: "x" }]) {
      expect(validAuthority({ ...base, approvals: [bad] })).toBeNull();
    }
    expect(validAuthority({ ...base, approvals: [entry, { ...entry, approvedAt: "later" }] })).toBeNull();
    expect(validAuthority({ ...base, approvals: {} })).toBeNull();
  });
});

describe("N6: what is kept of a renderer's action message", () => {
  it("only the allowlisted fields, the context as redacted, and the names (never values) of anything else", () => {
    const SECRET = "SYNTH-PRIV-R0003";
    const raw = { version: "1.0", action: { name: "search", surfaceId: "s-1", sourceComponentId: "go", timestamp: "2026-11-30T00:00:00.000Z", context: { memberNumber: SECRET, nights: 3, flexible: true }, userMessage: SECRET, metadata: { note: SECRET }, catalogId: SECRET }, extra: SECRET };
    const kept = actionDiagnostic(raw, { memberNumber: "[sensitive]", nights: 3, flexible: true });
    expect(kept).toEqual({ version: "1.0", action: { name: "search", surfaceId: "s-1", sourceComponentId: "go", timestamp: "2026-11-30T00:00:00.000Z", context: { memberNumber: "[sensitive]", nights: 3, flexible: true } }, notKept: ["catalogId", "metadata", "userMessage"] });
    expect(JSON.stringify(kept)).not.toContain(SECRET);
    // Typed values in the context keep their types; a non-string field or version is never kept.
    expect(actionDiagnostic({ version: { v: SECRET }, action: { name: { x: SECRET }, context: {} } }, {})).toEqual({ version: null, action: { context: {} } });
    expect(contextKeys(raw.action.context)).toEqual(["flexible", "memberNumber", "nights"]);
  });
});
