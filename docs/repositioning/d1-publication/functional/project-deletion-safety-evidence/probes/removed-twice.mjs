// The acting button itself pressed twice (or four times): what the later presses reach, once the next card has moved into the place. PDS-RL-5.
// node removed-twice.mjs [sizes]   (PDS_BASE; loopback only)
import { ACTING, PROJECTS, REMOVE, SIZES, box, frames, held, launch, open, seed } from "./lib.mjs";
const browser = await launch();
for (const size of process.argv[2]?.split(",") ?? SIZES) {
  const page = await open(browser, size); const out = [];
  for (const n of [2, 4]) for (const i of [0, 1]) {
    await seed(page); const id = PROJECTS[i].id;
    let downloads = 0; const on = () => downloads++; page.on("download", on);
    await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), REMOVE(id));
    await page.locator(REMOVE(id)).click(); await frames(page);
    const b = await box(page, ACTING(id)); const [x, y] = [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
    await page.mouse.click(x, y); await frames(page, 2);
    const next = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("button")?.getAttribute("data-testid") ?? "no button", [x, y]);
    for (let k = 1; k < n; k++) { await page.waitForTimeout(80); await page.mouse.click(x, y); }
    await page.waitForTimeout(150);
    const left = await page.evaluate(() => JSON.parse(localStorage.getItem("composer.projects.v1")).map((p) => p.id));
    out.push(`${PROJECTS[i].id} x${n}: next there ${next}; removed ${PROJECTS.filter((p) => !left.includes(p.id)).map((p) => p.id).join("+")}; on ${await page.getByTestId("projects-grid").isVisible() ? "Projects" : "the workspace"}; downloads ${downloads}`);
    page.off("download", on);
    if (!(await page.getByTestId("projects-grid").isVisible())) { await page.goto(page.url()); }
  }
  console.log(`${size}\n  ${out.join("\n  ")}`); await page.context().close();
}
await browser.close();
