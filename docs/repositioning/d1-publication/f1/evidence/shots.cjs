/**
 * F1 before-and-after screens. Serves the unfixed default build (out-f1-before, main at 264c435) and the fixed one
 * (out-f1-after, F1's head) side by side, drives each the way a person does, and captures the viewport with the canvas
 * in view. Each capture records the page's and the frame's sideways overflow as measured at that moment.
 * Usage: node shots.cjs <repo> <outDir>
 */
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const [repo, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const BUILDS = { before: { dir: "out-f1-before", port: 3401 }, after: { dir: "out-f1-after", port: 3402 } };
const servers = [];
const log = [];

async function serve(b) {
  const p = spawn("node", ["e2e/serve-composer.mjs"], { cwd: repo, env: { ...process.env, PORT: String(b.port), COMPOSER_OUT_DIR: b.dir }, stdio: "ignore" });
  servers.push(p);
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://localhost:${b.port}/`); if (r.ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`server ${b.dir} did not start`);
}

async function open(browser, build, width, scale) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: scale, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${BUILDS[build].port}/`);
  await page.getByTestId("nav-projects").click();
  const opener = page.getByTestId("new-project-open");
  if (await opener.isVisible().catch(() => false)) await opener.click();
  await page.getByTestId("new-project-name").fill("Billing");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-prompt").waitFor();
  return { ctx, page };
}

async function preview(page, surface) {
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("registry-shadcn").click();
  await page.getByTestId(`surface-${surface}`).click();
  await page.waitForFunction(() => (document.querySelector('[data-project-canvas="composer"]')?.querySelectorAll("*").length ?? 0) > 5);
  return '[data-project-canvas="composer"]';
}

async function build(page) {
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-intent").selectOption("destructive-action");
  await page.getByTestId("build-prompt").fill("let people delete their project");
  await page.getByTestId("build-run").click();
  await page.getByTestId("build-gate-summary-1").filter({ hasText: "Follows your design-system rules" }).waitFor({ timeout: 30_000 });
  return '[data-testid="build-canvas-1"]';
}

/** Put the frame near the top of the viewport without touching the page's sideways scroll. */
async function frameInView(page, sel) {
  await page.evaluate(async (s) => {
    await document.fonts.ready;
    const f = document.querySelector(s);
    window.scrollTo(window.scrollX, Math.max(0, f.getBoundingClientRect().top + window.scrollY - 96));
  }, sel);
}

async function measure(page, sel) {
  return page.evaluate((s) => {
    const f = document.querySelector(s);
    const d = document.documentElement;
    return { pageOverflow: d.scrollWidth - d.clientWidth, pageScrollX: window.scrollX, frameOverflow: f.scrollWidth - f.clientWidth, frameScrollLeft: f.scrollLeft, frameFocusable: f.getAttribute("tabindex"), focused: document.activeElement?.textContent?.trim().slice(0, 40) ?? "" };
  }, sel);
}

async function shot(page, sel, name, note) {
  await page.waitForTimeout(150);
  const file = path.join(outDir, `${name}.jpg`);
  const buf = await page.screenshot({ type: "jpeg", quality: 85 });
  fs.writeFileSync(file, buf);
  const m = await measure(page, sel);
  const sha = createHash("sha256").update(buf).digest("hex").slice(0, 16);
  log.push(`${name}.jpg\tsha256:${sha}\tpage overflow ${m.pageOverflow}px, page scrollX ${m.pageScrollX}\tframe overflow ${m.frameOverflow}px, frame scrollLeft ${m.frameScrollLeft}, tabindex ${m.frameFocusable}\tfocus "${m.focused}"\t${note}`);
}

(async () => {
  await serve(BUILDS.before);
  await serve(BUILDS.after);
  const browser = await chromium.launch();
  try {
    // 390 px, people see these: scale 2.
    for (const [surface, short] of [["ex.delete-project-confirmation", "delete-project"], ["ex.order-detail-summary", "order-detail"], ["ex.expense-report-form", "expense-report"]]) {
      for (const b of ["before", "after"]) {
        const { ctx, page } = await open(browser, b, 390, 2);
        const sel = await preview(page, surface);
        await frameInView(page, sel);
        await shot(page, sel, `${b}-390-${short}`, "at rest");
        // Scroll the page sideways as far as it goes, the way a finger does: before, the whole page moves; after, it cannot.
        await page.evaluate(() => window.scrollTo(document.documentElement.scrollWidth, window.scrollY));
        await shot(page, sel, `${b}-390-${short}-page-swiped`, "the page scrolled sideways as far as it goes");
        await page.evaluate(() => window.scrollTo(0, window.scrollY));
        if (b === "after") {
          await page.evaluate((s) => { const f = document.querySelector(s); f.scrollLeft = f.scrollWidth; }, sel);
          await shot(page, sel, `${b}-390-${short}-canvas-scrolled`, "the canvas scrolled to its end");
          await page.evaluate((s) => { document.querySelector(s).scrollLeft = 0; }, sel);
        }
        if (short === "delete-project") {
          await page.locator(sel).getByRole("button", { name: "Keep project" }).focus();
          await page.keyboard.press("Tab");
          await frameInView(page, sel);
          await shot(page, sel, `${b}-390-${short}-tab-to-delete`, "Tab from Keep project to Delete project and all data");
        }
        await ctx.close();
      }
    }
    for (const b of ["before", "after"]) {
      const { ctx, page } = await open(browser, b, 390, 2);
      const sel = await build(page);
      await frameInView(page, sel);
      await shot(page, sel, `${b}-390-build-destructive-action`, "Build's result at rest");
      await page.evaluate(() => window.scrollTo(document.documentElement.scrollWidth, window.scrollY));
      await shot(page, sel, `${b}-390-build-destructive-action-page-swiped`, "the page scrolled sideways as far as it goes");
      await ctx.close();
    }
    // 1440 px: nothing overflows, so nothing should change. Scale 1 for an exact pixel comparison.
    for (const b of ["before", "after"]) {
      const { ctx, page } = await open(browser, b, 1440, 1);
      const sel = await preview(page, "ex.delete-project-confirmation");
      await frameInView(page, sel);
      const file = path.join(outDir, `${b}-1440-delete-project.png`);
      const buf = await page.screenshot({ type: "png" });
      fs.writeFileSync(file, buf);
      const m = await measure(page, sel);
      log.push(`${b}-1440-delete-project.png\tsha256:${createHash("sha256").update(buf).digest("hex").slice(0, 16)}\tpage overflow ${m.pageOverflow}px\tframe overflow ${m.frameOverflow}px, tabindex ${m.frameFocusable}\tat rest, 1440 px`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    for (const s of servers) s.kill();
  }
  fs.writeFileSync(path.join(outDir, "screens.txt"), log.join("\n") + "\n");
  console.log(log.join("\n"));
})().catch((e) => { for (const s of servers) s.kill(); console.error(e); process.exit(1); });
