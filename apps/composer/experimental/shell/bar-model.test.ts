import { describe, expect, it } from "vitest";
import { barModel, KEPT_EXAMPLE, KEPT_HERE, type BarInput } from "./bar-model";

/** The shell's destinations in the experimental build, in its order, with the divider where the design system's begin. */
const NAV: BarInput["nav"] = [
  { id: "build", label: "Build" },
  { id: "compositions", label: "Compositions" },
  { id: "preview", label: "Preview" },
  { id: "surfaces", label: "Surfaces" },
  { id: "flows", label: "Flows" },
  { id: "inventory", label: "Catalog", divider: true },
  { id: "governance", label: "Governance" },
  { id: "validate", label: "Checks" },
];
const base: BarInput = { view: "build", project: { name: "Northwind Benefits Enrollment — Employee Self-Service" }, example: false, system: "shadcn/ui", agent: false, nav: NAV };

describe("the application bar's model (V1, V4)", () => {
  it("has three contexts: no project, a project, and the Sample", () => {
    expect(barModel({ ...base, view: "projects", project: null }).context).toBe("projects");
    expect(barModel({ ...base, view: "settings", project: null }).context).toBe("projects");
    expect(barModel(base).context).toBe("project");
    // A project stays the context on Projects and Settings while it is open, as the old header kept its chip there.
    expect(barModel({ ...base, view: "projects" }).context).toBe("project");
    expect(barModel({ ...base, view: "settings" }).context).toBe("project");
    // The Sample is its own context, whether or not a project is open behind it.
    expect(barModel({ ...base, view: "library" })).toEqual({ context: "sample" });
    expect(barModel({ ...base, view: "library", project: null })).toEqual({ context: "sample" });
  });

  it("has three places in a project, Build, Compositions and Design system, each reaching every view it holds (V4)", () => {
    const m = barModel(base);
    if (m.context !== "project") throw new Error("not a project");
    expect(m.places.map((d) => [d.id, d.label, d.to])).toEqual([
      ["build", "Build", "build"],
      ["compositions", "Compositions", "compositions"],
      ["design-system", "Design system", "inventory"],
    ]);
  });

  it("makes the place that holds the view current, whichever of its views is open", () => {
    const current = (view: string) => {
      const m = barModel({ ...base, view });
      if (m.context !== "project") throw new Error("not a project");
      return m.places.filter((d) => d.current).map((d) => d.id);
    };
    for (const view of ["build", "surfaces", "preview", "flows"]) expect(current(view)).toEqual(["build"]);
    expect(current("compositions")).toEqual(["compositions"]);
    for (const view of ["inventory", "component", "mapper", "governance", "validate", "repository"]) expect(current(view)).toEqual(["design-system"]);
    // Projects and Settings are utilities: no place is current there.
    expect(current("projects")).toEqual([]);
    expect(current("settings")).toEqual([]);
  });

  it("keeps three places for an agent project: Repository is one of Design system's views", () => {
    const m = barModel({ ...base, agent: true, system: "Local repository" });
    if (m.context !== "project") throw new Error("not a project");
    expect(m.places.map((d) => d.id)).toEqual(["build", "compositions", "design-system"]);
  });

  it("never disables Build: its Surfaces and Preview stay reachable, and Create says why it cannot build yet", () => {
    const m = barModel({ ...base, agent: true, buildBlocked: "no repository connected" });
    if (m.context !== "project") throw new Error("not a project");
    expect(m.places.every((d) => !d.disabled)).toBe(true);
  });

  it("leaves Compositions out when the shell has no such destination", () => {
    const m = barModel({ ...base, nav: NAV.filter((d) => d.id !== "compositions") });
    if (m.context !== "project") throw new Error("not a project");
    expect(m.places.map((d) => d.id)).toEqual(["build", "design-system"]);
  });

  it("says where the work is kept on the chip: this device for a project, nothing kept for an example", () => {
    const own = barModel(base);
    const example = barModel({ ...base, example: true });
    if (own.context !== "project" || example.context !== "project") throw new Error("not a project");
    expect(own.kept).toEqual({ scope: "project", text: KEPT_HERE });
    expect(own.exportable).toBe(true);
    expect(example.kept).toEqual({ scope: "example", text: KEPT_EXAMPLE });
    expect(example.exportable).toBe(false);
  });

  it("puts the full name in the chip and its tooltip, with the description when there is one", () => {
    const plain = barModel(base);
    const described = barModel({ ...base, project: { name: "Leave", description: "Requests and approvals" } });
    const same = barModel({ ...base, project: { name: "Leave", description: " Leave " } });
    if (plain.context !== "project" || described.context !== "project" || same.context !== "project") throw new Error("not a project");
    expect(plain.name).toBe("Northwind Benefits Enrollment — Employee Self-Service");
    expect(plain.title).toBe(plain.name);
    expect(described.title).toBe("Leave — Requests and approvals");
    expect(same.title).toBe("Leave");
  });
});
