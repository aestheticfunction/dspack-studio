// CSA-3 evidence only (not part of any suite): RR-N2. What axe's target-size rule finds in the outline at 320 px depends on how far the page is
// scrolled, with no receipt in it: at main as at the candidate. The receipts' spec therefore compares the list with a receipt against the list
// without one at the same scroll position, and does not ask for none.
import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./a2ui-version";
import { newProject, openNew, start } from "./v5";

for (const size of ["320x568", "390x844"])
  test(`RR-N2 ${size}: axe over the outline, with no receipt in it, at each scroll position`, async ({ page }) => {
    const [width, height] = size.split("x").map(Number);
    await page.setViewportSize({ width: width!, height: height! });
    await start(page);
    await newProject(page, "Outline");
    await openNew(page, "journey");
    await page.getByTestId("journey-teammate-onboarding").click();
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
    for (const [i, title] of [[3, "Billing"], [4, "All set"]] as const) {
      await page.getByTestId("flow-plan-add").click();
      await page.getByTestId(`flow-plan-title-${i}`).fill(title);
    }
    await page.keyboard.press("Shift");
    const found = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).include('[data-testid="flow-plan-editor"]').analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    const scroller = await page.evaluate(() => {
      let el: Element | null = document.querySelector('[data-testid="flow-plan-editor"]');
      while (el && !(el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
      (window as unknown as { __s: Element }).__s = el ?? document.scrollingElement!;
      const s = (window as unknown as { __s: Element }).__s;
      return { what: s === document.scrollingElement ? "the page" : (s.getAttribute("data-testid") ?? s.className), most: s.scrollHeight - s.clientHeight };
    });
    const seen = new Map<string, number[]>();
    let positions = 0;
    for (let y = 0; y <= scroller.most + 23; y += 24) {
      const at = Math.min(y, scroller.most);
      await page.evaluate((to) => ((window as unknown as { __s: Element }).__s.scrollTop = to), at);
      positions++;
      for (const f of await found()) seen.set(f, [...(seen.get(f) ?? []), at]);
    }
    console.log(size, `scrolled ${scroller.what} through ${positions} positions, 24 px apart, to ${scroller.most}:`, seen.size ? "" : "nothing found at any");
    for (const [f, at] of seen) console.log(size, `  at ${at.length} of ${positions} (scrolled to ${at.join(", ")}): ${f}`);
  });
