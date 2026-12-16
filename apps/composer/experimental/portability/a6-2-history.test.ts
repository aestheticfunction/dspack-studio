/**
 * A6.2, step 3 (F33, F21; A6.2-D6): release history over repeated saves and restores. Written to fail first.
 */
import { describe, expect, it } from "vitest";
import { HISTORY_LIMIT } from "./contract";
import { historyForSave, type History } from "./history";

const d = (x: string) => x.repeat(64).slice(0, 64);
const [A, B, C] = ["a", "b", "c"].map(d) as [string, string, string];
const letter = (digest: string) => digest[0]!.toUpperCase();

/** Saves at path[0]; each later hop restores the previous file and saves under the next build. */
function travel(path: string[]): Array<{ base: string; h: History }> {
  let file = { base: path[0]!, h: historyForSave(path[0]!, null) };
  const out = [file];
  for (const next of path.slice(1)) {
    file = { base: next, h: historyForSave(next, { file: file.base, previous: file.h.previousBases, incomplete: file.h.incomplete }) };
    out.push(file);
  }
  return out;
}
const show = (files: Array<{ base: string; h: History }>) => files.map((f) => `${letter(f.base)} [${f.h.previousBases.map(letter).join(",")}]${f.h.incomplete ? " incomplete" : ""}`);

describe("A6.2 F33: release history (the worked sequences of A6.2-D6)", () => {
  it("a project never restored has no history and no flag", () => {
    expect(historyForSave(A, null)).toEqual({ previousBases: [], incomplete: false });
  });

  it("A → B → C → A: each earlier saving digest once, in order of first appearance; returning to A adds A", () => {
    expect(show(travel([A, B, C, A]))).toEqual(["A []", "B [A]", "C [A,B]", "A [A,B,C]"]);
  });

  it("F21: A → A → A: a resave by the same packaged version adds nothing", () => {
    expect(show(travel([A, A, A]))).toEqual(["A []", "A []", "A []"]);
  });

  it("A → B → A → B → A: returning to an earlier digest manufactures no new occurrence", () => {
    expect(show(travel([A, B, A, B, A]))).toEqual(["A []", "B [A]", "A [A,B]", "B [A,B]", "A [A,B]"]);
  });

  it("the limit: eight entries; beyond it the first and the latest seven are kept, and the flag is set", () => {
    const eleven = Array.from({ length: 11 }, (_, i) => d(i.toString(16)));
    const files = travel(eleven);
    const hex = (f: { base: string; h: History }) => `${f.base[0]} [${f.h.previousBases.map((x) => x[0]).join(",")}]${f.h.incomplete ? " incomplete" : ""}`;
    expect(files.slice(-3).map(hex)).toEqual(["8 [0,1,2,3,4,5,6,7]", "9 [0,2,3,4,5,6,7,8] incomplete", "a [0,3,4,5,6,7,8,9] incomplete"]);
    expect(HISTORY_LIMIT).toBe(8);
    for (const f of files) expect(f.h.previousBases.length).toBeLessThanOrEqual(HISTORY_LIMIT);
    expect(files.every((f, i) => i === 0 || f.h.previousBases[0] === eleven[0])).toBe(true);
  });

  it("an unreadable restore record: no entries, and the flag; never a guess", () => {
    expect(historyForSave(C, "unreadable")).toEqual({ previousBases: [], incomplete: true });
  });

  it("the flag, once set, is carried by every later save, even when nothing else changes", () => {
    const first = historyForSave(B, { file: A, previous: [], incomplete: true });
    expect(first).toEqual({ previousBases: [A], incomplete: true });
    const again = historyForSave(B, { file: B, previous: first.previousBases, incomplete: first.incomplete });
    expect(again).toEqual({ previousBases: [A], incomplete: true });
  });

  it("repeats already in a restored history are collapsed; the saving digest may itself be an earlier entry", () => {
    expect(historyForSave(A, { file: B, previous: [A, C, A], incomplete: false })).toEqual({ previousBases: [A, C, B], incomplete: false });
  });

  it("does not change its input", () => {
    const previous = [A, B];
    const restored = Object.freeze({ file: C, previous: Object.freeze([...previous]), incomplete: false });
    historyForSave(A, restored);
    expect(restored.previous).toEqual(previous);
  });
});
