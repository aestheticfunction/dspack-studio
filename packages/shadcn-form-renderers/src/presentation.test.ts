/**
 * C5b's rule (docs/repositioning/d1-publication/v4/C5.md, rule 2 as corrected): a control that enters a value is
 * operable only if that value is collected. These are the decisions the renders and the guard make from it.
 */
import { describe, expect, it } from "vitest";
import { changesValue, selectPresentation, shownValueWords, typesText, valueEntryPresentation, type ValueEntry } from "./presentation";

const key = (k: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, ...mods });

describe("presentation", () => {
  it("a Select is operable only when its value is bound to the surface's data model (the binder gives it a setter)", () => {
    expect(selectPresentation({ setValue: () => {} })).toBe("operable");
    // Unbound: a literal value, a default, or nothing. The choice would be kept by the render alone, and go nowhere.
    expect(selectPresentation({ value: "weekly" })).toBe("shown");
    expect(selectPresentation({ defaultValue: "weekly" })).toBe("shown");
    expect(selectPresentation({})).toBe("shown");
    expect(selectPresentation(null)).toBe("shown");
    expect(selectPresentation({ setValue: "not a function" })).toBe("shown");
  });

  it("Textarea, Checkbox, Switch and RadioGroup are always shown: shadcn/ui v3 binds none of their values, and collecting them is C5c", () => {
    expect(valueEntryPresentation()).toBe("shown");
  });

  it("keys that move focus, leave or belong to the browser pass a shown control; every other key would change it", () => {
    for (const k of ["Tab", "Escape", "Shift", "Control", "Alt", "Meta", "CapsLock"]) expect(changesValue(key(k)), k).toBe(false);
    expect(changesValue(key("c", { ctrlKey: true }))).toBe(false);
    expect(changesValue(key("r", { metaKey: true }))).toBe(false);
    for (const k of [" ", "Enter", "ArrowDown", "ArrowUp", "Home", "End", "PageDown", "w"]) expect(changesValue(key(k)), k).toBe(true);
  });

  it("in a read-only text field, typing is an attempt to change it; reading, moving and selecting are not", () => {
    for (const k of ["a", "Z", "1", " ", "Enter", "Backspace", "Delete"]) expect(typesText(key(k)), k).toBe(true);
    for (const k of ["ArrowLeft", "ArrowDown", "Home", "End", "Tab", "Shift", "PageDown"]) expect(typesText(key(k)), k).toBe(false);
    expect(typesText(key("a", { ctrlKey: true }))).toBe(false);
    expect(typesText(key("c", { metaKey: true }))).toBe(false);
    expect(typesText(key("a", { altKey: true }))).toBe(false);
  });

  it("names the kind of value that is not sent, never a value", () => {
    const words: Record<ValueEntry, string> = {
      Select: "what is chosen in it",
      RadioGroup: "what is chosen in it",
      Checkbox: "whether it is ticked",
      Switch: "whether it is on",
      Textarea: "what is typed in it",
    };
    for (const [c, w] of Object.entries(words)) expect(shownValueWords(c as ValueEntry)).toBe(w);
  });
});
