
/* Evidence only: how each confirmation this revision moves looks, opened by a pointer; a project at the sizes where space is added. */
test.describe("LOOK", () => {
  const D = process.env.SHOTS!;
  for (const [size, from] of [["280x653", "Sample"], ["320x568", "Sample"], ["390x844", "Sample"], ["640x360", "Sample"], ["1440x900", "Sample"], ["640x360", "project"], ["360x640", "project"]] as const)
    test(`LOOK ${size} ${from}`, async ({ page }) => {
      test.setTimeout(120_000);
      const shot = async (n: string) => { await frames(page, 8); await page.screenshot({ path: `${D}/${n}-${from}-${size}.png` }); };
      const seen = async (acting: string) => page.evaluate((q) => {
        const row = document.querySelector(q)!.parentElement!;
        const heading = row.closest('[data-testid$="-confirm"]')!;
        const r = (e: Element) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
        return { row: r(row), padding: [row.style.paddingTop, row.style.paddingBottom], confirmation: r(heading), buttons: [...row.querySelectorAll("button")].map(r), window: [innerWidth, innerHeight] };
      }, acting);
      if (from === "project") await projectApproval(page, size); else await sampleApproval(page, size);
      const w = fromMenu(page, "withdraw");
      await w.put(0); await page.locator(w.opener).click(); await shot("menu-withdraw"); note({ p: "LOOK", size, from, which: "withdraw", ...(await seen(WITHDRAWING)) });
      await page.locator(WITHDRAWING).click(); await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
      const m = fromMenu(page, "restore");
      await m.put(0); await page.locator(m.opener).click(); await shot("menu-restore"); note({ p: "LOOK", size, from, which: "restore", ...(await seen(RESTORING)) });
      await cancelled(page, m);
      if (from === "Sample") {
        await closeSheet(page); const c = fromCanvas(page); await c.put(0); if ((await boxOf(page, CANVAS_RESTORE))?.pressable) { await page.locator(CANVAS_RESTORE).click(); await shot("canvas-restore"); await cancelled(page, c); }
        await showInspector(page); await page.locator(RESTORE).click(); await page.locator(RESTORING).click(); await expect(page.locator(WITHDRAW)).toBeVisible({ timeout: 30_000 });
        await closeSheet(page); await page.getByTestId("seg-playground").click(); await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click(); await page.getByTestId("pg-mode-inspect").click();
        const close = page.getByTestId("pg-inspector").getByRole("button", { name: "Close", exact: true }); if (await close.isVisible()) await close.click();
        await page.getByTestId("pg-conditions-toggle").click(); await page.locator(PG_WITHDRAW).scrollIntoViewIfNeeded(); await shot("playground-control"); await page.locator(PG_WITHDRAW).click(); await shot("playground-asking");
      }
    });
});
