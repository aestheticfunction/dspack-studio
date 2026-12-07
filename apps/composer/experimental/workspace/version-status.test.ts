/**
 * V3.1 and V3.2: the toolbar's one status and one primary action, over every state it replaces (incomplete draft,
 * not checked, checking, passed, refused, changed since the last check, approved in the sample, approved on this
 * device, withdrawn, not approved for the A2UI version in view, asks for a private value) and the authority's answer
 * when connected. The words are those the version bar said before V3; each is asserted whole.
 */
import { describe, expect, it } from "vitest";
import { checksStateOf, standingOf, versionStatus, type DraftFacts, type StatusInput, type VersionFacts } from "./version-status";

const draftV: VersionFacts = { status: "draft", origin: "device", withdrawn: false, approvals: {}, asksPrivate: false };
const sampleV: VersionFacts = { status: "approved", origin: "sample", withdrawn: false, approvals: { "0.9.1": "sample" }, asksPrivate: false };
const deviceV: VersionFacts = { status: "approved", origin: "device", withdrawn: false, approvals: { "0.9.1": "device" }, asksPrivate: false };
const checked: DraftFacts = { checking: false, checked: true, current: true, passed: true, failing: 0, unresolved: 0, left: false };
const base = (over: Partial<StatusInput>): StatusInput => ({ version: draftV, protocol: "0.9.1", draft: checked, hasDraft: true, governed: true, protocolOnly: false, ...over });
const status = (over: Partial<StatusInput>) => {
  const s = versionStatus(base(over));
  return { kind: s.kind, checks: s.checks, sentence: s.sentence, primary: s.primary ? `${s.primary.id}: ${s.primary.label}` : null };
};

describe("a draft", () => {
  it("incomplete: parts promoted from a block still need a decision, whatever its checks", () => {
    expect(status({ draft: { ...checked, current: false, passed: false, checked: false, unresolved: 3 } })).toEqual({ kind: "draft", checks: "unchecked", sentence: "Draft · not checked", primary: "draft-resolve: Resolve from the block (3)" });
  });
  it("not checked", () => {
    expect(status({ draft: { ...checked, checked: false, current: false, passed: false } })).toEqual({ kind: "draft", checks: "unchecked", sentence: "Draft · not checked", primary: "draft-run-checks: Run checks" });
  });
  it("checking: no action while the checks run", () => {
    expect(status({ draft: { ...checked, checking: true } })).toEqual({ kind: "draft", checks: "checking", sentence: "Draft · checking…", primary: null });
  });
  it("passed: approval for the A2UI version in view is offered", () => {
    expect(status({})).toEqual({ kind: "draft", checks: "pass", sentence: "Draft · checks pass", primary: "draft-approve: Approve for A2UI 0.9.1…" });
    expect(status({ protocol: "1.0" }).primary).toBe("draft-approve: Approve for A2UI 1.0…");
  });
  it("passed, with inputs, actions or transitions still to declare", () => {
    expect(status({ draft: { ...checked, left: true } })).toEqual({ kind: "draft", checks: "pass", sentence: "Draft · checks pass", primary: "draft-show-left: Show what’s left" });
  });
  it("refused: one example, then several", () => {
    expect(status({ draft: { ...checked, passed: false, failing: 1 } })).toEqual({ kind: "draft", checks: "fail", sentence: "Draft · 1 example fails", primary: "draft-show-fails: Show what fails" });
    expect(status({ draft: { ...checked, passed: false, failing: 2 } }).sentence).toBe("Draft · 2 examples fail");
  });
  it("changed since its last check", () => {
    expect(status({ draft: { ...checked, current: false } })).toEqual({ kind: "draft", checks: "unchecked", sentence: "Draft · changed since its last check", primary: "draft-run-checks: Run checks" });
  });
  it("V4.0 (C2): a draft says only that it is a draft, whatever its origin; where the work is kept is the bar's to say", () => {
    expect(status({ version: { ...draftV, origin: "sample" } }).sentence).toBe("Draft · checks pass");
    expect(standingOf({ ...draftV, origin: "sample" }, "0.9.1")).toEqual({ kind: "draft", short: "Draft", first: "Draft" });
    expect(standingOf(draftV, "0.9.1")).toEqual({ kind: "draft", short: "Draft", first: "Draft" });
  });
  it("under a try-out of the rules, nothing is offered", () => {
    expect(status({ governed: false }).primary).toBeNull();
  });
});

describe("an approved version", () => {
  it("approved in the sample: a draft is offered, quietly, while there is none", () => {
    const s = versionStatus(base({ version: sampleV, draft: null, hasDraft: false }));
    expect(s).toEqual({ kind: "sample", checks: null, sentence: "Approved in the sample", primary: { id: "create-draft", label: "Create draft", tone: "quiet" } });
    expect(status({ version: sampleV, draft: null, hasDraft: true }).primary).toBeNull();
  });
  it("approved on this device names the A2UI version it was approved for", () => {
    expect(status({ version: deviceV, draft: null })).toEqual({ kind: "device", checks: null, sentence: "Approved on this device for A2UI 0.9.1", primary: null });
  });
  it("withdrawn: restoring is the one step", () => {
    expect(status({ version: { ...deviceV, withdrawn: true }, draft: null })).toEqual({ kind: "withdrawn", checks: null, sentence: "Approval withdrawn on this device", primary: "primary-restore: Restore approval…" });
  });
  it("not approved for the A2UI version in view: says where it is approved, and offers approval when that is all that is missing", () => {
    expect(status({ version: sampleV, protocol: "1.0", draft: null, protocolOnly: true })).toEqual({ kind: "not-here", checks: null, sentence: "Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0", primary: "primary-approve-protocol: Approve for A2UI 1.0…" });
    expect(status({ version: sampleV, protocol: "1.0", draft: null, protocolOnly: false, hasDraft: false }).primary).toBe("create-draft: Create draft");
  });
  it("asks for a private value: that clause stays, in every A2UI version", () => {
    expect(status({ version: { ...sampleV, asksPrivate: true }, draft: null })).toEqual({ kind: "private", checks: null, sentence: "Approved in the sample · asks for a private value", primary: null });
    expect(status({ version: { ...sampleV, asksPrivate: true }, protocol: "1.0", draft: null }).sentence).toBe("Approved in the sample for A2UI 0.9.1 · asks for a private value");
  });
});

describe("connected to a test authority", () => {
  it("the authority's status and action are said instead, and nothing of this device beside them", () => {
    const s = versionStatus(base({ version: sampleV, draft: null, authority: { kind: "published", sentence: "Published to Support agents for A2UI 0.9.1", primary: { id: "connected-stop", label: "Stop publishing…" } } }));
    expect(s).toEqual({ kind: "published", checks: null, sentence: "Published to Support agents for A2UI 0.9.1", primary: { id: "connected-stop", label: "Stop publishing…" } });
  });
});

describe("a standing in a list", () => {
  it("is short, and never folds a sample approval into a device approval", () => {
    expect(standingOf(sampleV, "0.9.1").short).toBe("Approved in the sample");
    expect(standingOf(deviceV, "0.9.1").short).toBe("Approved on this device");
    expect(standingOf({ ...deviceV, approvals: { "0.9.1": "sample", "1.0": "device" } }, "1.0").short).toBe("Approved on this device");
    expect(standingOf(draftV, "0.9.1").short).toBe("Draft");
    expect(standingOf({ ...deviceV, withdrawn: true }, "0.9.1").short).toBe("Approval withdrawn");
    expect(standingOf(deviceV, "1.0")).toEqual({ kind: "not-here", short: "Not approved for A2UI 1.0", first: "Approved on this device for A2UI 0.9.1 · not for A2UI 1.0" });
  });
  it("a draft's checks in one word", () => {
    expect(checksStateOf(null)).toBeNull();
    expect(checksStateOf({ ...checked, checking: true })).toBe("checking");
    expect(checksStateOf({ ...checked, current: false })).toBe("unchecked");
    expect(checksStateOf(checked)).toBe("pass");
    expect(checksStateOf({ ...checked, passed: false, failing: 1 })).toBe("fail");
  });
});
