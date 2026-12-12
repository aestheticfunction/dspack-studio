/**
 * F2 release-candidate check (scratch, never committed): what the emitter moving from 0.9.0 to 0.10.0 does to
 * approvals, through composer-core's own governance code. Placed in packages/composer-core/src/compositions/ of a
 * scratch worktree with the 0.10.0 candidate installed, and run with vitest.
 */
import { describe, expect, it } from "vitest";
import { createGovernor, prepareGates } from "./governance";
import { createHost, recheck } from "./host";
import { approvalRecord, approvalStatus } from "./versions";
import { compositions, contract, datasets, lint, profileJson, TOOLCHAIN } from "./spike/fixtures";

const before = { lint: TOOLCHAIN.lint, emit: "0.9.0" };
const after = { lint: TOOLCHAIN.lint, emit: "0.10.0" };
const governor = (toolchain: typeof before, extra: object = {}) => createGovernor({ contract: contract(), profileJson: profileJson(), lintSurface: lint, toolchain, ...extra } as never);

describe("F2: the emitter moving from 0.9.0 to 0.10.0", () => {
  it("is what composer-core has installed here", () => expect(TOOLCHAIN.emit).toBe("0.10.0"));

  it("changes the toolchain pin and nothing else, so an earlier approval needs a re-check, which passes", async () => {
    const [g0, g1] = [await governor(before), await governor(after)];
    expect(g1.contractSha256).toBe(g0.contractSha256);
    expect(g1.profileSha256).toBe(g0.profileSha256);
    expect(g1.toolchainSha256).not.toBe(g0.toolchainSha256);
    const cs = await compositions();
    const ds = datasets();
    const host = await createHost({ governor: g0, compositions: Object.values(cs) });
    const records = [];
    for (const c of Object.values(cs)) {
      const approval = (await recheck(g0, c)).approval!;
      host.approve(c.id, approval);
      records.push([c, approvalRecord(approval)] as const);
    }
    expect((await host.show("hotel-results", { data: ds.three })).ok).toBe(true);
    host.setGovernor(g1);
    expect(await host.show("hotel-results", { data: ds.three })).toMatchObject({ ok: false, refusal: { stage: "needs-recheck" } });
    for (const [c, record] of records) {
      expect(await approvalStatus(record, g0, c)).toEqual({ status: "current" });
      expect(await approvalStatus(record, g1, c)).toEqual({ status: "needs-recheck", changed: ["toolchain"] });
      const again = await recheck(g1, c);
      expect(again.ok).toBe(true);
      expect(again.approval!.pins.toolchainSha256).toBe(g1.toolchainSha256);
    }
    console.log(JSON.stringify({ toolchainSha256: { "0.9.0": g0.toolchainSha256, "0.10.0": g1.toolchainSha256 }, compositions: records.map(([c]) => c.id) }));
  });

  it("refuses gates prepared under 0.9.0 for a governor running 0.10.0, and the reverse", async () => {
    const old = await prepareGates({ contract: contract(), profileJson: profileJson(), toolchain: before });
    const fresh = await prepareGates({ contract: contract(), profileJson: profileJson(), toolchain: after });
    await expect(governor(after, { gates: old })).rejects.toThrow(/another toolchain/);
    await expect(governor(before, { gates: fresh })).rejects.toThrow(/another toolchain/);
    await expect(governor(after, { gates: fresh })).resolves.toBeDefined();
  });
});
