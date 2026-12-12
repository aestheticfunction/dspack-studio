/**
 * F2-G1 rehearsal (scratch, never committed): what moving the generator (lint) pin from 0.5.0 to 0.7.1 does to
 * approvals, on top of the emitter-only checkpoint (0.9.0 to 0.10.0), through composer-core's own governance code.
 * Placed as packages/composer-core/src/compositions/zz-g1-transition.test.ts in a scratch worktree with the packed
 * 0.7.1 candidate installed, run with vitest, then removed. Its output is transition.txt.
 */
import { describe, expect, it } from "vitest";
import { createGovernor, prepareGates } from "./governance";
import { createHost, recheck } from "./host";
import { approvalRecord, approvalStatus } from "./versions";
import { compositions, contract, datasets, lint, profileJson } from "./spike/fixtures";

const main = { lint: "0.5.0", emit: "0.9.0" };
const emitterOnly = { lint: "0.5.0", emit: "0.10.0" };
const candidate = { lint: "0.7.1", emit: "0.10.0" };
const governor = (toolchain: typeof main, extra: object = {}) => createGovernor({ contract: contract(), profileJson: profileJson(), lintSurface: lint, toolchain, ...extra } as never);

describe("F2-G1: the lint pin moving from 0.5.0 to 0.7.1 after the emitter moved to 0.10.0", () => {
  it("gives three distinct toolchain identities over the same contract and profile", async () => {
    const [g0, g1, g2] = [await governor(main), await governor(emitterOnly), await governor(candidate)];
    expect(new Set([g0.contractSha256, g1.contractSha256, g2.contractSha256]).size).toBe(1);
    expect(new Set([g0.profileSha256, g1.profileSha256, g2.profileSha256]).size).toBe(1);
    expect(new Set([g0.toolchainSha256, g1.toolchainSha256, g2.toolchainSha256]).size).toBe(3);
    console.log("IDENTITIES " + JSON.stringify({ "lint 0.5.0 emit 0.9.0": g0.toolchainSha256, "lint 0.5.0 emit 0.10.0": g1.toolchainSha256, "lint 0.7.1 emit 0.10.0": g2.toolchainSha256, contractSha256: g0.contractSha256, profileSha256: g0.profileSha256 }));
  });

  for (const [label, from] of [["main (0.5.0, 0.9.0)", main], ["the emitter-only checkpoint (0.5.0, 0.10.0)", emitterOnly]] as const) {
    it(`an approval made under ${label} needs a re-check under the candidate, is refused until then, and the re-check passes`, async () => {
      const [g0, g2] = [await governor(from), await governor(candidate)];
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
      host.setGovernor(g2);
      expect(await host.show("hotel-results", { data: ds.three })).toMatchObject({ ok: false, refusal: { stage: "needs-recheck" } });
      for (const [c, record] of records) {
        expect(await approvalStatus(record, g0, c)).toEqual({ status: "current" });
        expect(await approvalStatus(record, g2, c)).toEqual({ status: "needs-recheck", changed: ["toolchain"] });
        expect(record.pins.toolchainSha256).toBe(g0.toolchainSha256);
        const again = await recheck(g2, c);
        expect(again.ok).toBe(true);
        expect(again.approval!.pins.toolchainSha256).toBe(g2.toolchainSha256);
      }
      console.log("RECHECK " + JSON.stringify({ from: label, compositions: records.map(([c]) => c.id), before: "current", after: "needs-recheck [toolchain]", recheck: "passes" }));
    });
  }

  it("refuses gates prepared under either earlier toolchain, and its own gates under either earlier governor", async () => {
    const prepared = async (toolchain: typeof main) => prepareGates({ contract: contract(), profileJson: profileJson(), toolchain });
    const [p0, p1, p2] = [await prepared(main), await prepared(emitterOnly), await prepared(candidate)];
    await expect(governor(candidate, { gates: p0 })).rejects.toThrow(/another toolchain/);
    await expect(governor(candidate, { gates: p1 })).rejects.toThrow(/another toolchain/);
    await expect(governor(main, { gates: p2 })).rejects.toThrow(/another toolchain/);
    await expect(governor(emitterOnly, { gates: p2 })).rejects.toThrow(/another toolchain/);
    await expect(governor(candidate, { gates: p2 })).resolves.toBeDefined();
  });
});
