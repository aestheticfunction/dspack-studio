// V6.0 current-state capture: the experimental build as merged at f0d1754 (V5), every destination V6 touches.
// Run from a checkout with node_modules, against `COMPOSER_OUT_DIR=out-experimental PORT=3316 node e2e/serve-composer.mjs`:
//   node docs/repositioning/d1-publication/v6/current/shoot-current.cjs
// Agent-free and local: every /api request is refused except the model list, which offers the scripted Build only.
// Writes JPEGs (quality 82) beside this file under screens/, and prints what it measured.
"use strict";
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.env.BASE || "http://127.0.0.1:3316";
const OUT = path.join(__dirname, "screens");
fs.mkdirSync(OUT, { recursive: true });
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const SIZES = { 1440: { width: 1440, height: 900 }, 1024: { width: 1024, height: 768 }, 820: { width: 820, height: 1180 }, 390: { width: 390, height: 844 } };
const measured = [];

async function page(browser, size, opts = {}) {
  const ctx = await browser.newContext({ viewport: SIZES[size], deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await p.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: opts.models ?? ["scripted"] }) }));
  if (opts.onboarded !== false)
    await p.addInitScript((v) => {
      if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
    }, DISMISSED);
  await p.goto(BASE + "/");
  await p.getByTestId("app-bar").waitFor();
  await p.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  return p;
}

async function shot(p, name) {
  await p.waitForTimeout(400);
  const m = await p.evaluate(() => {
    const bar = document.querySelector('[data-testid="app-bar"]');
    const notice = [...document.querySelectorAll('[role="status"], .af-notice, [data-testid="notice"]')].find((n) => /Opened/.test(n.textContent || ""));
    const r = notice?.getBoundingClientRect();
    return {
      sideways: document.documentElement.scrollWidth - innerWidth,
      bar: Math.round(bar?.getBoundingClientRect().height ?? 0),
      notice: r && r.height > 0 ? Math.round(r.height) : 0,
      noticeText: notice?.textContent?.trim().slice(0, 90) ?? "",
      h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()).slice(0, 3),
    };
  });
  measured.push({ name, ...m });
  await p.screenshot({ path: path.join(OUT, `${name}.jpg`), type: "jpeg", quality: 82 });
}

async function lightAppearance(p) {
  await p.getByTestId("nav-settings").click();
  await p.getByTestId("theme-neutral-light").click();
  await p.waitForTimeout(300);
}

async function newProject(p, name, source = "shadcn") {
  await p.getByTestId("nav-projects").click();
  await p.getByTestId("new-project-open").click();
  await p.getByTestId("new-project-name").fill(name);
  await p.getByTestId(`new-source-${source}`).click();
  await p.getByTestId("new-project-create").click();
  await p.getByTestId("build-frame").waitFor();
}

async function run() {
  const browser = await chromium.launch();
  try {
    // 1. Projects: the first visit, before onboarding is dismissed, and with projects.
    for (const w of [1440, 390]) {
      const p = await page(browser, w, { onboarded: false });
      await shot(p, `01-projects-first-visit-${w}`);
      await p.context().close();
    }

    // 2. Build on a new project: the first run, the notice, a result not kept, the kept screen. Dark, then light.
    for (const [w, light] of [[1440, false], [1024, false], [820, false], [390, false], [1440, true], [390, true]]) {
      const p = await page(browser, w);
      const tag = `${w}${light ? "-light" : ""}`;
      if (light) await lightAppearance(p);
      await newProject(p, "Benefits enrollment");
      await shot(p, `02-build-first-run-${tag}`);
      if (w === 1440 || w === 390) {
        await p.getByTestId("build-frame").evaluate((el) => el.scrollIntoView());
        const starter = p.locator('[data-testid^="starter-ex."]').nth(1);
        await starter.scrollIntoViewIfNeeded();
        await starter.click();
        await p.getByTestId("bw-unkept").waitFor({ timeout: 20000 }).catch(() => {});
        await p.waitForTimeout(1500);
        await shot(p, `03-build-result-not-kept-${tag}`);
        await p.evaluate(() => scrollTo(0, 0));
        await p.locator("main").evaluate((el) => el.scrollTo?.(0, 0)).catch(() => {});
        if (!light) {
          const fp = await p.evaluate(() => document.body.scrollHeight);
          await p.screenshot({ path: path.join(OUT, `03b-build-result-not-kept-full-${tag}.jpg`), type: "jpeg", quality: 82, fullPage: true });
          measured.push({ name: `03b-build-result-not-kept-full-${tag}`, pageHeight: fp });
        }
      }
      await p.context().close();
    }

    // 3. Compositions, Design system (Catalog, a component, Governance, Checks), Export and Settings, on the project.
    for (const [w, light] of [[1440, false], [820, false], [390, false], [1440, true]]) {
      const p = await page(browser, w);
      const tag = `${w}${light ? "-light" : ""}`;
      if (light) await lightAppearance(p);
      await newProject(p, "Benefits enrollment");
      await p.getByTestId("nav-compositions").click();
      await p.waitForTimeout(800);
      await shot(p, `04-compositions-${tag}`);
      await p.getByTestId("nav-design-system").click();
      await p.waitForTimeout(600);
      await shot(p, `05-design-system-catalog-${tag}`);
      if (w === 1440 && !light) {
        const full = path.join(OUT, `05b-design-system-catalog-full-${tag}.jpg`);
        await p.screenshot({ path: full, type: "jpeg", quality: 82, fullPage: true });
        const open = p.locator('[data-testid^="inventory-open-"], [data-testid^="component-"]').first();
        if (await open.count()) {
          await open.click().catch(() => {});
          await p.waitForTimeout(600);
          await shot(p, `06-design-system-component-${tag}`);
          await p.screenshot({ path: path.join(OUT, `06b-design-system-component-full-${tag}.jpg`), type: "jpeg", quality: 82, fullPage: true });
          await p.getByTestId("nav-design-system").click();
        }
      }
      await p.getByTestId("nav-governance").click().catch(() => {});
      await p.waitForTimeout(600);
      await shot(p, `07-design-system-governance-${tag}`);
      await p.getByTestId("nav-validate").click().catch(() => {});
      await p.waitForTimeout(1200);
      await shot(p, `08-design-system-checks-${tag}`);
      if (w === 1440 && !light) await p.screenshot({ path: path.join(OUT, `08b-design-system-checks-full-${tag}.jpg`), type: "jpeg", quality: 82, fullPage: true });
      await p.context().close();
    }

    // 4. The Sample: Library, Playground and Agents (not connected).
    for (const [w, light] of [[1440, false], [390, false], [1440, true]]) {
      const p = await page(browser, w);
      const tag = `${w}${light ? "-light" : ""}`;
      if (light) await lightAppearance(p);
      await p.getByTestId("nav-projects").click();
      await p.getByTestId("nav-library").click();
      await p.waitForTimeout(1500);
      await shot(p, `09-sample-compositions-${tag}`);
      for (const [id, label] of [["playground", "Playground"], ["agents", "Agents"]]) {
        const tab = p.getByRole("link", { name: label, exact: true }).or(p.getByRole("button", { name: label, exact: true })).or(p.getByRole("tab", { name: label, exact: true }));
        if (await tab.count()) {
          await tab.first().click();
          await p.waitForTimeout(1200);
          await shot(p, `10-sample-${id}-${tag}`);
        }
      }
      await p.context().close();
    }

    // 5. Projects with a project, and Settings.
    {
      const p = await page(browser, 1440);
      await newProject(p, "Benefits enrollment");
      await p.getByTestId("nav-projects").click();
      await p.waitForTimeout(500);
      await shot(p, "11-projects-with-one-1440");
      await p.getByTestId("nav-settings").click();
      await p.waitForTimeout(500);
      await shot(p, "12-settings-1440");
      await p.context().close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(__dirname, "measured.json"), JSON.stringify(measured, null, 1) + "\n");
  for (const m of measured) console.log(JSON.stringify(m));
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
