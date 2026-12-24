// The review's own library for its probes of Project Deletion Safety (IS-RL-10), written for this review and sharing
// nothing with the candidate's probes. Loopback only: every probe here removes disposable projects, written into a
// fresh browser profile's storage, on a built artifact served from a directory. Nothing here can be aimed at a live site.
import { chromium } from "@playwright/test";
import { appendFileSync } from "node:fs";

export const BASE = process.env.RV_BASE ?? "";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(BASE)) throw new Error("RV_BASE must be http://127.0.0.1:<port>: loopback only");
export const LABEL = process.env.RV_LABEL ?? "unnamed";
const OBS = process.env.RV_OBS;
/** One observation, as a JSON line, when RV_OBS names a file. */
export const note = (o) => { if (OBS) appendFileSync(OBS, JSON.stringify({ artifact: LABEL, ...o }) + "\n"); };
export const say = (s) => console.log(s);

/** The seventeen sizes the pull request reports, and five of the review's own (two in the 488 to 552 px band). */
export const REPORTED = ["280x653", "320x568", "360x640", "375x548", "390x844", "412x915", "540x720", "600x960", "640x360", "768x1024", "844x390", "1024x480", "1024x768", "1280x720", "1440x900", "1920x1080", "2560x1440"];
export const OWN = ["500x800", "544x700", "915x412", "1366x768", "3840x2160"];
export const dims = (s) => ({ width: Number(s.split("x")[0]), height: Number(s.split("x")[1]) });

const T0 = 1_780_000_000_000; // a fixed time, so that two artifacts given the same seed can be compared byte for byte
/** Five disposable projects: names and descriptions of different lengths, so that the cards differ in height and wrap. */
export const FIVE = [
  { id: "rv-one", name: "Review one", description: "" },
  { id: "rv-two", name: "Review two has a considerably longer name than the others do", description: "A description long enough to wrap over several lines in a narrow card, so that this card is taller than its neighbours and its buttons stand lower than theirs." },
  { id: "rv-three", name: "Supercalifragilisticexpialidocious-unbroken-name-0123456789", description: "Short." },
  { id: "rv-four", name: "R4", description: "" },
  { id: "rv-five", name: "Review five", description: "Last." },
];
export const THREE = FIVE.slice(0, 3);
export const TWO = FIVE.slice(0, 2);
export const ONE = FIVE.slice(0, 1);

/** Write the projects and records of each kind the default build keeps under a project's id, then load the page. */
export async function seed(page, projects = FIVE, { last = null } = {}) {
  await page.evaluate(({ ps, t0, last }) => {
    localStorage.clear(); sessionStorage.clear();
    localStorage.setItem("composer.projects.v1", JSON.stringify(ps.map((p, i) => ({ ...p, source: { kind: "reference", referenceId: "shadcn" }, createdAt: t0, updatedAt: t0, lastOpenedAt: t0 - i * 1000 }))));
    for (const p of ps) {
      localStorage.setItem(`composer.project.flows.${p.id}`, JSON.stringify([{ id: `flow.${p.id}`, name: `Journey of ${p.name}`, steps: [{ id: "s1", title: "One", surfaceId: "ex.delete-account-confirmation", terminal: true }] }]));
      // A marker record of a kind removal clears by key (the build's own content is not needed to see that it goes or stays).
      localStorage.setItem(`composer.project.blocks.${p.id}`, JSON.stringify({ marker: `provenance of ${p.id}` }));
    }
    localStorage.setItem("rv.unrelated", "a record that belongs to no project");
    if (last) localStorage.setItem("composer.lastProject.v1", last);
  }, { ps: projects, t0: T0, last });
  await page.reload();
  await page.getByTestId("projects-grid").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await frames(page);
}
export const frames = (page, n = 2) => page.evaluate((k) => new Promise((done) => { const f = (left) => (left ? requestAnimationFrame(() => f(left - 1)) : done()); f(k); }), n);

/** Everything the origin stores: localStorage, sessionStorage, every IndexedDB store, and the cookies. */
export async function stored(page) {
  const s = await page.evaluate(async () => {
    const all = (st) => Object.fromEntries(Object.keys(st).sort().map((k) => [k, st.getItem(k)]));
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
  return s;
}
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Which keys differ between two readings of the storage. */
export function differing(a, b) {
  const out = [];
  for (const part of ["local", "session", "idb"]) for (const k of new Set([...Object.keys(a[part]), ...Object.keys(b[part])])) if (a[part][k] !== b[part][k]) out.push(`${part}:${k}${k in b[part] ? (k in a[part] ? " changed" : " added") : " gone"}`);
  if (a.cookie !== b.cookie) out.push("cookie");
  return out;
}
export const listed = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]").map((p) => p.id));

export const REMOVE = (id) => `[data-testid="project-delete-${id}"]`;
export const ACTS = (id) => `[data-testid="project-delete-confirm-${id}"]`; // the button that removes: "Really remove?" at main, "Remove it" at the head
/** A shown element's box in the layout viewport, or null. */
export const rect = (page, q) => page.evaluate((s) => {
  const e = document.querySelector(s);
  if (!e || getComputedStyle(e).visibility === "hidden") return null;
  const r = e.getBoundingClientRect();
  return r.width && r.height ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null;
}, q);
export const open = (page, id) => rect(page, ACTS(id)).then((r) => r !== null);
/** Whichever question is open, by its removing button. */
export const anyOpen = (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid^="project-delete-confirm-"]')].map((e) => e.getAttribute("data-testid").replace("project-delete-confirm-", "")));

/** Close any question by the means both artifacts have: a press on the bare page corner; then check. */
export async function shut(page) {
  if ((await anyOpen(page)).length === 0) return;
  await page.keyboard.press("Escape");
  if ((await anyOpen(page)).length) { await page.mouse.click(1, 1); await frames(page); }
  if ((await anyOpen(page)).length) { await page.evaluate(() => document.querySelector("h1, h2")?.click()); await frames(page); }
}

/** One touch with a contact of the given radius, held for `ms`. Radius 0 is Playwright's own tap. */
export async function touch(page, x, y, radius = 0, ms = 45) {
  if (!radius) return page.touchscreen.tap(x, y);
  const cdp = await cdpOf(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 7 }] });
  await page.waitForTimeout(ms);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
const sessions = new WeakMap();
export async function cdpOf(page) {
  if (!sessions.has(page)) sessions.set(page, await page.context().newCDPSession(page));
  return sessions.get(page);
}

/** Record, in the page, what every click reached: for telling what a repeated press did besides removing. */
export async function watchClicks(page) {
  await page.evaluate(() => {
    window.__rv = [];
    document.addEventListener("click", (e) => {
      const t = e.target instanceof Element ? e.target.closest("button, a, input, [role=button]") ?? e.target : null;
      window.__rv.push(t ? (t.getAttribute("data-testid") ?? `${t.tagName.toLowerCase()}:${(t.textContent ?? "").trim().slice(0, 24)}`) : "?");
    }, true);
  });
}
export const clicksSeen = (page) => page.evaluate(() => { const c = window.__rv ?? []; window.__rv = []; return c; });

// This session's Chromium (the environment's own build; the repository's pinned build is not installed here): README, "Browser".
export const EXECUTABLE = process.env.RV_CHROMIUM ?? "/opt/pw-browsers/chromium_headless_shell";
export const launch = (more = {}) => chromium.launch({ executablePath: EXECUTABLE, ...more });
export const r1 = (n) => Math.round(n * 10) / 10;
export const args = (i, d) => (process.argv[i] && process.argv[i] !== "-" ? process.argv[i].split(",") : d);
