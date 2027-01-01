// Are two minified scripts the same program with different local names? Each file is parsed with TypeScript, every
// binding declared inside it is renamed in the order of its declaration, and the two printed results are compared.
// Property names, strings and numbers are left as they are, so a changed one is a difference.
//
//   node same-but-for-local-names.cjs <a.js> <b.js>      exit 0: the same; exit 1: not
//
// TypeScript is found from the directory the script is run in (the repository's root).
const ts = require(require.resolve("typescript", { paths: [process.cwd(), `${process.cwd()}/apps/composer`] }));
const { readFileSync } = require("node:fs");

function canonical(path) {
  const text = readFileSync(path, "utf8");
  const options = { allowJs: true, checkJs: false, noLib: true, noResolve: true, target: ts.ScriptTarget.Latest };
  const source = ts.createSourceFile("/in.js", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const host = {
    getSourceFile: (name) => (name === "/in.js" ? source : undefined),
    getDefaultLibFileName: () => "lib.d.ts",
    writeFile: () => {},
    getCurrentDirectory: () => "/",
    getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    fileExists: (name) => name === "/in.js",
    readFile: (name) => (name === "/in.js" ? text : undefined),
  };
  const checker = ts.createProgram(["/in.js"], options, host).getTypeChecker();
  const names = new Map();
  const bindingOf = (id) => {
    const parent = id.parent;
    const symbol = parent && ts.isShorthandPropertyAssignment(parent) && parent.name === id ? checker.getShorthandAssignmentValueSymbol(parent) : checker.getSymbolAtLocation(id);
    const declaration = symbol?.declarations?.find((d) => ts.isVariableDeclaration(d) || ts.isParameter(d) || ts.isFunctionDeclaration(d) || ts.isFunctionExpression(d) || ts.isBindingElement(d) || ts.isClassDeclaration(d));
    return declaration && ts.isIdentifier(declaration.name ?? {}) ? declaration : undefined;
  };
  // First the declarations, in their order, so that a use before its declaration gets the same name.
  (function declare(node) {
    if (ts.isIdentifier(node)) {
      const d = bindingOf(node);
      if (d && d.name === node && !names.has(d)) names.set(d, `local${names.size}`);
    }
    ts.forEachChild(node, declare);
  })(source);
  let renamed = 0;
  const transform = (context) => {
    const visit = (node) => {
      if (ts.isIdentifier(node)) {
        const name = names.get(bindingOf(node));
        if (name) {
          renamed++;
          return ts.isShorthandPropertyAssignment(node.parent) ? node : ts.factory.createIdentifier(name);
        }
      }
      if (ts.isShorthandPropertyAssignment(node)) {
        const name = names.get(bindingOf(node.name));
        if (name) return ts.factory.createPropertyAssignment(ts.factory.createIdentifier(node.name.text), ts.factory.createIdentifier(name));
      }
      return ts.visitEachChild(node, visit, context);
    };
    return (file) => ts.visitNode(file, visit);
  };
  const out = ts.createPrinter().printFile(ts.transform(source, [transform]).transformed[0]);
  return { out, bindings: names.size, renamed };
}

const [a, b] = process.argv.slice(2).map(canonical);
console.log(`${a.bindings} and ${b.bindings} local bindings renamed in order of declaration`);
if (a.out === b.out) {
  console.log("the same but for local names");
  process.exit(0);
}
let i = 0;
while (a.out[i] === b.out[i]) i++;
console.log(`different at ${i}: ${JSON.stringify(a.out.slice(i - 80, i + 80))} | ${JSON.stringify(b.out.slice(i - 80, i + 80))}`);
process.exit(1);
