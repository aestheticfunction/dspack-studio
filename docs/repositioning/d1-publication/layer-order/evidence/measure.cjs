// Guard 2: re-measure fixed-height canvases, starting-point pictures and gallery thumbnails, before and after the
// layer-order correction, in the default and the experimental builds, at 1440 and 390 px. Screenshots for evidence.
// Usage: node measure.cjs <outDir>
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const OUT = process.argv[2];
fs.mkdirSync(path.join(OUT, "shots"), { recursive: true });
const BUILDS = {
  before: { exp: "http://localhost:3321", def: "http://localhost:3323" },
  after: { exp: "http://localhost:3322", def: "http://localhost:3324" },
};
const WIDTHS = [1440, 390];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

// In the page: a fixed-size picture (a thumbnail) and what of its surface it shows.
const THUMB = (el) => {
  const c = el.getBoundingClientRect();
  const canvas = el.querySelector("[data-project-canvas]");
  if (!canvas) return { state: el.getAttribute("data-state"), drawn: false };
  let bottom = c.top;
  let right = c.left;
  for (const e of canvas.querySelectorAll("*")) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    bottom = Math.max(bottom, r.bottom);
    right = Math.max(right, r.right);
  }
  const controls = [...canvas.querySelectorAll('button, input, select, textarea, [role="switch"], [role="checkbox"], [role="combobox"], [role="radio"]')].filter((e) => e.getBoundingClientRect().width > 0);
  const inside = (e) => {
    const r = e.getBoundingClientRect();
    return r.bottom <= c.bottom + 0.5 && r.right <= c.right + 0.5;
  };
  const r1 = (n) => Math.round(n * 10) / 10;
  return {
    box: `${r1(c.width)}x${r1(c.height)}`,
    contentHeight: r1(bottom - c.top),
    shownFraction: r1(Math.min(1, c.height / Math.max(1, bottom - c.top)) * 100) / 100,
    controls: controls.length,
    controlsWhole: controls.filter(inside).length,
    overflowsRight: right > c.right + 0.5,
  };
};

// In the page: a canvas drawn at its own size. Its size, whether anything in it is cut off by a hidden-overflow box,
// and whether it scrolls sideways.
const CANVAS = (el) => {
  const c = el.getBoundingClientRect();
  let clipped = 0;
  const examples = [];
  for (const e of el.querySelectorAll("*")) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      const hidden = (v) => v === "hidden" || v === "clip";
      if (hidden(cs.overflowX) || hidden(cs.overflowY)) {
        if (a.getBoundingClientRect().width <= 2) break; // a visually hidden label
        const ar = a.getBoundingClientRect();
        if (r.right > ar.right + 1 || r.bottom > ar.bottom + 1) {
          clipped++;
          if (examples.length < 4) examples.push(`${e.tagName.toLowerCase()}.${(e.className || "").toString().split(" ").slice(0, 2).join(".")} in ${a.tagName.toLowerCase()}.${(a.className || "").toString().split(" ")[0]}`);
        }
        break;
      }
    }
  }
  return {
    size: `${Math.round(c.width)}x${Math.round(c.height)}`,
    clipped,
    examples,
    scrollsSideways: el.scrollWidth > el.clientWidth + 1,
  };
};

async function shot(page, locator, name) {
  try {
    await locator.screenshot({ path: path.join(OUT, "shots", `${name}.png`), animations: "disabled" });
  } catch (e) {
    await page.screenshot({ path: path.join(OUT, "shots", `${name}.png`) });
  }
}

async function experimental(browser, which, base, width, results) {
  const ctx = await browser.newContext({ baseURL: base, viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"models":["scripted"]}' }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
  await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  const key = `${which}.exp.${width}`;
  const out = (results[key] = {});

  // The Sample's pictures on Projects (Astryx): fixed-height frames, the control group.
  const frames = page.locator("[data-showcase-frame]");
  await page.waitForTimeout(500);
  if (await frames.count()) {
    await page.waitForFunction(() => document.querySelectorAll("[data-showcase-frame] [data-project-canvas]").length >= 3, null, { timeout: 30000 }).catch(() => {});
    out.projectsShowcase = await frames.evaluateAll((els, f) => els.map((e) => new Function(`return (${f})`)()(e)), THUMB.toString());
  }

  // A new shadcn/ui project: Build's starting points.
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill("Measure");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-prompt").waitFor();
  const starters = page.getByTestId("build-starters");
  const n = await starters.locator("[data-starter]").count();
  await page.waitForFunction((n) => document.querySelectorAll('[data-testid="build-starters"] [data-project-canvas]').length >= n, n, { timeout: 30000 });
  await page.waitForTimeout(300);
  const thumbs = page.locator('[data-testid^="starter-thumb-"]');
  const ids = await thumbs.evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").replace("starter-thumb-", "")));
  const m = await thumbs.evaluateAll((els, f) => els.map((e) => new Function(`return (${f})`)()(e)), THUMB.toString());
  out.starters = Object.fromEntries(ids.map((id, i) => [id, m[i]]));
  await shot(page, starters, `${which}-exp-${width}-starters`);

  // A starter run: Build's result canvas.
  await page.getByTestId("starter-ex.invite-teammates-dialog").click();
  await page.getByTestId("build-canvas-1").waitFor({ timeout: 30000 });
  await page.waitForTimeout(400);
  const bc = page.getByTestId("build-canvas-1");
  out.buildCanvas = await bc.evaluate((e, f) => new Function(`return (${f})`)()(e), CANVAS.toString());
  await shot(page, bc, `${which}-exp-${width}-build-canvas`);

  // Compositions: three new compositions, then the gallery's thumbnails.
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId("composition-gallery").waitFor();
  const made = [];
  for (let i = 0; i < 3; i++) {
    const open = page.getByTestId("new-composition-open").first();
    if (!(await open.isVisible())) await page.getByTestId("gallery-open").dispatchEvent("click");
    await page.getByTestId("new-composition-open").first().click();
    const opts = await page.getByTestId("new-composition-purpose").evaluate((s) => [...s.options].filter((o) => o.value && !o.disabled).map((o) => o.value));
    const purpose = opts[i % opts.length];
    await page.getByTestId("new-composition-name").fill(`Measure ${i + 1}`);
    await page.getByTestId("new-composition-purpose").selectOption(purpose);
    await page.getByTestId("new-composition-create").click();
    await page.getByTestId("version-select").waitFor({ timeout: 20000 });
    made.push(purpose);
    if (i === 0) {
      // The composition's artboard.
      await page.waitForTimeout(400);
      const art = page.locator("[data-project-canvas]").first();
      out.compositionCanvas = await art.evaluate((e, f) => new Function(`return (${f})`)()(e), CANVAS.toString());
      await shot(page, page.locator("main").first(), `${which}-exp-${width}-composition`);
    }
    await page.getByTestId("gallery-open").click({ timeout: 5000 }).catch(() => page.getByTestId("gallery-open").dispatchEvent("click"));
    await page.getByTestId("composition-gallery").waitFor();
  }
  out.galleryPurposes = made;
  await page.waitForFunction(() => document.querySelectorAll('[data-testid^="gallery-thumb-"][data-state="shown"]').length >= 3, null, { timeout: 30000 });
  await page.waitForTimeout(300);
  const gthumbs = page.locator('[data-testid^="gallery-thumb-"]');
  const gids = await gthumbs.evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").replace("gallery-thumb-", "")));
  const gm = await gthumbs.evaluateAll((els, f) => els.map((e) => new Function(`return (${f})`)()(e)), THUMB.toString());
  out.gallery = Object.fromEntries(gids.map((id, i) => [id, gm[i]]));
  await shot(page, page.getByTestId("composition-gallery"), `${which}-exp-${width}-gallery`);

  // The design system's examples, shadcn/ui, from the Sample: each surface's artboard.
  await page.goto("/");
  await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  if ((await page.getByTestId("app-bar").getAttribute("data-context")) !== "sample") {
    if (!(await page.getByTestId("nav-library").isVisible())) await page.getByTestId("nav-projects").dispatchEvent("click");
    await page.getByTestId("nav-library").dispatchEvent("click");
  }
  await page.waitForSelector('[data-testid="app-bar"][data-context="sample"]');
  const lib = page.getByTestId("composition-library");
  if ((await page.getByTestId("seg-compositions").getAttribute("aria-current")) !== "page") await page.getByTestId("seg-compositions").click();
  if ((await lib.getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("open-corpus").click();
  await page.getByTestId("corpus").waitFor();
  await page.getByTestId("corpus-reference").selectOption("shadcn");
  await page.waitForFunction(() => { const s = document.querySelector('[data-testid="corpus-surface"]'); return s && !s.disabled && [...s.options].filter((o) => o.value).length > 3; }, null, { timeout: 30000 });
  const surfaces = await page.getByTestId("corpus-surface").evaluate((s) => [...s.options].filter((o) => o.value).map((o) => o.value));
  out.corpus = {};
  for (const s of surfaces) {
    await page.getByTestId("corpus-surface").selectOption(s);
    await page.waitForTimeout(350);
    const cv = page.getByTestId("corpus-canvas");
    if (!(await cv.isVisible())) {
      out.corpus[s] = "not drawn";
      continue;
    }
    out.corpus[s] = await cv.evaluate((e, f) => new Function(`return (${f})`)()(e), CANVAS.toString());
    if (s === "ex.notification-preferences" || s === "ex.delete-project-confirmation") await shot(page, cv, `${which}-exp-${width}-corpus-${s}`);
  }
  await ctx.close();
}

async function defaults(browser, which, base, width, results) {
  const ctx = await browser.newContext({ baseURL: base, viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.getByTestId("new-project").waitFor();
  const key = `${which}.default.${width}`;
  const out = (results[key] = {});
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-name").fill("Measure");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-prompt").waitFor();

  // A scripted build: Build's result canvas.
  await page.getByTestId("build-model").selectOption("scripted");
  const intent = await page.getByTestId("build-intent").evaluate((s) => [...s.options].find((o) => o.value)?.value);
  await page.getByTestId("build-intent").selectOption(intent);
  await page.getByTestId("build-prompt").fill("a form");
  await page.getByTestId("build-run").click();
  await page.getByTestId("build-gate-summary-1").waitFor({ timeout: 30000 });
  await page.waitForTimeout(400);
  const bc = page.locator('[data-testid^="build-canvas-"]').first();
  out.buildIntent = intent;
  out.buildCanvas = await bc.evaluate((e, f) => new Function(`return (${f})`)()(e), CANVAS.toString());
  await shot(page, bc, `${which}-default-${width}-build-canvas`);

  // Preview: every shadcn/ui reference surface.
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("registry-shadcn").click();
  const ids = (await page.locator('[data-testid^="surface-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").replace("surface-", "")))).filter((id) => !id.startsWith("refused-"));
  out.refusedNotDrawn = (await page.locator('[data-testid^="surface-refused-"]').count());
  out.preview = {};
  for (const id of ids) {
    await page.getByTestId(`surface-${id}`).click();
    await page.waitForTimeout(250);
    const cv = page.locator('[data-project-canvas][data-design-system="shadcn"]').first();
    if (!(await cv.count())) {
      out.preview[id] = "not drawn";
      continue;
    }
    out.preview[id] = await cv.evaluate((e, f) => new Function(`return (${f})`)()(e), CANVAS.toString());
    if (id === "ex.delete-project-confirmation" || id === "ex.notification-preferences" || id === "ex.invite-teammates-dialog") await shot(page, cv, `${which}-default-${width}-preview-${id}`);
  }
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  const prev = path.join(OUT, "measure.json");
  const results = fs.existsSync(prev) ? JSON.parse(fs.readFileSync(prev, "utf8")) : {};
  for (const k of Object.keys(results)) if (k.endsWith(".error")) delete results[k];
  for (const which of ["before", "after"])
    for (const w of WIDTHS) {
      for (const [name, fn, base] of [["default", defaults, BUILDS[which].def], ["exp", experimental, BUILDS[which].exp]]) {
        if (process.argv[3] && process.argv[3] !== `${name}:${w}`) continue;
        try {
          await fn(browser, which, base, w, results);
        } catch (e) {
          results[`${which}.${name}.${w}.error`] = String(e).slice(0, 400);
        }
      }
    }
  await browser.close();
  fs.writeFileSync(path.join(OUT, "measure.json"), JSON.stringify(results, null, 1));
  console.log(Object.keys(results).join("\n"));
})();
