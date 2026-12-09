// V6.0 screens: node shoot-v6.cjs   (from this directory, with Playwright resolvable)
// JPEG quality 82, one CSS pixel per pixel. Reports sideways overflow and, on phone scenes, where the first artboard starts.
"use strict";
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const OUT = path.join(__dirname, "..", "screens");
fs.mkdirSync(OUT, { recursive: true });
const SIZES = { 1440: [1440, 900], 1024: [1024, 768], 820: [820, 1180], 390: [390, 844] };

// [file name, hash, widths, themes]
const SCENES = [
  ["01-build-first", "scene=b-first", [1440, 820, 390], ["dark", "light"]],
  ["02-build-draft", "scene=b-draft", [1440, 1024, 820, 390], ["dark", "light"]],
  ["02b-build-draft-inspector", "scene=b-draft&sheet=insp", [390], ["dark"]],
  ["03-build-draft-refused", "scene=b-draft-refused", [1440, 390], ["dark"]],
  ["04-build-example", "scene=b-example", [1440, 390], ["dark", "light"]],
  ["05-build-new", "scene=b-new", [1440, 390], ["dark"]],
  ["06-build-outline-no-model", "scene=b-outline", [1440, 390], ["dark"]],
  ["07-build-screen-reuse", "scene=b-screen", [1440], ["dark", "light"]],
  ["07b-build-screen-inspector", "scene=b-screen&sheet=insp", [390], ["dark"]],
  ["08-build-move-to-position", "scene=b-move", [1440, 390], ["dark"]],
  ["08b-build-move-inspector", "scene=b-move&sheet=insp", [390], ["dark"]],
  ["09-build-overview-move", "scene=b-overview-move", [1440], ["dark"]],
  ["10-walk-last-step", "scene=b-walk-end", [1440, 390], ["dark"]],
  ["11-project-chip", "scene=b-project", [1440, 390], ["dark", "light"]],
  ["12-phone-today", "scene=phone-before", [390], ["dark"]],
  ["12b-phone-v6", "scene=phone-after", [390], ["dark"]],
  ["20-ds-components", "scene=ds-components", [1440, 1024, 820, 390], ["dark", "light"]],
  ["20b-ds-rail", "scene=ds-components&sheet=list", [390], ["dark"]],
  ["21-ds-component", "scene=ds-component", [1440, 390], ["dark", "light"]],
  ["21b-ds-component-inspector", "scene=ds-component&sheet=insp", [390], ["dark"]],
  ["22-ds-rules", "scene=ds-rules", [1440, 390], ["dark"]],
  ["23-ds-checks", "scene=ds-checks", [1440, 390], ["dark", "light"]],
  ["30-thumbnails", "scene=thumbs", [1440, 390], ["dark", "light"]],
  ["40-sample-agents", "scene=agents", [1440, 390], ["dark", "light"]],
  ["41-sample-playground", "scene=playground", [1440], ["dark"]],
  ["42-connected-publish", "scene=publish", [1440], ["dark"]],
  ["90-alt-a2-tray", "scene=alt-tray", [1440], ["dark"]],
  ["91-alt-a3-prompt-bar", "scene=alt-prompt", [1440], ["dark"]],
  ["92-alt-b2-tabs", "scene=alt-ds-tabs", [1440], ["dark"]],
];

(async () => {
  const browser = await chromium.launch();
  const measured = [];
  for (const [name, hash, widths, themes] of SCENES) {
    for (const w of widths) {
      for (const theme of themes) {
        const [vw, vh] = SIZES[w];
        const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
        await page.goto(`file://${path.join(__dirname, "v6.html")}#${hash}${theme === "light" ? "&theme=light" : ""}`);
        await page.waitForTimeout(120);
        const m = await page.evaluate(() => {
          const art = document.querySelector(".art, .page, .board");
          return { sideways: document.documentElement.scrollWidth - innerWidth, firstContentTop: Math.round(art?.getBoundingClientRect().top ?? -1) };
        });
        const file = `${name}-${w}${theme === "light" ? "-light" : ""}.jpg`;
        measured.push({ file, ...m });
        await page.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 82 });
        await page.close();
      }
    }
  }
  await browser.close();
  fs.writeFileSync(path.join(__dirname, "..", "measured-prototypes.json"), JSON.stringify(measured, null, 1) + "\n");
  for (const m of measured) if (m.sideways > 0) console.log("SIDEWAYS", m.file, m.sideways);
  console.log(measured.length, "screens");
})();
