// V3 evidence: the toolbar on the long-name project at the desktop widths, in each panel configuration, and what
// narrowing the window from 1440 px with both panels open leaves (decisions 14 and 15). From the repository root, with
// the artifact served:
//   node docs/repositioning/d1-publication/v1-v3/evidence/rows-v3.cjs http://localhost:3315 <measurements.json>
// The fixture is shots-v3.cjs's: the long-name shadcn/ui project with a checked notification-settings draft. The status
// sentence's lines are counted from its height and line height (it is a flex item, a single box). Device scale 1.
const { chromium } = require("playwright");
const fs = require("fs");
const [BASE, JSON_OUT] = process.argv.slice(2);
const LONG = "Northwind Benefits Enrollment — Employee Self-Service";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const lib = (page) => page.getByTestId("composition-library");
const settled = (page) => page.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });

async function openList(page) {
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.waitForTimeout(attempt ? 400 : 0);
    if ((await lib(page).getAttribute("data-library")) === "open" && (await page.getByTestId("view-compositions").isVisible())) return;
    if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
  }
}
async function insert(page, at, component, label) {
  await openList(page);
  await page.getByTestId("view-structure").click();
  await page.getByTestId(`structure-${at}`).click();
  await page.getByTestId("tt-add").click();
  await page.getByTestId("tt-pos-inside").check();
  await page.getByTestId(`tt-component-${component}`).check();
  await page.getByTestId("tt-label").fill(label);
  await page.getByTestId("tt-add-confirm").click();
}
const measure = (page) =>
  page.evaluate(() => {
    const r = (n) => (n === null || n === undefined ? null : Math.round(n));
    const sentence = document.querySelector('[data-testid="version-status"] > span:last-child');
    const title = document.querySelector('[data-testid="version-bar"] .cl-title');
    const canvas = document.querySelector(".cl-canvas")?.getBoundingClientRect();
    const l = document.querySelector('[data-testid="composition-library"]');
    return {
      panels: ["library", "inspector"].filter((p) => l?.getAttribute(`data-${p}`) === "open").join("+") || "none",
      statusLines: sentence ? Math.round(sentence.getBoundingClientRect().height / parseFloat(getComputedStyle(sentence).lineHeight)) : null,
      titleWidth: r(title?.getBoundingClientRect().width),
      titleMinimum: title ? r(5 * parseFloat(getComputedStyle(title).fontSize)) : null,
      titleCut: title ? title.scrollWidth > title.clientWidth : null,
      barHeight: r(document.querySelector('[data-testid="version-bar"]')?.getBoundingClientRect().height),
      canvasWidth: r(canvas?.width),
      canvasShare: canvas ? Math.round((canvas.width / document.documentElement.clientWidth) * 1000) / 10 : null,
      artboardTop: r(document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)')?.getBoundingClientRect().top),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
  await page.goto(BASE + "/");
  await page.getByTestId("new-project-name").fill(LONG);
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-prompt").waitFor();
  await page.getByTestId("nav-compositions").click();
  await openList(page);
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill("Notification settings");
  await page.getByTestId("new-composition-purpose").selectOption("preference-settings");
  await page.getByTestId("new-composition-create").click();
  await settled(page);
  await insert(page, "start@1", "shadcn-select", "How often");
  await insert(page, "start@1", "shadcn-switch", "Email me a summary");
  await insert(page, "start@", "card-footer", "Send a test email");
  const run = page.getByTestId("draft-run-checks");
  if (await run.count()) await run.first().click();
  await settled(page);

  const rows = [];
  const settle = () => page.waitForTimeout(400);
  const toggle = async (panel, want) => {
    const t = page.getByTestId(`toggle-${panel}`);
    if (((await t.getAttribute("aria-expanded")) === "true") !== want) await t.click({ force: true });
  };
  const set = async (library, inspector) => {
    await toggle(library ? "inspector" : "library", false);
    await toggle(library ? "library" : "inspector", library || inspector);
    await toggle(library ? "inspector" : "library", library && inspector);
    await settle();
  };
  const record = async (width, case_) => rows.push({ width, case: case_, ...(await measure(page)) });

  // Each configuration, set at its width.
  for (const [w, h, configs] of [[1440, 900, [[true, true]]], [1280, 800, [[true, false], [false, true]]], [1024, 768, [[true, false], [false, true]]]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const [library, inspector] of configs) {
      await set(library, inspector);
      await record(w, library && inspector ? "both" : library ? "compositions" : "inspector");
    }
  }
  // Side by side at 1280 px (J2), where the inspector's head offers it.
  await page.setViewportSize({ width: 1280, height: 800 });
  await set(false, true);
  const pair = page.getByTestId("panels-both");
  if (await pair.count()) {
    await pair.click();
    await settle();
    await record(1280, "side by side");
    await pair.click();
    await settle();
  }
  // Narrowing: both open at 1440 px (the inspector opened last), then the window narrows.
  await page.setViewportSize({ width: 1440, height: 900 });
  await set(true, false);
  await toggle("inspector", true);
  await settle();
  for (const [w, h] of [[1280, 800], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    await settle();
    await record(w, "narrowed from 1440, both open");
  }
  await browser.close();
  fs.writeFileSync(JSON_OUT, JSON.stringify(rows, null, 1));
  console.log(`${rows.length} measurements`);
})();
