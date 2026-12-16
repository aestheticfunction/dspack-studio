/**
 * A6.2 (F30; A6.2-D2's browser obligation): the committed vectors, every hash in the committed fixtures and the
 * numeric cases, run by the implementation's own hash.ts inside Chromium (Playwright's, as installed), with every
 * JSON text parsed by the browser's JSON.parse. hash.ts is transpiled (types stripped, nothing else) by the
 * repository's TypeScript; nothing is bundled and nothing of the repository is changed.
 *
 * Run from the repository root: node docs/repositioning/d1-publication/functional/a6-2-evidence/browser/vectors-in-chromium.mjs
 * (CHROMIUM_PATH names another Chromium binary; the default is this environment's.)
 * The page is served from an https origin by Playwright's routing (no network): WebCrypto's digest exists only in a
 * secure context, as it does for Composer's existing hashing (composer-core sha256Hex).
 * Firefox and WebKit (Safari's engine) are not installed here and were not run.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const require = createRequire(join(ROOT, "apps/composer/package.json"));
const ts = require("typescript");
// The repository's own Playwright (its root devDependency), with the browser this environment provides.
const { chromium } = createRequire(join(ROOT, "package.json"))("@playwright/test");
const P = join(ROOT, "apps/composer/experimental/portability");
const A = join(ROOT, "docs/repositioning/d1-publication/functional/a6-2-architecture-evidence");
const source = readFileSync(join(P, "hash.ts"), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const vectorsText = readFileSync(join(A, "vectors/portable-hash-vectors.json"), "utf8");
const sections = Object.fromEntries(["astryx", "shadcn", "shadcn-pre-f2", "empty-bound"].map((n) => [n, readFileSync(join(P, `fixtures/${n}.compositions-section.json`), "utf8")]));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium" });
const page = await browser.newPage();
await page.route("https://a6-2.test/**", (route) => {
  const url = new URL(route.request().url());
  if (url.pathname === "/hash.js") return route.fulfill({ contentType: "text/javascript", body: js });
  return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>A6.2 vectors</title>" });
});
await page.goto("https://a6-2.test/");
const result = await page.evaluate(
  async ({ vectorsText, sections }) => {
    const h = await import("https://a6-2.test/hash.js");
    const out = [];
    const check = (name, ok, detail = "") => out.push({ name, ok, detail });
    const vectors = JSON.parse(vectorsText);
    for (const v of vectors.vectors) {
      const value = JSON.parse(v.json);
      const s = h.serialize(value);
      check(`vector ${v.name}: serialized`, s === v.serialized);
      check(`vector ${v.name}: UTF-8 bytes`, new TextEncoder().encode(s).length === v.utf8Bytes);
      check(`vector ${v.name}: sha256`, (await h.portableHash(value)) === v.sha256);
    }
    const definition = JSON.parse(vectors.definitionVector.serialized);
    check("definition vector: contentHash", (await h.portableHash(definition)) === vectors.definitionVector.contentHash);
    const manifest = JSON.parse(vectors.itemVector.serialized);
    const item = { composition: manifest.composition, versions: [{ definition, contentHash: vectors.definitionVector.contentHash }], finalized: manifest.finalized, convertedFrom: manifest.convertedFrom, itemHash: "" };
    check("item vector: manifest", h.itemManifest(item) === vectors.itemVector.serialized);
    check("item vector: itemHash", (await h.itemHash(item)) === vectors.itemVector.itemHash);
    let hashes = 0;
    for (const [name, text] of Object.entries(sections)) {
      const section = JSON.parse(text);
      let ok = true;
      for (const it of section.items) {
        for (const v of it.versions) (ok = ok && (await h.portableHash(v.definition)) === v.contentHash), hashes++;
        (ok = ok && (await h.itemHash(it)) === it.itemHash), hashes++;
      }
      check(`fixture ${name}: every contentHash and itemHash (${section.items.length} items)`, ok);
    }
    const refuses = (text) => {
      try {
        h.serialize(JSON.parse(text));
        return false;
      } catch (e) {
        return e instanceof h.NotRepresentable;
      }
    };
    check("1e400 parses to Infinity and is refused, not written as null", JSON.parse("[1e400]")[0] === Infinity && refuses("[1e400]") && JSON.stringify(JSON.parse("[1e400]")) === "[null]");
    check("-1e400 inside an object is refused", refuses('{"a":{"b":[1,-1e400]}}'));
    check("negative zero serializes as 0", h.serialize(JSON.parse("-0")) === "0");
    check("9007199254740993 is read as 9007199254740992 and written so", h.serialize(JSON.parse("[9007199254740993]")) === "[9007199254740992]");
    check("a lone surrogate is escaped in lowercase", h.serialize(JSON.parse('"\\uD83D"')) === '"\\ud83d"');
    check("an own __proto__ member is written back", h.serialize(JSON.parse('{"__proto__":{"x":1},"y":2}')) === '{"__proto__":{"x":1},"y":2}');
    return { out, hashes, userAgent: navigator.userAgent };
  },
  { vectorsText, sections },
);
const version = browser.version();
await browser.close();
const failed = result.out.filter((r) => !r.ok);
console.log(`Chromium ${version}`);
console.log(`user agent: ${result.userAgent}`);
for (const r of result.out) console.log(`${r.ok ? "ok  " : "FAIL"} ${r.name}`);
console.log(`${result.out.length} checks, ${failed.length} failed; ${result.hashes} fixture hashes recomputed in the browser`);
process.exit(failed.length === 0 ? 0 : 1);
