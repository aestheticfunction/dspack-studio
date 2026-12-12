/**
 * F2 release-candidate check (run from a scratch dspack-studio worktree, packages/contracts): emits, with whichever
 * dspack-emit packages/contracts resolves, every catalog, report and packaged-example message for Composer's three
 * contract/profile pairs at both A2UI versions, and writes them with a digest of each.
 *
 *   tsx f2-identity.ts <outDir>
 *
 * Pairs: Astryx (astryx.dspack.json + the Astryx profile), the older shadcn/ui contract (shadcn-ui.dspack.json + the
 * emitter's packaged v1 shadcn profile), and the production shadcn/ui v3 pair as it stands at the worktree's commit
 * (shadcn-v3.dspack.json + shadcn-v3.profile.json, before any F2 edit). A report's generatedAt is removed; nothing
 * else is normalized.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { emitSurface, loadProfile, shadcnProfile, transform } from "@aestheticfunction/dspack-emit";
import { astryxProfile } from "./src/astryx-profile.js";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2];
if (!out) throw new Error("usage: tsx f2-identity.ts <outDir>");
mkdirSync(out, { recursive: true });
const read = (p: string) => JSON.parse(readFileSync(join(here, p), "utf8"));
const emitVersion = JSON.parse(readFileSync(join(here, "node_modules/@aestheticfunction/dspack-emit/package.json"), "utf8")).version;

const pairs = [
  { name: "astryx", doc: read("astryx.dspack.json"), profile: astryxProfile },
  { name: "shadcn-v2-packaged-v1", doc: read("shadcn-ui.dspack.json"), profile: shadcnProfile },
  { name: "shadcn-v3-production", doc: read("shadcn-v3.dspack.json"), profile: loadProfile(read("shadcn-v3.profile.json")) },
];
const digest = (v: unknown) => createHash("sha256").update(typeof v === "string" ? v : JSON.stringify(v)).digest("hex");
const summary: Record<string, string> = {};
for (const { name, doc, profile } of pairs) {
  for (const v of ["0.9.1", "1.0"] as const) {
    const t = transform(doc, v, { messages: [] }, profile);
    const { generatedAt: _g, ...report } = t.report.json as Record<string, unknown>;
    const examples = (doc.examples ?? []).map((e: any) => {
      try {
        const r = emitSurface(e.surface, doc, { profile, a2uiVersion: v });
        return { id: e.id, messages: r.messages, warnings: r.warnings, fidelity: r.fidelity };
      } catch (err) {
        return { id: e.id, refused: String((err as Error).message) };
      }
    });
    const files: Record<string, unknown> = {
      [`${name}.${v}.catalog.json`]: t.catalog,
      [`${name}.${v}.report.json`]: report,
      [`${name}.${v}.report.md`]: t.report.md,
      [`${name}.${v}.mapping.json`]: t.mapping,
      [`${name}.${v}.examples.json`]: examples,
    };
    for (const [f, value] of Object.entries(files)) {
      const text = typeof value === "string" ? value : JSON.stringify(value, null, 1);
      writeFileSync(join(out, f), text);
      summary[f] = digest(text);
    }
    summary[`${name}.${v}.examples.count`] = String(examples.length);
  }
}
writeFileSync(join(out, "SUMMARY.json"), JSON.stringify({ emitVersion, files: summary }, null, 1));
console.log(`dspack-emit ${emitVersion}: ${Object.keys(summary).length} entries written`);
