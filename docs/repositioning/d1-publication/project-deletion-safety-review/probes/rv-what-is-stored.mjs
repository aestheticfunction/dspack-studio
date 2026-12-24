// Review probe 7b: what exactly is stored after four taps at one place with Remove 18 px below the application bar (1024 x 768,
// 16 px contact): every entry and record there was, compared byte for byte, and what was added.   node rv-what-is-stored.mjs   (RV_BASE)
import { FIVE, REMOVE, dims, frames, launch, rect, seed, stored, touch } from "./rv-lib.mjs";
const browser = await launch(); const context = await browser.newContext({ viewport: dims("1024x768"), hasTouch: true }); const page = await context.newPage();
await page.goto(`${process.env.RV_BASE}/`); await seed(page); const clean = await stored(page);
const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
const id = FIVE[0].id;
await page.evaluate(([q, pad]) => scrollBy(0, document.querySelector(q).getBoundingClientRect().top - pad - 18), [REMOVE(id), pad]); await frames(page);
const b = await rect(page, REMOVE(id)); const x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2;
for (let i = 0; i < 4; i++) { await touch(page, x, y, 16); await page.waitForTimeout(80); }
const now = await stored(page);
const was = JSON.parse(clean.local["composer.projects.v1"]), is = JSON.parse(now.local["composer.projects.v1"]);
console.log("entries before", was.length, "after", is.length);
for (const p of was) { const q = is.find((e) => e.id === p.id); console.log(p.id, q ? (JSON.stringify(q) === JSON.stringify(p) ? "entry identical" : "ENTRY DIFFERS " + JSON.stringify(q) + " was " + JSON.stringify(p)) : "GONE"); }
for (const q of is.filter((e) => !was.some((p) => p.id === e.id))) console.log("new entry:", JSON.stringify(q));
for (const k of Object.keys(clean.local)) if (k !== "composer.projects.v1" && clean.local[k] !== now.local[k]) console.log("DIFFERS", k);
console.log("keys added:", Object.keys(now.local).filter((k) => !(k in clean.local)).join(", "));
console.log("order of ids after:", is.map((e) => e.id.slice(0, 8)).join(", "));
await browser.close();
