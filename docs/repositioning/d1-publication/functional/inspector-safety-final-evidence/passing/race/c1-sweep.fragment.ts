// Evidence only: C1's own steps (openedAt, fromCanvas), one press at a time, with the page's zero timers delayed by 0 to 60 ms while the sheet closes.
test("sweep after", async ({ page }) => {
  test.setTimeout(110_000);
  await page.addInitScript(() => { const t = window.setTimeout; (window as any).__d = 0; (window as any).setTimeout = (f: any, ms?: number, ...a: any[]) => t(f, ms ? ms : (window as any).__d, ...a); document.addEventListener("click", (e) => ((window as any).__hit = (e.target as HTMLElement).closest("[data-testid]")?.getAttribute("data-testid")), true); });
  await withdrawn(page, sampleApproval, "640x360"); await closeSheet(page);
  const max = Math.min(400, await scrolled(page, CANVAS_RESTORE, 0)); const o = fromCanvas(page); const missed: unknown[] = []; let tries = 0;
  for (let round = 0; round < 2; round++) for (let d = 0; d <= 60; d += 3) {
    const at = steps(max)[(tries * 5) % steps(max).length]!;
    await page.evaluate((d) => void ((window as any).__d = d), d); await o.put(at); const b = await boxOf(page, o.opener); if (!b?.pressable) { tries++; continue; }
    await page.mouse.click((b.left + b.right) / 2, (b.top + b.bottom) / 2); await page.evaluate(() => void ((window as any).__d = 0)); tries++;
    if (await page.locator(o.acting).waitFor({ state: "attached", timeout: 700 }).then(() => true, () => false)) { await frames(page, 8); await cancelled(page, o); await page.waitForTimeout(30); }
    else missed.push({ d, at, hit: await page.evaluate(() => (window as any).__hit), was: b.top, now: (await boxOf(page, o.opener))?.top });
  }
  append$(process.env.SWEEP!, JSON.stringify({ spec: "after", tries, missed }) + "\n");
});
