
/* Evidence only, appended to a copy of the spec outside the repository (no suite runs it, nothing is changed by it): the three controls of
 * the inspector whose placement is accepted (F-5, IS-RL-1, IS-RL-7), tapped twice at one place 1 to 16 px OUTSIDE the edge that faces the
 * acting button, 500 ms apart, with Playwright's own contact and one of 16 px. The second click is stopped at the window if it lands on the acting
 * button, so every distance is tried; `for` real says whether one distance that landed then acts. */
test.describe("OBS outside", () => {
  test.use({ hasTouch: true });
  const removal = (page: Page): Opening => ({ opener: REMOVE, acting: CONFIRM, confirm: ':has(> [data-testid="state-remove-confirm"])', safe: "last", put: (at) => scrollTo(page, at) });
  for (const size of (process.env.OBS_SIZES ?? "320x568,390x844,844x390").split(","))
    for (const which of ["Remove…", "Withdraw approval…", "Restore approval…"] as const)
      test(`OBS ${which} ${size}`, async ({ page }, info) => {
        test.setTimeout(240_000);
        let o: Opening;
        let acted: () => Promise<boolean>;
        if (which === "Remove…") {
          await withStates(page, size, "nothing depends on it");
          o = removal(page);
          const n = (await stateIds(page)).length;
          acted = async () => (await stateIds(page)).length < n;
        } else if (which === "Withdraw approval…") {
          await sampleApproval(page, size);
          o = { opener: WITHDRAW, acting: WITHDRAWING, confirm: '[data-testid="withdraw-confirm"]', safe: "last", put: (at) => scrollTo(page, at) };
          acted = async () => (await page.getByTestId("approval-withdrawn").count()) > 0;
        } else {
          await withdrawn(page, sampleApproval, size);
          o = inPanel(page);
          acted = () => restoredSince(page);
        }
        const strayed: Array<{ radius: number; out: number }> = [];
        const { max } = await scrollTo(page, 0);
        // The place where the rows meet most: the tap is then level with both.
        const places = (await openedAt(page, o, steps(max, 24))).sort((a, b) => rowsMeet(b) - rowsMeet(a) || clear(a) - clear(b));
        const place = places[0]!;
        const listen = () => page.evaluate((q) => {
          const w = { on: 0, stop: true };
          (window as unknown as { __o: typeof w }).__o = w;
          window.addEventListener("click", (e) => { const a = document.querySelector(q); if (e.isTrusted && a && (a === e.target || a.contains(e.target as Node))) { w.on++; if (w.stop) { e.stopImmediatePropagation(); e.preventDefault(); } } }, true);
        }, o.acting);
        await listen();
        const arrive = async () => {
          if (which === "Remove…") throw new Error("not expected to leave the panel");
          await (which === "Withdraw approval…" ? sampleApproval(page, size) : withdrawn(page, sampleApproval, size));
          await listen();
        };
        const left = place.danger.right < place.pressed.left;
        const y = Math.max(place.pressed.top, place.danger.top) + Math.max(4, rowsMeet(place) / 2);
        const once = async (out: number, radius: number) => {
          await o.put(place.at);
          await frames(page, 2);
          await page.evaluate(() => ((window as unknown as { __o: { on: number } }).__o.on = 0));
          const x = left ? place.pressed.left - out : place.pressed.right + out;
          await tapped(page, x, y, radius);
          await page.waitForTimeout(500);
          const opened = (await page.locator(o.acting).count()) > 0;
          // Where the two rows do not meet, the tap may be level with neither, and press something else that leaves the panel: said, and arrived at again.
          if (!opened && !(await page.getByTestId("inspector").isVisible())) {
            strayed.push({ radius, out });
            await page.goto("about:blank");
            await arrive();
            return { opened: false, on: false };
          }
          if (opened) await tapped(page, x, y, radius);
          await page.waitForTimeout(250);
          const on = await page.evaluate(() => (window as unknown as { __o: { on: number } }).__o.on);
          return { opened, on: opened && on > 0 };
        };
        const landed: Record<string, number[]> = { 1: [], 16: [] };
        const openedAtOut: Record<string, number[]> = { 1: [], 16: [] };
        for (const radius of [1, 16]) for (const out of [-1, 1, 3, 5, 7, 9, 11, 13, 15]) {
          const r = await once(out, radius);
          if (r.opened) openedAtOut[radius]!.push(out);
          if (r.on) landed[radius]!.push(out);
          if (await page.locator(o.confirm).count()) await cancelled(page, o);
        }
        let real: Record<string, unknown> | null = null;
        const [radius, out] = landed[1]!.length ? [1, landed[1]![Math.floor(landed[1]!.length / 2)]!] : landed[16]!.length ? [16, landed[16]![Math.floor(landed[16]!.length / 2)]!] : [0, 0];
        if (radius) {
          await page.evaluate(() => ((window as unknown as { __o: { stop: boolean } }).__o.stop = false));
          await once(out, radius);
          await page.waitForTimeout(300);
          real = { radius, out, acted: await acted() };
        }
        note({ p: "OBS", which, size, v: versionOf(info), apart: apart(place), rowsMeet: r2(rowsMeet(place)), opened: openedAtOut, landed, strayed, real });
      });
});
