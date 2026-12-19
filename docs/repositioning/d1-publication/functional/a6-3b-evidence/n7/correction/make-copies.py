# Local verification only (untracked): copies of e2e/composer-a6-3b-tabs.spec.ts, the original at a51cdd4 and the
# corrected working tree, with hooks injected into N7 that do nothing unless N7_MODE is set. Imports point at the
# repository's own helpers. The repository's files are read, never written.
import subprocess, sys
REPO = "/home/user/dspack-studio"
OUT = "/tmp/claude-0/s/011906504873/scratchpad/pw"
HOOKS = r'''
import { appendFileSync } from "node:fs";
/* ---- verification hooks (untracked copy only); no-ops unless N7_MODE is set ---- */
const MODE = process.env.N7_MODE ?? "";
const OBS_OUT = process.env.N7_OBS ?? "/tmp/claude-0/s/011906504873/scratchpad/n7c/obs.jsonl";
/** In a document whose tab's sessionStorage has n7probe = ms: its first ifAvailable look at a restore lock runs its callback ms later. */
function slowFirstLook() {
  const ms = Number(sessionStorage.getItem("n7probe") || 0);
  const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  if (!ms || !locks) return;
  const orig = locks.request.bind(locks);
  let done = false;
  locks.request = (name: unknown, a: unknown, b?: unknown) => {
    if (!done && typeof name === "string" && name.startsWith("composer.experimental.restore.") && a && typeof a === "object" && (a as { ifAvailable?: boolean }).ifAvailable) {
      done = true;
      const cb = b as (lock: unknown) => unknown;
      return orig(name, a, async (lock: unknown) => {
        if (lock) await new Promise((r) => setTimeout(r, ms));
        return cb(lock);
      });
    }
    return orig(name, a, b);
  };
}
/** NC2: in a document whose tab's sessionStorage has n7refuse, every ifAvailable look at a restore lock is refused without asking. */
function refuseRestoreLooks() {
  const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  if (!sessionStorage.getItem("n7refuse") || !locks) return;
  const orig = locks.request.bind(locks);
  locks.request = (name: unknown, a: unknown, b?: unknown) => {
    if (typeof name === "string" && name.startsWith("composer.experimental.restore.") && a && typeof a === "object" && (a as { ifAvailable?: boolean }).ifAvailable) return Promise.resolve().then(() => (b as (l: unknown) => unknown)(null));
    return orig(name, a, b);
  };
}
/** OBS: observation only; every restore-lock request, grant and callback end, with the browser's shared clock. */
function observe() {
  const w = window as unknown as Record<string, unknown>;
  const docId = Math.random().toString(36).slice(2, 8);
  w.__docId = docId;
  const now = () => Math.round((performance.timeOrigin + performance.now()) * 1000) / 1000;
  const log = (e: Record<string, unknown>) => console.log("LOCKLOG " + JSON.stringify({ t: now(), doc: docId, ...e }));
  w.__mark = (what: string) => log({ ev: "mark", what });
  const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  if (!locks) return;
  const orig = locks.request.bind(locks);
  locks.request = (name: unknown, a: unknown, b?: unknown) => {
    const cb = (typeof a === "function" ? a : b) as (lock: unknown) => unknown;
    const seq = Math.random().toString(36).slice(2, 7);
    const mine = typeof name === "string" && name.startsWith("composer.experimental.restore.");
    if (mine) log({ ev: "request", name, seq });
    const wrapped = (lock: unknown) => {
      if (mine) log({ ev: lock ? "granted" : "not-granted", name, seq });
      const r = cb(lock);
      if (mine) Promise.resolve(r).finally(() => log({ ev: "ended", name, seq })).catch(() => {});
      return r;
    };
    return typeof a === "function" ? orig(name, wrapped) : orig(name, a, wrapped);
  };
}
const LOG: Array<Record<string, unknown>> = [];
let FROM = 0;
async function injectStart(page: Page, context: BrowserContext) {
  await context.addInitScript(slowFirstLook);
  await context.addInitScript(refuseRestoreLooks);
  if (MODE.startsWith("OBS")) {
    await context.addInitScript(observe);
    context.on("console", (m) => {
      const t = m.text();
      if (t.startsWith("LOCKLOG ")) LOG.push(JSON.parse(t.slice(8)));
    });
  }
}
async function beforeBReload(b: Page) {
  if (MODE === "A4") await b.evaluate(() => sessionStorage.setItem("n7probe", "4000"));
  FROM = LOG.at(-1)?.t as number ?? 0;
}
async function beforePageShowing(b: Page, page: Page, staged: string) {
  if (MODE === "B15") await page.evaluate(() => sessionStorage.setItem("n7probe", "1500"));
  if (MODE === "NC1") await page.evaluate((id) => Object.keys(localStorage).filter((k) => k.includes(id)).forEach((k) => localStorage.removeItem(k)), staged);
  if (MODE === "NC2") await page.evaluate(() => sessionStorage.setItem("n7refuse", "1"));
  if (MODE === "NC3") await hold(b, `composer.experimental.restore.${staged}`);
}
async function afterPageShowing(page: Page) {
  await page.evaluate(() => {
    sessionStorage.removeItem("n7probe");
    sessionStorage.removeItem("n7refuse");
  });
}
async function recordLooks(page: Page, staged: string) {
  if (!MODE.startsWith("OBS")) return;
  const name = `composer.experimental.restore.${staged}`;
  const pageDoc = await page.evaluate(() => (window as unknown as { __docId: string }).__docId);
  const looks: Array<{ doc: string; seq: string; request: number; granted?: number; notGranted?: number; ended?: number }> = [];
  for (const e of LOG) {
    if (e.name !== name || (e.t as number) <= FROM) continue;
    let l = looks.find((x) => x.seq === e.seq);
    if (!l) looks.push((l = { doc: e.doc as string, seq: e.seq as string, request: e.t as number }));
    if (e.ev === "granted") l.granted = e.t as number;
    if (e.ev === "not-granted") l.notGranted = e.t as number;
    if (e.ev === "ended") l.ended = e.t as number;
  }
  const deciding = [...looks].reverse().find((l) => l.doc === pageDoc);
  const overlapping = deciding ? looks.filter((l) => l !== deciding && l.request <= (deciding.ended ?? deciding.notGranted ?? Infinity) && (l.ended ?? l.notGranted ?? Infinity) >= deciding.request).length : null;
  const before = deciding ? looks.filter((l) => l !== deciding && l.request < deciding.request) : [];
  const margin = deciding && before.length ? Math.round((deciding.request - Math.max(...before.map((l) => l.ended ?? l.notGranted ?? Infinity))) * 10) / 10 : null;
  appendFileSync(OBS_OUT, JSON.stringify({ mode: MODE, staged, pageDoc, from: FROM, raw: looks.map((l) => ({ ...l, request: Math.round(l.request - FROM), granted: l.granted && Math.round(l.granted - FROM), notGranted: l.notGranted && Math.round(l.notGranted - FROM), ended: l.ended && Math.round(l.ended - FROM) })), looks: looks.length, deciding: deciding ? (deciding.granted ? "granted" : "not-granted") : "none", overlapping, marginMs: margin }) + "\n");
}
'''
def make(src_text, kind):
    s = src_text.replace('from "./', 'from "/home/user/dspack-studio/e2e/')
    i = s.index('test.describe(')
    s = s[:i] + HOOKS + "\n" + s[i:]
    a = 'test("N7: a tab closed or reloaded before staging finished, after staging and after the commit: removed, offered back, listed", async ({ page, context }) => {\n    test.setTimeout(300_000);\n'
    assert s.count(a) == 1; s = s.replace(a, a + "    await injectStart(page, context);\n")
    a = "    await b.reload();\n"
    assert s.count(a) == 1; s = s.replace(a, "    await beforeBReload(b);\n" + a)
    show = "    await reshow(page);\n    const row" if kind == "orig" else "    await reshowOnceIdle(page, staged);\n    const row"
    assert s.count(show) == 1
    first = show.split("\n")[0] + "\n"
    s = s.replace(show, "    await beforePageShowing(b, page, staged);\n" + first + "    await afterPageShowing(page);\n    const row")
    a = '    const row = page.getByTestId("restore-row-did-not-finish");\n    await expect(row).toHaveAttribute("data-id", staged);\n'
    assert s.count(a) == 1; s = s.replace(a, a + "    await recordLooks(page, staged);\n")
    return s
orig = subprocess.run(["git", "-C", REPO, "show", "a51cdd4:e2e/composer-a6-3b-tabs.spec.ts"], capture_output=True, text=True, check=True).stdout
fixed = open(REPO + "/e2e/composer-a6-3b-tabs.spec.ts").read()
open(OUT + "/n7-orig.spec.ts", "w").write(make(orig, "orig"))
open(OUT + "/n7-fixed.spec.ts", "w").write(make(fixed, "fixed"))
print("written")
