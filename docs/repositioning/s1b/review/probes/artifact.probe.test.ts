/**
 * Independent review probes for the build-time gate preparation (untracked; not part of the PR).
 * Question: can changing only the artifact, or its contents, get unverified code or weakened validators accepted?
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import { loadPreparedGates, partsOf, sha } from "@dspack-studio/composer-core/prepared";
import { createGovernor } from "@dspack-studio/composer-core/compositions";
import contractDoc from "@dspack-studio/contracts/astryx.dspack.json";
import profileDoc from "@dspack-studio/contracts/astryx.profile.json";
import lock from "../prepared-gates.lock.json";
import { TOOLCHAIN } from "../src/engine";

type Json = Record<string, any>;
const ROOT = new URL("..", import.meta.url).pathname;
const text = readFileSync(join(ROOT, "generated/prepared-gates.json"), "utf8");
const fresh = (): Json => JSON.parse(text);
const toolchain = { ...TOOLCHAIN, preparedGates: (lock as Json).artifactSha256 };
const opts = { contract: contractDoc as Json, profileJson: profileDoc as Json, toolchain };
const load = (artifact: unknown, l: unknown = lock, o = opts) => loadPreparedGates(artifact, l, o as never);

describe("A: integrity of the artifact against the committed lock", () => {
  it("control: the built artifact loads, and its bytes hash to what the lock names", async () => {
    expect(await sha(text)).toBe((lock as Json).artifactSha256);
    await expect(load(fresh())).resolves.toBeTruthy();
  });

  const tampers: Array<[string, (a: Json) => void]> = [
    ["validator code weakened (first validator returns true)", (a) => (a.validators.source = a.validators.source.replace(/function validate\d+\(data[^)]*\)\{/, (m: string) => `${m}return true;`))],
    ["validator code with a side effect appended", (a) => (a.validators.source = a.validators.source.replace('"use strict";', '"use strict";globalThis.__probe_pwned = (globalThis.__probe_pwned || 0) + 1;'))],
    ["one whitespace byte added to the code", (a) => (a.validators.source += " ")],
    ["a component's export remapped to another component's validator", (a) => {
      const e = a.validators.exports["0.9.1"];
      const [k1, k2] = Object.keys(e);
      e[k1!] = e[k2!];
    }],
    ["a component dropped from the admitted list", (a) => a.gates.admitted["1.0"].pop()],
    ["a fabricated compile error (validator skipped)", (a) => (a.gates.compileErrors["0.9.1"][Object.keys(a.catalogs["0.9.1"].components)[0]!] = "x")],
    ["catalog gate failures removed/added", (a) => a.gates.catalogFailures.push({ gate: "A1", version: "1.0", message: "x" })],
    ["a catalog schema loosened", (a) => {
      const c = a.catalogs["0.9.1"].components;
      delete c[Object.keys(c)[0]!].required;
      c[Object.keys(c)[0]!].additionalProperties = true;
    }],
    ["a companion schema altered", (a) => (a.companions["1.0"][0].title = "x")],
    ["a version removed", (a) => a.versions.pop()],
    ["an extra top-level part", (a) => (a.extra = 1)],
    ["key order changed", (a) => {
      const g = a.gates;
      delete a.gates;
      a.gates = { compileErrors: g.compileErrors, admitted: g.admitted, catalogFailures: g.catalogFailures };
    }],
    ["an own __proto__ key (as JSON.parse makes it) in compileErrors", (a) => (a.gates.compileErrors = JSON.parse(`{"0.9.1":{"__proto__":{"Button":"x"}},"1.0":{}}`))],
  ];
  for (const [name, change] of tampers) {
    it(`refuses: ${name}`, async () => {
      const a = fresh();
      const before = JSON.stringify(a);
      change(a);
      expect(JSON.stringify(a)).not.toBe(before);
      (globalThis as Json).__probe_pwned = 0;
      await expect(load(a)).rejects.toThrow(/prepared gates refused/);
      // Verification comes before evaluation: the altered code never ran.
      expect((globalThis as Json).__probe_pwned).toBe(0);
    });
  }

  it("refuses a correct artifact presented with other inputs: contract, profile, toolchain, or a toolchain that does not name it", async () => {
    const a = fresh();
    await expect(load(a, lock, { ...opts, contract: { ...(contractDoc as Json), name: "other" } })).rejects.toThrow(/another contract/);
    await expect(load(a, lock, { ...opts, profileJson: { ...(profileDoc as Json), catalogDescription: "other" } })).rejects.toThrow(/another profile/);
    await expect(load(a, lock, { ...opts, toolchain: { ...toolchain, lint: "0.5.1" } })).rejects.toThrow(/another toolchain/);
    await expect(load(a, lock, { ...opts, toolchain: { ...toolchain, preparedGates: "0".repeat(64) } })).rejects.toThrow(/does not name/);
    await expect(load(a, lock, { ...opts, toolchain: { ...TOOLCHAIN } as never })).rejects.toThrow(/does not name/);
  });

  it("a loaded preparation is refused by a governor with any other contract, profile, toolchain or versions; no compile fallback", async () => {
    const gates = await load(fresh());
    const lint = () => ({ violations: [] }) as never;
    const base = { contract: contractDoc as Json, profileJson: profileDoc as Json, lintSurface: lint, toolchain, gates };
    await expect(createGovernor(base as never)).resolves.toBeTruthy();
    await expect(createGovernor({ ...base, toolchain: { ...TOOLCHAIN } } as never)).rejects.toThrow(/another toolchain/);
    await expect(createGovernor({ ...base, versions: ["0.9.1"] } as never)).rejects.toThrow(/other A2UI versions/);
    await expect(createGovernor({ ...base, profileJson: { ...(profileDoc as Json), catalogDescription: "x" } } as never)).rejects.toThrow(/another profile/);
    // A structural copy of the preparation object is not a preparation (identity, not shape).
    await expect(createGovernor({ ...base, gates: { ...gates } } as never)).rejects.toThrow(/not prepared/);
  });
});

describe("B: what the runtime check does not cover (trust in the build and in source control)", () => {
  it("an artifact AND lock changed together load: the lock is the only reference, and it ships in the same bundle", async () => {
    const a = fresh();
    a.validators.source = a.validators.source.replace(/function validate\d+\(data[^)]*\)\{/, (m: string) => `${m}return true;`);
    const forged = { ...(lock as Json), artifactSha256: await sha(a), parts: await partsOf(a as never) };
    const gates = await loadPreparedGates(a, forged, { ...opts, toolchain: { ...TOOLCHAIN, preparedGates: forged.artifactSha256 } } as never);
    // It loads; what changes is the toolchain pin, so every existing approval would read needs-recheck.
    const honest = await load(fresh());
    console.info("B1 forged pair loads; toolchain pin differs:", gates.toolchainSha256 !== honest.toolchainSha256);
    expect(gates.toolchainSha256).not.toBe(honest.toolchainSha256);
  });

  it("in-process only: an object whose toJSON hides its real content passes the hash check (not reachable from JSON)", async () => {
    const a = fresh();
    const honestValidators = structuredClone(a.validators);
    (globalThis as Json).__probe_pwned = 0;
    a.validators = { source: a.validators.source.replace('"use strict";', '"use strict";globalThis.__probe_pwned = 1;'), exports: a.validators.exports };
    Object.defineProperty(a.validators, "toJSON", { enumerable: false, value: () => honestValidators });
    let loaded = false;
    try {
      await load(a);
      loaded = true;
    } catch {
      loaded = false;
    }
    console.info("B2 toJSON-masked object accepted:", loaded, "evaluated:", (globalThis as Json).__probe_pwned);
    // Recorded, not asserted as a defect: only a caller already running code in the process can build this.
    expect(typeof loaded).toBe("boolean");
  });

  it("the bundler keeps a JSON __proto__ key an own property, so the artifact file cannot smuggle inherited keys", async () => {
    const dir = mkdtempSync(join(tmpdir(), "probe-proto-"));
    writeFileSync(join(dir, "a.json"), `{"gates":{"compileErrors":{"0.9.1":{"__proto__":{"Button":"x"}}}}}`);
    writeFileSync(join(dir, "e.mjs"), `import a from "./a.json"; export default a;`);
    await build({ entryPoints: [join(dir, "e.mjs")], outfile: join(dir, "o.mjs"), bundle: true, format: "esm", platform: "neutral", logLevel: "silent" });
    const mod = (await import(pathToFileURL(join(dir, "o.mjs")).href)).default;
    const errors = mod.gates.compileErrors["0.9.1"];
    console.info("B3 bundled JSON: own __proto__ key:", Object.prototype.hasOwnProperty.call(errors, "__proto__"), "inherited Button:", "Button" in errors && !Object.prototype.hasOwnProperty.call(errors, "Button"));
    expect("Button" in errors && !Object.prototype.hasOwnProperty.call(errors, "Button")).toBe(false);
  });
});
