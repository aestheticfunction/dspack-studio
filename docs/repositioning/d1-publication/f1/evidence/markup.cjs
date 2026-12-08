/** F1: the frame's markup and computed style, unfixed vs fixed, for every reference surface. node markup.cjs <repo> <out> */
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const [repo, outFile] = process.argv.slice(2);
const B = { before: { dir: "out-f1-before", port: 3401 }, after: { dir: "out-f1-after", port: 3402 } };
const servers = [];
async function serve(b) {
  servers.push(spawn("node", ["e2e/serve-composer.mjs"], { cwd: repo, env: { ...process.env, PORT: String(b.port), COMPOSER_OUT_DIR: b.dir }, stdio: "ignore" }));
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${b.port}/`)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 200)); }
}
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
      const cs = getComputedStyle(f);
      const style = [...cs].map((p) => `${p}:${cs.getPropertyValue(p)}`).sort().join(";");
      return { html: f.outerHTML, style, overflow: f.scrollWidth - f.clientWidth };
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
        const html = a[id].html === b[id].html, style = a[id].style === b[id].style;
        let note = "";
        if (!html) { let i = 0; while (a[id].html[i] === b[id].html[i]) i++; note = `first difference at ${i}: before «${a[id].html.slice(Math.max(0, i - 60), i + 80)}» after «${b[id].html.slice(Math.max(0, i - 60), i + 80)}»`; }
        if (!style) note += ` style: ${a[id].style.split(";").filter((x, k) => x !== b[id].style.split(";")[k]).slice(0, 4).join(" | ")} → ${b[id].style.split(";").filter((x, k) => x !== a[id].style.split(";")[k]).slice(0, 4).join(" | ")}`;
        rows.push(`${width}\t${source}\t${id}\toverflow ${a[id].overflow}\tmarkup ${html ? "identical" : "DIFFERS"} (${a[id].html.length} chars)\tcomputed style ${style ? "identical" : "DIFFERS"}${note ? "\t" + note : ""}`);
      }
    }
  } finally { await browser.close(); for (const s of servers) s.kill(); }
  fs.writeFileSync(outFile, rows.join("\n") + "\n");
  console.log(rows.join("\n"));
})();
