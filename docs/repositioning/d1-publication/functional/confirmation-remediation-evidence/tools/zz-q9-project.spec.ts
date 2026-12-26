// Q9 of composer-confirmations.spec.ts, its body unedited, on an approval given in a project (projectApproval copied from composer-inspector-safety.spec.ts): evidence only.
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { CLEAR, CONTROLS, REACH, asked, boxOf, brought, cancel, frames, hits, id, pressed, watched, sizeOf } from "./confirmations";
import { newProject, start } from "./v5";
import { showInspector } from "./workspace";
test.use({ actionTimeout: 10_000, contextOptions: { reducedMotion: "no-preference" } });
const note = (info: { project: { name: string } }, o: Record<string, unknown>) => { if (process.env.CSA_OBS) appendFileSync(process.env.CSA_OBS, JSON.stringify({ project: info.project.name, ...o }) + "\n"); };
const WITHDRAW = id("withdraw");
const FINAL = {
  id: "notification-settings",
  version: 1,
  status: "approved",
  name: "Notification settings",
  summary: "Choose how often to hear from us.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
};
/** A project's composition, approved here by a person on this device; its inspector at Checks, where its approval is. */
async function projectApproval(page: Page, size: string) {
  await page.setViewportSize(sizeOf(size));
  await start(page);
  const id = await newProject(page, `IS-RL-1 ${size}`, "shadcn");
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [`composer.experimental.workspace.project.${id}.versions`, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [FINAL], retired: [] } })]);
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId(`gallery-open-${FINAL.id}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  await showInspector(page);
  await page.getByTestId("tab-checks").click();
  await page.getByTestId("approve-protocol").click();
  await page.getByTestId("approve-confirm-button").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
  await expect(page.locator(WITHDRAW)).toBeVisible();
}


async function projectWithdrawn(page: Page, size: string) {
  await projectApproval(page, size);
  await page.locator(id("withdraw")).click();
  await page.locator(id("withdraw-confirm-button")).click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
}
for (const size of ["280x620", "300x580", "320x568"])
  for (const how of ["tap", "mouse"] as const)
    test(`P9 ${size} ${how} project (CFR-1, CFR-3; CSA-AC1, AC3): Restore approval… on the canvas, pressed on and on at one place, restores nothing, and the open question stays where it is`, async ({ page }, info) => {
      test.setTimeout(180_000);
      const own = { ...CONTROLS["Restore approval…"]! };
      await projectWithdrawn(page, size);
      const cdp = await page.context().newCDPSession(page);
      const canvas = id("refusal-restore");
      const [W, H] = size.split("x").map(Number) as [number, number];
      const before = JSON.stringify(await own.items(page));
      await watched(page);
      const wrong: unknown[] = [];
      let [tried, least, k] = [0, Infinity, 0];
      pressing: for (const wider of [0, 1]) {
        await page.evaluate((n) => {
          const e = document.getElementById("wider") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "wider" }));
          e.textContent = `body * { letter-spacing: ${n}px !important; }`;
        }, wider);
        // At the foot of what is seen, where the question opens above the control; and higher, where it opens under it.
        for (const down of [1, 0.7])
          for (const [edge, out] of [["", 0], ["left", -1], ["right", -1], ["top", -1], ["bottom", -1], ...(how === "tap" ? [["left", 10], ["right", 10], ["top", 10], ["left", 15], ["right", 15], ["bottom", 15]] : [["left", -6], ["right", -6]])] as Array<[string, number]>) {
            await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
            await expect(page.getByTestId("inspector")).toBeHidden();
            await expect(page.getByTestId("toggle-inspector")).toBeFocused();
            await brought(page, canvas, down);
            const p = (await boxOf(page, canvas))!;
            const x = edge === "left" ? p.left - out : edge === "right" ? p.right + out : (p.left + p.right) / 2;
            const y = edge === "top" ? p.top - out : edge === "bottom" ? p.bottom + out : (p.top + p.bottom) / 2;
            const inside = x > 0 && y > 0 && x < W && y < H;
            await hits(page);
            if (inside) await pressed(page, cdp, how, x, y, 1, 0, 0, 12 + 4 * (k % 2));
            await frames(page, 3);
            // Outside the window, or so near another control that the tap was that one's: nothing was asked.
            if (!(await asked(page, own))) {
              await showInspector(page);
              continue;
            }
            const [first, safe] = [(await boxOf(page, own.acting))!, (await boxOf(page, own.safe))!];
            const clear = Math.max(first.left - p.right, p.left - first.right, first.top - p.bottom, p.top - first.bottom);
            least = Math.min(least, clear);
            const [n, gap] = [k % 2 ? 3 : 6, [70, 0, 140, 25, 250][k % 5]!];
            k++;
            await page.waitForTimeout(gap);
            await pressed(page, cdp, how, x, y, n - 1, gap, 0, 12 + 4 * (k % 2));
            await frames(page, 5);
            tried++;
            const reached = await hits(page);
            const last = await boxOf(page, own.acting);
            const changed = reached.some((h) => own.acting.includes(`"${h}"`)) || JSON.stringify(await own.items(page)) !== before;
            // The question may close only by its own safe choice, if that is where the presses fell from the first.
            const over = Math.max(safe.left - x, x - safe.right, safe.top - y, y - safe.bottom) <= REACH;
            const moved = last ? Math.abs(last.top - first.top) > 0.5 || Math.abs(last.left - first.left) > 0.5 : !over;
            if (changed || moved || clear < CLEAR - 0.01) wrong.push({ wider, down, edge, out, n, gap, clear, changed, moved: last ? last.top - first.top : "gone", reached });
            if (changed) break pressing;
            await cancel(page, own);
          }
      }
      note(info, { q: "Q9", size, how, tried, least, wrong });
      expect(wrong).toEqual([]);
      expect(tried, "the places it was pressed at").toBeGreaterThan(20);
      // Meant, it is cancelled and restored at once, from the same place.
      await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
      await expect(page.getByTestId("toggle-inspector")).toBeFocused();
      const meant = async (q: string) => {
        const b = (await boxOf(page, q))!;
        await pressed(page, cdp, how, (b.left + b.right) / 2, (b.top + b.bottom) / 2, 1, 0, 0);
      };
      for (const answer of [own.safe, own.acting]) {
        if (answer === own.acting) {
          await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
          await expect(page.getByTestId("toggle-inspector")).toBeFocused();
        }
        await brought(page, canvas, 1);
        await meant(canvas);
        await expect(page.locator(own.acting)).toBeVisible();
        await frames(page, 3);
        await page.locator(answer).evaluate((e) => e.scrollIntoView({ block: "nearest", behavior: "instant" }));
        await meant(answer);
        await expect(page.locator(own.acting)).toHaveCount(0, { timeout: 30_000 });
        if (answer === own.safe) expect(JSON.stringify(await own.items(page)), "cancelled, nothing is changed").toBe(before);
      }
      await expect(page.getByTestId("version-status"), "meant, it restores").not.toHaveAttribute("data-standing", "withdrawn", { timeout: 30_000 });
    });
