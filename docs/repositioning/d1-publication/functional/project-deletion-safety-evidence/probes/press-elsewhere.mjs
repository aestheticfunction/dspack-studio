// With the question open on the second card, one real press (mouse or tap) on a control of another card: does that control act, and is the question gone?
// node press-elsewhere.mjs [sizes]   (PDS_BASE; loopback only)
import { ACTING, PROJECTS, REMOVE, SIZES, box, frames, held, launch, open, seed, tap } from "./lib.mjs";
const sizes = process.argv[2]?.split(",") ?? SIZES;
const browser = await launch();
for (const size of sizes) for (const how of ["mouse", "tap"]) {
  const page = await open(browser, size, { touch: how === "tap" });
  const out = [];
  for (const other of [PROJECTS[0].id, PROJECTS[2].id]) for (const [what, did] of [["duplicate", async () => (await held(page)).length === 4], ["rename", async () => (await page.locator(`[data-testid="project-rename-input-${other}"], [data-testid^="project-${other}"] input`).count()) > 0], ["delete", async () => Boolean(await box(page, ACTING(other)))]]) for (const fy of [0.1, 0.5, 0.9]) {
    await seed(page);
    const id = PROJECTS[1].id;
    const q = `[data-testid="project-${what}-${other}"]`;
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), REMOVE(id));
    await page.locator(REMOVE(id)).click(); await frames(page);
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "nearest", behavior: "instant" }), q); await frames(page);
    const p = await box(page, q);
    const [x, y] = [(p.left + p.right) / 2, p.top + (p.bottom - p.top) * fy];
    if (how === "mouse") { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up(); } else await tap(page, x, y);
    await page.waitForTimeout(100);
    out.push({ other, what, fy, acted: await did(), gone: !(await box(page, ACTING(id))) });
  }
  const lost = out.filter((o) => !o.acted), open_ = out.filter((o) => !o.gone);
  console.log(`${size.padEnd(10)} ${how.padEnd(5)} acted ${out.length - lost.length} of ${out.length}; question gone ${out.length - open_.length} of ${out.length}${lost.length ? `; lost: ${lost.map((o) => `${o.other} ${o.what} ${o.fy}`).join(", ")}` : ""}`);
  await page.context().close();
}
await browser.close();
