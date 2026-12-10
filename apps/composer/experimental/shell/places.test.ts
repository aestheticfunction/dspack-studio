import { describe, expect, it } from "vitest";
import { DESIGN_SYSTEM_OLDER, OLDER_PAGES, designSystemViews, placeOf, placeView, returnToDesignSystem, takeDesignSystemReturn } from "./places";

describe("a project's three places (V4)", () => {
  it("puts Surfaces, Preview and Flows in Build, and Catalog, Governance, Checks and Repository in Design system", () => {
    for (const view of ["build", "surfaces", "preview", "flows"]) expect(placeOf(view)).toBe("build");
    expect(placeOf("compositions")).toBe("compositions");
    for (const view of ["inventory", "component", "mapper", "governance", "validate", "repository"]) expect(placeOf(view)).toBe("design-system");
    for (const view of ["projects", "settings", "connect", "library"]) expect(placeOf(view)).toBeNull();
  });

  it("opens two of Build's older pages from its Technical details, each an existing route of Build, and not Flows (V5 review, V1)", () => {
    expect(OLDER_PAGES.map((v) => [v.id, v.label])).toEqual([
      ["preview", "Preview"],
      ["surfaces", "The surface editor"],
    ]);
    for (const page of OLDER_PAGES) expect(placeOf(page.id)).toBe("build");
    expect(OLDER_PAGES.map((v) => v.testId)).toEqual(["bw-open-preview", "bw-open-surfaces"]);
    expect(OLDER_PAGES.some((v) => v.id === "flows")).toBe(false);
  });

  it("gives Design system Repository only for an agent project", () => {
    expect(designSystemViews(false).map((v) => v.label)).toEqual(["Components", "Rules", "Checks"]);
    expect(designSystemViews(true).map((v) => v.label)).toEqual(["Components", "Rules", "Checks", "Repository"]);
    expect(designSystemViews(true).map((v) => v.testId)).toEqual(["nav-inventory", "nav-governance", "nav-validate", "nav-repository"]);
  });

  it("keeps Catalog current while one of its components or the mapper is open", () => {
    expect(placeView("component")).toBe("inventory");
    expect(placeView("mapper")).toBe("inventory");
    expect(placeView("governance")).toBe("governance");
    expect(placeView("flows")).toBe("flows");
  });

  it("V6c: opens Design system's older pages from its rail's Technical details, each in Design system, and returns once", () => {
    expect(DESIGN_SYSTEM_OLDER.map((p) => [p.id, p.testId])).toEqual([
      ["catalog-table", "ds-open-catalog-table"],
      ["rule-editor", "ds-open-rule-editor"],
      ["mapper", "ds-open-mapping"],
    ]);
    for (const page of DESIGN_SYSTEM_OLDER) expect(placeOf(page.id)).toBe("design-system");
    expect(placeView("catalog-table")).toBe("inventory");
    expect(placeView("rule-editor")).toBe("governance");
    returnToDesignSystem("rule-editor");
    expect(takeDesignSystemReturn()?.testId).toBe("ds-open-rule-editor");
    expect(takeDesignSystemReturn()).toBeNull();
  });
});
