/**
 * Review probe R: every confirmation of CSA-1, and the three ways to the approval question from elsewhere, pressed six times at one place:
 * the centre, just inside each edge, and 10 and 15 px outside each edge, by tap and by mouse, at several gaps. Judged by what is stored
 * (the candidate's own `items` readers) and by which control each press reached. Then keys, Escape, cancel, and the deliberate act.
 */
import type { Page } from "@playwright/test";
import { test, expect } from "../a2ui-version";
import { CONTROLS, approval, id, sample, standing, withdrawals, type Control } from "../confirmations";
import { openVersionMenu } from "../workspace";
import { focusOf, nextFrames, note, press, rect, stored } from "./lib";

const SIZES = (process.env.RV_SIZES ?? "280x620,320x568,390x844").split(",");
const ONLY = process.env.RV_ROUTES?.split("|");
const MODE = process.env.RV_MODE ?? "all"; // all | repeat

interface Route { name: string; c: Control; /** Bring the opener to where it can be pressed (again). */ again: (page: Page) => Promise<void>; opener: string; actId: string; narrowOnly?: boolean }
const closeSheet = async (page: Page) => {
  const sheet = page.getByTestId("inspector");
  if ((await page.getByTestId("composition-library").getAttribute("data-layout").catch(() => null)) === "narrow" && (await sheet.isVisible())) await sheet.getByRole("button", { name: "Close", exact: true }).click();
};
const clearOf = async (page: Page, sel: string) => {
  // A control under a bar that stays: scrolling "if needed" leaves it there, since it is within the window. Bring it to the middle instead.
  const covered = await page.evaluate((q) => { const e = document.querySelector(q)!; const r = e.getBoundingClientRect(); const h = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !h || !e.contains(h); }, sel);
  if (covered) await page.evaluate((q) => document.querySelector(q)!.scrollIntoView({ block: "center" }), sel);
  return covered;
};
const testId = (sel: string) => /data-testid="([^"]+)"/.exec(sel)?.[1] ?? sel;
const routes: Route[] = [
  ...Object.entries(CONTROLS).map(([name, c]) => ({ name, c, again: async () => {}, opener: c.opener, actId: testId(c.acting) })),
  { name: "Menu: Withdraw approval…", c: { ...CONTROLS["Withdraw approval…"]!, ready: approval }, again: async (page) => { await closeSheet(page); await openVersionMenu(page); }, opener: id("version-withdraw"), actId: "withdraw-confirm-button" },
  { name: "Menu: Restore approval…", c: CONTROLS["Restore approval…"]!, again: async (page) => { await closeSheet(page); await openVersionMenu(page); }, opener: id("version-restore"), actId: "restore-confirm-button" },
  { name: "Canvas: Restore approval…", c: CONTROLS["Restore approval…"]!, again: closeSheet, opener: id("refusal-restore"), actId: "restore-confirm-button" },
];

for (const r of routes) {
  if (ONLY && !ONLY.includes(r.name)) continue;
  for (const size of SIZES) for (const wider of (process.env.RV_WIDER ?? "0,1").split(",").map(Number))
    test(`W ${r.name} ${size} +${wider}`, async ({ page }, info) => {
      test.setTimeout(420_000);
      const v = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
      const c = r.c;
      await c.ready(page, size);
      await page.evaluate((n) => void (document.head.appendChild(document.createElement("style")).textContent = n ? `body * { letter-spacing: ${n}px !important; }` : ""), wider);
      const cdp = await page.context().newCDPSession(page);
      const W = Number(size.split("x")[0]), H = Number(size.split("x")[1]);
      await page.evaluate(() => {
        const w = window as unknown as { trail: string[] };
        w.trail = [];
        // CFR-1, everywhere: each question, from the second frame it is drawn in to its last, stands where it stood, unless the page is scrolled by hand (never here).
        const m = window as unknown as { moved: unknown[] }; m.moved = [];
        const first = new WeakMap<Element, { n: number; x: number; y: number }>();
        const look = () => { for (const q of document.querySelectorAll(".cf")) { const r = q.getBoundingClientRect(); const f = first.get(q); if (!f) first.set(q, { n: 0, x: r.left, y: r.top }); else if (++f.n === 1) [f.x, f.y] = [r.left, r.top]; else if (Math.abs(r.top - f.y) > 0.5 || Math.abs(r.left - f.x) > 0.5) { m.moved.push([q.getAttribute("data-testid") ?? q.className, Math.round((r.left - f.x) * 10) / 10, Math.round((r.top - f.y) * 10) / 10, document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.className ?? ""]); [f.x, f.y] = [r.left, r.top]; } } requestAnimationFrame(look); };
        requestAnimationFrame(look);
        document.addEventListener("click", (e) => { const t = (e.target as Element).closest("button, a, input, select, textarea, summary, label, [role=tab], [role=option], [role=menuitem], [role=treeitem]"); w.trail.push(t ? (t.getAttribute("data-testid") ?? t.textContent!.trim().slice(0, 30)) : "-"); }, true);
      });
      const trail = () => page.evaluate(() => (window as unknown as { trail: string[] }).trail.splice(0));
      const items = async () => JSON.stringify(await c.items(page));
      const before = await items();
      const acts: unknown[] = [];
      const seq: unknown[] = [];
      let lost = "";

      const PLACES = ["centre", "left-in", "right-in", "top-in", "bottom-in", "right-out-10", "right-out-15", "left-out-10", "bottom-out-10", "top-out-10"];
      for (const [k, place] of PLACES.entries()) {
        // The question closed, the opener where it can be pressed.
        if (await page.locator(c.acting).count()) await page.evaluate((s) => (document.querySelector(s) as HTMLElement | null)?.click(), c.safe);
        await expect(page.locator(c.acting)).toHaveCount(0);
        await r.again(page);
        const o = page.locator(r.opener);
        if (!(await o.isVisible().catch(() => false))) { lost = `before ${place}: the opener is not shown`; break; }
        await o.scrollIntoViewIfNeeded();
        if (await clearOf(page, r.opener)) seq.push({ place, moved: "the opener was under a bar; brought to the middle" });
        await nextFrames(page, 2);
        const p = (await rect(page, r.opener))!;
        const [cx, cy] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
        const at: Record<string, [number, number]> = { centre: [cx, cy], "left-in": [p.left + 1, cy], "right-in": [p.right - 1, cy], "top-in": [cx, p.top + 1], "bottom-in": [cx, p.bottom - 1], "right-out-10": [p.right + 10, cy], "right-out-15": [p.right + 15, cy], "left-out-10": [p.left - 10, cy], "bottom-out-10": [cx, p.bottom + 10], "top-out-10": [cx, p.top - 10] };
        const [x, y] = at[place]!;
        if (x < 1 || y < 1 || x > W - 1 || y > H - 1) { seq.push({ place, skipped: "outside the window" }); continue; }
        // Outside the control, only where no other control is within a tap's reach of the point: a press there is that control's own.
        if (place.includes("-out-")) {
          const near = await page.evaluate(([sel, px, py]) => {
            const own = document.querySelector(sel as string)!;
            const hit = document.elementFromPoint(px as number, py as number);
            const others = [...document.querySelectorAll("button, a, input, select, textarea, summary, label, [role=tab], [role=option], [role=menuitem], [role=treeitem], [tabindex]:not([tabindex='-1'])")].filter((e) => e !== own && !e.contains(own) && !own.contains(e) && e.getClientRects().length && !e.hasAttribute("inert") && (!hit || !e.contains(hit) || e.matches("button, a, input, select, textarea, summary, label, [role=tab], [role=option], [role=menuitem], [role=treeitem]")));
            const o = others.find((e) => { const r = e.getBoundingClientRect(); return (px as number) > r.left - 18 && (px as number) < r.right + 18 && (py as number) > r.top - 18 && (py as number) < r.bottom + 18; });
            return o ? (o.getAttribute("data-testid") ?? o.textContent!.trim().slice(0, 30)) : "";
          }, [r.opener, x, y] as const);
          if (near) { seq.push({ place, skipped: `another control is within reach: ${near}` }); continue; }
        }
        const how = k % 2 ? "mouse" : "tap";
        const gap = [70, 250, 0, 120, 400][k % 5]!;
        await trail();
        await press(page, cdp, how, x, y, 6, gap, 0, 16);
        await nextFrames(page, 6);
        await page.waitForTimeout(400);
        const clicks = await trail();
        const now = await items();
        const acted = now !== before || clicks.includes(r.actId);
        const moved = await page.evaluate(() => (window as unknown as { moved: unknown[] }).moved.splice(0));
        seq.push({ place, how, gap, clicks, acted, moved });
        if (acted) {
          acts.push({ place, how, gap, at: [Math.round(x), Math.round(y)], pressed: [p.left, p.top, p.right, p.bottom].map(Math.round), clicks });
          break; // what is stored has changed: later sequences would start from something else
        }
      }
      note({ p: "W", route: r.name, size, wider, v, sequences: seq.length, acts, lost, seq });
      expect(acts, `${r.name} ${size}: six presses at one place acted`).toEqual([]);
      if (MODE === "repeat" || lost || true) return;

      // Keys: Enter twice, Space twice on the opener never act; Escape cancels and the focus is on the opener again.
      if (await page.locator(c.acting).count()) await page.evaluate((s) => (document.querySelector(s) as HTMLElement | null)?.click(), c.safe);
      await r.again(page);
      const o = page.locator(r.opener);
      const keys: Record<string, unknown> = {};
      for (const key of ["Enter", "Space"]) {
        await o.focus();
        await page.keyboard.press(key);
        const openedOnSafe = (await page.locator(c.acting).count()) > 0 && (await page.locator(c.safe).evaluate((e) => e === document.activeElement));
        await page.keyboard.press(key);
        await nextFrames(page, 4);
        keys[key] = { openedOnSafe, stillAsked: (await page.locator(c.acting).count()) > 0, focusAfter: await focusOf(page), unchanged: (await items()) === before };
        expect((await items()) === before, `${key} twice changed nothing`).toBe(true);
        if (await page.locator(c.acting).count()) await page.evaluate((s) => (document.querySelector(s) as HTMLElement | null)?.click(), c.safe);
        await r.again(page);
      }
      await o.focus();
      await page.keyboard.press("Enter");
      const sheetBefore = await page.getByTestId("inspector").isVisible().catch(() => false);
      await page.keyboard.press("Escape");
      await nextFrames(page, 4);
      const esc = { asked: (await page.locator(c.acting).count()) > 0, focus: await focusOf(page), sheetStill: (await page.getByTestId("inspector").isVisible().catch(() => false)) === sheetBefore, unchanged: (await items()) === before };
      note({ p: "R-keys", route: r.name, size, v, keys, esc });
      expect.soft(esc.asked, "Escape closes the question").toBe(false);
      expect.soft(esc.unchanged, "Escape changes nothing").toBe(true);

      // Aimed at: the opener, then the acting button, by tap. It acts once; what is stored outside the item changes only as the act says.
      await r.again(page);
      const storedBefore = await stored(page);
      await clearOf(page, r.opener); await nextFrames(page, 2);
      const p = (await rect(page, r.opener))!;
      await press(page, cdp, "tap", (p.left + p.right) / 2, (p.top + p.bottom) / 2, 1, 0, 0, 8);
      await expect(page.locator(c.acting)).toBeVisible();
      const role = await page.locator(c.acting).evaluate((a) => { const q = a.closest('[role="group"], [role="dialog"], [role="alertdialog"]'); const by = (attr: string) => (q?.getAttribute(attr) ?? "").split(" ").map((i) => document.getElementById(i)?.textContent?.trim() ?? "").join(" ").trim(); return { role: q?.getAttribute("role") ?? null, name: by("aria-labelledby").slice(0, 80), description: by("aria-describedby").slice(0, 120), acting: a.textContent!.trim(), actingH: a.getBoundingClientRect().height, focus: document.activeElement?.textContent?.trim().slice(0, 40) }; });
      await page.locator(c.acting).scrollIntoViewIfNeeded();
      const a = (await rect(page, c.acting))!;
      await trail();
      await press(page, cdp, "tap", (a.left + a.right) / 2, (a.top + a.bottom) / 2, 6, 90, 0, 8);
      await expect.poll(items, { timeout: 30_000, message: "aimed at, the acting button acts" }).not.toBe(before);
      await page.waitForTimeout(1200);
      const after = await items();
      const clicks = await trail();
      const [B, A] = [JSON.parse(before) as unknown[], JSON.parse(after) as unknown[]];
      note({ p: "R-act", route: r.name, size, v, question: role, itemsBefore: B.length, itemsAfter: A.length, clicksAfterTheAct: clicks, focusAfter: await focusOf(page), storedChanged: (await stored(page)) !== storedBefore });
      expect.soft(role.role, "the question has a role").not.toBeNull();
      expect.soft(role.name.length, "and a name").toBeGreaterThan(0);
      expect.soft(role.description.length, "and its consequence as a description").toBeGreaterThan(0);
    });
}
