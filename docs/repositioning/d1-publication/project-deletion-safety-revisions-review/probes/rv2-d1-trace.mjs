// Second review, probe 11: the steps of the candidate's test D1 at one window size, written out, with the page's place
// recorded at each step: to see why two of the candidate's original controls fail at different places of D1 on the
// revised source than they did on the source first reviewed. The candidate's three disposable projects, its places
// (every 120 px of page scroll at which Remove is wholly in view and uncovered), its press (the mouse, Remove's middle),
// its reading of what the pressed place meets and of whether the question is shown, and its way of closing (Escape).
// Reduced motion, as the candidate's suite asks for it.
//   node rv2-d1-trace.mjs <sizes>      (RV_BASE, RV_LABEL, RV_OBS)
import { args, dims, frames, launch, note, say } from "./rv-lib.mjs";
const LONG = "A longer description, so that this card is taller than the ones beside it and they have room to spare above their buttons.";
const PROJECTS = [{ id: "disposable-a", name: "Disposable A", description: "" }, { id: "disposable-b", name: "Disposable B", description: LONG }, { id: "disposable-c", name: "Disposable C", description: "Short." }];
const removeOf = (id) => `[data-testid="project-delete-${id}"]`, actingOf = (id) => `[data-testid="project-delete-confirm-${id}"]`;
const LABEL = (process.env.RV_LABEL ?? "").padEnd(12), r1 = (n) => Math.round(n * 10) / 10;
const browser = await launch();
for (const size of args(2, ["320x568", "1920x1080"])) {
  const context = await browser.newContext({ viewport: dims(size), reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(`${process.env.RV_BASE}/`);
  await page.evaluate((ps) => {
    localStorage.clear(); const at = Date.now() - 1_000_000;
    localStorage.setItem("composer.projects.v1", JSON.stringify(ps.map((p, i) => ({ ...p, source: { kind: "reference", referenceId: "shadcn" }, createdAt: at, updatedAt: at, lastOpenedAt: at - i * 1000 }))));
    for (const p of ps) localStorage.setItem(`composer.project.flows.${p.id}`, JSON.stringify([{ id: `flow.${p.id}`, name: `Journey of ${p.name}`, steps: [{ id: "step.one", title: "One", surfaceId: "ex.delete-account-confirmation", terminal: true }] }]));
  }, PROJECTS);
  await page.reload(); await page.locator(removeOf(PROJECTS[0].id)).waitFor(); await page.evaluate(() => document.fonts.ready);
  const boxOf = (q) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || getComputedStyle(e).visibility === "hidden") return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, q);
  const scrolled = async (y) => { await page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y); await frames(page); };
  const y = () => page.evaluate(() => scrollY);
  const failing = [];
  let places = 0;
  for (const { id } of PROJECTS) {
    const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight), list = [];
    for (let at = 0; at < max + 120; at += 120) {
      await scrolled(Math.min(at, max));
      if (await page.evaluate((s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight && [r.top + 1, r.bottom - 1].every((yy) => e.contains(document.elementFromPoint((r.left + r.right) / 2, yy))); }, removeOf(id))) list.push(Math.min(at, max));
    }
    const endOfListing = await y();
    for (const at of list) {
      await scrolled(at); places++;
      const y0 = await y(), pressed = await boxOf(removeOf(id));
      await page.mouse.click((pressed.left + pressed.right) / 2, (pressed.top + pressed.bottom) / 2);
      await page.locator(actingOf(id)).waitFor(); await frames(page);
      const y1 = await y();
      const seen = await page.evaluate(({ p, q }) => {
        const acts = document.querySelector(q), group = acts.closest('[role="group"]'), at = (x, y) => document.elementFromPoint(x, y);
        const met = [0, 1, 2, 3, 4, 5, 6].flatMap((i) => [0, 1, 2].map((j) => at(p.left + 1 + ((p.right - p.left - 2) * i) / 6, p.top + 1 + ((p.bottom - p.top - 2) * j) / 2)));
        const shown = (e) => { const r = e.getBoundingClientRect(); return [r.top + 2, r.bottom - 2].every((y) => e.contains(at(r.left + 4, y))); };
        const g = group.getBoundingClientRect();
        return { onAnother: met.filter((e) => e && !group.contains(e) && e.closest("button, a, input, textarea, select")).length, onActing: met.filter((e) => acts.contains(e)).length, shown: [...group.querySelectorAll("p, button")].every(shown), questionTop: g.top, questionBottom: g.bottom, windowHeight: innerHeight, max: document.documentElement.scrollHeight - innerHeight };
      }, { p: pressed, q: actingOf(id) });
      await page.keyboard.press("Escape");
      if (await boxOf(actingOf(id))) await page.mouse.click(2, 2);
      await frames(page);
      const y2 = await y(), ok = seen.onAnother === 0 && seen.onActing === 0 && seen.shown;
      const row = { size, id, at, max, places: list, endOfListing, removeTop: r1(pressed.top), removeBottom: r1(pressed.bottom), askingMoved: r1(y1 - y0), afterClosing: r1(y2 - y0), onAnother: seen.onAnother, onActing: seen.onActing, shown: seen.shown, questionTop: r1(seen.questionTop), questionBottom: r1(seen.questionBottom), windowHeight: seen.windowHeight, maxWhileOpen: seen.max, ok };
      note(row); if (!ok) failing.push(row);
    }
  }
  say(`${LABEL} ${size.padEnd(9)}: ${places} places; D1 would fail at ${failing.length}${failing.length ? `; the first: ${failing[0].id} at ${failing[0].at} (Remove ${failing[0].removeTop} to ${failing[0].removeBottom} px down a window ${failing[0].windowHeight} px high; asking moved the page ${failing[0].askingMoved} px; the question then ${failing[0].questionTop} to ${failing[0].questionBottom}; shown ${failing[0].shown}, on another control ${failing[0].onAnother}); all: ${failing.map((f) => `${f.id.slice(-1)}@${f.at}`).join(" ")}` : ""}`);
  await context.close();
}
await browser.close();
