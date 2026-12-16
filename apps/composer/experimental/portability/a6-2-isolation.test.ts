/**
 * A6.2 step 6 (F32, statically): A6.2 is not exposed. Nothing outside this directory imports it, and nothing
 * here imports a module that writes storage, evaluates approval or reaches the authority; the exporters write no
 * compositions. The built artifacts are compared separately (a6-2-evidence/isolation, with the same-directory
 * procedure A6.1 used), and app/project-portability.ts is compared with main's blob there.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildProjectExport } from "../../app/project-portability";
import { binding } from "./test-world";

const COMPOSER = fileURLToPath(new URL("../../", import.meta.url));
const HERE = fileURLToPath(new URL(".", import.meta.url));
const REPO = fileURLToPath(new URL("../../../../", import.meta.url));
const sourcesOf = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return ["node_modules", ".next", "out", "out-experimental", "out-local", "dist", "test-results", "playwright-report"].includes(entry) ? [] : sourcesOf(path);
    return /\.(ts|tsx|mjs|js|cjs)$/.test(entry) ? [path] : [];
  });

const MODULES = ["contract.ts", "env.ts", "hash.ts", "history.ts", "plan.ts", "save.ts", "validate.ts"];
const NAMES = /\b(planRestore|buildCompositionsSection|validateSection|historyForSave|portableHash|itemHash|itemManifest|receivingEnv|packagedReferences)\b|sha256:json-stringify\/1|previousBasesIncomplete|experimental\/portability|\.\/portability\b|\.\.\/portability\b/;

describe("A6.2 F32: nothing outside the new modules' tests reaches them", () => {
  it("the new directory holds exactly the declared modules, their tests, the test world and fixtures", () => {
    const own = readdirSync(HERE).filter((f) => statSync(join(HERE, f)).isFile());
    expect(own.filter((f) => !f.endsWith(".test.ts")).sort()).toEqual([...MODULES, "test-world.ts"].sort());
  });

  for (const [name, root] of [
    ["apps/composer (outside experimental/portability)", COMPOSER],
    ["packages", join(REPO, "packages")],
    ["apps/web", join(REPO, "apps/web")],
  ] as const) {
    it(`no source in ${name} imports or names them`, () => {
      const sources = sourcesOf(root).filter((f) => !f.startsWith(HERE));
      expect(sources.length).toBeGreaterThan(10);
      expect(sources.filter((f) => NAMES.test(readFileSync(f, "utf8"))).map((f) => relative(REPO, f))).toEqual([]);
    });
  }

  it("no module of the new directory imports the test world or a test", () => {
    for (const m of MODULES) expect(readFileSync(join(HERE, m), "utf8"), m).not.toMatch(/from "\.\/(test-world|[^"]+\.test)"/);
  });
});

describe("A6.2: what the new modules import (no storage writer, no loader in the saver, no authority anywhere)", () => {
  const importsOf = (m: string) => [...readFileSync(join(HERE, m), "utf8").matchAll(/^import\s+(type\s+)?\{([^}]*)\}\s+from\s+"([^"]+)";/gm)].map((x) => ({ typeOnly: !!x[1], names: x[2]!.split(",").map((n) => n.trim()).filter(Boolean), from: x[3]! }));
  const valueImports = (m: string) => importsOf(m).filter((i) => !i.typeOnly).flatMap((i) => i.names.filter((n) => !n.startsWith("type ")).map((n) => `${i.from}:${n}`));

  it("each module's value imports from outside the directory are exactly these", () => {
    const external = (m: string) => valueImports(m).filter((x) => !x.startsWith("./")).sort();
    expect(Object.fromEntries(MODULES.map((m) => [m, external(m)]))).toEqual({
      "contract.ts": [],
      "env.ts": ["../workspace/runtime:bindingFor", "../workspace/runtime:definitionIssues"],
      "hash.ts": [],
      "history.ts": [],
      "plan.ts": ["../../app/project-portability:parseProjectImport", "@dspack-studio/composer-core/compositions:compositionPins"],
      "save.ts": [],
      "validate.ts": ["@dspack-studio/composer-core/compositions:CONVERSION_DIGEST_FORM", "@dspack-studio/composer-core/compositions:parseCompositionsSidecar", "@dspack-studio/composer-core:exampleSourceProblems"],
    });
  });

  it("only env.ts reaches the workspace runtime (to open a definition under a packaged binding); the saver reaches no loader", () => {
    for (const m of MODULES.filter((x) => x !== "env.ts")) expect(importsOf(m).filter((i) => !i.typeOnly && i.from.includes("workspace")), m).toEqual([]);
  });

  it("the saver is given a reader: it imports nothing from storage but types", () => {
    expect(importsOf("save.ts").filter((i) => i.from.includes("storage")).every((i) => i.typeOnly)).toBe(true);
  });

  it("no module's code names checkVersion, the authority, withdrawal, approval writing or storage writes", () => {
    // Code only: a module's comments may say what it does not do.
    const code = (m: string) => readFileSync(join(HERE, m), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const m of MODULES) expect(code(m), m).not.toMatch(/checkVersion|recheck|approveVersion|withdraw|authority\/|openAuthority|writeRecord|setItem|localStorage|indexedDB|fetch\(/);
  });
});

describe("A6.2 F32: the exporters write no compositions until A6.3", () => {
  it("buildProjectExport, with flows and block provenance, writes no compositions key", () => {
    const b = binding("shadcn");
    const file = buildProjectExport({ name: "N", description: "D", vocab: { contract: b.contract as never, profile: b.profile as never, previewRegistry: "shadcn" }, exportedAt: "2026-12-16T00:00:00.000Z", flows: [{ id: "f", name: "F", steps: [] }] as never, blockProvenance: { x: {} } });
    expect(Object.keys(file)).not.toContain("compositions");
  });

  it("no exporter call site passes compositions", () => {
    const state = readFileSync(join(COMPOSER, "app/state.tsx"), "utf8");
    const calls = [...state.matchAll(/buildProjectExport\(([^\n]*)\)/g)].map((m) => m[1]!);
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) expect(c).not.toMatch(/compositions/);
  });
});
