/**
 * The Badge rendering correction, in the default build. The shadcn/ui catalog declares four Badge variants (default,
 * secondary, outline, destructive). The renderer knew only the neutral catalog's fourteen names, so all four fell
 * through to its `neutral` treatment and were drawn as the same grey pill: import-run-status's "Needs attention"
 * (destructive) looked exactly like order-detail-summary's "Delivered" (secondary).
 *
 * Checked here as a person sees it: the colours actually painted on Preview's canvas, against the theme's own tokens,
 * in the canvas's light and dark modes, and the text contrast of every badge by axe. The two shipped examples carry
 * secondary and destructive; default and outline appear in no shipped example, so a project file brings a copy of one
 * with all four, the way a teammate's project or a model's screen would. No catalog, contract, emitter, protocol or
 * governance change is involved. See docs/repositioning/d1-publication/badge-rendering/BADGE.md.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { newProject } from "./support/composer-browser";

const CANVAS = '[data-project-canvas="composer"]';
const BADGE = '[data-a2ui-component="Badge"] > span';
const REFERENCE = fileURLToPath(new URL("../apps/composer/shadcn-v3-project/", import.meta.url));

/** The shipped shadcn/ui project, plus one copy of order-detail-summary whose single status Badge becomes all four. */
function fourBadgeProject(): Record<string, unknown> {
  const contract = JSON.parse(readFileSync(`${REFERENCE}shadcn-ui.dspack.json`, "utf8")) as Record<string, any>;
  const profile = JSON.parse(readFileSync(`${REFERENCE}shadcn-v3.profile.json`, "utf8")) as Record<string, unknown>;
  const source = contract.examples.find((e: any) => e.id === "ex.order-detail-summary");
  const copy = JSON.parse(JSON.stringify(source));
  copy.id = "ex.badge-variants";
  copy.name = "Order detail with every badge";
  const header = copy.surface.root.children.find((c: any) => c.component === "card-header");
  const at = header.children.findIndex((c: any) => c.component === "badge");
  header.children.splice(
    at,
    1,
    ...["default", "secondary", "outline", "destructive"].map((variant) => ({ component: "badge", props: { variant }, text: `${variant[0]!.toUpperCase()}${variant.slice(1)} badge` })),
  );
  contract.examples = [...contract.examples, copy];
  return { composerProjectExport: "0.1", exportedAt: new Date(0).toISOString(), name: "Badge variants", description: "Every Badge variant the shadcn/ui catalog declares.", previewRegistry: "shadcn", contract, profile };
}

async function openPreview(page: Page) {
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("registry-shadcn").click();
}

async function showSurface(page: Page, surface: string): Promise<Locator> {
  await page.getByTestId(`surface-${surface}`).click();
  const canvas = page.locator(CANVAS);
  await expect(canvas.locator(BADGE).first()).toBeVisible();
  return canvas;
}

/** Switch Preview's canvas to the given mode (the toggle reads "canvas: light" or "canvas: dark"). */
async function canvasMode(page: Page, mode: "light" | "dark") {
  const toggle = page.getByRole("button", { name: /^canvas: (light|dark)$/ });
  if ((await toggle.textContent())?.trim() !== `canvas: ${mode}`) await toggle.click();
  await expect(toggle).toHaveText(`canvas: ${mode}`);
}

/** The painted background, border and ink of the badge reading `label`, and what the theme's tokens resolve to there. */
async function painted(canvas: Locator, label: string) {
  return canvas.locator(BADGE, { hasText: label }).evaluate(async (el) => {
    // Badges fade their colours (`transition-colors`); measure once the canvas-mode switch has settled.
    await Promise.all(el.getAnimations().map((a) => a.finished));
    const probe = (prop: string, token: string) => {
      const p = document.createElement("span");
      p.style.setProperty(prop, `var(${token})`);
      el.parentElement!.appendChild(p);
      const v = getComputedStyle(p).getPropertyValue(prop);
      p.remove();
      return v;
    };
    const cs = getComputedStyle(el);
    return {
      background: cs.backgroundColor,
      border: cs.borderTopColor,
      color: cs.color,
      theme: {
        primary: probe("background-color", "--primary"),
        secondary: probe("background-color", "--secondary"),
        destructive: probe("background-color", "--destructive"),
        destructive60: (() => {
          const p = document.createElement("span");
          p.style.backgroundColor = "color-mix(in oklab, var(--destructive) 60%, transparent)";
          el.parentElement!.appendChild(p);
          const v = getComputedStyle(p).backgroundColor;
          p.remove();
          return v;
        })(),
        border: probe("border-top-color", "--border"),
        foreground: probe("color", "--foreground"),
      },
    };
  });
}

const contrast = async (page: Page) =>
  (await new AxeBuilder({ page }).include(BADGE).withRules(["color-contrast"]).analyze()).violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")} ${n.failureSummary}`));

const TRANSPARENT = /rgba\(0, 0, 0, 0\)|transparent/;

for (const mode of ["light", "dark"] as const) {
  test(`shipped examples, canvas ${mode}: 'Needs attention' is destructive, 'Delivered' is secondary, and both read`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await newProject(page, "shadcn", "Badges");
    await openPreview(page);
    await canvasMode(page, mode);

    let canvas = await showSurface(page, "ex.import-run-status");
    const attention = await painted(canvas, "Needs attention");
    expect(await contrast(page)).toEqual([]);

    canvas = await showSurface(page, "ex.order-detail-summary");
    const delivered = await painted(canvas, "Delivered");
    expect(await contrast(page)).toEqual([]);

    expect(delivered.background).toBe(delivered.theme.secondary);
    expect(attention.background).not.toBe(delivered.background);
    // Destructive is the theme's destructive colour: full strength in light, softened to 60% in dark so its white
    // label keeps its contrast (shadcn/ui's own dark treatment).
    if (mode === "light") expect(attention.background).toBe(attention.theme.destructive);
    else expect(attention.background).toBe(attention.theme.destructive60);
  });

  test(`all four declared variants, canvas ${mode}: four different badges, each the theme's own, each readable`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("import-project-input").setInputFiles({ name: "badges.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(fourBadgeProject()), "utf8") });
    await expect(page.getByTestId("project-context")).toContainText("Badge variants");
    await openPreview(page);
    await canvasMode(page, mode);
    const canvas = await showSurface(page, "ex.badge-variants");
    await expect(canvas.locator(BADGE)).toHaveText(["Default badge", "Secondary badge", "Outline badge", "Destructive badge"]);

    const [def, secondary, outline, destructive] = await Promise.all(["Default badge", "Secondary badge", "Outline badge", "Destructive badge"].map((l) => painted(canvas, l)));
    const looks = [def, secondary, outline, destructive].map((p) => `${p!.background}|${p!.border}|${p!.color}`);
    expect(new Set(looks).size).toBe(4);
    expect(def!.background).toBe(def!.theme.primary);
    expect(secondary!.background).toBe(secondary!.theme.secondary);
    expect(outline!.background).toMatch(TRANSPARENT);
    expect(outline!.border).toBe(outline!.theme.border);
    expect(outline!.color).toBe(outline!.theme.foreground);
    expect(destructive!.background).not.toMatch(TRANSPARENT);
    expect(destructive!.background).not.toBe(secondary!.background);
    expect(await contrast(page)).toEqual([]);
  });
}
