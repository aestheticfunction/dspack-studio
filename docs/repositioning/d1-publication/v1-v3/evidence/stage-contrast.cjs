// V2: the stage's colour and the contrast of the workspace's text on it, in each of Settings' six appearances.
// From the repository root (so that playwright resolves), with the experimental artifact served:
//   node docs/repositioning/d1-publication/v1-v3/evidence/stage-contrast.cjs http://localhost:3315 stage-contrast.json
// For each appearance: the ground (--bg), the stage as drawn, and the contrast on the stage of the body text
// (--fg-body) and the dimmest text (--fg-dim). The same is worked out for mixes of 6, 10 and 12 % of the ink, to show
// why the stage takes 8 %. Synthetic: /api is refused.
const { chromium } = require("playwright");
const fs = require("fs");
const [BASE, OUT] = process.argv.slice(2);
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const APPEARANCES = ["default", "ember", "slate", "neutral-dark", "neutral-light", "custom"];
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
  await page.goto(BASE + "/");
  const rows = [];
  for (const base of APPEARANCES) {
    await page.getByTestId("nav-settings").click();
    await page.getByTestId(`theme-${base}`).click();
    await page.waitForSelector('[data-testid="appearance-status"][data-ok="true"]');
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("nav-library").click();
    await page.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });
    await page.getByTestId("stage").waitFor();
    rows.push(
      await page.getByTestId("stage").evaluate((stage, base) => {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 1;
        const ctx = cv.getContext("2d", { willReadFrequently: true });
        const rgb = (c) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = "#000";
          ctx.fillStyle = c;
          ctx.fillRect(0, 0, 1, 1);
          const d = ctx.getImageData(0, 0, 1, 1).data;
          return [d[0], d[1], d[2]];
        };
        const probe = document.createElement("div");
        stage.appendChild(probe);
        const resolve = (css) => {
          probe.style.color = css;
          return getComputedStyle(probe).color;
        };
        const lum = (c) => {
          const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
        };
        const ratio = (a, b) => {
          const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p);
          return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
        };
        const hex = (c) => "#" + rgb(c).map((v) => v.toString(16).padStart(2, "0")).join("");
        const ground = resolve("var(--bg)");
        const body = resolve("var(--fg-body)");
        const dim = resolve("var(--fg-dim)");
        const drawn = getComputedStyle(stage).backgroundColor;
        const mixes = {};
        for (const p of [6, 8, 10, 12]) {
          const m = resolve(`color-mix(in oklab, var(--bg) ${100 - p}%, var(--fg) ${p}%)`);
          mixes[p] = { stage: hex(m), body: ratio(body, m), dim: ratio(dim, m), step: ratio(m, ground) };
        }
        probe.remove();
        return { appearance: base, ground: hex(ground), stage: hex(drawn), body: ratio(body, drawn), dim: ratio(dim, drawn), step: ratio(drawn, ground), mixes };
      }, base),
    );
  }
  await browser.close();
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
  for (const r of rows) console.log(r.appearance, r.ground, r.stage, "body", r.body, "dim", r.dim, "step", r.step, "| 10%:", r.mixes[10].dim, "12%:", r.mixes[12].dim);
})();
