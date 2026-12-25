// Review probe 4: the question itself and cancelling it. For each size and state: the page is moved to a place, the
// question is asked, and what it exposes is read from the browser's accessibility tree (role, name, description of the
// question and of each button), with its words, the focus, the Tab order, the buttons' heights and whether anything
// overflows sideways. Then it is cancelled by "Keep it" (mouse, tap), Escape, Enter or Space on "Keep it". Recorded:
// whether anything stored changed, where the focus is, whether the page is where it was, whether the open editor holds
// what was typed, the step shown.
//   node pj-cancel.mjs <sizes|->      (RV_BASE, RV_LABEL, RV_OBS, RV_SHOTS)
import { ACTS, DELETE, FIVE, KEEP, MANY, REFUND, SIGNUP, ZED, args, cdpOf, clicks, differing, dims, frames, launch, note, picture, pick, pressTimes, r1, rect, say, scrollOf, seed, stored } from "./pj-lib.mjs";

const sizes = args(2, ["280x653", "390x844", "720x900", "721x900", "1440x900"]);
const shots = process.env.RV_SHOTS;
const browser = await launch();
const total = { tried: 0, wrong: 0 };
/** Name, role and description as the accessibility tree has them. */
async function ax(page, q) {
  const cdp = await cdpOf(page);
  const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: q });
  if (!nodeId) return null;
  const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
  const n = nodes[0];
  return { role: n.role?.value, name: n.name?.value, description: n.description?.value ?? "", ignored: n.ignored };
}
let turn = 0;
for (const size of sizes) for (const by of ["mouse", "tap", "Escape", "Enter", "Space"]) for (const state of ["plain", "own-editor", "many-foot"]) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: by === "tap" });
  const page = await context.newPage();
  const journeys = state === "many-foot" ? MANY : FIVE, j = state === "many-foot" ? MANY.at(-1) : [SIGNUP, REFUND, ZED][turn++ % 3];
  await seed(page, journeys);
  await pick(page, j.id);
  if (state === "own-editor") { await page.locator(`[data-testid="flow-edit-${j.id}"]`).click(); await page.locator('[data-testid="flow-name"]').fill("typed, not saved"); }
  let r = await rect(page, DELETE(j.id));
  // "delete" at the foot of the window (many-foot), or a third of the way down it.
  await page.evaluate(([dy]) => window.scrollBy({ top: dy, behavior: "instant" }), [state === "many-foot" ? r.bottom - (dims(size).height - 8) : r.top - dims(size).height / 3]);
  await frames(page, 3);
  r = await rect(page, DELETE(j.id));
  const before = await stored(page), s0 = await scrollOf(page);
  const stepShown = () => page.evaluate(() => document.querySelector('[data-testid="flow-navigator"], [data-testid^="flow-step-indicator"]')?.textContent?.trim().slice(0, 60) ?? null);
  const step0 = await stepShown();
  const o = { probe: "cancel", size, by, state, journey: j.id };
  o.deleteAx = await ax(page, DELETE(j.id));
  o.overflowBefore = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const [x, y] = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
  if (by === "mouse" || by === "tap") await pressTimes(page, by, x, y, 1, 0);
  else { await page.locator(DELETE(j.id)).focus({ preventScroll: true }); await page.keyboard.press(by === "Escape" ? "Enter" : by); await frames(page, 3); }
  const keep = await rect(page, KEEP(j.id)), act = await rect(page, ACTS(j.id));
  o.asked = act !== null;
  o.changedByAsking = differing(before, await stored(page));
  o.keepAtThePlace = keep ? r1(Math.max(Math.abs(keep.left - r.left), Math.abs(keep.top - r.top), Math.abs(keep.right - r.right), Math.abs(keep.bottom - r.bottom))) : null;
  o.sideways = act ? r1(Math.max(r.left - act.right, act.left - r.right)) : null;
  o.above = act ? act.bottom <= r.top : null;
  o.heights = keep && act ? [r1(keep.height), r1(act.height)] : null;
  o.focusAsked = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
  o.questionAx = await ax(page, '[data-testid="preview-flows"] [role="group"]');
  o.keepAx = await ax(page, KEEP(j.id)); o.actAx = await ax(page, ACTS(j.id));
  o.hiddenDeleteAx = await ax(page, DELETE(j.id));
  o.words = await page.evaluate(() => document.getElementById("flow-deletion-words")?.textContent ?? null);
  o.warnsUnsaved = (o.words ?? "").includes("what you have not saved there goes too");
  o.overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  o.moved = [r1((await scrollOf(page)).x - s0.x), r1((await scrollOf(page)).y - s0.y)];
  if (shots && by === "mouse" && state !== "own-editor") await picture(page, `${shots}/${size}-${state}.png`, `${size}, ${state}: the question about "${j.name.slice(0, 30)}"`);
  // The Tab order from "Keep it": the next stop, and the one before.
  await page.keyboard.press("Tab"); o.tabNext = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
  const actSeen = await page.evaluate((q) => { const b = document.querySelector(q).getBoundingClientRect(), v = visualViewport; return b.top >= v.offsetTop - 1 && b.bottom <= v.offsetTop + v.height + 1 && b.left >= v.offsetLeft - 1 && b.right <= v.offsetLeft + v.width + 1; }, ACTS(j.id));
  o.actInViewWhenFocused = actSeen;
  await page.keyboard.press("Shift+Tab"); o.tabBack = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
  // Tabbing may have brought "Delete it" into view; a person who does that has moved the page. Put it back for the cancel's measure.
  const s1 = await scrollOf(page);
  o.tabScrolled = r1(s1.y - s0.y - o.moved[1]);
  const k2 = await rect(page, KEEP(j.id));
  await clicks(page);
  if (by === "mouse" || by === "tap") await pressTimes(page, by, (k2.left + k2.right) / 2, (k2.top + k2.bottom) / 2, 1, 0);
  else { await page.keyboard.press(by); await frames(page, 3); }
  const d2 = await rect(page, DELETE(j.id)), s2 = await scrollOf(page);
  o.closed = (await rect(page, ACTS(j.id))) === null;
  o.changed = differing(before, await stored(page));
  o.focusAfter = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
  o.buttonStayed = d2 && k2 ? r1(Math.max(Math.abs(d2.left - k2.left), Math.abs(d2.top - k2.top))) : null;
  o.pageBack = [r1(s2.x - s0.x), r1(s2.y - s0.y - o.tabScrolled)];
  o.editorHolds = state === "own-editor" ? await page.locator('[data-testid="flow-name"]').inputValue().catch(() => null) : null;
  o.stepSame = step0 === (await stepShown());
  const narrow = dims(size).width <= 720;
  o.wrong = [
    !o.asked && "not asked", o.changedByAsking.length && "asking changed storage", o.changed.length && "cancel changed storage", !o.closed && "not closed",
    o.focusAsked !== `flow-keep-${j.id}` && "focus not on Keep it", o.focusAfter !== `flow-delete-${j.id}` && "focus not back on delete",
    o.tabNext !== `flow-delete-confirm-${j.id}` && "Tab does not reach Delete it", o.keepAtThePlace > 0.5 && "Keep it is not at the pressed place",
    o.sideways !== null && o.sideways < 36 && "less than 36 px to the side", o.questionAx?.role !== "group" && "no group role", !(o.questionAx?.name ?? "").includes(j.name.trim()) && "question not named for the journey",
    !(o.questionAx?.description ?? "").includes("Every surface stays") && "no consequence in the description", (o.actAx?.name ?? "").toLowerCase() !== "delete it" && "acting button not named",
    narrow && o.heights && Math.min(...o.heights) < 44 && "a target under 44 px", o.overflow > o.overflowBefore && "the question adds overflow sideways", o.warnsUnsaved !== (state === "own-editor") && "unsaved warning wrong",
    state === "own-editor" && o.editorHolds !== "typed, not saved" && "editor lost what was typed", o.buttonStayed > 1 && "the button moved under the pointer on cancel", !o.stepSame && "step changed",
    Math.abs(o.pageBack[0]) > 1 && "page moved sideways",
  ].filter(Boolean);
  total.tried++; total.wrong += o.wrong.length ? 1 : 0;
  note(o);
  if (o.wrong.length) say(`  ${size} ${by} ${state}: ${o.wrong.join("; ")}`);
  await context.close();
}
say(`${process.env.RV_LABEL}: questions asked and cancelled ${total.tried}; with something not as required ${total.wrong}`);
await browser.close();
