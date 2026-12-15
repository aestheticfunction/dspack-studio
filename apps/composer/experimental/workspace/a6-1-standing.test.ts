/**
 * A6.1, G1 (docs/repositioning/d1-publication/functional/A6.1.md; A6-ARCHITECTURE.md, recommendation B and M2; owner
 * decision A6-D2): in an own project a version's standing is derived from this device's authority record, never from
 * the definition's legacy `status` literal. The literal says only that the content is final and cannot change.
 *
 * These are tests of the status function's project input (`own`), which the workspace fills from the authority it read.
 * The same wording is checked in the page by e2e/composer-a6-1.spec.ts. The Sample passes no `own` and reads as before.
 */
import { describe, expect, it } from "vitest";
import { standingOf, versionStatus, type Protocol, type StatusInput, type VersionFacts } from "./version-status";

const FINAL_NOT_APPROVED = "Finalized · not approved on this device";
const UNREADABLE = "Finalized · approvals on this device can’t be read";

const own = (over: Partial<VersionFacts> = {}, read = true): VersionFacts => ({ status: "approved", origin: "device", withdrawn: false, approvals: {}, asksPrivate: false, own: { approvalsRead: read }, ...over });
const status = (version: VersionFacts, protocol: Protocol, over: Partial<StatusInput> = {}) => versionStatus({ version, protocol, draft: null, hasDraft: false, governed: true, protocolOnly: false, ...over });

for (const protocol of ["0.9.1", "1.0"] as const) {
  const otherLine: Protocol = protocol === "1.0" ? "0.9.1" : "1.0";
  describe(`A6.1 G1, an own project at A2UI ${protocol}`, () => {
    it("a finalized version with no approval recorded on this device reads “Finalized · not approved on this device”", () => {
      const s = standingOf(own(), protocol);
      expect(s).toEqual({ kind: "not-here", short: FINAL_NOT_APPROVED, first: FINAL_NOT_APPROVED });
      expect(status(own(), protocol).sentence).toBe(FINAL_NOT_APPROVED);
    });

    it("it is immutable: its next step is a new draft, or, when approval is all it lacks, a person’s approval for this A2UI version", () => {
      expect(status(own(), protocol).primary).toEqual({ id: "create-draft", label: "Create draft", tone: "quiet" });
      expect(status(own(), protocol, { hasDraft: true }).primary).toBeNull();
      expect(status(own(), protocol, { protocolOnly: true }).primary).toEqual({ id: "primary-approve-protocol", label: `Approve for A2UI ${protocol}…` });
    });

    it("an approval recorded for this A2UI version reads as before", () => {
      expect(standingOf(own({ approvals: { [protocol]: "device" } }), protocol)).toEqual({ kind: "device", short: "Approved on this device", first: `Approved on this device for A2UI ${protocol}` });
    });

    it("an approval recorded only for the other A2UI version says so, and that it is not for this one (as before)", () => {
      expect(standingOf(own({ approvals: { [otherLine]: "device" } }), protocol).first).toBe(`Approved on this device for A2UI ${otherLine} · not for A2UI ${protocol}`);
    });

    it("a withdrawal reads as before", () => {
      expect(standingOf(own({ withdrawn: true }), protocol)).toEqual({ kind: "withdrawn", short: "Approval withdrawn", first: "Approval withdrawn on this device" });
    });

    it("an authority that could not be read is not proof that nothing is approved: it says the approvals can’t be read, and offers no approval", () => {
      const s = standingOf(own({}, false), protocol);
      expect(s).toEqual({ kind: "unknown", short: "Approvals can’t be read", first: UNREADABLE });
      // Whatever the facts would otherwise say: an approval it holds, or a fail-closed withdrawal in this tab.
      expect(standingOf(own({ approvals: { [protocol]: "device" } }, false), protocol).first).toBe(UNREADABLE);
      expect(standingOf(own({ withdrawn: true }, false), protocol).first).toBe(UNREADABLE);
      expect(status(own({}, false), protocol, { protocolOnly: true }).primary).toEqual({ id: "create-draft", label: "Create draft", tone: "quiet" });
      expect(status(own({}, false), protocol).sentence).not.toMatch(/not approved/);
    });

    it("U6: a finalized version that asks for a private value says it is finalized and not approved, and that it asks for a private value; no approval is offered", () => {
      const v = own({ asksPrivate: true });
      expect(standingOf(v, protocol)).toEqual({ kind: "private", short: "Asks for a private value", first: FINAL_NOT_APPROVED });
      expect(status(v, protocol).sentence).toBe(`${FINAL_NOT_APPROVED} · asks for a private value`);
      expect(status(v, protocol).primary?.id).not.toBe("primary-approve-protocol");
    });

    it("a draft still says only that it is a draft", () => {
      expect(standingOf(own({ status: "draft" }), protocol)).toEqual({ kind: "draft", short: "Draft", first: "Draft" });
    });
  });
}

describe("A6.1 G1, the Sample reads exactly as before (no project input)", () => {
  const sample = (over: Partial<VersionFacts> = {}): VersionFacts => ({ status: "approved", origin: "sample", withdrawn: false, approvals: { "0.9.1": "sample" }, asksPrivate: false, ...over });
  it("a packaged version approved in the sample", () => {
    expect(standingOf(sample(), "0.9.1")).toEqual({ kind: "sample", short: "Approved in the sample", first: "Approved in the sample" });
    expect(standingOf(sample(), "1.0")).toEqual({ kind: "not-here", short: "Not approved for A2UI 1.0", first: "Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0" });
  });
  it("a version approved on this device, at each A2UI version", () => {
    const v = sample({ origin: "device", approvals: { "1.0": "device" } });
    expect(standingOf(v, "1.0").first).toBe("Approved on this device for A2UI 1.0");
    expect(standingOf(v, "0.9.1").first).toBe("Approved on this device for A2UI 1.0 · not for A2UI 0.9.1");
    expect(standingOf(sample({ origin: "device", approvals: {} }), "0.9.1").first).toBe("Approved on this device · not for A2UI 0.9.1");
  });
  it("withdrawn, and private, as before", () => {
    expect(standingOf(sample({ withdrawn: true }), "0.9.1").first).toBe("Approval withdrawn on this device");
    expect(standingOf(sample({ asksPrivate: true }), "0.9.1")).toEqual({ kind: "private", short: "Asks for a private value", first: "Approved in the sample" });
  });
});
