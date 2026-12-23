/**
 * Interaction-readiness second corrections review: what follows a press near the sticky bar (IR-RL-9). Not part of any
 * suite: copy to e2e/ of a worktree, with zz-review.playwright.config.ts at its root
 * (REVIEW_EXTRA=zz-review-tr3.spec.ts REVIEW_ONLY=none). It only observes; REVIEW_OBS receives one JSON line a test.
 *
 * Since TR-3 the inspector's clearance (sticky-clearance.ts) makes no move while a pointer's press lasts; a move that is
 * due is made on the frame after the release. A second press at the same place then meets the panel as moved. This
 * file asks what that second press does.
 *
 *   S   The inventory. In each tab of the inspector (the new-field form open in the first), every control outside the
 *       bar and the tabs, placed against sheet-next (a: wholly above it with its guidance under it; b: 14 px, half of
 *       it, and all but 3 px of it above the bar), pressed once with the mouse, held as a click is, 3 px above the bar
 *       (a: at its centre), THE CLICK SWALLOWED before the application sees it, so that nothing is changed. Read:
 *       whether the panel moved while the button was down, how far it moved once it was up, and what then stands
 *       under the pointer, which is what a second press at the same place would land on: the same control, another
 *       control (which), a label (of which control), or nothing that acts. Selects are listed and not pressed (their
 *       list opens at the press). Unless REVIEW_PLAIN is set the composition is first made fuller (a second data
 *       field, two more states, two more examples), so that the lists have neighbouring rows.
 *   K   A select partly under the bar, pressed once: does the panel move while the button is down, and is it the module
 *       (a script's write of scrollTop) or the browser (a scroll with no write)? One select a test.
 *   W   The band. A control partly under the bar pressed 1 to 20 px above the bar's top, the click swallowed: from how
 *       near the bar does the pointer end over something other than the pressed control?
 *   D   Real repeated presses, nothing swallowed: a control pressed twice at the same place, the second press 100 ms
 *       (a double click), 400 ms and 1,000 ms after the first release; with the mouse (held) and, in a touch context,
 *       tapped. Read after each press: every click with the control it was delivered to, the checkbox's state, where
 *       focus is, whether the new-field form is still open, how far the panel moved.
 *   C, CT   The confirmations (mouse; taps). Remove (for each state, and for a data field) pressed once at every place it
 *       can stand against the bar; read as geometry whether the button that removes then stands anywhere the first press
 *       could have been made.
 *   CX, CXT The double press for real (mouse; taps) where C finds such a place, on a composition made for the one trial.
 *   R   Ordinary repeated use. After the first press and the move, the control is pressed again four times, each press
 *       aimed at its centre where it now stands. Read: whether each press is delivered, and whether the panel moves again.
 *   T   Text selection in Summary (a text area) and the example value (a text field), each clear of the bar, wholly
 *       above it with its hint under it, and partly under it: a double click on a word, a triple click, and a press
 *       dragged along the first line. Read: what is selected, in which control, and where focus is.
 *   TD  the dragged press alone, read at each stage (while down, at the end of the drag, at the release, afterwards).
 *   U   The press's bookkeeping. U1 (touch): after a pan of the panel with a finger, is a move that becomes due still
 *       made? U2: after a press on the panel's own scrollbar? U3: a key pressed while the button is down (TR3-D2).
 *       U4: a press with the secondary button.
 *
 * Every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { showInspector } from "./workspace";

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
async function newFieldForm(page: Page, name = "Subtitle") {
  const add = page.getByTestId("add-data-field");
  await add.scrollIntoViewIfNeeded();
  await add.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("new-field-name")).toBeFocused();
  await page.keyboard.type(name);
}
/**
 * A fuller composition, so that the inspector's lists have more than one row: a second data field, two more states and
 * two more examples. Each step is tried and what resulted is counted; the new-field form is left closed.
 */
async function fuller(page: Page) {
  const errors: string[] = [];
  const attempt = async (what: string, f: () => Promise<void>) => {
    try { await f(); } catch (e) { errors.push(`${what}: ${String(e).split("\n")[0]!.slice(0, 140)}`); }
  };
  await attempt("a second data field", async () => {
    await newFieldForm(page, "Caption");
    await page.getByTestId("new-field-example").fill("A caption", { timeout: 5000 });
    await page.getByTestId("new-field-add").click({ timeout: 5000 });
    await expect(page.getByTestId("new-field-name")).toHaveCount(0, { timeout: 10_000 });
  });
  for (const name of ["second", "third"])
    await attempt(`a state named ${name}`, async () => {
      const b = page.getByTestId("state-new");
      await b.scrollIntoViewIfNeeded();
      await b.click({ timeout: 5000 });
      await page.getByTestId("state-new-name").fill(name, { timeout: 5000 });
      await page.getByTestId("state-new-purpose").selectOption({ index: 1 }, { timeout: 5000 });
      await page.getByTestId("state-new-add").click({ timeout: 5000 });
      await frames(page, 8);
      if ((await page.getByTestId("state-new-panel").count()) > 0) {
        await page.getByTestId("state-new").click({ timeout: 5000 });
        throw new Error("the new-state panel stayed open; closed");
      }
    });
  await attempt("two more examples", async () => {
    await page.getByTestId("tab-examples").click({ timeout: 5000 });
    await frames(page, 3);
    await page.locator('[data-testid^="duplicate-"]').first().click({ timeout: 5000 });
    await frames(page, 6);
    await page.locator('[data-testid^="duplicate-"]').first().click({ timeout: 5000 });
    await frames(page, 6);
    await page.getByTestId("tab-design").click({ timeout: 5000 });
    await frames(page, 3);
  });
  if ((await page.getByTestId("new-field-name").count()) > 0) await page.getByTestId("new-field-cancel").click().catch(() => {});
  const examples = await page.getByTestId("tab-examples").click({ timeout: 5000 }).then(async () => { await frames(page, 3); const n = await page.locator('[data-testid^="duplicate-"]').count(); await page.getByTestId("tab-design").click({ timeout: 5000 }); await frames(page, 3); return n; }, () => -1);
  const counts = { ...(await page.getByTestId("inspector").evaluate((p) => ({ dataFields: p.querySelectorAll(".cl-df__item").length, states: p.querySelectorAll('[data-testid^="state-row-"]').length, leadsTo: p.querySelectorAll('[data-testid^="action-leads-"]').length }))), examples };
  return { counts, errors };
}
const SIZES: Record<string, { width: number; height: number }> = {
  "390x844": { width: 390, height: 844 },
  "768x1024": { width: 768, height: 1024 },
  "844x390": { width: 844, height: 390 },
  "1024x768": { width: 1024, height: 768 },
  "1280x800": { width: 1280, height: 800 },
  "1440x900": { width: 1440, height: 900 },
};
/** The sizes at which the inspector is a sheet with the bar at its foot (the wider ones are in the inventory alone, to see whether there is a bar to press against). */
const SHEET = ["390x844", "768x1024", "844x390"];

/**
 * Every click and double click is logged with the control it was delivered to. While `__rvSwallow` is set a click is
 * also stopped before the application sees it (and its default action prevented).
 */
const logClicks = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __rvClicks: Array<{ type: string; to: string; detail: number }>; __rvSwallow: boolean; __rvPointers: string[] };
    w.__rvClicks = [];
    w.__rvSwallow = false;
    w.__rvPointers = [];
    const name = (t: HTMLElement) => {
      const c = t.closest?.("[data-rv]") as HTMLElement | null;
      if (c) return c.getAttribute("data-rv")!;
      const k = t.closest?.("[data-testid]") as HTMLElement | null;
      return k ? k.getAttribute("data-testid")! : t.tagName;
    };
    for (const type of ["click", "dblclick", "contextmenu"])
      document.addEventListener(
        type,
        (e) => {
          w.__rvClicks.push({ type, to: name(e.target as HTMLElement), detail: (e as MouseEvent).detail });
          if (w.__rvSwallow) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
        },
        true,
      );
    for (const type of ["pointerdown", "pointerup", "pointercancel"]) window.addEventListener(type, (e) => w.__rvPointers.push(`${type}:${(e as PointerEvent).pointerType}:${(e as PointerEvent).button}`), true);
  });

type Placed = { top: number; bottom: number; left: number; x: number; height: number; barTop: number; barAtFoot: boolean; guidanceBottom: number | null; checked: boolean | null; scrollTop: number };

/**
 * Scroll the inspector so that the control `sel` has `visible` px above the bar's top (or, `visible` null, is wholly
 * above it with `clear` px between). Focus is nowhere and the pointer is away while this is done.
 */
async function place(page: Page, sel: string, visible: number | null, clear: number): Promise<Placed | null> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.move(2, 2);
  const g = await page.getByTestId("inspector").evaluate(
    (p, { sel, visible, clear }) => {
      const el = p.querySelector<HTMLElement>(sel);
      const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0);
      if (!el || !bar) return null;
      for (let i = 0; i < 4; i++) {
        const r = el.getBoundingClientRect();
        const top = bar.getBoundingClientRect().top;
        p.scrollTop += r.top - (visible === null ? top - clear - r.height : top - visible);
      }
      const r = el.getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      const foot = p.getBoundingClientRect().top + p.clientTop + p.clientHeight;
      const g = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((h) => document.getElementById(h)).filter((h) => !!h && h.getClientRects().length > 0 && h.getBoundingClientRect().top >= r.top).map((h) => h!.getBoundingClientRect().bottom);
      return { top: r.top, bottom: r.bottom, left: r.left, x: r.left + Math.min(r.width / 2, 40), height: r.height, barTop: b.top, barAtFoot: Math.abs(foot - b.bottom) < 1, guidanceBottom: g.length ? Math.max(...g) : null, checked: el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : null, scrollTop: p.scrollTop };
    },
    { sel, visible, clear },
  );
  await frames(page, 2);
  return g;
}

/** What stands at a point, as a second press there would find it. */
const under = (page: Page, sel: string, x: number, y: number) =>
  page.getByTestId("inspector").evaluate(
    (p, { sel, x, y }) => {
      const el = p.querySelector<HTMLElement>(sel);
      const hit = document.elementFromPoint(x, y) as HTMLElement | null;
      const nameOf = (c: HTMLElement) => c.getAttribute("data-testid") ?? `${c.tagName.toLowerCase()}${(c as HTMLInputElement).type ? `[${(c as HTMLInputElement).type}]` : ""} "${(c.getAttribute("aria-label") ?? c.textContent ?? "").trim().slice(0, 32)}"`;
      let what = "nothing";
      let control: string | null = null;
      if (hit) {
        const c = hit.closest<HTMLElement>("button, input, select, textarea, summary, a[href], [role='button'], [tabindex]:not([tabindex='-1'])");
        const l = hit.closest<HTMLLabelElement>("label");
        if (el && (hit === el || el.contains(hit))) what = "the same control";
        else if (c && p.contains(c)) {
          what = c.closest(".cl-bar") ? "a control of the bar" : c.closest(".cl-tabs") ? "a tab" : (c as HTMLButtonElement).disabled ? "another control, disabled" : "another control";
          control = nameOf(c);
        } else if (l && l.control) {
          what = l.control === el ? "the same control's label" : "another control's label";
          control = nameOf(l.control as HTMLElement);
        } else if (hit.closest(".cl-bar")) what = "the bar, no control";
        else what = "nothing that acts";
      }
      const sl = window.getSelection();
      return {
        what,
        control,
        raw: hit ? `${hit.tagName.toLowerCase()}.${String(hit.className).slice(0, 40)}` : null,
        scrollTop: p.scrollTop,
        focused: el ? document.activeElement === el : false,
        focusOn: document.activeElement && document.activeElement !== document.body ? nameOf(document.activeElement as HTMLElement) : "nothing",
        gone: !el,
        checked: el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : null,
        top: el ? el.getBoundingClientRect().top : null,
        bottom: el ? el.getBoundingClientRect().bottom : null,
        value: el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : null,
        selected: el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? (el.type === "checkbox" ? null : el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0)) : null,
        caret: el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? (el.type === "checkbox" ? null : el.selectionStart) : null,
        pageSelection: sl ? sl.toString().slice(0, 60) : "",
        stateOn: p.querySelector('[data-testid^="state-row-"][aria-pressed="true"]')?.getAttribute("data-testid") ?? null,
        stateOrder: [...p.querySelectorAll('[data-testid^="state-row-"]')].map((e) => e.getAttribute("data-testid")!.replace("state-row-", "")).join(","),
        notice: [...p.querySelectorAll('[data-testid="state-applied"], [data-testid="state-error"]')].map((e) => (e.textContent ?? "").trim()).filter(Boolean).join(" | ").slice(0, 90),
        applyOff: (p.querySelector('[data-testid="state-description-apply"]') as HTMLButtonElement | null)?.disabled ?? null,
        fields: p.querySelectorAll(".cl-df__item").length,
        open: ["state-remove-panel", "state-duplicate-panel", "state-new-panel", "data-field-caption-confirm"].filter((id) => p.querySelector(`[data-testid="${id}"]`)).join(","),
      };
    },
    { sel, x, y },
  );
const takeClicks = (page: Page) => page.evaluate(() => (window as unknown as { __rvClicks: Array<{ type: string; to: string; detail: number }> }).__rvClicks.splice(0));
const takePointers = (page: Page) => page.evaluate(() => (window as unknown as { __rvPointers: string[] }).__rvPointers.splice(0));
const swallow = (page: Page, on: boolean) => page.evaluate((on) => void ((window as unknown as { __rvSwallow: boolean }).__rvSwallow = on), on);

/** A press of the mouse held as a click is: button down, three frames and 80 ms, button up. */
async function held(page: Page, x: number, y: number, clickCount = 1) {
  await page.mouse.move(x, y);
  await page.mouse.down({ clickCount });
  await frames(page, 3);
  await page.waitForTimeout(40);
  await page.mouse.up({ clickCount });
}

/* ------------------------------------------------------------------------------------------------ S: the inventory */

test.describe("second corrections review: S, the inventory", () => {
  for (const size of Object.keys(SIZES)) {
    test(`S ${size}: every control of the inspector against sheet-next, pressed once (the click swallowed): what then stands under the pointer`, async ({ page }, info) => {
      test.skip(!want("S"));
      test.setTimeout(1_500_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `R3 inventory ${size}`);
      const made = process.env.REVIEW_PLAIN ? null : await fuller(page);
      await newFieldForm(page);
      await logClicks(page);
      const rows: Array<Record<string, unknown>> = [];
      const tabs: Array<Record<string, unknown>> = [];
      for (const tab of ["design", "examples", "checks", "publish"]) {
        const t = page.getByTestId(`tab-${tab}`);
        if ((await t.count()) === 0) { tabs.push({ tab, shown: false }); continue; }
        await t.scrollIntoViewIfNeeded();
        await t.click();
        await frames(page, 4);
        const marked = await page.getByTestId("inspector").evaluate((p, tab) => {
          const out: Array<{ rv: string; label: string; tag: string; type: string; height: number; guided: boolean; disabled: boolean }> = [];
          let k = 0;
          for (const el of Array.from(p.querySelectorAll<HTMLElement>("button, input:not([type='hidden']), select, textarea, summary, a[href], [role='button'], [tabindex]:not([tabindex='-1'])"))) {
            if (el.getClientRects().length === 0 || el.closest(".cl-bar") || el.closest(".cl-tabs")) continue;
            const rv = `${tab}-${k++}`;
            el.setAttribute("data-rv", rv);
            const r = el.getBoundingClientRect();
            const hs = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((h) => document.getElementById(h)).filter((h): h is HTMLElement => !!h && p.contains(h) && h.getClientRects().length > 0 && h.getBoundingClientRect().top >= r.top);
            out.push({ rv, label: el.getAttribute("data-testid") ?? `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 32)}"`, tag: el.tagName.toLowerCase(), type: (el as HTMLInputElement).type ?? "", height: r.height, guided: hs.length > 0, disabled: !!(el as HTMLButtonElement).disabled });
          }
          return out;
        }, tab);
        tabs.push({ tab, shown: true, controls: marked.length });
        for (const m of marked) {
          const sel = `[data-rv="${m.rv}"]`;
          const base = { tab, control: m.label, tag: m.tag, type: m.type, height: r2(m.height), guided: m.guided };
          if (m.tag === "select") { rows.push({ ...base, plan: "not pressed: a select opens its list at the press" }); continue; }
          if (m.disabled) { rows.push({ ...base, plan: "not pressed: disabled" }); continue; }
          const plans: Array<{ name: string; visible: number | null; clear: number }> = [];
          if (m.guided) plans.push({ name: "a: wholly above the bar, 9 px clear, its guidance under it; pressed at its centre", visible: null, clear: 9 });
          const vs = new Set<number>();
          for (const v of [14, Math.round(m.height / 2), Math.floor(m.height) - 3]) if (v >= 6 && v < m.height - 1) vs.add(v);
          for (const v of vs) plans.push({ name: `b: ${v} px of its ${Math.round(m.height)} above the bar; pressed 3 px above the bar`, visible: v, clear: 0 });
          for (const plan of plans) {
            const g = await place(page, sel, plan.visible, plan.clear);
            if (!g) { rows.push({ ...base, plan: plan.name, placed: false, why: "the control or the bar is gone" }); continue; }
            const y = plan.visible === null ? (g.top + g.bottom) / 2 : g.barTop - 3;
            const pre = await under(page, sel, g.x, y);
            const took = plan.visible === null ? g.bottom <= g.barTop + 0.5 && g.barTop - g.bottom < 12 && g.guidanceBottom !== null && g.guidanceBottom > g.barTop + 0.5 : Math.abs(g.barTop - g.top - plan.visible) < 1;
            if (!(took && g.barAtFoot && pre.what === "the same control")) {
              rows.push({ ...base, plan: plan.name, placed: false, why: !g.barAtFoot ? "the bar is not at the foot" : !took ? (plan.visible === null ? "its guidance is not under the bar there" : `placed with ${r2(g.barTop - g.top)} px above the bar`) : `the press would land on ${pre.what}${pre.control ? ` (${pre.control})` : ""}` });
              continue;
            }
            await takeClicks(page);
            await swallow(page, true);
            await page.mouse.move(g.x, y);
            await page.mouse.down();
            await frames(page, 3);
            await page.waitForTimeout(40);
            const mid = await under(page, sel, g.x, y);
            await page.mouse.up();
            await frames(page, 4);
            const a = await under(page, sel, g.x, y);
            const clicks = await takeClicks(page);
            await swallow(page, false);
            rows.push({ ...base, plan: plan.name, placed: true, movedWhileDown: r2(mid.scrollTop - g.scrollTop), movedAfter: r2(a.scrollTop - g.scrollTop), clickTo: clicks.filter((c) => c.type === "click").map((c) => c.to), clickOnPressed: clicks.some((c) => c.type === "click" && sel.includes(`"${c.to}"`)), focused: a.focused, gone: a.gone, then: a.what, thenControl: a.control, thenRaw: a.raw, endsAboveBar: a.bottom !== null ? r2(g.barTop - a.bottom) : null });
          }
        }
      }
      note({ p: "S", size, v: versionOf(info), fuller: made, tabs, rows });
    });
  }
});

/* ------------------------------------------------------------------------------------------------ K: a select */

test.describe("second corrections review: K, a select", () => {
  for (const size of ["390x844", "844x390"])
    for (const id of ["new-field-kind", "state-purpose"])
      for (const visible of [14, 30]) {
        test(`K ${size} ${id} ${visible}: one press of the mouse on a select with ${visible} px of it above the bar: who moves the panel, and when`, async ({ page }, info) => {
          test.skip(!want("K"));
          await page.setViewportSize(SIZES[size]!);
          await converted(page, `R3 select ${size}`);
          await newFieldForm(page);
          const sel = `[data-testid="${id}"]`;
          const g = await place(page, sel, visible, 0);
          if (!g) { note({ p: "K", size, v: versionOf(info), select: id, visible, placed: false }); return; }
          const y = g.barTop - 3;
          const pre = await under(page, sel, g.x, y);
          // Every write of the panel's scrollTop by script from here on is counted (the module scrolls by writing it; the
          // browser's own scroll writes nothing), and the order of the events is kept.
          await page.getByTestId("inspector").evaluate((p) => {
            const w = window as unknown as { __rvWrites: number[]; __rvOrder: string[] };
            w.__rvWrites = [];
            w.__rvOrder = [];
            const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop")!;
            Object.defineProperty(p, "scrollTop", { configurable: true, get() { return d.get!.call(this); }, set(v: number) { w.__rvWrites.push(Math.round((v - d.get!.call(this)) * 100) / 100); w.__rvOrder.push("script writes scrollTop"); d.set!.call(this, v); } });
            for (const type of ["pointerdown", "mousedown", "focusin", "pointerup", "mouseup", "click", "pointercancel", "blur"]) window.addEventListener(type, () => w.__rvOrder.push(type), true);
            p.addEventListener("scroll", () => w.__rvOrder.push(`scroll to ${Math.round(d.get!.call(p))}`), true);
          });
          await page.mouse.move(g.x, y);
          await page.mouse.down();
          await frames(page, 3);
          await page.waitForTimeout(60);
          const mid = await under(page, sel, g.x, y);
          const midLog = await page.evaluate(() => { const w = window as unknown as { __rvWrites: number[]; __rvOrder: string[] }; return { writes: w.__rvWrites.slice(), order: w.__rvOrder.slice() }; });
          await page.mouse.up();
          await frames(page, 4);
          const end = await under(page, sel, g.x, y);
          const endLog = await page.evaluate(() => { const w = window as unknown as { __rvWrites: number[]; __rvOrder: string[] }; return { writes: w.__rvWrites.slice(), order: w.__rvOrder.slice() }; });
          note({
            p: "K", size, v: versionOf(info), select: id, visible, placed: g.barAtFoot && pre.what === "the same control", pressOn: pre.what,
            whileDown: { moved: r2(mid.scrollTop - g.scrollTop), scriptWrites: midLog.writes, order: midLog.order, focused: mid.focused, under: mid.what },
            afterUp: { moved: r2(end.scrollTop - g.scrollTop), scriptWrites: endLog.writes.slice(midLog.writes.length), order: endLog.order.slice(midLog.order.length), focused: end.focused, under: end.what, top: end.top === null ? null : r2(end.top), bottom: end.bottom === null ? null : r2(end.bottom), barTop: r2(g.barTop), value: end.value },
          });
        });
      }
});

/* ---------------------------------------------------------------------------- W: how near the bar the press must be */

test.describe("second corrections review: W, the band", () => {
  for (const size of ["390x844", "844x390"]) {
    test(`W ${size}: a control partly under the bar pressed 1 to 20 px above the bar, the click swallowed; what then stands under the pointer`, async ({ page }, info) => {
      test.skip(!want("W"));
      test.setTimeout(900_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `R3 band ${size}`);
      const made = await fuller(page);
      await newFieldForm(page);
      await logClicks(page);
      const rows: Array<Record<string, unknown>> = [];
      for (const [id, visible] of [["state-row-second", 30], ["state-rename-input", 30], ["state-description-input", 30], ["new-field-cancel", 30], ["state-later", 30], ["new-field-required", 14], ["action-leads-submit-second", 14]] as Array<[string, number]>) {
        const sel = `[data-testid="${id}"]`;
        for (const above of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 20]) {
          if (above >= visible) continue;
          const g = await place(page, sel, visible, 0);
          if (!g) { rows.push({ control: id, above, placed: false }); continue; }
          const y = g.barTop - above;
          const pre = await under(page, sel, g.x, y);
          if (!(g.barAtFoot && pre.what === "the same control" && Math.abs(g.barTop - g.top - visible) < 1)) { rows.push({ control: id, above, placed: false, why: pre.what }); continue; }
          await takeClicks(page);
          await swallow(page, true);
          await page.mouse.move(g.x, y);
          await page.mouse.down();
          await frames(page, 3);
          await page.waitForTimeout(40);
          const mid = await under(page, sel, g.x, y);
          await page.mouse.up();
          await frames(page, 4);
          const a = await under(page, sel, g.x, y);
          await takeClicks(page);
          await swallow(page, false);
          rows.push({ control: id, visible, above, placed: true, height: r2(g.bottom - g.top), movedWhileDown: r2(mid.scrollTop - g.scrollTop), movedAfter: r2(a.scrollTop - g.scrollTop), then: a.what, thenControl: a.control });
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          await frames(page, 1);
        }
      }
      note({ p: "W", size, v: versionOf(info), fuller: made, rows });
    });
  }
});

/* ------------------------------------------------------------------------------------- D: real repeated presses */

type Target = { id: string; sel: string; plans: Array<{ name: string; visible: number | null; clear: number; y: number | "centre" | "top" }>; label?: boolean };
const A = { name: "a: wholly above the bar, 9 px clear, its guidance under it; pressed at its centre", visible: null, clear: 9, y: "centre" as const };
const B14 = { name: "b: 14 px of it above the bar; pressed 3 px above the bar", visible: 14, clear: 0, y: 3 };
const B20 = { name: "b: 20 px of it above the bar; pressed 8 px above the bar", visible: 20, clear: 0, y: 8 };
const B14T = { name: "b: 14 px of it above the bar; pressed 3 px below its top", visible: 14, clear: 0, y: "top" as const };
const B36 = { name: "b: 36 px of it above the bar; pressed 3 px above the bar", visible: 36, clear: 0, y: 3 };
const B36M = { name: "b: 36 px of it above the bar; pressed 18 px above the bar", visible: 36, clear: 0, y: 18 };
const NEAR = { name: "n: wholly above the bar, 9 px clear; pressed at its centre", visible: null, clear: 9, y: "centre" as const };
const C = { name: "c: wholly shown, well clear of the bar; pressed at its centre (control)", visible: null, clear: 90, y: "centre" as const };
const TARGETS: Target[] = [
  { id: "new-field-required", sel: '[data-testid="new-field-required"]', plans: [C, A, B14, B14T] },
  { id: "label of new-field-required", sel: '[data-testid="new-field-required"]', plans: [A, B14], label: true },
  { id: "new-field-cancel", sel: '[data-testid="new-field-cancel"]', plans: [C, B14, B14T] },
  { id: "state-row-second", sel: '[data-testid="state-row-second"]', plans: [C, B14, B36, B36M] },
  { id: "inspect-input-nameInput", sel: '[data-testid="inspect-input-nameInput"]', plans: [C, B14] },
  { id: "state-later", sel: '[data-testid="state-later"]', plans: [B14, B14T] },
  // Controls that open a confirmation or a small form, which takes focus as it opens.
  { id: "state-remove", sel: '[data-testid="state-remove"]', plans: [C, NEAR, B14, B14T] },
  { id: "state-duplicate", sel: '[data-testid="state-duplicate"]', plans: [NEAR, B14] },
  { id: "state-new", sel: '[data-testid="state-new"]', plans: [NEAR, B14] },
  { id: "data-field-caption-remove", sel: '[data-testid="data-field-caption-remove"]', plans: [C, NEAR, B14, B14T] },
  { id: "state-description-input", sel: '[data-testid="state-description-input"]', plans: [B36] },
  { id: "new-field-example", sel: '[data-testid="new-field-example"]', plans: [A, B20] },
  { id: "new-field-name", sel: '[data-testid="new-field-name"]', plans: [A, B20] },
  { id: "edit-summary", sel: '[data-testid="edit-summary"]', plans: [B20] },
];
const EXTRA = (process.env.REVIEW_TARGETS ?? "").split(",").filter(Boolean);
for (const id of EXTRA) TARGETS.push({ id, sel: `[data-testid="${id}"]`, plans: [A, B14] });
const ONLY = (process.env.REVIEW_ONLY_TARGETS ?? "").split(",").filter(Boolean);

async function repeated(page: Page, how: "mouse" | "tap", gaps: number[]) {
  const trials: Array<Record<string, unknown>> = [];
  for (const t of TARGETS.filter((t) => !ONLY.length || ONLY.includes(t.id)))
    for (const plan of t.plans)
      for (const gap of gaps)
        for (let i = 0; i < N; i++) try {
          if (!(await page.getByTestId("inspector").isVisible())) await showInspector(page);
          // A press on one of the composition's elements opens that element's own inspector: back from it.
          if ((await page.getByTestId("element-back").count()) > 0) { await page.getByTestId("element-back").click(); await frames(page, 3); }
          if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
          if ((await page.locator(t.sel).count()) === 0) { trials.push({ target: t.id, plan: plan.name, gap, how, placed: false, why: "not in the panel" }); continue; }
          if (t.id === "state-description-input") {
            // An edit not yet applied, so that the Apply button below the field is enabled; then focus nowhere.
            const filled = await page.locator(t.sel).fill(`alpha bravo charlie ${trials.length}`, { timeout: 4000 }).then(() => true, () => false);
            await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
            if (!filled) { trials.push({ target: t.id, plan: plan.name, gap, how, placed: false, why: "the field could not be filled" }); continue; }
          }
          // A disabled control takes no press (Later, once the state it moves is the last): another state is chosen, by
          // script, so that it has something to do. Without this an earlier trial's own effect disables the next one's control.
          if (await page.locator(t.sel).isDisabled().catch(() => false)) {
            await page.getByTestId("inspector").evaluate((p) => (p.querySelector('[data-testid^="state-row-"]') as HTMLElement | null)?.click());
            await frames(page, 3);
            await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
            await frames(page, 1);
          }
          if (await page.locator(t.sel).isDisabled().catch(() => false)) { trials.push({ target: t.id, plan: plan.name, gap, how, placed: false, why: "the control is disabled" }); continue; }
          const g = await place(page, t.sel, plan.visible, plan.clear);
          if (!g) { trials.push({ target: t.id, plan: plan.name, gap, how, placed: false, why: "the control or the bar is gone" }); continue; }
          let x = g.x;
          let y = plan.y === "centre" ? (g.top + g.bottom) / 2 : plan.y === "top" ? g.top + 3 : g.barTop - plan.y;
          if (t.label) {
            const lab = await page.getByTestId("inspector").evaluate((p, sel) => {
              const el = p.querySelector<HTMLInputElement>(sel)!;
              const l = (el.labels && el.labels[0]) || el.closest("label");
              if (!l) return null;
              // The label's text, to the right of the box.
              const r = l.getBoundingClientRect();
              const e = el.getBoundingClientRect();
              return { x: Math.min(r.right - 6, e.right + 40), top: r.top, bottom: r.bottom };
            }, t.sel);
            if (!lab) { trials.push({ target: t.id, plan: plan.name, gap, how, placed: false, why: "no label" }); continue; }
            x = lab.x;
            if (plan.y === "centre") y = (Math.max(lab.top, g.top) + Math.min(lab.bottom, g.bottom)) / 2;
          }
          const pre = await under(page, t.sel, x, y);
          const guidedCase = plan === A ? g.guidanceBottom !== null && g.guidanceBottom > g.barTop + 0.5 : true;
          const hitOk = t.label ? pre.what === "the same control's label" || pre.what === "the same control" : pre.what === "the same control";
          if (!(g.barAtFoot && hitOk && guidedCase)) { trials.push({ target: t.id, plan: plan.name, gap, how, placed: false, why: !guidedCase ? "its guidance is not under the bar there" : !g.barAtFoot ? "the bar is not at the foot" : `the press would land on ${pre.what}${pre.control ? ` (${pre.control})` : ""}` }); continue; }
          await takeClicks(page);
          // The first press.
          if (how === "tap") await page.touchscreen.tap(x, y);
          else await held(page, x, y, 1);
          await page.waitForTimeout(gap);
          const mid = await under(page, t.sel, x, y);
          const clicks1 = await takeClicks(page);
          const formOpen1 = (await page.getByTestId("new-field-name").count()) > 0;
          const elementView1 = (await page.getByTestId("element-back").count()) > 0;
          // The second, at the same place.
          if (how === "tap") await page.touchscreen.tap(x, y);
          else await held(page, x, y, gap <= 400 ? 2 : 1);
          await frames(page, 4);
          const end = await under(page, t.sel, x, y);
          const clicks2 = await takeClicks(page);
          const formOpen2 = (await page.getByTestId("new-field-name").count()) > 0;
          trials.push({
            target: t.id, plan: plan.name, gap, how, placed: true,
            before: { stateOn: pre.stateOn, stateOrder: pre.stateOrder, fields: pre.fields },
            first: { elementInspector: elementView1, clicks: clicks1.filter((c) => c.type === "click").map((c) => c.to), checked: mid.checked, was: g.checked, moved: r2(mid.scrollTop - g.scrollTop), focusOn: mid.focusOn, formOpen: formOpen1, gone: mid.gone, stateOn: mid.stateOn, stateOrder: mid.stateOrder, applyOff: mid.applyOff, fields: mid.fields, open: mid.open },
            secondLandsOn: mid.gone ? "the control is gone" : mid.what, secondControl: mid.control, secondRaw: mid.raw,
            second: { clicks: clicks2.filter((c) => c.type === "click").map((c) => c.to), dbl: clicks2.filter((c) => c.type === "dblclick").map((c) => c.to), checked: end.checked, moved: r2(end.scrollTop - g.scrollTop), focusOn: end.focusOn, formOpen: formOpen2, gone: end.gone, selected: end.selected, pageSelection: end.pageSelection, stateOn: end.stateOn, stateOrder: end.stateOrder, notice: end.notice, applyOff: end.applyOff, fields: end.fields, open: end.open },
          });
          // What the trial opened is closed, and what it removed is brought back with Undo, by script (no pointer, no key).
          const tidy = await page.getByTestId("inspector").evaluate((p) => {
            const did: string[] = [];
            const click = (el: Element | null | undefined, what: string) => { if (el) { (el as HTMLElement).click(); did.push(what); } };
            click([...p.querySelectorAll('[data-testid="state-remove-panel"] button')].find((b) => /keep/i.test(b.textContent ?? "")), "Keep it");
            click(p.querySelector('[data-testid="data-field-caption-keep"]'), "keep the field");
            if (p.querySelector('[data-testid="state-duplicate-panel"]')) click(p.querySelector('[data-testid="state-duplicate"]'), "duplicate closed");
            if (p.querySelector('[data-testid="state-new-panel"]')) click(p.querySelector('[data-testid="state-new"]'), "new state closed");
            return did;
          });
          await frames(page, 2);
          const now = await under(page, t.sel, x, y);
          let undone = 0;
          for (let k = 0; k < 3 && (now.stateOrder.split(",").length < pre.stateOrder.split(",").length || (await page.locator(".cl-df__item").count()) < pre.fields); k++) {
            const u = page.getByTestId("tt-undo");
            if (!(await u.isEnabled().catch(() => false))) break;
            await u.evaluate((b) => (b as HTMLElement).click());
            await frames(page, 6);
            undone++;
            const again = await under(page, t.sel, x, y);
            if (again.stateOrder.split(",").length >= pre.stateOrder.split(",").length && again.fields >= pre.fields) break;
          }
          (trials.at(-1) as Record<string, unknown>).tidied = { closed: tidy, undone };
          // Focus nowhere before the next trial (no key is pressed: Escape outside the form would close the sheet).
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          await frames(page, 1);
        } catch (e) {
          const seen = await page.evaluate(() => ({ inspector: !!document.querySelector('[data-testid="inspector"]'), tab: document.querySelector('.cl-tabs [aria-selected="true"]')?.getAttribute("data-testid") ?? null, form: !!document.querySelector('[data-testid="new-field-name"]'), add: !!document.querySelector('[data-testid="add-data-field"]'), dialog: document.querySelector('[role="dialog"],[role="alertdialog"]')?.getAttribute("data-testid") ?? null, focus: document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null })).catch(() => null);
          trials.push({ target: t.id, plan: plan.name, gap, how, placed: false, why: `the trial failed: ${String(e).split("\n")[0]!.slice(0, 120)}`, seen });
        }
  return trials;
}

test.describe("second corrections review: D, repeated presses with the mouse", () => {
  for (const size of SHEET) {
    test(`D ${size}: a control pressed twice at the same place with the mouse, 100, 400 and 1,000 ms apart`, async ({ page }, info) => {
      test.skip(!want("D"));
      test.setTimeout(1_800_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `R3 repeat ${size}`);
      const made = process.env.REVIEW_PLAIN ? null : await fuller(page);
      await newFieldForm(page);
      await logClicks(page);
      note({ p: "D", size, v: versionOf(info), n: N, fuller: made, trials: await repeated(page, "mouse", [100, 400, 1000]) });
    });
  }
});
test.describe("second corrections review: D, repeated taps", () => {
  test.use({ hasTouch: true });
  for (const size of ["390x844", "844x390"]) {
    test(`DT ${size}: a control tapped twice at the same place, 400 and 1,000 ms apart`, async ({ page }, info) => {
      test.skip(!want("DT"));
      test.setTimeout(1_800_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `R3 taps ${size}`);
      const made = process.env.REVIEW_PLAIN ? null : await fuller(page);
      await newFieldForm(page);
      await logClicks(page);
      note({ p: "DT", size, v: versionOf(info), n: N, fuller: made, trials: await repeated(page, "tap", [400, 1000]) });
    });
  }
});

/* ------------------------------------------------------------- C: the confirmations, and the button that removes */

/**
 * A press on a control that opens a confirmation (Remove… for a state, Remove for a data field) puts focus on "Keep it",
 * and the panel may then move. A second press at the same point is dangerous in one case only: the button that removes
 * now stands where the first press was made. That is read as geometry, for every point of the opening control at once:
 * the part of the opening control that could be pressed (above the bar, below the tabs) as it stood at the press,
 * against the removing button's box once the panel has settled (part C). Where the two share area, the double press is
 * made for real at the middle of that area (part CX), on a composition made for that one trial: a state's removal is
 * not among the edits Undo takes back.
 */
// REVIEW_CSIZES (e.g. "390x664,375x667") names other window sizes for parts C, CT, CX and CXT; REVIEW_CCASES=dependents
// keeps part C to the one state other declarations depend on (the widest removing button).
const CSIZES: Record<string, { width: number; height: number }> = process.env.REVIEW_CSIZES
  ? Object.fromEntries(process.env.REVIEW_CSIZES.split(",").filter(Boolean).map((s) => [s, { width: Number(s.split("x")[0]), height: Number(s.split("x")[1]) }]))
  : { ...Object.fromEntries(SHEET.map((s) => [s, SIZES[s]!])), "800x360": { width: 800, height: 360 }, "667x375": { width: 667, height: 375 }, "640x360": { width: 640, height: 360 }, "360x640": { width: 360, height: 640 }, "880x450": { width: 880, height: 450 } };
const CCASES = process.env.REVIEW_CCASES ?? "";
type Box = { left: number; right: number; top: number; bottom: number };
const closeConfirmations = (page: Page) =>
  page.getByTestId("inspector").evaluate((p) => {
    p.querySelector<HTMLElement>('[data-testid="state-remove-panel"] .cl-tt__actions button:not(.cl-tool--danger), [data-testid$="-keep"]')?.click();
    (document.activeElement as HTMLElement | null)?.blur();
  });
const readConfirmation = (page: Page, sel: string, danger: string) =>
  page.getByTestId("inspector").evaluate(
    (p, { sel, danger }) => {
      const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0);
      const tabs = p.querySelector<HTMLElement>(".cl-tabs");
      const lo = Math.max(p.getBoundingClientRect().top, tabs && getComputedStyle(tabs).position === "sticky" ? tabs.getBoundingClientRect().bottom : -1e9);
      const hi = bar ? bar.getBoundingClientRect().top : p.getBoundingClientRect().bottom;
      const box = (q: string) => {
        const e = p.querySelector<HTMLElement>(q);
        if (!e) return null;
        const r = e.getBoundingClientRect();
        // The part of it a pointer can reach: below the tabs, above the bar.
        const top = Math.max(r.top, lo), bottom = Math.min(r.bottom, hi);
        return { left: r.left, right: r.right, top, bottom, shown: bottom - top > 0.5, text: (e.textContent ?? "").trim().slice(0, 48) };
      };
      const a = document.activeElement as HTMLElement | null;
      return {
        scrollTop: p.scrollTop, padding: getComputedStyle(p).scrollPaddingBottom, opener: box(sel), danger: box(danger),
        focusOn: a && a !== document.body ? (a.getAttribute("data-testid") ?? (a.textContent ?? "").trim().slice(0, 20)) : "nothing",
        states: [...p.querySelectorAll('[data-testid^="state-row-"]')].map((e) => e.getAttribute("data-testid")!.replace("state-row-", "")).join(","),
        stateOn: p.querySelector('[data-testid^="state-row-"][aria-pressed="true"]')?.getAttribute("data-testid") ?? null,
        fields: p.querySelectorAll(".cl-df__item").length,
        said: [...p.querySelectorAll('[data-testid="state-applied"], [data-testid="state-error"]')].map((e) => (e.textContent ?? "").trim()).filter(Boolean).join(" | ").slice(0, 120),
      };
    },
    { sel, danger },
  );
const share = (a: Box, b: Box): Box | null => {
  const left = Math.max(a.left, b.left), right = Math.min(a.right, b.right), top = Math.max(a.top, b.top), bottom = Math.min(a.bottom, b.bottom);
  return right - left > 1 && bottom - top > 1 ? { left, right, top, bottom } : null;
};
const STATE_REMOVE = { sel: '[data-testid="state-remove"]', danger: '[data-testid="state-remove-panel"] .cl-tool--danger' };
const selectState = async (page: Page, id: string) => {
  await page.getByTestId("inspector").evaluate((p, id) => (p.querySelector(`[data-testid="${id}"]`) as HTMLElement | null)?.click(), id);
  await frames(page, 4);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
};
/** One opening press at every place the control can stand against the bar. No second press is made. */
async function sweep(page: Page, c: { sel: string; danger: string }, how: "mouse" | "tap", step: number) {
  const positions: Array<{ visible: number | null; clear: number }> = [];
  for (const v of [6, 14, 22, 30, 38]) positions.push({ visible: v, clear: 0 });
  for (let clear = 1; clear <= 760; clear += step) positions.push({ visible: null, clear });
  const rows: Array<Record<string, unknown>> = [];
  let misses = 0;
  for (const pos of positions) {
    await closeConfirmations(page);
    await frames(page, 2);
    if ((await page.locator(c.sel).count()) === 0 || (await page.locator(c.sel).isDisabled())) { rows.push({ pos, placed: false, why: "absent or disabled" }); break; }
    const g = await place(page, c.sel, pos.visible, pos.clear);
    if (!g) { rows.push({ pos, placed: false, why: "no bar" }); break; }
    const before = await readConfirmation(page, c.sel, c.danger);
    const o = before.opener;
    if (!o || !o.shown || !g.barAtFoot) { if (pos.visible === null && ++misses >= 3) break; continue; }
    const x = (o.left + o.right) / 2, y = (o.top + o.bottom) / 2;
    const pre = await under(page, c.sel, x, y);
    if (pre.what !== "the same control") { if (pos.visible === null && ++misses >= 3) break; continue; }
    misses = 0;
    await takeClicks(page);
    if (how === "tap") await page.touchscreen.tap(x, y);
    else await held(page, x, y, 1);
    await page.waitForTimeout(350);
    await frames(page, 3);
    const after = await readConfirmation(page, c.sel, c.danger);
    const hit = await under(page, c.sel, x, y);
    const clicks = (await takeClicks(page)).filter((k) => k.type === "click").map((k) => k.to);
    const d = after.danger;
    const overlap = d && d.shown ? share(o, d) : null;
    rows.push({
      pos, placed: true, opened: !!d, clicks, moved: r2(after.scrollTop - before.scrollTop), focusOn: after.focusOn, padding: before.padding,
      openerWas: [r2(o.left), r2(o.top), r2(o.right), r2(o.bottom)], dangerNow: d ? [r2(d.left), r2(d.top), r2(d.right), r2(d.bottom)] : null, dangerShown: d?.shown ?? false, dangerText: d?.text ?? null,
      // How far the removing button's box stands from the box that was pressed (0 = they share area on that axis).
      apartX: d ? r2(Math.max(0, d.left - o.right, o.left - d.right)) : null,
      apartY: d ? r2(Math.max(0, d.top - o.bottom, o.top - d.bottom)) : null,
      shares: overlap ? [r2(overlap.left), r2(overlap.top), r2(overlap.right), r2(overlap.bottom)] : null,
      underThePoint: hit.what, underControl: hit.control,
    });
  }
  await closeConfirmations(page);
  return rows;
}

for (const how of ["mouse", "tap"] as const)
  test.describe(`second corrections review: C, the confirmations (${how})`, () => {
    if (how === "tap") test.use({ hasTouch: true });
    const part = how === "tap" ? "CT" : "C";
    for (const size of Object.keys(CSIZES)) {
      test(`${part} ${size}: Remove pressed once (${how}) at every place it can stand against the bar; where the removing button then stands`, async ({ page }, info) => {
        test.skip(!want(part));
        test.setTimeout(1_700_000);
        await page.setViewportSize(CSIZES[size]!);
        await converted(page, `R3 confirm ${how} ${size}`);
        const made = await fuller(page);
        if ((await page.getByTestId("new-field-name").count()) > 0) await page.getByTestId("new-field-cancel").click().catch(() => {});
        await logClicks(page);
        const out: Array<Record<string, unknown>> = [];
        const stateIds = await page.getByTestId("inspector").evaluate((p) => [...p.querySelectorAll('[data-testid^="state-row-"]')].map((e) => e.getAttribute("data-testid")!));
        for (const id of CCASES === "dependents" ? stateIds.slice(-1) : stateIds) {
          await selectState(page, id);
          out.push({ case: `Remove… for the state ${id.replace("state-row-", "")}`, rows: await sweep(page, STATE_REMOVE, how, CCASES === "dependents" ? 3 : 6) });
        }
        if (CCASES !== "dependents") out.push({ case: "Remove for the data field Caption", rows: await sweep(page, { sel: '[data-testid="data-field-caption-remove"]', danger: '[data-testid="data-field-caption-remove-confirm"]' }, how, 6) });
        const end = await readConfirmation(page, STATE_REMOVE.sel, STATE_REMOVE.danger);
        note({ p: part, size, v: versionOf(info), how, fuller: made, out, statesAtTheEnd: end.states, fieldsAtTheEnd: end.fields });
      });
    }
  });

for (const how of ["mouse", "tap"] as const)
  test.describe(`second corrections review: CX, the double press for real (${how})`, () => {
    if (how === "tap") test.use({ hasTouch: true });
    const part = how === "tap" ? "CXT" : "CX";
    for (const size of Object.keys(CSIZES))
      for (const gap of [100, 400, 1000]) {
        test(`${part} ${size} ${gap} ms: Remove… pressed twice (${how}) at one point, where the removing button comes under it`, async ({ page }, info) => {
          test.skip(!want(part));
          test.setTimeout(900_000);
          await page.setViewportSize(CSIZES[size]!);
          await converted(page, `R3 double ${how} ${size} ${gap}`);
          const made = await fuller(page);
          if ((await page.getByTestId("new-field-name").count()) > 0) await page.getByTestId("new-field-cancel").click().catch(() => {});
          await logClicks(page);
          const stateIds = await page.getByTestId("inspector").evaluate((p) => [...p.querySelectorAll('[data-testid^="state-row-"]')].map((e) => e.getAttribute("data-testid")!));
          // The state whose removing button is the widest (the one other declarations depend on) is tried first.
          let best: { id: string; pos: { visible: number | null; clear: number }; area: number[]; text: string } | null = null;
          for (const id of [...stateIds].reverse()) {
            await selectState(page, id);
            const rows = await sweep(page, STATE_REMOVE, how, 6);
            for (const r of rows) {
              const s = r.shares as number[] | null;
              if (!s) continue;
              const size_ = (s[2]! - s[0]!) * (s[3]! - s[1]!);
              if (!best || size_ > (best.area[2]! - best.area[0]!) * (best.area[3]! - best.area[1]!)) best = { id, pos: r.pos as { visible: number | null; clear: number }, area: s, text: String(r.dangerText) };
            }
            if (best) break;
          }
          if (!best) { note({ p: part, size, gap, how, v: versionOf(info), fuller: made, found: false }); return; }
          await selectState(page, best.id);
          await closeConfirmations(page);
          await frames(page, 2);
          await place(page, STATE_REMOVE.sel, best.pos.visible, best.pos.clear);
          const before = await readConfirmation(page, STATE_REMOVE.sel, STATE_REMOVE.danger);
          const x = (best.area[0]! + best.area[2]!) / 2, y = (best.area[1]! + best.area[3]!) / 2;
          await takeClicks(page);
          if (how === "tap") await page.touchscreen.tap(x, y);
          else await held(page, x, y, 1);
          await page.waitForTimeout(gap);
          if (how === "tap") await page.touchscreen.tap(x, y);
          else await held(page, x, y, gap <= 400 ? 2 : 1);
          await page.waitForTimeout(700);
          await frames(page, 4);
          const after = await readConfirmation(page, STATE_REMOVE.sel, STATE_REMOVE.danger);
          const clicks = (await takeClicks(page)).filter((k) => k.type === "click").map((k) => k.to);
          const undo = await page.evaluate(() => { const u = document.querySelector<HTMLElement>('[data-testid="tt-undo"]'); return u ? { present: true, unavailable: u.getAttribute("aria-disabled") === "true", title: u.getAttribute("title") } : { present: false }; });
          note({ p: part, size, gap, how, v: versionOf(info), fuller: made, found: true, state: best.id.replace("state-row-", ""), pos: best.pos, area: best.area, removingButton: best.text, at: [r2(x), r2(y)], clicks, statesBefore: before.states, statesAfter: after.states, removed: after.states.split(",").length < before.states.split(",").length, said: after.said, undo });
        });
      }
  });

/* ------------------------------------------------------------------------- R: pressing again, aimed at the control */

test.describe("second corrections review: R, pressed again where the control now is", () => {
  for (const size of SHEET) {
    test(`R ${size}: after the first press and the move, the control pressed again where it now stands, four times`, async ({ page }, info) => {
      test.skip(!want("R"));
      test.setTimeout(900_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `R3 again ${size}`);
      const made = await fuller(page);
      await newFieldForm(page);
      await logClicks(page);
      const rows: Array<Record<string, unknown>> = [];
      const cases: Array<{ id: string; plan: typeof A | typeof B14 }> = [
        { id: "new-field-required", plan: A },
        { id: "new-field-required", plan: B14 },
        { id: "state-later", plan: B14 },
        { id: "state-row-second", plan: B14 },
        { id: "action-leads-submit-second", plan: B14 },
      ];
      for (const c of cases)
        for (let i = 0; i < N; i++) {
          if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
          const sel = `[data-testid="${c.id}"]`;
          const g = await place(page, sel, c.plan.visible, c.plan.clear);
          if (!g) { rows.push({ control: c.id, plan: c.plan.name, placed: false }); continue; }
          const y = c.plan.y === "centre" ? (g.top + g.bottom) / 2 : g.barTop - (c.plan.y as number);
          const pre = await under(page, sel, g.x, y);
          if (!(g.barAtFoot && pre.what === "the same control")) { rows.push({ control: c.id, plan: c.plan.name, placed: false, why: pre.what }); continue; }
          await takeClicks(page);
          const presses: Array<Record<string, unknown>> = [];
          let at = { x: g.x, y };
          let last = g.scrollTop;
          for (let k = 0; k < 5; k++) {
            await held(page, at.x, at.y, 1);
            await page.waitForTimeout(500);
            await frames(page, 2);
            const a = await under(page, sel, at.x, at.y);
            const clicks = (await takeClicks(page)).filter((x) => x.type === "click").map((x) => x.to);
            presses.push({ press: k + 1, aimed: k === 0 ? "as placed" : "at the control's centre, where it now stands", delivered: clicks.includes(c.id), clicks, panelMovedAfter: r2(a.scrollTop - last), checked: a.checked, stateOrder: a.stateOrder, stateOn: a.stateOn, gone: a.gone });
            last = a.scrollTop;
            if (a.gone || a.top === null || a.bottom === null) break;
            // The next press is aimed afresh at the control's centre, as a person who saw it move would aim.
            const box = await page.locator(sel).boundingBox();
            if (!box) break;
            at = { x: g.x, y: box.y + box.height / 2 };
            const disabled = await page.locator(sel).isDisabled().catch(() => false);
            if (disabled) { presses.push({ press: k + 2, note: "the control is now disabled (it has done all it can)" }); break; }
          }
          rows.push({ control: c.id, plan: c.plan.name, placed: true, presses });
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          await frames(page, 1);
        }
      note({ p: "R", size, v: versionOf(info), n: N, fuller: made, rows });
    });
  }
});

/* ------------------------------------------------------------------------------------------- T: text selection */

const WORDS = "alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey";
test.describe("second corrections review: T, text selection", () => {
  for (const size of SHEET) {
    test(`T ${size}: a double click, a triple click and a dragged press in Summary and in the example value, against sheet-next`, async ({ page }, info) => {
      test.skip(!want("T"));
      test.setTimeout(1_200_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `R3 selection ${size}`);
      await newFieldForm(page);
      for (const id of ["edit-summary", "new-field-example"]) {
        const f = page.getByTestId(id);
        await f.scrollIntoViewIfNeeded();
        await f.fill(id === "edit-summary" ? WORDS : "alpha bravo charlie delta echo");
      }
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await logClicks(page);
      const rows: Array<Record<string, unknown>> = [];
      const plans = [
        { name: "c: clear of the bar (control)", visible: null as number | null, clear: 90 },
        { name: "a: wholly above the bar, 9 px clear, its hint under it", visible: null as number | null, clear: 9 },
        { name: "b: 22 px of it above the bar", visible: 22 as number | null, clear: 0 },
      ];
      for (const id of ["edit-summary", "new-field-example"]) {
        const sel = `[data-testid="${id}"]`;
        for (const plan of plans)
          for (const gesture of ["double", "triple", "drag"] as const)
            for (let i = 0; i < N; i++) {
              if ((await page.getByTestId("new-field-name").count()) === 0) { rows.push({ field: id, plan: plan.name, gesture, placed: false, why: "the new-field form is closed" }); continue; }
              // The caret out of the field, so that each trial starts alike.
              await page.locator(sel).evaluate((e) => (e as HTMLInputElement).setSelectionRange(0, 0));
              const g = await place(page, sel, plan.visible, plan.clear);
              if (!g) { rows.push({ field: id, plan: plan.name, gesture, placed: false, why: "gone" }); continue; }
              // The same point of the field in every placement: in its first line, 12 px below its top, 56 px from its left.
              const x = g.left + 56;
              const y = g.top + 12;
              const pre = await under(page, sel, x, y);
              const guidedCase = plan.name.startsWith("a") ? g.guidanceBottom !== null && g.guidanceBottom > g.barTop + 0.5 : true;
              if (!(pre.what === "the same control" && g.barAtFoot && guidedCase && y < g.barTop - 1)) { rows.push({ field: id, plan: plan.name, gesture, placed: false, why: !guidedCase ? "its hint is not under the bar there" : `the press would land on ${pre.what}` }); continue; }
              await takeClicks(page);
              let afterFirst: Awaited<ReturnType<typeof under>> | null = null;
              if (gesture === "drag") {
                await page.mouse.move(x, y);
                await page.mouse.down();
                for (let k = 1; k <= 6; k++) {
                  await page.mouse.move(x + k * 20, y);
                  await frames(page, 1);
                }
                await page.mouse.up();
              } else {
                await held(page, x, y, 1);
                await page.waitForTimeout(100);
                afterFirst = await under(page, sel, x, y);
                await held(page, x, y, 2);
                if (gesture === "triple") {
                  await page.waitForTimeout(100);
                  await held(page, x, y, 3);
                }
              }
              await frames(page, 4);
              const a = await under(page, sel, x, y);
              const clicks = await takeClicks(page);
              rows.push({ field: id, plan: plan.name, gesture, placed: true, selected: a.selected, caret: a.caret, focused: a.focused, focusOn: a.focusOn, pageSelection: a.pageSelection, movedAfterFirst: afterFirst ? r2(afterFirst.scrollTop - g.scrollTop) : null, secondLandsOn: afterFirst ? afterFirst.what + (afterFirst.control ? ` (${afterFirst.control})` : "") : null, moved: r2(a.scrollTop - g.scrollTop), clicks: clicks.map((c) => `${c.type}:${c.to}`), formOpen: (await page.getByTestId("new-field-name").count()) > 0, valueChanged: a.value !== (id === "edit-summary" ? WORDS : "alpha bravo charlie delta echo") });
              await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
            }
      }
      note({ p: "T", size, v: versionOf(info), n: N, rows });
    });
  }
});

/* ------------------------------------------------------------------------- TD: a dragged selection, stage by stage */
/**
 * Part T's dragged press read the field only once, four frames after the release, and came straight after a triple
 * click at the same point. This part isolates the drag: nothing is pressed for 700 ms before it, and the field is read
 * while the button is down, at the end of the drag, at the release and six frames later.
 */
test.describe("second corrections review: TD, a dragged selection stage by stage", () => {
  for (const size of SHEET) {
    test(`TD ${size}: a dragged press along the first line of Summary and of the example value, read at each stage`, async ({ page }, info) => {
      test.skip(!want("TD"));
      test.setTimeout(900_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `R3 drag ${size}`);
      await newFieldForm(page);
      for (const id of ["edit-summary", "new-field-example"]) {
        const f = page.getByTestId(id);
        await f.scrollIntoViewIfNeeded();
        await f.fill(id === "edit-summary" ? WORDS : "alpha bravo charlie delta echo");
      }
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      const rows: Array<Record<string, unknown>> = [];
      const plans = [
        { name: "c: clear of the bar (control)", visible: null as number | null, clear: 90 },
        { name: "a: wholly above the bar, 9 px clear, its hint under it", visible: null as number | null, clear: 9 },
        { name: "b: 22 px of it above the bar", visible: 22 as number | null, clear: 0 },
      ];
      for (const id of ["edit-summary", "new-field-example"]) {
        const sel = `[data-testid="${id}"]`;
        for (const plan of plans)
          for (let i = 0; i < N; i++) {
            if ((await page.getByTestId("new-field-name").count()) === 0) { rows.push({ field: id, plan: plan.name, placed: false, why: "the new-field form is closed" }); continue; }
            // A selection left by the trial before comes back when the field is focused again, and a press on selected
            // text starts a drag of the text, not a selection. So the selection is collapsed while the field has focus.
            await page.locator(sel).evaluate((e) => {
              const f = e as HTMLInputElement;
              f.focus({ preventScroll: true });
              f.setSelectionRange(0, 0);
              f.blur();
            });
            await frames(page, 3);
            const g = await place(page, sel, plan.visible, plan.clear);
            if (!g) { rows.push({ field: id, plan: plan.name, placed: false, why: "gone" }); continue; }
            const x = g.left + 56;
            const y = g.top + 12;
            const pre = await under(page, sel, x, y);
            if (!(pre.what === "the same control" && y < g.barTop - 1)) { rows.push({ field: id, plan: plan.name, placed: false, why: `the point is over ${pre.what}` }); continue; }
            await page.waitForTimeout(700);
            const stage = (u: Awaited<ReturnType<typeof under>>) => ({ selected: u.selected, caret: u.caret, focused: u.focused, focusOn: u.focusOn, moved: r2(u.scrollTop - g.scrollTop), over: u.what });
            await page.mouse.move(x, y);
            await page.mouse.down();
            await frames(page, 2);
            const down = stage(await under(page, sel, x, y));
            for (let k = 1; k <= 6; k++) {
              await page.mouse.move(x + k * 20, y);
              await frames(page, 1);
            }
            const dragged = stage(await under(page, sel, x + 120, y));
            await page.mouse.up();
            const up = stage(await under(page, sel, x + 120, y));
            await frames(page, 6);
            const after = stage(await under(page, sel, x + 120, y));
            rows.push({ field: id, plan: plan.name, placed: true, before: pre.selected, down, dragged, up, after });
            await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          }
      }
      note({ p: "TD", size, v: versionOf(info), n: N, rows });
    });
  }
});

/* ------------------------------------------------------------------------------------ U: the press's bookkeeping */

/** With focus nowhere, the checkbox placed wholly above the bar with its hint under it and focused by script: is the hint then shown? */
async function revealWorks(page: Page) {
  const sel = '[data-testid="new-field-required"]';
  const g = await place(page, sel, null, 9);
  if (!g || !(g.guidanceBottom !== null && g.guidanceBottom > g.barTop + 0.5)) return { placed: false };
  await page.locator(sel).evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
  await frames(page, 6);
  const a = await page.getByTestId("inspector").evaluate((p, sel) => {
    const el = p.querySelector<HTMLElement>(sel)!;
    const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0)!;
    const hs = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((h) => document.getElementById(h)!).map((h) => h.getBoundingClientRect().bottom);
    return { hint: Math.max(...hs), barTop: bar.getBoundingClientRect().top, scrollTop: p.scrollTop };
  }, sel);
  return { placed: true, hintAboveBarBy: r2(a.barTop - a.hint), moved: r2(a.scrollTop - g.scrollTop), revealed: a.hint <= a.barTop + 0.5 };
}

test.describe("second corrections review: U, the press's bookkeeping (touch)", () => {
  test.use({ hasTouch: true });
  test("U1 390x844: after a pan of the panel with a finger, a move that becomes due is still made", async ({ page }, info) => {
    test.skip(!want("U1"));
    test.setTimeout(300_000);
    await page.setViewportSize(SIZES["390x844"]!);
    await converted(page, "R3 pan");
    await newFieldForm(page);
    await logClicks(page);
    const out: Array<Record<string, unknown>> = [];
    out.push({ step: "before any pan (control)", ...(await revealWorks(page)) });
    const cdp = await page.context().newCDPSession(page);
    for (let i = 0; i < N; i++) {
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      const start = await page.getByTestId("inspector").evaluate((p) => {
        p.scrollTop = Math.floor((p.scrollHeight - p.clientHeight) / 2);
        const r = p.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, scrollTop: p.scrollTop };
      });
      await frames(page, 2);
      await takePointers(page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: start.x, y: start.y, id: 1 }] });
      for (let k = 1; k <= 8; k++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: start.x, y: start.y - k * 12, id: 1 }] });
        await frames(page, 1);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await frames(page, 4);
      const scrolled = await page.getByTestId("inspector").evaluate((p) => p.scrollTop);
      const pointers = await takePointers(page);
      out.push({ step: `after pan ${i + 1}`, panned: r2(scrolled - start.scrollTop), pointers, ...(await revealWorks(page)) });
    }
    note({ p: "U1", size: "390x844", v: versionOf(info), out });
  });
});

test.describe("second corrections review: U, the press's bookkeeping (mouse)", () => {
  test("U2 768x1024: after a press on the panel's own scrollbar, a move that becomes due is still made", async ({ page }, info) => {
    test.skip(!want("U2"));
    test.setTimeout(300_000);
    await page.setViewportSize(SIZES["768x1024"]!);
    await converted(page, "R3 scrollbar");
    await newFieldForm(page);
    await logClicks(page);
    const out: Array<Record<string, unknown>> = [];
    out.push({ step: "before (control)", ...(await revealWorks(page)) });
    const bar = await page.getByTestId("inspector").evaluate((p) => {
      const r = p.getBoundingClientRect();
      const w = p.offsetWidth - p.clientWidth - p.clientLeft * 2;
      return { width: w, x: r.right - p.clientLeft - Math.max(w, 2) / 2, y: r.top + r.height / 2, overflowY: getComputedStyle(p).overflowY };
    });
    out.push({ step: "the panel's scrollbar", ...bar });
    for (let i = 0; i < N; i++) {
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await takePointers(page);
      const before = await page.getByTestId("inspector").evaluate((p) => p.scrollTop);
      await page.mouse.move(bar.x, bar.y);
      await page.mouse.down();
      await frames(page, 2);
      await page.mouse.move(bar.x, bar.y + 30, { steps: 3 });
      await frames(page, 2);
      await page.mouse.up();
      await frames(page, 2);
      const afterS = await page.getByTestId("inspector").evaluate((p) => p.scrollTop);
      const pointers = await takePointers(page);
      out.push({ step: `after scrollbar press ${i + 1}`, scrolledBy: r2(afterS - before), pointers, ...(await revealWorks(page)) });
    }
    note({ p: "U2", size: "768x1024", v: versionOf(info), out });
  });

  test("U3 390x844: a key pressed while the mouse button is down on the checkbox partly under the bar", async ({ page }, info) => {
    test.skip(!want("U3"));
    test.setTimeout(300_000);
    await page.setViewportSize(SIZES["390x844"]!);
    await converted(page, "R3 key during press");
    await newFieldForm(page);
    await logClicks(page);
    const sel = '[data-testid="new-field-required"]';
    const out: Array<Record<string, unknown>> = [];
    for (const key of ["(none)", "Shift", "Control", "F6", "ArrowRight"])
      for (let i = 0; i < N; i++) {
        const g = (await place(page, sel, 14, 0))!;
        const y = g.barTop - 3;
        await takeClicks(page);
        await page.mouse.move(g.x, y);
        await page.mouse.down();
        await frames(page, 2);
        if (key !== "(none)") await page.keyboard.press(key);
        await frames(page, 3);
        const mid = await under(page, sel, g.x, y);
        await page.mouse.up();
        await frames(page, 4);
        const a = await under(page, sel, g.x, y);
        const clicks = await takeClicks(page);
        out.push({ key, movedWhileDown: r2(mid.scrollTop - g.scrollTop), movedAfter: r2(a.scrollTop - g.scrollTop), clickTo: clicks.filter((c) => c.type === "click").map((c) => c.to), changed: a.checked !== g.checked });
      }
    note({ p: "U3", size: "390x844", v: versionOf(info), n: N, out });
  });

  test("U4 390x844: a press with the secondary button on the checkbox partly under the bar, and wholly above it with its hint under it", async ({ page }, info) => {
    test.skip(!want("U4"));
    test.setTimeout(300_000);
    await page.setViewportSize(SIZES["390x844"]!);
    await converted(page, "R3 secondary button");
    await newFieldForm(page);
    await logClicks(page);
    await page.evaluate(() => document.addEventListener("contextmenu", (e) => e.preventDefault()));
    const sel = '[data-testid="new-field-required"]';
    const out: Array<Record<string, unknown>> = [];
    for (const [visible, clear, name] of [[14, 0, "b: 14 px above the bar"], [null, 9, "a: wholly above, its hint under the bar"]] as const)
      for (let i = 0; i < N; i++) {
        const g = (await place(page, sel, visible, clear))!;
        const y = visible === null ? (g.top + g.bottom) / 2 : g.barTop - 3;
        await takeClicks(page);
        await page.mouse.move(g.x, y);
        await page.mouse.down({ button: "right" });
        await frames(page, 3);
        await page.waitForTimeout(40);
        const mid = await under(page, sel, g.x, y);
        await page.mouse.up({ button: "right" });
        await frames(page, 4);
        const a = await under(page, sel, g.x, y);
        const clicks = await takeClicks(page);
        out.push({ case: name, movedWhileDown: r2(mid.scrollTop - g.scrollTop), movedAfter: r2(a.scrollTop - g.scrollTop), focused: a.focused, events: clicks.map((c) => `${c.type}:${c.to}`), changed: a.checked !== g.checked });
      }
    note({ p: "U4", size: "390x844", v: versionOf(info), n: N, out });
  });
});
