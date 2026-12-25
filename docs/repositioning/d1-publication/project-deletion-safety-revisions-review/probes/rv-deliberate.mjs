// Review probe 3: the question used on purpose. What it is to assistive technology; where the focus goes; every way of
// cancelling, with all that is stored compared byte for byte; every way of removing, with what is stored afterwards
// compared with what must be left; the whole of it by keyboard alone; a browser that does not focus a pressed button;
// axe on the whole page with the question open. Each check prints PASS or FAIL with what was seen.
//   node rv-deliberate.mjs <sizes|-> [checks|semantics]        (RV_BASE, RV_LABEL, RV_OBS, RV_SEMANTICS=<file to write>)
// "semantics" runs only the removals whose stored result is written to RV_SEMANTICS, for comparing two artifacts.
import AxeBuilder from "@axe-core/playwright";
import { writeFileSync } from "node:fs";
import { ACTS, FIVE, REMOVE, args, differing, dims, frames, launch, listed, note, rect, same, say, seed, shut, stored, touch } from "./rv-lib.mjs";

const sizes = args(2, ["320x568", "390x844", "768x1024", "1440x900", "2560x1440"]);
const what = process.argv[3] ?? "checks";
const HEAD = what === "checks"; // the checks below are of the head's question; main has none of it
const browser = await launch();
let passed = 0, failed = 0;
const semantics = {};
const check = (size, name, ok, seen = "") => { ok ? passed++ : failed++; say(`${ok ? "PASS" : "FAIL"} ${size.padEnd(9)} ${name}${seen ? `: ${seen}` : ""}`); note({ size, check: name, ok, seen }); };
const focused = (page) => page.evaluate(() => { const e = document.activeElement; return e ? (e.getAttribute("data-testid") ?? `${e.tagName.toLowerCase()}:${(e.textContent ?? "").trim().slice(0, 20)}`) : "none"; });
const ID = "rv-two", KEEP = (page) => page.getByTestId(`project-${ID}`).getByRole("button", { name: "Keep it" });
/** What must be left after `id` is removed: every record but its entry and the records under its id. */
const without = (s, id) => ({ ...s, local: Object.fromEntries(Object.entries(s.local).filter(([k]) => !k.endsWith(`.${id}`)).map(([k, v]) => [k, k === "composer.projects.v1" ? JSON.stringify(JSON.parse(v).filter((p) => p.id !== id)) : v])) });

for (const size of sizes) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${process.env.RV_BASE}/`);
  await seed(page);
  const clean = await stored(page);
  const ask = async (how = "mouse") => {
    await shut(page);
    await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), REMOVE(ID)); await frames(page);
    if (how === "mouse") await page.locator(REMOVE(ID)).click();
    else if (how === "tap") await page.locator(REMOVE(ID)).tap();
    else { await page.locator(REMOVE(ID)).focus(); await page.keyboard.press(how); }
    await frames(page);
  };
  const unchanged = async () => { const now = await stored(page); return same(clean, now) ? "" : differing(clean, now).join(", "); };

  if (HEAD) {
    // A. What it is.
    await ask();
    check(size, "A1 asked by mouse: the focus is on \"Keep it\"", (await focused(page)) === "button:Keep it", await focused(page));
    const group = page.getByTestId(`project-${ID}`).getByRole("group");
    const name = await group.getAttribute("aria-label"), described = await page.evaluate((id) => document.getElementById(document.querySelector(`[data-testid="project-${id}"] [role=group]`).getAttribute("aria-describedby"))?.textContent ?? null, ID);
    check(size, "A2 the question is a named group", (await group.count()) === 1 && name === `Remove “${FIVE[1].name}”?`, `name ${JSON.stringify(name)}`);
    check(size, "A3 its description says what is lost and that it is final", !!described && /screens and journeys/.test(described) && /cannot be undone/.test(described), JSON.stringify(described));
    check(size, "A4 the group is found by role and name, with exactly two buttons in order", JSON.stringify(await group.getByRole("button").allTextContents()) === JSON.stringify(["Remove it", "Keep it"]), JSON.stringify(await group.getByRole("button").allTextContents()));
    const hidden = await page.getByTestId(`project-${ID}`).getByRole("button", { name: /^(Open|Rename|Duplicate|Export|Remove)$/ }).count();
    check(size, "A5 the card's own five buttons are out of the accessibility tree while it asks", hidden === 0, `${hidden} still exposed`);
    const inert = await page.evaluate((id) => [...document.querySelectorAll(`[data-testid="project-${id}"] .af-btn-row button`)].filter((b) => { b.focus(); return document.activeElement === b; }).length, ID);
    check(size, "A6 and cannot take the focus", inert === 0, `${inert} can`);
    await ask();
    const boxes = await page.evaluate((id) => {
      const g = document.querySelector(`[data-testid="project-${id}"] [role=group]`);
      return [...g.querySelectorAll("button")].map((b) => { const r = b.getBoundingClientRect(); const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { text: b.textContent, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, inView: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth, uncovered: b.contains(hit) }; });
    }, ID);
    check(size, "A7 both buttons are in view, uncovered, and at least 24 px each way (WCAG 2.5.8)", boxes.every((b) => b.inView && b.uncovered && b.w >= 24 && b.h >= 24), JSON.stringify(boxes));
    check(size, "A8 no sideways overflow with the question open", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "");

    // B. The focus order.
    await ask();
    await page.keyboard.press("Shift+Tab");
    check(size, "B1 Shift+Tab from \"Keep it\" goes to \"Remove it\", and the question stays", (await focused(page)) === `project-delete-confirm-${ID}` && (await rect(page, ACTS(ID))) !== null, await focused(page));
    await page.keyboard.press("Tab");
    check(size, "B2 Tab from \"Remove it\" goes to \"Keep it\"", (await focused(page)) === "button:Keep it", await focused(page));
    await page.keyboard.press("Tab");
    check(size, "B3 Tab from \"Keep it\" leaves and cancels; the focus is where the person went", (await rect(page, ACTS(ID))) === null && (await focused(page)) !== "button:Keep it" && !(await unchanged()), `focus on ${await focused(page)}`);
    await ask(); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Shift+Tab");
    check(size, "B4 Shift+Tab twice leaves backwards and cancels", (await rect(page, ACTS(ID))) === null && !(await unchanged()), `focus on ${await focused(page)}`);
    await ask("Enter");
    check(size, "B5 asked by Enter: the focus is on \"Keep it\", shown as focused", (await focused(page)) === "button:Keep it" && (await KEEP(page).evaluate((e) => e.matches(":focus-visible"))), `focus-visible ${await KEEP(page).evaluate((e) => e.matches(":focus-visible"))}; outline ${await KEEP(page).evaluate((e) => getComputedStyle(e).outlineStyle + " " + getComputedStyle(e).outlineWidth)}`);
    await ask("Space");
    check(size, "B6 asked by Space: the focus is on \"Keep it\"", (await focused(page)) === "button:Keep it", await focused(page));

    // C. Cancelling: closed, nothing stored differs, and the focus back on Remove where the question itself was answered.
    const cancels = [
      ["\"Keep it\" by mouse", async () => KEEP(page).click(), true], ["\"Keep it\" by tap", async () => KEEP(page).tap(), true], ["\"Keep it\" by Enter", async () => page.keyboard.press("Enter"), true], ["\"Keep it\" by Space", async () => page.keyboard.press("Space"), true],
      ["Escape on \"Keep it\"", async () => page.keyboard.press("Escape"), true], ["Escape on \"Remove it\"", async () => { await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Escape"); }, true],
      ["a press on the page's heading", async () => page.locator("#your-projects-h").click(), false], ["a tap on the bare page", async () => page.touchscreen.tap(3, dims(size).height - 3), false],
      ["a press on another card's Rename", async () => page.getByTestId("project-rename-rv-one").click(), false], ["another card's Remove", async () => page.locator(REMOVE("rv-one")).click(), false],
      ["a press on the question's own words (which must not cancel)", async () => page.locator(`#project-remove-${ID}`).click(), null],
    ];
    for (const [how, act, back] of cancels) {
      await page.keyboard.press("Escape"); await ask();
      await act(); await frames(page);
      const openNow = (await rect(page, ACTS(ID))) !== null, diff = await unchanged(), at = await focused(page);
      if (back === null) check(size, `C ${how}`, openNow && !diff, `open ${openNow}`);
      else check(size, `C ${how} cancels, changes nothing${back ? ", and gives the focus back to Remove" : ""}`, !openNow && !diff && (!back || at === `project-delete-${ID}`), `open ${openNow}; focus on ${at}${diff ? `; changed ${diff}` : ""}`);
      await page.keyboard.press("Escape"); await shut(page);
      if (await page.getByTestId("project-rename-input-rv-one").count()) await page.keyboard.press("Escape");
    }
    await page.reload(); await page.getByTestId("projects-grid").waitFor();
    check(size, "C after all of them and a reload, all five projects and every record are as they were", !(await unchanged()) && (await listed(page)).length === 5, (await unchanged()) || "byte for byte");
  }

  // D. Removing on purpose. Each from the same seed; what is left is compared with what must be left.
  for (const how of ["mouse", "tap", "Enter", "Space", "keyboard alone"]) {
    await seed(page); const before = await stored(page);
    if (how === "keyboard alone") {
      // Tab from the top of the page to this card's Remove, Enter, Shift+Tab, Enter: no pointer at all.
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
      let reached = false;
      for (let i = 0; i < 120 && !reached; i++) { await page.keyboard.press("Tab"); reached = (await focused(page)) === `project-delete-${ID}`; }
      await page.keyboard.press("Enter"); await frames(page);
      if (HEAD) await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Enter");
    } else {
      await ask(how === "tap" ? "tap" : "mouse");
      const acts = page.locator(ACTS(ID));
      if (how === "mouse") await acts.click(); else if (how === "tap") await acts.tap(); else { await acts.focus(); await page.keyboard.press(how); }
    }
    const atOnce = await listed(page);
    await frames(page);
    const after = await stored(page), want = without(before, ID);
    check(size, `D removed on purpose by ${how}: at once, that project and the records under its id, and nothing else`, !atOnce.includes(ID) && atOnce.length === 4 && same(after, want), same(after, want) ? `left: ${atOnce.join(" ")}; focus then on ${await focused(page)}` : `differs from what must be left in: ${differing(want, after).join(", ")}`);
    semantics[`${size} ${how}`] = after;
    await page.reload(); await page.getByTestId("projects-grid").waitFor();
    check(size, `D and after a reload it is still so (${how})`, same(await stored(page), want) && (await page.getByTestId(`project-${ID}`).count()) === 0, "");
  }
  // The project that is open: removing it also clears the pointer to it, as before.
  await seed(page);
  await page.getByTestId(`project-build-${ID}`).click(); await frames(page);
  const pointer = await page.evaluate(() => localStorage.getItem("composer.lastProject.v1"));
  await page.getByTestId("nav-projects").click(); await page.getByTestId("projects-grid").waitFor();
  await ask(); await page.locator(ACTS(ID)).click(); await frames(page);
  const left = await stored(page);
  check(size, "D the open project removed on purpose: its pointer is cleared with it, and no record under its id is left", pointer === ID && !("composer.lastProject.v1" in left.local) && !Object.keys(left.local).some((k) => k.endsWith(`.${ID}`)) && (await listed(page)).length === 4, `pointer before ${pointer}; keys left under its id ${Object.keys(left.local).filter((k) => k.endsWith(`.${ID}`)).length}`);
  semantics[`${size} the open project: keys`] = Object.keys(left.local).sort();
  await context.close();

  if (HEAD) {
    // E. A browser that does not give the focus to a pressed button (Safari; Firefox on a Mac), imitated.
    const c2 = await browser.newContext({ viewport: dims(size) }); const p2 = await c2.newPage();
    await p2.addInitScript(() => window.addEventListener("mousedown", (e) => { if (e.target.closest?.("button")) { e.preventDefault(); document.activeElement?.blur(); } }, true));
    await p2.goto(`${process.env.RV_BASE}/`); await seed(p2); const b2 = await stored(p2);
    await p2.locator(REMOVE(ID)).click(); await frames(p2);
    await p2.getByTestId(`project-${ID}`).getByRole("button", { name: "Keep it" }).click(); await frames(p2);
    check(size, "E no focus on a pressed button: \"Keep it\" still cancels and changes nothing", (await rect(p2, ACTS(ID))) === null && same(b2, await stored(p2)), "");
    await p2.locator(REMOVE(ID)).click(); await frames(p2);
    const twice = await rect(p2, REMOVE(ID));
    await p2.locator(ACTS(ID)).click(); await frames(p2);
    check(size, "E no focus on a pressed button: \"Remove it\" still removes that project and nothing else", same(await stored(p2), without(b2, ID)), `Remove shown while asking: ${twice !== null}`);
    await c2.close();

    // F. axe, the whole page, with the question open and without.
    const c3 = await browser.newContext({ viewport: dims(size) }); const p3 = await c3.newPage();
    await p3.goto(`${process.env.RV_BASE}/`); await seed(p3);
    const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
    const closedFound = (await new AxeBuilder({ page: p3 }).withTags(TAGS).analyze()).violations.map((v) => `${v.id} x${v.nodes.length}`);
    await p3.locator(REMOVE(ID)).click(); await frames(p3);
    const openFound = (await new AxeBuilder({ page: p3 }).withTags(TAGS).analyze()).violations.map((v) => `${v.id} x${v.nodes.length}`);
    check(size, "F axe (WCAG 2.0 to 2.2, A and AA), the whole page with the question open: nothing that is not also found with it closed", openFound.every((v) => closedFound.includes(v)), `open: ${openFound.join(", ") || "none"}; closed: ${closedFound.join(", ") || "none"}`);
    await c3.close();
  }
}
if (process.env.RV_SEMANTICS) writeFileSync(process.env.RV_SEMANTICS, JSON.stringify(semantics, null, 1));
say(`${process.env.RV_LABEL}: ${passed} passed, ${failed} failed`);
await browser.close();
