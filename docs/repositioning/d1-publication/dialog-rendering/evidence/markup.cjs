/**
 * Dialog correction: every shadcn/ui and Astryx reference surface's canvas frame, main (before) vs corrected (after),
 * default build. For a frame that differs, the innermost components (data-a2ui-id wrappers) whose markup differs.
 * React's generated ids (useId) are numbered per page, so they are renamed in order of appearance before comparing.
 * node markup.cjs <repo> <outFile>
 */
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const [repo, outFile] = process.argv.slice(2);
const B = { before: { dir: "out-dlg-before", port: 3411 }, after: { dir: "out-dlg-after", port: 3412 } };
const servers = [];
async function serve(b) {
  servers.push(spawn("node", ["e2e/serve-composer.mjs"], { cwd: repo, env: { ...process.env, PORT: String(b.port), COMPOSER_OUT_DIR: b.dir }, stdio: "ignore" }));
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${b.port}/`)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 200)); }
}
const ID = /«r[0-9a-z]+»|_r_[0-9a-z]+_|:r[0-9a-z]+:/g;
function normalize(html) { const seen = new Map(); return html.replace(ID, (m) => { if (!seen.has(m)) seen.set(m, `«id${seen.size}»`); return seen.get(m); }); }
async function grab(browser, build, source, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${B[build].port}/`);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-name").fill("Markup");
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
    await page.waitForTimeout(100);
    out[id] = await page.evaluate(() => {
      const f = document.querySelector('[data-project-canvas="composer"]');
      const parts = {};
      for (const el of f.querySelectorAll("[data-a2ui-id]")) parts[el.getAttribute("data-a2ui-id")] = { html: el.outerHTML, inner: el.querySelectorAll("[data-a2ui-id]").length };
      return { html: f.outerHTML, parts };
    });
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
      const a = await grab(browser, "before", source, width), b = await grab(browser, "after", source, width);
      for (const id of Object.keys(a)) {
        const same = normalize(a[id].html) === normalize(b[id].html);
        let note = "";
        if (!same) {
          const differ = Object.keys(a[id].parts).filter((k) => !b[id].parts[k] || normalize(a[id].parts[k].html) !== normalize(b[id].parts[k].html));
          // innermost: a differing component none of whose descendant components differ
          const inner = differ.filter((k) => !differ.some((j) => j !== k && a[id].parts[k].html.includes(`data-a2ui-id="${j}"`)));
          note = `components whose own markup differs: ${inner.join(", ")}`;
        }
        rows.push(`${width}\t${source}\t${id}\tmarkup ${same ? "identical" : "DIFFERS"} (${a[id].html.length} → ${b[id].html.length} chars)${note ? "\t" + note : ""}`);
      }
    }
  } finally { await browser.close(); for (const s of servers) s.kill(); }
  fs.writeFileSync(outFile, rows.join("\n") + "\n");
  console.log(rows.join("\n"));
})();
