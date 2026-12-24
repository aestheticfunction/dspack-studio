// Remove pressed four times at one place while a Rename field is still open, on the same card or another: the press closes it, which moves the cards. How far Remove
// is from where it was pressed, each time it is shown again. Printed only where that is over 1 px.     node rename-open.mjs     (PDS_BASE)
import { ACTING, REMOVE, box, frames, launch, open, r1 } from "./lib.mjs";
const FIVE = [
  { id: "pds-a", name: "Disposable A", description: "" },
  { id: "pds-b", name: "Disposable B", description: "A longer description, so that this card is taller than the ones beside it and they have room to spare above their buttons." },
  { id: "pds-c", name: "Disposable C with a longer name than the others have", description: "Short." },
  { id: "pds-d", name: "Disposable D", description: "" },
  { id: "pds-e", name: "Disposable E", description: "Last." },
];
const b = await launch();
for (const [half, size] of [[true, "1024x768"], [true, "1280x720"], [false, "1920x1080"], [false, "390x844"], [false,"768x1024"]]) for (const other of FIVE) for (const id of ["pds-c", "pds-e"]) {
  const page = await open(b, size, { touch: true, projects: FIVE }); if (half) await page.addStyleTag({ content: "html { zoom: 0.5 }" }); await frames(page, 2);
  await page.locator(`[data-testid="project-rename-${other.id}"]`).click(); await frames(page, 2);
  await page.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); scrollBy({ top: r.top - innerHeight * 0.8, behavior: "instant" }); }, REMOVE(id)); await frames(page, 2);
  const r = await box(page, REMOVE(id)), out = [r1(r.top)], y0 = await page.evaluate(() => scrollY);
  for (let i = 0; i < 4; i++) { await page.mouse.click(r.left + 9.7, r.top + 1); await frames(page, 2); await page.waitForTimeout(60); const q = await box(page, REMOVE(id)); out.push(q ? r1(q.top - r.top) : (await box(page, ACTING(id))) ? "asked" : "gone"); }
  if (out.slice(1).some((o) => typeof o === "number" && Math.abs(o) > 1)) console.log(half ? "half" : "full", size, "Rename open on", other.id, "Remove pressed on", id, out.join(" "), "scrollY", y0, await page.evaluate(() => scrollY));
  await page.context().close();
}
await b.close();
