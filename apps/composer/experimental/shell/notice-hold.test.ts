import { describe, expect, it } from "vitest";
import { nextHeld, type Held } from "./notice-hold";

const failure = (text: string, subject: string | null = null): Held => ({ text, kind: "failure", subject });
const confirmation = (text: string, subject: string | null = null): Held => ({ text, kind: "confirmation", subject });
const KEEP_FAILED = failure("“Expense report” was not saved: the local agent did not answer.", "keep:3");

describe("held failures (V6a criterion 17, V6b's owner safeguard)", () => {
  it("a later notice from another operation never hides a failure: it is held", () => {
    expect(nextHeld([], KEEP_FAILED, confirmation("Kept “Sign-in”.", "keep:4"))).toEqual([KEEP_FAILED]);
    expect(nextHeld([], KEEP_FAILED, confirmation("Flows saved."))).toEqual([KEEP_FAILED]);
  });

  it("a failure on screen is cleared when its own operation then succeeds, and not held", () => {
    expect(nextHeld([], KEEP_FAILED, confirmation("Kept “Expense report”.", "keep:3"))).toEqual([]);
  });

  it("a held failure is cleared when its own operation later succeeds, after other notices", () => {
    const saving: Held = { text: "Saving “Expense report”…", kind: "progress", subject: "keep:3" };
    const held = nextHeld([], KEEP_FAILED, saving);
    expect(held).toEqual([KEEP_FAILED]);
    expect(nextHeld(held, saving, confirmation("Kept “Expense report”.", "keep:3"))).toEqual([]);
  });

  it("its own operation's progress or refusal does not resolve it", () => {
    expect(nextHeld([], KEEP_FAILED, { text: "Saving “Expense report”…", kind: "progress", subject: "keep:3" })).toEqual([KEEP_FAILED]);
    expect(nextHeld([], KEEP_FAILED, { text: "Accept refused: that id exists.", kind: "refusal", subject: "keep:3" })).toEqual([KEEP_FAILED]);
  });

  it("a success clears only its own operation's failures", () => {
    const other = failure("Step 2 of “Onboarding” was not drafted.", "outline:flow.1");
    const storage = failure("Saved for this session, but this browser's storage is full.");
    const held = [other, KEEP_FAILED, storage];
    expect(nextHeld(held, null, confirmation("Kept “Expense report”.", "keep:3"))).toEqual([other, storage]);
  });

  it("a failure with no subject is never resolved by a success, only dismissed", () => {
    const storage = failure("Saved for this session, but this browser's storage is full.");
    expect(nextHeld([], storage, confirmation("Kept “Expense report”.", "keep:3"))).toEqual([storage]);
  });

  it("dismissing the notice, or the same notice again, holds nothing new", () => {
    const held: readonly Held[] = [];
    expect(nextHeld(held, KEEP_FAILED, null)).toBe(held);
    expect(nextHeld(held, KEEP_FAILED, KEEP_FAILED)).toBe(held);
  });
});
