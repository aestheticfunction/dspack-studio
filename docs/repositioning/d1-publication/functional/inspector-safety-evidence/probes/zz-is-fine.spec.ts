// IS-D7: a text area taller than the room between the tabs and the bar (dragged taller, as its handle allows), reached by
// Tab and by Shift+Tab with its caret at the first, a middle and the last line, from several panel positions: is the caret's
// line shown, clear of the tabs and the bar? Run at main's and the head's artifacts.
import { converted, expect, frames, note, r2, test, versionOf } from "./lib";
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000 });
for (const [s, h] of [["844x390", 200], ["844x390", 230], ["844x390", 260], ["844x390", 300], ["844x390", 500], ["390x844", 580], ["390x844", 640], ["390x844", 750]] as const)
  test(`fine ${s} ${h}`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const [width, height] = s.split("x").map(Number);
    await page.setViewportSize({ width: width!, height: height! });
    await converted(page, `tall ${s}`);
    const panel = page.getByTestId("inspector");
    const lines = await page.getByTestId("state-description-input").evaluate((t, h) => {
      const e = t as HTMLTextAreaElement;
      e.style.height = `${h}px`;
      const cs = getComputedStyle(e);
      return Math.min(110, Math.floor((h - parseFloat(cs.paddingTop) * 2 - 2) / parseFloat(cs.lineHeight)));
    }, h);
    await page.getByTestId("state-description-input").fill(Array.from({ length: lines }, () => "x").join("\n"));
    for (const [key, from] of [["Tab", "state-title-apply"], ["Shift+Tab", "state-description-apply"]] as const)
      for (const line of [0, 1, 3, Math.floor(lines / 2), lines - 2, lines - 1])
        for (const off of Array.from({ length: 25 }, (_, i) => -360 + i * 30)) {
          await panel.evaluate((p, [line, from, off]) => {
            (document.activeElement as HTMLElement)?.blur();
            const t = p.querySelector<HTMLTextAreaElement>('[data-testid="state-description-input"]')!;
            t.setSelectionRange(line * 2, line * 2);
            const f = p.querySelector<HTMLButtonElement>(`[data-testid="${from}"]`)!;
            f.disabled = false;
            f.focus({ preventScroll: true });
            p.scrollTop += f.getBoundingClientRect().top - (p.getBoundingClientRect().top + p.clientHeight / 2) + off;
          }, [line, from, off] as const);
          await frames(page, 2);
          await page.keyboard.press(key);
          await expect(page.getByTestId("state-description-input")).toBeFocused();
          await frames(page, 3);
          const g = await panel.evaluate((p, line) => {
            const t = p.querySelector<HTMLTextAreaElement>('[data-testid="state-description-input"]')!;
            const cs = getComputedStyle(t);
            const lh = parseFloat(cs.lineHeight);
            const r = t.getBoundingClientRect();
            const top = r.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) + line * lh - t.scrollTop;
            const bar = [...p.querySelectorAll(".cl-bar")].find((e) => getComputedStyle(e).position === "sticky" && e.getClientRects().length);
            return { top, bottom: top + lh, box: [r.top, r.bottom], tabs: p.querySelector(".cl-tabs")!.getBoundingClientRect().bottom, foot: bar?.getBoundingClientRect().top ?? p.getBoundingClientRect().top + p.clientHeight };
          }, line);
          const fault = g.top < g.tabs - 1 ? "caret under the tabs" : g.bottom > g.foot + 1 ? "caret under the bar or foot" : null;
          note({ p: "tall", artifact: process.env.ART, v: versionOf(info), s, h, room: r2(g.foot - g.tabs), key, line, of: lines, off, fault, caret: [r2(g.top), r2(g.bottom)], box: g.box.map(r2), tabs: r2(g.tabs), foot: r2(g.foot) });
        }
  });
