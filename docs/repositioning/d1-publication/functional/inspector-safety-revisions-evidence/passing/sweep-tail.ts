
/* Evidence only: the version menu's two items and the canvas's Restore approval…, at many window sizes in one page: how far the acting button rests from the
 * control pressed, and whether both buttons are wholly in view. SWEEP: widths and heights; SPACING: letter-spacing, as another machine's text would wrap. */
test.describe("SWEEP", () => {
  test.use({ hasTouch: true });
  const range = (s: string) => { const [a, b, by] = s.split(":").map(Number); const out: number[] = []; for (let n = a!; n <= b!; n += by!) out.push(n); return out; };
  const heights = range(process.env.SWEEP_H ?? "500:860:40");
  const spacing = process.env.SPACING ?? "";
  for (const which of (process.env.SWEEP_ROUTES ?? "canvas,menu-restore,menu-withdraw").split(","))
    for (const from of which === "canvas" ? ["Sample"] : (process.env.SWEEP_FROM ?? "Sample").split(","))
    for (const w of range(process.env.SWEEP_W ?? "280:400:10"))
      test(`SWEEP ${which} ${from} ${w}`, async ({ page }, info) => {
        test.setTimeout(300_000);
        const kind = which === "menu-withdraw" ? "withdraw" : "restore";
        if (which === "canvas") { await withdrawn(page, sampleApproval, `${w}x${heights[0]}`); await closeSheet(page); }
        else {
          const go = from === "project" ? projectApproval : sampleApproval;
          await (kind === "restore" ? withdrawn(page, go, `${w}x${heights[0]}`) : go(page, `${w}x${heights[0]}`));
        }
        if (spacing) await page.addStyleTag({ content: `body, body * { letter-spacing: ${spacing} !important; }` });
        const o = which === "canvas" ? fromCanvas(page) : fromMenu(page, kind);
        for (const h of heights) {
          await page.setViewportSize({ width: w, height: h });
          await closeSheet(page);
          await frames(page, 3);
          const ats = which === "canvas" ? steps(Math.min(400, await scrolled(page, CANVAS_RESTORE, 0)), 40) : [0, 160];

          for (const r of await restingAt(page, o, ats)) note({ p: "SWEEP", v: versionOf(info), which, from, w, h, at: r.at, clear: clear(r), aside: apart(r), inView: r.inView, head: r.head, pressed: r.pressed, danger: r.danger });
        }
      });
});
