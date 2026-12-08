/**
 * Dialog correction: before (main) and after (corrected) screens, default build, at device scale 2.
 * node screens.cjs <repo> <screensDir>
 */
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const crypto = require("node:crypto");
const [repo, dir] = process.argv.slice(2);
const B = { before: { dir: "out-dlg-before", port: 3431 }, after: { dir: "out-dlg-after", port: 3432 } };
const CANVAS = '[data-project-canvas="composer"]';
const servers = [];
const log = [];
async function serve(b) {
  servers.push(spawn("node", ["e2e/serve-composer.mjs"], { cwd: repo, env: { ...process.env, PORT: String(b.port), COMPOSER_OUT_DIR: b.dir }, stdio: "ignore" }));
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${b.port}/`)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 200)); }
}
async function open(browser, build, width, height = 900) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${B[build].port}/`);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-name").fill("Dialogs");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-prompt").waitFor();
  await page.getByTestId("nav-preview").click();
  return { ctx, page };
}
async function surface(page, id) {
  await page.getByTestId("registry-shadcn").click();
  await page.getByTestId(`surface-${id}`).click();
  await page.waitForFunction((sel) => (document.querySelector(sel)?.querySelectorAll("*").length ?? 0) > 5, CANVAS);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
}
async function shot(target, name, what) {
  const file = `${dir}/${name}.jpg`;
  await target.screenshot({ path: file, type: "jpeg", quality: 85 });
  const sha = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  log.push(`${name}.jpg\t${fs.statSync(file).size} bytes\tsha256 ${sha.slice(0, 16)}\t${what}`);
}
async function journey(page) {
  await page.getByTestId("new-flow").click();
  await page.getByTestId("flow-name").fill("Bring the team in");
  await page.getByTestId("flow-step-surface").selectOption("ex.invite-teammates-dialog");
  await page.getByTestId("flow-add-step").click();
  await page.getByTestId("flow-step-title-0").fill("Invite the team");
  await page.getByTestId("flow-step-advance-0").fill("send_invitations");
  await page.getByTestId("flow-step-surface").selectOption("ex.order-detail-summary");
  await page.getByTestId("flow-add-step").click();
  await page.getByTestId("flow-step-title-1").fill("Review the order");
  await page.getByTestId("flow-save").click();
  await page.getByTestId("flow-navigator").waitFor();
  await page.getByTestId("registry-shadcn").click();
  await page.waitForFunction((sel) => (document.querySelector(sel)?.querySelectorAll("*").length ?? 0) > 5, CANVAS);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
}
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  await serve(B.before); await serve(B.after);
  const browser = await chromium.launch();
  try {
    for (const build of ["before", "after"]) {
      // The invitation dialog at 1440 and 390.
      for (const width of [1440, 390]) {
        const { ctx, page } = await open(browser, build, width, width === 390 ? 844 : 900);
        await surface(page, "ex.invite-teammates-dialog");
        await shot(page.locator(CANVAS), `${build}-${width}-invite-dialog`, build === "before" ? "the invitation dialog on main: title and body only; no trigger, description, Cancel or Send invitations" : "the invitation dialog corrected: its trigger, description, body, Cancel (outlined) and Send invitations (primary)");
        if (build === "after" && width === 1440) {
          const canvas = page.locator(CANVAS);
          await canvas.getByRole("button", { name: "Invite people", exact: true }).focus();
          await page.keyboard.press("Enter");
          await page.keyboard.press("Tab");
          await page.keyboard.press("Enter");
          await page.waitForTimeout(100);
          await shot(canvas, `after-1440-invite-dialog-dismissed`, "after Cancel, by keyboard: the dialog is hidden, focus is on its trigger (aria-expanded false), nothing dispatched");
          await page.keyboard.press("Space");
          await canvas.getByRole("combobox", { name: "Role" }).selectOption({ label: "Editor — can change project settings" });
          await page.waitForTimeout(100);
          await shot(canvas, `after-1440-invite-dialog-reopened`, "the trigger reopens it with focus on its first control, Role; the choice made in it stays");
        }
        await ctx.close();
      }
      // The other surfaces whose buttons the catalog calls `default`, at 1440.
      for (const [id, name, what] of [
        ["ex.expense-report-form", "expense-report", "Save draft (`default`) and Submit for approval (omitted, so primary)"],
        ["ex.delete-project-confirmation", "delete-project", "the page's Cancel (`default`) beside the confirmation, which is not changed"],
        ["ex.order-detail-summary", "order-detail", "Download invoice and Start a return, both `default`"],
        ["ex.customer-context-sheet", "customer-context", "Open full profile (`default`), inside the Sheet the default build draws as a wireframe: outlined, in its own ink"],
      ]) {
        // Tall enough that the whole frame is painted: the preview pane clips what is below the viewport.
        const { ctx, page } = await open(browser, build, 1440, 1800);
        await surface(page, id);
        await shot(page.locator(CANVAS), `${build}-1440-${name}`, `${build === "before" ? "main" : "corrected"}: ${what}`);
        await ctx.close();
      }
      // The journey through the dialog's action.
      {
        const { ctx, page } = await open(browser, build, 1440, 1800);
        await journey(page);
        // From the journey's step navigator down through the whole canvas and the action log under it.
        const region = () => page.evaluate((sel) => {
          const top = document.querySelector('[data-testid="flow-navigator"]').getBoundingClientRect().top + scrollY - 12;
          const parts = [document.querySelector(sel), document.querySelector('[data-testid="action-log"]')].filter(Boolean);
          const bottom = Math.max(...parts.map((e) => e.getBoundingClientRect().bottom + scrollY)) + 12;
          return { x: 0, y: top, width: innerWidth, height: bottom - top };
        }, CANVAS);
        const clipShot = async (name, what) => { const clip = await region(); await shot({ screenshot: (o) => page.screenshot({ ...o, clip, fullPage: true }) }, name, what); };
        await clipShot(`${build}-1440-journey-step-1`, build === "before" ? "the journey's first step on main: the dialog has no Send invitations, so nothing moves it on" : "the journey's first step corrected: Send invitations is drawn");
        if (build === "after") {
          await page.locator(CANVAS).getByRole("button", { name: "Send invitations" }).click();
          await page.getByTestId("flow-step-step.review-the-order").waitFor();
          await page.waitForFunction(() => document.querySelector('[data-testid="flow-step-step.review-the-order"]')?.className.includes("st-btn--active"));
          await page.waitForTimeout(150);
          await clipShot(`after-1440-journey-step-2`, "after Send invitations: send_invitations dispatched, and the journey is on its second step, Review the order");
        }
        await ctx.close();
      }
    }
  } finally { await browser.close(); for (const s of servers) s.kill(); }
  fs.writeFileSync(`${dir}/screens.txt`, log.join("\n") + "\n");
  console.log(log.join("\n"));
})();
