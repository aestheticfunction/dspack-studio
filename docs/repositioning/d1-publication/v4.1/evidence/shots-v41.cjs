// V4.1 before-and-after screens: the same flows on V4 (the merge commit's experimental build) and V4.1, DSF 2.
// Usage: node shots-v41.cjs <outdir> <port>; the record keeps them at one CSS pixel per pixel, JPEG quality 82.
// ONLY=14 (a comma-separated list of step names) retakes only those steps.
const { chromium } = require("playwright");
const OUT = process.argv[2];
const BASE = `http://localhost:${process.argv[3] || 3318}/`;
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const log = (...a) => console.log(...a);

async function open(b, w, h, { light = false } = {}) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const errors = [];
  p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  p.on("pageerror", (e) => errors.push(String(e)));
  p.errors = errors;
  await p.route("**/api/**", (r) => r.fulfill({ status: 503, body: "{}" }));
  await p.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await p.addInitScript((v) => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v); }, DISMISSED);
  await p.goto(BASE);
  await p.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  if (light) {
    await p.getByTestId("nav-settings").click();
    await p.getByTestId("theme-neutral-light").click();
    await p.waitForSelector('[data-testid="appearance-status"][data-ok="true"]');
    await p.getByTestId("nav-projects").click();
  }
  return p;
}
async function newProject(p, name, src = "shadcn") {
  await p.getByTestId("nav-projects").click();
  await p.getByTestId("new-project-open").click();
  await p.getByTestId("new-project-name").fill(name);
  await p.getByTestId(`new-source-${src}`).click();
  await p.getByTestId("new-project-create").click();
  await p.getByTestId("build-prompt").waitFor();
}
// V4 (the "before" build) has no showcase and may draw no starter pictures: wait for them where they exist.
async function showcase(p) {
  await p.waitForSelector('[data-testid="projects-showcase"][data-state="shown"]', { timeout: 8000 }).catch(() => log("  (no showcase)"));
  await p.waitForTimeout(1200);
}
async function thumbs(p) {
  await p.waitForSelector("[data-starter] [data-project-canvas]", { timeout: 8000 }).catch(() => log("  (no starter pictures)"));
  await p.waitForTimeout(1200);
}
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
async function step(name, fn) {
  if (ONLY && !ONLY.includes(name)) return;
  try { await fn(); } catch (e) { log(`  step ${name} stopped: ${String(e).split("\n")[0]}`); }
}
const shot = async (p, name, full = false) => { await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: full }); log("shot", name); };

(async () => {
  const b = await chromium.launch();

  let p;
  // 1. Projects, first visit (review 01, 02).
  await step("1", async () => {
    p = await open(b, 1440, 900);
    await showcase(p);
    await shot(p, "01-projects-first-visit-1440");
    await shot(p, "01b-projects-first-visit-1440-full", true);
    log("errors(1):", p.errors.slice(0, 5));
    await p.close();
  });
  await step("2", async () => {
    p = await open(b, 1440, 900, { light: true });
    await showcase(p);
    await shot(p, "01c-projects-first-visit-light-1440");
    await p.close();
  });
  await step("3", async () => {
    p = await open(b, 390, 844, { light: true });
    await showcase(p);
    await shot(p, "02-projects-first-visit-light-390");
    await shot(p, "02b-projects-first-visit-light-390-full", true);
    log("scroll(2):", await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
    await p.close();
  });
  await step("4", async () => {
    p = await open(b, 390, 844);
    await showcase(p);
    await shot(p, "02c-projects-first-visit-390");
    await p.close();

    // 2. Build, first visit, no model (review 06, 07, 08, 09, 10).
  });
  await step("5", async () => {
    p = await open(b, 1440, 900);
    await newProject(p, "Billing");
    await thumbs(p);
    await shot(p, "06-build-first-visit-shadcn-1440");
    await shot(p, "07-build-first-visit-shadcn-1440-full", true);
    // Walkthrough step 3 (review 11 is step 2).
    await p.getByTestId("build-tour-start").click();
    await p.getByTestId("starter-ex.invite-teammates-dialog").click();
    await p.waitForSelector('[data-testid="build-tour"][data-step="2"]', { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(800);
    await shot(p, "11-walkthrough-step-2-1440");
    const next = p.getByTestId("build-tour-next");
    if (await next.count()) { await next.click(); await p.waitForTimeout(400); }
    await shot(p, "11b-walkthrough-step-3-1440");
    log("errors(2):", p.errors.slice(0, 5));
    await p.close();

    // Starter result in view, with focus and the bridge (review 13, 16).
  });
  await step("6", async () => {
    p = await open(b, 1440, 900);
    await newProject(p, "Results");
    await thumbs(p);
    await p.getByTestId("starter-ex.invite-teammates-dialog").click();
    await p.waitForSelector('[data-testid="build-turn-1"] [data-project-canvas]', { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(900);
    await shot(p, "13-shadcn-starter-result-1440");
    await p.getByTestId("build-show-starters").click();
    await p.waitForSelector('[data-testid="build-more"]');
    await p.waitForTimeout(600);
    await shot(p, "16a-starting-points-open-1440");
    await p.getByTestId("build-more").locator(".bs-card__go").nth(1).click();
    await p.waitForSelector('[data-testid="build-turn-2"]', { timeout: 30000 });
    await p.waitForTimeout(1200);
    await shot(p, "16-second-starter-result-in-view-1440");
    log("focus(16):", await p.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName));
    await p.close();
  });
  await step("7", async () => {
    p = await open(b, 1440, 900, { light: true });
    await newProject(p, "Tour", "astryx");
    await thumbs(p);
    await shot(p, "08-build-first-visit-astryx-light-1440");
    await p.close();
  });
  await step("8", async () => {
    p = await open(b, 390, 844, { light: true });
    await newProject(p, "Phone");
    await thumbs(p);
    await shot(p, "09-build-first-visit-shadcn-light-390");
    await shot(p, "09b-build-first-visit-shadcn-light-390-full", true);
    log("scroll(9):", await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
    await p.close();
  });
  await step("9", async () => {
    p = await open(b, 820, 1180);
    await newProject(p, "Tablet");
    await thumbs(p);
    await shot(p, "10-build-first-visit-shadcn-820");
    await p.close();
  });
  await step("10", async () => {
    p = await open(b, 390, 844);
    await newProject(p, "Phone", "astryx");
    await thumbs(p);
    await p.locator("[data-starter] .bs-card__go").first().click();
    await p.waitForSelector('[data-testid="build-turn-1"] [data-project-canvas]', { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(900);
    await shot(p, "15-build-active-astryx-390");
    await p.close();

    // 3. Compositions, empty, and From a block (review 20, 22).
  });
  await step("11", async () => {
    p = await open(b, 1440, 900);
    await newProject(p, "Gallery");
    await p.getByTestId("nav-compositions").click();
    await p.waitForSelector('[data-testid="project-empty"]', { timeout: 30000 });
    await p.waitForTimeout(400);
    await shot(p, "20-compositions-empty-1440");
    await p.close();

    // 4. Projects with a project (review 03).
  });
  await step("12", async () => {
    p = await open(b, 1440, 900);
    await newProject(p, "Billing");
    await p.getByTestId("nav-projects").click();
    await p.waitForSelector('[data-testid="projects-sample-thumb"] [data-project-canvas]', { timeout: 30000 });
    await p.waitForTimeout(900);
    await shot(p, "03-projects-with-a-project-1440");
    await shot(p, "03b-projects-with-a-project-1440-full", true);
    await p.close();
  });
  await step("13", async () => {
    p = await open(b, 1440, 900, { light: true });
    await newProject(p, "Billing");
    await p.getByTestId("nav-projects").click();
    await p.waitForSelector('[data-testid="projects-sample-thumb"] [data-project-canvas]', { timeout: 30000 });
    await p.waitForTimeout(900);
    await shot(p, "03c-projects-with-a-project-light-1440-full", true);
    await p.close();

    // 5. The Sample's gallery: the private-value caution (review 25).
  });
  await step("14", async () => {
    p = await open(b, 1440, 900);
    await p.getByTestId("nav-library").click();
    await p.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });
    await p.getByTestId("gallery-open").click();
    await p.waitForSelector('[data-testid="gallery-card-hotel-search"]', { timeout: 30000 });
    await p.waitForTimeout(1500);
    await shot(p, "25-gallery-sample-1440");
    log("errors(5):", p.errors.slice(0, 5));
    await p.close();
  });
  await b.close();
})();
