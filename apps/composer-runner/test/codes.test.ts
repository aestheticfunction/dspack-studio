/**
 * AC16: every code the page can be given has a sentence of its own in Composer's words, and a code Composer does not
 * know gets the generic sentence. The sets are the authority's and composer-core's own, read from their source, so a
 * code added there without a sentence fails here.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { REFUSAL_CODES } from "../../authority/src/refusals";
import { RUNNER_CODES } from "../src/server";
import * as codes from "../../composer/experimental/workspace/connected/codes";

const source = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const literals = (text: string) => [...text.matchAll(/"([a-z][a-z-]*)"/g)].map((m) => m[1]!);

/** composer-core's step codes, from the StepReadiness type. */
const STEP_CODES = (() => {
  const line = source("../../../packages/composer-core/src/discovery/index.ts").split("\n").find((l) => l.includes("| { ok: false; code:") && l.includes("StepCandidate"))!;
  return literals(line.slice(line.indexOf("code:"), line.indexOf("candidates")));
})();
/** The authority's readiness: why a task with its screens in place still cannot run, and the confirmation answer. */
const DISCOVERY = source("../../authority/src/agent/discovery.ts").split("\n");
const STOPPED = literals(DISCOVERY.find((l) => l.includes("const stopped ="))!).filter((c) => c !== "reviewed");
const CONFIRMATION = literals(DISCOVERY.find((l) => l.includes("const confirmation = !p"))!);

const sentenceOf = (code: string) => codes.refusalSentence(code, { name: "Hotel results", version: 5, next: 6, protocol: "0.9.1", roles: ["viewer", "author"] });

describe("AC16: codes and their sentences", () => {
  it("reads the closed sets it holds the sentences against", () => {
    expect(STEP_CODES).toEqual(["none", "ambiguous", "private-input-unsupported"]);
    expect(STOPPED).toEqual(["no-confirmation-contract", "forbidden", "authority-unavailable"]);
    expect(CONFIRMATION).toEqual(["unresolved", "reviewed", "missing"]);
    expect(REFUSAL_CODES.length).toBeGreaterThan(40);
  });

  it("the page's copy of the runner's codes is the runner's own", () => {
    expect([...codes.RUNNER_CODES]).toEqual([...RUNNER_CODES]);
  });

  it("every authority refusal code and every runner code has its own sentence, never the generic one", () => {
    for (const code of [...REFUSAL_CODES, ...RUNNER_CODES]) {
      expect([code, codes.knownRefusal(code)]).toEqual([code, true]);
      const s = sentenceOf(code);
      expect([code, s === codes.GENERIC || s.length < 20]).toEqual([code, false]);
      // Words, not the code: a hyphenated code never appears raw in its own sentence.
      expect([code, code.includes("-") && s.includes(code)]).toEqual([code, false]);
    }
    // No sentence for a code nobody returns.
    expect(Object.keys(codes.REFUSAL_SENTENCES).sort()).toEqual([...REFUSAL_CODES, ...RUNNER_CODES].sort());
  });

  it("every step, task and confirmation code has its own sentence", () => {
    for (const code of STEP_CODES) expect([code, codes.stepSentence(code, { title: "Choose a hotel", composition: "Hotel results", protocol: "1.0" })]).not.toEqual([code, codes.GENERIC]);
    expect(Object.keys(codes.STEP_SENTENCES).sort()).toEqual([...STEP_CODES].sort());
    for (const code of STOPPED) expect([code, codes.taskSentence(code, { name: "Hotel results", version: 4 })]).not.toEqual([code, codes.GENERIC]);
    expect(Object.keys(codes.TASK_SENTENCES).sort()).toEqual([...STOPPED].sort());
    for (const state of CONFIRMATION) expect([state, codes.confirmationSentence(state, { version: 4 })]).not.toEqual([state, codes.GENERIC]);
    expect(Object.keys(codes.CONFIRMATION_SENTENCES).sort()).toEqual([...CONFIRMATION].sort());
  });

  it("an unknown code gets the generic sentence, which names no cause and repeats nothing", () => {
    for (const unknown of ["made-up", "toString", "__proto__", "constructor", "hasOwnProperty", "", "forbidden "]) {
      expect(codes.refusalSentence(unknown)).toBe(codes.GENERIC);
      expect(codes.knownRefusal(unknown)).toBe(false);
      expect(codes.stepSentence(unknown, { title: "Choose a hotel", protocol: "0.9.1" })).toBe(codes.GENERIC);
      expect(codes.taskSentence(unknown)).toBe(codes.GENERIC);
      expect(codes.confirmationSentence(unknown)).toBe(codes.GENERIC);
    }
    expect(codes.GENERIC).not.toMatch(/made-up|because|role|key|network/i);
  });

  it("forbidden names the roles as last reported, and asserts no single cause", () => {
    expect(sentenceOf("forbidden")).toContain("viewer and author");
    expect(sentenceOf("forbidden")).toMatch(/can lag/);
    expect(codes.refusalSentence("forbidden", {})).toContain("none reported");
    // In one order, whatever order the authority reported them in.
    expect(codes.rolesText(["publisher", "author", "viewer"])).toBe("viewer, author and publisher");
  });
});
