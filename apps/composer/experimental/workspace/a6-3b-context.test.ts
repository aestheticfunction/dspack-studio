/**
 * A6.3b step 3: a restored project is bound to the packaged design system its compositions were made with
 * (A6.3-ARCHITECTURE.md 9.2 step 12; RD-12). The project list's source for such a project is
 * `{ kind: "imported", compositions: { reference } }`; any other imported project stays unbound, exactly as before.
 * Written before the implementation (failing first).
 */
import { describe, expect, it } from "vitest";
import { projectContext } from "./context";

const project = (source: Record<string, unknown>) => ({ id: "p1", name: "Pilot", source: source as { kind: string } });

describe("A6.3b: an imported project carrying the binding member is bound to its reference", () => {
  for (const reference of ["astryx", "shadcn"] as const) {
    it(`imported, compositions made with ${reference}: bound`, () => {
      expect(projectContext(project({ kind: "imported", compositions: { reference } }))).toEqual({ ok: true, context: { kind: "project", id: "p1", name: "Pilot", referenceId: reference } });
    });
  }

  it("an Example session of such a project is still not kept", () => {
    expect(projectContext(project({ kind: "imported", compositions: { reference: "shadcn" } }), { example: true })).toEqual({ ok: false, reason: "example" });
  });

  it("an unsafe id is still refused first", () => {
    expect(projectContext({ ...project({ kind: "imported", compositions: { reference: "shadcn" } }), id: "../x" })).toEqual({ ok: false, reason: "id" });
  });
});

describe("A6.3b negative controls: nothing else becomes bound", () => {
  const unbound: Array<[string, Record<string, unknown>]> = [
    ["an ordinary import (no binding member)", { kind: "imported" }],
    ["a reference the build does not package", { kind: "imported", compositions: { reference: "material" } }],
    ["a binding member that is not an object", { kind: "imported", compositions: "shadcn" }],
    ["a binding member that is null", { kind: "imported", compositions: null }],
    ["a binding member that is a list", { kind: "imported", compositions: ["shadcn"] }],
    ["a binding member with no reference", { kind: "imported", compositions: {} }],
    ["an inherited reference", { kind: "imported", compositions: Object.create({ reference: "shadcn" }) }],
    ["a repository project", { kind: "agent", path: "/x", compositions: { reference: "shadcn" } }],
    ["a reference project's own field is not read from the binding member", { kind: "reference", referenceId: "other", compositions: { reference: "shadcn" } }],
  ];
  for (const [what, source] of unbound) it(what, () => expect(projectContext(project(source))).toEqual({ ok: false, reason: "source" }));

  it("reference projects are unchanged", () => {
    expect(projectContext(project({ kind: "reference", referenceId: "astryx" }))).toEqual({ ok: true, context: { kind: "project", id: "p1", name: "Pilot", referenceId: "astryx" } });
  });
});
