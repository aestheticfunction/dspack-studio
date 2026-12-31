// Are two scripts the same program but for the names of local variables? Every name is replaced by the place of its own declaration.
// Usage: node loader-names.cjs <typescript module> <first.js> <second.js> [text=replacement in the second]...
const ts = require(process.argv[2]), fs = require("fs");
function program(file, put) {
  let text = fs.readFileSync(file, "utf8"); for (const p of put) { const [a, b] = p.split("="); text = text.split(a).join(b); }
  const host = ts.createCompilerHost({}); const own = host.getSourceFile; host.getSourceFile = (n, v) => n === "/x.js" ? ts.createSourceFile(n, text, v, true, ts.ScriptKind.JS) : own.call(host, n, v);
  const prog = ts.createProgram(["/x.js"], { allowJs: true, noLib: true, noResolve: true }, host), check = prog.getTypeChecker(), sf = prog.getSourceFile("/x.js"), out = [];
  let locals = 0;
  (function walk(n) {
    if (n.getChildCount(sf) === 0) {
      let t = n.getText(sf);
      if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) && !(ts.isPropertyAssignment(n.parent) && n.parent.name === n)) {
        const d = check.getSymbolAtLocation(n)?.valueDeclaration; if (d) { t = "local@" + out.length * 0 + "#" + d.pos; locals++; }
      }
      out.push(t);
    }
    n.getChildren(sf).forEach(walk);
  })(sf);
  return { out, locals };
}
const [, , , a, b, ...put] = process.argv, x = program(a, []), y = program(b, put);
const at = x.out.findIndex((t, i) => t !== y.out[i]);
console.log(`words: ${x.out.length} and ${y.out.length}; of them names of local variables: ${x.locals} and ${y.locals}`);
console.log(at < 0 && x.out.length === y.out.length ? "the same program, but for the names of local variables" : `DIFFERENT at ${at}: ${x.out.slice(at - 3, at + 4).join(" ")} | ${y.out.slice(at - 3, at + 4).join(" ")}`);
