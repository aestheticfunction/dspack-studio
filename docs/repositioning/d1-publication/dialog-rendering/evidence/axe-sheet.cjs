const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const [repo] = process.argv.slice(2);
const AxeBuilder = require(require.resolve("@axe-core/playwright", { paths: [repo] })).default;
const CANVAS = '[data-project-canvas="composer"]';
const B = { before: { dir: "out-dlg-before", port: 3451 }, after: { dir: "out-dlg-after", port: 3452 } };
const servers = [];
async function serve(b) {
  servers.push(spawn("node", ["e2e/serve-composer.mjs"], { cwd: repo, env: { ...process.env, PORT: String(b.port), COMPOSER_OUT_DIR: b.dir }, stdio: "ignore" }));
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${b.port}/`)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 200)); }
}
(async () => {
  await serve(B.before); await serve(B.after);
  const browser = await chromium.launch();
  try {
    for (const build of ["before", "after"]) for (let run = 0; run < 2; run++) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(`http://localhost:${B[build].port}/`);
      await page.getByTestId("nav-projects").click();
      await page.getByTestId("new-project-name").fill("Axe");
      await page.getByTestId("new-source-shadcn").click();
      await page.getByTestId("new-project-create").click();
      await page.getByTestId("build-prompt").waitFor();
      await page.getByTestId("nav-preview").click();
      await page.getByTestId("registry-shadcn").click();
      await page.getByTestId("surface-ex.customer-context-sheet").click();
      await page.waitForFunction((sel) => (document.querySelector(sel)?.querySelectorAll("*").length ?? 0) > 5, CANVAS);
      await page.waitForTimeout(run ? 1500 : 100);
      const r = await new AxeBuilder({ page }).include(CANVAS).withTags(["wcag2aa"]).analyze();
      const cc = r.violations.find((v) => v.id === "color-contrast");
      console.log(`${build} wait=${run ? 1500 : 100}ms: ${cc ? cc.nodes.length : 0} nodes`);
      for (const n of cc?.nodes ?? []) if (/leading-6/.test(n.html)) console.log("   ", n.html.slice(0, 160), "\n    ", n.any.map((a) => a.message).join(" "));
      const lead = await page.locator(`${CANVAS} .leading-6`).evaluateAll((els) => els.map((e) => ({ text: e.textContent.slice(0, 60), color: getComputedStyle(e).color, op: getComputedStyle(e).opacity })));
      console.log("    .leading-6 elements:", JSON.stringify(lead));
      await ctx.close();
    }
  } finally { await browser.close(); for (const s of servers) s.kill(); }
})();
