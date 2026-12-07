import { describe, expect, it } from "vitest";
import { BUILD_VIEWS, designSystemViews, placeOf, placeView } from "./places";

describe("a project's three places (V4)", () => {
  it("puts Surfaces, Preview and Flows in Build, and Catalog, Governance, Checks and Repository in Design system", () => {
    for (const view of ["build", "surfaces", "preview", "flows"]) expect(placeOf(view)).toBe("build");
    expect(placeOf("compositions")).toBe("compositions");
    for (const view of ["inventory", "component", "mapper", "governance", "validate", "repository"]) expect(placeOf(view)).toBe("design-system");
    for (const view of ["projects", "settings", "connect", "library"]) expect(placeOf(view)).toBeNull();
  });

  it("names Build's views as its toolbar does, every one an existing route", () => {
    expect(BUILD_VIEWS.map((v) => [v.id, v.label])).toEqual([
      ["build", "Create"],
      ["surfaces", "Surfaces"],
      ["preview", "Preview"],
      ["flows", "Flows"],
    ]);
    expect(BUILD_VIEWS.map((v) => v.testId)).toEqual(["nav-create", "nav-surfaces", "nav-preview", "nav-flows"]);
  });

  it("gives Design system Repository only for an agent project", () => {
    expect(designSystemViews(false).map((v) => v.label)).toEqual(["Catalog", "Governance", "Checks"]);
    expect(designSystemViews(true).map((v) => v.label)).toEqual(["Catalog", "Governance", "Checks", "Repository"]);
    expect(designSystemViews(true).map((v) => v.testId)).toEqual(["nav-inventory", "nav-governance", "nav-validate", "nav-repository"]);
  });

  it("keeps Catalog current while one of its components or the mapper is open", () => {
    expect(placeView("component")).toBe("inventory");
    expect(placeView("mapper")).toBe("inventory");
    expect(placeView("governance")).toBe("governance");
    expect(placeView("flows")).toBe("flows");
  });
});
