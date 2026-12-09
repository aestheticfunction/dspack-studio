/**
 * Dialog correction: axe (WCAG 2.0–2.2 A/AA) over the canvas frame of every surface the correction changes, main vs
 * corrected, default build, 1440 px; and the invitation dialog dismissed and reopened. node axe.cjs <repo> <outFile>
 */
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const [repo, outFile] = process.argv.slice(2);
const AxeBuilder = require(require.resolve("@axe-core/playwright", { paths: [repo] })).default;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const CANVAS = '[data-project-canvas="composer"]';
const B = { before: { dir: "out-dlg-before", port: 3441 }, after: { dir: "out-dlg-after", port: 3442 } };
const servers = [];
async function serve(b) {
  servers.push(spawn("node", ["e2e/serve-composer.mjs"], { cwd: repo, env: { ...process.env, PORT: String(b.port), COMPOSER_OUT_DIR: b.dir }, stdio: "ignore" }));
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${b.port}/`)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 200)); }
}
const describe = (r) => r.violations.map((v) => `${v.id}(${v.nodes.length}: ${v.nodes.map((n) => n.target.join(" ")).map((t) => t.replace(/^.*\[data-project-canvas="composer"\]\s*/, "").slice(-60)).join(" | ")})`).join("; ") || "none";
const ids = ["ex.invite-teammates-dialog", "ex.expense-report-form", "ex.delete-project-confirmation", "ex.notification-preferences", "ex.order-detail-summary", "ex.customer-context-sheet", "ex.import-run-status"];
(async () => {
  await serve(B.before); await serve(B.after);
  const browser = await chromium.launch();
  const rows = [];
  try {
    for (const build of ["before", "after"]) {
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
      for (const id of ids) {
        await page.getByTestId(`surface-${id}`).click();
        await page.waitForFunction((sel) => (document.querySelector(sel)?.querySelectorAll("*").length ?? 0) > 5, CANVAS);
        await page.waitForTimeout(100);
        const r = await new AxeBuilder({ page }).include(CANVAS).withTags(TAGS).analyze();
        rows.push(`${build}\t${id}\tviolations: ${describe(r)}\tpasses ${r.passes.length}`);
        if (build === "after" && id === "ex.invite-teammates-dialog") {
          const canvas = page.locator(CANVAS);
          await canvas.getByRole("button", { name: "Cancel", exact: true }).click();
          await canvas.getByRole("dialog").waitFor({ state: "hidden" });
          const d = await new AxeBuilder({ page }).include(CANVAS).withTags(TAGS).analyze();
          rows.push(`${build}\t${id} (dismissed)\tviolations: ${describe(d)}\tpasses ${d.passes.length}`);
          await canvas.getByRole("button", { name: "Invite people", exact: true }).click();
          await canvas.getByRole("dialog").waitFor();
          const o = await new AxeBuilder({ page }).include(CANVAS).withTags(TAGS).analyze();
          rows.push(`${build}\t${id} (reopened)\tviolations: ${describe(o)}\tpasses ${o.passes.length}\taria rules passed: ${o.passes.filter((p) => /aria|button-name|nested-interactive|landmark|region/.test(p.id)).map((p) => p.id).join(", ")}`);
        }
      }
      await ctx.close();
    }
  } finally { await browser.close(); for (const s of servers) s.kill(); }
  fs.writeFileSync(outFile, rows.join("\n") + "\n");
  console.log(rows.join("\n"));
})();
