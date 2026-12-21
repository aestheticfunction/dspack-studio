/**
 * Interaction-readiness corrections review: the pointer probe. Not part of any suite: copy to e2e/ of a worktree, with
 * zz-review.playwright.config.ts at its root (REVIEW_EXTRA=zz-review-tr-pointer.spec.ts REVIEW_ONLY=none).
 *
 * zz-review-tr.spec.ts (parts M1, M2) first showed that a control pressed with the mouse can lose its click when the
 * inspector's clearance (sticky-clearance.ts) scrolls the panel a frame after focus arrives. This file repeats that
 * observation in a form that can be relied on: each case REVIEW_N times (3 unless set), the two timings without any
 * call between the press and the release other than the wait itself, a control case in which nothing should move, and
 * the confirmations of the wide layouts. It only observes; REVIEW_OBS receives one JSON line a test.
 *
 *   INV  Which controls of the inspector's Design tab (new-field form open) have guidance below them
 *        (aria-describedby), and of what kind: the ones the I4-D2 step moves when their guidance is under the bar.
 *   MP   With sheet-next at the foot (390x844, 768x1024, 844x390): a checkbox and a button, each
 *          c  wholly shown, 40 px clear of the bar, pressed at its centre (control: nothing should move);
 *          a  wholly shown, 9 px clear of the bar, its guidance under the bar, pressed at its centre (I4-D2's step);
 *          b  14 px of it above the bar, pressed 3 px above the bar, and 3 px below its own top (TR1-D1's step);
 *        with the mouse held (button down, three frames and 80 ms, button up: an ordinary click lasts 80 to 150 ms),
 *        and quick (down, up at once). The checkbox's own state is read: was it toggled?
 *   MT   The same cases tapped (touch).
 *   MC   A wide layout (1440x900, 1024x768) with withdraw-confirm open in the Sample: a control of the panel placed
 *        14 px above the confirmation at the foot, pressed 3 px above it, held. The click is recorded and swallowed
 *        before the application sees it (so the Sample is not changed).
 *
 * Every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { openSample, showInspector } from "./workspace";

const N = Math.max(1, Number(process.env.REVIEW_N ?? 3));
const PART = process.env.REVIEW_PART ?? "";
const want = (part: string) => !PART || PART.split(",").includes(part);
const note = (o: Record<string, unknown>) => {
  if (process.env.REVIEW_OBS) appendFileSync(process.env.REVIEW_OBS, JSON.stringify(o) + "\n");
};
const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 12_000 });
const r2 = (n: number) => Math.round(n * 100) / 100;

const frames = async (page: Page, n = 3) => {
  await page.evaluate((k) => new Promise<void>((done) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done());
    step(k);
  }), n);
  await page.waitForTimeout(40);
};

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
async function newFieldForm(page: Page) {
  const add = page.getByTestId("add-data-field");
  await add.scrollIntoViewIfNeeded();
  await add.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("new-field-name")).toBeFocused();
  await page.keyboard.type("Subtitle");
}
const SIZES: Record<string, { width: number; height: number }> = {
  "390x844": { width: 390, height: 844 },
  "768x1024": { width: 768, height: 1024 },
  "844x390": { width: 844, height: 390 },
  "1024x768": { width: 1024, height: 768 },
  "1440x900": { width: 1440, height: 900 },
};

/** Every click is logged with the control it was delivered to; with `swallow`, it is also stopped before the application sees it. */
const logClicks = (page: Page, swallow: boolean) =>
  page.evaluate((swallow) => {
    const w = window as unknown as { __rvClicks: string[] };
    w.__rvClicks = [];
    document.addEventListener(
      "click",
      (e) => {
        const t = e.target as HTMLElement;
        w.__rvClicks.push(t.getAttribute?.("data-rv") ?? t.getAttribute?.("data-testid") ?? t.tagName);
        if (swallow) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
  }, swallow);

type Placed = { top: number; bottom: number; x: number; height: number; barTop: number; barAtFoot: boolean; guidanceBottom: number | null; checked: boolean | null; scrollTop: number; hit: boolean };

/**
 * Scroll the inspector so that the control marked `sel` has `visible` px above the bar's top (or, `visible` null, is
 * wholly above it with `clear` px between). Focus is nowhere and the pointer is away while this is done.
 */
async function place(page: Page, sel: string, visible: number | null, clear: number, yOffsetFromBar: number | null): Promise<Placed> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.move(2, 2);
  const g = await page.getByTestId("inspector").evaluate(
    (p, { sel, visible, clear, yOffsetFromBar }) => {
      const el = p.querySelector<HTMLElement>(sel)!;
      const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0)!;
      for (let i = 0; i < 4; i++) {
        const r = el.getBoundingClientRect();
        const top = bar.getBoundingClientRect().top;
        p.scrollTop += r.top - (visible === null ? top - clear - r.height : top - visible);
      }
      const r = el.getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      const foot = p.getBoundingClientRect().top + p.clientTop + p.clientHeight;
      const g = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((h) => document.getElementById(h)).filter((h) => !!h && h.getClientRects().length > 0).map((h) => h!.getBoundingClientRect().bottom);
      const x = r.left + r.width / 2;
      const y = yOffsetFromBar === null ? (r.top + r.bottom) / 2 : b.top - yOffsetFromBar;
      const hit = document.elementFromPoint(x, y);
      return { top: r.top, bottom: r.bottom, x, height: r.height, barTop: b.top, barAtFoot: Math.abs(foot - b.bottom) < 1, guidanceBottom: g.length ? Math.max(...g) : null, checked: el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : null, scrollTop: p.scrollTop, hit: !!hit && (hit === el || el.contains(hit)) };
    },
    { sel, visible, clear, yOffsetFromBar },
  );
  await frames(page, 2);
  return g;
}
const after = (page: Page, sel: string) =>
  page.getByTestId("inspector").evaluate((p, sel) => {
    const el = p.querySelector<HTMLElement>(sel);
    const clicks = (window as unknown as { __rvClicks: string[] }).__rvClicks.splice(0);
    return { clicks, gone: !el, checked: el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : null, focused: !!el && document.activeElement === el, scrollTop: p.scrollTop, top: el ? el.getBoundingClientRect().top : null };
  }, sel);

async function pressAt(page: Page, x: number, y: number, how: "held" | "quick" | "tap") {
  if (how === "tap") {
    await page.touchscreen.tap(x, y);
    return;
  }
  await page.mouse.move(x, y);
  await page.mouse.down();
  if (how === "held") {
    await frames(page, 3);
    await page.waitForTimeout(40);
  }
  await page.mouse.up();
}

type Row = { target: string; kind: string; case: string; how: string; n: number; placed: number; delivered: number; toggled: number | null; panelMoved: number[]; deliveredTo: Record<string, number>; note?: string };

async function cases(page: Page, hows: Array<"held" | "quick" | "tap">) {
  const rows: Row[] = [];
  const targets = [
    { sel: '[data-testid="new-field-required"]', id: "new-field-required", kind: "checkbox, with a hint below it" },
    { sel: '[data-testid="new-field-cancel"]', id: "new-field-cancel", kind: "button, no guidance" },
  ];
  const plans: Array<{ name: string; visible: number | null; clear: number; y: number | null | "top"; onlyGuided?: boolean }> = [
    { name: "c: wholly shown, well clear of the bar; pressed at its centre (control)", visible: null, clear: 90, y: null },
    { name: "a: wholly shown, 9 px clear, its guidance under the bar; pressed at its centre", visible: null, clear: 9, y: null, onlyGuided: true },
    { name: "b: 14 px of it above the bar; pressed 3 px above the bar", visible: 14, clear: 0, y: 3 },
    { name: "b: 14 px of it above the bar; pressed 3 px below its top", visible: 14, clear: 0, y: "top" },
  ];
  for (const t of targets)
    for (const plan of plans)
      for (const how of hows) {
        const row: Row = { target: t.id, kind: t.kind, case: plan.name, how, n: N, placed: 0, delivered: 0, toggled: t.id === "new-field-required" ? 0 : null, panelMoved: [], deliveredTo: {} };
        for (let i = 0; i < N; i++) {
          if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
          const g = await place(page, t.sel, plan.visible, plan.clear, plan.y === "top" ? null : plan.y);
          const y = plan.y === null ? (g.top + g.bottom) / 2 : plan.y === "top" ? g.top + 3 : g.barTop - plan.y;
          if (plan.onlyGuided && !(g.guidanceBottom !== null && g.guidanceBottom > g.barTop)) {
            row.note = g.guidanceBottom === null ? "no guidance: not a case" : "its guidance is not under the bar here: not a case";
            continue;
          }
          row.placed += 1;
          await after(page, t.sel); // clears the log
          await pressAt(page, g.x, y, how);
          await frames(page, 4);
          const a = await after(page, t.sel);
          const to = a.clicks[0] ?? "(no click)";
          row.deliveredTo[to] = (row.deliveredTo[to] ?? 0) + 1;
          if (a.clicks.includes(t.id)) row.delivered += 1;
          if (row.toggled !== null && !a.gone && g.checked !== a.checked) row.toggled += 1;
          row.panelMoved.push(r2(a.scrollTop - g.scrollTop));
        }
        rows.push(row);
      }
  return rows;
}

test.describe("corrections review, pointer", () => {
  test("INV: the Design tab's controls that have guidance below them", async ({ page }, info) => {
    test.skip(!want("INV"));
    await page.setViewportSize(SIZES["390x844"]!);
    await converted(page, "TR inventory");
    await newFieldForm(page);
    const inv = await page.getByTestId("inspector").evaluate((p) => {
      const out: Array<{ id: string; tag: string; type: string; guidance: string; below: boolean }> = [];
      for (const el of Array.from(p.querySelectorAll<HTMLElement>("button, input, select, textarea, summary, a[href], [tabindex]:not([tabindex='-1'])"))) {
        if (el.getClientRects().length === 0) continue;
        const hs = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((h) => document.getElementById(h)).filter((h): h is HTMLElement => !!h && p.contains(h) && h.getClientRects().length > 0);
        if (!hs.length) continue;
        out.push({ id: el.getAttribute("data-testid") ?? el.tagName, tag: el.tagName, type: (el as HTMLInputElement).type ?? "", guidance: hs.map((h) => (h.textContent ?? "").trim().slice(0, 50)).join(" | "), below: hs.some((h) => h.getBoundingClientRect().top >= el.getBoundingClientRect().top) });
      }
      const all = p.querySelectorAll("button, input, select, textarea, summary, a[href], [tabindex]:not([tabindex='-1'])").length;
      return { all, out };
    });
    note({ p: "INV", v: versionOf(info), controls: inv.all, withGuidance: inv.out });
  });

  for (const size of ["390x844", "768x1024", "844x390"]) {
    test(`MP ${size}: a checkbox and a button pressed with the mouse, held and quick, in four placements`, async ({ page }, info) => {
      test.skip(!want("MP"));
      test.setTimeout(900_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `TR pointer ${size}`);
      await newFieldForm(page);
      await logClicks(page, false);
      note({ p: "MP", size, v: versionOf(info), n: N, rows: await cases(page, ["held", "quick"]) });
    });
  }

  for (const size of ["1440x900", "1024x768"]) {
    test(`MC ${size}: with withdraw-confirm open, a control 14 px above the confirmation at the foot, pressed 3 px above it, held`, async ({ page }, info) => {
      test.skip(!want("MC"));
      test.setTimeout(600_000);
      await page.setViewportSize(SIZES[size]!);
      await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
      await page.addInitScript(() => {
        if (!localStorage.getItem("composer.experimental.workspace.onboarding"))
          localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } }));
      });
      await page.goto("/");
      await openSample(page);
      await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
      await showInspector(page);
      await page.getByTestId("tab-publish").click();
      await page.getByTestId("withdraw").click();
      await expect(page.getByTestId("withdraw-confirm")).toBeVisible();
      await logClicks(page, true);
      // The panel's buttons, checkboxes and summaries outside the confirmation and the tabs, each given a mark.
      const marked = await page.getByTestId("inspector").evaluate((p) => {
        const out: Array<{ rv: string; label: string }> = [];
        let k = 0;
        for (const el of Array.from(p.querySelectorAll<HTMLElement>("button, input[type='checkbox'], summary"))) {
          if (el.getClientRects().length === 0 || (el as HTMLButtonElement).disabled || el.closest(".cl-bar") || el.closest(".cl-tabs")) continue;
          const rv = `rv-${k++}`;
          el.setAttribute("data-rv", rv);
          out.push({ rv, label: `${el.tagName.toLowerCase()} ${el.getAttribute("data-testid") ?? (el.textContent ?? "").trim().slice(0, 30)}` });
        }
        return out;
      });
      const rows: Array<Record<string, unknown>> = [];
      for (const m of marked) {
        const sel = `[data-rv="${m.rv}"]`;
        const row = { target: m.label, n: N, placed: 0, delivered: 0, panelMoved: [] as number[], deliveredTo: {} as Record<string, number>, why: "" };
        for (let i = 0; i < N; i++) {
          const g = await place(page, sel, 14, 0, 3);
          // A case only if the placement took: 14 px of the control above the confirmation, the confirmation at the foot, and the control hit where it is pressed.
          if (!(Math.abs(g.barTop - g.top - 14) < 1 && g.barAtFoot && g.hit)) {
            row.why = `not placed: ${r2(g.barTop - g.top)} px above the confirmation, confirmation at the foot ${g.barAtFoot}, hit ${g.hit}`;
            continue;
          }
          row.placed += 1;
          await after(page, sel);
          await pressAt(page, g.x, g.barTop - 3, "held");
          await frames(page, 4);
          const a = await after(page, sel);
          const to = a.clicks[0] ?? "(no click)";
          row.deliveredTo[to] = (row.deliveredTo[to] ?? 0) + 1;
          if (a.clicks.includes(m.rv)) row.delivered += 1;
          row.panelMoved.push(r2(a.scrollTop - g.scrollTop));
        }
        rows.push(row);
      }
      note({ p: "MC", size, v: versionOf(info), n: N, confirmStillOpen: await page.getByTestId("withdraw-confirm").isVisible(), rows });
    });
  }
});

test.describe("corrections review, pointer: touch", () => {
  test.use({ hasTouch: true });
  test("MT 390x844: the same cases tapped", async ({ page }, info) => {
    test.skip(!want("MT"));
    test.setTimeout(600_000);
    await page.setViewportSize(SIZES["390x844"]!);
    await converted(page, "TR touch");
    await newFieldForm(page);
    await logClicks(page, false);
    note({ p: "MT", size: "390x844", v: versionOf(info), n: N, rows: await cases(page, ["tap"]) });
  });
});
