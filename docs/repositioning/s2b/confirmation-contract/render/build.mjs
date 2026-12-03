/**
 * Builds one self-contained page per emitted confirmation in ./emitted into ./pages, bundling page.tsx with Composer's
 * own canvas, renderers and Astryx CSS. The same bundling as docs/repositioning/spikes/r1a-host/build.mjs ("Composer's
 * canvas"), with the workspace's existing esbuild; nothing is installed.
 */
import { createRequire } from "node:module";
import { mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../../../../..");
const composer = `${repo}/apps/composer`;
const { build } = createRequire(`${repo}/apps/authority/package.json`)("esbuild");

// One React and one Astryx, Composer's own: the renderer files live in the workspace, so their bare imports of these
// packages are re-resolved from apps/composer (each package keeps its export map).
const PINNED = /^(react|react-dom|@astryxdesign\/core|@stylexjs\/stylex)(\/.*)?$/;
const pin = {
  name: "pin",
  setup(b) {
    b.onResolve({ filter: PINNED }, async (args) => {
      if (args.pluginData === "pinned") return undefined;
      const r = await b.resolve(args.path, { resolveDir: composer, kind: args.kind, pluginData: "pinned" });
      return r.errors.length ? { errors: r.errors } : { path: r.path };
    });
  },
};
const r = await build({
  entryPoints: [`${here}/page.tsx`],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  minify: true,
  write: false,
  jsx: "automatic",
  alias: { "@dspack-studio/a2ui-ingest": `${repo}/packages/a2ui-ingest/src/index.ts`, "@dspack-studio/astryx-renderers": `${repo}/packages/astryx-renderers/src/index.ts` },
  plugins: [pin],
  nodePaths: [`${composer}/node_modules`, `${repo}/packages/a2ui-ingest/node_modules`, `${repo}/packages/astryx-renderers/node_modules`],
  loader: { ".json": "json" },
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const core = realpathSync(`${composer}/node_modules/@astryxdesign/core`);
const css = readFileSync(`${core}/src/reset.css`, "utf8") + readFileSync(`${core}/dist/astryx.css`, "utf8");
mkdirSync(`${here}/pages`, { recursive: true });
const write = (name, record) => {
  const text = JSON.stringify(record);
  writeFileSync(`${here}/pages/${name}.json`, text);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name}</title><style>${css}</style></head><body><div id="root"></div><script id="case" type="application/json">${text.replace(/</g, "\\u003c")}</script><script>${js}</script></body></html>`;
  writeFileSync(`${here}/pages/${name}.html`, html);
  console.log(`${name}.html`, (html.length / 1024).toFixed(0), "KB");
};
const emitted = readdirSync(`${here}/emitted`).filter((x) => x.endsWith(".json")).sort();
for (const f of emitted) write(f.replace(/\.json$/, ""), JSON.parse(readFileSync(`${here}/emitted/${f}`, "utf8")));

// Negative controls: an honest emitted confirmation, doctored after emission the way the follow-up review's variants
// presented theirs (docs/repositioning/s2b/follow-up/probes/variants.ts), checked against the same server expectation.
// The checks must fail on each; a check that passed them would prove nothing. They never reach the authority.
const base = JSON.parse(readFileSync(`${here}/emitted/hotel-results-3-0.9.1.json`, "utf8"));
const doctor = (name, change) => {
  const record = structuredClone(base);
  const components = record.messages.flatMap((m) => m.updateComponents?.components ?? []);
  change({ list: components.find((c) => c.component === "MetadataList"), dialog: components.find((c) => c.component === "AlertDialog") });
  write(`control-${name}`, { ...record, control: name });
};
const item = (list, label) => list.items.find((x) => x.label === label);
doctor("swap", ({ list }) => { const a = item(list, "Price per night"), b = item(list, "Total"); [a.value, b.value] = [b.value, a.value]; });
doctor("contradict", ({ dialog }) => { dialog.description = dialog.description.replace(/, for [^.]*\. Payment is taken when you reserve\./, ". Free of charge."); });
doctor("missing-row", ({ list }) => { list.items = list.items.filter((x) => x.label !== "Total"); });
doctor("action-label", ({ dialog }) => { dialog.actionLabel = "Save this search"; });
