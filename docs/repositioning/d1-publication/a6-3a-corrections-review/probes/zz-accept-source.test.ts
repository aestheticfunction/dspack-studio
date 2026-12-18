/**
 * A6.3a final acceptance review, probe W (untracked, review only): the Build source of a promotion entry is part of what
 * "the same entry" means. Two entries for one composition that differ only in their source are a conflict: neither is
 * chosen. (Mutant M33, which drops the source from the comparison, passes every other suite; this probe detects it.)
 */
import { describe, expect, it } from "vitest";
import { reconcilePromotions, samePromotion } from "./runtime";

type P = Parameters<typeof samePromotion>[0];
const entry = (source?: { surface: string; expansionDigest: string }): P => ({ composition: "x", block: "b", version: 1, reference: "b@1", ...(source ? { source: { ...source, intent: "i", call: {} } } : {}) }) as unknown as P;

describe("W · the Build source is part of an entry's identity", () => {
  it("entries equal in every field are the same; no conflict", () => {
    const a = entry({ surface: "build", expansionDigest: "d1" });
    expect(samePromotion(a, entry({ surface: "build", expansionDigest: "d1" }))).toBe(true);
    expect(reconcilePromotions([a], [entry({ surface: "build", expansionDigest: "d1" })]).conflicts).toEqual([]);
  });
  it.each([
    ["a different expansion digest", entry({ surface: "build", expansionDigest: "d1" }), entry({ surface: "build", expansionDigest: "d2" })],
    ["a different surface", entry({ surface: "build", expansionDigest: "d1" }), entry({ surface: "other", expansionDigest: "d1" })],
    ["a source on one side only", entry({ surface: "build", expansionDigest: "d1" }), entry()],
  ])("%s: not the same entry, and a conflict that neither side wins", (_n, a, b) => {
    expect(samePromotion(a, b)).toBe(false);
    expect(reconcilePromotions([a], [b]).conflicts).toEqual(["x"]);
  });
});
