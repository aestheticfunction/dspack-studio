/**
 * Second targeted revisions (INTERACTION-READINESS.md section 24, TR3-AC7): the interaction matrix. Not part of any
 * suite: copied into e2e/ for the runs recorded and removed after; run through tools/wrapper.config.ts with
 * EXTRA=zz-ir-matrix.spec.ts ONLY=none. It only observes; IR_OBS receives one JSON line a test, one row a case.
 *
 * Inputs: keyboard (Tab from the control before; Shift+Tab from the control after; then Space, Enter or typing as the
 * control takes), mouse (held as a click is: down, three frames and 80 ms, up; quick: down, up; a double click: down,
 * 60 ms, up, 100 ms, down with a click count of 2, 60 ms, up; press and drag off: down, moved 40 px down in four steps,
 * up) and emulated touch (a tap). Controls of the Design tab's new-field form and the composition: the "Always supplied"
 * checkbox's box and its label, Cancel, the example value field, the kind select, and Summary. Placements, by the
 * control's box against sheet-next: clear (90 px above it); above (wholly above, 9 px clear, its guidance under the
 * bar, where it has guidance); partly (14 px of it above the bar; Summary 20 px). The press lands 3 px above the bar
 * (Summary 8 px), or at the box's centre when the box is wholly above it. What a row types is unique to the row. Every
 * value is synthetic.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { showInspector } from "./workspace";

const note = (o: Record<string, unknown>) => {
  if (process.env.IR_OBS) appendFileSync(process.env.IR_OBS, JSON.stringify(o) + "\n");
};
const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
const BUILD = process.env.IR_BUILD ?? "unnamed";
const SIZES_WANTED = (process.env.IR_SIZES ?? "390x844,768x1024,844x390").split(",");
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
}
async function newFieldForm(page: Page) {
  const add = page.getByTestId("add-data-field");
  await add.scrollIntoViewIfNeeded();
  await add.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("new-field-name")).toBeFocused();
  await page.keyboard.type("Subtitle");
}
const SIZES: Record<string, { width: number; height: number }> = { "390x844": { width: 390, height: 844 }, "768x1024": { width: 768, height: 1024 }, "844x390": { width: 844, height: 390 } };

type Target = { name: string; id: string; press: "box" | "label"; kind: "checkbox" | "button" | "text" | "select" };
const TARGETS: Target[] = [
  { name: "checkbox box", id: "new-field-required", press: "box", kind: "checkbox" },
  { name: "checkbox label", id: "new-field-required", press: "label", kind: "checkbox" },
  { name: "Cancel", id: "new-field-cancel", press: "box", kind: "button" },
  { name: "example value field", id: "new-field-example", press: "box", kind: "text" },
  { name: "kind select", id: "new-field-kind", press: "box", kind: "select" },
  { name: "Summary", id: "edit-summary", press: "box", kind: "text" },
];
const PLACEMENTS = ["clear", "above", "partly"] as const;
type Input = "tab" | "shift-tab" | "held" | "quick" | "double" | "drag-off" | "tap";

const logClicks = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __irClicks: string[]; __irLogged?: boolean };
    w.__irClicks = [];
    if (w.__irLogged) return;
    w.__irLogged = true;
    document.addEventListener("click", (e) => {
      const t = e.target as HTMLElement;
      w.__irClicks.push(t.getAttribute?.("data-testid") ?? (t.tagName === "LABEL" ? "label:" + (t as HTMLLabelElement).htmlFor : t.tagName));
    }, true);
  });

/** Place the target by its control's box; null if the placement does not apply. */
async function place(page: Page, t: Target, placement: (typeof PLACEMENTS)[number]) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.move(2, 2);
  return page.getByTestId("inspector").evaluate(
    (p, { id, press, placement }) => {
      const el = p.querySelector<HTMLElement>(`[data-testid="${id}"]`);
      const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0);
      if (!el || !bar) return { ok: false as const, why: !el ? "no control" : "no bar" };
      const visible = id === "edit-summary" ? 20 : 14;
      for (let i = 0; i < 4; i++) {
        const r = el.getBoundingClientRect();
        const top = bar.getBoundingClientRect().top;
        p.scrollTop += r.top - (placement === "partly" ? top - visible : top - (placement === "clear" ? 90 : 9) - r.height);
      }
      const r = el.getBoundingClientRect();
      const barTop = bar.getBoundingClientRect().top;
      const hints = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((h) => document.getElementById(h)).filter((h): h is HTMLElement => !!h && h.getClientRects().length > 0 && h.getBoundingClientRect().top >= r.top).map((h) => h.getBoundingClientRect().bottom);
      const hint = hints.length ? Math.max(...hints) : null;
      if (placement === "above" && !(hint !== null && hint > barTop + 0.5)) return { ok: false as const, why: hint === null ? "no guidance below it" : "its guidance is not under the bar here" };
      const label = press === "label" ? p.querySelector<HTMLElement>(`label[for="${el.id}"]`) : null;
      const target = label ?? el;
      const tr = target.getBoundingClientRect();
      const x = tr.left + Math.min(tr.width / 2, 40);
      const y = placement === "partly" ? barTop - (id === "edit-summary" ? 8 : 3) : (tr.top + tr.bottom) / 2;
      const hit = document.elementFromPoint(x, y);
      const tabbable = [...p.querySelectorAll<HTMLElement>("button, input, select, textarea, summary, a[href], [tabindex]")].filter((e) => e.tabIndex >= 0 && e.getClientRects().length > 0 && !(e as HTMLButtonElement).disabled);
      const k = tabbable.indexOf(el);
      const mark = (e: HTMLElement | undefined, m: string) => e && e.setAttribute("data-ir-m", m);
      p.querySelectorAll("[data-ir-m]").forEach((e) => e.removeAttribute("data-ir-m"));
      mark(tabbable[k - 1], "prev");
      mark(tabbable[k + 1], "next");
      return { ok: true as const, x, y, top: r.top, bottom: r.bottom, barTop, hint, scrollTop: p.scrollTop, hitsIt: !!hit && (hit === target || target.contains(hit)), checked: el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : null, value: el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : null };
    },
    { id: t.id, press: t.press, placement },
  );
}
const state = (page: Page, id: string) =>
  page.getByTestId("inspector").evaluate((p, id) => {
    const el = p.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0) ?? null;
    const clicks = (window as unknown as { __irClicks: string[] }).__irClicks.splice(0);
    if (!el) return { gone: true, clicks, scrollTop: p.scrollTop } as const;
    const r = el.getBoundingClientRect();
    const hints = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((h) => document.getElementById(h)).filter((h): h is HTMLElement => !!h && h.getClientRects().length > 0 && h.getBoundingClientRect().top >= r.top).map((h) => h.getBoundingClientRect().bottom);
    const sel = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? (el.selectionEnd ?? 0) - (el.selectionStart ?? 0) : null;
    let open: boolean | null = null;
    try { open = el instanceof HTMLSelectElement ? el.matches(":open") : null; } catch { open = null; }
    return { gone: false, clicks, scrollTop: p.scrollTop, focused: document.activeElement === el, active: document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? "", top: r.top, bottom: r.bottom, barTop: bar ? bar.getBoundingClientRect().top : null, hint: hints.length ? Math.max(...hints) : null, checked: el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : null, value: el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : null, selection: sel, open } as const;
  }, id);

/** Typed into a text control in a row: unique to the row, so that what a row types is told from what one before it typed. */
let token = "";
async function act(page: Page, input: Input, x: number, y: number, t: Target) {
  const panel = page.getByTestId("inspector");
  if (input === "tab" || input === "shift-tab") {
    const from = panel.locator(`[data-ir-m="${input === "tab" ? "prev" : "next"}"]`);
    if ((await from.count()) === 0) return "no neighbour";
    await from.evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
    await frames(page, 2);
    await page.keyboard.press(input === "tab" ? "Tab" : "Shift+Tab");
    await frames(page, 4);
    if (t.kind === "checkbox") await page.keyboard.press("Space");
    else if (t.kind === "button") await page.keyboard.press("Enter");
    else if (t.kind === "text") await page.keyboard.type(token);
    return "";
  }
  if (input === "tap") {
    await page.touchscreen.tap(x, y);
    if (t.kind === "text") await page.keyboard.type(token);
    return "";
  }
  await page.mouse.move(x, y);
  if (input === "held") {
    await page.mouse.down();
    await frames(page, 3);
    await page.waitForTimeout(40);
    await page.mouse.up();
  } else if (input === "quick") {
    await page.mouse.down();
    await page.mouse.up();
  } else if (input === "double") {
    await page.mouse.down();
    await page.waitForTimeout(60);
    await page.mouse.up();
    await page.waitForTimeout(100);
    await page.mouse.down({ clickCount: 2 });
    await page.waitForTimeout(60);
    await page.mouse.up({ clickCount: 2 });
  } else if (input === "drag-off") {
    await page.mouse.down();
    await page.mouse.move(x, y + 40, { steps: 4 });
    await page.mouse.up();
  }
  if (t.kind === "text" && input !== "drag-off") await page.keyboard.type(token);
  return "";
}

async function matrix(page: Page, inputs: Input[]) {
  const rows: Array<Record<string, unknown>> = [];
  for (const t of TARGETS)
    for (const placement of PLACEMENTS)
      for (const input of inputs) {
        if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
        if (t.press === "label" && (input === "tab" || input === "shift-tab")) continue;
        token = `q${rows.length}z`;
        let g = await place(page, t, placement);
        if (!g.ok && g.why === "no bar") {
          // Not expected: recorded, the inspector shown again, and the row placed once more.
          rows.push({ target: t.name, placement, input, applies: false, why: "no bar (inspector shown again)" });
          await showInspector(page);
          if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
          g = await place(page, t, placement);
        }
        if (!g.ok) {
          rows.push({ target: t.name, placement, input, applies: false, why: g.why });
          continue;
        }
        await frames(page, 2);
        await state(page, t.id); // clears the click log
        const why = await act(page, input, g.x, g.y, t);
        await frames(page, 4);
        const a = await state(page, t.id);
        if (t.kind === "select") {
          // Its list closed (Escape only while it is open: an Escape elsewhere is the workspace's own), focus taken off it.
          if (!a.gone && a.open) await page.keyboard.press("Escape");
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          await frames(page, 2);
        }
        const row: Record<string, unknown> = {
          target: t.name, placement, input, applies: why === "", why: why || undefined, hitsIt: g.hitsIt,
          clicks: a.clicks, delivered: a.clicks.includes(t.id),
          moved: r2(a.scrollTop - g.scrollTop),
        };
        if (a.gone) row.acted = t.kind === "button";
        else {
          row.focused = a.focused;
          row.active = a.active;
          if (t.kind === "checkbox") row.changed = a.checked !== g.checked;
          if (t.kind === "text") {
            // Where the caret was put (a click puts it where it lands), not only at the end.
            row.typed = (a.value ?? "").includes(token);
            row.selection = a.selection;
          }
          if (t.kind === "select") row.open = a.open;
          if (t.kind === "button") row.acted = false;
          if (a.barTop !== null) {
            row.clearAfter = a.bottom <= a.barTop + 0.5;
            row.hintShownAfter = a.hint === null ? null : a.hint <= a.barTop + 0.5;
            row.after = { top: r2(a.top), bottom: r2(a.bottom), hint: a.hint === null ? null : r2(a.hint), barTop: r2(a.barTop) };
          }
        }
        rows.push(row);
      }
  return rows;
}

test.describe("interaction matrix", () => {
  for (const size of Object.keys(SIZES).filter((s) => SIZES_WANTED.includes(s))) {
    test(`MX ${size}: keyboard and mouse`, async ({ page }, info) => {
      test.setTimeout(1_200_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `Matrix ${size}`);
      await newFieldForm(page);
      await logClicks(page);
      note({ p: "MX", build: BUILD, size, v: versionOf(info), rows: await matrix(page, ["tab", "shift-tab", "held", "quick", "double", "drag-off"]) });
    });
  }
  test.describe("touch", () => {
    test.use({ hasTouch: true });
    for (const size of Object.keys(SIZES).filter((s) => SIZES_WANTED.includes(s))) {
      test(`MT ${size}: emulated touch`, async ({ page }, info) => {
        test.setTimeout(900_000);
        await page.setViewportSize(SIZES[size]!);
        await converted(page, `Matrix touch ${size}`);
        await newFieldForm(page);
        await logClicks(page);
        // The order in which a tap's events arrive, once, on the checkbox clear of the bar.
        const order = await page.evaluate(() => {
          const w = window as unknown as { __irOrder: string[] };
          w.__irOrder = [];
          for (const type of ["pointerdown", "pointerup", "touchstart", "touchend", "mousedown", "focusin", "mouseup", "click"]) document.addEventListener(type, (e) => w.__irOrder.push(`${type}:${(e.target as HTMLElement).getAttribute?.("data-testid") ?? (e.target as HTMLElement).tagName}`), true);
          return true;
        });
        const g = await place(page, TARGETS[0]!, "clear");
        if (g.ok) await page.touchscreen.tap(g.x, g.y);
        await frames(page, 3);
        const seenOrder = await page.evaluate(() => (window as unknown as { __irOrder: string[] }).__irOrder.splice(0));
        note({ p: "MT", build: BUILD, size, v: versionOf(info), tapOrder: order ? seenOrder : [], rows: await matrix(page, ["tap"]) });
      });
    }
  });
});
