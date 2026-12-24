// Review probe 4: the removing button itself pressed again and again at one place ("Remove it" at the head; "Really
// remove?" at main): two to ten presses by mouse and by tap, and Enter ten times and held by key. After every press: how
// many projects are left, what the press reached, whether a file was downloaded, whether the Projects page was left,
// and which stored keys differ. Five, two and one disposable projects; the first card and a middle one.
//   node rv-twice.mjs <sizes|-> <mouse,touch,keys|->        (RV_BASE, RV_LABEL, RV_OBS)
import { ACTS, FIVE, ONE, OWN, REMOVE, REPORTED, TWO, args, clicksSeen, differing, dims, frames, launch, listed, note, rect, say, seed, stored, touch, watchClicks } from "./rv-lib.mjs";

const sizes = args(2, [...REPORTED, ...OWN]);
const modes = args(3, ["mouse", "touch", "keys"]);
const LABEL = (process.env.RV_LABEL ?? "").padEnd(5);
const browser = await launch();
const total = { sequences: 0, removedOne: 0, removedMore: 0, exported: 0, opened: 0, other: 0 };

for (const size of sizes) for (const mode of modes) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: mode === "touch", acceptDownloads: true });
  const page = await context.newPage();
  let downloads = 0; page.on("download", (d) => { downloads++; d.cancel().catch(() => {}); });
  await page.goto(`${process.env.RV_BASE}/`);
  const seen = { sequences: 0, removedOne: 0, removedMore: 0, exported: 0, opened: 0, other: 0, most: 0, reached: new Set() };
  const cases = [];
  for (const [name, set] of [["five", FIVE], ["two", TWO], ["one", ONE]]) for (const card of name === "five" ? [0, 2] : [0])
    for (const [kind, gap, radius] of mode === "mouse" ? [["ten presses", 60], ["ten presses", 400], ["two presses", 0]] : mode === "touch" ? [["ten presses", 90, 0], ["ten presses", 90, 16], ["ten presses", 400, 16]] : [["Enter ten times", 60], ["Enter held"]])
      cases.push({ name, set, card, kind, gap, radius });

  for (const c of cases) {
    await seed(page, c.set); await watchClicks(page); downloads = 0;
    const clean = await stored(page), id = c.set[c.card].id;
    await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), REMOVE(id)); await frames(page);
    // Ask, then find the removing button and aim at its middle.
    if (mode === "keys") { await page.locator(REMOVE(id)).focus(); await page.keyboard.press("Enter"); }
    else await page.locator(REMOVE(id)).click();
    await frames(page);
    const a = await rect(page, ACTS(id)); if (!a) { note({ size, mode, ...c, set: undefined, skipped: "no removing button" }); continue; }
    const x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2;
    if (mode === "keys") await page.locator(ACTS(id)).focus();
    await clicksSeen(page);
    const steps = [];
    const n = c.kind.startsWith("two") ? 2 : c.kind === "Enter held" ? 14 : 10;
    for (let i = 0; i < n; i++) {
      if (mode === "mouse") await page.mouse.click(x, y);
      else if (mode === "touch") await touch(page, x, y, c.radius);
      else if (c.kind === "Enter held") await page.keyboard.down("Enter");
      else await page.keyboard.press("Enter");
      if (c.gap) await page.waitForTimeout(c.gap);
      const left = await listed(page), onProjects = (await page.getByTestId("projects-grid").count()) > 0 || (await page.getByTestId("projects-empty").count()) > 0;
      steps.push({ left: c.set.filter((p) => left.includes(p.id)).length, others: left.filter((q) => !c.set.some((p) => p.id === q)).length, reached: (await clicksSeen(page)).join(","), downloads, onProjects });
    }
    if (c.kind === "Enter held") await page.keyboard.up("Enter");
    await page.waitForTimeout(150);
    const removed = c.set.length - steps.at(-1).left, now = await stored(page);
    const keys = differing(clean, now).filter((k) => !k.includes(id));
    const opened = steps.some((s) => !s.onProjects) || steps.some((s) => /project-build-/.test(s.reached));
    const other = keys.filter((k) => !/composer\.projects\.v1|composer\.lastProject\.v1/.test(k));
    seen.sequences++; if (removed === 1) seen.removedOne++; if (removed > 1) seen.removedMore++; if (downloads) seen.exported++; if (opened) seen.opened++; if (other.length) seen.other++;
    seen.most = Math.max(seen.most, removed); for (const s of steps) for (const r of s.reached.split(",")) if (r) seen.reached.add(r.replace(/rv-(one|two|three|four|five)/, "<a card>"));
    note({ size, mode, projects: c.name, card: c.card, kind: c.kind, gap: c.gap, radius: c.radius, removed, downloads, opened, keysChangedBesidesItsOwn: keys, steps });
  }
  say(`${LABEL} ${size.padEnd(9)} ${mode.padEnd(5)}: ${seen.sequences} sequences; removed exactly the one aimed at ${seen.removedOne}, more than one ${seen.removedMore} (most ${seen.most}); a file downloaded in ${seen.exported}; a project opened in ${seen.opened}; other records changed in ${seen.other}; reached: ${[...seen.reached].sort().join(" ")}`);
  for (const k of Object.keys(total)) total[k] += seen[k];
  await context.close();
}
say(`${LABEL} TOTAL: ${total.sequences} sequences; removed exactly one ${total.removedOne}, more than one ${total.removedMore}; a file downloaded in ${total.exported}; a project opened in ${total.opened}; other records changed in ${total.other}`);
await browser.close();
