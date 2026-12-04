// The independent agent's boundary, checked two ways:
//   1. every module specifier each of its source files names is on that file's list: Node built-ins, this directory,
//      Playwright and esbuild (the browser driver and the bundler), and in the page only React and the upstream A2UI
//      packages; every file in this directory is accounted for;
//   2. what the renderer bundle was actually built from (esbuild's own record of the files it read): this directory and
//      installed packages only. No path of the repository's workspace (packages/, apps/), no package of Composer's
//      (@dspack-studio/*) and none of its published sibling packages (@aestheticfunction/*).
// Negative controls run first: a forbidden specifier and a forbidden bundle input must each be caught.
//
//   node e2e/authority-agent/check-imports.mjs     (prints a JSON report; exits 1 on any violation)
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";

const here = dirname(fileURLToPath(import.meta.url));

const NODE = (s) => s.startsWith("node:");
export const ALLOWED = {
  "agent.mjs": (s) => NODE(s) || s === "./build.mjs" || s === "playwright",
  "build.mjs": (s) => NODE(s) || s === "esbuild",
  "check-imports.mjs": (s) => NODE(s) || s === "./build.mjs",
  "renderer/page.js": (s) => ["react", "react-dom/client", "@a2ui/web_core", "@a2ui/react"].includes(s),
};
/** Files that are not code. */
const DATA = ["README.md", "renderer/index.html"];

/** Every module a source names: static and dynamic imports, require, and a module named through createRequire. */
export function specifiers(source) {
  const out = [];
  for (const m of source.matchAll(/\b(?:import|export)\s+(?:[^"'`;]*?\sfrom\s+)?["']([^"']+)["']/g)) out.push(m[1]);
  for (const m of source.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) out.push(m[1]);
  for (const m of source.matchAll(/\brequire\(\s*["']([^"']+)["']\s*\)/g)) out.push(m[1]);
  for (const m of source.matchAll(/\)\(\s*["']([^"']+)["']\s*\)/g)) out.push(m[1]);
  return [...new Set(out)];
}

/** Bundle inputs (relative to the repository root) that are not this directory's or an installed package's, or are Composer's. */
export function forbiddenInputs(inputs) {
  return inputs.filter((p) => !(p.startsWith("e2e/authority-agent/") || p.startsWith("node_modules/")) || /(^|\/)(@dspack-studio|@aestheticfunction)[/+]/.test(p) || /(^|\/)(packages|apps)\//.test(p.replace(/^node_modules\/.*node_modules\//, "")));
}

/** The package an installed file belongs to: the name after its last node_modules/. */
function packageOf(p) {
  const rest = p.slice(p.lastIndexOf("node_modules/") + "node_modules/".length).split("/");
  return rest[0].startsWith("@") ? `${rest[0]}/${rest[1]}` : rest[0];
}

function files(dir, base = dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (name === "out" || name === "node_modules") return [];
    return statSync(p).isDirectory() ? files(p, base) : [relative(base, p)];
  });
}

export async function check() {
  // The controls' sources are assembled here so that this file does not itself name what they name.
  const q = (s) => `"${s}"`;
  const composerCore = ["@dspack-studio", "composer-core"].join("/");
  const controls = [
    { name: "a Composer package named by the page", caught: specifiers(`import { x } from ${q(composerCore)};`).some((s) => !ALLOWED["renderer/page.js"](s)) },
    { name: "a relative path out of this directory, through createRequire", caught: specifiers(`createRequire(import.meta.url)(${q(["..", "..", "packages", "composer-core", "src", "index.ts"].join("/"))})`).some((s) => !ALLOWED["agent.mjs"](s)) },
    { name: "a workspace source file among the bundle's inputs", caught: forbiddenInputs(["e2e/authority-agent/renderer/page.js", "packages/composer-core/src/tasks/hotel.ts"]).length === 1 },
    { name: "a Composer package installed in the store among the bundle's inputs", caught: forbiddenInputs(["node_modules/.pnpm/@aestheticfunction+dspack-emit@0.9.0/node_modules/@aestheticfunction/dspack-emit/dist/index.js"]).length === 1 },
    { name: "an upstream package among the bundle's inputs is allowed", caught: forbiddenInputs(["node_modules/.pnpm/@a2ui+react@0.16.1/node_modules/@a2ui/react/dist/index.js"]).length === 0 },
  ];
  const sources = {};
  const unaccounted = [];
  for (const f of files(here)) {
    if (DATA.includes(f)) continue;
    if (!ALLOWED[f]) {
      unaccounted.push(f);
      continue;
    }
    const named = specifiers(readFileSync(join(here, f), "utf8"));
    sources[f] = { named, forbidden: named.filter((s) => !ALLOWED[f](s)) };
  }
  const out = mkdtempSync(join(tmpdir(), "authority-agent-"));
  let inputs;
  try {
    inputs = (await build(out)).inputs;
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
  const bundle = { inputs: inputs.length, packages: [...new Set(inputs.filter((p) => p.startsWith("node_modules/")).map(packageOf))].sort(), own: inputs.filter((p) => p.startsWith("e2e/")), forbidden: forbiddenInputs(inputs) };
  const ok = controls.every((c) => c.caught) && unaccounted.length === 0 && Object.values(sources).every((s) => s.forbidden.length === 0) && bundle.forbidden.length === 0;
  return { ok, controls, sources, unaccounted, bundle };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const report = await check();
  console.log(JSON.stringify(report, null, 1));
  process.exit(report.ok ? 0 : 1);
}
