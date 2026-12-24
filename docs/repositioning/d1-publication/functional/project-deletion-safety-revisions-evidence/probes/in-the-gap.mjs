// A finger in the 8 px between Remove and the buttons around it, where the browser gives a tap to the nearest control it covers: six taps at one place, from a card
// at rest and from one that an earlier tap has left lifted. A sequence counts if its first tap asked. Recorded: every control the six reached, and whether anything
// stored differs. Each place is reached with nothing scrolled by the product: Remove in the middle of what is seen.
//   node in-the-gap.mjs <sizes> [--cards=a,b] [--no-lift]     --no-lift: the card is kept from lifting, by a style added to the page
import { ACTING, REMOVE, box, frames, launch, open, r1, tap } from "./lib.mjs";
const args = process.argv.slice(2), sizes = args[0].split(","), LABEL = process.env.PDS_LABEL ?? "";
const FIVE = [
  { id: "pds-a", name: "Disposable A", description: "" },
  { id: "pds-b", name: "Disposable B", description: "A longer description, so that this card is taller than the ones beside it and they have room to spare above their buttons." },
  { id: "pds-c", name: "Disposable C with a longer name than the others have", description: "Short." },
  { id: "pds-d", name: "Disposable D", description: "" },
];
const browser = await launch(), sum = { asked: 0, other: 0, changed: 0 };
for (const size of sizes) {
  const page = await open(browser, size, { touch: true, projects: FIVE, acceptDownloads: true });
  const ready = async () => {
    await page.getByTestId("projects-grid").waitFor();
    if (args.includes("--no-lift")) await page.addStyleTag({ content: ".af-card { transform: none !important }" });
    await page.evaluate(() => { window.__c = []; document.addEventListener("click", (e) => { const t = e.target.closest?.("button, a, input"); window.__c.push(t ? (t.dataset.testid ?? t.textContent.trim()) : ""); }, true); });
  };
  await ready();
  const snap = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const clean = await page.evaluate(() => Object.entries(localStorage)), before = await snap(), it = { asked: 0, other: 0, changed: 0 }, worst = [];
  for (const id of (args.find((a) => a.startsWith("--cards="))?.slice(8) ?? "pds-a,pds-c,pds-d").split(",")) {
    const near = await page.evaluate((q) => { const R = document.querySelector(q), r = R.getBoundingClientRect(); return [...R.closest(".af-btn-row").querySelectorAll("button")].filter((e) => e !== R).map((e) => e.getBoundingClientRect()).map((b) => [b.left - r.left, b.top - r.top, b.right - r.left, b.bottom - r.top]); }, REMOVE(id));
    const above = near.some((b) => b[3] <= -4 && b[3] > -16), beside = near.some((b) => b[2] <= -4 && b[2] > -16 && b[3] > 4);
    const places = [];
    if (above) for (const x of [0, 14, 40]) for (const y of [-6, -5, -4, -3, -2, -1]) places.push([x, y]);
    if (beside) for (const x of [-6, -5, -4, -3, -2, -1]) for (const y of [16]) places.push([x, y]);
    for (const [fx, fy] of places) for (const radius of [8, 16]) for (const lifted of [false, true]) {
      const gap = [0, 300][(Math.abs(fx + fy) + radius / 8) % 2];
      await page.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); scrollBy({ top: r.top - innerHeight / 2, behavior: "instant" }); }, REMOVE(id));
      await page.mouse.move(1, 1); await frames(page, 2); await page.waitForTimeout(240);
      const p = await box(page, REMOVE(id)); // at rest
      if (lifted) { await page.evaluate((q) => { const r = document.querySelector(q).closest(".af-card").getBoundingClientRect(); window.__at = [r.left + 30, r.bottom - 4]; }, REMOVE(id)); const [x, y] = await page.evaluate(() => window.__at); await page.mouse.move(x, y); await page.waitForTimeout(240); }
      await page.evaluate(() => { window.__c = []; });
      const press = () => tap(page, p.left + fx, p.top + fy, radius, 30);
      await press(); await frames(page, 2);
      if (await box(page, ACTING(id))) {
        for (let k = 1; k < 6; k++) { if (gap) await page.waitForTimeout(gap); await press(); await frames(page, 2); }
        const clicks = await page.evaluate(() => window.__c), others = clicks.filter((c) => c && c !== `project-delete-${id}` && c !== "Keep it"), c = (await snap()) !== before;
        it.asked++; if (others.length) it.other++; if (c) it.changed++;
        if (others.length || c) worst.push({ id, fx, fy, radius, lifted, gap, reached: others[0] });
      }
      if ((await snap()) !== before || !(await page.getByTestId("projects-grid").isVisible())) { await page.evaluate((e) => { localStorage.clear(); for (const [k, v] of e) localStorage.setItem(k, v); }, clean); await page.reload(); await ready(); }
      else for (let i = 0; i < 2 && (await box(page, ACTING(id))); i++) await page.keyboard.press("Escape");
      if (await page.locator("input:focus").count()) await page.keyboard.press("Escape");
    }
  }
  for (const k of Object.keys(sum)) sum[k] += it[k];
  console.log(`${LABEL} ${size.padEnd(9)}${args.includes("--no-lift") ? " no lift" : ""}: ${it.asked} sequences asked; another control reached in ${it.other}; stored records differ after ${it.changed}${worst.length ? "\n   " + worst.slice(0, 12).map((w) => JSON.stringify(w)).join("\n   ") : ""}`);
  await page.context().close();
}
console.log(`${LABEL} TOTAL${args.includes("--no-lift") ? " no lift" : ""}: ${JSON.stringify(sum)}`);
await browser.close();
