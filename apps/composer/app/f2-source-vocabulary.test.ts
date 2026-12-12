/**
 * F2: the source vocabulary is the contract's, held at the lint gate (docs/repositioning/d1-publication/f2/F2.md).
 *
 * The emitter holds a stated emphasis to the catalog's six values. A design that states the catalog's word for the
 * primary button (`primary`) where the contract's word is `default` would pass that check as itself. What refuses it
 * is the contract's own closed enum, at the lint gate every surface passes before anything is drawn or kept. This
 * test is that gate, on the confirm's `actionVariant` and on a Button's `variant`, with the pinned lint.
 */
import { describe, expect, it } from "vitest";
import contractJson from "../shadcn-v3-project/shadcn-ui.dspack.json";
import { lintOneSurface } from "./validation";

const contract = contractJson as unknown as Record<string, any>;
const example = (id: string) => structuredClone(contract.examples.find((e: any) => e.id === id).surface) as any;
const find = (n: any, component: string): any => (n.component === component ? n : (n.children ?? []).map((c: any) => find(c, component)).find(Boolean));
const errors = (surface: unknown) => lintOneSurface("s", surface, contract).filter((f) => f.severity === "error");

describe("F2: an emphasis outside the contract's vocabulary is refused at the lint gate", () => {
  it("the shipped delete confirmations pass, stating destructive", () => {
    for (const id of ["ex.delete-account-confirmation", "ex.delete-project-confirmation"]) {
      expect(find(example(id).root, "alert-dialog").props.actionVariant).toBe("destructive");
      expect(errors(example(id)), id).toEqual([]);
    }
  });

  it("each of the contract's six values passes on the confirm; omitting it passes too", () => {
    for (const value of ["default", "destructive", "outline", "secondary", "ghost", "link"]) {
      const surface = example("ex.delete-account-confirmation");
      find(surface.root, "alert-dialog").props.actionVariant = value;
      expect(errors(surface), value).toEqual([]);
    }
    const omitted = example("ex.delete-account-confirmation");
    delete find(omitted.root, "alert-dialog").props.actionVariant;
    expect(errors(omitted)).toEqual([]);
  });

  it("the catalog's word `primary`, an unknown word, and a binding are each refused on the confirm", () => {
    for (const value of ["primary", "fancy", { path: "/emphasis" }]) {
      const surface = example("ex.delete-account-confirmation");
      find(surface.root, "alert-dialog").props.actionVariant = value;
      const found = errors(surface);
      expect(found.length, JSON.stringify(value)).toBeGreaterThan(0);
      expect(found.map((f) => f.message).join(" "), JSON.stringify(value)).toContain("actionVariant");
    }
  });

  it("the same on a Button: `primary` and an unknown word are refused, as they were before F2", () => {
    for (const value of ["primary", "fancy"]) {
      const surface = example("ex.order-detail-summary");
      find(surface.root, "button").props.variant = value;
      expect(errors(surface).length, value).toBeGreaterThan(0);
    }
  });

  it("an emphasis stated on the action itself is refused: a sub-component carries no properties", () => {
    const surface = example("ex.delete-account-confirmation");
    find(surface.root, "alert-dialog-action").props = { variant: "destructive" };
    expect(errors(surface).length).toBeGreaterThan(0);
  });
});
