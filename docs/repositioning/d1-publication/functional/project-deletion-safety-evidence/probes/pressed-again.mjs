// The same press again, with what a person adds to it: from inside and outside every edge, by mouse and by contacts of 1, 8 and 16 px, moved up to 8 px between
// the presses, the page scrolled between them, and 2 to 10 presses. Pseudo-random with a printed seed. Every press aims at where Remove was.
// Counts sequences that asked, projects removed, and sequences that changed another record: a scroll can bring another control, Duplicate or Open, under the press.   node pressed-again.mjs <sizes> <sequences> [--zoom=N] [--text=N] [--seed=N]
import { ACTING, PROJECTS, REMOVE, box, frames, gaps, held, launch, open, r1, tap } from "./lib.mjs";
const args = process.argv.slice(2);
const opt = (n, d) => Number(args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d);
const [sizes, count] = [args[0].split(","), Number(args[1])];
const [zoom, text, seedOf] = [opt("zoom", 1), opt("text", 1), opt("seed", 1)];
let s = seedOf; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648); const pick = (a) => a[Math.floor(rnd() * a.length)]; const between = (a, b) => a + rnd() * (b - a);
const browser = await launch();
for (const size of sizes) {
  const page = await open(browser, size, { touch: true });
  const css = `${zoom === 1 ? "" : `html { zoom: ${zoom} }`} ${text === 1 ? "" : `.af-card .st-btn { font-size: ${12 * text}px !important } .af-card p, .af-card span, .af-card__title { font-size: ${14 * text}px !important }`}`;
  const style = () => page.addStyleTag({ content: css });
  await style();
  const snap = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => !k.startsWith("dl")).sort().map((k) => [k, localStorage.getItem(k)])));
  const clean = await page.evaluate(() => Object.entries(localStorage));
  const back = async () => { await page.evaluate((e) => { localStorage.clear(); for (const [k, v] of e) localStorage.setItem(k, v); }, clean); await page.reload(); await page.getByTestId("projects-grid").waitFor(); await style(); };
  const before = await snap();
  let asked = 0, removed = 0, changed = 0, still = 0, presses = 0, least = Infinity; const how = { mouse: 0, tap: 0 }; const worst = [];
  for (let n = 0; n < count; n++) {
    const id = pick(PROJECTS).id;
    await page.evaluate(([q, b]) => document.querySelector(q).scrollIntoView({ block: b, behavior: "instant" }), [REMOVE(id), pick(["center", "nearest", "center", "end"])]);
    await frames(page, 1);
    const p = await box(page, REMOVE(id));
    const radius = pick([0, 1, 8, 16]); // 0: the mouse
    const out = radius ? 15 : 0;
    let [x, y] = [between(p.left - out, p.right + out), between(p.top - out, p.bottom + out)];
    const press = () => (radius ? tap(page, x, y, radius, 30) : page.mouse.click(x, y));
    await press(); presses++; await frames(page, 2);
    const a = await box(page, ACTING(id));
    if (!a) { if ((await snap()) !== before) await back(); continue; } // from outside, it reached another control or none
    asked++; how[radius ? "tap" : "mouse"]++;
    least = Math.min(least, gaps(p, a).across);
    const more = pick([1, 1, 1, 2, 3, 9]);
    const script = [];
    for (let k = 0; k < more; k++) {
      const gap = pick([0, 0, 60, 120, 300, 700]); if (gap) await page.waitForTimeout(gap);
      const scroll = rnd() < 0.3 ? Math.round(between(-160, 160)) : 0; if (scroll) { await page.evaluate((v) => scrollBy({ top: v, behavior: "instant" }), scroll); await frames(page, 1); }
      const near = rnd() < 0.5 ? 8 : 0; x += between(-near, near) / 2; y += between(-near, near) / 2;
      script.push({ gap, scroll }); await press(); presses++;
    }
    await page.waitForTimeout(40);
    const gone = PROJECTS.length - (await held(page)).filter((i) => PROJECTS.some((q) => q.id === i)).length;
    if (gone) { removed += gone; worst.push({ n, id, radius, x: r1(x - p.left), y: r1(y - p.top), script }); }
    const c = (await snap()) !== before;
    if (c && !gone) { changed++; if (!script.some((q) => q.scroll)) { still++; worst.push({ n, id, radius, x: r1(x - p.left), y: r1(y - p.top), script, held: await held(page) }); } }
    if (c || !(await page.getByTestId("projects-grid").isVisible())) await back(); else { await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); if (await box(page, ACTING(id))) await page.mouse.click(1, 1); }
  }
  console.log(`${size.padEnd(10)} zoom ${zoom} text ${text} seed ${seedOf}: ${count} sequences, ${asked} asked (mouse ${how.mouse}, tap ${how.tap}), ${presses} presses; projects removed ${removed}; other records changed in ${changed} (${still} of them with no scroll between the presses); least sideways ${r1(least)}${worst.length ? ` WORST ${JSON.stringify(worst.slice(0, 2))}` : ""}`);
  await page.context().close();
}
await browser.close();
