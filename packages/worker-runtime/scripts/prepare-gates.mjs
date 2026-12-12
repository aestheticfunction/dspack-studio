/**
 * The authority's build-time gate preparation (S1a B1).
 *
 *   node scripts/prepare-gates.mjs               build the artifact into generated/, and refuse (exit 1) unless it is
 *                                                exactly what the committed lock names
 *   node scripts/prepare-gates.mjs --update-lock  also rewrite the lock: a deliberate change of the server's toolchain
 *                                                pin, which makes every server approval need a person again
 *
 * The lock (prepared-gates.lock.json) is reviewed source, the trusted reference the Worker verifies the artifact
 * against at startup. The artifact (generated/prepared-gates.json) is build output and is not committed.
 * The compiler versions recorded are those composer-core resolves.
 */
import { build } from "esbuild";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "./bundle.mjs";

const updateLock = process.argv.includes("--update-lock");
const version = (pkg) => JSON.parse(readFileSync(join(ROOT, "../composer-core/node_modules", pkg, "package.json"), "utf8")).version;
const dir = mkdtempSync(join(tmpdir(), "prepared-gates-"));
try {
  const outfile = join(dir, "build.mjs");
  await build({ entryPoints: [join(ROOT, "src/prepared-gates-build.ts")], outfile, bundle: true, format: "esm", platform: "node", target: "node22", logLevel: "silent" });
  const { generate, lockDifferences } = await import(pathToFileURL(outfile).href);
  const { artifact, lock } = await generate({ ajv: version("ajv"), ajvFormats: version("ajv-formats") });
  mkdirSync(join(ROOT, "generated"), { recursive: true });
  writeFileSync(join(ROOT, "generated/prepared-gates.json"), JSON.stringify(artifact));
  const lockPath = join(ROOT, "prepared-gates.lock.json");
  if (updateLock) {
    writeFileSync(lockPath, `${JSON.stringify(lock, null, 1)}\n`);
    console.log(`prepare-gates: lock written, artifact ${lock.artifactSha256}`);
  } else {
    let committed;
    try {
      committed = JSON.parse(readFileSync(lockPath, "utf8"));
    } catch {
      console.error("prepare-gates: there is no lock; make one deliberately with --update-lock");
      process.exit(1);
    }
    if (JSON.stringify(committed) !== JSON.stringify(lock)) {
      const differs = lockDifferences(committed, lock);
      console.error("prepare-gates: the lock built from these inputs is not the committed lock.");
      for (const line of differs.length ? differs : ["the same values, in a different order"]) console.error(`  ${line}`);
      console.error("Regenerate the lock deliberately with --update-lock: it changes the server's toolchain pin, so every server approval needs a person again.");
      process.exit(1);
    }
    console.log(`prepare-gates: artifact ${lock.artifactSha256} matches its lock`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
