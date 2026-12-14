/**
 * Data fields a designer declares on a draft (A4, data-fields.ts): each supported type as the schema's own spec, the
 * schema's naming and uniqueness rules, example values checked by the validation every instance runs, what reads a field
 * in every state and scope, removal that never leaves a reference naming nothing, and repeating an element for each item
 * of a declared list. Every result is put through the real loader, the real expander and the governed pipeline.
 */
import { beforeAll, describe, expect, it } from "vitest";
import {
  dataFieldKind,
  dataFieldNameProblem,
  dataFieldSpec,
  dataFieldUses,
  dataReferences,
  declareDataField,
  introducedUnresolved,
  itemNameFor,
  listStanding,
  missingValueAt,
  optionalValueUses,
  removeDataField,
  repeatElement,
  repeatableLists,
  unresolvedReferences,
} from "./data-fields";
import { expandInstance, validateInstanceInput } from "./expand";
import type { Governor } from "./governance";
import { recheck } from "./host";
import { instantiate } from "./instantiate";
import { compositionIssues, loadCompositions } from "./load";
import type { CompositionDefinition } from "./schema";
import { compositions, contract, governorFor, sidecarJson } from "./spike/fixtures";
import { findInStructure, flattenStructure, structureOf } from "./structure";
import { locate, moveNode } from "./template";

let cs: Record<string, CompositionDefinition>;
let governors: Record<"0.9.1" | "1.0", Governor>;
beforeAll(async () => {
  cs = await compositions();
  governors = { "0.9.1": await governorFor(contract(), "0.9.1"), "1.0": await governorFor(contract(), "1.0") };
});

const draft = (id: string) => ({ ...structuredClone(cs[id]!), status: "draft" as const, version: 9 });
const loaderIssues = (c: CompositionDefinition) => compositionIssues(c, contract()).map((i) => `${i.path}: ${i.message}`);
/** The whole document path a stored draft takes: the sidecar parser (which reads the data specs) and the loader. */
async function loads(c: CompositionDefinition): Promise<string[]> {
  const loaded = await loadCompositions({ ...sidecarJson(), compositionsSidecar: "0.3", compositions: [c] }, { baseContract: contract() });
  return [...loaded.issues, ...loaded.disabled.map((d) => JSON.stringify(d))];
}

/** A plain draft with no data: a card of fixed text, three rows written one by one, a typed field and a button. */
const plain = (): CompositionDefinition =>
  ({
    id: "order-note",
    version: 1,
    status: "draft",
    name: "Order note",
    summary: "Shows an order and takes a note about it.",
    parameters: [],
    data: [],
    inputs: [{ name: "note", node: "note", kind: "text", maxLength: 120 }],
    actions: [{ name: "save_note", node: "save-note", states: ["form"], carries: ["note"] }],
    states: [
      {
        id: "form",
        purpose: "data-collection",
        guard: { always: true },
        template: {
          component: "card",
          children: [
            { component: "text", props: { type: "display-2" }, text: "Order 1042" },
            { component: "text", props: { type: "body" }, text: "Walnut desk: 2" },
            { component: "text", props: { type: "body" }, text: "Desk lamp: 1" },
            { component: "text", props: { type: "body" }, text: "Cable tray: 4" },
            { component: "text-input", id: "note", props: { label: "Note" } },
            { component: "button", id: "save-note", props: { label: "Save note", variant: "primary" } },
          ],
        },
      },
    ],
    scenarios: [
      { id: "first", title: "First", data: {}, expect: "ok" },
      { id: "second", title: "Second", data: {}, expect: "ok" },
    ],
  }) as unknown as CompositionDefinition;

const LINES = { name: "lines", kind: "list" as const, items: [{ name: "label", kind: "text" as const }, { name: "amount", kind: "number" as const }] };

describe("declaring a data field", () => {
  it("each supported type is written as the schema's own value spec, and the document parser and loader accept it", async () => {
    const c = plain();
    expect(declareDataField(c, { name: "customer", kind: "text", required: true }, "Ada Lovelace")).toEqual({ ok: true });
    expect(declareDataField(c, { name: "total", kind: "number", required: true, minimum: 0, maximum: 5000 }, 240)).toEqual({ ok: true });
    expect(declareDataField(c, { name: "express", kind: "boolean", required: true }, true)).toEqual({ ok: true });
    expect(declareDataField(c, LINES, [{ label: "Walnut desk", amount: 2 }])).toEqual({ ok: true });
    expect(c.data).toEqual([
      { name: "customer", type: "string", required: true, minLength: 1, maxLength: 80 },
      { name: "total", type: "integer", required: true, minimum: 0, maximum: 5000 },
      { name: "express", type: "boolean", required: true },
      {
        name: "lines",
        type: "array",
        required: true,
        maxItems: 20,
        items: { type: "object", props: [{ name: "label", type: "string", required: true, minLength: 1, maxLength: 80 }, { name: "amount", type: "integer", required: true, minimum: 0, maximum: 1000000 }] },
      },
    ]);
    expect(c.data.map((s) => dataFieldKind(s))).toEqual(["text", "number", "boolean", "list"]);
    expect(await loads(c)).toEqual([]);
    expect(loaderIssues(c)).toEqual([]);
    // The list is the shape the Sample's own list has: the same keys, in the same order.
    const sample = cs["hotel-results"]!.data.find((d) => d.name === "hotels")!;
    expect(Object.keys(c.data[3]!)).toEqual(Object.keys(sample));
    expect(Object.keys(c.data[3]!.items!.props![0]!)).toEqual(Object.keys(sample.items!.props![0]!));
    // Typed fields a person fills in and what actions send are untouched: data is a separate declaration.
    expect(c.inputs).toEqual(plain().inputs);
    expect(c.actions).toEqual(plain().actions);
  });

  it("the example value is written to every example in the same operation, and every example then fits the definition", () => {
    const c = draft("hotel-results");
    const before = c.scenarios.map((s) => structuredClone(s.data));
    expect(declareDataField(c, { name: "currency", kind: "text", required: true, maxLength: 3 }, "EUR")).toEqual({ ok: true });
    expect(c.scenarios.length).toBeGreaterThan(3);
    c.scenarios.forEach((s, i) => expect(s.data).toEqual({ ...before[i], currency: "EUR" }));
    for (const s of c.scenarios) expect(validateInstanceInput(c, {}, s.data as never)).toEqual([]);
    expect(loaderIssues(c)).toEqual([]);
  });

  it("a field every use must supply goes before the optional ones, as the schema requires; an optional one goes last", async () => {
    const c = draft("hotel-results");
    expect(c.data.map((d) => d.name)).toEqual(["destination", "nights", "hotels", "selection"]);
    expect(declareDataField(c, { name: "currency", kind: "text", required: true }, "EUR")).toEqual({ ok: true });
    expect(declareDataField(c, { name: "promo", kind: "text" })).toEqual({ ok: true });
    expect(c.data.map((d) => d.name)).toEqual(["destination", "nights", "hotels", "currency", "selection", "promo"]);
    expect(await loads(c)).toEqual([]);
  });

  it("an optional field may be declared without a value, and then no example changes", () => {
    const c = draft("hotel-results");
    const before = JSON.stringify(c.scenarios);
    expect(declareDataField(c, { name: "promo", kind: "text" })).toEqual({ ok: true });
    expect(JSON.stringify(c.scenarios)).toBe(before);
    expect(c.data.at(-1)).toEqual({ name: "promo", type: "string", minLength: 1, maxLength: 80 });
  });

  it("a name the schema refuses is refused, and the draft is unchanged", () => {
    const c = draft("hotel-results");
    const before = JSON.stringify(c);
    const refused = (name: string) => {
      const r = declareDataField(c, { name, kind: "text", required: true }, "x");
      expect(r.ok, name).toBe(false);
      expect(JSON.stringify(c), name).toBe(before);
      return r.ok ? "" : r.reason;
    };
    for (const name of ["", "Customer", "customer-name", "customer name", "1st", "total_due"]) expect(refused(name)).toContain("starts with a lowercase letter");
    for (const name of ["block", "version", "p", "constructor", "toString", "hasOwnProperty"]) expect(refused(name)).toContain("keeps for itself");
    expect(refused("destination")).toContain("already has a data field named “destination”");
    expect(refused("hotel")).toContain("a repeat here gives each of its items");
    const search = draft("hotel-search");
    expect(dataFieldNameProblem(search, "title")).toContain("already has a parameter named “title”");
    expect(dataFieldNameProblem(search, "customerName")).toBeNull();
  });

  it("a second declaration of the same name is refused", () => {
    const c = plain();
    expect(declareDataField(c, { name: "customer", kind: "text", required: true }, "Ada")).toEqual({ ok: true });
    const before = JSON.stringify(c);
    expect(declareDataField(c, { name: "customer", kind: "number", required: true }, 3)).toMatchObject({ ok: false, reason: expect.stringContaining("already has a data field named “customer”") });
    expect(JSON.stringify(c)).toBe(before);
  });

  it("an example value that does not fit is refused by the validation every instance runs, and the draft is unchanged", () => {
    const c = plain();
    const before = JSON.stringify(c);
    const cases: Array<[Parameters<typeof declareDataField>[1], unknown, string]> = [
      [{ name: "customer", kind: "text", required: true, maxLength: 5 }, "Ada Lovelace", "longer than 5"],
      [{ name: "customer", kind: "text", required: true }, "", "shorter than 1"],
      [{ name: "customer", kind: "text", required: true }, 12, "expected a string"],
      [{ name: "total", kind: "number", required: true, minimum: 1, maximum: 10 }, 11, "above 10"],
      [{ name: "total", kind: "number", required: true }, 1.5, "expected an integer"],
      [{ name: "total", kind: "number", required: true }, "12", "expected an integer"],
      [{ name: "express", kind: "boolean", required: true }, "yes", "expected a boolean"],
      [LINES, [{ label: "Walnut desk" }], "amount"],
      [LINES, [{ label: "", amount: 2 }], "shorter than 1"],
      [{ ...LINES, maxItems: 1 }, [{ label: "a", amount: 1 }, { label: "b", amount: 2 }], "more than 1"],
      [LINES, "none", "expected an array"],
    ];
    for (const [declaration, value, says] of cases) {
      const r = declareDataField(c, declaration, value);
      expect(r, says).toMatchObject({ ok: false, reason: expect.stringContaining(says) });
      expect(JSON.stringify(c), says).toBe(before);
    }
    // A field every use must supply is never given a made-up value: without one, it is refused.
    expect(declareDataField(c, { name: "customer", kind: "text", required: true })).toMatchObject({ ok: false, reason: expect.stringContaining("needs an example value") });
    expect(declareDataField(c, LINES)).toMatchObject({ ok: false, reason: expect.stringContaining("needs an example value") });
    expect(JSON.stringify(c)).toBe(before);
  });

  it("bounds the schema would refuse are refused before anything is written", () => {
    const c = plain();
    const before = JSON.stringify(c);
    expect(declareDataField(c, { name: "a", kind: "text", required: true, maxLength: 0 }, "x")).toMatchObject({ ok: false, reason: expect.stringContaining("longest length") });
    expect(declareDataField(c, { name: "a", kind: "number", required: true, minimum: 5, maximum: 1 }, 3)).toMatchObject({ ok: false, reason: expect.stringContaining("smallest value is larger") });
    expect(declareDataField(c, { name: "a", kind: "number", required: true, minimum: 0.5 }, 3)).toMatchObject({ ok: false, reason: expect.stringContaining("whole numbers") });
    expect(declareDataField(c, { name: "a", kind: "list", items: [] }, [])).toMatchObject({ ok: false, reason: expect.stringContaining("at least one field") });
    expect(declareDataField(c, { name: "a", kind: "list", items: [{ name: "label", kind: "text" }, { name: "label", kind: "number" }] }, [])).toMatchObject({ ok: false, reason: expect.stringContaining("two fields named “label”") });
    expect(declareDataField(c, { name: "a", kind: "list", items: [{ name: "Label", kind: "text" }] }, [])).toMatchObject({ ok: false, reason: expect.stringContaining("item field’s name") });
    expect(declareDataField(c, { name: "a", kind: "list", maxItems: 0, items: [{ name: "label", kind: "text" }] }, [])).toMatchObject({ ok: false, reason: expect.stringContaining("most items") });
    expect(declareDataField(c, { name: "a", kind: "enum" as never, required: true }, "x")).toMatchObject({ ok: false });
    expect(JSON.stringify(c)).toBe(before);
  });

  it("dataFieldSpec adds nothing to the value language: the Sample's own specs read back as the same kinds", () => {
    const results = cs["hotel-results"]!;
    expect(results.data.map((d) => [d.name, dataFieldKind(d)])).toEqual([["destination", "text"], ["nights", "number"], ["hotels", "list"], ["selection", null]]);
    // A list of plain strings is the value language's, but not a shape a designer declares here.
    expect(dataFieldKind(cs["hotel-search"]!.data[0]!)).toBeNull();
    expect(dataFieldSpec({ name: "nights", kind: "number", required: true, minimum: 1, maximum: 30 })).toEqual(results.data[1]);
    expect(dataFieldSpec({ name: "destination", kind: "text", required: true, maxLength: 80 })).toEqual(results.data[0]);
  });
});

describe("what reads a field", () => {
  it("finds every reference in every state: text, props, values nested in a prop, repeats, guards and what actions send", () => {
    const c = cs["hotel-results"]!;
    const at = (name: string) => dataFieldUses(c, name).map((r) => `${r.place.kind}:${"state" in r.place ? r.place.state : "action" in r.place ? r.place.action : ""}:${r.path}`);
    expect(at("destination").sort()).toEqual(["content:confirm:destination", "content:empty:destination", "content:ready:destination"]);
    expect(at("nights").sort()).toEqual(["content:confirm:nights", "content:ready:nights"]);
    // Only the confirm state shows the selection: a state that is not the first is still read.
    expect(at("selection").sort()).toEqual(["content:confirm:selection.name", "content:confirm:selection.name", "content:confirm:selection.total", "guard:confirm:selection", "payload:reserve:selection.id"]);
    expect(at("hotels").sort()).toEqual([
      "action-repeat:choose:hotel.name",
      "action-repeat:choose:hotels",
      "content:ready:hotel.area",
      "content:ready:hotel.name",
      "content:ready:hotel.name",
      "content:ready:hotel.price",
      "content:ready:hotel.rating",
      "guard:empty:hotels",
      "payload:choose:hotel.id",
      "repeat:ready:hotels",
    ]);
    // A reference through a repeat's item names the list it belongs to and the item's field.
    const price = dataFieldUses(c, "hotels").find((r) => r.path === "hotel.price")!;
    expect(price).toMatchObject({ field: "hotels", item: "price", resolved: true, place: { kind: "content", component: "metadata-list", slot: "items", state: "ready" } });
    // The element a reference is on has the key the Structure panel and the template operations use.
    const ready = c.states.find((s) => s.id === "ready")!;
    for (const r of dataReferences(c)) if (r.place.kind === "content" && r.place.state === "ready") expect(findInStructure(structureOf(ready), r.place.key), r.place.key).not.toBeNull();
    // A typed field named like a data field is another thing: "destination" the input is not a use of the data field.
    expect(c.inputs.some((i) => i.name === "destination")).toBe(true);
  });

  it("every reference of the packaged samples names something declared", () => {
    for (const c of Object.values(cs)) expect(unresolvedReferences(c), c.id).toEqual([]);
    // A parameter and a repeat over a list of plain strings resolve too.
    expect(dataFieldUses(cs["hotel-search"]!, "title").length).toBe(2);
    expect(dataFieldUses(cs["hotel-search"]!, "errors").map((r) => r.path).sort()).toEqual(["error", "errors", "errors"]);
  });

  it("a reference that names nothing declared is found, although the loader does not refuse it", () => {
    const c = plain();
    (c.states[0]!.template.children![1] as any).text = { $concat: ["For ", { $prop: "customer" }] };
    c.actions[0]!.payload = { order: { $prop: "orderId" } };
    c.states[0]!.guard = { present: "customer" };
    // The loader's own checks do not look at a template's references: this is why the editor reads them itself.
    expect(loaderIssues(c)).toEqual([]);
    expect(unresolvedReferences(c).map((r) => `${r.place.kind}:${r.path}`).sort()).toEqual(["content:customer", "guard:customer", "payload:orderId"]);
    expect(unresolvedReferences(c).every((r) => r.field === null)).toBe(true);
    // A path into a declared field that names no part of it does not resolve either.
    const results = draft("hotel-results");
    (results.states.find((s) => s.id === "empty")!.template.children![0] as any).text = { $prop: "selection.price" };
    expect(unresolvedReferences(results).map((r) => r.path)).toEqual(["selection.price"]);
    expect(unresolvedReferences(results)[0]!.field).toBe("selection");
  });

  it("an edit that leaves a new reference naming nothing is told apart from what the draft already had", () => {
    const before = plain();
    (before.states[0]!.template.children![1] as any).text = { $prop: "old" };
    const same = structuredClone(before);
    (same.states[0]!.template.children![0] as any).text = "Order 7";
    expect(introducedUnresolved(before, same)).toEqual([]);
    const worse = structuredClone(before);
    (worse.states[0]!.template.children![2] as any).text = { $prop: "old" };
    (worse.states[0]!.template.children![3] as any).text = { $prop: "other" };
    expect(introducedUnresolved(before, worse).map((r) => r.path)).toEqual(["old", "other"]);
    // Moving an element out of its repeat leaves its item's fields naming nothing.
    const results = draft("hotel-results");
    const moved = structuredClone(results);
    const ready = moved.states.find((s) => s.id === "ready")!;
    const card = flattenStructure(structureOf(ready)).find((n) => n.component === "metadata-list")!;
    expect(moveNode(moved, "ready", card.key, { key: "#new-search", position: "before" }).ok).toBe(true);
    expect(introducedUnresolved(results, moved).map((r) => r.path).sort()).toEqual(["hotel.area", "hotel.price", "hotel.rating"]);
  });
});

describe("removing a data field", () => {
  it("a field something still reads is refused with what reads it, in any state or scope, and nothing changes", () => {
    const c = draft("hotel-results");
    const before = JSON.stringify(c);
    for (const name of ["destination", "nights", "hotels", "selection"]) {
      const r = removeDataField(c, name);
      expect(r.ok, name).toBe(false);
      if (!r.ok) {
        expect(r.reason).toContain(`“${name}” is still used`);
        expect(r.uses.length, name).toBeGreaterThan(0);
        expect(r.uses.every((u) => u.field === name)).toBe(true);
      }
      expect(JSON.stringify(c), name).toBe(before);
    }
    // "selection" is read by the confirm state only (not the first state), by its guard and by an action's payload.
    const selection = removeDataField(c, "selection");
    expect(!selection.ok && selection.uses.map((u) => u.place.kind).sort()).toEqual(["content", "content", "content", "guard", "payload"]);
    // "hotels" is read through its repeat's item, inside a prop's own list of values.
    const hotels = removeDataField(c, "hotels");
    expect(!hotels.ok && hotels.uses.some((u) => u.path === "hotel.rating" && u.place.kind === "content")).toBe(true);
  });

  it("a field read only by an action's payload, only by a guard, or only by a condition is still in use", () => {
    const c = plain();
    expect(declareDataField(c, { name: "express", kind: "boolean", required: true }, true)).toEqual({ ok: true });
    const unused = structuredClone(c);
    c.actions[0]!.payload = { express: { $prop: "express" } };
    expect(removeDataField(c, "express")).toMatchObject({ ok: false, uses: [{ place: { kind: "payload", action: "save_note", entry: "express" } }] });
    const guarded = structuredClone(unused);
    guarded.states[0]!.guard = { all: [{ always: true }, { present: "express" }] };
    expect(removeDataField(guarded, "express")).toMatchObject({ ok: false, uses: [{ place: { kind: "guard", state: "form" } }] });
    const conditional = structuredClone(unused);
    conditional.states[0]!.template.children!.push({ $if: "express", children: [{ component: "text", props: { type: "body" }, text: "Express delivery" }] });
    expect(removeDataField(conditional, "express")).toMatchObject({ ok: false, uses: [{ place: { kind: "condition", state: "form" } }] });
    expect(removeDataField(unused, "express")).toEqual({ ok: true });
  });

  it("a field nothing reads is removed with its value in every example, and the result loads", async () => {
    const c = draft("hotel-results");
    const original = JSON.stringify(c);
    expect(declareDataField(c, { name: "currency", kind: "text", required: true }, "EUR")).toEqual({ ok: true });
    expect(c.scenarios.every((s) => s.data.currency === "EUR")).toBe(true);
    expect(removeDataField(c, "currency")).toEqual({ ok: true });
    // Declaring and removing leaves the draft exactly as it was: no value is left behind in any example.
    expect(JSON.stringify(c)).toBe(original);
    expect(await loads(c)).toEqual([]);
    expect(unresolvedReferences(c)).toEqual([]);
  });

  it("only a data field is removed here: a parameter and an unknown name are refused", () => {
    const c = draft("hotel-search");
    const before = JSON.stringify(c);
    expect(removeDataField(c, "title")).toMatchObject({ ok: false, reason: expect.stringContaining("is a parameter") });
    expect(removeDataField(c, "nothing")).toMatchObject({ ok: false, reason: expect.stringContaining("no data field named") });
    expect(JSON.stringify(c)).toBe(before);
  });
});

describe("repeating an element for each item of a list", () => {
  const withLines = () => {
    const c = plain();
    expect(declareDataField(c, LINES, [{ label: "Walnut desk", amount: 2 }])).toEqual({ ok: true });
    return c;
  };
  const rows = (c: CompositionDefinition, data: Record<string, unknown>) => {
    const x = expandInstance(c, { data, reference: { name: String(contract().name) } });
    if (!x.ok) throw new Error(`${x.stage}: ${x.reason}`);
    return ((x.surface.root.children ?? []) as Array<Record<string, unknown>>).map((n) => `${String(n.component)}:${String(n.text ?? (n.props as any)?.label ?? "")}`);
  };

  it("wraps the element, as it is, in the existing repeat; its item's fields come into scope; the rest of the design stays", async () => {
    const c = withLines();
    const row = structuredClone(c.states[0]!.template.children![1]);
    expect(repeatableLists(c).map((l) => l.name)).toEqual(["lines"]);
    expect(itemNameFor(c, "lines")).toBe("line");
    expect(listStanding(c, "lines")).toEqual({ repeated: false, unread: ["label", "amount"] });
    const r = repeatElement(c, "form", "form@1", "lines");
    expect(r).toEqual({ ok: true, key: "form@1.0", as: "line" });
    const children = c.states[0]!.template.children!;
    // The same repeat the Sample's own templates use, around the same element.
    expect(children[1]).toEqual({ $each: "lines", as: "line", children: [row] });
    expect(children.length).toBe(plain().states[0]!.template.children!.length);
    expect(locate(c.states[0]!, "form@1.0")!.node).toEqual(row);
    const node = findInStructure(structureOf(c.states[0]!), "form@1.0")!.at(-1)!;
    expect(node.within).toEqual([{ each: "lines", as: "line" }]);
    expect(loaderIssues(c)).toEqual([]);
    expect(await loads(c)).toEqual([]);
    expect(listStanding(c, "lines")).toEqual({ repeated: true, unread: ["label", "amount"] });

    // Bind the row's text to the item's fields, with the template language as it is.
    (locate(c.states[0]!, "form@1.0")!.node as any).text = { $concat: [{ $prop: "line.label" }, ": ", { $prop: "line.amount" }] };
    expect(unresolvedReferences(c)).toEqual([]);
    expect(listStanding(c, "lines")).toEqual({ repeated: true, unread: [] });
    // No item, one item and several: the row is drawn once for each, with its own values, and the fixed parts stay.
    const fixed = ["text:Desk lamp: 1", "text:Cable tray: 4", "text-input:Note", "button:Save note"];
    expect(rows(c, { lines: [] })).toEqual(["text:Order 1042", ...fixed]);
    expect(rows(c, { lines: [{ label: "Walnut desk", amount: 2 }] })).toEqual(["text:Order 1042", "text:Walnut desk: 2", ...fixed]);
    expect(rows(c, { lines: [{ label: "Walnut desk", amount: 2 }, { label: "Monitor arm", amount: 1 }, { label: "Footrest", amount: 3 }] })).toEqual([
      "text:Order 1042",
      "text:Walnut desk: 2",
      "text:Monitor arm: 1",
      "text:Footrest: 3",
      ...fixed,
    ]);
    // Data that does not fit the list is refused by the same validation, at the data stage.
    expect(expandInstance(c, { data: { lines: [{ label: "", amount: "two" }] }, reference: { name: String(contract().name) } })).toMatchObject({ ok: false, stage: "data" });
  });

  it("the repeated design passes the governed pipeline at both A2UI versions, with different lists", async () => {
    const c = withLines();
    expect(repeatElement(c, "form", "form@1", "lines").ok).toBe(true);
    (locate(c.states[0]!, "form@1.0")!.node as any).text = { $concat: [{ $prop: "line.label" }, ": ", { $prop: "line.amount" }] };
    for (const version of ["0.9.1", "1.0"] as const) {
      for (const lines of [[], [{ label: "Walnut desk", amount: 2 }], [{ label: "Walnut desk", amount: 2 }, { label: "Monitor arm", amount: 1 }, { label: "Footrest", amount: 3 }]]) {
        const r = await instantiate(governors[version], c, { surfaceId: `order-note-${version.replace(/\./g, "")}-${lines.length}`, data: { lines } });
        expect(r.ok, `${version} ${lines.length}: ${r.ok ? "" : r.reason}`).toBe(true);
        const drawn = JSON.stringify(r.ok ? r.instance.messages : null);
        for (const line of lines) expect(drawn).toContain(`${line.label}: ${line.amount}`);
        expect(drawn.includes("Walnut desk: 2")).toBe(lines.length > 0);
      }
      expect((await recheck(governors[version], c)).ok, version).toBe(true);
    }
  });

  it("is refused, with nothing changed, where a repeat's existing rules could not hold", () => {
    const c = withLines();
    expect(declareDataField(c, { name: "customer", kind: "text", required: true }, "Ada")).toEqual({ ok: true });
    const before = JSON.stringify(c);
    const refused = (key: string, list: string, says: string) => {
      expect(repeatElement(c, "form", key, list)).toMatchObject({ ok: false, reason: expect.stringContaining(says) });
      expect(JSON.stringify(c)).toBe(before);
    };
    refused("form@", "lines", "outermost element cannot be repeated");
    refused("form@1", "customer", "is not a list data field");
    refused("form@1", "nothing", "is not a list data field");
    refused("form@9", "lines", "not in this state");
    // A typed field holds one value; a declared action is not repeated here yet. Neither is rewritten.
    refused("#note", "lines", "holds the typed field “note”");
    // A4 review S1: said as "not supported here yet", with no way through that names a control Composer does not have.
    refused("#save-note", "lines", "this element is a button (“Save note”) with a declared action. Repeating elements with declared actions is not supported here yet");
    expect(repeatElement(c, "form", "#save-note", "lines")).not.toMatchObject({ reason: expect.stringMatching(/declaration first|declare the action again|remove that action/) });
    expect(repeatElement(c, "nowhere", "form@1", "lines")).toMatchObject({ ok: false, reason: expect.stringContaining("no “nowhere” state") });
    // Already inside a repeat, or holding one: a repeat does not go inside another.
    const results = draft("hotel-results");
    expect(declareDataField(results, { name: "tags", kind: "list", items: [{ name: "label", kind: "text" }] }, [])).toEqual({ ok: true });
    const snapshot = JSON.stringify(results);
    const ready = results.states.find((s) => s.id === "ready")!;
    const inner = flattenStructure(structureOf(ready)).find((n) => n.component === "metadata-list")!;
    expect(repeatElement(results, "ready", inner.key, "tags")).toMatchObject({ ok: false, reason: expect.stringContaining("already repeated for each item of “hotels”") });
    expect(repeatElement(results, "ready", "#results", "tags")).toMatchObject({ ok: false, reason: expect.stringContaining("already holds a repeat") });
    expect(JSON.stringify(results)).toBe(snapshot);
  });

  it("the item's name is never a declared name, and a list in use is not removed", () => {
    const c = withLines();
    expect(declareDataField(c, { name: "line", kind: "text", required: true }, "x")).toEqual({ ok: true });
    expect(itemNameFor(c, "lines")).toBe("linesItem");
    expect(itemNameFor(c, "queue")).toBe("queueItem");
    expect(itemNameFor(c, "address")).toBe("addressItem");
    expect(itemNameFor(c, "statuses")).toBe("status");
    expect(itemNameFor(c, "addresses")).toBe("address");
    expect(itemNameFor(c, "categories")).toBe("category");
    expect(itemNameFor(c, "notices")).toBe("notice");
    expect(itemNameFor(c, "status")).toBe("statusItem");
    expect(repeatElement(c, "form", "form@1", "lines")).toMatchObject({ ok: true, as: "linesItem" });
    expect(loaderIssues(c)).toEqual([]);
    expect(removeDataField(c, "lines")).toMatchObject({ ok: false, uses: [{ place: { kind: "repeat", state: "form" } }] });
  });
});

// ---- A4 review corrections (docs/repositioning/d1-publication/a4-review/REVIEW.md, sections 14 and 15) ---------------

/** Two rows, each a card holding a text, to be repeated for two different lists (the reviewer's probe 2, G.*). */
const twoRows = (): CompositionDefinition => {
  const c = plain();
  c.inputs = [];
  c.actions = [];
  c.states[0]!.template = {
    component: "card",
    children: [
      { component: "text", props: { type: "display-2" }, text: "Available slots" },
      { component: "card", id: "slot-a", children: [{ component: "text", props: { type: "body" }, text: "Monday" }] },
      { component: "card", id: "slot-b", children: [{ component: "text", props: { type: "body" }, text: "Tuesday" }] },
    ],
  } as never;
  return c;
};
const ONE_LABEL = (name: string) => ({ name, kind: "list" as const, items: [{ name: "label", kind: "text" as const }] });

describe("A4 review S1: an element with a declared action is not repeated, and the refusal names no control that is not there", () => {
  it("an element that holds a button with a declared action, or is one, is refused in words that promise nothing", () => {
    const c = plain();
    expect(declareDataField(c, LINES, [{ label: "Walnut desk", amount: 2 }])).toEqual({ ok: true });
    // The button inside a row card: the row is refused, and the action, its button and the draft are as they were.
    const row = { component: "card", id: "row", children: [{ component: "text", text: "Walnut desk: 2" }, c.states[0]!.template.children!.pop()] };
    c.states[0]!.template.children!.push(row as never);
    const before = JSON.stringify(c);
    expect(repeatElement(c, "form", "#row", "lines")).toEqual({ ok: false, reason: "this element contains a button (“Save note”) with a declared action. Repeating elements with declared actions is not supported here yet" });
    expect(repeatElement(c, "form", "#save-note", "lines")).toEqual({ ok: false, reason: "this element is a button (“Save note”) with a declared action. Repeating elements with declared actions is not supported here yet" });
    expect(JSON.stringify(c)).toBe(before);
    // An element with nothing declared in it is still repeated.
    expect(repeatElement(c, "form", "form@1", "lines")).toMatchObject({ ok: true });
  });
});

describe("A4 review O1: a new repeat's item name is never one already in use", () => {
  it("lists named “slot” and “slotItems” get different item names, so a moved reference is not silently re-pointed at the other list", () => {
    const c = twoRows();
    expect(declareDataField(c, ONE_LABEL("slot"), [{ label: "from-slot" }])).toEqual({ ok: true });
    expect(declareDataField(c, ONE_LABEL("slotItems"), [{ label: "from-slotItems" }])).toEqual({ ok: true });
    expect(repeatElement(c, "form", "#slot-a", "slot")).toMatchObject({ ok: true, as: "slotItem" });
    expect(repeatElement(c, "form", "#slot-b", "slotItems")).toMatchObject({ ok: true, as: "slotItemsItem" });
    expect(loaderIssues(c)).toEqual([]);
    // Monday shows each slot's label; moved into the other list's repeat, its reference would read that list's item.
    const monday = flattenStructure(structureOf(c.states[0]!)).find((n) => n.text === "Monday")!;
    (locate(c.states[0]!, monday.key)!.node as any).text = { $prop: "slotItem.label" };
    const before = structuredClone(c);
    const tuesday = flattenStructure(structureOf(c.states[0]!)).find((n) => n.text === "Tuesday")!;
    expect(moveNode(c, "form", monday.key, { key: tuesday.key, position: "after" })).toMatchObject({ ok: true });
    // The editor's own guard (the workspace refuses an edit that leaves a new reference naming nothing) sees it.
    expect(introducedUnresolved(before, c).map((r) => r.path)).toEqual(["slotItem.label"]);
  });

  it("a new repeat beside an existing one never takes the item name that repeat already gives; the existing one is untouched", () => {
    const c = twoRows();
    // An inherited repeat whose item name is the singular of a list declared later.
    c.data.push({ name: "results", type: "array", required: true, maxItems: 20, items: { type: "object", props: [{ name: "label", type: "string", required: true, minLength: 1, maxLength: 80 }] } } as never);
    const inherited = { $each: "results", as: "room", children: [{ component: "text", text: { $prop: "room.label" } }] };
    c.states[0]!.template.children!.push(inherited as never);
    c.scenarios.forEach((s) => (s.data = { results: [] }));
    expect(declareDataField(c, ONE_LABEL("rooms"), [{ label: "Double" }])).toEqual({ ok: true });
    expect(itemNameFor(c, "rooms")).toBe("roomsItem");
    const untouched = JSON.stringify(c.states[0]!.template.children![3]);
    expect(repeatElement(c, "form", "#slot-a", "rooms")).toMatchObject({ ok: true, as: "roomsItem" });
    expect(JSON.stringify(c.states[0]!.template.children![3])).toBe(untouched);
    expect(unresolvedReferences(c)).toEqual([]);
    expect(loaderIssues(c)).toEqual([]);
  });

  it("the item name of a repeated action, of a value's own list, of a declared field and of a parameter are all taken", () => {
    const c = twoRows();
    // A repeated action's item name (the Sample's "choose" names its items "hotel").
    const results = draft("hotel-results");
    expect(results.actions.find((a) => a.repeat)?.repeat?.as).toBe("hotel");
    const noLoop = structuredClone(results);
    noLoop.states.forEach((s) => (s.template = { component: "card", children: [] } as never));
    expect(itemNameFor(noLoop, "hotels")).toBe("hotelsItem");
    // A value's own list ($map) names its item too.
    c.states[0]!.template.children!.push({ component: "metadata-list", props: { items: { $map: "results", as: "plan", value: { label: { $prop: "plan.label" } } } } } as never);
    expect(itemNameFor(c, "plans")).toBe("plansItem");
    // A declared field and a parameter, as before.
    expect(declareDataField(c, { name: "notice", kind: "text", required: true }, "x")).toEqual({ ok: true });
    expect(itemNameFor(c, "notices")).toBe("noticesItem");
    c.parameters.push({ name: "badge", type: "string" } as never);
    expect(itemNameFor(c, "badges")).toBe("badgesItem");
  });

  it("with several names taken, the next free one is chosen, the same every time", () => {
    const c = twoRows();
    c.data.push(
      ...(["slot", "slotsItem", "slotsItem2"].map((name) => ({ name, type: "string", minLength: 1, maxLength: 80 })) as never[]),
      { name: "results", type: "array", required: true, maxItems: 20, items: { type: "object", props: [{ name: "label", type: "string", required: true, minLength: 1, maxLength: 80 }] } } as never,
    );
    c.states[0]!.template.children!.push({ $each: "results", as: "slotsItem3", children: [{ component: "text", text: "x" }] } as never);
    expect(itemNameFor(c, "slots")).toBe("slotsItem4");
    expect(itemNameFor(c, "slots")).toBe("slotsItem4");
    expect(itemNameFor(structuredClone(c), "slots")).toBe("slotsItem4");
  });
});

describe("A4 review S2: a value a text needs that a use may leave out", () => {
  const optional = () => {
    const c = plain();
    expect(declareDataField(c, { name: "customer", kind: "text", required: true }, "Ada")).toEqual({ ok: true });
    expect(declareDataField(c, { name: "subtitle", kind: "text" })).toEqual({ ok: true });
    expect(declareDataField(c, { name: "seats", kind: "number" })).toEqual({ ok: true });
    const t = c.states[0]!.template.children! as any[];
    t[0].text = { $concat: ["For ", { $prop: "customer" }] };
    t[1].text = { $concat: ["Welcome ", { $prop: "subtitle" }] };
    t[2].text = { $concat: [{ $prop: "seats" }] };
    t[3].text = { $prop: "subtitle" };
    t[5].props.label = { $concat: ["Save ", { $prop: "subtitle", default: "note" }] };
    return c;
  };

  it("an optional field joined with other text, or an optional number shown alone, is found with the element, the slot and the field", async () => {
    const c = optional();
    expect(loaderIssues(c)).toEqual([]);
    expect(await loads(c)).toEqual([]);
    expect(optionalValueUses(c)).toEqual([
      { state: "form", key: "form@1", component: "text", slot: "text", path: "subtitle", field: "subtitle", use: "joined" },
      { state: "form", key: "form@2", component: "text", slot: "text", path: "seats", field: "seats", use: "alone" },
      // Shown alone, it is left out (what the part needs then is the design system's own rule): found, said apart.
      { state: "form", key: "form@3", component: "text", slot: "text", path: "subtitle", field: "subtitle", use: "bare" },
    ]);
    // The runtime refuses exactly the first two without a value, and draws the rest: nothing about it is changed.
    const ref = { name: String(contract().name) };
    expect(expandInstance(c, { data: { customer: "Ada", seats: 3 }, reference: ref })).toEqual({ ok: false, stage: "expand", reason: "template.children.1.text.$concat.1: a $concat part evaluated to nothing" });
    expect(expandInstance(c, { data: { customer: "Ada", subtitle: "back" }, reference: ref })).toEqual({ ok: false, stage: "expand", reason: "template.children.2.text.$concat.0: a $concat part evaluated to nothing" });
    expect(expandInstance(c, { data: { customer: "Ada", subtitle: "back", seats: 3 }, reference: ref })).toMatchObject({ ok: true });
  });

  it("a fallback, a field every use gives, a state that requires it, or a condition that tests it: nothing is found", async () => {
    const c = optional();
    const t = c.states[0]!.template.children! as any[];
    t[2].text = { $concat: [{ $prop: "seats", default: 0 }] };
    t[3].text = "Fixed";
    t[1].text = { $concat: ["Welcome ", { $prop: "subtitle", default: "back" }] };
    expect(optionalValueUses(c)).toEqual([]);
    // A state shown only when the field is there, as the Sample's confirm state is.
    const first = structuredClone(c.states[0]!);
    (first.template.children![1] as any).text = { $concat: ["Welcome ", { $prop: "subtitle" }] };
    (first.template.children![2] as any).text = { $concat: [{ $prop: "seats" }, " seats"] };
    c.states.unshift({ ...first, id: "with-both", guard: { all: [{ present: "subtitle" }, { present: "seats" }] } });
    expect(optionalValueUses(c)).toEqual([]);
    // Inside a condition that tests it (a path, or an equality with a literal), but not in its else.
    const cond = structuredClone(c.states[1]!);
    cond.id = "conditional";
    cond.guard = { always: true };
    cond.template.children!.push({ $if: "subtitle", children: [{ component: "text", text: { $concat: ["Also ", { $prop: "subtitle" }] } }], else: [{ component: "text", text: { $concat: ["Else ", { $prop: "subtitle" }] } }] } as never);
    cond.template.children!.push({ $if: { $eq: [{ $prop: "seats" }, 2] }, children: [{ component: "text", text: { $concat: [{ $prop: "seats" }, " left"] } }] } as never);
    c.states.push(cond);
    expect(optionalValueUses(c)).toEqual([{ state: "conditional", key: "conditional@6.else.0", component: "text", slot: "text", path: "subtitle", field: "subtitle", use: "joined" }]);
    expect(loaderIssues(c)).toEqual([]);
  });

  it("an item's optional field inside a repeat is found with its list and item; the item itself is always there", () => {
    const c = twoRows();
    c.data.push({ name: "rooms", type: "array", required: true, maxItems: 5, items: { type: "object", props: [{ name: "label", type: "string", required: true, minLength: 1, maxLength: 80 }, { name: "note", type: "string", maxLength: 80 }] } } as never);
    c.states[0]!.template.children!.push({ $each: "rooms", as: "room", children: [{ component: "text", text: { $concat: [{ $prop: "room.label" }, " ", { $prop: "room.note" }] } }] } as never);
    expect(loaderIssues(c)).toEqual([]);
    expect(optionalValueUses(c)).toEqual([{ state: "form", key: "form@3.0", component: "text", slot: "text", path: "room.note", field: "rooms", item: "note", use: "joined" }]);
    const failed = expandInstance(c, { data: { rooms: [{ label: "Double", note: "quiet" }, { label: "Single" }] }, reference: { name: String(contract().name) } });
    expect(failed).toEqual({ ok: false, stage: "expand", reason: "template.children.3.children.0.text.$concat.2: a $concat part evaluated to nothing" });
    expect(missingValueAt(c, "form", "template.children.3.children.0.text.$concat.2")).toEqual(optionalValueUses(c)[0]);
  });

  it("the Sample joins optional fields only where its state requires them: nothing is found", () => {
    for (const c of Object.values(cs)) expect(optionalValueUses(c), c.id).toEqual([]);
    // hotel-results' optional "selection" is shown, joined, only in the state its guard requires it for.
    expect(cs["hotel-results"]!.states.find((s) => s.id === "confirm")!.guard).toEqual({ present: "selection" });
  });

  it("the expander's refusal is traced back to the element, the slot and the field it needed; a path to nothing declared says so", () => {
    const c = optional();
    const [joined, alone] = optionalValueUses(c);
    expect(missingValueAt(c, "form", "template.children.1.text.$concat.1")).toEqual(joined);
    expect(missingValueAt(c, "form", "template.children.2.text.$concat.0")).toEqual(alone);
    // A prop's text, and a reference to nothing declared (dangling): traced, with no field.
    (c.states[0]!.template.children![5] as any).props.label = { $concat: ["Save for ", { $prop: "ghost" }] };
    expect(missingValueAt(c, "form", "template.children.5.props.label.$concat.1")).toEqual({ state: "form", key: "#save-note", component: "button", id: "save-note", slot: "label", path: "ghost", field: null, use: "joined" });
    // Anything else is not this refusal.
    expect(missingValueAt(c, "form", "template.children.1.text")).toBeNull();
    expect(missingValueAt(c, "form", "template.children.9.text.$concat.0")).toBeNull();
    expect(missingValueAt(c, "nowhere", "template.children.1.text.$concat.1")).toBeNull();
  });
});
