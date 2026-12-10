import { describe, expect, it } from "vitest";
import { NAME_LIMIT, nameFromRequest, uniqueScreenName } from "./names";

describe("nameFromRequest (V6b criterion 1)", () => {
  it.each([
    ["a form to submit an expense report for approval", "Expense report for approval"],
    ["A screen for notification preferences", "Notification preferences"],
    ["a page that shows recent orders", "Recent orders"],
    ["make me a settings screen", "Settings screen"],
    ["Delete my account", "Delete my account"],
    ["create a dialog to invite a teammate.", "Teammate"],
    ["checkout", "Checkout"],
    ["a list of invoices", "List of invoices"],
    ["a dialog with a confirm button", "Dialog with a confirm button"],
    ["a page to submit", "Page to submit"],
  ])("%s → %s", (request, name) => {
    expect(nameFromRequest(request)).toBe(name);
  });

  it("is empty for an empty request", () => {
    expect(nameFromRequest("   ")).toBe("");
  });

  it("cuts on a word at the limit", () => {
    const name = nameFromRequest("a screen for reviewing every single quarterly expense report that a manager has to approve before Friday");
    expect(name.length).toBeLessThanOrEqual(NAME_LIMIT);
    expect(name).toBe("Reviewing every single quarterly expense report");
  });

  it("never ends a cut name on a word that joins it to what was cut", () => {
    expect(nameFromRequest("a documentation page header showing where the article sits")).toBe("Documentation page header showing");
    expect(nameFromRequest("a screen for choosing which of the three delivery windows works for you")).toBe("Choosing which of the three delivery windows");
    // Only a cut name: the designer's own last word stays when nothing was cut.
    expect(nameFromRequest("a page that shows what people sign up for")).toBe("What people sign up for");
  });

  it("cuts a single overlong word", () => {
    expect(nameFromRequest("x".repeat(80)).length).toBe(NAME_LIMIT);
  });
});

describe("uniqueScreenName", () => {
  it("numbers a name another screen has", () => {
    expect(uniqueScreenName("Notification preferences", ["Notification preferences"])).toBe("Notification preferences 2");
    expect(uniqueScreenName("Notification preferences", ["notification preferences", "Notification preferences 2"])).toBe("Notification preferences 3");
  });
  it("names an empty request", () => {
    expect(uniqueScreenName("", [])).toBe("Untitled screen");
  });
});
