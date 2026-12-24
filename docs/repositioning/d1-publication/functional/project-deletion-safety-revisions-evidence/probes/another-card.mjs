// Remove pressed six times at one place on a card, while another card's question is still open: the first press closes that one, which makes its card shorter and
// moves what is below it. Every pair of cards, the page at several places. Recorded: every control a press reached, projects removed, whether anything stored differs,
// and how far Remove is from where it was pressed each time it is shown again (with how far the page could still have been scrolled back).
//   node another-card.mjs <sizes> [mouse|tap] [--half]     --half: the page shown at half its size
import { ACTING, REMOVE, box, frames, held, launch, open, r1, tap } from "./lib.mjs";
const sizes = process.argv[2].split(","), by = process.argv[3] ?? "mouse", half = process.argv.includes("--half"), LABEL = process.env.PDS_LABEL ?? "";
const FIVE = [
  { id: "pds-a", name: "Disposable A", description: "" },
  { id: "pds-b", name: "Disposable B", description: "A longer description, so that this card is taller than the ones beside it and they have room to spare above their buttons." },
  { id: "pds-c", name: "Disposable C with a longer name than the others have", description: "Short." },
  { id: "pds-d", name: "Disposable D", description: "" },
  { id: "pds-e", name: "Disposable E", description: "Last." },
];
const browser = await launch(), sum = { asked: 0, removed: 0, other: 0, changed: 0, off: 0, offWithRoom: 0 };
for (const size of sizes) {
  const page = await open(browser, size, { touch: true, projects: FIVE, acceptDownloads: true });
  const ready = async () => { if (half) await page.addStyleTag({ content: "html { zoom: 0.5 }" }); await page.evaluate(() => { window.__c = []; document.addEventListener("click", (e) => { const t = e.target.closest?.("button, a, input"); window.__c.push(t ? (t.dataset.testid ?? t.textContent.trim()) : ""); }, true); }); };
  await ready();
  const snap = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const clean = await page.evaluate(() => Object.entries(localStorage)), before = await snap(), it = { asked: 0, removed: 0, other: 0, changed: 0, off: 0, offWithRoom: 0 }, met = {}; let far = 0;
  for (const first of FIVE) for (const { id } of FIVE) if (id !== first.id) for (const where of [0, 0.3, 0.8]) {
    await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), REMOVE(first.id)); await page.locator(REMOVE(first.id)).click();
    // The page at its top, or with the second Remove at a part of the window; the first question stays open.
    const r = await box(page, REMOVE(id)), h = page.viewportSize().height;
    await page.evaluate((y) => scrollBy({ top: y, behavior: "instant" }), where === 0 ? -1e6 : r.top - h * where * 0.9); await page.mouse.move(1, 1); await frames(page, 2); await page.waitForTimeout(220);
    const p = await box(page, REMOVE(id)), x = (p.left + p.right) / 2, y = (p.top + p.bottom) / 2;
    const free = y > 0 && y < h && (await page.evaluate(([q, x, y]) => document.querySelector(q).contains(document.elementFromPoint(x, y)), [REMOVE(id), x, y])) && (await box(page, ACTING(first.id)));
    if (free) {
      await page.evaluate(() => { window.__c = []; }); let drift = 0, room = 0;
      for (let k = 0; k < 6; k++) {
        await (by === "tap" ? tap(page, x, y, 16, 30) : page.mouse.click(x, y)); await frames(page, 2); await page.waitForTimeout(60);
        const now = k ? await box(page, REMOVE(id)) : null;
        if (now && Math.abs(now.top - p.top) > 2.5 && Math.abs(now.top - p.top) > drift) { drift = Math.abs(now.top - p.top); room = await page.evaluate((up) => (up ? scrollY : document.documentElement.scrollHeight - innerHeight - scrollY), now.top < p.top); }
      }
      const clicks = await page.evaluate(() => window.__c), others = clicks.filter((c) => c && c !== `project-delete-${id}` && c !== "Keep it"), now = await held(page).catch(() => []), lost = FIVE.filter((q) => !now.includes(q.id)).length, c = (await snap()) !== before;
      it.asked++; it.removed += lost; if (others.length) it.other++; if (c) it.changed++; if (drift) it.off++; if (drift && room > 1) it.offWithRoom++; far = Math.max(far, drift);
      for (const o of others) met[o.replace(/-pds-\w$|-[0-9a-f-]{36}$/, "")] = (met[o.replace(/-pds-\w$|-[0-9a-f-]{36}$/, "")] ?? 0) + 1;
    }
    await page.evaluate((e) => { localStorage.clear(); for (const [k, v] of e) localStorage.setItem(k, v); }, clean); await page.reload(); await page.getByTestId("projects-grid").waitFor(); await ready();
  }
  for (const k of Object.keys(sum)) sum[k] += it[k];
  console.log(`${LABEL} ${by} ${size.padEnd(9)}${half ? " at half its size" : ""}: ${JSON.stringify(it)}; at most ${r1(far)} px away; other controls: ${JSON.stringify(met)}`);
  await page.context().close();
}
console.log(`${LABEL} ${by} TOTAL ${JSON.stringify(sum)}`);
await browser.close();
