// At the head: pictures of a state's confirmation, and the workspace's other opener-and-confirmation pair outside the
// inspector (Structure's Remove), pressed twice at one place.
import { addState, converted, expect, frames, note, selectState, test, versionOf } from "./lib";
const S = process.env.SHOTS!;
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000, deviceScaleFactor: 2 });
const size = (s: string) => { const [width, height] = s.split("x").map(Number); return { width: width!, height: height! }; };
for (const s of ["320x568", "390x844", "1440x900"])
  test(`picture ${s}`, async ({ page }) => {
    await page.setViewportSize(size(s));
    await converted(page, `look ${s}`);
    await addState(page, "second");
    const ids = await page.locator('[data-testid^="state-row-"]').evaluateAll((r) => r.map((x) => x.getAttribute("data-testid")!.slice(10)));
    for (const id of [ids.find((x) => x !== "second")!, "second"]) {
      await selectState(page, id);
      await page.getByTestId("state-remove").click();
      await frames(page);
      await page.getByTestId("state-remove").scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${S}/${s}-${id === "second" ? "alone" : "depended"}.png` });
      await page.getByRole("button", { name: "Keep it", exact: true }).click();
    }
  });
for (const s of ["320x568", "360x640", "375x548", "640x360", "844x390", "1024x480", "1440x900"])
  test(`structure ${s}`, async ({ page }, info) => {
    await page.setViewportSize(size(s));
    await converted(page, `structure ${s}`);
    if (Number(s.split("x")[0]) < 1024) await page.keyboard.press("Escape"); // the inspector's sheet closed
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-structure").click();
    const rows = page.getByTestId("structure-tree").getByRole("treeitem");
    await rows.nth(2).click();
    const n = await rows.count();
    const b = (await page.getByTestId("tt-remove").boundingBox())!;
    const at = [b.x + b.width / 2, b.y + b.height / 2] as const;
    await page.getByTestId("tt-remove").click();
    await frames(page);
    const opened = (await page.getByTestId("tt-remove-confirm").count()) === 1;
    const under = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("[data-testid]")?.getAttribute("data-testid"), at);
    await page.mouse.click(at[0], at[1]);
    await page.waitForTimeout(200);
    note({ p: "structure", artifact: process.env.ART, s, v: versionOf(info), opened, under, removed: (await rows.count()) < n });
  });
