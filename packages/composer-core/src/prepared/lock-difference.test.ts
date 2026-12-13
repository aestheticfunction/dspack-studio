/**
 * The gate preparation's refusal says WHAT differs (F2-T3's bounded diagnostic correction).
 *
 * `prepare-gates` refuses when the lock it rebuilds is not the committed one. Its message named two artifact digests,
 * "the artifact built from these inputs (A) is not the one the lock names (B)". When only the toolchain pin had moved
 * (dspack-emit 0.9.0 to 0.10.0, an unchanged Astryx artifact) A and B were the same digest, so the message said a
 * thing was not itself. The refusal is right; the sentence was wrong. Enforcement is not changed here: the scripts
 * still compare the whole lock and still exit 1.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as build from "./build";

const lockDifferences = (build as unknown as { lockDifferences: (committed: unknown, built: unknown) => string[] }).lockDifferences;
const lock = () => JSON.parse(readFileSync(new URL("../../../../apps/authority/prepared-gates.lock.json", import.meta.url), "utf8")) as Record<string, any>;
const script = (rel: string) => readFileSync(new URL(`../../../../${rel}`, import.meta.url), "utf8");

describe("lockDifferences", () => {
  it("a toolchain pin that moved with an unchanged artifact names the pin, both values, and never the same digest twice", () => {
    const committed = lock();
    committed.inputs.toolchain.emit = "0.9.0";
    const built = lock();
    const lines = lockDifferences(committed, built);
    expect(lines).toEqual(['inputs.toolchain.emit: the lock says "0.9.0", these inputs give "0.10.0"']);
    expect(lines.join("\n")).not.toContain(built.artifactSha256);
  });

  it("a changed artifact names both digests, and every part that changed", () => {
    const committed = lock();
    const built = lock();
    built.artifactSha256 = "a".repeat(64);
    built.parts.gates = "b".repeat(64);
    expect(lockDifferences(committed, built)).toEqual([
      `artifactSha256: the lock says "${committed.artifactSha256}", these inputs give "${"a".repeat(64)}"`,
      `parts.gates: the lock says "${committed.parts.gates}", these inputs give "${"b".repeat(64)}"`,
    ]);
  });

  it("a field only one side has is named, with what is missing", () => {
    const committed = lock();
    delete committed.compiler.generator;
    const built = lock();
    built.inputs.versions = ["0.9.1"];
    expect(lockDifferences(committed, built)).toEqual([
      'inputs.versions.1: the lock says "1.0", these inputs give nothing',
      'compiler.generator: the lock says nothing, these inputs give "ajv/dist/standalone"',
    ]);
  });

  it("identical locks differ in nothing, whatever their key order", () => {
    const committed = lock();
    const reordered = Object.fromEntries(Object.entries(lock()).reverse());
    expect(lockDifferences(committed, reordered)).toEqual([]);
  });
});

describe("both gate preparations use it, and still refuse", () => {
  for (const rel of ["apps/authority/scripts/prepare-gates.mjs", "packages/worker-runtime/scripts/prepare-gates.mjs"]) {
    it(rel, () => {
      const source = script(rel);
      expect(source).toContain("lockDifferences(committed, lock)");
      // The misleading sentence is gone.
      expect(source).not.toContain("is not the one the lock names");
      // Enforcement is what it was: the whole lock compared, and exit 1.
      expect(source).toContain("JSON.stringify(committed) !== JSON.stringify(lock)");
      expect(source.match(/process\.exit\(1\)/g)?.length).toBe(2);
    });
  }
});
