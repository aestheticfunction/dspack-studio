import { describe, expect, it } from "vitest";
import { savedScenarioEntry } from "./scenario-entry";

/**
 * A1, test 3 (SP-6): the older Surfaces editor rebuilds an entry from its form when it saves. It keeps the edited entry's
 * `x-source` exactly as it was, so renaming or describing a copy does not lose where it came from. A new surface,
 * including one started with "copy to project" from a reference row, is the designer's own and gets none.
 */
const surface = { dspackSurface: "0.1", system: "shadcn/ui", intent: "structured-input", root: { component: "card" } };
const record = { kind: "example-copy", example: { id: "ex.expense-report-form", name: "Expense report form" }, system: { name: "shadcn/ui", version: "3.2.0" } };
const original = { id: "ex.chat-1", intent: "structured-input", name: "Expense report form 2", prompt: "a form", surface, "x-source": record };
const meta = { intent: "structured-input", name: "Travel claim", prompt: "a form", description: "What a travel claim asks for." };

describe("A1, test 3: the older editor's save", () => {
  it("keeps the edited entry's source record exactly, with the new name and description", () => {
    const entry = savedScenarioEntry({ id: "ex.chat-1", meta, surface, original });
    expect(entry).toEqual({ id: "ex.chat-1", intent: "structured-input", name: "Travel claim", prompt: "a form", description: "What a travel claim asks for.", surface, "x-source": record });
    expect(entry["x-source"]).not.toBe(record);
  });

  it("keeps it when the entry's id is changed in the form too: it is the same entry", () => {
    expect(savedScenarioEntry({ id: "ex.travel-claim", meta, surface, original })["x-source"]).toEqual(record);
  });

  it("keeps a record it cannot read verbatim rather than rewriting or dropping it", () => {
    const odd = { ...original, "x-source": { kind: "example-copy", note: "edited by hand" } };
    expect(savedScenarioEntry({ id: "ex.chat-1", meta, surface, original: odd })["x-source"]).toEqual({ kind: "example-copy", note: "edited by hand" });
  });

  it("gives a new surface, and a copy started from a reference row, no source record", () => {
    expect("x-source" in savedScenarioEntry({ id: "ex.new", meta, surface, original: null })).toBe(false);
    expect("x-source" in savedScenarioEntry({ id: "ex.new", meta, surface, original: undefined })).toBe(false);
  });

  it("builds the fields it always built, in the same order, and leaves out empty ones", () => {
    const entry = savedScenarioEntry({ id: "ex.new", meta: { intent: "structured-input", name: "", prompt: "", description: "" }, surface, original: null });
    expect(Object.keys(entry)).toEqual(["id", "intent", "surface"]);
  });
});
