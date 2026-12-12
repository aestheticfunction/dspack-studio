// F2-BB1: attribute every changed value between the committed block-bench record and the regenerated one.
import { readFileSync } from "node:fs";
const [before, after, uncorrected] = process.argv.slice(2, 5).map((p) => JSON.parse(readFileSync(p, "utf8")));
const leaves = (v, path, out) => { if (v && typeof v === "object") { for (const [k, x] of Object.entries(v)) leaves(x, path ? `${path}.${k}` : k, out); } else out.set(path, v); return out; };
const ref = (r, id) => r.references.find((x) => x.reference === id);
console.log(`top level: benchVersion ${before.benchVersion} -> ${after.benchVersion}; a2uiChecks ${JSON.stringify(before.a2uiChecks)} -> ${JSON.stringify(after.a2uiChecks)}`);
for (const id of ["shadcn-v3", "astryx"]) {
  const a = ref(before, id), b = ref(after, id);
  console.log(`\n== ${id}`);
  for (const kind of ["generation", "planning"]) {
    const ra = a.requests[kind], rb = b.requests[kind];
    const changed = ra.filter((x, i) => x.bodySha256 !== rb[i].bodySha256).length;
    const bytes = (rs) => rs.reduce((n, x) => n + x.bodyBytes, 0), toks = (rs) => rs.reduce((n, x) => n + x.modelInput.totalTokens, 0);
    console.log(`requests.${kind}: ${changed} of ${ra.length} request records changed; bytes ${bytes(ra)} -> ${bytes(rb)} (${bytes(rb) - bytes(ra) >= 0 ? "+" : ""}${bytes(rb) - bytes(ra)}, ${(100 * (bytes(rb) - bytes(ra)) / bytes(ra)).toFixed(3)}%); tokens ${toks(ra)} -> ${toks(rb)} (${toks(rb) - toks(ra) >= 0 ? "+" : ""}${toks(rb) - toks(ra)})`);
    if (kind === "generation") for (const [i, x] of ra.entries()) if (x.bodySha256 !== rb[i].bodySha256) console.log(`  ${x.intent} ${x.mode}: ${x.bodySha256.slice(0, 12)} -> ${rb[i].bodySha256.slice(0, 12)}; bytes ${x.bodyBytes} -> ${rb[i].bodyBytes} (+${rb[i].bodyBytes - x.bodyBytes}); tokens ${x.modelInput.totalTokens} -> ${rb[i].modelInput.totalTokens} (+${rb[i].modelInput.totalTokens - x.modelInput.totalTokens})`);
  }
  for (const section of ["outputs", "drafts", "parity", "leak"]) {
    if (!a[section]) continue;
    const la = leaves(a[section], "", new Map()), lb = leaves(b[section], "", new Map());
    const keys = [...new Set([...la.keys(), ...lb.keys()])].filter((k) => la.get(k) !== lb.get(k));
    console.log(`${section}: ${keys.length} values differ`);
    for (const k of keys) { const row = Array.isArray(a[section]) ? a[section][Number(k.split(".")[0])] : undefined; console.log(`  ${row ? (row.example ?? row.block) + " " : ""}${k.split(".").slice(row ? 1 : 0).join(".")}: ${JSON.stringify(la.get(k))} -> ${JSON.stringify(lb.get(k))}`); }
  }
  // Gate verdicts: every recorded A1-A3 value, before and after.
  const verdicts = (r) => { const out = new Map(); for (const section of ["outputs", "drafts"]) for (const row of r[section]) if (row.a2ui?.gates) for (const [v, g] of Object.entries(row.a2ui.gates)) for (const [gate, pass] of Object.entries(g)) out.set(`${section}:${row.example ?? row.block}:${v}:${gate}`, pass); if (r.leak) for (const row of r.leak.rows) if (row.a2ui?.gates) for (const [v, g] of Object.entries(row.a2ui.gates)) for (const [gate, pass] of Object.entries(g)) out.set(`leak:${row.fixture}#${row.attempt}:${v}:${gate}`, pass); return out; };
  const va = verdicts(a), vb = verdicts(b);
  const moved = [...vb.keys()].filter((k) => va.get(k) !== vb.get(k));
  console.log(`A2UI gate verdicts: ${vb.size} recorded; ${[...vb.values()].filter((x) => x === true).length} pass, ${[...vb.values()].filter((x) => x === false).length} fail, ${[...vb.values()].filter((x) => x !== true && x !== false).length} not executed; ${moved.length} differ from the committed record${moved.length ? ": " + moved.join(", ") : ""}`);
  if (uncorrected) { const vu = verdicts(ref(uncorrected, id)); const fixed = [...vb.keys()].filter((k) => vu.get(k) !== vb.get(k)); console.log(`against the uncorrected cross-version check on the same toolchain and contract: ${fixed.length} verdict(s) differ${fixed.length ? ": " + fixed.map((k) => `${k} ${vu.get(k)} -> ${vb.get(k)}`).join(", ") : ""}`); }
}
