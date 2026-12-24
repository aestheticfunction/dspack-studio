// PDS-D12: how the question is asked does not change. At two builds, side by side: Remove pressed at every place of the window (each card, every STEP px of
// page scroll), and where the page, the question and its two buttons then stand. Each place is reached afresh, by a reload, or after the place before it (--in-turn), and is measured once the card has come to rest.
//   node asking.mjs <sizes> <step> <base A> <base B> [--in-turn]
import { ACTING, PROJECTS, REMOVE, box, frames, launch, maxScroll, open, r1, scrollTo } from "./lib.mjs";
const [sizes, step, ...bases] = [process.argv[2].split(","), Number(process.argv[3]), process.argv[4], process.argv[5]], turn = process.argv.includes("--in-turn");
const browser = await launch(); let places = 0, differ = 0;
for (const size of sizes) {
  const got = await Promise.all(bases.map(async (base) => {
    const page = await open(browser, size), out = {};
    await page.goto(base + "/"); await page.evaluate((e) => { localStorage.clear(); for (const [k, v] of e) localStorage.setItem(k, v); }, await (async () => { const p = await open(browser, size); const e = await p.evaluate(() => Object.entries(localStorage)); await p.context().close(); return e; })());
    const fresh = async () => { await page.reload(); await page.getByTestId("projects-grid").waitFor(); await page.evaluate(() => document.fonts.ready); };
    await fresh(); const max = await maxScroll(page);
    for (const { id } of PROJECTS) for (let y = 0; y < max + step; y += step) {
      if (!turn) await fresh();
      await page.mouse.move(1, 1); await scrollTo(page, Math.min(y, max)); await page.waitForTimeout(250); const p = await box(page, REMOVE(id)), at = await page.evaluate(() => scrollY);
      const free = await page.evaluate((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return [r.top + 1, r.bottom - 1].every((yy) => yy > 0 && yy < innerHeight && e.contains(document.elementFromPoint((r.left + r.right) / 2, yy))); }, REMOVE(id));
      if (!free) continue;
      await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2); await page.waitForTimeout(300); // the card has lifted by 2 px under the pointer
     
      const q = await page.evaluate((s) => { const g = document.querySelector(s)?.closest("[role=group]"); if (!g) return null; const r = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map((n) => Math.round(n * 2) / 2).join(" "); }; return [g, ...g.querySelectorAll("button")].map(r).join(" | "); }, ACTING(id));
      out[`${id} ${Math.min(y, max)}`] = `Remove ${r1(p.top)} moved ${r1((await page.evaluate(() => scrollY)) - at)} question, buttons ${q}`;
      await page.keyboard.press("Escape"); await frames(page, 2);
    }
    await page.context().close(); return out;
  }));
  const keys = [...new Set(got.flatMap(Object.keys))], d = keys.filter((k) => got[0][k] !== got[1][k]); places += keys.length; differ += d.length;
  console.log(`${size.padEnd(9)} ${turn ? "in turn" : "afresh "}: ${keys.length} places, asked differently at ${d.length}`); for (const k of d.slice(0, 4)) console.log(`   ${k}\n      A ${got[0][k]}\n      B ${got[1][k]}`);
}
console.log(`TOTAL ${places} places, asked differently at ${differ}`); await browser.close();
