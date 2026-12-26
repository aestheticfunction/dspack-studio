/**
 * Review probe G: the canvas's "Restore approval…" (the E3 route) and a key's question against a pointer's (the M3 defect), at narrow sizes,
 * with text drawn at several widths. Measures; presses repeatedly; scrolls between presses; then acts deliberately.
 */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, cancel, id, standing, withdrawals } from "../confirmations";
import { showInspector } from "../workspace";
import { least, nextFrames, note, press, rect, watch, watched } from "./lib";

const SIZES = (process.env.RV_SIZES ?? "280x620,280x653,300x580,320x568,360x640,390x844").split(",");
const WIDER = (process.env.RV_WIDER ?? "0,0.5,1,2").split(",").map(Number);
const own = CONTROLS["Restore approval…"]!;
const CANVAS = id("refusal-restore");

for (const size of SIZES)
  test(`G ${size}: canvas Restore approval…, measured, pressed, scrolled between presses, then aimed at`, async ({ page }, info) => {
    test.setTimeout(600_000);
    const v = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
    await own.ready(page, size);
    const cdp = await page.context().newCDPSession(page);
    const before = JSON.stringify(await withdrawals(page));
    let restoredOnTheWay = 0;
    const shut = async () => {
      if (await page.getByTestId("inspector").isVisible()) await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
      await expect(page.getByTestId("inspector")).toBeHidden();
    };
    const stand = () =>
      page.evaluate((qs) => qs.map((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return [r.left, r.width, r.height]; }), [own.acting, own.safe]);
    const acted = async () => (await standing(page)) !== "withdrawn" || (await page.locator(own.acting).filter({ hasText: "Checking…" }).count()) > 0;
    const widths: Record<string, number> = {};

    for (const wider of WIDER) {
      await page.evaluate((n) => {
        const e = document.getElementById("rv-wider") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "rv-wider" }));
        e.textContent = n ? `body * { letter-spacing: ${n}px !important; }` : "";
      }, wider);
      await shut();
      widths[`canvas@${wider}`] = await page.locator(CANVAS).evaluate((e) => e.getBoundingClientRect().width);

      // 1. Where the acting button stands from the moment it exists, at several places down what is seen.
      for (const down of [1, 0.85, 0.7, 0.5, 0.25]) {
        await shut();
        await brought(page, CANVAS, down);
        const p = (await rect(page, CANVAS))!;
        const at: [number, number] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
        const hit = await page.evaluate(([s, x, y]) => !!document.elementFromPoint(x as number, y as number)?.closest(s as string), [CANVAS, at[0], at[1]] as const);
        if (!hit) { note({ p: "G1", size, v, wider, down, skipped: "the control is not what a press there reaches" }); continue; }
        await watch(page, own.acting, p, at);
        await press(page, cdp, "mouse", at[0], at[1], 1, 0);
        await expect(page.locator(own.acting)).toBeVisible();
        await nextFrames(page, 6);
        const { rec } = await watched(page);
        const geo = await page.evaluate(([a, s]) => {
          const [A, S] = [document.querySelector<HTMLElement>(a!)!, document.querySelector<HTMLElement>(s!)!];
          const q = A.parentElement!;
          const whole = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return [r.left + 3, r.right - 3].every((x) => [r.top + 3, r.bottom - 3].every((y) => e.contains(document.elementFromPoint(x, y)))); };
          const tabs = q.closest('[data-testid="inspector"]')?.querySelector(".cl-tabs")?.getBoundingClientRect();
          return { actingWhole: whole(A), safeWhole: whole(S), actingClipped: A.scrollWidth > A.clientWidth + 1, safeClipped: S.scrollWidth > S.clientWidth + 1, pageOverflow: document.documentElement.scrollWidth - innerWidth, actH: A.getBoundingClientRect().height, safeH: S.getBoundingClientRect().height, actW: A.getBoundingClientRect().width, form: q.getAttribute("data-form"), even: q.hasAttribute("data-even"), swapped: q.hasAttribute("data-swapped"), underTabs: tabs ? Math.max(0, tabs.bottom - q.getBoundingClientRect().top) : 0, where: q.querySelector<HTMLElement>(".cf__where")?.hidden === false ? q.querySelector(".cf__where")!.textContent : "" };
        }, [own.acting, own.safe] as const);
        const L = least(rec);
        const first = rec[0];
        note({ p: "G1", size, v, wider, down, pressedW: p.right - p.left, clear: L.clear, side: L.side, away: L.away, records: L.n, overlapped: L.overlapped, atPoint: L.atPoint, firstClear: first ? Math.max(first.side, first.away) : null, ...geo });
        expect.soft(L.overlapped, `${size} wider ${wider} down ${down}: the acting button never overlaps the pressed place`).toBe(0);
        expect.soft(L.atPoint, `${size} wider ${wider} down ${down}: the acting button is never what a press at the pressed point reaches`).toBe(0);
        await cancel(page, own);
      }

      const withdrawAgain = async () => {
        await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "withdrawn", { timeout: 30_000 });
        await showInspector(page);
        await page.locator(id("withdraw")).click();
        await page.locator(id("withdraw-confirm-button")).click();
        await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
        restoredOnTheWay++;
      };
      // 2. Six presses where it was pressed: centre, 1 px inside the right edge, 10 px outside it; tap and mouse; several gaps.
      const tried: unknown[] = [];
      for (const [k, down] of [1, 0.7].entries()) {
        for (const [j, dx] of ["centre", "right-in", "right-out", "left-in"].entries()) {
          await shut();
          await brought(page, CANVAS, down);
          const p = (await rect(page, CANVAS))!;
          const x = dx === "centre" ? (p.left + p.right) / 2 : dx === "right-in" ? p.right - 1 : dx === "right-out" ? Math.min(p.right + 10, Number(size.split("x")[0]) - 2) : p.left + 1;
          const y = (p.top + p.bottom) / 2;
          const how = (k + j) % 2 ? "mouse" : "tap";
          const gap = [0, 25, 70, 140][(k * 4 + j) % 4]!;
          await watch(page, own.acting, p, [x, y], 30);
          await press(page, cdp, how, x, y, 6, gap);
          await nextFrames(page, 8);
          const { clicks } = await watched(page);
          const did = await acted();
          tried.push({ down, dx, how, gap, clicks, did });
          expect.soft(did, `${size} wider ${wider}: six presses (${how}, ${gap} ms, ${dx}) restored the approval`).toBe(false);
          expect.soft(clicks.filter((c) => c === "restore-confirm-button"), `${size} wider ${wider}: a press reached the acting button`).toEqual([]);
          if (did) await withdrawAgain();
          else await cancel(page, own).catch(() => {});
        }
      }
      note({ p: "G2", size, v, wider, tried });

      // 3. Pressed, the panel scrolled on purpose, pressed again at the same point (the retained limit; CC-RL-1 at 280 px with wider text).
      const reached: unknown[] = [];
      let openings = 0;
      for (const down of [1, 0.7]) {
        for (const dx of ["centre", "right-in", "right-out"]) {
          for (const by of [-120, -80, -50, -25, 25, 50, 80, 120]) {
            await cancel(page, own).catch(() => {});
            await shut();
            await brought(page, CANVAS, down);
            const p = (await rect(page, CANVAS))!;
            const [x, y] = [dx === "centre" ? (p.left + p.right) / 2 : dx === "right-in" ? p.right - 1 : Math.min(p.right + 10, Number(size.split("x")[0]) - 2), (p.top + p.bottom) / 2];
            await press(page, cdp, "tap", x, y, 1, 0);
            if (!(await page.locator(own.acting).isVisible().catch(() => false))) { reached.push({ down, dx, by, skipped: "the first press did not open the question" }); continue; }
            await nextFrames(page, 3);
            openings++;
            const moved = await page.evaluate(([a, d]) => {
              let s: HTMLElement | null = document.querySelector<HTMLElement>(a as string)!.parentElement;
              while (s && !(s.scrollHeight > s.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
              if (!s) return 0;
              const was = s.scrollTop;
              s.scrollTop += d as number;
              return s.scrollTop - was;
            }, [own.acting, by] as const);
            await nextFrames(page, 2);
            const under = await page.evaluate(([a, px, py]) => { const e = document.elementFromPoint(px as number, py as number); const A = document.querySelector(a as string); return !!A && !!e && (e === A || A.contains(e)); }, [own.acting, x, y] as const);
            await watch(page, own.acting, p, [x, y], 6);
            await press(page, cdp, "tap", x, y, 1, 0);
            await nextFrames(page, 4);
            const { clicks } = await watched(page);
            const did = await acted();
            if (under || did || clicks.includes("restore-confirm-button")) reached.push({ down, dx, by, moved, under, did, clicks });
            if (did) {
              // Restored by the second press: put it back as it was for the next opening.
              await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "withdrawn", { timeout: 30_000 });
              await showInspector(page);
              await page.locator(id("withdraw")).click();
              await page.locator(id("withdraw-confirm-button")).click();
              await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
            } else await cancel(page, own).catch(() => {});
          }
        }
      }
      note({ p: "G3", size, v, wider, openings, reachedAfterScroll: reached.length, reached });

      // 4. A key's question stands as a pointer's (M3's defect), from the inspector's own control and from the version menu.
      await showInspector(page);
      await page.locator(own.opener).click();
      const pointer = await stand();
      await cancel(page, own);
      await shut();
      await page.getByTestId("version-select").focus();
      await page.keyboard.press("ArrowUp");
      await expect(page.getByTestId("version-restore")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator(own.safe)).toBeFocused();
      const key = await stand();
      const delta = Math.max(...key.flat().map((n, i) => Math.abs(n - pointer.flat()[i]!)));
      note({ p: "G4", size, v, wider, pointer, key, delta });
      expect.soft(delta, `${size} wider ${wider}: by key and by pointer the buttons stand the same`).toBeLessThanOrEqual(0.1);
      await cancel(page, own);
    }

    // 5. Nothing so far was restored or recorded.
    if (!restoredOnTheWay) expect(JSON.stringify(await withdrawals(page)), "the authority's record is as it was").toBe(before);
    expect(await standing(page)).toBe("withdrawn");

    // 6. Aimed at, the acting button acts: a tap on the canvas control, then one on the acting button.
    await page.evaluate(() => { const e = document.getElementById("rv-wider"); if (e) e.textContent = ""; });
    await shut();
    await brought(page, CANVAS, 0.8);
    const p = (await rect(page, CANVAS))!;
    await press(page, cdp, "tap", (p.left + p.right) / 2, (p.top + p.bottom) / 2, 1, 0);
    await expect(page.locator(own.acting)).toBeVisible();
    await expect(page.locator(own.safe)).toBeFocused();
    const a = (await rect(page, own.acting))!;
    const inView = await page.evaluate(([s]) => { const r = document.querySelector(s!)!.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }, [own.acting]);
    await press(page, cdp, "tap", (a.left + a.right) / 2, (a.top + a.bottom) / 2, 1, 0);
    await expect(page.getByTestId("version-status"), "aimed at, it restores").not.toHaveAttribute("data-standing", "withdrawn", { timeout: 30_000 });
    note({ p: "G6", size, v, actingWhollyInViewWhenAimedAt: inView, widths, standing: await standing(page), withdrawals: (await withdrawals(page)).length });
    expect((await withdrawals(page)).length, "the withdrawal is no longer in force").toBe(0);
  });
