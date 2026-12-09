import { describe, expect, it } from "vitest";
import shadcn from "../../../shadcn-v3-project/shadcn-ui.dspack.json";
import astryx from "../../../astryx-project/astryx.dspack.json";
import { closeExample, type Candidate } from "./suggest";

/**
 * V6b (V6.0 section 4, criterion 5): what "closely enough" means. A no-model journey step is filled only with an example
 * that matches it, a no-model screen request opens only a close example, and an unrelated step waits.
 */
const candidates = (contract: { examples: Array<{ id: string; name?: string; intent?: string; prompt?: string }> }, refused: string[] = []): Candidate[] =>
  contract.examples.map((e) => ({ id: e.id, name: e.name ?? e.id, intent: e.intent ?? "", prompt: e.prompt, drawable: !refused.includes(e.id) }));

const SHADCN = candidates(shadcn as never);
const ASTRYX = candidates(astryx as never);

describe("closeExample: steps and requests that match an example", () => {
  const cases: Array<[Candidate[], string, string]> = [
    // The journey starters' own steps (title, then the step's sentence).
    [SHADCN, "Invite a teammate. a dialog for inviting teammates to the workspace", "ex.invite-teammates-dialog"],
    [SHADCN, "Notification settings. a settings panel for notification preferences", "ex.notification-preferences"],
    [SHADCN, "The project. a project workspace with tabs for overview, activity, and access", "ex.project-workspace-panels"],
    [SHADCN, "Delete the project. a danger zone panel for deleting a project, with a confirmation step", "ex.delete-project-confirmation"],
    [SHADCN, "Order detail. the detail view for a single customer order", "ex.order-detail-summary"],
    [SHADCN, "Customer context. a side panel showing customer context next to a support ticket", "ex.customer-context-sheet"],
    [SHADCN, "Import status. a panel showing the status of a running customer import", "ex.import-run-status"],
    [ASTRYX, "Compare plans. compare the available plans and choose one", "ex.plan-comparison"],
    [ASTRYX, "Sign up. a signup form asking for name and email, with a clear call to action", "ex.signup-basic"],
    [ASTRYX, "Book a call. a screen to book a consultation time", "ex.book-consultation"],
    [ASTRYX, "Open tickets. a triage view of open support tickets with status and priority", "ex.support-ticket-triage"],
    [ASTRYX, "Delete the project. a screen to delete a project", "ex.delete-project-confirmation"],
    // A designer's own words.
    [SHADCN, "Submit an expense report", "ex.expense-report-form"],
    [SHADCN, "Delete my account", "ex.delete-account-confirmation"],
    [SHADCN, "Support ticket queue", "ex.support-ticket-queue"],
    [SHADCN, "a list of workspace members", "ex.workspace-members-directory"],
    // The deterministic outline of the request box's own suggestion, one clause a step.
    [ASTRYX, "Compare the plans", "ex.plan-comparison"],
    [ASTRYX, "sign up", "ex.signup-basic"],
  ];
  for (const [list, words, id] of cases) {
    it(`“${words}” → ${id}`, () => {
      expect(closeExample(words, list)?.id).toBe(id);
    });
  }

  it("names the words that matched, so the card can say why", () => {
    const match = closeExample("Submit an expense report", SHADCN);
    expect(match?.matched).toEqual(expect.arrayContaining(["expense", "report"]));
  });
});

describe("closeExample: unrelated steps and requests wait (negative cases)", () => {
  const cases: Array<[Candidate[], string]> = [
    [SHADCN, "Upload a profile photo"],
    [ASTRYX, "Upload a profile photo"],
    [SHADCN, "A map of nearby stores"],
    [SHADCN, "Play a video tutorial"],
    // A generic component word is not a match: a list of hotels is not a list of members.
    [SHADCN, "A list of hotels"],
    [ASTRYX, "A list of hotels"],
    // A dialog for feedback is not the invitation dialog.
    [SHADCN, "A dialog for feedback"],
    // One shared word is not enough when the step says more: customer reviews are not customer context.
    [SHADCN, "Show customer reviews"],
    // The same action on another subject is not the same screen.
    [SHADCN, "Delete a photo"],
    [ASTRYX, "Review the order"],
    [ASTRYX, "Enter payment details"],
    [SHADCN, "Checkout payment"],
    // One word of two matching only through the purpose's routing is not enough: it waits, and says so.
    [ASTRYX, "book a call"],
    [SHADCN, ""],
    [SHADCN, "the a an of"],
  ];
  for (const [list, words] of cases) {
    it(`“${words}” waits`, () => {
      expect(closeExample(words, list)).toBeNull();
    });
  }
});

describe("closeExample: never a refused example", () => {
  it("skips an example that cannot be drawn now, even when it is the closest", () => {
    const refused = candidates(shadcn as never, ["ex.expense-report-form"]);
    expect(closeExample("Submit an expense report", refused)).toBeNull();
  });

  it("falls to the next close example when the closest is refused", () => {
    const refused = candidates(shadcn as never, ["ex.delete-account-confirmation"]);
    expect(closeExample("Delete the project, with a confirmation", refused)?.id).toBe("ex.delete-project-confirmation");
    expect(closeExample("Delete my account", refused)).toBeNull();
  });
});

describe("closeExample: one word, and words that do not single out one example", () => {
  // Found while migrating composer-v4.spec.ts (D4): a step titled "The project", with its sentence cleared, was given
  // "Delete project confirmation": "project" was in two examples' names and the tie went to the id that sorts first.
  it("a single word matches only what an example is, the first word of its name, not what it acts on", () => {
    expect(closeExample("The project", SHADCN)?.id).toBe("ex.project-workspace-panels");
    expect(closeExample("The project", ASTRYX)).toBeNull();
    expect(closeExample("Project", ASTRYX)).toBeNull();
  });

  it("when two examples are equally close, neither is suggested", () => {
    const two: Candidate[] = [
      { id: "ex.b", name: "Project overview", intent: "", drawable: true },
      { id: "ex.a", name: "Project settings", intent: "", drawable: true },
    ];
    expect(closeExample("Project", two)).toBeNull();
    expect(closeExample("Project", [...two].reverse())).toBeNull();
    expect(closeExample("Project settings", two)?.id).toBe("ex.a");
  });
});

describe("closeExample: deterministic", () => {
  it("gives the same answer for the same words, whatever the candidates' order", () => {
    const words = "Delete the project, with a confirmation step";
    const forward = closeExample(words, SHADCN)?.id;
    const backward = closeExample(words, [...SHADCN].reverse())?.id;
    expect(forward).toBe("ex.delete-project-confirmation");
    expect(backward).toBe(forward);
  });
});
