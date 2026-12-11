import { describe, expect, it } from "vitest";
import type { FlowPlan } from "@dspack-studio/composer-core";
import { journeyChunks, journeyName, outlineFromWords, stepTitle } from "./outliner";

const CONTRACT = {
  intents: [
    { id: "structured-input", name: "Structured input", description: "a form the user fills in" },
    { id: "destructive-action", name: "Destructive action", description: "delete or remove something" },
  ],
};
const scripted = (name: string, titles: string[]): FlowPlan => ({
  name,
  steps: titles.map((t) => ({ title: t, goal: t, intent: "structured-input" })),
  reason: "Deterministic outline",
  source: "scripted",
});

describe("journeyChunks: the designer's own steps", () => {
  it("splits one sentence of parts at its commas", () => {
    expect(journeyChunks("Sign up, verify email, choose a plan")).toEqual(["Sign up", "verify email", "choose a plan"]);
  });
  it("splits at 'then', semicolons and arrows", () => {
    expect(journeyChunks("Sign up then verify email")).toEqual(["Sign up", "verify email"]);
    expect(journeyChunks("Pick a hotel; pay for it; get a receipt")).toEqual(["Pick a hotel", "pay for it", "get a receipt"]);
    expect(journeyChunks("Search → compare → book")).toEqual(["Search", "compare", "book"]);
    expect(journeyChunks("Sign up, then verify email, and then choose a plan")).toEqual(["Sign up", "verify email", "choose a plan"]);
  });
  it("keeps list items and sentences as steps, as before", () => {
    expect(journeyChunks("1. Sign up\n2. Verify email\n3. Choose a plan")).toEqual(["Sign up", "Verify email", "Choose a plan"]);
    expect(journeyChunks("Onboard a teammate:\n- Invite them\n- Set their role")).toEqual(["Invite them", "Set their role"]);
    expect(journeyChunks("The user signs up. They confirm their email.")).toEqual(["The user signs up.", "They confirm their email."]);
  });
  it("does not split a list of things into steps", () => {
    expect(journeyChunks("Choose a hotel, a date and a room")).toEqual(["Choose a hotel, a date and a room"]);
    expect(journeyChunks("Book a table for two, three or four people")).toEqual(["Book a table for two, three or four people"]);
  });
  it("does not split long clauses, which are one step written at length", () => {
    const one = "Show the customer every invoice they have received this year, grouped by the month it was sent in";
    expect(journeyChunks(one)).toEqual([one]);
  });
  it("adds nothing: a journey that cannot be split is one step", () => {
    expect(journeyChunks("A checkout page")).toEqual(["A checkout page"]);
    expect(journeyChunks("   ")).toEqual([]);
  });
  it("groups more than six steps with their neighbours", () => {
    const chunks = journeyChunks("a1. b2. c3. d4. e5. f6. g7. h8.");
    expect(chunks.length).toBe(4);
    expect(chunks.join(" ")).toBe("a1. b2. c3. d4. e5. f6. g7. h8.");
  });
});

describe("stepTitle: a few words, in sentence case", () => {
  it("capitalises and trims", () => {
    expect(stepTitle("verify email")).toBe("Verify email");
    expect(stepTitle("  choose a plan. ")).toBe("Choose a plan");
  });
  it("leaves out who does it and 'then'", () => {
    expect(stepTitle("then the user can pick a seat")).toBe("Pick a seat");
    expect(stepTitle("Finally, they pay")).toBe("Pay");
  });
  it("keeps the first clause and at most six words, not ending on a joining word", () => {
    expect(stepTitle("Review the order, so that nothing is missed")).toBe("Review the order");
    expect(stepTitle("Show every invoice for the whole of the year")).toBe("Show every invoice for the whole");
    expect(stepTitle("Send the invitation to a teammate in another team")).toBe("Send the invitation to a teammate");
  });
  it("numbers a step with no words", () => {
    expect(stepTitle("...", 2)).toBe("Step 3");
  });
});

describe("journeyName", () => {
  it("keeps a short name and shortens a long one on a word", () => {
    expect(journeyName("Sign up, verify email, choose a plan")).toBe("Sign up, verify email, choose a plan");
    const long = journeyName("Show the customer every invoice they have received this year, grouped by the month it was sent in");
    expect(long.length).toBeLessThanOrEqual(60);
    expect(long).toBe("Show the customer every invoice they have received this year");
  });
  it("is Untitled journey when there are no words", () => {
    expect(journeyName("  ")).toBe("Untitled journey");
  });
});

describe("outlineFromWords", () => {
  it("makes a scripted outline again from the words, with no invented review step", () => {
    const plan = outlineFromWords("Sign up, verify email, choose a plan", scripted("Sign up, verify email, choose a plan", ["Sign up, verify email, choose a", "Review the outcome of: Sign up"]), CONTRACT);
    expect(plan.steps.map((s) => s.title)).toEqual(["Sign up", "Verify email", "Choose a plan"]);
    expect(plan.steps.every((s) => CONTRACT.intents.some((i) => i.id === s.intent))).toBe(true);
    expect(JSON.stringify(plan)).not.toMatch(/Review the outcome/);
    expect(plan.source).toBe("scripted");
    expect(plan.reason).toMatch(/no model/);
  });
  it("leaves a model's outline as the model made it", () => {
    const model: FlowPlan = { ...scripted("From the model", ["One", "Two"]), source: "model" };
    expect(outlineFromWords("Sign up, verify email", model, CONTRACT)).toBe(model);
  });
});
