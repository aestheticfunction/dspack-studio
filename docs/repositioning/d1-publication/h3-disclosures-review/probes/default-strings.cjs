// A second, independent look at the default artifact: every string and template literal in every script, and the text of
// every page, main's against the candidate's. Names and ids made by the build are set aside by pattern.
const { readdirSync, readFileSync } = require("node:fs"); const { join } = require("node:path");
const acorn = require(require.resolve("next/dist/compiled/acorn", { paths: [join(process.cwd(), "apps/composer")] }));
const all = (d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name.endsWith(".js")).map((f) => join(f.parentPath, f.name));
const words = (d) => { const bag = new Map(); let n = 0;
  for (const f of all(d)) for (const t of acorn.tokenizer(readFileSync(f, "utf8"), { ecmaVersion: "latest" })) if (["string", "template"].includes(t.type.label)) { n++; const v = String(t.value).replace(/\b[0-9a-f]{16}\b/g, "<hash>"); bag.set(v, (bag.get(v) ?? 0) + 1); }
  return { bag, n }; };
const [a, b] = [words(process.argv[2]), words(process.argv[3])];
const diff = [...new Set([...a.bag.keys(), ...b.bag.keys()])].filter((k) => a.bag.get(k) !== b.bag.get(k));
console.log(`literals: main ${a.n}, candidate ${b.n}; ${a.bag.size} and ${b.bag.size} distinct; differing: ${diff.length}`); diff.slice(0, 10).forEach((d) => console.log("  ", JSON.stringify(d).slice(0, 160)));
const text = all(process.argv[3]).map((f) => readFileSync(f, "utf8")).join("\n");
for (const s of ["on its provider", "Cloudflare measures visits", "This pilot", "you have kept", "Your projects are saved in this browser", "agent’s own address", "Try again and Change it"]) console.log(`  in the candidate's default artifact: "${s}": ${text.includes(s)}`);
