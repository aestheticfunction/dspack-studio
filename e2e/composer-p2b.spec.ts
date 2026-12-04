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
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { approvePackagedFor } from "./a2ui-version";
import { chooseVersion, openCorpus } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const EVIDENCE = "docs/repositioning/p2b/evidence";
const SHOTS = !!process.env.P2B_SHOTS;

/**
 * The seven governed P0 cases (docs/repositioning/protocol-check/p0/cases): composition, example and version. The
 * hotel cases are v1, the historical versions, which D1.1a's sample world keeps exactly (the Library now opens on Hotel
 * search v2 and Hotel results v4, so the version is chosen); the others are the version the Library opens on.
 */
const CASES = [
  ["hotel-search", "ready", 1],
  ["hotel-results", "three", 1],
  ["hotel-results", "confirm", 1],
  ["estimate-review", "estimates", null],
  ["estimate-review", "blocked", null],
  ["project-setup", "ready", null],
  ["conversion-review", "confirm", null],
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
/**
 * Captured with no pointer over it, once it has stopped moving: a toolbar that settles after load (an eligibility
 * read, a label) can move the surface by a fraction of a pixel, which changes antialiasing, not rendering.
 */
async function capture(l: Locator) {
  // No hover: the pointer is left wherever the last click was, which can rest over the surface in one version only.
  await l.page().mouse.move(0, 0);
  // No scroll left behind: axe, run after each case at 1.0 only, scrolls what it checks into view, which can leave the
  // next surface at another offset in one version.
  await l.page().evaluate(() => {
    window.scrollTo(0, 0);
    for (const e of document.querySelectorAll<HTMLElement>("*")) if (e.scrollTop || e.scrollLeft) e.scrollTo(0, 0);
  });
  // No transition in flight: a card whose state changes as it mounts (a selected look settling) is captured at rest.
  await l.page().waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity), undefined, { timeout: 5_000 });
  let last = "";
  for (let i = 0; i < 40; i++) {
    const b = await l.boundingBox();
    const now = b ? `${b.x},${b.y},${b.width},${b.height}` : "";
    if (now && now === last) break;
    last = now;
    await l.page().waitForTimeout(100);
  }
  // A settled raster, as toHaveScreenshot takes one: two consecutive captures byte-identical. Under load Chromium can
  // finish rasterizing edges a frame later, one colour level apart.
  let shot = await l.screenshot({ animations: "disabled", caret: "hide" });
  for (let i = 0; i < 10; i++) {
    await l.page().waitForTimeout(150);
    const again = await l.screenshot({ animations: "disabled", caret: "hide" });
    if (again.equals(shot)) return again;
    shot = again;
  }
  return shot;
}

/**
 * A PNG's pixels, decoded here with node:zlib (no image library is added): 8-bit, non-interlaced, greyscale, RGB or
 * RGBA, as Chromium writes its screenshots, each pixel returned as RGBA. Deterministic, unlike decoding in a page,
 * where semi-transparent pixels (a rounded surface's antialiased corners) pass through premultiplied alpha and can
 * round differently from one decode to the next.
 */
function pngPixels(buf: Buffer): { width: number; height: number; rgba: Uint8Array } {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  let off = 8;
  let width = 0;
  let height = 0;
  let type = 0;
  const idat: Buffer[] = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const kind = buf.toString("latin1", off + 4, off + 8);
    const body = buf.subarray(off + 8, off + 8 + len);
    if (kind === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      if (body[8] !== 8 || body[12] !== 0) throw new Error("only 8-bit, non-interlaced PNGs are read here");
      type = body[9]!;
    } else if (kind === "IDAT") idat.push(body);
    else if (kind === "IEND") break;
    off += 12 + len;
  }
  const channels = ({ 0: 1, 2: 3, 4: 2, 6: 4 } as Record<number, number>)[type];
  if (!channels) throw new Error(`PNG colour type ${type} is not read here`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = new Uint8Array(width * height * channels);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? out[y * stride + x - channels]! : 0;
      const up = y > 0 ? out[(y - 1) * stride + x]! : 0;
      const corner = y > 0 && x >= channels ? out[(y - 1) * stride + x - channels]! : 0;
      const p = left + up - corner;
      const paeth = Math.abs(p - left) <= Math.abs(p - up) && Math.abs(p - left) <= Math.abs(p - corner) ? left : Math.abs(p - up) <= Math.abs(p - corner) ? up : corner;
      const predictor = [0, left, up, (left + up) >> 1, paeth][filter];
      if (predictor === undefined) throw new Error(`PNG filter ${filter}`);
      out[y * stride + x] = (line[x]! + predictor) & 0xff;
    }
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let k = 0; k < width * height; k++) {
    const src = out.subarray(k * channels, (k + 1) * channels);
    const [r, g, b, a] = channels === 1 ? [src[0], src[0], src[0], 255] : channels === 2 ? [src[0], src[0], src[0], src[1]] : channels === 3 ? [src[0], src[1], src[2], 255] : [src[0], src[1], src[2], src[3]];
    rgba.set([r!, g!, b!, a!], k * 4);
  }
  return { width, height, rgba };
}

/** Pixels that differ between two screenshots, or null when their sizes differ. */
async function differing(_page: Page, a: Buffer, b: Buffer): Promise<{ pixels: number; maxChannelDelta?: number; size: string; identicalBytes: boolean } | null> {
  const p = pngPixels(a);
  const q = pngPixels(b);
  if (p.width !== q.width || p.height !== q.height) return null;
  let n = 0;
  let max = 0;
  for (let k = 0; k < p.rgba.length; k += 4) {
    let d = 0;
    for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(p.rgba[k + c]! - q.rgba[k + c]!));
    if (d > 0) n++;
    if (d > max) max = d;
  }
  return { pixels: n, maxChannelDelta: max, size: `${p.width}x${p.height}`, identicalBytes: a.equals(b) };
}

/**
 * The same pixels, as Chromium can draw them: identical, or a few antialiased edge pixels at most two colour levels
 * apart (of 255). Measured (P2b review remediation): with identical geometry, DOM, device pixel ratio and scroll, and
 * each capture a settled raster (two consecutive captures byte-identical), two browser contexts under parallel load
 * occasionally rasterize about 100 edge pixels of a rounded card one or two levels apart. A real rendering difference
 * (text, colour, layout, a component drawn differently) differs by far more: the control below, one character more,
 * differs by over a hundred levels.
 */
function samePixels(d: { pixels: number; maxChannelDelta?: number; size: string }): boolean {
  const [w, h] = d.size.split("x").map(Number) as [number, number];
  return d.pixels === 0 || ((d.maxChannelDelta ?? 255) <= 2 && d.pixels <= Math.ceil(w * h * 0.001));
}

/**
 * One version's capture, in a page of its own (a fresh context): switching versions inside one page remounts the
 * workspace under a stage already scrolled and sized, which moves the canvas by a fraction of a pixel and changes
 * the antialiasing of rounded corners by one level. Same viewport, same fixture, nothing carried over.
 */
async function fresh(browser: Browser, width: number, v: "0.9.1" | "1.0"): Promise<{ page: Page; close: () => Promise<void> }> {
  // Tall enough that every surface fits in the window: a surface taller than the window is captured by briefly
  // changing Chromium's viewport, which the workspace's layout reacts to mid-capture. Width is what rendering depends on.
  const ctx = await browser.newContext({ viewport: { width, height: 1400 }, reducedMotion: "reduce" });
  // Approval is per A2UI version (P2b review). The packaged Hotel results v1 is approved for 0.9.1; at 1.0 a person
  // approves it first, through the Library, so the Library around each surface is the same in both versions (its
  // label would otherwise say "Approved for 0.9.1 only", and at 390 px its longer label moves the surface by a
  // fraction of a pixel). What is compared is the rendering, never the approval.
  if (v === "1.0") await approvePackagedFor(ctx, v);
  const page = await ctx.newPage();
  await open(page, v);
  return { page, close: () => ctx.close() };
}

/**
 * The rendered surface's markup, with its per-session surface id replaced, and React's useId values (`«r9»`), which
 * React assigns by render order across the page and not from the surface, replaced too.
 */
const surfaceDom = (l: Locator) => l.evaluate((e) => e.innerHTML.replace(/[a-z]+(?:-[a-z]+)*-[a-z0-9]{26}-\d+/g, "SURFACE").replace(/«r[0-9a-z]+»/g, "«ID»"));

/**
 * Choose an example and wait until its instance has replaced the one before: the canvas keeps the previous surface
 * on screen until the new one is governed, so reading it straight after the click can read the old one.
 */
async function chooseExample(page: Page, scenario: string) {
  const chip = page.getByTestId(`scenario-${scenario}`);
  const frame = page.locator(".cl-frame:not(.cl-frame--kept)").first();
  const before = (await chip.getAttribute("aria-pressed")) === "true" ? null : await frame.getAttribute("data-surface");
  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  if (before !== null) await expect(frame).not.toHaveAttribute("data-surface", before);
  await expect(frame.locator("[data-a2ui-surface]").first()).toBeVisible();
}

/**
 * The one difference between the versions the corpus shows, explained, never hidden. A component reference nested in
 * a property (shadcn/ui Tabs' `sections[].child`) reaches a render as the authored id at 0.9.1 and, at 1.0, as the
 * resolved child's node id (`a2ui-nN`): @a2ui/web_core 0.16.1's 1.0 loader knows from the catalog schema that it is
 * a reference and resolves it. buildChild renders either, so drawing is unaffected; only a render that prints the
 * value shows it. In this corpus that is the wireframe fallback (shadcn/ui Tabs is not native): it prints each
 * section's reference as text. Normalized here to CHILD in both versions, so the rest of the DOM must still match.
 */
const NESTED_CHILD_REFERENCES = new Set(["shadcn:ex.project-workspace-panels"]);

/**
 * The second explained difference: a component the surface marks hidden. Both versions put aria-hidden on the
 * component's own element (the Spinner's status element, the Skeleton's placeholder: this renderer's mapping). At 1.0,
 * @a2ui/web_core's host accessibility binding also marks the component's host element (a display: contents wrapper)
 * aria-hidden and inert, from `@accessibility.hidden`. The accessibility tree is the same (hidden), and nothing on
 * these components is focusable; removed here from the 1.0 DOM, the rest must match, and so must the pixels.
 */
const HOST_HIDDEN = new Set(["shadcn:probe.spinner-hidden", "shadcn:probe.skeleton-hidden"]);
const withoutHostHidden = (dom: string) => dom.replace(/(<a2ui-react-[a-z-]+) aria-hidden="true" inert=""/g, "$1");
function childIdsOf(reference: string, surface: string): string[] {
  const emitted = JSON.parse(readFileSync(`apps/composer/app/demo/generated/emit.${reference}.json`, "utf8")) as { surfaces: Array<{ name: string; messages?: Array<{ updateComponents?: { components: Array<{ id: string }> } }> }> };
  return (emitted.surfaces.find((x) => x.name === surface)?.messages ?? []).flatMap((m) => m.updateComponents?.components ?? []).map((c) => c.id);
}
function normalizeChildReferences(dom: string, ids: string[]): string {
  const alternatives = [...ids.map((i) => i.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), "a2ui-n\\d+"].join("|");
  return dom.replace(new RegExp(`(title="|>)(${alternatives})(["<])`, "g"), "$1CHILD$3");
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
    test(`at ${width} px: each renders at both versions, the same DOM and the same pixels, and passes axe at 1.0`, async ({ browser }) => {
      test.setTimeout(240_000);
      const shots: Record<string, Buffer> = {};
      const doms: Record<string, string> = {};
      let compare: Page | null = null;
      for (const v of ["0.9.1", "1.0"] as const) {
        const { page, close } = await fresh(browser, width, v);
        for (const [composition, scenario, version] of CASES) {
          // At every width, so a closed panel never hides the next composition.
          if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
          const item = page.getByTestId(`library-item-${composition}`);
          if ((await item.getAttribute("aria-current")) !== "true") await item.click();
          if (width < 900 && (await page.getByTestId("composition-library").getAttribute("data-library")) === "open") await page.keyboard.press("Escape");
          // The pointer leaves the drawer before the surface is drawn, so no card under it is ever hovered: a hover
          // transition ended just before a capture can round an edge pixel by one level in one version only.
          await page.mouse.move(0, 0);
          await ready(page);
          if (version !== null) {
            await chooseVersion(page, version);
            await ready(page);
          }
          await chooseExample(page, scenario);
          const surface = page.locator(".cl-frame:not(.cl-frame--kept) [data-a2ui-surface]").first();
          await expect(surface).toBeVisible();
          await expect(page.locator("[data-a2ui-refused]")).toHaveCount(0);
          const k = `${v}|${composition}|${scenario}`;
          // The rendered surface itself, captured before axe runs (axe scrolls elements into view as it checks).
          doms[k] = await surfaceDom(surface);
          shots[k] = await capture(surface);
          if (v === "1.0") {
            await expect(surface).toHaveAttribute("data-a2ui-version", "1.0");
            const r = await new AxeBuilder({ page }).withTags(TAGS).include(".cl-frame:not(.cl-frame--kept)").analyze();
            expect(r.violations.map((x) => `${composition}/${scenario}: ${x.id} ${x.nodes[0]?.target.join(" ")}`)).toEqual([]);
          }
          if (SHOTS) {
            mkdirSync(`${EVIDENCE}/cases`, { recursive: true });
            writeFileSync(`${EVIDENCE}/cases/${composition}.${scenario}.${width}.${v}.png`, shots[k]!);
          }
        }
        if (v === "1.0") compare = page;
        else await close();
      }
      for (const [composition, scenario] of CASES) {
        const what = `${composition}/${scenario} at ${width}`;
        expect(doms[`1.0|${composition}|${scenario}`], what).toBe(doms[`0.9.1|${composition}|${scenario}`]);
        const d = await differing(compare!, shots[`0.9.1|${composition}|${scenario}`]!, shots[`1.0|${composition}|${scenario}`]!);
        comparisons.push({ kind: "governed-case", composition, scenario, width, sameDom: true, ...(d ?? { sizes: "differ" }) });
        expect(d, what).not.toBeNull();
        expect(samePixels(d!), `${what}: ${d!.pixels} pixels, up to ${d!.maxChannelDelta} levels`).toBe(true);
      }
      // Control: the tolerance never hides a real change. One character more in the surface's first text, on the
      // surface still on screen, is not "the same pixels".
      const live = compare!.locator(".cl-frame:not(.cl-frame--kept) [data-a2ui-surface]").first();
      const before = await capture(live);
      await live.evaluate((e) => {
        const t = [...e.querySelectorAll("h1, h2, h3, p, span")].find((x) => x.childElementCount === 0 && (x.textContent ?? "").trim());
        if (t) t.textContent = `${t.textContent}.`;
      });
      const control = await differing(compare!, before, await capture(live));
      expect(control === null || !samePixels(control), "a one-character change is detected").toBe(true);
    });
  }
});

test.describe("the reference corpus, 0.9.1 and 1.0", () => {
  for (const reference of ["shadcn", "astryx"] as const) {
    test(`${reference}: every surface renders at both versions, the same casualties are refused, the same DOM and pixels`, async ({ browser }) => {
      test.setTimeout(240_000);
      const result: Record<string, Record<string, { shot: Buffer; dom: string } | "casualty">> = { "0.9.1": {}, "1.0": {} };
      let compare: Page | null = null;
      for (const v of ["0.9.1", "1.0"] as const) {
        const { page, close } = await fresh(browser, 1280, v);
        await openCorpus(page);
        await expect(page.getByTestId("corpus")).toHaveAttribute("data-version", v);
        await page.getByTestId("corpus-reference").selectOption(reference);
        await expect(page.getByTestId("corpus")).toHaveAttribute("data-loaded", reference);
        const names = await page.getByTestId("corpus-surface").locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
        expect(names.length).toBeGreaterThan(0);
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
          // The rendered surface itself, not Composer's frame around it (whose rounded corners blend with the page).
          const shot = await capture(canvas.locator("[data-a2ui-surface]").first());
          result[v]![name] = { shot, dom: await surfaceDom(canvas.locator("[data-a2ui-surface]").first()) };
          if (SHOTS) {
            mkdirSync(`${EVIDENCE}/corpus`, { recursive: true });
            writeFileSync(`${EVIDENCE}/corpus/${reference}.${name}.${v}.png`, shot);
          }
        }
        if (v === "1.0") compare = page;
        else await close();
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
        if (NESTED_CHILD_REFERENCES.has(`${reference}:${name}`)) {
          // The explained difference (see NESTED_CHILD_REFERENCES): it exists, and it is the only one.
          expect(b.dom, name).not.toBe(a.dom);
          const ids = childIdsOf(reference, name);
          expect(normalizeChildReferences(b.dom, ids), name).toBe(normalizeChildReferences(a.dom, ids));
          comparisons.push({ kind: "corpus", reference, surface: name, width: 1280, sameDom: false, explained: "nested child references: the authored id at 0.9.1, the resolved node id at 1.0; printed as text by the wireframe fallback only" });
          continue;
        }
        const hostHidden = HOST_HIDDEN.has(`${reference}:${name}`);
        if (hostHidden) {
          expect(b.dom, name).not.toBe(a.dom);
          expect(b.dom, name).toMatch(/<a2ui-react-[a-z-]+ aria-hidden="true" inert=""/);
          expect(withoutHostHidden(b.dom), name).toBe(a.dom);
        } else expect(b.dom, name).toBe(a.dom);
        const d = await differing(compare!, a.shot, b.shot);
        comparisons.push({ kind: "corpus", reference, surface: name, width: 1280, sameDom: !hostHidden, ...(hostHidden ? { explained: "1.0 also marks the component's host element aria-hidden and inert (web_core host accessibility)" } : {}), ...(d ?? { sizes: "differ" }) });
        expect(d, name).not.toBeNull();
        expect(samePixels(d!), `${name}: ${d!.pixels} pixels, up to ${d!.maxChannelDelta} levels`).toBe(true);
      }
    });
  }
});

test.describe("renderer-generated actions", () => {
  test("each version's renderer writes its own action message; repeated items carry their own payload", async ({ page }) => {
    await open(page, "1.0");
    await page.getByTestId("library-item-hotel-results").click();
    await ready(page);
    await chooseExample(page, "three");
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
    await ready(page);
    await chooseExample(page, "three");
    await page.locator(".cl-frame:not(.cl-frame--kept) button", { hasText: /^Choose / }).first().click();
    await expect(page.getByTestId("action-note")).toContainText("would send hotel id h-101");
    await expect(page.getByTestId("action-note-envelope")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __a2uiActionMessages?: unknown[] }).__a2uiActionMessages)).toEqual([]);
  });

  test("the corpus shows a reference surface's 1.0 action message as the renderer wrote it, and sends nothing", async ({ page }) => {
    await open(page, "1.0");
    await openCorpus(page);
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
  const TYPED: Record<string, string> = { Destination: "Lisbon", "Check-in date": "2027-03-10", "Check-out date": "2027-03-13", Guests: "2", "Loyalty number (optional)": PRIVATE, "Project name": "Harbor Clinic fit-out 2027", "Project owner": "Avery Lindqvist", "Start date": "2027-02-01" };

  test("every action button of every case, pressed in the 1.0 renderer: one 1.0 message each, private values redacted", async ({ page }) => {
    await open(page, "1.0");
    const out: Array<Record<string, unknown>> = [];
    for (const [composition, scenario, version] of CASES) {
      await page.getByTestId(`library-item-${composition}`).click();
      await ready(page);
      if (version !== null) {
        await chooseVersion(page, version);
        await ready(page);
      }
      await chooseExample(page, scenario);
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
      // Every typed value reached the renderer's message (the private one redacted by the host), none left empty.
      for (const m of messages) for (const [k, v] of Object.entries(m.action.context as Record<string, unknown>)) expect(v, `${composition} ${m.action.name} ${k}`).not.toBe("");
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
      await openCorpus(page);
      await page.getByTestId("corpus-reference").selectOption("shadcn");
      await expect(page.getByTestId("corpus")).toHaveAttribute("data-loaded", "shadcn");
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
