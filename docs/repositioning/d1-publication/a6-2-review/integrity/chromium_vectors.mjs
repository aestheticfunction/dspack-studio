/**
 * A6.2 independent review: the 17 deterministic vectors, every hash of the four committed sections, and the
 * reviewer's 50 adversarial texts, computed IN CHROMIUM two ways and compared with the reviewer's Python serializer:
 *   (a) by the specification directly in the page: JSON.parse, JSON.stringify, TextEncoder, crypto.subtle;
 *   (b) by the candidate's own hash.ts, bundled unchanged (esbuild, from the candidate's installed dependencies) and
 *       run in the page.
 * Usage: node chromium_vectors.mjs <candidate worktree> <this integrity folder> <bundle scratch dir>
 * The page is an https origin served from memory (route.fulfill), so crypto.subtle is available; no network is used.
 * Only Chromium is exercised. Safari and Firefox are NOT verified by this review.
 */
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [cand, integrity, scratch] = process.argv.slice(2);
const dir = `${cand}/apps/composer/experimental/portability`;
mkdirSync(scratch, { recursive: true });
execFileSync(`${cand}/node_modules/.pnpm/node_modules/.bin/esbuild`, [`${dir}/hash.ts`, "--bundle", "--format=iife", "--global-name=A62", `--outfile=${scratch}/hash.bundle.js`, "--log-level=warning"], { stdio: "inherit" });
const bundle = readFileSync(`${scratch}/hash.bundle.js`, "utf8");
const vectors = JSON.parse(readFileSync(`${cand}/docs/repositioning/d1-publication/functional/a6-2-architecture-evidence/vectors/portable-hash-vectors.json`, "utf8"));
const cases = JSON.parse(readFileSync(`${integrity}/hash-cases.json`, "utf8"));
const python = JSON.parse(readFileSync(`${integrity}/hash-cases.python.json`, "utf8"));
const sections = ["astryx", "shadcn", "shadcn-pre-f2", "empty-bound"].map((n) => [n, readFileSync(`${dir}/fixtures/${n}.compositions-section.json`, "utf8")]);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route("**/*", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>a6.2 review</title>" }));
await page.goto("https://a62-review.invalid/");
await page.addScriptTag({ content: bundle });
const out = await page.evaluate(
  async ({ vectors, cases, sections }) => {
    const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const H = async (v) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(v))));
    const finite = (v) => (typeof v === "number" ? Number.isFinite(v) : Array.isArray(v) ? v.every(finite) : v && typeof v === "object" ? Object.keys(v).every((k) => finite(v[k])) : true);
    const manifest = (item) => JSON.stringify({ composition: item.composition, versions: item.versions.map((v) => ({ version: v.definition.version, contentHash: v.contentHash })), finalized: item.finalized, promotedFrom: item.promotedFrom === undefined ? null : item.promotedFrom, convertedFrom: item.convertedFrom === undefined ? null : item.convertedFrom });
    const sha = async (text) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
    const r = { ua: navigator.userAgent, secure: isSecureContext, vectors: [], cases: [], sections: [] };
    for (const v of vectors.vectors) {
      const parsed = JSON.parse(v.json);
      r.vectors.push({ name: v.name, spec: { s: JSON.stringify(parsed), bytes: new TextEncoder().encode(JSON.stringify(parsed)).length, sha256: await H(parsed) }, candidate: { s: A62.serialize(parsed), sha256: await A62.portableHash(parsed) } });
    }
    for (const [name, v] of [["definitionVector", vectors.definitionVector], ["itemVector", vectors.itemVector]]) {
      const parsed = JSON.parse(v.serialized);
      r.vectors.push({ name, spec: { s: JSON.stringify(parsed), sha256: await H(parsed) }, candidate: { s: A62.serialize(parsed), sha256: await A62.portableHash(parsed) } });
    }
    for (const c of cases) {
      let parsed;
      try {
        parsed = JSON.parse(c.json);
      } catch (e) {
        r.cases.push({ id: c.id, parse: "refused" });
        continue;
      }
      const ok = finite(parsed);
      let cand;
      try {
        cand = { representable: A62.representable(parsed), s: A62.serialize(parsed), sha256: await A62.portableHash(parsed) };
      } catch (e) {
        cand = { representable: A62.representable(parsed), refused: e && e.name };
      }
      r.cases.push({ id: c.id, spec: ok ? { s: JSON.stringify(parsed), sha256: await H(parsed) } : { notRepresentable: true }, candidate: cand });
    }
    for (const [name, textOf] of sections) {
      const section = JSON.parse(textOf);
      let n = 0;
      let good = 0;
      for (const item of section.items) {
        for (const v of item.versions) {
          n += 2;
          if ((await H(v.definition)) === v.contentHash) good++;
          if ((await A62.portableHash(v.definition)) === v.contentHash) good++;
        }
        n += 2;
        if ((await sha(manifest(item))) === item.itemHash) good++;
        if ((await A62.itemHash(item)) === item.itemHash) good++;
      }
      r.sections.push({ name, checks: n, hold: good });
    }
    return r;
  },
  { vectors, cases, sections },
);
await browser.close();

let bad = 0;
const line = (ok, text) => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} | ${text}`);
};
console.log(`# Chromium: ${out.ua}`);
console.log(`# secure context: ${out.secure}`);
// The two composite vectors give their text and name the hash `contentHash` and `itemHash` (the item vector's text IS the manifest).
const byName = new Map([...vectors.vectors.map((v) => [v.name, v]), ["definitionVector", { ...vectors.definitionVector, sha256: vectors.definitionVector.contentHash }], ["itemVector", { ...vectors.itemVector, sha256: vectors.itemVector.itemHash }]]);
for (const v of out.vectors) {
  const want = byName.get(v.name);
  line(v.spec.s === want.serialized && v.spec.sha256 === want.sha256 && (want.utf8Bytes === undefined || v.spec.bytes === want.utf8Bytes), `vector ${v.name}: by the specification in Chromium: ${v.spec.sha256}`);
  line(v.candidate.s === want.serialized && v.candidate.sha256 === want.sha256, `vector ${v.name}: by the candidate's hash.ts in Chromium: ${v.candidate.sha256}`);
}
const py = new Map(python.map((p) => [p.id, p]));
for (const c of out.cases) {
  const p = py.get(c.id);
  if (c.parse === "refused") {
    line(p.parse === "refused" || p.error !== undefined || p.sha256 === undefined, `case ${c.id}: JSON.parse refuses it in Chromium (Python: ${JSON.stringify(p).slice(0, 80)})`);
    continue;
  }
  if (c.spec.notRepresentable) {
    line(p.sha256 === undefined && c.candidate.refused === "NotRepresentable" && c.candidate.representable === false, `case ${c.id}: not representable: Python refuses, the candidate refuses (${c.candidate.refused}), nothing is hashed as null`);
    continue;
  }
  line(c.spec.s === p.s && c.spec.sha256 === p.sha256, `case ${c.id}: specification in Chromium equals Python: ${c.spec.sha256}`);
  line(c.candidate.s === p.s && c.candidate.sha256 === p.sha256 && c.candidate.representable === true, `case ${c.id}: candidate in Chromium equals Python`);
}
for (const s of out.sections) line(s.checks === s.hold, `section ${s.name}: ${s.hold} of ${s.checks} hash checks hold in Chromium (each hash checked by the specification and by the candidate)`);
console.log(`## ${bad === 0 ? "all rows hold" : `${bad} rows did not hold`}; vectors ${out.vectors.length}, cases ${out.cases.length}, sections ${out.sections.length}`);
process.exit(bad === 0 ? 0 : 1);
