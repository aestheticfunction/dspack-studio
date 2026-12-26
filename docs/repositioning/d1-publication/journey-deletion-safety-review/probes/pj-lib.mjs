// PJS-1 independent review: the review's own library. Written for this review; it shares nothing with the candidate's
// spec or probes. Loopback only: every probe deletes disposable journeys of a disposable project, written into a fresh
// browser profile's storage, on a built artifact served from a directory. Nothing here can be aimed at a deployed site.
import { createRequire } from "node:module";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
const require = createRequire(process.env.RV_REQUIRE ?? "/home/user/dspack-studio/.wt-cand/package.json");
const { chromium } = require("@playwright/test");

export const BASE = process.env.RV_BASE ?? "";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(BASE)) throw new Error("RV_BASE must be http://127.0.0.1:<port>: loopback only");
/** What is under test, as "<build variant>@<commit>": written into every observation and onto every screenshot. */
export const LABEL = process.env.RV_LABEL ?? "unnamed";
const OBS = process.env.RV_OBS;
if (OBS) mkdirSync(dirname(OBS), { recursive: true });
export const note = (o) => { if (OBS) appendFileSync(OBS, JSON.stringify({ artifact: LABEL, ...o }) + "\n"); };
export const say = (s) => console.log(s);
export const EXECUTABLE = process.env.RV_CHROMIUM ?? "/opt/pw-browsers/chromium_headless_shell";
export const launch = (more = {}) => chromium.launch({ executablePath: EXECUTABLE, ...more });
export const dims = (s) => ({ width: Number(s.split("x")[0]), height: Number(s.split("x")[1]) });
export const r1 = (n) => Math.round(n * 10) / 10;
export const args = (i, d) => (process.argv[i] && process.argv[i] !== "-" ? process.argv[i].split(",") : d);

const [ORDER, ACCOUNT] = ["ex.order-detail-summary", "ex.delete-account-confirmation"];
const st = (id, title, surfaceId, more = {}) => ({ id: `step.${id}`, title, surfaceId, ...more });
/** The review's own journeys: names, lengths and step counts differ from the candidate's fixtures. */
export const SIGNUP = { id: "flow.rv-signup", name: "Sign up", steps: [st("s1", "Read the summary", ORDER, { advanceOn: ["continue"] }), st("s2", "Confirm", ACCOUNT, { terminal: true })] };
export const REFUND = { id: "flow.rv-refund", name: "Ask for a refund on an order that arrived late, from the first message to the money back in the account", description: "A long one.", steps: [st("r1", "Find the order", ORDER), st("r2", "Say when it arrived", ORDER), st("r3", "Ask for the money", ACCOUNT), st("r4", "Wait", ""), st("r5", "Money back", "", { terminal: true })] };
export const NOTHING = { id: "flow.rv-nothing", name: "Nothing yet", steps: [] };
export const CLOSE = { id: "flow.rv-close", name: "Close the account", steps: [st("c1", "Are you sure", ACCOUNT, { terminal: true })] };
export const ZED = { id: "flow.rv-zed", name: "Zed", steps: [st("z1", "A", ORDER), st("z2", "B", ACCOUNT), st("z3", "C", ORDER), st("z4", "D", ACCOUNT)] };
export const FIVE = [SIGNUP, REFUND, NOTHING, CLOSE, ZED];
/** Fourteen journeys, so that the row runs to many lines and "delete" stands low on the page. */
export const MANY = [...FIVE, ...Array.from({ length: 9 }, (_, i) => ({ id: `flow.rv-more-${i}`, name: `Another journey number ${i + 1} with a name of some length`, steps: [st(`m${i}`, "Only step", ORDER)] }))];
export const PROJECT = "rv-journeys";
export const FLOWS_KEY = `composer.project.flows.${PROJECT}`;
const T0 = 1_780_000_000_000;

export const frames = (page, n = 2) => page.evaluate((k) => new Promise((done) => { const f = (left) => (left ? requestAnimationFrame(() => f(left - 1)) : done()); f(k); }), n);

/** Preview, in any of the three builds: the toolbar's Preview where there is one, else through Build's older pages. */
export async function toPreview(page) {
  await page.getByTestId("nav-build").waitFor({ timeout: 30_000 });
  const direct = page.getByTestId("nav-preview");
  if (!(await direct.isVisible())) {
    await page.getByTestId("nav-build").click();
    await frames(page, 3);
  }
  if (await direct.isVisible()) await direct.click();
  else {
    const details = page.getByTestId("bw-older-pages");
    await page.getByTestId("bw-toggle-list").or(details).first().waitFor({ timeout: 30_000 });
    if (!(await details.isVisible())) await page.getByTestId("bw-toggle-list").click();
    if (!(await details.getByTestId("bw-open-preview").isVisible())) await details.locator("summary").click();
    await details.getByTestId("bw-open-preview").click();
  }
  await page.getByTestId("preview-flows").waitFor({ timeout: 30_000 });
}

/** Write the disposable project and its journeys, load, go to Preview, and start recording what every click reaches. */
export async function seed(page, journeys = FIVE) {
  await page.goto(`${BASE}/`);
  await page.evaluate(([pid, js, t0]) => {
    localStorage.clear(); sessionStorage.clear();
    const mk = (id, name, i) => ({ id, name, description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: t0, updatedAt: t0, lastOpenedAt: t0 - i * 1000 });
    localStorage.setItem("composer.projects.v1", JSON.stringify([mk(pid, "Review journeys", 0), mk("rv-bystander", "Bystander", 1)]));
    localStorage.setItem("composer.lastProject.v1", pid);
    localStorage.setItem(`composer.project.flows.${pid}`, js);
    localStorage.setItem("composer.project.flows.rv-bystander", JSON.stringify([{ id: "flow.bystander", name: "Bystander journey", steps: [{ id: "step.b", title: "B", surfaceId: "ex.order-detail-summary" }] }]));
    localStorage.setItem("rv.unrelated", "a record that belongs to no project");
  }, [PROJECT, JSON.stringify(journeys), T0]);
  await page.reload();
  await toPreview(page);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await watchClicks(page);
  await frames(page, 3);
}

/** Everything the origin stores: localStorage, sessionStorage, every IndexedDB store, cookies. */
export async function stored(page) {
  return page.evaluate(async () => {
    const all = (s) => Object.fromEntries(Object.keys(s).sort().map((k) => [k, s.getItem(k)]));
    const idb = {};
    for (const { name } of await indexedDB.databases()) {
      if (!name) continue;
      const db = await new Promise((ok, ko) => { const q = indexedDB.open(name); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); });
      for (const store of [...db.objectStoreNames]) {
        const read = (f) => new Promise((ok, ko) => { const q = f(db.transaction(store).objectStore(store)); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); });
        idb[`${name}/${store}`] = JSON.stringify([await read((o) => o.getAllKeys()), await read((o) => o.getAll())]);
      }
      db.close();
    }
    return { local: all(localStorage), session: all(sessionStorage), idb, cookie: document.cookie };
  });
}
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function differing(a, b) {
  const out = [];
  for (const part of ["local", "session", "idb"]) for (const k of new Set([...Object.keys(a[part]), ...Object.keys(b[part])])) if (a[part][k] !== b[part][k]) out.push(`${part}:${k}${k in b[part] ? (k in a[part] ? " changed" : " added") : " gone"}`);
  if (a.cookie !== b.cookie) out.push("cookie");
  return out;
}
export const journeysHeld = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "[]").map((f) => f.id), FLOWS_KEY);

export const DELETE = (id) => `[data-testid="flow-delete-${id}"]`;
export const KEEP = (id) => `[data-testid="flow-keep-${id}"]`;
export const ACTS = (id) => `[data-testid="flow-delete-confirm-${id}"]`;
/** A shown element's box in the layout viewport, or null when absent or hidden. */
export const rect = (page, q) => page.evaluate((s) => {
  const e = document.querySelector(s);
  if (!e || getComputedStyle(e).visibility === "hidden") return null;
  const r = e.getBoundingClientRect();
  return r.width && r.height ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } : null;
}, q);
export const asking = (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid^="flow-delete-confirm-"]')].map((e) => e.getAttribute("data-testid").replace("flow-delete-confirm-", "")));
export const pick = (page, id) => page.locator(`[data-testid="flow-${id}"]`).click();
export const scrollOf = (page) => page.evaluate(() => { const v = visualViewport; return { x: scrollX, y: scrollY, vx: v.offsetLeft, vy: v.offsetTop, scale: v.scale, vw: v.width, vh: v.height, max: document.documentElement.scrollHeight - innerHeight }; });

/** Record what every click reached: the control's test id or its words, "-" for none; and where, in the layout viewport. */
export async function watchClicks(page) {
  await page.evaluate(() => {
    window.__rv = [];
    document.addEventListener("click", (e) => {
      const t = e.target instanceof Element ? e.target.closest("button, a, input, select, textarea, summary, label, [role=button]") : null;
      window.__rv.push({ c: t ? (t.getAttribute("data-testid") ?? `${t.tagName.toLowerCase()}:${(t.textContent ?? "").trim().slice(0, 28)}`) : "-", x: Math.round(e.clientX * 10) / 10, y: Math.round(e.clientY * 10) / 10 });
    }, true);
  });
}
export const clicks = (page) => page.evaluate(() => (window.__rv ?? []).splice(0));

const sessions = new WeakMap();
export async function cdpOf(page) {
  if (!sessions.has(page)) sessions.set(page, await page.context().newCDPSession(page));
  return sessions.get(page);
}
/** One mouse press at a point, held `hold` ms, through the DevTools protocol. With wait=false nothing is awaited between
 *  press and release, and the caller may send the next press before this one has been taken. */
export async function mousePress(page, x, y, hold = 0, wait = true) {
  const cdp = await cdpOf(page);
  const sent = [cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y })];
  sent.push(cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 }));
  if (hold) { await Promise.all(sent); await page.waitForTimeout(hold); }
  sent.push(cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 }));
  return wait ? Promise.all(sent) : sent;
}
/** One touch at a point with a contact of the given radius, held `hold` ms. */
export async function touchPress(page, x, y, radius = 1, hold = 0, wait = true) {
  const cdp = await cdpOf(page);
  const sent = [cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 3 }] })];
  if (hold) { await Promise.all(sent); await page.waitForTimeout(hold); }
  sent.push(cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }));
  return wait ? Promise.all(sent) : sent;
}
/** `n` presses at one point of the screen, `gap` ms apart. gap 0: all sent without waiting for any to be taken. */
export async function pressTimes(page, how, x, y, n, gap, hold = 0) {
  const one = (wait) => (how === "mouse" ? mousePress(page, x, y, hold, wait) : touchPress(page, x, y, how === "contact" ? 16 : 1, hold, wait));
  if (gap === 0 && !hold) { const all = []; for (let i = 0; i < n; i++) all.push(...(await one(false))); await Promise.all(all); }
  else for (let i = 0; i < n; i++) { await one(true); if (i < n - 1 && gap) await page.waitForTimeout(gap); }
  await frames(page, 3);
}

/** A screenshot that says in itself which build and commit it shows: a caption drawn over the page's corner for the
 *  moment of the picture and taken away again (it takes no press and moves nothing). */
export async function picture(page, file, what) {
  mkdirSync(dirname(file), { recursive: true });
  await page.evaluate(([label, what]) => {
    const c = document.createElement("div"), v = visualViewport;
    c.id = "rv-caption";
    // In the corner of what is seen, at a size that reads the same on a pinched page.
    c.style.cssText = `position:absolute;left:${v.pageLeft}px;top:${v.pageTop}px;width:${v.width}px;box-sizing:border-box;z-index:2147483647;pointer-events:none;background:#111;color:#fff;font:${11 / v.scale}px/1.35 monospace;padding:${4 / v.scale}px ${6 / v.scale}px;white-space:pre-wrap;text-align:right`;
    c.textContent = `${label}\n${what}`;
    document.documentElement.append(c);
  }, [LABEL, what]);
  await page.screenshot({ path: file });
  await page.evaluate(() => document.getElementById("rv-caption")?.remove());
}
