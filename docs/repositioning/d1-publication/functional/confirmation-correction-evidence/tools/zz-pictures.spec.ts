/** Correction evidence, not part of any suite: the canvas's Restore approval… pressed and its question, the pressed place outlined. PIC_OUT, PIC_LABEL. */
import { expect, test } from "./a2ui-version";
import { CONTROLS, boxOf, frames } from "./confirmations";
test.use({ deviceScaleFactor: 2 });
for (const [size, at] of [["280x620", 144], ["280x653", 108], ["300x580", 0], ["360x640", 0]] as const) test(`picture ${size}`, async ({ page }, info) => {
  await CONTROLS["Restore approval…"]!.ready(page, size);
  await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
  await frames(page, 3);
  const O = '[data-testid="refusal-restore"]';
  await page.evaluate(([q, y]) => { let p = document.querySelector(q as string)!.parentElement; for (; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) break; (p ?? document.scrollingElement!).scrollTop = y as number; }, [O, at] as const);
  await frames(page, 2);
  const p = (await boxOf(page, O))!;
  await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
  await expect(page.getByTestId("restore-confirm-button")).toBeVisible(); await frames(page, 6);
  const [w, h] = size.split("x").map(Number) as [number, number];
  const png = (await page.screenshot()).toString("base64");
  const f = await page.context().newPage();
  await f.setViewportSize({ width: 380, height: h + 84 });
  await f.setContent(`<body style="margin:0;background:#fff;font:12px/16px sans-serif;color:#000"><div style="height:84px;padding:6px 8px;box-sizing:border-box">${process.env.PIC_LABEL}<br>A2UI ${(info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1"} · ${size} · asked from the canvas, scrolled ${at}<br>Dashed: where “Restore approval…” was pressed</div><div style="position:relative;width:${w}px"><img style="display:block;width:${w}px;height:${h}px" src="data:image/png;base64,${png}"><div style="position:absolute;left:${p.left}px;top:${p.top}px;width:${p.right - p.left}px;height:${p.bottom - p.top}px;box-sizing:border-box;border:2px dashed #d00"></div></div>`);
  await f.screenshot({ path: `${process.env.PIC_OUT}/${size}.png` });
});
