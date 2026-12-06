/**
 * D1.1a acceptance (docs/repositioning/d1-publication/PLAN.md, section 4): the criteria that no journey spec already
 * asserts on its own. Agent-free and local: nothing here calls a model, an authority or any server, and every request
 * to /api is refused.
 *
 * - AC1 and AC29: one scope label; no send or publish control; the Publish panel says publication needs a connected
 *   authority, and simulates none.
 * - AC9: nothing offers to review or certify a confirmation step, and no sentence says approval covers one.
 * - AC10: every approval shown says where it was given: "in the sample" or "on this device".
 * - AC14: the version picker, the status sentence and the primary action are consecutive Tab stops, within 10 of
 *   the skip link (on a phone's or tablet's first visit, plus the guide's own entry: a recorded deviation); the
 *   approval dialog keeps focus and returns it; no axe finding at 1440, 820 and 390.
 * - AC17: the sample's standing as a fresh device sees it (the run itself is in composer-playground.spec.ts).
 * - AC24: one scope label and one navigation inside the Library, with a project open, at 1440, 820 and 390.
 * - AC26: the approve action, its dialog and its result name the A2UI version.
 * - AC27: one sentence and one panel state the version's standing; the Design and Checks tabs and the canvas tools
 *   do not.
 * - AC33: a device draft that collides with the sample is kept, and the Library names the collision.
 * - AC36: the reference corpus is reachable from the Compositions panel and lists every emitted surface.
 */
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { chooseVersion, confirmApproval, createDraft, openCorpus, openPublish, openSample, openVersionMenu } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const WIDTHS = [
  [1440, 900],
  [820, 1180],
  [390, 844],
] as const;

async function refuseApi(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
}

async function openLibrary(page: Page, options: { guide?: boolean } = {}) {
  await refuseApi(page);
  if (options.guide === false) await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
  await page.goto("/");
  await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}

const lib = (page: Page) => page.getByTestId("composition-library");
const repoFile = (path: string) => JSON.parse(readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8"));
const primary = (page: Page) => page.locator('[data-primary="true"]');

async function openList(page: Page) {
  if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
}
async function closePanels(page: Page) {
  for (const [attr, toggle] of [
    ["data-inspector", "toggle-inspector"],
    ["data-library", "toggle-library"],
  ] as const) {
    if ((await lib(page).getAttribute(attr)) !== "open") continue;
    if ((await lib(page).getAttribute("data-layout")) === "narrow") await page.keyboard.press("Escape");
    else await page.getByTestId(toggle).click();
    await expect(lib(page)).toHaveAttribute(attr, "closed");
  }
}
async function choose(page: Page, composition: string) {
  await openList(page);
  await page.getByTestId(`library-item-${composition}`).click();
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}

/**
 * The names of the workspace's own controls: not the composition drawn on the canvas, which is the design being
 * previewed, and not names that come from the compositions themselves (the list's "Estimate review", a state called
 * "Transactional review"), which are their content, not offers.
 */
async function workspaceControls(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="composition-library"] :is(button, a[href], summary, select, input, [role="button"], [role="link"], [role="menuitem"], [role="tab"])')]
      .filter((e) => !e.closest("[data-project-canvas]") && !e.closest('[data-testid^="library-item-"]') && !e.closest('[data-testid="state-select"]') && !e.closest('[data-testid="scenario-chips"]'))
      .map((e) => [e.getAttribute("aria-label"), e.textContent, e.getAttribute("title"), ...[...((e as HTMLInputElement).labels ?? [])].map((l) => l.textContent)].filter(Boolean).join(" ").trim()),
  );
}

/** A control that offers to review, certify or mark something reviewed (AC9). */
const OFFERS_REVIEW = /^\s*(review|certify|mark)\b|\b(review|certify) (the |this |its )?(confirmation|step)|mark(ed)? (as )?reviewed|certif/i;

/** The visible lines of the workspace, with the picker's options and group labels, which innerText leaves out. */
async function workspaceLines(page: Page): Promise<string[]> {
  const text = await lib(page).innerText();
  const options = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="composition-library"] option, [data-testid="composition-library"] optgroup')].map((o) =>
      o instanceof HTMLOptGroupElement ? o.label : (o.textContent ?? ""),
    ),
  );
  return [...text.split("\n"), ...options].map((l) => l.trim()).filter(Boolean);
}

/**
 * AC10: a line that says something is approved says where: "in the sample" or "on this device". A line may also say
 * that something is not approved, or what approving would do; and "approved versions" names a set of versions, not
 * an approval anyone gave.
 */
const QUALIFIED = /in the sample|on this device/i;
// "an approved estimate" is the Estimate to project composition's own summary: its subject, not a version's standing.
const NOT_A_CLAIM = /not approved|isn[’']t approved|be approved|approved separately|does not approve|doesn[’']t approve|approved versions?\b(?! (for|on|in))|a2ui version it is approved for|an approved estimate/i;
function unqualified(lines: string[]): string[] {
  return lines.filter((l) => /\bapproved\b/i.test(l) && !QUALIFIED.test(l) && !NOT_A_CLAIM.test(l));
}

test.describe("D1.1a acceptance", () => {
  test("AC1, AC29: one scope label; the Publish panel says publication needs a connected authority, and nothing sends or publishes", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page, { guide: false });
    await expect(page.getByTestId("scope-label").filter({ visible: true })).toHaveText(["Astryx sample · This device only"]);
    for (const [composition, version] of [
      ["hotel-results", 4],
      ["hotel-search", 2],
    ] as const) {
      await choose(page, composition);
      await chooseVersion(page, version);
      await openPublish(page);
      await expect(page.getByTestId("publication-note")).toHaveText(
        // D1.1a remediation, refinement 2 (owner's decision): the authority is glossed once, as the server it is.
        "Not published. Publishing needs a connected authority: the server that approves and publishes versions for agents. This workspace isn’t connected to one. Nothing here is published, and no agent outside this page can find or use a version.",
      );
      // No control sends or publishes: the Publish tab names a panel, and the panel has no control that acts.
      await expect(lib(page).getByRole("button", { name: /publish|send/i })).toHaveCount(0);
      await expect(lib(page).getByRole("link", { name: /publish|send/i })).toHaveCount(0);
      await expect(lib(page).getByRole("tab", { name: /publish/i })).toHaveCount(1);
      // No authority state is drawn: no published, sent or audience state, and no empty step for one.
      const text = await page.getByTestId("tabpanel-publish").innerText();
      expect(text).not.toMatch(/\bpublished to\b|\bsent to\b|audience|agent group:|concierge/i);
    }
  });

  test("AC9: nothing offers to review or certify a confirmation step, and approval is never said to cover one", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page, { guide: false });
    for (const [composition, versions] of [
      ["hotel-results", [1, 3, 4]],
      ["hotel-search", [1, 2]],
    ] as const) {
      await choose(page, composition);
      for (const version of versions) {
        await chooseVersion(page, version);
        await openPublish(page);
        expect(await workspaceControls(page), `${composition} v${version}`).not.toContainEqual(expect.stringMatching(OFFERS_REVIEW));
        const text = await lib(page).innerText();
        expect(text, `${composition} v${version}`).not.toMatch(/approv\w*(?: here)? (?:covers|certifies|reviews|includes)|reviewed by approving|approv\w* (?:it|this) (?:also )?reviews/i);
      }
    }
    // Hotel results v4 commits something: the panel says who reviews its confirmation step, and that approval here
    // does not cover it.
    await choose(page, "hotel-results");
    await chooseVersion(page, 4);
    await openPublish(page);
    await expect(page.getByTestId("confirmation-rule")).toHaveText(
      "This screen commits something. A connected authority lets agents run it only from a confirmation step that engineering has reviewed, outside Composer. Composer can’t show whether this one has been, and approval here doesn’t cover it.",
    );
  });

  test("AC10: every approval on screen says where it was given, through a draft approved on this device", async ({ page, a2uiVersion }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page, { guide: false });
    const seen: string[] = [];
    const look = async (where: string) => {
      if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
      const tabs = await lib(page).getByRole("tab").evaluateAll((ts) => ts.map((t) => t.getAttribute("data-testid")!));
      expect(tabs).toContain("tab-publish");
      for (const tab of tabs) {
        await page.getByTestId(tab).click();
        const lines = await workspaceLines(page);
        seen.push(...lines.filter((l) => /\bapproved\b/i.test(l)));
        expect(unqualified(lines), `${where} ${tab}`).toEqual([]);
      }
    };
    for (const [composition, versions] of [
      ["hotel-results", [1, 3, 4]],
      ["hotel-search", [1, 2]],
    ] as const) {
      await choose(page, composition);
      for (const version of versions) {
        await chooseVersion(page, version);
        await look(`${composition} v${version}`);
      }
    }
    // A draft, its checks, and a person's approval on this device: the notice, the picker and every tab.
    await choose(page, "hotel-results");
    await chooseVersion(page, 4);
    const draft = await createDraft(page);
    expect(unqualified([await page.getByTestId("authoring-notice").innerText()])).toEqual([]);
    await look(`hotel-results draft v${draft}`);
    await page.getByTestId("draft-run-checks").click();
    await expect(page.getByTestId("version-status")).toHaveText("Draft on this device · checks pass");
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    expect(unqualified([await page.getByTestId("authoring-notice").innerText()])).toEqual([]);
    await look(`hotel-results v${draft} approved here`);
    // The Agents view, which evaluates this device's approvals.
    await page.getByTestId("seg-agents").click();
    const agents = (await lib(page).innerText()).split("\n");
    expect(unqualified(agents), "agents").toEqual([]);
    // Both kinds were on screen, so the check above was not vacuous.
    expect(seen.some((l) => /in the sample/i.test(l)), "a sample approval was shown").toBe(a2uiVersion === "0.9.1" || seen.some((l) => /in the sample for A2UI 0\.9\.1/i.test(l)));
    expect(seen.some((l) => /on this device/i.test(l)), "a device approval was shown").toBe(true);
  });

  test("AC14: picker, status sentence and primary action are consecutive Tab stops within 10 of the skip link", async ({ page }) => {
    for (const [w, h] of WIDTHS) {
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page, { guide: false });
      await closePanels(page);
      for (const version of [4, 1]) {
        await chooseVersion(page, version);
        await expect(primary(page)).toBeVisible();
        await page.getByTestId("skip-link").focus();
        const stops: string[] = [];
        for (let i = 1; i <= 30; i++) {
          await page.keyboard.press("Tab");
          stops.push(await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? ""));
          if (await page.evaluate(() => document.activeElement?.getAttribute("data-primary") === "true")) break;
        }
        const where = `${w} v${version}: ${stops.join(" → ")}`;
        expect(await page.evaluate(() => document.activeElement?.getAttribute("data-primary")), where).toBe("true");
        expect(stops.length, where).toBeLessThanOrEqual(10);
        expect(stops.slice(-3, -1), where).toEqual(["version-select", "version-status"]);
      }
    }
  });

  // A first visit, panels as they open: on a phone or tablet the guide's own entry sits on the scope row, before the
  // picker, until the guide is opened or hidden. It is the one stop over 10, recorded as a deviation in the D1.1a
  // record (docs/repositioning/d1-publication/d11a/README.md, section 5) and held here so that nothing else is added.
  test("AC14, first visit: the primary action is within 10 Tab stops, plus the guide's entry on a phone or tablet", async ({ page }) => {
    for (const [w, h] of WIDTHS) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => localStorage.clear()).catch(() => {});
      await openLibrary(page);
      await expect(primary(page)).toBeVisible();
      const narrow = (await lib(page).getAttribute("data-layout")) === "narrow";
      await page.getByTestId("skip-link").focus();
      const stops: string[] = [];
      for (let i = 1; i <= 30; i++) {
        await page.keyboard.press("Tab");
        stops.push(await page.evaluate(() => (document.activeElement?.closest('[data-testid="first-run-strip"]') ? "guide" : (document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? ""))));
        if (await page.evaluate(() => document.activeElement?.getAttribute("data-primary") === "true")) break;
      }
      const where = `${w}: ${stops.join(" → ")}`;
      expect(await page.evaluate(() => document.activeElement?.getAttribute("data-primary")), where).toBe("true");
      expect(stops.filter((s) => s !== "guide").length, where).toBeLessThanOrEqual(10);
      expect(stops.filter((s) => s === "guide").length, where).toBe(narrow ? 1 : 0);
      expect(stops.slice(-3, -1), where).toEqual(["version-select", "version-status"]);
    }
  });

  // Text is not the same width everywhere: Linux with full font hinting draws the status sentence and the action a
  // few pixels wider than this repository's own browser does, which once moved the action onto a third row of the
  // phone's bar and the composition 50 px down, in CI only. The bar's rows must not depend on those pixels.
  test("AC15, AC28: on a phone the status sentence wraps in its pill before the action leaves its row, whatever the text metrics", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLibrary(page, { guide: false });
    await expect(primary(page)).toBeVisible();
    const geometry = () =>
      page.evaluate(() => {
        const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const status = box('[data-testid="version-status"]');
        const action = box('[data-primary="true"]');
        return {
          statusTop: Math.round(status.top),
          statusHeight: Math.round(status.height),
          actionTop: Math.round(action.top),
          actionRight: Math.round(action.right),
          bar: Math.round(box('[data-testid="version-bar"]').height),
          frame: Math.round(box('[data-project-canvas="composer"]:not(.cl-frame--kept)').top),
        };
      });
    const natural = await geometry();
    expect(natural.actionTop, JSON.stringify(natural)).toBe(natural.statusTop);
    expect(natural.frame, JSON.stringify(natural)).toBeLessThanOrEqual(340);
    // Wider by the row's spare room and 24 px more (full hinting adds 13 px to the 1.0 sentence and its action), so the
    // two can no longer share the row at their natural widths in either A2UI version.
    const spacing = await page.evaluate(() => {
      const bar = document.querySelector('[data-testid="version-bar"]')!;
      const right = bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight);
      const action = document.querySelector('[data-primary="true"]')!;
      const characters = (document.querySelector('[data-testid="version-status"]')!.textContent ?? "").length + (action.textContent ?? "").length;
      return (right - action.getBoundingClientRect().right + 24) / characters;
    });
    await page.addStyleTag({ content: `.cl-vbar > .cl-status, .cl-vbar__primary { letter-spacing: ${spacing.toFixed(2)}px; }` });
    const wide = await geometry();
    const where = JSON.stringify({ natural, wide });
    expect(wide.actionTop, where).toBe(wide.statusTop);
    expect(wide.statusHeight, where).toBe(natural.statusHeight);
    expect(wide.bar, where).toBe(natural.bar);
    expect(wide.frame, where).toBe(natural.frame);
    expect(wide.actionRight, where).toBeLessThanOrEqual(390 - 16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("AC14, AC26: the approval dialog names the A2UI version, keeps focus inside, and returns it", async ({ page, a2uiVersion }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page, { guide: false });
    await createDraft(page);
    await page.getByTestId("draft-run-checks").click();
    const approve = page.getByTestId("draft-approve");
    await expect(approve).toHaveText(`Approve for A2UI ${a2uiVersion}…`);
    await expect(approve).toHaveAttribute("data-primary", "true");
    // Cancelled with Escape: focus returns to the action that opened it, and nothing is approved.
    await approve.click();
    const dialog = page.getByTestId("approve-confirm");
    await expect(dialog.getByRole("heading")).toHaveText(/^Approve v\d+ on this device for A2UI /);
    await expect(dialog.getByRole("heading")).toContainText(`for A2UI ${a2uiVersion}?`);
    // A modal dialog: everything behind it is inert. Tab moves through the dialog and, past its last control, to the
    // browser's own controls (the document body holds focus), never to anything behind the dialog.
    expect(await dialog.evaluate((d) => d.matches(":modal"))).toBe(true);
    let inside = 0;
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      const where = await page.evaluate(() => (document.activeElement?.closest('[data-testid="approve-confirm"]') ? "dialog" : document.activeElement === document.body || !document.activeElement ? "browser" : (document.activeElement.getAttribute("data-testid") ?? document.activeElement.tagName)));
      expect(["dialog", "browser"], where).toContain(where);
      if (where === "dialog") inside++;
    }
    expect(inside).toBeGreaterThanOrEqual(4);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(approve).toBeFocused();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    // Confirmed: the result names the A2UI version, and says nothing is published.
    await approve.click();
    await confirmApproval(page);
    await expect(page.getByTestId("authoring-notice")).toContainText(`Approved on this device for A2UI ${a2uiVersion}`);
    await expect(page.getByTestId("authoring-notice")).toContainText("Nothing is published.");
    await expect(page.getByTestId("version-status")).toHaveText(new RegExp(`^Approved on this device for A2UI ${a2uiVersion.replace(".", "\\.")}`));
  });

  for (const [w, h] of WIDTHS)
    test(`AC14: no axe finding at ${w} px, in the Library, a draft's Publish panel and the approval dialog`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page, { guide: false });
      const axe = async (where: string) => {
        const r = await new AxeBuilder({ page }).include('[data-testid="composition-library"]').withTags(TAGS).analyze();
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), where).toEqual([]);
      };
      await axe("approved, panels closed");
      await createDraft(page);
      // Creating a draft opens the inspector: a sheet on narrow screens, whose Publish tab is inside it.
      if ((await lib(page).getAttribute("data-inspector")) === "open") await page.getByTestId("tab-publish").click();
      else await openPublish(page);
      await expect(page.getByTestId("tabpanel-publish")).toBeVisible();
      await axe("draft, Publish panel");
      if ((await lib(page).getAttribute("data-layout")) === "narrow") await page.keyboard.press("Escape");
      await page.getByTestId("draft-run-checks").click();
      await page.getByTestId("draft-approve").click();
      await expect(page.getByTestId("approve-confirm")).toBeVisible();
      await axe("approval dialog");
    });

  test("AC17: a fresh device sees the sample's approvals as the sample's, and Hotel search v1's private-input refusal", async ({ page, a2uiVersion }) => {
    test.skip(a2uiVersion !== "0.9.1", "the sample's own approvals are for A2UI 0.9.1");
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    for (const [composition, version, status] of [
      ["hotel-results", 4, "Approved in the sample"],
      ["hotel-results", 3, "Approved in the sample"],
      ["hotel-results", 1, "Approved in the sample"],
      ["hotel-search", 2, "Approved in the sample"],
    ] as const) {
      await choose(page, composition);
      await chooseVersion(page, version);
      await expect(page.getByTestId("version-status"), `${composition} v${version}`).toHaveText(status);
    }
    await chooseVersion(page, 1);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "private");
    await openPublish(page);
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
    await expect(page.getByTestId("agent-eligibility-reasons")).toContainText("It asks for a private value (member number). Agents can't be offered screens that do.");
    // The device holds nothing of its own: no draft, no approved version, no approval record.
    const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => /\.(drafts|versions)$/.test(k) && /"(drafts|approved)":\[\{/.test(localStorage.getItem(k) ?? "")));
    expect(stored).toEqual([]);
  });

  // AC27: one sentence (beside the picker) and one panel (Publish) say where the version on screen stands. The
  // picker's rows and the Compositions list name every version's standing so that one can be chosen; they are
  // indexes, not statements about the version on screen, and are recorded as such in the D1.1a record.
  test("AC27: exactly one sentence and one panel state the version's standing, approved and draft", async ({ page, a2uiVersion }) => {
    const STANDING = /approved in the sample|approved on this device|not approved|draft on this device|withdrawn|not published|published/i;
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page, { guide: false });
    await closePanels(page);
    for (const step of ["approved", "draft"] as const) {
      if (step === "draft") {
        await createDraft(page);
        await page.keyboard.press("Escape");
        await closePanels(page);
      }
      await expect(page.getByTestId("version-status")).toHaveCount(1);
      await expect(page.getByTestId("version-status")).toHaveText(step === "draft" ? /^Draft on this device/ : a2uiVersion === "0.9.1" ? "Approved in the sample" : `Approved on this device for A2UI ${a2uiVersion}`);
      // Nothing else in the working area says it: not the toolbar, the canvas tools or the canvas's own notes.
      const elsewhere = await page.evaluate((source) => {
        const re = new RegExp(source, "i");
        const area = document.querySelector('[data-testid="composition-library"]')!;
        return [...area.querySelectorAll("*")]
          .filter((e) => e.children.length === 0 && e.getClientRects().length > 0)
          .filter((e) => !e.closest('[data-testid="version-status"], [data-testid="version-select"], [data-project-canvas], [id="cl-inspector"], [data-testid^="library-item-"]'))
          .map((e) => e.textContent!.trim())
          .filter((t) => re.test(t));
      }, STANDING.source);
      expect(elsewhere, step).toEqual([]);
      // In the inspector, only the Publish panel says it.
      await page.getByTestId("toggle-inspector").click();
      for (const tab of ["design", "checks"]) {
        await page.getByTestId(`tab-${tab}`).click();
        await expect(page.getByTestId(`tabpanel-${tab}`), `${step}: ${tab}`).not.toContainText(STANDING);
      }
      await page.getByTestId("tab-publish").click();
      await expect(page.getByTestId("tabpanel-publish")).toContainText(STANDING);
      await page.getByTestId("toggle-inspector").click();
    }
  });

  for (const [w, h] of WIDTHS)
    test(`AC24 at ${w} px: with a project open, the Library has one scope label and one navigation`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await refuseApi(page);
      await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
      await page.goto("/");
      await page.getByTestId("example-open-shadcn").click();
      await expect(page.getByTestId("example-banner")).toBeVisible();
      await expect(page.getByTestId("project-context")).toBeVisible();
      await openSample(page);
      await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
      await expect(page.getByTestId("scope-label").filter({ visible: true })).toHaveText(["Astryx sample · This device only"]);
      // The project's navigation, chip, Export and banners belong to the project views, not to the Library.
      for (const id of ["nav-build", "nav-preview", "nav-surfaces", "nav-flows", "nav-inventory", "nav-governance", "nav-validate", "nav-repository", "project-context", "project-export", "example-banner", "notice"])
        await expect(page.getByTestId(id), id).toHaveCount(0);
      // One navigation landmark: the workspace's segments are a group inside it, not a second navigation.
      await expect(page.getByRole("navigation")).toHaveCount(1);
      await expect(page.getByRole("group", { name: "Workspace" })).toBeVisible();
      for (const id of ["seg-compositions", "seg-playground", "seg-agents"]) await expect(page.getByTestId(id)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      // Leaving the Library gives the project its navigation back.
      await page.getByTestId("nav-projects").click();
      await expect(page.getByTestId("project-context")).toBeVisible();
    });

  test("AC33: a device draft that collides with the sample is kept unchanged, and the Library says which sample versions it kept out", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    // A designer's edit of the packaged Hotel results v2 draft, kept on this device by an earlier build.
    const sidecar = repoFile("apps/composer/experimental/compositions/astryx.compositions.json") as { compositions: Array<Record<string, unknown>> };
    const v2 = sidecar.compositions.find((c) => c.id === "hotel-results" && c.version === 2)!;
    expect(v2.status).toBe("draft");
    const mine = { ...v2, summary: "My own wording, kept on this device." };
    await page.addInitScript((record) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem("composer.experimental.workspace.drafts", record);
        sessionStorage.setItem("seeded", "1");
      }
    }, JSON.stringify({ schema: "composer.experimental.workspace/drafts", version: 1, data: { drafts: [mine] } }));
    await openLibrary(page, { guide: false });
    await openList(page);
    const skipped = page.getByTestId("sample-skipped");
    await expect(skipped).toHaveText([
      "Your Hotel results draft v2 on this device would be numbered below the sample's v3. Your draft is kept; the sample's v3 is not loaded.",
      "Your Hotel results draft v2 on this device would be numbered below the sample's v4. Your draft is kept; the sample's v4 is not loaded.",
    ]);
    await choose(page, "hotel-results");
    await openVersionMenu(page);
    const values = await page.getByTestId("version-menu").getByRole("menuitemradio").evaluateAll((os) => os.map((o) => o.getAttribute("data-testid")!.replace("version-option-", "")));
    expect(values.sort()).toEqual(["1", "2"]);
    await chooseVersion(page, 2);
    await expect(page.getByTestId("version-status")).toHaveText(/^Draft on this device/);
    // Kept exactly: the stored record is the one written, and a reload shows the same.
    expect(JSON.parse((await page.evaluate(() => localStorage.getItem("composer.experimental.workspace.drafts")))!).data.drafts[0].summary).toBe("My own wording, kept on this device.");
    await page.reload();
    await openSample(page);
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    await openList(page);
    await expect(page.getByTestId("sample-skipped")).toHaveCount(2);
  });

  test("AC36: the reference corpus is reachable from the Compositions panel and lists every emitted surface", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page, { guide: false });
    await openCorpus(page);
    await page.getByTestId("corpus-reference").selectOption("astryx");
    const emitted = repoFile("apps/composer/app/demo/generated/emit.astryx.json") as { surfaces: Array<{ name: string }> };
    await expect(page.getByTestId("corpus")).toHaveAttribute("data-loaded", "astryx");
    const names = await page.getByTestId("corpus-surface").locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
    expect(names).toEqual(emitted.surfaces.map((s) => s.name));
    await expect(page.getByTestId("corpus-canvas")).toBeVisible();
    await page.getByTestId("corpus-back").click();
    await expect(page.getByTestId("corpus")).toHaveCount(0);
    await expect(page.getByTestId("seg-compositions")).toHaveAttribute("aria-current", "page");
  });
});
