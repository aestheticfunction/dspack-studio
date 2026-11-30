import { Miniflare } from "miniflare";
import { writeFileSync } from "node:fs";
const mode = process.argv[2];
const flags = (process.argv[3] ?? "nodejs_compat").split(",").filter(Boolean);
const date = process.argv[4] ?? "2026-07-01";
const mf = new Miniflare({ modules: true, scriptPath: `dist/${mode}.mjs`, compatibilityDate: date, compatibilityFlags: flags });
try {
  const res = await mf.dispatchFetch("http://probe/");
  const text = await res.text();
  writeFileSync(`out-${mode}${process.argv[5] ?? ""}.json`, text);
  const j = JSON.parse(text);
  const r = j.result ?? {};
  const keys = Object.keys(r).filter((k) => k.includes("@"));
  console.log(JSON.stringify({ mode: j.mode, flags, date, startupError: j.startupError, startupMs: j.startupMs, fatal: r.fatal, usable: r.usable, ok: keys.filter((k) => r[k].ok === true).length, notOk: keys.filter((k) => r[k].ok === false).map((k) => k), errors: [...new Set(keys.filter((k) => r[k].error).map((k) => r[k].error))], errorCount: keys.filter((k) => r[k].error).length }, null, 1));
} catch (e) { console.log("DISPATCH ERROR", String(e?.message ?? e).slice(0, 800)); }
await mf.dispose();
