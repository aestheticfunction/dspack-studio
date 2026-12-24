// Shared by this increment's probes. They run on loopback only, on a built artifact, with disposable projects written into a fresh browser
// profile's localStorage. LOOPBACK is checked: no probe can be pointed at a live site.
import { chromium } from "@playwright/test";

export const BASE = process.env.PDS_BASE ?? "http://127.0.0.1:4801";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE)) throw new Error("loopback only: destructive actions are never tried on a live site");

export const SIZES = ["280x653", "320x568", "360x640", "375x548", "390x844", "412x915", "540x720", "600x960", "640x360", "768x1024", "844x390", "1024x480", "1024x768", "1280x720", "1440x900", "1920x1080", "2560x1440"];
export const sizeOf = (s) => ({ width: Number(s.split("x")[0]), height: Number(s.split("x")[1]) });

/** Three disposable projects, each with a kept journey and an authored example of its own, and a longer description on one. */
export const PROJECTS = [
  { id: "pds-a", name: "Disposable A", description: "" },
  { id: "pds-b", name: "Disposable B", description: "A longer description, so that this card is taller than the ones beside it and they have room to spare above their buttons." },
  { id: "pds-c", name: "Disposable C", description: "Short." },
];
export async function open(browser, size, { touch = false, reducedMotion = "no-preference", projects = PROJECTS, ...more } = {}) {
  const context = await browser.newContext({ viewport: sizeOf(size), hasTouch: touch, reducedMotion, ...more });
  const page = await context.newPage();
  await page.goto(`${BASE}/`);
  await seed(page, projects);
  return page;
}
export async function seed(page, projects = PROJECTS) {
  await page.evaluate((ps) => {
    localStorage.clear();
    const now = Date.now();
    localStorage.setItem("composer.projects.v1", JSON.stringify(ps.map((p, i) => ({ ...p, source: { kind: "reference", referenceId: "shadcn" }, createdAt: now - 1e6, updatedAt: now - 1e6, lastOpenedAt: now - 1e6 - i * 1000 }))));
    for (const p of ps) {
      localStorage.setItem(`composer.project.flows.${p.id}`, JSON.stringify([{ id: `flow.${p.id}`, name: `Journey of ${p.name}`, steps: [{ id: "s1", title: "One", surfaceId: "ex.delete-account-confirmation", terminal: true }] }]));
    }
  }, projects);
  await page.reload();
  await page.getByTestId("projects-grid").waitFor();
  await page.evaluate(() => document.fonts.ready);
}
export const held = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]").map((p) => p.id));
export const REMOVE = (id) => `[data-testid="project-delete-${id}"]`;
export const ACTING = (id) => `[data-testid="project-delete-confirm-${id}"]`;
export const frames = (page, n = 3) => page.evaluate((k) => new Promise((done) => { const step = (left) => (left ? requestAnimationFrame(() => step(left - 1)) : done()); step(k); }), n);
export const box = (page, q) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || getComputedStyle(e).visibility === "hidden") return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, q);
/** How far apart two boxes are along each axis: negative where they share that much. */
export const gaps = (a, b) => ({ across: Math.max(a.left - b.right, b.left - a.right), down: Math.max(a.top - b.bottom, b.top - a.bottom) });
export const r1 = (n) => Math.round(n * 10) / 10;
export const maxScroll = (page) => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
export const scrollTo = async (page, y) => { await page.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await frames(page, 2); };
/** One tap of a given contact radius at a point. Radius 1 is Playwright's own tap. */
export async function tap(page, x, y, radius = 1, held = 60) {
  if (radius === 1) return page.touchscreen.tap(x, y);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 1 }] });
  await page.waitForTimeout(held);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}
export const launch = () => chromium.launch();
