/**
 * CSA-1 evidence, not part of any suite: pictures of each question, before, asked and after, each labelled with the build it shows. Copy to e2e/ to run,
 * with CSA_SHOTS (a directory) and CSA_LABEL ("experimental artifact, commit ...").
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { CONTROLS, boxOf, brought, frames } from "./confirmations";

test.use({ deviceScaleFactor: 2, hasTouch: true });
const out = process.env.CSA_SHOTS!, label = process.env.CSA_LABEL!;
async function shot(page: Page, name: string, says: string) {
  const { width, height } = page.viewportSize()!;
  const png = (await page.screenshot()).toString("base64");
  const framed = await page.context().newPage();
  await framed.setViewportSize({ width: Math.max(width, 360), height: height + 64 });
  await framed.setContent(`<body style="margin:0;background:#fff;font:12px/16px sans-serif;color:#000"><div style="height:64px;padding:6px 8px;box-sizing:border-box;overflow:hidden">${label}<br>${says}</div><img style="display:block;width:${width}px;height:${height}px" src="data:image/png;base64,${png}">`);
  await framed.screenshot({ path: `${out}/${name}.png` });
  await framed.close();
}
const slug = (n: string) => n.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
for (const size of (process.env.CSA_SHOT_SIZES ?? "390x844,1440x900").split(","))
  for (const [name, c] of Object.entries(CONTROLS))
    test(`${name} ${size}`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await c.ready(page, size);
      await brought(page, c.opener, 0.6);
      const v = (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
      const file = `${slug(name)}-${size}`, says = `${name} · ${size} · A2UI ${v} · `;
      await shot(page, `${file}-1-before`, says + "before");
      await page.locator(c.opener).click();
      await expect(page.locator(c.acting)).toBeVisible();
      await frames(page, 3);
      await shot(page, `${file}-2-asked`, says + "asked");
      const a = (await boxOf(page, c.acting))!;
      expect(a).not.toBeNull();
      await page.locator(c.acting).click();
      await page.waitForTimeout(700);
      await shot(page, `${file}-3-acted`, says + "acted");
    });
