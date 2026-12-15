/**
 * A6.1, G1 (docs/repositioning/d1-publication/functional/A6.1.md; A6-DECISIONS.md, A6-D2): an authority this device
 * cannot read is not proof that nothing is approved. Added with the implementation, after the failing-first commit: these
 * cover the two surfaces the implementation reached beyond the standing (version-status.ts): the gallery card and the
 * words under an eligibility finding. Eligibility itself (composer-core's evaluateEligibility) is unchanged: the version
 * stays ineligible either way; only what is said about why changes, and only in an own project.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { CompositionDefinition, Host } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../../lib/toolchain.mjs";
import sidecar from "../compositions/astryx.compositions.json";
import { blockedAuthority, sharedMemory, unavailableAuthority } from "./authority";
import { agentEligibility } from "./eligibility";
import { cardPlan, thumbNote } from "./gallery";
import { checkVersion, governorFor, hostFor, loadLibrary } from "./runtime";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const hotelResults = () => structuredClone((sidecar as { compositions: CompositionDefinition[] }).compositions.find((c) => c.id === "hotel-results" && c.version === 1)!);

describe("A6.1 G1: the gallery card of a project whose approvals can't be read", () => {
  it("says the record can't be read, never that the approval is withdrawn", () => {
    const plan = cardPlan(hotelResults(), { withdrawn: true, checksPass: true, unreadable: true });
    expect(plan).toMatchObject({ draw: false, state: "unreadable" });
    expect(thumbNote(plan.state)).toBe("Not shown: this device’s approvals can’t be read.");
  });
  it("control: without the fact, a withdrawn version reads as before, and a draft is drawn as before", () => {
    expect(cardPlan(hotelResults(), { withdrawn: true, checksPass: true }).state).toBe("withdrawn");
    expect(cardPlan({ ...hotelResults(), status: "draft" }, { withdrawn: false, checksPass: undefined, unreadable: true })).toMatchObject({ draw: true, state: "loading" });
  });
});

for (const line of ["0.9.1", "1.0"] as const) {
  describe(`A6.1 G1 at A2UI ${line}: eligibility words when this device's approvals can't be read`, () => {
    async function judge(own: boolean | undefined, authority = unavailableAuthority("the authorization store could not be opened (test)")) {
      const loaded = await loadLibrary(null, { world: "sample" });
      const v = loaded.library.get("hotel-results", 1)!;
      const governor = await governorFor("none", undefined, line);
      const check = await checkVersion(governor, v, null);
      const host: Host = await hostFor(governor, check);
      // Fail closed, as the Library does under unreadable evidence: the host is withdrawn.
      if (authority.blockAll) host.withdraw(v.id);
      return agentEligibility({ definition: v, host, check, governor, authority, record: sharedMemory().record, approvalGeneration: 0, promotionBlockers: [], origin: "device", own });
    }
    it("in an own project: never 'a person has not approved it', never 'withdrawn and restored'; the authority reason stays", async () => {
      for (const authority of [unavailableAuthority("the authorization store could not be opened (test)"), blockedAuthority("its record is not readable (test)")]) {
        const e = await judge(true, authority);
        expect(e.eligible).toBe(false);
        const texts = e.reasons.map((r) => r.text);
        expect(e.reasons.some((r) => r.kind === "authority")).toBe(true);
        expect(texts.join(" ")).not.toMatch(/A person has not approved/);
        expect(texts.join(" ")).not.toMatch(/withdrawn and restored/);
        expect(texts).toContain(`Whether a person approved it for A2UI ${line} can’t be told: this device’s approvals can’t be read.`);
      }
    });
    it("control: without `own` (the Sample's callers) the words are as they were", async () => {
      const e = await judge(undefined);
      expect(e.eligible).toBe(false);
      expect(e.reasons.map((r) => r.text)).toContain(`A person has not approved it for A2UI ${line}. Passing checks at ${line} does not approve it.`);
    });
  });
}
