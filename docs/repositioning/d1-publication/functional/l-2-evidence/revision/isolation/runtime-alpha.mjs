// L-2 revision, isolation: are two webpack runtimes the same program up to the names of local variables? Each runtime's
// chunk content hashes (16 hex digits in quotes) become one placeholder; then both are parsed and their locals renamed
// by the same deterministic mangler (Next's own compiled terser, no compression), so two programs that differ only in
// which short names the minifier chose print identically. Usage: node runtime-alpha.mjs <terser dir> <artifact-a> <artifact-b>
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
const [terserDir, a, b] = process.argv.slice(2);
const { minify } = createRequire(import.meta.url)(terserDir);
const runtime = (art) => {
  const dir = `${art}/_next/static/chunks`;
  const name = readdirSync(dir).find((f) => /^webpack-.*\.js$/.test(f));
  return { name, code: readFileSync(`${dir}/${name}`, "utf8") };
};
const canon = async (code) => (await minify(code.replace(/"[0-9a-f]{16}"/g, '"<hash>"'), { compress: false, mangle: true, output: { beautify: false } })).code;
const A = runtime(a), B = runtime(b);
const [ca, cb] = [await canon(A.code), await canon(B.code)];
console.log(`a: ${A.name} (${A.code.length} bytes); b: ${B.name} (${B.code.length} bytes)`);
console.log(`equal as served: ${A.code === B.code}`);
console.log(`equal once content hashes are placeholders and locals are renamed by one mangler: ${ca === cb}`);
if (ca !== cb) { let i = 0; while (ca[i] === cb[i]) i++; console.log(`  first difference at ${i}: …${ca.slice(Math.max(0, i - 40), i + 40)}… / …${cb.slice(Math.max(0, i - 40), i + 40)}…`); }
