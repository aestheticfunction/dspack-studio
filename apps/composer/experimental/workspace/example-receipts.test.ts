/**
 * CSA-3 (docs/repositioning/d1-publication/functional/CONFIRMATION-RECEIPTS.md): what a removed example needs before it may return, and what is
 * said of it (CONFIRMATION-SAFETY.md, section 7: the id is in use all the same; its state was removed or renamed; a data field is gone). With
 * confirm/receipts.ts's putBack, as the examples' editor uses the two: whole, or not at all.
 */
import type { CompositionDefinition, Scenario } from "@dspack-studio/composer-core/compositions";
import { describe, expect, it } from "vitest";
import { putBack, take, arrange, type Receipt } from "../confirm/receipts";
import { cannotReturn, exampleReceipts, receiptsOwner, valuesWithoutField } from "./example-receipts";

const example = (id: string, more: Partial<Scenario> = {}): Scenario => ({ id, title: `Example ${id}`, data: { destination: "Lisbon" }, expect: "ok", ...more }) as Scenario;
const draft = (scenarios: Scenario[], states = ["ready", "empty"], data = ["destination"]) =>
  ({ scenarios, states: states.map((id) => ({ id })), data: data.map((name) => ({ name, type: "string" })) }) as unknown as CompositionDefinition;
/** Remove one, as the editor does: the receipt, and the list without it. */
function removed(d: CompositionDefinition, id: string): Receipt<Scenario> {
  const shown = arrange(d.scenarios.map((s) => s.id), []);
  const at = d.scenarios.findIndex((s) => s.id === id);
  const r = take<Scenario>(shown, at, structuredClone(d.scenarios[at]!))!;
  d.scenarios.splice(at, 1);
  return r;
}
/** Put it back, as the editor does: refused with a reason, or the whole list. */
function returned(d: CompositionDefinition, r: Receipt<Scenario>): string | null {
  const why = cannotReturn(d, r.item!);
  const next = why ? null : putBack(d.scenarios, (s) => s.id, r);
  if (!next) return why ?? "not put back";
  d.scenarios = next;
  return null;
}

describe("an example may return (section 7)", () => {
  it("with nothing changed: it may, and the list is exactly as before", () => {
    const d = draft([example("a"), example("b", { state: "empty", expect: "refused", refusedBy: "rule.one" } as Partial<Scenario>), example("c")]);
    const before = JSON.stringify(d);
    const r = removed(d, "b");
    expect(d.scenarios.map((s) => s.id)).toEqual(["a", "c"]);
    expect(returned(d, r)).toBeNull();
    expect(JSON.stringify(d), "id, title, data, state, expected result and refusing rule, where it was").toBe(before);
  });

  it("the id is in use all the same: refused, saying so; nothing is overwritten, renamed or moved", () => {
    const d = draft([example("a"), example("b"), example("c")]);
    const r = removed(d, "b");
    d.scenarios.push(example("b", { title: "Another one with that id" }));
    const before = JSON.stringify(d);
    const why = returned(d, r);
    expect(why).toMatch(/^Not put back: another example now uses its id, “b”\./);
    expect(why).toContain("Nothing was changed or overwritten");
    expect(JSON.stringify(d)).toBe(before);
    // With that example gone, it returns.
    d.scenarios.pop();
    expect(returned(d, r)).toBeNull();
    expect(d.scenarios.map((s) => s.id)).toEqual(["a", "b", "c"]);
    expect(d.scenarios[1]!.title).toBe("Example b");
  });

  it("its state was removed: refused, naming the state; with the state again, it returns as it was", () => {
    const d = draft([example("a"), example("b", { state: "empty" } as Partial<Scenario>)]);
    const r = removed(d, "b");
    d.states = d.states.filter((s) => s.id !== "empty");
    const before = JSON.stringify(d);
    const why = returned(d, r);
    expect(why).toMatch(/^Not put back: it is shown in the state “empty”, and this draft no longer has a state of that name\./);
    expect(JSON.stringify(d), "nothing changed").toBe(before);
    (d.states as Array<{ id: string }>).push({ id: "empty" });
    expect(returned(d, r)).toBeNull();
    expect(d.scenarios[1]).toEqual(example("b", { state: "empty" } as Partial<Scenario>));
  });

  it("its state was renamed: refused the same way; it is not given the new name", () => {
    const d = draft([example("a"), example("b", { state: "empty" } as Partial<Scenario>)]);
    const r = removed(d, "b");
    d.states = d.states.map((s) => (s.id === "empty" ? { ...s, id: "nothing-found" } : s));
    expect(returned(d, r)).toContain("“empty”");
    expect(r.item!.state, "what is kept is not adapted").toBe("empty");
  });

  it("an example chosen by its data has no state to miss", () => {
    const d = draft([example("a"), example("b")]);
    const r = removed(d, "b");
    d.states = [];
    expect(cannotReturn(d, r.item!)).toBeNull();
  });

  it("a data field it gives a value for is gone: it may return, unchanged, and which value has no field is known", () => {
    const d = draft([example("a"), example("b", { data: { destination: "Porto", roomNote: "Quiet side" } })], ["ready"], ["destination", "roomNote"]);
    const r = removed(d, "b");
    d.data = d.data.filter((f) => (f as { name: string }).name !== "roomNote");
    expect(valuesWithoutField(d, r.item!)).toEqual(["roomNote"]);
    expect(cannotReturn(d, r.item!)).toBeNull();
    expect(returned(d, r)).toBeNull();
    expect(d.scenarios[1]!.data, "with its value").toEqual({ destination: "Porto", roomNote: "Quiet side" });
    expect(valuesWithoutField(draft([example("a")]), example("a"))).toEqual([]);
  });
});

describe("whose the receipts are (section 7: how long)", () => {
  it("one draft of one composition of one project: another version, composition or project has none, and the first has none again after", () => {
    const mine = receiptsOwner("project:p1", "hotel-results", 5);
    exampleReceipts.show(mine);
    const d = draft([example("a"), example("b")]);
    exampleReceipts.change(mine, (h) => [...h, { ...removed(d, "b"), name: "Example b", pressed: null }]);
    expect(exampleReceipts.of(mine)).toHaveLength(1);
    for (const other of [receiptsOwner("project:p1", "hotel-results", 6), receiptsOwner("project:p1", "hotel-search", 5), receiptsOwner("project:p2", "hotel-results", 5), receiptsOwner("sample", "hotel-results", 5)]) {
      exampleReceipts.show(mine);
      exampleReceipts.change(mine, () => [{ ...removed(draft([example("a"), example("b")]), "b"), name: "Example b", pressed: null }]);
      expect(exampleReceipts.of(other), "another's are not this one's").toEqual([]);
      exampleReceipts.show(other);
      expect(exampleReceipts.of(mine), `after ${other} was shown`).toEqual([]);
    }
    // No draft is shown (it was approved or discarded): none.
    exampleReceipts.show(mine);
    exampleReceipts.change(mine, () => [{ ...removed(draft([example("a"), example("b")]), "b"), name: "Example b", pressed: null }]);
    exampleReceipts.show(null);
    expect(exampleReceipts.of(mine)).toEqual([]);
    // Another project is opened while the Library is not on screen.
    exampleReceipts.show(mine);
    exampleReceipts.change(mine, () => [{ ...removed(draft([example("a"), example("b")]), "b"), name: "Example b", pressed: null }]);
    exampleReceipts.within("project:p1");
    expect(exampleReceipts.of(mine), "the same project: kept").toHaveLength(1);
    exampleReceipts.within("project:p10");
    expect(exampleReceipts.of(mine), "another project, whose id begins the same: gone").toEqual([]);
  });
});
