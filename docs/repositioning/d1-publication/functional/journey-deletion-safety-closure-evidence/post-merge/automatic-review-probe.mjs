// Closure check of the two findings of the automatic Copilot review of #202: node probe.mjs <url>
// A local build of the merge, disposable data, Chromium. Changes nothing in the repository.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL = process.argv[2];
const step = (id, title, surfaceId) => ({ id: `step.${id}`, title, surfaceId });
const O = "ex.order-detail-summary", A = "ex.delete-account-confirmation";
const J = [
  { id: "flow.checkout", name: "Checkout", steps: [step("a", "Review the order", O), step("b", "Delete the account", A), step("c", "Say thank you", "")] },
  { id: "flow.returns", name: "Returns", steps: [step("o", "Delete the account", A)] },
  { id: "flow.long", name: "Return a damaged order, choose a refund or a replacement, and follow the parcel until it is back at the warehouse", steps: [step("a", "Choose the order that arrived damaged", O), step("b", "Say what is wrong with it", O), step("c", "Choose a refund or a replacement", A), step("d", "Print the label", "")] },
  { id: "flow.empty", name: "Empty", steps: [] },
];
const KEY = "composer.project.flows.disposable-journeys";
const browser = await chromium.launch();
async function open([width, height], dpr, css) {
  const c = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
  const p = await c.newPage(); p.setDefaultTimeout(8000);
  await p.goto(URL);
  await p.evaluate(([k, js]) => {
    localStorage.clear(); const at = Date.now() - 1e6;
    localStorage.setItem("composer.projects.v1", JSON.stringify([{ id: "disposable-journeys", name: "Disposable", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: at, updatedAt: at, lastOpenedAt: at }]));
    localStorage.setItem("composer.lastProject.v1", "disposable-journeys"); localStorage.setItem(k, js);
  }, [KEY, JSON.stringify(J)]);
  await p.reload(); await p.getByTestId("nav-build").waitFor();
  const v = p.getByTestId("nav-preview"); if (!(await v.isVisible())) await p.getByTestId("nav-build").click();
  await v.click(); await p.getByTestId("preview-flows").waitFor();
  if (css) await p.addStyleTag({ content: css });
  await p.evaluate(() => { window.hits = []; document.addEventListener("click", (e) => { const c = e.target.closest("button,a,input,select,textarea,summary,label"); window.hits.push(c ? c.getAttribute("data-testid") ?? c.textContent.trim() : "-"); }, true); });
  return [c, p];
}
const ids = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).map((f) => f.id), KEY);
const top = (p, q) => p.evaluate((s) => document.querySelector(s)?.getBoundingClientRect().top ?? null, q);
const BELOW = '[data-testid="preview-your-surfaces"]';

console.log("== 1. The height held when the question goes, at half size");
for (const [what, vp, dpr, css] of [
  ["100%", [1440, 900], 1, ""],
  ["CSS html{zoom:.5}", [1440, 900], 1, "html{zoom:0.5}"],
  ["CSS html{zoom:2}", [1440, 900], 1, "html{zoom:2}"],
  ["browser zoom 50% (viewport doubled, density halved)", [2880, 1800], 0.5, ""],
  ["browser zoom 200% (viewport halved, density doubled)", [720, 450], 2, ""],
]) for (const how of ["mouse", "tap"]) {
  let n = 0, exact = 0, other = [], moved = 0;
  for (const j of J) for (const place of [0.15, 0.5, 0.85]) for (const at of [[0.1, 0.1], [0.5, 0.5], [0.9, 0.9]]) {
    const [c, p] = await open(vp, dpr, css);
    await p.getByTestId(`flow-${j.id}`).click(); 
    await p.evaluate(([id, f]) => { const b = document.querySelector(`[data-testid="flow-delete-${id}"]`).getBoundingClientRect(); scrollBy({ top: b.top - f * innerHeight, behavior: "instant" }); }, [j.id, place]);
    await p.getByTestId(`flow-delete-${j.id}`).click(); 
    const act = p.getByTestId(`flow-delete-confirm-${j.id}`); await act.waitFor();
    await p.waitForTimeout(60);
    const r = await act.boundingBox(); const y0 = await top(p, BELOW); await p.evaluate(() => { window.hits = []; });
    const [x, y] = [r.x + at[0] * r.width, r.y + at[1] * r.height];
    if (y < 60 || y > vp[1] - 2) { await c.close(); continue; }
    const s = how === "tap" ? await c.newCDPSession(p) : null;
    for (let i = 0; i < 6; i++) if (s) { await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await s.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(40); } else await p.mouse.click(x, y);
    await p.waitForTimeout(80);
    const h = await p.evaluate(() => window.hits), left = await ids(p), y1 = await top(p, BELOW);
    n++; if (left.join() === J.filter((f) => f.id !== j.id).map((f) => f.id).join()) exact++;
    moved = Math.max(moved, Math.abs(y1 - y0));
    const o = h.filter((t) => t !== "-" && t !== `flow-delete-confirm-${j.id}`); if (o.length) other.push(`${j.id}@${place}/${at}: ${[...new Set(o)]}`);
    await c.close();
  }
  console.log(`${what} | ${how}: ${n} sequences of 6; exactly the named journey removed ${exact}; what is below moved at most ${moved.toFixed(1)} px; reached another control ${other.length}`, other.slice(0, 6));
}

console.log("== 2. Escape while the question is open, by where the focus is");
for (const where of ["Keep it", "Delete it", "journey-name field", "step-title field"]) {
  const [c, p] = await open([1440, 900], 1, "");
  await p.getByTestId("flow-flow.checkout").click(); await p.getByTestId("flow-edit-flow.checkout").click();
  const inputs = p.locator('input[type="text"], input:not([type])'); 
  const vals = await inputs.evaluateAll((es) => es.map((e) => e.value));
  const name = inputs.nth(vals.indexOf("Checkout")), title = inputs.nth(vals.indexOf("Review the order"));
  await name.fill("Checkout, edited");
  await p.getByTestId("flow-delete-flow.checkout").click(); const act = p.getByTestId("flow-delete-confirm-flow.checkout"); await act.waitFor();
  if (where === "Delete it") await act.focus(); if (where.startsWith("journey")) await name.click(); if (where.startsWith("step")) await title.click();
  const open1 = await act.count(); await p.keyboard.press("Escape"); await p.waitForTimeout(80);
  const still = await act.count(), typed = await name.inputValue(), kept = (await ids(p)).length;
  let after = ""; if (still) { await p.keyboard.press("Enter"); await p.waitForTimeout(80); after = `; then Enter in the field: journeys ${(await ids(p)).length}, question ${await act.count() ? "open" : "closed"}`; await p.getByRole("button", { name: "Keep it" }).click(); after += `; "Keep it" closes it: ${await act.count() === 0}, edit kept: ${(await name.inputValue()) === "Checkout, edited"}`; }
  console.log(`focus on ${where}: open before ${open1}, after Escape ${still ? "STILL OPEN" : "closed"}; edit kept ${typed === "Checkout, edited"}; journeys ${kept} of 4${after}`);
  await c.close();
}
await browser.close();
