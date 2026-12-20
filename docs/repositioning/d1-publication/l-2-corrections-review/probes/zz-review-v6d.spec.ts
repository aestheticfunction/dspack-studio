/**
 * V6d: the sample's Playground and Agents in the workspace shell (docs/repositioning/d1-publication/v6/V6.0.md, section
 * 7; criteria 12, 13, 14, 19 and 26). Experimental build only; agent-free: every model request is refused, so nothing
 * here calls a model. The connected Publish panel is the local-only artifact's, in composer-local-v6d.spec.ts.
 *
 * - 13 Agents: one toolbar (its title, the A2UI version, Ask again) and one sentence. Each version a simulated agent
 *      could use now is a card with its picture, name, version and standing; its one action is Open, and More holds
 *      Test in Playground and Resolve as a local agent. Each version not usable yet keeps its reasons and opens in
 *      Compositions. Playground and Agents say Compositions, never Library.
 * - 14 The Agents cards' pictures are the shared Thumbnail: inert, hidden, quiet, no dialog semantics, near view only,
 *      at most four drawing at once, and drawing them moves nothing.
 * - 19 One h1 per page outside rendered content, the toolbar's title; no heading repeats a place's name.
 * - 12 Nothing scrolls sideways at 1440, 1024, 820 or 390.
 * - 26 Axe passes in dark and light.
 */
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import { openSample, unlinedApprovals } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const SENTENCE = "Evaluated from this device’s approvals when asked; nothing is published, and no agent outside this page sees it.";

async function openTheSample(page: Page, size = { width: 1440, height: 900 }, scheme: "dark" | "light" = "dark") {
  await page.setViewportSize(size);
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
  if (scheme === "light") {
    // Composer's appearance is its own setting (the system's colour scheme alone leaves it dark).
    await page.getByTestId("nav-settings").click();
    await page.getByTestId("theme-neutral-light").click();
    await expect(page.getByTestId("theme-neutral-light")).toHaveAttribute("aria-pressed", "true");
  }
  await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}

async function agents(page: Page) {
  await page.getByTestId("seg-agents").click();
  await expect(page.getByTestId("discovery")).toBeVisible();
  await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toBeVisible({ timeout: 20_000 });
}

async function playground(page: Page) {
  await page.getByTestId("seg-playground").click();
  await expect(page.getByTestId("pg-task-reserve-hotel")).toBeVisible({ timeout: 20_000 });
}

/** The page's h1s outside rendered content and anything hidden; and headings that only repeat a place's name. */
const headings = (page: Page) =>
  page.evaluate(() => {
    const outside = (el: Element) => !el.closest("[data-project-canvas]") && !el.closest('[aria-hidden="true"]') && !el.closest("[hidden]") && !el.closest("[inert]");
    const h1 = [...document.querySelectorAll("h1, [role='heading'][aria-level='1']")].filter(outside).map((h) => (h.textContent ?? "").trim());
    const places = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")]
      .filter((h) => outside(h) && !h.closest('[data-testid="app-bar"]'))
      .map((h) => (h.textContent ?? "").trim())
      .filter((t) => ["Build", "Compositions", "Design system", "Projects", "Playground", "Agents", "Library", "Composition Library", "Interactive Playground"].includes(t));
    return { h1, places };
  });

/** Invariants 2 to 6 of the shared Thumbnail (section 8), over every frame `selector` matches. */
const quiet = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const roots = [...document.querySelectorAll<HTMLElement>(sel)];
    const tabbable = 'a[href], area[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable="true"]';
    return {
      frames: roots.length,
      inTabOrder: roots.reduce((n, r) => n + [...r.querySelectorAll<HTMLElement>(tabbable)].filter((el) => el.getAttribute("tabindex") !== "-1").length, 0),
      live: roots.reduce((n, r) => n + r.querySelectorAll('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]').length, 0),
      dialogs: roots.reduce((n, r) => n + r.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal]').length, 0),
      notInert: roots.filter((r) => !r.hasAttribute("inert")).length,
      notHidden: roots.filter((r) => r.getAttribute("aria-hidden") !== "true").length,
    };
  }, selector);

const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/* ------------------------------------------------ 13: Agents ------------------------------------------------ */

test.describe("REVIEW V6d timing (the revision's spec, instrumented)", () => {
  test("13: one toolbar holds the title, the A2UI version and Ask again, and one sentence says what the page is", async ({ page }) => {
    await openTheSample(page);
    await agents(page);
    const bar = page.getByTestId("agents-toolbar");
    await expect(bar.getByRole("heading", { level: 1 })).toHaveText("Agents on this device");
    await expect(bar.getByTestId("a2ui-version-select")).toBeVisible();
    await expect(bar.getByTestId("discovery-refresh")).toHaveText("Ask again");
    await expect(page.getByTestId("agents-scope")).toHaveText(SENTENCE);
    // One sentence: the two paragraphs it replaces are gone.
    const text = await page.getByTestId("agents-view").innerText();
    expect(text).not.toContain("each time it is asked");
    expect(text).not.toContain("It is not an authority’s answer");
    // Ask again asks again.
    await bar.getByTestId("discovery-refresh").click();
    await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toBeVisible();
  });

  test("13 and 26: Ask again keeps keyboard focus while it asks, and says so", async ({ page }) => {
    await openTheSample(page);
    await agents(page);
    const ask = page.getByTestId("agents-toolbar").getByTestId("discovery-refresh");
    await expect(ask).toHaveText("Ask again");
    await ask.focus();
    // Every frame from the key press until the answer is back: what holds focus, and what Ask again says.
    const watch = page.evaluate(
      () =>
        new Promise<{ focus: string[]; words: string[] }>((resolve) => {
          const focus = new Set<string>();
          const words = new Set<string>();
          const t0 = performance.now();
          const tick = () => {
            const a = document.activeElement as HTMLElement | null;
            focus.add(a?.dataset.testid ?? a?.tagName ?? "none");
            const b = document.querySelector<HTMLButtonElement>('[data-testid="agents-toolbar"] [data-testid="discovery-refresh"]');
            words.add(`${b?.textContent}${b?.getAttribute("aria-disabled") === "true" ? " (unavailable)" : ""}`);
            if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
            else resolve({ focus: [...focus], words: [...words] });
          };
          tick();
        }),
    );
    // review only: every change of the button's words and of aria-disabled, with its time, and the frame times
    await page.evaluate(() => {
      const w = window as any;
      const b = document.querySelector<HTMLButtonElement>('[data-testid="agents-toolbar"] [data-testid="discovery-refresh"]')!;
      const say = () => `${b.textContent}${b.getAttribute("aria-disabled") === "true" ? " (unavailable)" : ""}`;
      w.__rv = { changes: [[performance.now(), say()]] as Array<[number, string]>, frames: [] as number[], key: 0 };
      new MutationObserver(() => w.__rv.changes.push([performance.now(), say()])).observe(b, { attributes: true, childList: true, characterData: true, subtree: true });
      b.addEventListener("keydown", () => (w.__rv.key = performance.now()), { capture: true });
      const f = (t: number) => { w.__rv.frames.push(performance.now()); if (w.__rv.frames.length < 400) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
    await page.keyboard.press("Enter");
    const seen = await watch;
    {
      const rv = await page.evaluate(() => (window as any).__rv);
      const fs = await import("node:fs");
      fs.appendFileSync(process.env.REVIEW_OBS!, JSON.stringify({ project: test.info().project.name, repeat: test.info().repeatEachIndex, seen, key: rv.key, changes: rv.changes, frames: rv.frames.slice(0, 120) }) + "\n");
    }
    // Focus never leaves Ask again: it is not disabled under the designer's hand (WCAG 2.2 SC 2.4.3).
    expect(seen.focus).toEqual(["discovery-refresh"]);
    // While it asks it says so, and it cannot be pressed twice.
    expect(seen.words).toContain("Checking… (unavailable)");
    await expect(ask).toHaveText("Ask again");
    await expect(ask).toBeFocused();
    await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toBeVisible();
  });

  test("13: a version agents could use is a card with its picture, name, version and standing; Open is its one action, and More holds the other two", async ({ page, a2uiVersion }) => {
    await openTheSample(page);
    await agents(page);
    const could = page.getByTestId("agents-could");
    await expect(could.getByRole("heading", { level: 2 })).toHaveText(/^Could use now/);
    const card = page.getByTestId("discovery-eligible-hotel-results-1");
    await expect(card.locator("[data-thumbnail]")).toHaveCount(1);
    await expect(card).toContainText("Hotel results");
    await expect(card).toContainText("v1");
    await expect(card).toContainText(`${a2uiVersion === "0.9.1" ? "Approved in the sample" : "Approved on this device"} · not published`);
    // One visible action, Open, and More; Test in Playground and Resolve are in More, not on the card.
    await expect(card.getByRole("button", { name: /^Open/ })).toHaveCount(1);
    await expect(card.getByTestId("discovery-test-hotel-results-1")).toHaveCount(0);
    await expect(card.getByTestId("discovery-resolve-hotel-results-1")).toHaveCount(0);
    const more = card.getByTestId("agents-more-hotel-results-1");
    await expect(more).toHaveAttribute("aria-haspopup", "menu");
    await expect(more).toHaveAccessibleName("More for Hotel results v1");
    await more.click();
    await expect(page.getByRole("menuitem")).toHaveText(["Test in Playground", "Resolve as a local agent"]);
    // Resolve: the result is said where it always was, and focus comes back to More.
    await page.getByTestId("discovery-resolve-hotel-results-1").click();
    await expect(page.getByTestId("discovery-resolution")).toHaveAttribute("data-ok", "true");
    await expect(page.getByTestId("discovery-resolution")).toContainText("through the governed pipeline");
    await expect(more).toBeFocused();
    // Open: the exact version, in Compositions.
    await card.getByTestId("agents-open-hotel-results-1").click();
    await expect(page.getByTestId("seg-compositions")).toHaveAttribute("aria-current", "page");
    await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel results");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "1");
  });

  test("13: More works by keyboard: Test in Playground starts the exact version", async ({ page }) => {
    await openTheSample(page);
    await agents(page);
    await page.getByTestId("agents-more-hotel-results-1").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("discovery-test-hotel-results-1")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-results");
    await expect(page.getByTestId("pg-version")).toHaveText("v1 · exact version");
  });

  test("13: a version agents can't use yet keeps its reasons and opens in Compositions, at its Publish panel", async ({ page }) => {
    await openTheSample(page);
    await agents(page);
    const notYet = page.getByTestId("agents-not-yet");
    await expect(notYet.getByRole("heading", { level: 2 })).toHaveText(/^Not yet/);
    const card = page.getByTestId("discovery-excluded-hotel-search-1");
    await expect(card).toContainText("It asks for a private value (member number). Agents can't be offered screens that do.");
    const open = card.getByTestId("discovery-open-hotel-search-1");
    await expect(open).toHaveText("Open v1 in Compositions");
    await open.click();
    await expect(page.getByTestId("seg-compositions")).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "1");
    await expect(page.getByTestId("tabpanel-publish")).toBeVisible();
  });

  test("13: Agents and the Playground say Compositions, never Library", async ({ page }) => {
    await openTheSample(page);
    await agents(page);
    expect(await page.getByTestId("composition-library").innerText()).not.toMatch(/Library/);
    await playground(page);
    // The enterprise task is blocked on a fresh device: its fix opens the exact draft in Compositions.
    await expect(page.getByTestId("pg-task-convert-estimate").getByTestId("pg-fix-in-library")).toHaveText(/ in Compositions$/);
    expect(await page.getByTestId("composition-library").innerText()).not.toMatch(/Library/);
    await page.getByTestId("pg-start-reserve-hotel").click();
    await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search");
    await page.getByTestId("pg-mode-inspect").click();
    await page.getByTestId("pg-tab-screen").click();
    await expect(page.getByTestId("pg-open-library")).toHaveText(/ in Compositions$/);
    expect(await page.getByTestId("composition-library").innerText()).not.toMatch(/Library/);
  });
});

/* ------------------------------------------------ 14: one Thumbnail ------------------------------------------------ */

/*
 * The Sample's own Publish tab holds the same Approved for facts as the connected one (composer-local-v6d.spec.ts): one
 * line per A2UI version, its label beside its words, one line under the other. Found in V6d's screens: each line had been
 * one cell of the list's two columns, so the two lines sat side by side.
 */
test.describe("V6d, criterion 13: the Sample's Approved for reads as the connected one does", () => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) {
    test(`13 at ${width} px: the Sample's Approved for is one labelled line per A2UI version`, async ({ page }) => {
      await openTheSample(page, { width, height });
      if (!(await page.getByTestId("tabpanel-publish").isVisible())) await page.getByTestId("version-status").click();
      const list = page.getByTestId("tabpanel-publish").getByTestId("approval-by-version");
      await expect(list).toBeVisible();
      await expect(list.locator(":scope > div")).toHaveCount(2);
      expect(await unlinedApprovals(list), "labelled lines").toEqual([]);
    });
  }
});

test.describe("V6d, criterion 14: the Agents cards draw with the shared Thumbnail", () => {
  test("14: inert, hidden, quiet, no dialog semantics; near view only, at most four at once; drawing moves nothing", async ({ page }) => {
    await openTheSample(page, { width: 1440, height: 900 });
    await page.getByTestId("seg-agents").click();
    await page.getByTestId("discovery-refresh").focus();
    const most = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let max = 0;
          const t0 = performance.now();
          const tick = () => {
            max = Math.max(max, document.querySelectorAll('[data-testid="agents-view"] [data-thumbnail-phase="drawing"]').length);
            if (performance.now() - t0 < 2500) requestAnimationFrame(tick);
            else resolve(max);
          };
          tick();
        }),
    );
    expect(most).toBeLessThanOrEqual(4);
    await expect(page.getByTestId("discovery-eligible-hotel-results-1").locator("[data-thumbnail]")).toHaveAttribute("data-thumbnail-phase", "drawn", { timeout: 20_000 });
    const q = await quiet(page, '[data-testid="agents-view"] [data-thumbnail]');
    expect(q.frames).toBeGreaterThanOrEqual(8);
    expect(q).toMatchObject({ inTabOrder: 0, live: 0, dialogs: 0, notInert: 0, notHidden: 0 });
    // Drawing took nothing: focus is where it was, and nothing outside the frames became a dialog.
    await expect(page.getByTestId("discovery-refresh")).toBeFocused();
    expect(await page.locator('body > [role="dialog"], body > [aria-modal="true"]').count()).toBe(0);
  });

  test("14: at 390 px, only the pictures near view are mounted", async ({ page }) => {
    await openTheSample(page, { width: 390, height: 844 });
    await agents(page);
    await expect(page.getByTestId("discovery-eligible-hotel-results-1").locator("[data-thumbnail]")).toHaveAttribute("data-thumbnail-phase", "drawn", { timeout: 20_000 });
    const frames = await page.locator('[data-testid="agents-view"] [data-thumbnail]').count();
    const mounted = await page.locator('[data-testid="agents-view"] [data-thumbnail][data-mounted="true"]').count();
    expect(frames).toBeGreaterThanOrEqual(8);
    expect(mounted).toBeLessThan(frames);
  });
});

/* -------------------------------------------- the sticky application bar -------------------------------------------- */

test.describe("V6d: on a phone the Agents page scrolls beneath the sticky application bar", () => {
  // Content passes beneath the application bar while the window scrolls (V1.11); what matters is that nothing reached by
  // keyboard is left there (WCAG 2.2 SC 2.4.11). Every control in the Agents view, reached forwards and then backwards.
  test("12 and 26 at 390 px: every Agents control reached by keyboard, forwards or backwards, is clear of the bar", async ({ page }) => {
    await openTheSample(page, { width: 390, height: 844 });
    await agents(page);
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-sticky", "on");
    await page.locator("#cl-agents-title").focus();
    const where = () =>
      page.evaluate(() => {
        const e = document.activeElement as HTMLElement | null;
        const view = document.querySelector('[data-testid="agents-view"]')!;
        if (!e || !view.contains(e)) return null;
        const bar = document.querySelector('[data-testid="app-bar"]')!.getBoundingClientRect();
        const r = e.getBoundingClientRect();
        return { what: e.getAttribute("data-testid") ?? e.tagName, clear: r.top >= bar.bottom - 0.5 && r.bottom <= innerHeight + 0.5 };
      });
    const visit = async (key: "Tab" | "Shift+Tab") => {
      const seen: { what: string; clear: boolean }[] = [];
      for (let i = 0; i < 80; i++) {
        await page.keyboard.press(key);
        const w = await where();
        if (!w) break;
        seen.push(w);
      }
      return seen;
    };
    const forwards = await visit("Tab");
    expect(forwards.length, "controls reached forwards").toBeGreaterThanOrEqual(12);
    expect(forwards.filter((w) => !w.clear), "forwards").toEqual([]);
    // Back from the foot, where the window scrolls up and the bar is above what comes into view.
    await page.getByTestId("discovery-machine").locator("summary").focus();
    const backwards = await visit("Shift+Tab");
    expect(backwards.length, "controls reached backwards").toBeGreaterThanOrEqual(12);
    expect(backwards.filter((w) => !w.clear), "backwards").toEqual([]);
  });
});

/* ------------------------------------------------ 19: headings ------------------------------------------------ */

test.describe("V6d, criterion 19: one h1 per sample page, the toolbar's title", () => {
  test("19: Compositions, the Playground and Agents each have one h1, the toolbar's title, and no heading repeats a place", async ({ page }) => {
    await openTheSample(page);
    let h = await headings(page);
    expect(h.h1, "Compositions").toEqual([(await page.locator("#cl-canvas-title").innerText()).trim()]);
    expect(h.places, "Compositions").toEqual([]);

    await playground(page);
    h = await headings(page);
    expect(h.h1, "Playground, choosing a task").toEqual([(await page.locator("#cl-canvas-title").innerText()).trim()]);
    expect(h.places, "Playground, choosing a task").toEqual([]);
    await page.getByTestId("pg-start-reserve-hotel").click();
    await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search");
    h = await headings(page);
    expect(h.h1, "Playground, running").toEqual([(await page.locator("#cl-canvas-title").innerText()).trim()]);

    await agents(page);
    h = await headings(page);
    expect(h.h1, "Agents").toEqual(["Agents on this device"]);
    expect(h.places, "Agents").toEqual([]);
  });
});

/* ------------------------------------------------ 12 and 26 ------------------------------------------------ */

test.describe("V6d, criteria 12 and 26: widths and appearances", () => {
  // Found while diagnosing the A2UI 1.0 run's axe finding: in a wide but short window the whole window scrolls, and the
  // toolbar, sticky at the window's top, sat beneath the sticky application bar, its controls hidden with whatever was
  // focused in them (WCAG 2.2 SC 2.4.11). Where the whole window scrolls, the Agents toolbar scrolls with the page.
  for (const width of [1280, 1024]) {
    test(`12 at ${width} × 560: where the whole window scrolls, the Agents toolbar never sits beneath the application bar`, async ({ page }) => {
      await openTheSample(page, { width, height: 560 });
      await agents(page);
      await expect(page.locator(".cl")).toHaveAttribute("data-frame", "flow");
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-sticky", "on");
      await page.evaluate(() => window.scrollTo(0, 600));
      const overlap = () =>
        page.evaluate(() => {
          const bar = document.querySelector('[data-testid="app-bar"]')!.getBoundingClientRect();
          const tools = document.querySelector('[data-testid="agents-toolbar"]')!.getBoundingClientRect();
          return Math.max(0, Math.min(bar.bottom, tools.bottom) - Math.max(bar.top, tools.top));
        });
      await expect.poll(overlap).toBe(0);
      // Reached by keyboard, Ask again is in view and clear of the bar.
      await page.getByTestId("discovery-refresh").focus();
      const clear = await page.evaluate(() => {
        const bar = document.querySelector('[data-testid="app-bar"]')!.getBoundingClientRect();
        const ask = document.querySelector('[data-testid="discovery-refresh"]')!.getBoundingClientRect();
        return ask.top >= bar.bottom && ask.bottom <= innerHeight;
      });
      expect(clear).toBe(true);
    });
  }

  for (const [w, h] of [
    [1440, 900],
    [1024, 768],
    [820, 1180],
    [390, 844],
  ] as const) {
    test(`12 at ${w} px: Agents and the Playground scroll no sideways; on a phone every Agents control is 44 px`, async ({ page }) => {
      await openTheSample(page, { width: w, height: h });
      await agents(page);
      expect(await sideways(page), "Agents").toBe(0);
      expect(await page.getByTestId("agents-view").evaluate((e) => e.scrollWidth - e.clientWidth), "Agents view").toBeLessThanOrEqual(0);
      if (w === 390) {
        const small = await page.getByTestId("agents-view").evaluate((root) =>
          [...root.querySelectorAll<HTMLElement>("button, select, summary, a[href]")]
            .filter((e) => e.offsetParent !== null && !e.closest("[data-thumbnail]"))
            .map((e) => ({ t: e.getAttribute("data-testid") ?? e.textContent?.trim().slice(0, 30), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) }))
            .filter((x) => x.h < 44 || x.w < 44),
        );
        expect(small).toEqual([]);
      }
      await playground(page);
      expect(await sideways(page), "Playground").toBe(0);
    });
  }

  for (const scheme of ["dark", "light"] as const) {
    for (const width of [1440, 390]) {
      test(`26 in ${scheme} at ${width} px: axe passes on Agents (with a resolution and More open) and the Playground`, async ({ page }) => {
        await openTheSample(page, { width, height: 900 }, scheme);
        await agents(page);
        await expect(page.getByTestId("discovery-eligible-hotel-results-1").locator("[data-thumbnail]")).toHaveAttribute("data-thumbnail-phase", "drawn", { timeout: 20_000 });
        await page.getByTestId("agents-more-hotel-results-1").click();
        await page.getByTestId("discovery-resolve-hotel-results-1").click();
        await expect(page.getByTestId("discovery-resolution")).toHaveAttribute("data-ok", "true");
        await page.getByTestId("agents-more-hotel-results-1").click();
        const scan = async (what: string) => expect((await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), what).toEqual([]);
        await scan("Agents");
        await page.keyboard.press("Escape");
        await playground(page);
        await scan("Playground");
      });
    }
  }
});
