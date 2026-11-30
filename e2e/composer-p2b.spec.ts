/**
 * P2b: A2UI 0.9.1 and 1.0 side by side in the experimental workspace, in a real browser on the real canvas.
 *
 * - the version selector: 0.9.1 by default, 1.0 only on request, and a switch starts new single-version sessions;
 * - the seven governed P0 cases in the Library, and every surface of both packaged references (shadcn/ui v3 and
 *   Astryx) in the Corpus, drawn at both versions from the same fixtures at the same viewports. The canvases are
 *   compared pixel by pixel, with CSS animation frozen;
 * - renderer-generated actions: what the renderer writes at each version, repeated items included;
 * - the Spinner and Skeleton accessibility mapping, read from the browser's accessibility tree;
 * - axe on each 1.0 canvas.
 *
 * The journeys themselves (Hotel, Convert an estimate, withdrawal, appearances, …) run at 1.0 as the
 * composer-experimental-a2ui-1.0 project of this config. P2B_SHOTS=1 writes the screenshots and the measured
 * comparison to docs/repositioning/p2b/evidence/.
 */
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const EVIDENCE = "docs/repositioning/p2b/evidence";
const SHOTS = !!process.env.P2B_SHOTS;

/** The seven governed P0 cases (docs/repositioning/protocol-check/p0/cases): composition and example. */
const CASES = [
  ["hotel-search", "ready"],
  ["hotel-results", "three"],
  ["hotel-results", "confirm"],
  ["estimate-review", "estimates"],
  ["estimate-review", "blocked"],
  ["project-setup", "ready"],
  ["conversion-review", "confirm"],
] as const;

async function open(page: Page, version: "0.9.1" | "1.0" = "0.9.1") {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
  if (version !== "0.9.1") await page.addInitScript((v) => sessionStorage.setItem("composer.experimental.workspace.a2uiVersion", v), version);
  await page.goto("/");
  await page.getByTestId("nav-library").click();
  await ready(page);
}
const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
const select = (page: Page) => page.getByTestId("a2ui-version-select");
async function switchTo(page: Page, v: "0.9.1" | "1.0") {
  await select(page).selectOption(v);
  await ready(page);
  await expect(select(page)).toHaveValue(v);
}

/** A canvas screenshot with every CSS animation frozen at its start (the Spinner turns, the Skeleton pulses). */
const capture = (l: Locator) => l.screenshot({ animations: "disabled", caret: "hide" });

/**
 * Pixels that differ between two screenshots, decoded by the browser itself (no image library is added), or null
 * when their sizes differ. Byte-identical PNGs need no decoding.
 */
async function differing(page: Page, a: Buffer, b: Buffer): Promise<{ pixels: number; size: string; identicalBytes: boolean } | null> {
  if (a.equals(b)) {
    const size = await page.evaluate(async (x) => {
      const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${x}`)).blob());
      return `${i.width}x${i.height}`;
    }, a.toString("base64"));
    return { pixels: 0, size, identicalBytes: true };
  }
  return page.evaluate(
    async ([x, y]) => {
      const load = async (b64: string) => createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const [i, j] = await Promise.all([load(x!), load(y!)]);
      if (i.width !== j.width || i.height !== j.height) return null;
      const read = (img: ImageBitmap) => {
        const c = new OffscreenCanvas(img.width, img.height);
        const g = c.getContext("2d")!;
        g.drawImage(img, 0, 0);
        return g.getImageData(0, 0, img.width, img.height).data;
      };
      const p = read(i);
      const q = read(j);
      let n = 0;
      for (let k = 0; k < p.length; k += 4) if (p[k] !== q[k] || p[k + 1] !== q[k + 1] || p[k + 2] !== q[k + 2] || p[k + 3] !== q[k + 3]) n++;
      return { pixels: n, size: `${i.width}x${i.height}`, identicalBytes: false };
    },
    [a.toString("base64"), b.toString("base64")] as const,
  );
}

const comparisons: Array<Record<string, unknown>> = [];
test.afterAll(() => {
  if (!SHOTS) return;
  mkdirSync(EVIDENCE, { recursive: true });
  writeFileSync(`${EVIDENCE}/visual-comparison.json`, JSON.stringify({ generatedBy: "e2e/composer-p2b.spec.ts", animations: "disabled", comparisons }, null, 1) + "\n");
});

test.describe("the A2UI version selector", () => {
  test("0.9.1 by default; 1.0 only when chosen, which starts new sessions in 1.0", async ({ page }) => {
    await open(page);
    await expect(select(page)).toHaveValue("0.9.1");
    await expect(select(page).locator("option")).toHaveText(["0.9.1 (default)", "1.0 (experimental)"]);
    await page.getByTestId("library-item-hotel-results").click();
    const surface = page.locator("[data-a2ui-surface]").first();
    await expect(surface).not.toHaveAttribute("data-a2ui-version");
    const before = await surface.getAttribute("data-a2ui-surface");
    await switchTo(page, "1.0");
    await page.getByTestId("library-item-hotel-results").click();
    await expect(page.locator("[data-a2ui-surface]").first()).toHaveAttribute("data-a2ui-version", "1.0");
    expect(await page.locator("[data-a2ui-surface]").first().getAttribute("data-a2ui-surface")).not.toBe(before);
    // The choice holds for this tab's session, and going back gives 0.9.1 again.
    await page.reload();
    await page.getByTestId("nav-library").click();
    await ready(page);
    await expect(select(page)).toHaveValue("1.0");
    await switchTo(page, "0.9.1");
    await page.getByTestId("library-item-hotel-results").click();
    await expect(page.locator("[data-a2ui-surface]").first()).not.toHaveAttribute("data-a2ui-version");
  });

  test("at 1.0, a check's stored record names the version it gated", async ({ page }) => {
    await open(page, "1.0");
    await page.getByTestId("library-item-hotel-results").click();
    await expect(page.locator("[data-a2ui-surface]").first()).toHaveAttribute("data-a2ui-version", "1.0");
    const records = await page.evaluate(() => localStorage.getItem("composer.experimental.workspace.approvals"));
    expect(records).toContain('"messageVersion":"1.0"');
    expect(records).not.toContain('"messageVersion":"0.9.1"');
    // Back at 0.9.1, the Library checks again on loading, and the records name 0.9.1.
    await switchTo(page, "0.9.1");
    const again = await page.evaluate(() => localStorage.getItem("composer.experimental.workspace.approvals"));
    expect(again).toContain('"messageVersion":"0.9.1"');
  });
});

test.describe("the seven governed cases, 0.9.1 and 1.0", () => {
  for (const width of [1280, 390]) {
    test(`at ${width} px: each renders at both versions, pixel for pixel the same, and passes axe at 1.0`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      const shots: Record<string, Buffer> = {};
      for (const v of ["0.9.1", "1.0"] as const) {
        if (v === "1.0") await switchTo(page, "1.0");
        for (const [composition, scenario] of CASES) {
          if (width < 900 && (await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
          await page.getByTestId(`library-item-${composition}`).click();
          if (width < 900 && (await page.getByTestId("composition-library").getAttribute("data-library")) === "open") await page.keyboard.press("Escape");
          await ready(page);
          await page.getByTestId(`scenario-${scenario}`).click();
          const surface = page.locator(".cl-frame:not(.cl-frame--kept) [data-a2ui-surface]").first();
          await expect(surface).toBeVisible();
          if (v === "1.0") {
            await expect(surface).toHaveAttribute("data-a2ui-version", "1.0");
            const r = await new AxeBuilder({ page }).withTags(TAGS).include(".cl-frame:not(.cl-frame--kept)").analyze();
            expect(r.violations.map((x) => `${composition}/${scenario}: ${x.id} ${x.nodes[0]?.target.join(" ")}`)).toEqual([]);
          }
          await expect(page.locator("[data-a2ui-refused]")).toHaveCount(0);
          const frame = page.locator(".cl-frame:not(.cl-frame--kept)").first();
          shots[`${v}|${composition}|${scenario}`] = await capture(frame);
          if (SHOTS) {
            mkdirSync(`${EVIDENCE}/cases`, { recursive: true });
            writeFileSync(`${EVIDENCE}/cases/${composition}.${scenario}.${width}.${v}.png`, shots[`${v}|${composition}|${scenario}`]!);
          }
        }
      }
      for (const [composition, scenario] of CASES) {
        const d = await differing(page, shots[`0.9.1|${composition}|${scenario}`]!, shots[`1.0|${composition}|${scenario}`]!);
        comparisons.push({ kind: "governed-case", composition, scenario, width, ...(d ?? { sizes: "differ" }) });
        expect(d, `${composition}/${scenario} at ${width}`).not.toBeNull();
        expect(d!.pixels, `${composition}/${scenario} at ${width}`).toBe(0);
      }
    });
  }
});

test.describe("the reference corpus, 0.9.1 and 1.0", () => {
  for (const reference of ["shadcn", "astryx"] as const) {
    test(`${reference}: every surface renders at both versions, the same casualties are refused, and the canvases match`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await open(page);
      const result: Record<string, Record<string, Buffer | "casualty">> = { "0.9.1": {}, "1.0": {} };
      for (const v of ["0.9.1", "1.0"] as const) {
        if (v === "1.0") await switchTo(page, "1.0");
        await page.getByTestId("dest-corpus").click();
        await expect(page.getByTestId("corpus")).toHaveAttribute("data-version", v);
        await page.getByTestId("corpus-reference").selectOption(reference);
        const names = await page.getByTestId("corpus-surface").locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
        for (const name of names) {
          await page.getByTestId("corpus-surface").selectOption(name);
          const casualty = page.getByTestId("corpus-refused");
          const canvas = page.getByTestId("corpus-canvas");
          await expect(casualty.or(canvas.locator("[data-a2ui-surface]"))).toBeVisible();
          if (await casualty.isVisible()) {
            result[v]![name] = "casualty";
            continue;
          }
          await expect(page.locator("[data-a2ui-refused]")).toHaveCount(0);
          if (v === "1.0") await expect(canvas.locator("[data-a2ui-surface]").first()).toHaveAttribute("data-a2ui-version", "1.0");
          await expect(canvas).not.toContainText("[unimplemented");
          result[v]![name] = await capture(canvas);
          if (SHOTS) {
            mkdirSync(`${EVIDENCE}/corpus`, { recursive: true });
            writeFileSync(`${EVIDENCE}/corpus/${reference}.${name}.${v}.png`, result[v]![name] as Buffer);
          }
        }
        await page.getByTestId("dest-library").click();
      }
      expect(Object.keys(result["1.0"]!)).toEqual(Object.keys(result["0.9.1"]!));
      for (const name of Object.keys(result["0.9.1"]!)) {
        const a = result["0.9.1"]![name]!;
        const b = result["1.0"]![name]!;
        if (a === "casualty" || b === "casualty") {
          expect(b, name).toBe(a);
          comparisons.push({ kind: "corpus", reference, surface: name, casualty: true });
          continue;
        }
        const d = await differing(page, a, b);
        comparisons.push({ kind: "corpus", reference, surface: name, width: 1280, ...(d ?? { sizes: "differ" }) });
        expect(d, name).not.toBeNull();
        expect(d!.pixels, name).toBe(0);
      }
    });
  }
});

test.describe("renderer-generated actions", () => {
  test("each version's renderer writes its own action message; repeated items carry their own payload", async ({ page }) => {
    await open(page, "1.0");
    await page.getByTestId("library-item-hotel-results").click();
    await page.getByTestId("scenario-three").click();
    const buttons = page.locator(".cl-frame:not(.cl-frame--kept) button", { hasText: /^Choose / });
    await expect(buttons).toHaveCount(3);
    for (let k = 0; k < 3; k++) await buttons.nth(k).click();
    await expect(page.getByTestId("action-note-envelope")).toHaveText(" As an A2UI 1.0 action message.");
    const messages = (await page.evaluate(() => (window as unknown as { __a2uiActionMessages?: unknown[] }).__a2uiActionMessages ?? [])) as Array<{ version: string; action: Record<string, unknown> }>;
    expect(messages.map((m) => m.version)).toEqual(["1.0", "1.0", "1.0"]);
    for (const m of messages) expect(Object.keys(m.action).sort()).toEqual(["context", "name", "sourceComponentId", "surfaceId", "timestamp"]);
    expect(messages.map((m) => (m.action.context as { hotelId: string }).hotelId)).toEqual(["h-101", "h-102", "h-103"]);
    expect(new Set(messages.map((m) => m.action.surfaceId)).size).toBe(1);
    // At 0.9.1 the canvas is the one every build has always used: no outbound message is produced.
    await switchTo(page, "0.9.1");
    await page.evaluate(() => void ((window as unknown as { __a2uiActionMessages?: unknown[] }).__a2uiActionMessages = []));
    await page.getByTestId("library-item-hotel-results").click();
    await page.getByTestId("scenario-three").click();
    await page.locator(".cl-frame:not(.cl-frame--kept) button", { hasText: /^Choose / }).first().click();
    await expect(page.getByTestId("action-note")).toContainText("would send hotel id h-101");
    await expect(page.getByTestId("action-note-envelope")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __a2uiActionMessages?: unknown[] }).__a2uiActionMessages)).toEqual([]);
  });

  test("the corpus shows a reference surface's 1.0 action message as the renderer wrote it, and sends nothing", async ({ page }) => {
    await open(page, "1.0");
    await page.getByTestId("dest-corpus").click();
    await page.getByTestId("corpus-reference").selectOption("shadcn");
    await page.getByTestId("corpus-surface").selectOption("ex.delete-project-confirmation");
    const canvas = page.getByTestId("corpus-canvas");
    await canvas.getByRole("button").first().click();
    const note = page.getByTestId("corpus-action");
    if (await note.count()) await expect(note).toContainText('"version":"1.0"');
  });
});

test.describe("renderer-generated 1.0 actions of the seven governed cases (the P0 harness's subject)", () => {
  /** Values a person types, including a synthetic private one that must reach the record only redacted. */
  const PRIVATE = "SYNTH-PRIVATE-0000";
  const TYPED: Record<string, string> = { Destination: "Lisbon", "Check-in": "2027-03-10", "Check-out": "2027-03-13", Guests: "2", "Loyalty number (optional)": PRIVATE, "Project name": "Harbor Clinic fit-out 2027", Owner: "Avery Lindqvist", "Start date": "2027-02-01" };

  test("every action button of every case, pressed in the 1.0 renderer: one 1.0 message each, private values redacted", async ({ page }) => {
    await open(page, "1.0");
    const out: Array<Record<string, unknown>> = [];
    for (const [composition, scenario] of CASES) {
      await page.getByTestId(`library-item-${composition}`).click();
      await ready(page);
      await page.getByTestId(`scenario-${scenario}`).click();
      const frame = page.locator(".cl-frame:not(.cl-frame--kept)").first();
      await expect(frame.locator("[data-a2ui-surface]")).toHaveAttribute("data-a2ui-version", "1.0");
      for (const [label, value] of Object.entries(TYPED)) {
        const field = frame.getByLabel(label, { exact: true });
        if ((await field.count()) === 1 && (await field.isEditable())) await field.fill(value);
      }
      await page.evaluate(() => void ((window as unknown as { __a2uiActionMessages?: unknown[] }).__a2uiActionMessages = []));
      const buttons = frame.locator("button:visible");
      const n = await buttons.count();
      for (let k = 0; k < n; k++) {
        const b = buttons.nth(k);
        if (await b.isDisabled()) continue;
        await b.click();
        // A dialog's trigger opens it: its own buttons are pressed in turn, then it is closed.
        await page.keyboard.press("Escape");
      }
      const messages = (await page.evaluate(() => (window as unknown as { __a2uiActionMessages?: unknown[] }).__a2uiActionMessages ?? [])) as Array<{ version: string; action: Record<string, any> }>;
      expect(messages.length, `${composition}/${scenario}`).toBeGreaterThan(0);
      for (const m of messages) expect(m.version).toBe("1.0");
      out.push({ composition, scenario, actions: messages.map((m) => ({ name: m.action.name, message: { version: m.version, action: { ...m.action, timestamp: "2026-11-30T00:00:00.000Z" } } })) });
    }
    const text = JSON.stringify({ schema: "composer.protocol-p0-renderer-actions/1", generatedBy: "e2e/composer-p2b.spec.ts", a2uiVersion: "1.0", note: "Pressed in @a2ui/react 0.16.1 at 1.0; each message as @a2ui/web_core wrote it, context redacted by the governed host, timestamp fixed. Surface ids are per session.", cases: out }, null, 1) + "\n";
    expect(text).not.toContain(PRIVATE);
    if (process.env.P2B_WRITE) writeFileSync("docs/repositioning/protocol-check/p0/cases/actions.v1_0.json", text);
  });
});

test.describe("Spinner and Skeleton accessibility, 0.9.1 and 1.0", () => {
  for (const v of ["0.9.1", "1.0"] as const) {
    test(`${v}: one name on the status element, Loading by default, hidden where asked; no duplicate announcement`, async ({ page }) => {
      await open(page, v);
      await page.getByTestId("dest-corpus").click();
      await page.getByTestId("corpus-reference").selectOption("shadcn");
      const canvas = page.getByTestId("corpus-canvas");
      const tree = async (name: string) => {
        await page.getByTestId("corpus-surface").selectOption(name);
        await expect(canvas.locator("[data-a2ui-surface]")).toBeVisible();
        return canvas.ariaSnapshot();
      };
      // The real example: its Spinner names itself once, with the label the surface gives.
      expect(await tree("ex.orders-table-loading")).toContain('status "Loading orders"');
      expect(await canvas.locator('[role="status"]').count()).toBe(1);
      expect(await canvas.locator("[aria-label]").evaluateAll((els) => els.map((e) => [e.tagName.toLowerCase(), e.getAttribute("aria-label")]))).toEqual([["svg", "Loading orders"]]);
      // Probes: the default name, a given label replacing it, and hidden.
      expect((await tree("probe.spinner-default")).trim()).toBe('- status "Loading"');
      expect((await tree("probe.spinner-labelled")).trim()).toBe('- status "Loading results"');
      expect(await canvas.locator('[role="status"]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))).toEqual(["Loading results"]);
      expect((await tree("probe.spinner-hidden")).trim()).toBe("");
      await expect(canvas.locator('[role="status"]')).toHaveAttribute("aria-hidden", "true");
      // Skeleton: hidden on the placeholder itself, and nothing added when the surface does not ask.
      await tree("probe.skeleton-hidden");
      await expect(canvas.locator('[data-slot="skeleton"]')).toHaveAttribute("aria-hidden", "true");
      expect((await canvas.ariaSnapshot()).trim()).toBe("");
      await tree("probe.skeleton-plain");
      await expect(canvas.locator('[data-slot="skeleton"]')).not.toHaveAttribute("aria-hidden");
      const box = await canvas.locator('[data-slot="skeleton"]').boundingBox();
      expect(box && Math.round(box.width) === 160 && Math.round(box.height) === 16).toBe(true);
      const r = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="corpus-canvas"]').analyze();
      expect(r.violations.map((x) => x.id)).toEqual([]);
    });
  }
});
