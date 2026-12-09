// V6.0 current-state detail: what sits above a result on Build's stage, a Catalog component page, and the chrome above a
// storyboard on a phone. Same server and set-up as shoot-current.cjs:
//   node docs/repositioning/d1-publication/v6/current/shoot-detail.cjs
"use strict";
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.env.BASE || "http://127.0.0.1:3316";
const OUT = path.join(__dirname, "screens");
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const ROOT = path.resolve(__dirname, "../../../../..");
const contract = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, "packages/contracts", f), "utf8"));
const SHADCN = contract("shadcn-v3.dspack.json");
const screen = (from, id, name) => ({ ...SHADCN.examples.find((e) => e.id === from), id, name });
const measured = [];

async function page(browser, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await p.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await p.addInitScript((v) => localStorage.getItem("composer.experimental.workspace.onboarding") || localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
  await p.goto(BASE + "/");
  await p.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  await p.getByTestId("nav-projects").click();
  await p.getByTestId("new-project-open").click();
  await p.getByTestId("new-project-name").fill("Benefits enrollment");
  await p.getByTestId("new-source-shadcn").click();
  await p.getByTestId("new-project-create").click();
  await p.getByTestId("build-frame").waitFor();
  return p;
}
const jpg = (p, name, opts = {}) => p.screenshot({ path: path.join(OUT, `${name}.jpg`), type: "jpeg", quality: 82, ...opts });

async function run() {
  const browser = await chromium.launch();
  try {
    // 1. A replayed result on the stage: what the stage holds above and below it.
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const p = await page(browser, w, h);
      await p.locator('[data-testid^="starter-ex."]').nth(1).click();
      await p.waitForTimeout(2500);
      const m = await p.evaluate(() => {
        const stage = document.querySelector('[data-testid="bw-stage"]');
        const turn = document.querySelector('[data-testid^="build-turn-"]');
        const scroller = (() => { let e = turn; while (e && e !== document.body) { const s = getComputedStyle(e); if (/(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight) return e; e = e.parentElement; } return document.scrollingElement; })();
        const top = turn ? turn.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop : null;
        const heads = [...(stage ?? document).querySelectorAll("h1, h2")].filter((x) => !x.closest('[aria-hidden="true"]')).map((x) => `${x.tagName}:${x.textContent.trim().slice(0, 40)}`);
        const keep = [...document.querySelectorAll("button")].filter((b) => /^Keep/.test(b.textContent.trim()) && b.offsetParent).map((b) => b.textContent.trim());
        return { resultTopInStage: Math.round(top ?? -1), stageScrollHeight: scroller.scrollHeight, headings: heads.slice(0, 12), keepButtons: keep };
      });
      measured.push({ name: `result-${w}`, ...m });
      await p.evaluate(() => { const t = document.querySelector('[data-testid^="build-turn-"]'); let e = t; while (e && e !== document.body) { const s = getComputedStyle(e); if (/(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight) { e.scrollTop = 0; break; } e = e.parentElement; } scrollTo(0, 0); });
      await p.waitForTimeout(300);
      await jpg(p, `13-build-above-the-result-${w}`);
      await p.context().close();
    }

    // 2. A Catalog component page, and its whole length.
    {
      const p = await page(browser, 1440, 900);
      await p.getByTestId("nav-design-system").click();
      await p.getByTestId("inventory-button").click();
      await p.waitForTimeout(800);
      await jpg(p, "06-design-system-component-1440");
      const hgt = await p.evaluate(() => document.documentElement.scrollHeight);
      measured.push({ name: "component-page-1440", pageHeight: hgt });
      await p.context().close();
    }

    // 3. A kept journey on a phone: how much of the window the chrome takes above the storyboard, with the notice.
    {
      const p = await page(browser, 390, 844);
      const id = await p.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") || "[]").at(-1) || {}).id);
      await p.evaluate(
        ({ id, screens }) => {
          localStorage.setItem(`composer.project.examples.${id}`, JSON.stringify(screens));
          localStorage.setItem(
            `composer.project.flows.${id}`,
            JSON.stringify([{ id: "flow.onboard", name: "Bring a new customer on board", steps: [
              { id: "invite", title: "Invite a teammate", surfaceId: "ex.kept-invite" },
              { id: "notify", title: "Choose how to hear from us", surfaceId: "ex.kept-notify" },
              { id: "expense", title: "Submit the first expense", surfaceId: "ex.kept-expense" },
            ] }]),
          );
        },
        { id, screens: [screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate"), screen("ex.notification-preferences", "ex.kept-notify", "Notification settings"), screen("ex.expense-report-form", "ex.kept-expense", "Expense report")] },
      );
      await p.reload();
      await p.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
      await p.getByTestId("build-frame").waitFor();
      await p.getByTestId("bw-list").waitFor({ state: "attached" });
      const item = p.getByTestId("bw-journey-flow.onboard");
      if (!(await item.isVisible())) await p.getByTestId("bw-toggle-list").click();
      await item.click();
      if (await p.getByTestId("bw-list-close").isVisible()) await p.getByTestId("bw-list-close").click();
      await p.waitForTimeout(1500);
      const m = await p.evaluate(() => {
        const strip = document.querySelector('[data-testid="bw-strip"]');
        const art = document.querySelector('[data-testid="bw-artboard"], [data-testid="bw-stage"]');
        return { stripTop: Math.round(strip?.getBoundingClientRect().top ?? -1), artboardTop: Math.round(art?.getBoundingClientRect().top ?? -1), height: innerHeight };
      });
      measured.push({ name: "storyboard-390-with-notice", ...m });
      await jpg(p, "14-storyboard-with-notice-390");
      await p.context().close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(__dirname, "measured-detail.json"), JSON.stringify(measured, null, 1) + "\n");
  for (const m of measured) console.log(JSON.stringify(m));
}
run().catch((e) => { console.error(e); process.exit(1); });
