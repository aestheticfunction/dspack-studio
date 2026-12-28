/**
 * PA-3: the words about a text field that cannot take typed input rest on what the two packaged design systems and the loader are today. If a design
 * system gains a field that typed input can be declared on, or the loader accepts another component, these fail and the words are to be read again.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { conversionWords, convertScreen, type ConversionScreen } from "@dspack-studio/composer-core/compositions";
import { paletteFor } from "./template-editing";
import { UNCOLLECTED, UNCOLLECTED_FIELD, takesTypedInput } from "./uncollected-field";

const contract = (name: string) => JSON.parse(readFileSync(new URL(`../../../../packages/contracts/${name}.dspack.json`, import.meta.url), "utf8")) as Record<string, any>;

describe("the text field a composition cannot take typed input from (PA-3)", () => {
  it("is shadcn/ui's; Astryx has a text-input, which can be declared", () => {
    expect(takesTypedInput(contract("shadcn-v3"))).toBe(false);
    expect(UNCOLLECTED_FIELD in contract("shadcn-v3").components).toBe(true);
    expect(takesTypedInput(contract("astryx"))).toBe(true);
    expect(UNCOLLECTED_FIELD in contract("astryx").components).toBe(false);
  });
  it("without a contract to read, nothing is claimed: the words are the ones for a field that can be declared", () => {
    expect(takesTypedInput(undefined)).toBe(true);
  });
  it("every sentence says that what is typed is not sent or not taken; none says a person cannot type", () => {
    for (const [place, words] of Object.entries(UNCOLLECTED)) {
      expect(words, place).toMatch(/not (collected or )?sent|cannot take typed input/);
      expect(words, place).not.toMatch(/can’t type|cannot type|saved|submitted|bound/);
    }
  });
  it("the insert list uses them for the one entry that places it", () => {
    const placing = paletteFor("shadcn").filter((e) => e.requires.includes(UNCOLLECTED_FIELD));
    expect(placing.map((e) => [e.component, e.hint])).toEqual([["shadcn-text-field", UNCOLLECTED.insert]]);
  });
  it("the reason is the one the report of a conversion gives for the same field", () => {
    const shadcn = contract("shadcn-v3");
    const kept = structuredClone((shadcn.examples as ConversionScreen[]).find((e) => e.id === "ex.delete-project-confirmation")!);
    const sends = [{ component: "Button", action: "cancel" }, { component: "AlertDialog", action: "delete_project_and_all_data" }];
    const made = convertScreen(kept, { contract: shadcn, taken: [], rules: { ok: true }, block: null, sends, wireframed: [], undrawn: [] });
    if (!made.made) throw new Error("the packaged screen is converted");
    const said = conversionWords(made.report).notSent.join(" ").toLowerCase();
    for (const words of [UNCOLLECTED.element, UNCOLLECTED.action, UNCOLLECTED.data, UNCOLLECTED.component]) expect(said).toContain(words.split(": ")[1]!.toLowerCase());
  });
});
