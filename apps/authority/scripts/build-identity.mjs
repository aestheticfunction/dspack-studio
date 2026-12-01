/**
 * A deployment preflight's first step (docs/repositioning/s1c/README.md, section 6): bundle the authority from this
 * tree, exactly as a deployment would, and print the build identity its toolchain epoch must name, with the source
 * digest it is derived from. Prints only; it changes nothing and contacts nothing.
 *
 * Usage: node scripts/build-identity.mjs
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bundle, loadForNode, ROOT } from "./bundle.mjs";

const dir = mkdtempSync(join(tmpdir(), "authority-identity-"));
try {
  const b = await bundle("src/index.ts", join(dir, "authority.mjs"));
  const { buildIdentity } = await loadForNode("src/build.ts");
  const lock = JSON.parse(readFileSync(join(ROOT, "prepared-gates.lock.json"), "utf8"));
  console.log(JSON.stringify({ build: await buildIdentity(lock, b.sourceSha256), sourceSha256: b.sourceSha256, bytes: b.bytes, inputs: b.inputs.length }, null, 2));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
