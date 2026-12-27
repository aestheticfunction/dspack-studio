// Evidence only (no suite runs it): a picture of each dialog, asked by a tap or a mouse press where its control stands, and of what holds its place once it has acted.
// A copy goes to e2e/ to run. SHOTS: where the pictures go. TAGGED: what each file's name begins with.
import { test } from "./a2ui-version";
import { DIALOGS, ask } from "./confirm-dialogs";
import { brought, frames, boxOf } from "./confirmations";
test.describe.configure({ mode: "parallel" });
test.use({ contextOptions: { reducedMotion: "reduce" }, deviceScaleFactor: 2 });
const SIZES = (process.env.SIZES ?? "390x844,844x390,1440x900").split(",");
for (const size of SIZES)
  for (const [name, d] of Object.entries(DIALOGS))
    test(`${name} ${size}`, async ({ page }) => {
      test.setTimeout(120_000);
      await d.ready(page, size);
      if (d.scrolls && !d.show) await brought(page, d.opener, 0.5);
      await d.show?.(page);
      const p = (await boxOf(page, d.opener))!;
      await ask(page, d);
      const file = `${process.env.SHOTS}/${process.env.TAGGED ?? ""}${name.replace(/[^a-z]+/gi, "-").toLowerCase()}-${size}`;
      // The place pressed, drawn on the picture alone.
      await page.evaluate(([l, t, w, h]) => {
        const m = document.createElement("div");
        m.style.cssText = `position:fixed;left:${l}px;top:${t}px;width:${w}px;height:${h}px;outline:2px dashed #ff3b9a;pointer-events:none`;
        m.id = "mark";
        document.querySelector("dialog[open]")!.append(m);
      }, [p.left, p.top, p.right - p.left, p.bottom - p.top]);
      await page.screenshot({ path: `${file}-asked.png` });
      await page.evaluate(() => document.getElementById("mark")!.remove());
      await page.locator(d.acting).click();
      await page.locator(d.dialog).waitFor({ state: "detached" });
      await frames(page, 4);
      await page.screenshot({ path: `${file}-acted.png` });
    });
