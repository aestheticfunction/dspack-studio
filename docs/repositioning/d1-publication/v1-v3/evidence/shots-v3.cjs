// V3 evidence: screenshots and measurements of the toolbar, the version menu, More, the approval section and the
// panels, on a built experimental artifact. The same fixtures as V2's (shots-v2.cjs), so before and after compare.
// From the repository root (so that playwright resolves), with the artifact served:
//   node docs/repositioning/d1-publication/v1-v3/evidence/shots-v3.cjs http://localhost:3315 <screensDir> after <measurements.json>
// "before" is V2's build (b28c523); the screens that need V3's controls (the version menu, More) are taken "after" only.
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
    const rect = (s) => {
      const e = document.querySelector(s);
      return e && e.getClientRects().length ? e.getBoundingClientRect() : null;
    };
    const r = (n) => (n === null || n === undefined ? null : Math.round(n));
    const bar = rect('[data-testid="version-bar"]') ?? rect('[data-testid="toolbar"]');
    const canvas = rect(".cl-canvas") ?? rect('[data-testid="stage"]');
    const rows = (() => {
      const host = document.querySelector('[data-testid="version-bar"]');
      if (!host) return null;
      const tops = new Set([...host.querySelectorAll("button, select, [role=status], h2")].filter((e) => e.getClientRects().length && !e.closest("[hidden], .cl-more__pop, .cl-vmenu__pop")).map((e) => Math.round(e.getBoundingClientRect().top / 8)));
      return tops.size;
    })();
    return {
      artboardTop: r(rect('[data-project-canvas="composer"]:not(.cl-frame--kept)')?.top),
      refusalTop: r(rect('[data-testid="refusal"]')?.top),
      barBottom: r(bar?.bottom),
      barHeight: r(bar?.height),
      barRows: rows,
      statusHeight: r(rect('[data-testid="version-status"]')?.height),
      titleCut: (() => {
        const t = document.querySelector('[data-testid="version-bar"] .cl-title');
        return t ? t.scrollWidth > t.clientWidth : null;
      })(),
      panels: ["library", "inspector"].filter((p) => document.querySelector('[data-testid="composition-library"]')?.getAttribute(`data-${p}`) === "open").join("+") || "none",
      canvasShare: canvas ? Math.round((canvas.width / document.documentElement.clientWidth) * 1000) / 10 : null,
      status: document.querySelector('[data-testid="version-status"]')?.textContent?.trim() ?? null,
      primary: document.querySelector('[data-primary="true"]')?.textContent?.trim() ?? null,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  const v3 = PREFIX === "after";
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

    const tagOf = (w) => (w >= 1280 ? "desktop" : w >= 800 ? "tablet" : "phone");
    for (const [w, h, tag] of SIZES) {
      await page.setViewportSize({ width: w, height: h });
      const shot = async (name, keepLight = false) => {
        await page.waitForTimeout(400);
        rows.push({ appearance, size: `${w}×${h}`, screen: name, ...(await measure(page)) });
        const keep = appearance === "default" || keepLight || ["project-composition", "sample"].includes(name);
        if (keep) await page.screenshot({ path: `${OUT}/${PREFIX}-${name}-${tag}${appearance === "default" ? "" : "-" + appearance}.jpg`, type: "jpeg", quality: 82 });
      };
      const top = () =>
        page.evaluate(() => {
          window.scrollTo(0, 0);
          document.querySelector(".cl-canvas")?.scrollTo(0, 0);
        });
      await openComposition(page, northwind, "notification-settings");
      await top();
      await shot("project-composition");
      // Where an approved version's standing is detailed: before, the Approval tab; after, the Approval section in
      // Checks, reached from the status.
      await page.getByTestId("version-status").click();
      await page.waitForTimeout(300);
      await shot("project-approval");
      await closeDrawers(page);
      if (tag === "desktop" && v3) {
        await top();
        await page.getByTestId("version-select").click();
        await page.getByTestId("version-menu").waitFor();
        await shot("version-menu", true);
        await page.keyboard.press("Escape");
        await page.getByTestId("more-tools").click();
        await shot("more", true);
        await page.keyboard.press("Escape");
      }
      if (tag === "phone" && v3) {
        await top();
        await page.getByTestId("version-select").click();
        await page.getByTestId("version-menu").waitFor();
        await shot("version-menu");
        await page.keyboard.press("Escape");
      }
      if (tag === "desktop") {
        // Both panels open, at their default widths.
        await openList(page);
        if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
        await page.waitForTimeout(300);
        await top();
        await shot("both-panels", true);
        await page.getByTestId("toggle-inspector").click();
        await page.getByTestId("toggle-library").click();
      }
      await openComposition(page, onboarding, "newsletter-sign-up");
      await top();
      await shot("astryx-refused");
      await openSample(page);
      await top();
      await shot("sample");
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(JSON_OUT, JSON.stringify(rows, null, 1));
  console.log(`${rows.length} measurements`);
})();
