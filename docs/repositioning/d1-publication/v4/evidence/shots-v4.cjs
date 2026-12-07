/**
 * V4's before-and-after screens (docs/repositioning/d1-publication/v4/V4.md, section 10).
 *
 *   node shots-v4.cjs <base url> <out dir> after    # the V4 experimental build
 *   node shots-v4.cjs <base url> <out dir> before   # the V4.0 experimental build (a96b242), served the same way
 *
 * Every page is the experimental build with no model: /api/** answers 503 and /api/models lists only the scripted
 * planner, so Build replays the design system's worked examples. Screens are JPEG at a device scale of 1.
 */
const { chromium } = require("playwright");
const [BASE, OUT, MODE = "after"] = process.argv.slice(2);
const AFTER = MODE === "after";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

async function open(b, w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await p.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
  await p.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await p.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
  await p.goto(BASE);
  await p.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  return p;
}
const shot = (p, name, full = false) => p.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 82, fullPage: full });
const still = (p, ms = 350) => p.waitForTimeout(ms);

async function newProject(p, name, source = "shadcn", capture) {
  await p.getByTestId("nav-projects").click();
  if (AFTER) await p.getByTestId("new-project-open").click();
  await p.getByTestId("new-project-name").fill(name);
  await p.getByTestId(`new-source-${source}`).click();
  if (capture) await capture();
  await p.getByTestId("new-project-create").click();
  await p.getByTestId("build-prompt").waitFor();
  await still(p, 600);
}
async function compositions(p) {
  await p.getByTestId("nav-compositions").click();
  await p.getByTestId("composition-library").waitFor();
  await still(p, 800);
}
async function newComposition(p, name, purpose) {
  if (AFTER) await p.getByTestId("composition-gallery").or(p.getByTestId("composition-library")).first().waitFor();
  const lib = p.getByTestId("composition-library");
  if (!AFTER && (await lib.getAttribute("data-library")) !== "open") await p.getByTestId("empty-open-list").or(p.getByTestId("toggle-library")).click();
  await p.getByTestId("new-composition-open").first().click();
  await p.getByTestId("new-composition-name").fill(name);
  await p.getByTestId("new-composition-purpose").selectOption(purpose);
  return async () => {
    await p.getByTestId("new-composition-create").click();
    await p.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });
  };
}

(async () => {
  const b = await chromium.launch();

  // Projects: a first visit, New project, and Projects with a project.
  let p = await open(b, 1440, 900);
  await p.getByTestId("nav-projects").click();
  await still(p);
  await shot(p, "01-projects-first-visit-1440", true);
  await newProject(p, "Billing settings", "shadcn", async () => shot(p, "02-new-project-1440"));
  // Build: the first visit, and its settings.
  await shot(p, "04-build-first-visit-1440", true);
  if (AFTER) {
    await p.getByTestId("build-settings").click();
    await still(p);
    await shot(p, "05-build-options-1440");
    await p.getByTestId("build-settings").click();
  }
  await p.getByTestId("nav-projects").click();
  await still(p);
  await shot(p, "03-projects-with-a-project-1440", true);
  if (AFTER) {
    await p.locator('[data-testid^="project-menu-"]').first().click();
    await still(p, 200);
    await shot(p, "03b-project-menu-1440");
    await p.keyboard.press("Escape");
  }
  await p.close();

  if (AFTER) {
    // The walkthrough, a starter's transition into the workspace, and a journey's outline.
    p = await open(b, 1440, 900);
    await newProject(p, "Tour");
    await p.getByTestId("build-tour-start").click();
    await still(p);
    await shot(p, "06-build-walkthrough-1440");
    await p.close();

    p = await open(b, 1440, 900);
    await newProject(p, "Invites");
    await p.getByTestId("starter-ex.invite-teammates-dialog").click();
    await p.getByTestId("build-canvas-1").waitFor({ timeout: 30000 });
    await still(p, 800);
    await shot(p, "07-build-workspace-after-a-starter-1440");
    await p.getByTestId("build-show-starters").click();
    await still(p, 800);
    await shot(p, "07b-build-workspace-starting-points-1440");
    await p.close();

    p = await open(b, 1440, 900);
    await newProject(p, "Journey");
    await p.getByTestId("journey-starters").locator("[data-journey]").first().click();
    await p.getByTestId("flow-plan-editor").waitFor({ timeout: 20000 });
    await still(p);
    await shot(p, "08-build-journey-outline-1440");
    await p.close();
  }

  // Build on a phone.
  p = await open(b, 390, 844);
  await newProject(p, "Phone");
  await shot(p, "09-build-first-visit-390");
  await p.close();

  // Compositions: an empty project, New composition, cards, and the way back.
  p = await open(b, 1440, 900);
  await newProject(p, "Notifications");
  await compositions(p);
  await shot(p, "10-compositions-empty-1440");
  const create = await newComposition(p, "Notification settings", "preference-settings");
  await still(p);
  await shot(p, "11-new-composition-1440");
  if (AFTER) {
    await p.getByTestId("new-composition-tab-block").click();
    await still(p, 200);
    await shot(p, "12-new-composition-from-a-block-1440");
    await p.getByTestId("new-composition-tab-blank").click();
  }
  await create();
  await still(p, 800);
  await shot(p, "15-editor-1440");
  if (AFTER) {
    // A second composition with a Switch, which the shadcn/ui canvas draws partly as a wireframe.
    await p.getByTestId("gallery-open").click();
    const more = await newComposition(p, "Digest", "preference-settings");
    await more();
    if ((await p.getByTestId("composition-library").getAttribute("data-library")) !== "open") await p.getByTestId("toggle-library").click();
    await p.getByTestId("view-structure").click();
    await p.getByTestId("structure-start@1").click();
    await p.getByTestId("tt-add").click();
    await p.getByTestId("tt-pos-inside").check();
    await p.getByTestId("tt-component-shadcn-switch").check();
    await p.getByTestId("tt-label").fill("Email me a summary");
    await p.getByTestId("tt-add-confirm").click();
    await p.getByTestId("gallery-open").click();
    await p.waitForSelector('[data-testid="gallery-thumb-digest"][data-state="shown"]', { timeout: 20000 });
    await p.waitForSelector('[data-testid="gallery-thumb-notification-settings"][data-state="shown"]', { timeout: 20000 });
    await still(p, 600);
    await shot(p, "13-gallery-with-cards-1440");
    await p.setViewportSize({ width: 390, height: 844 });
    await still(p, 600);
    await shot(p, "16-gallery-390");
  }
  await p.close();

  if (AFTER) {
    // The Sample's gallery, with one approval withdrawn on this device: its card is not drawn, and says why.
    p = await open(b, 1440, 900);
    await p.getByTestId("nav-projects").click();
    await p.getByTestId("nav-library").click();
    await p.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });
    if ((await p.getByTestId("composition-library").getAttribute("data-library")) !== "open") await p.getByTestId("toggle-library").click();
    await p.getByTestId("view-compositions").click();
    await p.getByTestId("library-item-hotel-search").click();
    await p.getByTestId("version-select").click();
    await p.getByTestId("version-withdraw").click();
    await p.getByTestId("withdraw-confirm-button").click();
    await p.waitForSelector('[data-testid="version-status"][data-standing="withdrawn"]');
    await p.getByTestId("gallery-open").click();
    await p.waitForSelector('[data-testid="gallery-thumb-hotel-results"][data-state="shown"]', { timeout: 20000 });
    await still(p, 600);
    await shot(p, "14-sample-gallery-withdrawn-1440");
    await p.close();
  }

  // The bar and a place's own toolbar: Design system's Catalog, at 1280 and 390.
  for (const [w, h] of [
    [1280, 800],
    [390, 844],
  ]) {
    p = await open(b, w, h);
    await newProject(p, "Northwind Benefits Enrollment — Employee Self-Service");
    if (AFTER) await p.getByTestId("nav-design-system").click();
    else await p.getByTestId("nav-inventory").click();
    await still(p, 600);
    await shot(p, `17-design-system-catalog-${w}`);
    if (AFTER) {
      await p.getByTestId("nav-build").click();
      await p.getByTestId("place-bar").getByTestId("nav-preview").click();
    } else await p.getByTestId("nav-preview").click();
    await still(p, 600);
    await shot(p, `18-build-preview-${w}`);
    await p.close();
  }

  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
