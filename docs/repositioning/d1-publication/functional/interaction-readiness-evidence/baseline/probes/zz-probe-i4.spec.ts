/**
 * Exploration only, never committed: where keyboard focus lands relative to the inspector's sticky bars, at phone,
 * tablet and desktop widths, before anything is changed. Writes JSON lines to PROBE_OBS.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { showInspector } from "./workspace";

const OBS = process.env.PROBE_OBS ?? "/tmp/claude-0/s/888723837667/scratchpad/logs/probe-i4.jsonl";
const note = (o: Record<string, unknown>) => appendFileSync(OBS, JSON.stringify(o) + "\n");
const SIGNUP = () => screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx");

async function converted(page: Page, name: string) {
  await start(page);
  const id = await newProject(page, name, "astryx");
  await seed(page, id, { screens: [SIGNUP()] });
  if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId("bw-screen-ex.kept-signup").click();
  if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
  await expect(page.getByTestId("data-fields")).toBeVisible();
  return id;
}

const where = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const panel = document.querySelector<HTMLElement>('[data-testid="inspector"]');
    if (!el || !panel || !panel.contains(el) || el === panel) return null;
    const bars = [...panel.querySelectorAll<HTMLElement>(".cl-bar")].filter((b) => getComputedStyle(b).position === "sticky" && b.getClientRects().length);
    const box = (e: Element) => {
      const r = e.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) };
    };
    const pts = (t: Element) => {
      const r = t.getBoundingClientRect();
      const out: string[] = [];
      for (const fy of [0.1, 0.5, 0.9])
        for (const fx of [0.1, 0.5, 0.9]) {
          const x = r.left + r.width * fx;
          const y = r.top + r.height * fy;
          if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) {
            out.push("off");
            continue;
          }
          const hit = document.elementFromPoint(x, y);
          out.push(!hit ? "none" : t === hit || t.contains(hit) ? "self" : bars.some((b) => b.contains(hit)) ? "bar" : "other:" + (hit.getAttribute("data-testid") ?? hit.className?.toString().split(" ")[0] ?? hit.tagName));
        }
      return out;
    };
    const hints = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)).filter((h): h is HTMLElement => !!h);
    const pr = panel.getBoundingClientRect();
    return {
      id: el.getAttribute("data-testid") ?? el.tagName + (el.textContent ? ":" + el.textContent.trim().slice(0, 24) : ""),
      box: box(el),
      points: pts(el),
      bars: bars.map((b) => ({ id: b.getAttribute("data-testid"), ...box(b) })),
      hints: hints.map((h) => ({ id: h.id.slice(-14), box: box(h), points: pts(h) })),
      panel: { top: Math.round(pr.top), bottom: Math.round(pr.bottom), scrollTop: panel.scrollTop, scrollPaddingBottom: getComputedStyle(panel).scrollPaddingBottom },
      viewport: innerHeight,
    };
  });

for (const [w, h] of [[390, 844], [360, 800], [768, 1024], [1024, 768], [1440, 900]] as const) {
  test(`I4 probe ${w}x${h}`, async ({ page }, info) => {
    test.skip((info.project.metadata as { a2uiVersion?: string }).a2uiVersion === "1.0", "0.9.1 only");
    test.setTimeout(300_000);
    await page.setViewportSize({ width: w, height: h });
    await converted(page, `I4 ${w}`);
    await page.getByTestId("add-data-field").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("new-field-name")).toBeFocused();
    await page.keyboard.type("Subtitle");
    if (process.env.PROBE_FIX)
      await page.evaluate(() => {
        const panel = document.querySelector<HTMLElement>('[data-testid="inspector"]')!;
        const set = () => {
          const bar = [...panel.querySelectorAll<HTMLElement>(".cl-bar")].find((b) => getComputedStyle(b).position === "sticky");
          panel.style.scrollPaddingBottom = bar ? `${Math.ceil(bar.getBoundingClientRect().height) + 8}px` : "";
        };
        set();
        new ResizeObserver(set).observe(panel);
      });
    const seen = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press("Tab");
      await page.waitForTimeout(60);
      const s = await where(page);
      if (!s) break;
      seen.push(s);
    }
    note({ w, h, dir: "forward", stops: seen });
    const back = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press("Shift+Tab");
      await page.waitForTimeout(60);
      const s = await where(page);
      if (!s) break;
      back.push(s);
    }
    note({ w, h, dir: "backward", stops: back });
  });
}
