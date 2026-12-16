/**
 * A6.2 independent review: who imports the seven new modules, and what they import, by the TypeScript parser
 * (not by regular expressions over text, so comments and strings cannot hide or fake an import).
 * Usage: node import_graph.mjs <candidate worktree>
 */
import { createRequire } from "node:module";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
const root = process.argv[2];
const require = createRequire(join(root, "apps/composer/package.json"));
const ts = require("typescript");
const NEW = join(root, "apps/composer/experimental/portability");
const MODULES = ["contract.ts", "hash.ts", "validate.ts", "history.ts", "save.ts", "plan.ts", "env.ts"];
const SKIP = new Set(["node_modules", ".next", "out", "out-experimental", "out-local", "dist", ".turbo", ".git", "coverage", "test-results", "playwright-report"]);
function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (SKIP.has(n)) continue;
    const p = join(dir, n);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(n)) out.push(p);
  }
  return out;
}
/** Every module specifier a file names: import/export declarations, dynamic import(), require(), with whether it is type-only. */
function specifiers(file) {
  const src = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, /\.(tsx|jsx)$/.test(file) ? ts.ScriptKind.TSX : undefined);
  const out = [];
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      const typeOnly = ts.isImportDeclaration(node) ? !!node.importClause?.isTypeOnly || (!!node.importClause?.namedBindings && ts.isNamedImports(node.importClause.namedBindings) && !node.importClause.name && node.importClause.namedBindings.elements.length > 0 && node.importClause.namedBindings.elements.every((e) => e.isTypeOnly)) : !!node.isTypeOnly;
      const names = ts.isImportDeclaration(node) && node.importClause?.namedBindings && ts.isNamedImports(node.importClause.namedBindings) ? node.importClause.namedBindings.elements.filter((e) => !e.isTypeOnly && !node.importClause.isTypeOnly).map((e) => (e.propertyName ?? e.name).text) : [];
      out.push({ spec: node.moduleSpecifier.text, typeOnly, names });
    } else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === "require")) && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) out.push({ spec: node.arguments[0].text, typeOnly: false, names: ["<dynamic>"] });
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) out.push({ spec: node.argument.literal.text, typeOnly: true, names: [] });
    ts.forEachChild(node, visit);
  };
  visit(src);
  return { src, out };
}
const resolvesIntoNew = (file, spec) => spec.startsWith(".") && resolve(dirname(file), spec).startsWith(NEW);
let bad = 0;
const line = (ok, text) => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} | ${text}`);
};

// 1. Reverse graph: every source file of the repository that names a module of the new directory.
const all = [...walk(join(root, "apps")), ...walk(join(root, "packages"))];
const importers = [];
const mentions = [];
for (const f of all) {
  const text = readFileSync(f, "utf8");
  const { out } = specifiers(f);
  for (const s of out) if (resolvesIntoNew(f, s.spec) || /experimental\/portability/.test(s.spec)) importers.push({ file: relative(root, f), spec: s.spec });
  if (!f.startsWith(NEW) && /experimental\/portability|portability\/(contract|hash|validate|history|save|plan|env)\b/.test(text)) mentions.push(relative(root, f));
}
const outside = importers.filter((i) => !i.file.startsWith("apps/composer/experimental/portability/"));
console.log(`# ${all.length} source files parsed under apps/ and packages/`);
line(outside.length === 0, `files OUTSIDE the new directory that import one of its modules: ${JSON.stringify(outside)}`);
line(mentions.length === 0, `files outside the new directory whose text names the directory or a module path at all: ${JSON.stringify(mentions)}`);
const inside = importers.filter((i) => i.file.startsWith("apps/composer/experimental/portability/"));
line(inside.length > 20, `positive control: the same scan finds the imports inside the directory (${inside.length} import statements in ${new Set(inside.map((i) => i.file)).size} files)`);
const storageImporters = all.filter((f) => specifiers(f).out.some((s) => s.spec.endsWith("workspace/storage") || s.spec === "./storage")).length;
line(storageImporters > 10, `positive control: the same scan finds importers of an integrated module (workspace/storage): ${storageImporters} files`);
// Modules of the new directory never import a test or the test world.
for (const m of MODULES) {
  const { out } = specifiers(join(NEW, m));
  line(!out.some((s) => /test-world|\.test$|\.test\.ts$/.test(s.spec)), `${m}: imports no test and no test world`);
}

// 2. Forward graph: what each new module imports, value against type-only.
console.log("# what each new module imports (value imports name what they take)");
const expected = {
  "contract.ts": [],
  "hash.ts": [],
  "history.ts": [],
  "validate.ts": ["@dspack-studio/composer-core", "@dspack-studio/composer-core/compositions"],
  "save.ts": [],
  "plan.ts": ["@dspack-studio/composer-core/compositions", "../../app/project-portability"],
  "env.ts": ["../workspace/runtime"],
};
for (const m of MODULES) {
  const { out } = specifiers(join(NEW, m));
  for (const s of out) console.log(`     ${m}: ${s.typeOnly ? "type " : "VALUE"} ${s.spec}${s.names.length ? " { " + s.names.join(", ") + " }" : ""}`);
  const external = out.filter((s) => !s.typeOnly && !resolvesIntoNew(join(NEW, m), s.spec)).map((s) => s.spec).sort();
  line(JSON.stringify(external) === JSON.stringify([...expected[m]].sort()), `${m}: value imports from outside the directory are exactly ${JSON.stringify(expected[m])} (found ${JSON.stringify(external)})`);
}

// 3. Identifiers and property names in the modules' CODE (the parser's tokens: no comment, no string).
const FORBIDDEN = /^(checkVersion|recheck|approveVersion|withdraw\w*|openAuthority|writeRecord|setItem|removeItem|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|randomUUID|getRandomValues|loadLibrary|promotionBlockers|createProject|saveProject|eligib\w*|approvalRecordFor|withApproval|document|window|navigator)$/;
for (const m of MODULES) {
  const { src } = specifiers(join(NEW, m));
  const ids = new Set();
  const visit = (n) => {
    if (ts.isIdentifier(n)) ids.add(n.text);
    ts.forEachChild(n, visit);
  };
  visit(src);
  const hit = [...ids].filter((i) => FORBIDDEN.test(i));
  line(hit.length === 0, `${m}: no identifier in its code names a storage write, a browser store, the network, id minting, a check, the authority, approval or withdrawal (${ids.size} identifiers; hits ${JSON.stringify(hit)})`);
}
{
  // positive control for the identifier scan: storage.ts itself.
  const { src } = specifiers(join(root, "apps/composer/experimental/workspace/storage.ts"));
  const ids = new Set();
  const visit = (n) => {
    if (ts.isIdentifier(n)) ids.add(n.text);
    ts.forEachChild(n, visit);
  };
  visit(src);
  line([...ids].some((i) => FORBIDDEN.test(i)), `positive control: the same identifier scan fires on workspace/storage.ts (${JSON.stringify([...ids].filter((i) => FORBIDDEN.test(i)))})`);
}

// 4. The exporters: where buildProjectExport is called, and whether any call passes compositions.
const calls = [];
for (const f of all) {
  if (/\.test\.|review-probes|test-world/.test(f)) continue;
  const { src } = specifiers(f);
  const visit = (n) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "buildProjectExport") {
      const arg = n.arguments[0];
      const keys = arg && ts.isObjectLiteralExpression(arg) ? arg.properties.map((p) => (p.name ? p.name.getText(src) : p.getText(src))) : ["<not a literal>"];
      calls.push({ file: relative(root, f), keys });
    }
    ts.forEachChild(n, visit);
  };
  visit(src);
}
for (const c of calls) line(!c.keys.includes("compositions"), `exporter call site ${c.file}: passes ${JSON.stringify(c.keys)}`);
line(calls.length >= 1, `exporter call sites found outside tests: ${calls.length}`);
console.log(`## ${bad === 0 ? "all rows hold" : bad + " rows did not hold"}`);
process.exit(bad === 0 ? 0 : 1);
