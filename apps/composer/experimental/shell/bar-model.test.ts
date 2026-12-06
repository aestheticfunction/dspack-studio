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

describe("the application bar's model (V1)", () => {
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

  it("keeps all eight destinations, in order, split into the screens and the design system's", () => {
    const m = barModel(base);
    if (m.context !== "project") throw new Error("not a project");
    expect(m.screens.map((d) => d.label)).toEqual(["Build", "Compositions", "Preview", "Surfaces", "Flows"]);
    expect(m.designSystem.map((d) => d.label)).toEqual(["Catalog", "Governance", "Checks"]);
    expect([...m.screens, ...m.designSystem].map((d) => d.id)).toEqual(NAV.map((d) => d.id));
  });

  it("adds Repository to the design system's group for an agent project, and nothing else", () => {
    const m = barModel({ ...base, agent: true, system: "Local repository" });
    if (m.context !== "project") throw new Error("not a project");
    expect(m.designSystem.map((d) => d.id)).toEqual(["inventory", "governance", "validate", "repository"]);
    expect(m.screens).toHaveLength(5);
  });

  it("says why Build is not ready, as the old navigation did", () => {
    const m = barModel({ ...base, agent: true, buildBlocked: "no repository connected" });
    if (m.context !== "project") throw new Error("not a project");
    expect(m.screens[0]).toEqual({ id: "build", label: "Build", disabled: true, title: "Not ready to build: no repository connected", ariaLabel: "Build — not ready: no repository connected" });
    expect(m.screens.slice(1).every((d) => !d.disabled)).toBe(true);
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

  it("treats a navigation with no divider as screens only", () => {
    const m = barModel({ ...base, nav: NAV.map(({ id, label }) => ({ id, label })) });
    if (m.context !== "project") throw new Error("not a project");
    expect(m.screens).toHaveLength(8);
    expect(m.designSystem).toEqual([]);
  });
});
