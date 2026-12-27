/**
 * The recovery contract's position rule and what a receipt keeps (CSA-3; CONFIRMATION-SAFETY.md, section 7). Lists of keys only.
 */
import { describe, expect, it } from "vitest";
import { arrange, heldKeys, holder, placeOf, putBack, take, type Receipt } from "./receipts";

type Item = { id: string; words?: string };
const list = (ids: string) => ids.split("").map((id): Item => ({ id }));
const ids = (items: readonly Item[]) => items.map((i) => i.id).join("");
const keyOf = (i: Item) => i.id;

/** Remove `id` from `live` as the page does: a receipt taken from what is shown, the item copied whole. */
function removed(live: Item[], held: Receipt<Item>[], id: string): [Item[], Receipt<Item>[]] {
  const shown = arrange(live.map(keyOf), held);
  const at = shown.findIndex((s) => !s.receipt && s.key === id);
  const r = take<Item>(shown, at, structuredClone(live.find((i) => i.id === id)!))!;
  return [live.filter((i) => i.id !== id), [...held, r]];
}
function back(live: Item[], held: Receipt<Item>[], id: string): [Item[], Receipt<Item>[]] {
  const r = held.find((h) => h.key === id)!;
  return [putBack(live, keyOf, r)!, held.filter((h) => h !== r)];
}
/** Every order of `xs`. */
const orders = <T,>(xs: T[]): T[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => orders([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest])));

describe("where an item returns", () => {
  it("directly after the nearest item that came before it and is still there", () => {
    expect(placeOf(["a", "c", "d"], { before: ["a"], after: ["c", "d"] })).toBe(1);
    expect(placeOf(["c", "a", "d"], { before: ["a"], after: ["c", "d"] }), "wherever that neighbour now is").toBe(2);
    expect(placeOf(["c", "d"], { before: ["b", "a"], after: [] }), "none before it is there: not this rule").toBe(2);
  });
  it("if none is, directly before the nearest that came after it", () => {
    expect(placeOf(["x", "c", "d"], { before: ["a"], after: ["c", "d"] })).toBe(1);
    expect(placeOf(["x", "d", "y"], { before: ["a"], after: ["c", "d"] }), "the nearest later one is passed over when it is gone").toBe(1);
  });
  it("if none is, at the end", () => {
    expect(placeOf(["x", "y"], { before: ["a"], after: ["c"] })).toBe(2);
    expect(placeOf([], { before: [], after: [] })).toBe(0);
  });
  it("with no change since, that is exactly its old place: every single removal of a list of five", () => {
    for (const id of "abcde") {
      const [live, held] = removed(list("abcde"), [], id);
      expect(ids(live)).toBe("abcde".replace(id, ""));
      expect(ids(back(live, held, id)[0])).toBe("abcde");
    }
  });
});

describe("several receipts, put back in any order", () => {
  it("every set of removals from a list of five, taken in every order and put back in every order, gives the list as it was", () => {
    let cases = 0;
    const all = "abcde".split("");
    for (let mask = 1; mask < 1 << all.length; mask++) {
      const gone = all.filter((_, i) => mask & (1 << i));
      if (gone.length > 4) continue;
      for (const taking of orders(gone))
        for (const returning of orders(gone)) {
          let [live, held]: [Item[], Receipt<Item>[]] = [list("abcde"), []];
          for (const id of taking) [live, held] = removed(live, held, id);
          expect(ids(live)).toBe(all.filter((x) => !gone.includes(x)).join(""));
          // What is shown while they stand is the list as it was: each receipt where its item stood.
          expect(arrange(live.map(keyOf), held).map((s) => s.key).join("")).toBe("abcde");
          for (const id of returning) [live, held] = back(live, held, id);
          expect(ids(live), `removed ${taking.join("")}, put back ${returning.join("")}`).toBe("abcde");
          expect(held).toHaveLength(0);
          cases++;
        }
    }
    expect(cases).toBeGreaterThan(1500);
  });
  it("the whole list removed, and put back in every order", () => {
    for (const returning of orders("abcd".split(""))) {
      let [live, held]: [Item[], Receipt<Item>[]] = [list("abcd"), []];
      for (const id of "cadb") [live, held] = removed(live, held, id);
      expect(live).toHaveLength(0);
      for (const id of returning) [live, held] = back(live, held, id);
      expect(ids(live), returning.join("")).toBe("abcd");
    }
  });
  it("two neighbours return in their first order, whichever is put back first", () => {
    for (const taking of ["bc", "cb"])
      for (const returning of ["bc", "cb"]) {
        let [live, held]: [Item[], Receipt<Item>[]] = [list("abcd"), []];
        for (const id of taking) [live, held] = removed(live, held, id);
        for (const id of returning) [live, held] = back(live, held, id);
        expect(ids(live), `${taking} then ${returning}`).toBe("abcd");
      }
  });
  it("an item put back and removed again has a new receipt, and the others still find it", () => {
    let [live, held]: [Item[], Receipt<Item>[]] = [list("abcd"), []];
    [live, held] = removed(live, held, "b");
    [live, held] = removed(live, held, "c");
    [live, held] = back(live, held, "b");
    [live, held] = removed(live, held, "b");
    expect(held.map((h) => h.key)).toEqual(["c", "b"]);
    expect(new Set(held.map((h) => h.n)).size).toBe(2);
    [live, held] = back(live, held, "c");
    expect(ids(live)).toBe("acd");
    [live, held] = back(live, held, "b");
    expect(ids(live)).toBe("abcd");
  });
});

describe("if something changed in between", () => {
  it("another item was edited: the edit is untouched, and the item returns as it was", () => {
    let [live, held]: [Item[], Receipt<Item>[]] = [[{ id: "a", words: "one" }, { id: "b", words: "two" }, { id: "c", words: "three" }], []];
    [live, held] = removed(live, held, "b");
    live = live.map((i) => (i.id === "a" ? { ...i, words: "edited" } : i));
    [live] = back(live, held, "b");
    expect(live).toEqual([{ id: "a", words: "edited" }, { id: "b", words: "two" }, { id: "c", words: "three" }]);
  });
  it("the item kept is a copy: changing the list's own afterwards does not change it", () => {
    const first: Item = { id: "b", words: "two" };
    const shown = arrange(["a", "b"], []);
    const r = take<Item>(shown, 1, structuredClone(first))!;
    first.words = "changed";
    expect(r.item).toEqual({ id: "b", words: "two" });
  });
  it("another item was removed for good: the rule passes over it", () => {
    let [live, held]: [Item[], Receipt<Item>[]] = [list("abcd"), []];
    [live, held] = removed(live, held, "c");
    live = live.filter((i) => i.id !== "b");
    expect(ids(back(live, held, "c")[0])).toBe("acd");
    live = live.filter((i) => i.id !== "a");
    expect(ids(back(live, held, "c")[0]), "none before it is left: before the nearest after it").toBe("cd");
    expect(ids(back([], held, "c")[0]), "nothing is left: at the end").toBe("c");
  });
  it("the list was reordered: the new order stands, and the item follows its nearest earlier neighbour", () => {
    let [live, held]: [Item[], Receipt<Item>[]] = [list("abcd"), []];
    [live, held] = removed(live, held, "b");
    live = list("dca");
    expect(ids(back(live, held, "b")[0])).toBe("dcab");
    live = list("adc");
    expect(ids(back(live, held, "b")[0])).toBe("abdc");
  });
  it("an item was added: it stays, and no other item is moved", () => {
    let [live, held]: [Item[], Receipt<Item>[]] = [list("abc"), []];
    [live, held] = removed(live, held, "b");
    live = [live[0]!, { id: "n" }, live[1]!, { id: "m" }];
    expect(ids(back(live, held, "b")[0])).toBe("abncm");
  });
  it("an id held by a receipt counts as taken", () => {
    let [live, held]: [Item[], Receipt<Item>[]] = [list("abc"), []];
    [live, held] = removed(live, held, "b");
    expect([...live.map(keyOf), ...heldKeys(held)].sort()).toEqual(["a", "b", "c"]);
  });
  it("the id is in use all the same: refused, and nothing is overwritten or renamed", () => {
    let [live, held]: [Item[], Receipt<Item>[]] = [list("abc"), []];
    [live, held] = removed(live, held, "b");
    live = [...live, { id: "b", words: "another" }];
    const before = structuredClone(live);
    expect(putBack(live, keyOf, held[0]!)).toBeNull();
    expect(live).toEqual(before);
    // The receipt still stands, apart from the item that uses its key.
    const shown = arrange(live.map(keyOf), held);
    expect(shown.map((s) => `${s.key}${s.receipt ? "*" : ""}`)).toEqual(["a", "b*", "c", "b"]);
  });
  it("a removal that is not applied yet has nothing to put back", () => {
    const r = take<Item>(arrange(["a", "b"], []), 1, null)!;
    expect(putBack(list("a"), keyOf, r)).toBeNull();
  });
  it("a receipt is taken of an item, never of a receipt, and never of a place that is not there", () => {
    const [live, held] = removed(list("abc"), [], "b");
    const shown = arrange(live.map(keyOf), held);
    expect(take(shown, 1, { id: "b" })).toBeNull();
    expect(take(shown, 9, { id: "z" })).toBeNull();
  });
});

describe("one list's receipts, for one owner at a time", () => {
  const one = (key: string): Receipt<Item> => ({ n: 1, key, item: { id: key }, before: [], after: [] });
  it("another owner, or none, and they are gone; coming back does not bring them back", () => {
    const h = holder<Receipt<Item>>();
    let told = 0;
    h.subscribe(() => told++);
    h.show("project:1|a@2");
    h.change("project:1|a@2", (held) => [...held, one("x")]);
    expect(h.of("project:1|a@2").map((r) => r.key)).toEqual(["x"]);
    expect(h.of("project:1|a@3"), "another version sees none").toEqual([]);
    h.show("project:1|a@2");
    expect(h.of("project:1|a@2"), "shown again, unchanged").toHaveLength(1);
    h.show("project:1|a@3");
    expect(h.of("project:1|a@2")).toEqual([]);
    h.show("project:1|a@2");
    expect(h.of("project:1|a@2"), "left and returned to: gone").toEqual([]);
    h.change("project:1|a@2", (held) => [...held, one("y")]);
    h.show(null);
    h.show("project:1|a@2");
    expect(h.of("project:1|a@2"), "no draft was shown in between (approved, discarded): gone").toEqual([]);
    expect(told).toBe(4);
  });
  it("another project is opened: what a draft of the last one held is gone; the same project again keeps it", () => {
    const h = holder<Receipt<Item>>();
    h.show("project:1|a@2");
    h.change("project:1|a@2", (held) => [...held, one("x")]);
    h.within("project:1");
    expect(h.of("project:1|a@2"), "the same project").toHaveLength(1);
    h.within("project:12");
    expect(h.of("project:1|a@2"), "a project whose id only starts the same is another").toEqual([]);
    h.show("project:1|a@2");
    expect(h.of("project:1|a@2")).toEqual([]);
    h.within("project:2");
    h.within("project:1");
    h.change("project:1|a@2", (held) => [...held, one("y")]);
    expect(h.of("project:1|a@2"), "none is held for a list that is not shown").toEqual([]);
  });
  it("a change for a list that is not the one shown is not kept", () => {
    const h = holder<Receipt<Item>>();
    h.show("project:1|a@2");
    h.change("project:2|a@2", (held) => [...held, one("x")]);
    expect(h.of("project:2|a@2")).toEqual([]);
    expect(h.of("project:1|a@2")).toEqual([]);
  });
});
