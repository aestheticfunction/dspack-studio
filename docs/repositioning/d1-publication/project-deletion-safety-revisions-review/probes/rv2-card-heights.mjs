// Second review, probe 13: how high a project's name, its Rename field and its card are, and what closing the field does
// to the card's height, for the five projects of probe 12 at its three sizes.   node rv2-card-heights.mjs   (RV_BASE)
import { launch, seed, dims, frames } from "./rv-lib.mjs";
const WORDS = "A project named at some length by someone who writes names out in full and does not stop when the line does but carries on".split(" ");
const named = (n) => { let s = ""; for (const w of WORDS) { if ((s + " " + w).length > n) break; s = s ? s + " " + w : w; } return s; };
const P = [["rn-a", "Alpha"], ["rn-b", named(36)], ["rn-c", named(58)], ["rn-d", named(84)], ["rn-e", named(122)]].map(([id, name]) => ({ id, name, description: "" }));
const b = await launch();
for (const size of ["320x568", "390x844", "768x1024"]) {
  const c = await b.newContext({ viewport: dims(size) }); const p = await c.newPage(); await p.goto(process.env.RV_BASE + "/"); await seed(p, P);
  const out = [];
  for (const { id } of P) {
    const before = await p.evaluate((id) => { const card = document.querySelector(`[data-testid="project-${id}"]`); const h = card.querySelector("h2, h3, [class*=title], strong") ?? card.firstElementChild; const r = h.getBoundingClientRect(); return { card: card.getBoundingClientRect().height, name: r.height, lh: parseFloat(getComputedStyle(h).lineHeight) }; }, id);
    await p.locator(`[data-testid="project-rename-${id}"]`).click(); await frames(p);
    const during = await p.evaluate((id) => ({ card: document.querySelector(`[data-testid="project-${id}"]`).getBoundingClientRect().height, field: document.activeElement.getBoundingClientRect().height }), id);
    await p.keyboard.press("Escape"); await frames(p);
    out.push(`${id}: name ${Math.round(before.name * 10) / 10} px high (line ${before.lh}), card ${Math.round(before.card * 10) / 10}; with its field open: field ${Math.round(during.field * 10) / 10}, card ${Math.round(during.card * 10) / 10}; closing the field changes the card by ${Math.round((before.card - during.card) * 10) / 10}`);
  }
  console.log(size + "\n  " + out.join("\n  ")); await c.close();
}
await b.close();
