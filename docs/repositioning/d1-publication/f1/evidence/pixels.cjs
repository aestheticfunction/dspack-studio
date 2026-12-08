/** F1: every reference surface's frame, unfixed vs fixed default build, pixel by pixel. node pixels.cjs <repo> <outFile> */
const { chromium } = require("playwright");
const { spawn, execFileSync } = require("node:child_process");
const fs = require("node:fs");
const [repo, outFile] = process.argv.slice(2);
const B = { before: { dir: "out-f1-before", port: 3401 }, after: { dir: "out-f1-after", port: 3402 } };
const servers = [];
const tmp = fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(), "f1-px-"));
async function serve(b) {
  servers.push(spawn("node", ["e2e/serve-composer.mjs"], { cwd: repo, env: { ...process.env, PORT: String(b.port), COMPOSER_OUT_DIR: b.dir }, stdio: "ignore" }));
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${b.port}/`)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 200)); }
}
async function frames(browser, build, source, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${B[build].port}/`);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-name").fill("Pixels");
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-prompt").waitFor();
  await page.getByTestId("nav-preview").click();
  await page.getByTestId(`registry-${source}`).click();
  const ids = await page.locator('[data-testid^="surface-ex."]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").slice(8)));
  const out = {};
  for (const id of ids) {
    await page.getByTestId(`surface-${id}`).click();
    await page.waitForFunction(() => (document.querySelector('[data-project-canvas="composer"]')?.querySelectorAll("*").length ?? 0) > 5);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const f = page.locator('[data-project-canvas="composer"]');
    const file = `${tmp}/${build}-${Math.random().toString(36).slice(2,6)}-${source}-${width}-${id}.png`;
    await f.screenshot({ path: file });
    out[id] = { file, overflow: await f.evaluate((e) => e.scrollWidth - e.clientWidth) };
  }
  await ctx.close();
  return out;
}
(async () => {
  await serve(B.before); await serve(B.after);
  const browser = await chromium.launch();
  const rows = [];
  try {
    for (const width of [1440, 390]) for (const source of ["shadcn", "astryx"]) {
      const [pa, pb] = (process.env.PAIR ?? "before,after").split(","); const a = await frames(browser, pa, source, width), b = await frames(browser, pb, source, width);
      for (const id of Object.keys(a)) {
        const r = JSON.parse(execFileSync("python3", ["-I", "-c", `
import sys, json
from PIL import Image, ImageChops
a=Image.open(sys.argv[1]).convert('RGB'); b=Image.open(sys.argv[2]).convert('RGB')
if a.size!=b.size: print(json.dumps({"size":[a.size,b.size]})); sys.exit()
d=ImageChops.difference(a,b); px=[p for p in d.get_flattened_data() if p!=(0,0,0)] if hasattr(d,'get_flattened_data') else [p for p in d.getdata() if p!=(0,0,0)]
print(json.dumps({"size":a.size,"pixels":len(px),"max":max([max(p) for p in px],default=0)}))`, a[id].file, b[id].file]).toString());
        rows.push(`${width}\t${source}\t${id}\tframe ${r.size}\toverflow before ${a[id].overflow} after ${b[id].overflow}\t${r.pixels === undefined ? "SIZE DIFFERS" : r.pixels === 0 ? "identical" : `${r.pixels} px differ, at most ${r.max}/255`}`);
      }
    }
  } finally { await browser.close(); for (const s of servers) s.kill(); }
  fs.writeFileSync(outFile, rows.join("\n") + "\n");
  console.log(rows.join("\n"));
})();
