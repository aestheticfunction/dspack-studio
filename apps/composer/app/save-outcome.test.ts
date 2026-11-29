import { describe, expect, it } from "vitest";
import { canonicalJson, classifyAgentSave, notSavedNotice, reconcileSave, saveIssue } from "./save-outcome";

describe("classifyAgentSave", () => {
  it("saved only when the agent says it wrote the document", () => {
    expect(classifyAgentSave({ ok: true, value: { ok: true, findings: [], ledger: { v: 2 } } })).toEqual({ kind: "saved", value: { ok: true, findings: [], ledger: { v: 2 } } });
  });
  it("refused when the agent answered with findings, which writes nothing", () => {
    expect(classifyAgentSave({ ok: true, value: { ok: false, findings: [{ message: "ledger dropped" }] } })).toMatchObject({ kind: "refused", messages: ["ledger dropped"] });
  });
  it("failed when the agent rejected the request before writing (4xx)", () => {
    expect(classifyAgentSave({ ok: false, status: 400, error: "kind is required" })).toEqual({ kind: "failed", message: "kind is required" });
  });
  it("uncertain when the agent failed after possibly writing (5xx), or no answer arrived", () => {
    expect(classifyAgentSave({ ok: false, status: 500, error: "boom" }).kind).toBe("uncertain");
    expect(classifyAgentSave({ ok: false, error: "Failed to fetch" }).kind).toBe("uncertain");
  });
});

describe("reconcileSave", () => {
  const previous = { components: { a: {} }, metadata: { "x-bootstrap": { doNotRediscover: [] } } };
  const intended = { components: { a: {} }, metadata: { "x-bootstrap": { doNotRediscover: ["a"] } } };
  it("compares documents by content, not key order", () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(canonicalJson({ a: { c: 3, d: 2 }, b: 1 }));
  });
  it("saved when disk holds what was written", () => {
    expect(reconcileSave(JSON.parse(JSON.stringify(intended)), intended, previous)).toBe("saved");
  });
  it("not-saved when disk still holds the last confirmed document", () => {
    expect(reconcileSave(previous, intended, previous)).toBe("not-saved");
  });
  it("changed when disk holds neither", () => {
    expect(reconcileSave({ components: {} }, intended, previous)).toBe("changed");
  });
});

describe("notSavedNotice", () => {
  const label = "tombstoning 'spark-line'";
  it("never reads as success, and says what to do next", () => {
    const notices = [
      notSavedNotice(label, { saved: false, reason: "refused", messages: ["ledger dropped"] }),
      notSavedNotice(label, { saved: false, reason: "failed", message: "agent replied 400" }),
      notSavedNotice(label, { saved: false, reason: "unconfirmed", message: "Failed to fetch" }),
    ];
    for (const n of notices) expect(n).toMatch(/^Not (saved|confirmed):/);
    expect(notices[0]).toContain("Nothing changed");
    expect(notices[1]).toContain("still open");
    expect(notices[1]).toContain("you can try again");
    expect(notices[2]).toContain("check what was saved");
  });
});

describe("saveIssue", () => {
  it("shows a refusal's own reasons, and marks failures and unconfirmed saves as such", () => {
    expect(saveIssue({ saved: false, reason: "refused", messages: ["a", "b"] })).toBe("a; b");
    expect(saveIssue({ saved: false, reason: "failed", message: "agent replied 400" })).toBe("Not saved: agent replied 400");
    expect(saveIssue({ saved: false, reason: "unconfirmed", message: "Failed to fetch" })).toMatch(/^Not confirmed: .*check what was saved/);
  });
});
