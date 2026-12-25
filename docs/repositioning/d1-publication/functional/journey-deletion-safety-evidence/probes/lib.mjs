// Shared by PJS-1's probes. Loopback only, on a built artifact, with one disposable project and its journeys written into a fresh browser profile's
// localStorage. LOOPBACK is checked: no probe can be pointed at a live site.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/dspack-studio/package.json")("@playwright/test");
export const BASE = process.env.PJS_BASE ?? "http://127.0.0.1:4401";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE)) throw new Error("loopback only: destructive actions are never tried on a live site");
export const EXPERIMENTAL = process.env.PJS_BUILD === "experimental";
export const sizeOf = (s) => ({ width: Number(s.split("x")[0]), height: Number(s.split("x")[1]) });
export const PROJECT = "pjs-disposable";
export const FLOWS_KEY = `composer.project.flows.${PROJECT}`;
const step = (id, title, surfaceId, more = {}) => ({ id: `step.${id}`, title, surfaceId, ...more });
export const LONG = "Return a damaged order, choose a refund or a replacement, and follow the parcel until it is back at the warehouse";
export const JOURNEYS = [
  { id: "flow.checkout", name: "Checkout", description: "Pay for an order.", steps: [step("review", "Review the order", "ex.order-detail-summary", { advanceOn: ["continue"] }), step("delete", "Delete the account", "ex.delete-account-confirmation"), step("later", "Say thank you", "")] },
  { id: "flow.returns", name: "Returns", steps: [step("one", "Delete the account", "ex.delete-account-confirmation", { terminal: true })] },
  { id: "flow.long", name: LONG, steps: [step("a", "Choose the order that arrived damaged", "ex.order-detail-summary"), step("b", "Say what is wrong with it", "ex.order-detail-summary"), step("c", "Choose a refund or a replacement", "ex.delete-account-confirmation"), step("d", "Print the label", ""), step("e", "Done", "", { terminal: true })] },
  { id: "flow.empty", name: "Empty", steps: [] },
];
export async function open(browser, size, { touch = false, reducedMotion = "no-preference", journeys = JOURNEYS, view = "preview", ...more } = {}) {
  const context = await browser.newContext({ viewport: sizeOf(size), hasTouch: touch, reducedMotion, ...more });
  const page = await context.newPage();
  page.on("dialog", (d) => { console.log("DIALOG", d.message()); void d.dismiss(); });
  await page.goto(`${BASE}/`);
  await seed(page, journeys, view);
  return page;
}
export async function seed(page, journeys = JOURNEYS, view = "preview") {
  await page.evaluate(([id, js]) => {
    localStorage.clear();
    const now = Date.now();
    localStorage.setItem("composer.projects.v1", JSON.stringify([{ id, name: "Disposable", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: now, updatedAt: now, lastOpenedAt: now }]));
    localStorage.setItem("composer.lastProject.v1", id);
    localStorage.setItem(`composer.project.flows.${id}`, JSON.stringify(js));
  }, [PROJECT, journeys]);
  await page.reload();
  if (EXPERIMENTAL) {
    await page.getByTestId("nav-build").click();
    const details = page.getByTestId("bw-older-pages");
    await page.getByTestId("bw-toggle-list").or(details).first().waitFor();
    if (!(await details.isVisible())) await page.getByTestId("bw-toggle-list").click();
    if (!(await details.getByTestId("bw-open-preview").isVisible())) await details.locator("summary").click();
    await details.getByTestId("bw-open-preview").click();
  } else await page.getByTestId(view === "flows" ? "nav-flows" : "nav-preview").click();
  await page.getByTestId("preview-flows").waitFor();
  await page.evaluate(() => document.fonts.ready);
}
export const held = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "[]").map((f) => f.id), FLOWS_KEY);
export const stored = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
export const DELETE = (id) => `[data-testid="flow-delete-${id}"]`;
export const ACTING = (id) => `[data-testid="flow-delete-confirm-${id}"]`;
export const pick = (page, id) => page.getByTestId(`flow-${id}`).click();
export const frames = (page, n = 3) => page.evaluate((k) => new Promise((done) => { const s = (left) => (left ? requestAnimationFrame(() => s(left - 1)) : done()); s(k); }), n);
export const box = (page, q) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || getComputedStyle(e).visibility === "hidden") return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, q);
export const r1 = (n) => Math.round(n * 10) / 10;
export const launch = () => chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
export async function tap(page, x, y, radius = 1, hold = 40) {
  if (radius === 1) return page.touchscreen.tap(x, y);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 1 }] });
  if (hold) await page.waitForTimeout(hold);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}
