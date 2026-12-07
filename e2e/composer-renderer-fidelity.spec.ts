/**
 * Renderer fidelity (P2a): every governed composition example in the Library, and every reference surface of the
 * Astryx and shadcn/ui projects in the default app's surface editor, rendered through the real canvas.
 *
 * The assertions hold whatever the @a2ui renderer version: each case renders a surface (or is refused, as its example
 * declares), shows no unimplemented placeholder or renderer error, logs no console error, and has an accessibility
 * tree. With FIDELITY_DIR set, each case also writes a screenshot and its accessibility snapshot there, so the same
 * cases recorded on two renderer versions can be compared (docs/repositioning/p2a/README.md).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { newProject } from "./support/composer-browser";
import { goToView, openSample } from "./workspace";

const DIR = process.env.FIDELITY_DIR;
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const VIEWPORT = { width: 1280, height: 900 };

async function record(page: Page, target: Locator, name: string) {
  const aria = await target.ariaSnapshot();
  expect(aria.trim().length, `${name}: accessibility tree`).toBeGreaterThan(0);
  await expect(target).not.toContainText("[unimplemented");
  if (!DIR) return;
  mkdirSync(DIR, { recursive: true });
  writeFileSync(`${DIR}/${name}.aria.yml`, aria + "\n");
  await target.screenshot({ path: `${DIR}/${name}.png`, animations: "disabled" });
  const dom = await target.evaluate((el) => el.innerHTML.length);
  writeFileSync(`${DIR}/${name}.dom.txt`, `${dom}\n`);
  void page;
}

function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource|ERR_TUNNEL|503/.test(m.text())) errors.push(m.text().slice(0, 300));
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${String(e).slice(0, 300)}`));
  return errors;
}

/**
 * Record every custom element @a2ui/react defines. It hosts each component implementation in its own element, which
 * can never be undefined, so a catalog rebuilt for the same registry and content shows as a suffixed name
 * (`a2ui-react-card-2`). One build per registry and catalog content (catalogFor) keeps every name unsuffixed.
 */
async function trackDefinitions(page: Page) {
  await page.addInitScript(() => {
    const defined: string[] = [];
    const define = customElements.define.bind(customElements);
    customElements.define = (name, ctor, options) => {
      if (name.startsWith("a2ui-react-")) defined.push(name);
      return define(name, ctor, options);
    };
    (window as any).__a2uiDefined = defined;
  });
  return () => page.evaluate(() => [...((window as any).__a2uiDefined as string[])]);
}

/** The Library's governed examples: each composition version, each example. */
const LIBRARY: Array<{ id: string; version?: string; scenarios: Array<{ id: string; refused?: boolean }> }> = [
  { id: "hotel-search", scenarios: [{ id: "ready" }] },
  { id: "hotel-results", scenarios: [{ id: "three" }, { id: "confirm" }, { id: "empty" }, { id: "one", refused: true }] },
  { id: "estimate-review", scenarios: [{ id: "estimates" }, { id: "detail" }, { id: "blocked" }, { id: "one", refused: true }] },
  { id: "project-setup", scenarios: [{ id: "ready" }, { id: "invalid" }] },
  { id: "conversion-review", scenarios: [{ id: "confirm" }] },
];

test.describe("renderer fidelity", () => {
  test.use({ viewport: VIEWPORT });

  test("every governed example in the Library renders, or is refused as declared", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = watchConsole(page);
    await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
    await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
    await page.goto("/");
    await openSample(page);
    const lib = page.getByTestId("composition-library");
    const ready = () => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    await ready();
    for (const c of LIBRARY) {
      if ((await lib.getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
      await page.getByTestId("view-compositions").click();
      await page.getByTestId(`library-item-${c.id}`).click();
      await ready();
      for (const s of c.scenarios) {
        const chip = page.getByTestId(`scenario-${s.id}`);
        if ((await chip.count()) === 0) continue;
        await chip.click();
        await ready();
        if (s.refused) {
          await expect(page.getByTestId("refusal")).toBeVisible();
          continue;
        }
        const frame = page.locator(".cl-frame:not(.cl-frame--kept)");
        await expect(frame).toHaveAttribute("data-surface", /.+/);
        await expect(frame.locator("[data-a2ui-surface]")).toHaveCount(1);
        await record(page, frame, `library-${c.id}-${s.id}`);
      }
    }
    expect(errors).toEqual([]);
  });

  test("replacing surfaces and returning to the canvas defines no new custom elements", async ({ page }) => {
    // The canvas remounts on every replacement and every return to it; the defined set must not grow with that.
    await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
    await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
    const defined = await trackDefinitions(page);
    await page.goto("/");
    await openSample(page);
    const ready = () => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    await ready();
    const lib = page.getByTestId("composition-library");
    if ((await lib.getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("library-item-hotel-results").click();
    await ready();
    const round = async () => {
      for (const s of ["three", "confirm", "three"]) {
        await page.getByTestId(`scenario-${s}`).click();
        await ready();
      }
      await page.getByTestId("nav-settings").click();
      await openSample(page);
      await ready();
    };
    await round();
    const first = await defined();
    expect(first.length).toBeGreaterThan(0);
    for (let i = 0; i < 3; i++) await round();
    expect(await defined()).toEqual(first);
    expect(first.filter((n) => /-\d+$/.test(n))).toEqual([]);
  });

  for (const source of ["astryx", "shadcn"] as const) {
    test(`every ${source} reference surface renders in the surface editor`, async ({ page }) => {
      test.setTimeout(240_000);
      const errors = watchConsole(page);
      const defined = await trackDefinitions(page);
      await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
      await page.goto("/");
      await newProject(page, source, `Fidelity ${source}`);
      await goToView(page, "nav-surfaces"); // V4: a view of its place
      // V4: Build's first visit draws its starters' pictures with the project's preview registry, so a catalog may be
      // built before the surface editor's (its wireframe registry) is: one build each, never one per surface.
      const before = await defined();
      const ids = await page.locator('[data-testid="scenarios-reference"] [data-testid^="copy-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")!.slice(5)));
      expect(ids.length).toBeGreaterThan(0);
      const refused: string[] = [];
      for (const id of ids) {
        await page.getByTestId(`copy-${id}`).click();
        // Either the surface previews, or the emitter refuses it and the editor says so in words (a declared casualty).
        const preview = page.getByTestId("scenario-preview");
        const refusal = page.getByText(/^emitter refusal:/);
        await expect(preview.or(refusal).first()).toBeVisible();
        if ((await preview.count()) > 0) {
          await expect(preview.locator("[data-a2ui-surface]")).toHaveCount(1);
          await record(page, preview, `${source}-${id}`);
        } else refused.push(id);
        await page.getByRole("button", { name: "← surfaces" }).click();
      }
      if (DIR) writeFileSync(`${DIR}/${source}-refused.txt`, refused.join("\n") + "\n");
      expect(errors).toEqual([]);
      // Every surface opened a new draft and a new emit; none rebuilt the catalog. `@a2ui/react` names a component's
      // element once per catalog build that includes it (`a2ui-react-table`, then `-2`, `-3`), counting builds that
      // never draw it: a picture drawn before the editor opens (V4: Build's starters; V4.1: the first-visit Projects
      // showcase, drawn with Astryx) can take a name without defining it. So the editor's build is one build, after
      // every one before it: it defines each component once, each later than any earlier element of that component,
      // and nothing is defined twice.
      const all = await defined();
      const base = (n: string) => n.replace(/-\d+$/, "");
      const build = (n: string) => Number(/-(\d+)$/.exec(n)?.[1] ?? 1);
      const added = all.slice(before.length);
      expect(all.slice(0, before.length), "nothing defined before is lost").toEqual(before);
      expect(added.length, "the editor built its catalog").toBeGreaterThan(0);
      expect(new Set(added.map(base)).size, "the editor defines each component once: one build, not one per surface").toBe(added.length);
      expect(
        added.filter((n) => before.some((b) => base(b) === base(n) && build(b) >= build(n))),
        "each of the editor's elements comes from a later build than any earlier element of its component",
      ).toEqual([]);
      expect(new Set(all).size, "no element is defined twice").toBe(all.length);
    });
  }
});
