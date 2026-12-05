/**
 * What the authority is and is not, checked from its files: the proposed configuration (never deployed), the
 * boundaries with the public Composer, the pinned contract, profile and packaged samples, the engine's hash, the
 * storage discipline, and the closed log.
 */
import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { compositionPins, loadCompositions } from "@dspack-studio/composer-core/compositions";
import contractDoc from "@dspack-studio/contracts/astryx.dspack.json";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import { createEngine, parseCandidate, TOOLCHAIN } from "../src/engine";
import { LOG_EVENTS, log } from "../src/log";
import { REFUSAL_CODES } from "../src/refusals";
import { Store } from "../src/store";
import lock from "../prepared-gates.lock.json";
import { proposedConfig } from "./harness";

/** A stand-in source digest for an engine built in Node, outside any bundle (src/build.ts). */
const NODE_SOURCE = "0".repeat(64);

type Json = Record<string, any>;
const ROOT = new URL("..", import.meta.url).pathname;
const REPO = join(ROOT, "../..");
const read = (p: string) => readFileSync(join(REPO, p), "utf8");
const sha = (p: string) => createHash("sha256").update(readFileSync(join(REPO, p))).digest("hex");
const files = (dir: string, re: RegExp): string[] =>
  readdirSync(join(REPO, dir), { withFileTypes: true }).flatMap((e) => (e.name === "node_modules" || e.name.startsWith(".") || e.name === "out" || e.name === "out-experimental" || e.name === "out-local" ? [] : e.isDirectory() ? files(join(dir, e.name), re) : re.test(e.name) ? [join(dir, e.name)] : []));

describe("the proposed configuration (wrangler.jsonc): local only, logs closed, refuses when unset", () => {
  const c = proposedConfig();

  it("has no address: no routes, no workers.dev, no previews, no account", () => {
    expect(c.name).toBe("composer-authority");
    expect(c.workers_dev).toBe(false);
    expect(c.preview_urls).toBe(false);
    for (const k of ["route", "routes", "account_id", "assets"]) expect(c[k], k).toBeUndefined();
  });

  it("keeps the authority's own log events, but no invocation logs and no traces", () => {
    expect(c.observability).toEqual({ enabled: true, logs: { enabled: true, invocation_logs: false }, traces: { enabled: false } });
  });

  it("limits CPU, binds two SQLite Durable Object classes (S2b: the synthetic adapters) and one D1 directory, and nothing else", () => {
    expect(c.limits.cpu_ms).toBeGreaterThan(0);
    expect(c.durable_objects.bindings).toEqual([
      { name: "PROJECTS", class_name: "ProjectAuthority" },
      { name: "ADAPTERS", class_name: "SyntheticAdapter" },
    ]);
    expect(c.migrations).toEqual([
      { tag: "v1", new_sqlite_classes: ["ProjectAuthority"] },
      { tag: "v2", new_sqlite_classes: ["SyntheticAdapter"] },
    ]);
    expect(c.d1_databases).toHaveLength(1);
    expect(c.d1_databases[0]).toMatchObject({ binding: "DIRECTORY", database_id: "00000000-0000-0000-0000-000000000000" });
    for (const k of ["ai", "services", "kv_namespaces", "r2_buckets", "queues", "vectorize", "browser", "analytics_engine_datasets", "secrets_store_secrets"]) expect(c[k], k).toBeUndefined();
    // The only variables are the principal's timing, at their defaults; nothing that names a key or a credential.
    expect(c.vars).toEqual({ PRINCIPAL_TTL_MS: "10000", PRINCIPAL_FUTURE_TOLERANCE_MS: "1000" });
  });

  it("sets no Access configuration, so a Worker built from it refuses everything until a person configures it", () => {
    const text = read("apps/authority/wrangler.jsonc");
    for (const k of ["ACCESS_ISSUER\"", "ACCESS_AUD\"", "ACCESS_JWKS\""]) expect(text.includes(k), k).toBe(false);
  });
});

/** Whether a file imports the authority (static, dynamic or require), by its package name or by a path that resolves into it. A mention is not an import. */
function importsAuthority(file: string): boolean {
  const specifiers = [...read(file).matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)["']([^"']+)["']/g)].map((m) => m[1]!);
  return specifiers.some((spec) => spec === "authority" || spec.startsWith("authority/") || (spec.startsWith(".") && resolve(dirname(join(REPO, file)), spec).startsWith(join(REPO, "apps/authority"))));
}

describe("boundaries: nothing deploys it, and the public Composer does not reach it", () => {
  it("no workflow names the authority", () => {
    for (const f of files(".github/workflows", /\.ya?ml$/)) expect([f, /apps\/authority|composer-authority|ProjectAuthority/.test(read(f))]).toEqual([f, false]);
  });

  it("the repository's deployed Workers' configurations do not bind or route to it", () => {
    for (const f of ["wrangler.jsonc", "wrangler.composer-experimental.jsonc", "wrangler.exhibit.jsonc"]) expect([f, /authority|ProjectAuthority|durable_objects|d1_databases/.test(read(f))]).toEqual([f, false]);
  });

  it("no other app or package imports it, and it imports no app", () => {
    for (const f of [...files("apps/composer", /\.(ts|tsx|mjs|js)$/), ...files("apps/web", /\.(ts|tsx|mjs|js)$/), ...files("packages", /\.(ts|tsx|mjs|js)$/)]) {
      expect([f, importsAuthority(f)]).toEqual([f, false]);
    }
    for (const f of files("apps/authority/src", /\.ts$/)) expect([f, /\.\.\/\.\.\/(apps|composer)|apps\/composer/.test(read(f))]).toEqual([f, false]);
  });

  // D1.1b (PD4), the one allowlisted exception, authorized by the product owner: the local demonstration runner
  // (apps/composer-runner) imports the authority's test harness and schema to run it on loopback. It is the only app
  // that may; nothing imports the runner; it has no deploy script and no Wrangler; and it listens on 127.0.0.1 only.
  it("the local demonstration runner is the one allowlisted importer, and nothing imports it", () => {
    const runner = files("apps/composer-runner", /\.(ts|tsx|mjs|js)$/);
    expect(runner.some(importsAuthority)).toBe(true);
    const importsRunner = (file: string) =>
      [...read(file).matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)["']([^"']+)["']/g)]
        .map((m) => m[1]!)
        .some((spec) => spec === "composer-runner" || spec.startsWith("composer-runner/") || (spec.startsWith(".") && resolve(dirname(join(REPO, file)), spec).startsWith(join(REPO, "apps/composer-runner"))));
    for (const f of [...files("apps/composer", /\.(ts|tsx|mjs|js)$/), ...files("apps/web", /\.(ts|tsx|mjs|js)$/), ...files("apps/agent", /\.(ts|tsx|mjs|js)$/), ...files("packages", /\.(ts|tsx|mjs|js)$/), ...files("apps/authority", /\.(ts|tsx|mjs|js)$/)]) {
      expect([f, importsRunner(f)]).toEqual([f, false]);
    }
    const pkg = JSON.parse(read("apps/composer-runner/package.json"));
    expect(Object.keys(pkg.scripts).some((s) => /deploy|publish|release/.test(s))).toBe(false);
    expect(pkg.private).toBe(true);
    expect(readdirSync(join(REPO, "apps/composer-runner")).some((f) => /wrangler/i.test(f))).toBe(false);
    const server = read("apps/composer-runner/src/server.ts");
    expect(server).toMatch(/\.listen\(port, "127\.0\.0\.1"/);
    for (const f of runner) expect([f, /0\.0\.0\.0|\.listen\([^)]*"localhost"/.test(read(f))]).toEqual([f, false]);
  });

  it("has no deploy script, no Wrangler, and no switch that skips verification", () => {
    const pkg = JSON.parse(read("apps/authority/package.json"));
    expect(Object.keys(pkg.scripts).some((s) => /deploy|publish|release/.test(s))).toBe(false);
    expect({ ...pkg.dependencies, ...pkg.devDependencies }.wrangler).toBeUndefined();
    expect(pkg.dependencies.jose).toBe("6.2.17");
    for (const f of files("apps/authority/src", /\.ts$/)) expect([f, /BYPASS|SKIP_AUTH|INSECURE|DEV_MODE|DISABLE_AUTH|NO_VERIFY/i.test(read(f))]).toEqual([f, false]);
  });
});

describe("the server-bundled contract, profile and packaged samples (O1), reached through packages/contracts", () => {
  it("are byte-identical to Composer's own, and pinned", () => {
    expect(read("packages/contracts/astryx.dspack.json")).toBe(read("apps/composer/astryx-project/astryx.dspack.json"));
    expect(read("packages/contracts/astryx.profile.json")).toBe(read("apps/composer/astryx-project/astryx.profile.json"));
    expect(read("packages/contracts/astryx.compositions.json")).toBe(read("apps/composer/experimental/compositions/astryx.compositions.json"));
    expect({ contract: sha("packages/contracts/astryx.dspack.json"), profile: sha("packages/contracts/astryx.profile.json"), compositions: sha("packages/contracts/astryx.compositions.json") }).toEqual({
      contract: "1dbfa5f726e14df6b0be251704853d222177ceb66e0f32f4db3aa228644b398e",
      profile: "da21ae7436be9ed51e75e447d7ef13b5355684d50bf74242785422c11ca046cb",
      compositions: "7805235bb840451ddb46155b16a6f9e199ea6988637488980964f4602a705381",
    });
  });
});

describe("the engine", () => {
  it("uses the lint and emitter versions installed, and the gate preparation its lock names", async () => {
    const version = (p: string) => JSON.parse(readFileSync(join(ROOT, "node_modules", p, "package.json"), "utf8")).version;
    const emit = JSON.parse(readFileSync(join(REPO, "packages/composer-core/node_modules/@aestheticfunction/dspack-emit/package.json"), "utf8")).version;
    expect({ lint: version("@aestheticfunction/dspack-gen"), emit }).toEqual(TOOLCHAIN);
    const artifact = JSON.parse(readFileSync(join(ROOT, "generated/prepared-gates.json"), "utf8"));
    const engine = await createEngine(artifact, lock, NODE_SOURCE);
    expect(engine.toolchain).toEqual({ ...TOOLCHAIN, preparedGates: lock.artifactSha256 });
  });

  it("hashes a definition exactly as Composer does (S0 4.4): the loader's JSON, SHA-256", async () => {
    const artifact = JSON.parse(readFileSync(join(ROOT, "generated/prepared-gates.json"), "utf8"));
    const engine = await createEngine(artifact, lock, NODE_SOURCE);
    const local = (await loadCompositions(sidecar as Json, { baseContract: contractDoc as Json })).usable;
    for (const c of local.filter((x) => x.status === "approved")) {
      const parsed = await parseCandidate(engine, "0.2", structuredClone(c));
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(parsed.sha256).toBe((await compositionPins(c)).compositionSha256);
    }
  });

  it("refuses to start from an artifact its lock does not name", async () => {
    const artifact = JSON.parse(readFileSync(join(ROOT, "generated/prepared-gates.json"), "utf8"));
    artifact.validators.source = artifact.validators.source.replace("return v;", "v.extra = 1; return v;");
    await expect(createEngine(artifact, lock, NODE_SOURCE)).rejects.toThrow(/prepared gates refused/);
  });
});

describe("the storage discipline (S0 6.1)", () => {
  const fake = () => {
    const executed: string[] = [];
    const sql = { exec: (q: string) => (executed.push(q), { toArray: () => [] }) } as unknown as SqlStorage;
    const storage = { transactionSync: <T>(fn: () => T) => fn() } as unknown as DurableObjectStorage;
    return { store: new Store(sql, storage), executed };
  };

  it("refuses a write outside a commit, a commit that awaits, and a commit inside a commit", () => {
    const { store, executed } = fake();
    expect(() => store.all(`INSERT INTO audit VALUES (1)`)).toThrow(/outside a commit/);
    expect(() => store.all(`  delete from audit`)).toThrow(/outside a commit/);
    expect(() => store.commit(async () => ({ changed: true }))).toThrow(/cannot await/);
    expect(() => store.commit(() => store.commit(() => 1))).toThrow(/inside a commit/);
    let leaked: { run(q: string): void } | undefined;
    store.commit((tx) => {
      leaked = tx;
    });
    expect(() => leaked!.run(`INSERT INTO audit VALUES (1)`)).toThrow(/outside a commit/);
    expect(executed).toEqual([]);
  });

  it("only store.ts executes SQL or opens a transaction", () => {
    for (const f of files("apps/authority/src", /\.ts$/)) {
      if (f.endsWith("store.ts")) continue;
      expect([f, /\.exec\(|\.transactionSync\(|storage\.sql\b/.test(read(f).replace("new Store(ctx.storage.sql, ctx.storage as DurableObjectStorage)", ""))]).toEqual([f, false]);
    }
  });
});

describe("closed vocabularies", () => {
  it("the log writes only its closed fields, whatever it is given", () => {
    const lines: string[] = [];
    const real = console.log;
    console.log = (s: string) => lines.push(s);
    try {
      log("refused", { code: "forbidden", projectId: "p", extra: "x" } as never);
    } finally {
      console.log = real;
    }
    expect(JSON.parse(lines[0]!)).toEqual({ event: "refused", code: "forbidden", projectId: "p" });
    expect(LOG_EVENTS).toEqual(["request", "refused", "changed", "fence.fanout", "directory.index", "execution.dispatch", "error"]);
  });

  it("only the log writes to the console, and every refusal code used is in the closed set", () => {
    for (const f of files("apps/authority/src", /\.ts$/)) if (!f.endsWith("log.ts")) expect([f, /console\./.test(read(f))]).toEqual([f, false]);
    const used = new Set<string>();
    for (const f of files("apps/authority/src", /\.ts$/)) for (const m of read(f).matchAll(/new Refusal\("([a-z-]+)"/g)) used.add(m[1]!);
    for (const code of used) expect(REFUSAL_CODES).toContain(code);
  });
});
