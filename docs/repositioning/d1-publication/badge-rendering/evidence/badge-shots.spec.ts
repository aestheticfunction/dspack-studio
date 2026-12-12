import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { newProject as newDefaultProject } from "./support/composer-browser";
import { newProject, start } from "./v5";

const PHASE = process.env.BADGE_PHASE ?? "before";
const OUT = fileURLToPath(new URL("../docs/repositioning/d1-publication/badge-rendering/screens/", import.meta.url));
const CANVAS = '[data-project-canvas="composer"]';
const BADGE = '[data-a2ui-component="Badge"] > span';
const REFERENCE = fileURLToPath(new URL("../apps/composer/shadcn-v3-project/", import.meta.url));

function fourBadgeProject() {
  const contract = JSON.parse(readFileSync(`${REFERENCE}shadcn-ui.dspack.json`, "utf8"));
  const profile = JSON.parse(readFileSync(`${REFERENCE}shadcn-v3.profile.json`, "utf8"));
  const copy = JSON.parse(JSON.stringify(contract.examples.find((e: any) => e.id === "ex.order-detail-summary")));
  copy.id = "ex.badge-variants"; copy.name = "Order detail with every badge";
  const header = copy.surface.root.children.find((c: any) => c.component === "card-header");
  const at = header.children.findIndex((c: any) => c.component === "badge");
  header.children.splice(at, 1, ...["default", "secondary", "outline", "destructive"].map((v) => ({ component: "badge", props: { variant: v }, text: `${v[0]!.toUpperCase()}${v.slice(1)} badge` })));
  contract.examples = [...contract.examples, copy];
  return { composerProjectExport: "0.1", exportedAt: new Date(0).toISOString(), name: "Badge variants", description: "Every Badge variant.", previewRegistry: "shadcn", contract, profile };
}

async function mode(page: Page, m: "light" | "dark") {
  const t = page.getByRole("button", { name: /^canvas: (light|dark)$/ });
  if ((await t.textContent())?.trim() !== `canvas: ${m}`) await t.click();
  await expect(t).toHaveText(`canvas: ${m}`);
}
async function shootHeader(page: Page, surface: string, file: string, h = 300) {
  await page.getByTestId(`surface-${surface}`).click();
  const canvas = page.locator(CANVAS);
  await expect(canvas.locator(BADGE).first()).toBeVisible();
  await page.waitForTimeout(300);
  const box = (await canvas.boundingBox())!;
  await canvas.scrollIntoViewIfNeeded();
  const b2 = (await canvas.boundingBox())!;
  await page.screenshot({ path: `${OUT}${file}`, clip: { x: b2.x, y: b2.y, width: Math.min(b2.width, 900), height: Math.min(box.height, h) } });
}

test("default: shipped examples and four variants, light and dark", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await newDefaultProject(page, "shadcn", "Badges");
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("registry-shadcn").click();
  for (const m of ["light", "dark"] as const) {
    await mode(page, m);
    await shootHeader(page, "ex.import-run-status", `${PHASE}-preview-import-run-status-${m}.png`);
    await shootHeader(page, "ex.order-detail-summary", `${PHASE}-preview-order-detail-summary-${m}.png`);
  }
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles({ name: "b.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(fourBadgeProject())) });
  await expect(page.getByTestId("project-context")).toContainText("Badge variants");
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("registry-shadcn").click();
  for (const m of ["light", "dark"] as const) {
    await mode(page, m);
    await shootHeader(page, "ex.badge-variants", `${PHASE}-preview-four-variants-${m}.png`, 420);
  }
});

for (const scheme of ["dark", "light"] as const) {
  test(`experimental: Design system Badge page, ${scheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    if (scheme === "light") {
      await page.getByTestId("nav-settings").click();
      await page.getByTestId("theme-neutral-light").click();
    }
    await newProject(page, `Badge ${scheme}`);
    await page.getByTestId("nav-design-system").click();
    await page.getByTestId("inventory-badge").click();
    const t = page.getByTestId("ds-treatments");
    await expect(t).toHaveAttribute("data-compared", "true", { timeout: 20_000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}${PHASE}-design-system-badge-${scheme}-1440.png` });
  });
}

test("experimental: Astryx Badge page, dark", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  await newProject(page, "Astryx badge", "astryx");
  await page.getByTestId("nav-design-system").click();
  await page.getByTestId("inventory-badge").click();
  const t = page.getByTestId("ds-treatments");
  await expect(t).toHaveAttribute("data-compared", "true", { timeout: 20_000 });
  await page.waitForTimeout(500);
  console.log(`ASTRYX_TREATMENTS=${await t.locator("[data-ds-treatment]").count()}`);
  await page.screenshot({ path: `${OUT}${PHASE}-design-system-astryx-badge-dark-1440.png` });
});
