// At which window widths the acting button comes to lie over the pressed Remove: every width from..to by step, at one height, the first card.
// node widths.mjs <from> <to> <step> [zoom] [text]   (PDS_BASE; loopback only). zoom: the page's; text: the cards' text, enlarged alone. Distances are on the screen.
import { ACTING, PROJECTS, REMOVE, box, frames, gaps, launch, open, r1, scrollTo } from "./lib.mjs";
const [from, to, step, zoom = 1, text = 1] = process.argv.slice(2).map(Number);
const browser = await launch();
const page = await open(browser, "320x800");
const id = PROJECTS[0].id;
if (zoom !== 1) await page.addStyleTag({ content: `html { zoom: ${zoom} }` });
if (text !== 1) await page.addStyleTag({ content: `.af-card .st-btn { font-size: ${12 * text}px !important } .af-card p, .af-card span, .af-card__title { font-size: ${14 * text}px !important }` });
let run = null; const runs = []; let least = Infinity, leastAt = 0, sideLeast = Infinity;
for (let w = from; w <= to; w += step) {
  await page.setViewportSize({ width: w, height: 800 });
  await page.evaluate((q) => { document.activeElement?.blur(); document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }); }, REMOVE(id));
  await frames(page, 1);
  const p = await box(page, REMOVE(id));
  await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
  await frames(page, 2);
  const a = await box(page, ACTING(id));
  const g = gaps(p, a);
  const over = g.across < 0 && g.down < 0;
  const d = Math.max(g.across, g.down);
  if (d < least) { least = d; leastAt = w; }
  sideLeast = Math.min(sideLeast, g.across);
  if (!run || run.over !== over) runs.push((run = { over, from: w, to: w })); else run.to = w;
  await page.mouse.move(1, 1); await page.mouse.click(1, 1); await frames(page, 1);
}
console.log(`${zoom !== 1 || text !== 1 ? `zoom ${zoom}, text ${text}; ` : ""}widths ${from} to ${to} by ${step}: ${runs.map((r) => `${r.from}-${r.to} ${r.over ? "OVER the pressed place" : "elsewhere"}`).join("; ")}; least distance ${r1(least)} at ${leastAt}; least sideways ${r1(sideLeast)}`);
await browser.close();
