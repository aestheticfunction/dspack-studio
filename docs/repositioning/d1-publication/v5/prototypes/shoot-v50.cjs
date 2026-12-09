// V5.0 screens and measurements: node shoot-v50.cjs <absolute path to this directory> <screens directory> [<measurements.json>]
// Screens are JPEG, quality 82, one CSS pixel per pixel. The grid measures direction A at 3, 9, 12 and 20 steps on four widths.
const { chromium } = require("playwright");
const fs = require("fs");
const [dir, out, json] = process.argv.slice(2);
const SIZES = { 1440: [1440, 900], 1024: [1024, 768], 820: [820, 1180], 390: [390, 844] };

// [file name, hash, widths]
const SCENES = [
  ["01-new-project", "scene=new-project", [1440, 820, 390]],
  ["02-screen", "scene=screen", [1440, 820, 390]],
  ["03-new", "scene=new", [1440, 390]],
  ["04-overview-12", "scene=overview&steps=12&sel=7", [1440, 820, 390]],
  ["05-storyboard-3", "scene=storyboard&steps=3&sel=2", [1440, 820, 390]],
  ["06-storyboard-12", "scene=storyboard&steps=12&sel=7", [1440, 1024, 390]],
  ["07-screen-12", "scene=screen3&steps=12&sel=7", [1440, 820, 390]],
  ["08-outline", "scene=outline&steps=3&sel=1", [1440, 390]],
  ["09-waiting", "scene=states&steps=9&sel=2", [1440, 820, 390]],
  ["10-removed", "scene=states&steps=9&sel=3", [1440, 820, 390]],
  ["11-refused", "scene=states&steps=9&sel=4", [1440, 820, 390]],
  ["12-moves-on-shared", "scene=storyboard&steps=9&sel=7", [1440]],
  ["13-moves-on-dialog", "scene=storyboard&steps=20&sel=20", [1440]],
  ["14-moves-on-none-stale", "scene=storyboard&steps=20&sel=15&stale=1", [1440]],
  ["15-phone-inspector", "scene=storyboard&steps=9&sel=7&sheet=insp", [390]],
  ["16-phone-list", "scene=storyboard&steps=9&sel=7&sheet=list", [390]],
  ["17-walk", "scene=walk&steps=3&sel=2", [1440, 390]],
  ["18-walk-end", "scene=walk-end&steps=3", [1440, 390]],
  ["19-storyboard-20", "scene=storyboard&steps=20&sel=12", [1440, 390]],
  ["20-alt-continuous-zoom", "scene=cmp-zoom&steps=12&sel=7", [1440]],
  ["21-alt-separate-view", "scene=cmp-views&steps=12&sel=7", [1440]],
];

(async () => {
  const b = await chromium.launch();
  const page = async (hash, w) => {
    const [vw, vh] = SIZES[w];
    const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
    await p.goto(`file://${dir}/v50.html#${hash}`);
    await p.waitForTimeout(50);
    return p;
  };
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  if (out) {
    fs.mkdirSync(out, { recursive: true });
    for (const [name, hash, widths] of SCENES) {
      for (const w of widths) {
        const p = await page(hash, w);
        await p.screenshot({ path: `${out}/${name}-${w}.jpg`, type: "jpeg", quality: 82 });
        console.log(name, w, "horizontal overflow px:", await overflow(p));
        await p.close();
      }
    }
  }

  // The measurement grid: storyboard, overview and screen focus, each journey length on each width.
  const grid = [];
  for (const n of [3, 9, 12, 20]) {
    for (const w of [1440, 1024, 820, 390]) {
      const sel = n <= 3 ? 2 : Math.ceil(n * 0.6);
      const row = { steps: n, width: w, height: SIZES[w][1] };
      let p = await page(`scene=storyboard&steps=${n}&sel=${sel}`, w);
      Object.assign(row, await p.evaluate(() => {
        const vw = innerWidth, vh = innerHeight;
        const r = (el) => el.getBoundingClientRect();
        const stage = r(document.querySelector(".stage"));
        const art = r(document.querySelector(".board .paper, .board .state-box"));
        const strip = r(document.querySelector(".strip"));
        const row = document.querySelector(".strip-row"), rr = r(row);
        const cards = [...row.querySelectorAll(".card:not(.add)")];
        const whole = cards.filter((c) => { const b = r(c); return b.left >= rr.left - 0.5 && b.right <= rr.right + 0.5; }).length;
        const cur = r(row.querySelector("[aria-current]"));
        return {
          stagePct: Math.round((stage.width / vw) * 100),
          artboardPx: Math.round(art.width),
          stripTop: Math.round(strip.top), stripInView: strip.bottom <= vh + 0.5,
          cardsWhole: whole, cardPx: Math.round(r(cards[0]).width),
          selectedInView: cur.left >= rr.left - 0.5 && cur.right <= rr.right + 0.5,
          overflowPx: document.documentElement.scrollWidth - vw,
        };
      }));
      await p.close();
      p = await page(`scene=overview&steps=${n}&sel=${sel}`, w);
      Object.assign(row, await p.evaluate(() => {
        const vh = innerHeight;
        const cards = [...document.querySelectorAll(".over-grid .card:not(.add)")].map((c) => c.getBoundingClientRect());
        const tops = [...new Set(cards.map((c) => Math.round(c.top)))];
        const over = document.querySelector(".over").getBoundingClientRect();
        return {
          overviewCols: cards.filter((c) => Math.round(c.top) === tops[0]).length,
          overviewRows: tops.length,
          overviewWholeInView: cards.filter((c) => c.top >= over.top && c.bottom <= Math.min(vh, over.bottom) + 0.5).length,
          overviewPicPx: Math.round(document.querySelector(".over-grid .card .pic").getBoundingClientRect().width),
        };
      }));
      await p.close();
      p = await page(`scene=screen3&steps=${n}&sel=${sel}`, w);
      row.focusArtboardPx = await p.evaluate(() => Math.round(document.querySelector(".board .paper, .board .state-box").getBoundingClientRect().width));
      await p.close();
      grid.push(row);
    }
  }
  console.table(grid);
  if (json) fs.writeFileSync(json, JSON.stringify(grid, null, 1) + "\n");
  await b.close();
})();
