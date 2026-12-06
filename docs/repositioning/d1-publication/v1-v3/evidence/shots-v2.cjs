// V2 evidence: screenshots and measurements of the stage, on a built experimental artifact.
// From the repository root (so that playwright resolves), with the artifact served:
//   node docs/repositioning/d1-publication/v1-v3/evidence/shots-v2.cjs http://localhost:3315 <screensDir> after <measurements.json>
// Fixtures (synthetic, made in the browser; /api is refused except the model list, which offers only the scripted
// Build): the long-name shadcn/ui project with a notification-settings composition (a select, a switch and a footer
// button, checked), an Astryx project whose blank sign-up form its own rule refuses, and the Sample.
// Appearances: the default dark workspace and neutral light. Desktop 1440 × 900, tablet 820 × 1180, phone 390 × 844,
// at a device scale factor of 2.
const { chromium } = require("playwright");
const fs = require("fs");
const [BASE, OUT, PREFIX, JSON_OUT] = process.argv.slice(2);
const LONG = "Northwind Benefits Enrollment — Employee Self-Service";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const SIZES = [[1440, 900, "desktop"], [820, 1180, "tablet"], [390, 844, "phone"]];
fs.mkdirSync(OUT, { recursive: true });

const lib = (page) => page.getByTestId("composition-library");
const settled = (page) => page.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });

async function closeDrawers(page) {
  if ((await lib(page).getAttribute("data-layout")) !== "narrow") return;
  for (const panel of ["library", "inspector"]) {
    if ((await lib(page).getAttribute(`data-${panel}`)) === "open") {
      await page.keyboard.press("Escape");
      await page.waitForFunction((p) => document.querySelector('[data-testid="composition-library"]')?.getAttribute(`data-${p}`) === "closed", panel);
    }
  }
}
// Opens the left panel and waits until its view switch is drawn. A workspace that has just opened a project may
// close the panel again once its list has loaded (the V1 build does), so the check is repeated after a pause.
async function openList(page) {
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.waitForTimeout(attempt ? 400 : 0);
    if ((await lib(page).getAttribute("data-library")) === "open") {
      await page.waitForTimeout(300);
      if ((await lib(page).getAttribute("data-library")) === "open" && (await page.getByTestId("view-compositions").isVisible())) return;
      continue;
    }
    if ((await lib(page).getAttribute("data-layout")) === "narrow" && (await lib(page).getAttribute("data-inspector")) === "open") {
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => document.querySelector('[data-testid="composition-library"]')?.getAttribute("data-inspector") === "closed");
    }
    await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
    await page.waitForFunction(() => document.querySelector('[data-testid="composition-library"]')?.getAttribute("data-library") === "open");
  }
  throw new Error("the left panel did not stay open");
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
async function newProject(page, name, source) {
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-prompt").waitFor();
  return page.evaluate((n) => JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]").filter((p) => p.name === n).at(-1).id, name);
}
async function newComposition(page, name, purpose) {
  await page.getByTestId("nav-compositions").click();
  await lib(page).waitFor();
  await openList(page);
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill(name);
  await page.getByTestId("new-composition-purpose").selectOption(purpose);
  await page.getByTestId("new-composition-create").click();
  await settled(page);
}
async function openComposition(page, projectId, compositionId) {
  await page.getByTestId("nav-projects").click();
  await page.getByTestId(`project-open-${projectId}`).click();
  await page.getByTestId("nav-compositions").click();
  await lib(page).waitFor();
  await openList(page);
  await page.getByTestId("view-compositions").click();
  await page.getByTestId(`library-item-${compositionId}`).click();
  await settled(page);
  await closeDrawers(page);
}
async function openSample(page, composition = "hotel-results") {
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("nav-library").click();
  await settled(page);
  await openList(page);
  await page.getByTestId("view-compositions").click();
  await page.getByTestId(`library-item-${composition}`).click();
  await settled(page);
  await closeDrawers(page);
}
const measure = (page) =>
  page.evaluate(() => {
    const top = (s) => {
      const e = document.querySelector(s);
      return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top) : null;
    };
    const stage = document.querySelector('[data-testid="stage"]');
    return {
      artboardTop: top('[data-project-canvas="composer"]:not(.cl-frame--kept)'),
      refusalTop: top('[data-testid="refusal"]'),
      stageTop: top('[data-testid="stage"]'),
      stageLine: !!document.querySelector('[data-testid="stage-line"]'),
      stage: stage ? getComputedStyle(stage).backgroundColor : null,
      ground: getComputedStyle(document.body).backgroundColor,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  for (const appearance of ["default", "neutral-light"]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
    await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
    await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
    await page.goto(BASE + "/");
    await page.getByTestId("new-project-name").waitFor();
    if (appearance !== "default") {
      await page.getByTestId("nav-settings").click();
      await page.getByTestId(`theme-${appearance}`).click();
      await page.waitForSelector('[data-testid="appearance-status"][data-ok="true"]');
    }
    await page.evaluate(() => document.fonts.ready);

    // The fixtures, made once at 1440 px.
    const northwind = await newProject(page, LONG, "shadcn");
    await newComposition(page, "Notification settings", "preference-settings");
    await insert(page, "start@1", "shadcn-select", "How often");
    await insert(page, "start@1", "shadcn-switch", "Email me a summary");
    await insert(page, "start@", "card-footer", "Send a test email");
    const run = page.getByTestId("draft-run-checks");
    if (await run.count()) await run.first().click();
    await settled(page);
    const onboarding = await newProject(page, "Onboarding", "astryx");
    await newComposition(page, "Newsletter sign-up", "data-collection");

    for (const [w, h, tag] of SIZES) {
      await page.setViewportSize({ width: w, height: h });
      const shot = async (name) => {
        await page.evaluate(() => {
          window.scrollTo(0, 0);
          document.querySelector(".cl-canvas")?.scrollTo(0, 0);
        });
        await page.waitForTimeout(400);
        rows.push({ appearance, size: `${w}×${h}`, screen: name, ...(await measure(page)) });
        const keep = appearance === "default" || ["project-composition", "sample-select", "sample"].includes(name);
        if (keep) await page.screenshot({ path: `${OUT}/${PREFIX}-${name}-${tag}${appearance === "default" ? "" : "-" + appearance}.jpg`, type: "jpeg", quality: 82 });
      };
      await openComposition(page, northwind, "notification-settings");
      await shot("project-composition");
      await openComposition(page, onboarding, "newsletter-sign-up");
      await shot("astryx-refused");
      await openSample(page);
      await shot("sample");
      if (tag === "desktop") {
        // Select on and a hotel's Choose picked: the stage's line names it.
        await page.getByTestId("scenario-three").click();
        await settled(page);
        const toggle = page.getByTestId("select-mode");
        if (await toggle.isEnabled()) {
          await toggle.click();
          const at = await page.locator('[data-a2ui-id="choose_2"]').first().evaluate((el) => {
            [el, ...el.querySelectorAll("*")].find((e) => e.getClientRects().length)?.scrollIntoView({ block: "center" });
            const r = document.createRange();
            r.selectNodeContents(el);
            const b = r.getBoundingClientRect();
            return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
          });
          await page.mouse.click(at.x, at.y);
          // Back to the top, so that the stage's line above the artboard is in the picture.
          await page.evaluate(() => {
            window.scrollTo(0, 0);
            document.querySelector(".cl-canvas")?.scrollTo(0, 0);
          });
          await page.waitForTimeout(300);
          await page.screenshot({ path: `${OUT}/${PREFIX}-sample-select-${tag}${appearance === "default" ? "" : "-" + appearance}.jpg`, type: "jpeg", quality: 82 });
          await page.keyboard.press("Escape");
        }
      }
      if (tag === "phone" && appearance === "default") {
        // Chosen in Structure, the sheet closed: the selection is named on the stage.
        await openList(page);
        await page.getByTestId("view-structure").click();
        await page.getByTestId("structure-#new-search").click();
        await closeDrawers(page);
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${OUT}/${PREFIX}-sample-selected-${tag}.jpg`, type: "jpeg", quality: 82 });
      }
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(JSON_OUT, JSON.stringify(rows, null, 1));
  console.log(`${rows.length} measurements`);
})();
