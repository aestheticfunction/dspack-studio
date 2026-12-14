/**
 * A5 INDEPENDENT REVIEW (reviewer's probes; not part of the candidate). Privacy, consequential actions, records and
 * authority before and after a simulation, and the designer's ordinary-control journeys: an empty project, a draft
 * whose path leads to approval, a wrong-A2UI-version approval, D7, and the return to authoring. Experimental build.
 * Every probe records what the page shows; the review classifies it. No model, no request beyond the app's own files.
 */
import { writeFileSync } from "node:fs";
import type { Page, Request } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import { approve, compositionId, convert, openAgents, openScreen, SHOTS, SIGNUP, SLOTS, simState, tryIt, version } from "./a5r-common";
import { newProject, seed, start } from "./v5";
import { showInspector } from "./workspace";

const log: string[] = [];
const say = (s: string, v?: unknown) => void log.push(v === undefined ? s : `${s}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
const shot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/fn-${name}-${version()}.png` });
test.afterEach(async ({}, info) => {
  writeFileSync(`${SHOTS}/../fn-${info.title.split(":")[0]}-${version()}.log`, `${info.title} [${version()}] ${info.status}\n${log.join("\n")}\n`);
  log.length = 0;
});
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Everything this origin keeps: localStorage, sessionStorage and every IndexedDB database's every store, as text. */
async function everything(page: Page) {
  return page.evaluate(async () => {
    const out: Record<string, unknown> = { local: { ...localStorage }, session: { ...sessionStorage }, idb: {} as Record<string, unknown> };
    for (const d of await indexedDB.databases()) {
      if (!d.name) continue;
      const db = await new Promise<IDBDatabase>((res, rej) => {
        const r = indexedDB.open(d.name!);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const stores: Record<string, unknown> = {};
      for (const s of Array.from(db.objectStoreNames)) {
        stores[s] = await new Promise((res) => {
          const tx = db.transaction(s, "readonly");
          const all: unknown[] = [];
          const c = tx.objectStore(s).openCursor();
          c.onsuccess = () => {
            const cur = c.result;
            if (cur) {
              all.push({ key: cur.key, value: cur.value });
              cur.continue();
            } else res(all);
          };
          c.onerror = () => res(`error ${c.error}`);
        });
      }
      db.close();
      (out.idb as Record<string, unknown>)[d.name] = stores;
    }
    return out;
  });
}
function watch(page: Page) {
  const seen: Array<{ m: string; u: string; body: string | null }> = [];
  const on = (r: Request) => void seen.push({ m: r.method(), u: r.url(), body: r.postData() });
  page.on("request", on);
  const consoleLines: string[] = [];
  page.on("console", (m) => void consoleLines.push(`${m.type()}: ${m.text()}`));
  return { stop: () => page.off("request", on), seen, consoleLines };
}

test.describe("A5 review: privacy, consequential actions, records, and the designer's journeys", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    page.on("pageerror", (e) => say("PAGEERROR", String(e.message).slice(0, 200)));
  });

  test("P1: a private typed value, a consequential action, and everything this origin keeps or sends", async ({ page }) => {
    test.setTimeout(300_000);
    const net = watch(page);
    await start(page);
    const id = await newProject(page, "A5R privacy", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreen(page, "ex.kept-signup");
    await convert(page);
    const c = await compositionId(page, id);
    // The email made private (masked) through the input's inspector; the action carries both fields and is marked
    // consequential, through the action's inspector (the editor's own words recorded).
    await page.getByTestId("inspect-input-emailInput").click();
    await page.getByTestId("input-sensitive").check();
    await page.getByTestId("element-back").click();
    await page.getByTestId("select-mode").click();
    const canvasButton = page.locator('[data-project-canvas="composer"]').first().getByRole("button", { name: "Create account", exact: true }).first();
    const box = (await canvasButton.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByTestId("element-inspector")).toBeVisible();
    await page.getByTestId("carries-nameInput").check();
    await page.getByTestId("carries-emailInput").check();
    const consequential = page.getByTestId("action-consequential");
    say("editor: the consequential control's label and hint", await consequential.locator("xpath=ancestor-or-self::*[self::label or self::div][1]").innerText().catch(() => null));
    await consequential.click();
    await page.waitForTimeout(1500);
    const marked = await consequential.isChecked();
    say("editor: consequential checked after a click", marked);
    if (!marked) {
      say("editor: what the inspector and page say after the click", { inspector: (await page.getByTestId("element-inspector").innerText()).slice(0, 1500), alerts: await page.locator('[role="alert"], [role="status"], .cl-note').allInnerTexts() });
      await page.screenshot({ path: `${SHOTS}/fn-P1-0-consequential-not-marked-${version()}.png` });
    }
    say("editor: after marking it", await page.getByTestId("element-inspector").innerText().then((t) => t.slice(0, 900)));
    await page.getByTestId("element-back").click();
    await page.getByTestId("select-mode").click();
    await page.getByTestId("draft-run-checks").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", /pass|fail/, { timeout: 30_000 });
    say("checks after marking", await page.getByTestId("version-status").getAttribute("data-checks"));
    await approve(page);
    say("IndexedDB databases on this origin", await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name)));
    say("of them, names containing 'authority' (the A5 spec's authorityOf filter)", await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => n && n.includes("authority"))));

    await openAgents(page);
    const before = await everything(page);
    const mark = net.seen.length;
    await tryIt(page, c);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    say("step 1 in words", await page.getByTestId("sim-description").innerText());
    await page.getByTestId("sim-description-json").locator("summary").click();
    const machine = JSON.parse((await page.getByTestId("sim-description-json").locator("pre").textContent())!);
    say("machine-readable inputs", machine.inputs);
    say("machine-readable actions", machine.actions);
    await page.getByTestId("sim-description-json").locator("summary").click();
    const surface = page.getByTestId("sim-surface");
    const boxes = surface.getByRole("textbox");
    say("surface textboxes and their types", await surface.locator("input").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).type)));
    const SECRET = "ada.private.7c1f@example.com";
    const NAME = "Ada Lovelace 7c1f";
    await boxes.first().fill(NAME);
    await surface.locator("input").nth(1).fill(SECRET);
    await surface.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByTestId("sim-action-note")).toBeVisible();
    say("the press note", await page.getByTestId("sim-action-note").innerText());
    await page.getByTestId("sim-technical").locator("summary").click();
    say("technical details", await page.getByTestId("sim-technical").innerText());
    await shot(page, "P1-press-note");
    // Where the private value appears: the page's text, its markup (outside the input's own value), the live region's
    // history, storage, requests and the console.
    const where = await page.evaluate(([s, n]) => {
      const html = document.documentElement.outerHTML;
      const inputs = Array.from(document.querySelectorAll("input")).filter((i) => (i as HTMLInputElement).value === s).length;
      return { innerTextHasSecret: document.body.innerText.includes(s!), outerHTMLHasSecret: html.includes(s!), inputsHoldingIt: inputs, innerTextHasName: document.body.innerText.includes(n!), liveRegions: Array.from(document.querySelectorAll("[aria-live]")).map((e) => (e as HTMLElement).innerText).filter(Boolean) };
    }, [SECRET, NAME]);
    say("where the private value is on the page", where);
    say("the markup around each occurrence of the private value", await page.evaluate((sec) => {
      const html = document.documentElement.outerHTML;
      const out: string[] = [];
      let i = html.indexOf(sec);
      while (i >= 0 && out.length < 5) { out.push(html.slice(Math.max(0, i - 160), i + sec.length + 20)); i = html.indexOf(sec, i + 1); }
      return out;
    }, SECRET));
    const after = await everything(page);
    const dumpBefore = JSON.stringify(before);
    const dumpAfter = JSON.stringify(after);
    say("storage: private value anywhere after", dumpAfter.includes(SECRET));
    say("storage: typed name anywhere after", dumpAfter.includes(NAME));
    say("storage: unchanged by the simulation (byte-identical dump)", dumpBefore === dumpAfter);
    if (dumpBefore !== dumpAfter) {
      const keys = (o: any) => Object.keys(o.local).concat(Object.keys(o.session).map((k) => `session:${k}`));
      const changed = keys(after).filter((k) => JSON.stringify((after as any).local[k] ?? (after as any).session[k.replace("session:", "")]) !== JSON.stringify((before as any).local[k] ?? (before as any).session[k.replace("session:", "")]));
      say("storage keys that changed", changed);
      say("idb equal", JSON.stringify(before.idb) === JSON.stringify(after.idb));
    }
    const during = net.seen.slice(mark);
    say("requests made during the simulation", during.map((r) => `${r.m} ${new URL(r.u).origin === new URL(page.url()).origin ? new URL(r.u).pathname : r.u}`));
    say("requests carrying the private value or the name", during.filter((r) => (r.u + (r.body ?? "")).includes(SECRET) || (r.u + (r.body ?? "")).includes(NAME)).length);
    say("console lines carrying the private value", net.consoleLines.filter((l) => l.includes(SECRET)).length);
    say("URL", page.url());
    // A consequential press executes nothing: no commitment, no session record, no task.
    say("storage keys mentioning commitment, session or task after", Object.keys(after.local).filter((k) => /commit|session|task/i.test(k)));
    net.stop();
  });

  test("F1: an empty project: where Agents is, what it says, and where it leads", async ({ page }) => {
    test.setTimeout(180_000);
    await start(page);
    await newProject(page, "A5R empty", "astryx");
    await page.waitForTimeout(1000);
    say("on Build: anything named Agents", await page.getByText(/agents/i).allInnerTexts().catch(() => []));
    await shot(page, "F1-1-build");
    await page.getByTestId("nav-compositions").click();
    await page.waitForTimeout(1000);
    say("on Compositions: the Agents entry points", { gallery: await page.getByTestId("project-agents-open").count(), panel: await page.getByTestId("project-agents-open-panel").count(), text: await page.getByText(/agents/i).allInnerTexts().catch(() => []) });
    await shot(page, "F1-2-compositions");
    if (await page.getByTestId("project-agents-open").count()) {
      await page.getByTestId("project-agents-open").click();
      await expect(page.getByTestId("agents-view")).toBeVisible();
      await page.waitForTimeout(400);
      say("Agents, empty", await page.getByTestId("agents-view").innerText());
      say("focus on arrival", await page.evaluate(() => `${document.activeElement?.tagName} id=${document.activeElement?.id} text=${document.activeElement?.textContent?.slice(0, 40)}`));
      await shot(page, "F1-3-agents-empty");
      const a = await new AxeBuilder({ page }).include('[data-testid="agents-view"]').withTags(TAGS).analyze();
      say("axe on empty Agents", a.violations.map((v) => `${v.id}: ${v.nodes.length}`));
      await page.getByTestId("agents-back").click();
      await page.waitForTimeout(500);
      say("after Back: where", { compositions: await page.getByTestId("nav-compositions").getAttribute("aria-current"), focus: await page.evaluate(() => `${document.activeElement?.tagName} testid=${document.activeElement?.getAttribute("data-testid")} text=${document.activeElement?.textContent?.slice(0, 40)}`) });
    }
  });

  test("F2: from a kept Build screen: a draft's reason and path, approval through ordinary controls, eligibility, the simulation, and the return to authoring", async ({ page }) => {
    test.setTimeout(300_000);
    await start(page);
    const id = await newProject(page, "A5R draft", "astryx");
    await seed(page, id, { screens: [SIGNUP(), SLOTS()] });
    await openScreen(page, "ex.kept-signup");
    await convert(page);
    const c = await compositionId(page, id);
    await openAgents(page);
    const card = page.getByTestId(`discovery-excluded-${c}-1`);
    await expect(card).toBeVisible();
    say("Agents: the draft's card", await card.innerText());
    say("Agents: lead and groups", { lead: await page.getByTestId("agents-lead").innerText().catch(() => null), could: await page.getByTestId("agents-could").innerText().catch(() => null) });
    await shot(page, "F2-1-agents-draft");
    await card.getByTestId(`discovery-open-${c}-1`).click();
    await page.waitForTimeout(1200);
    say("followed: tab, status, focus", { tab: await page.locator('[role="tab"][aria-selected="true"]').allInnerTexts(), status: await page.getByTestId("version-status").innerText().catch(() => null), focus: await page.evaluate(() => `${document.activeElement?.tagName} testid=${document.activeElement?.getAttribute("data-testid")} text=${document.activeElement?.textContent?.slice(0, 40)}`) });
    say("followed: the eligibility box", await page.getByTestId("agent-eligibility").innerText().catch(() => null));
    await shot(page, "F2-2-checks-of-draft");
    await expect(page.getByTestId("version-status")).toContainText("checks pass", { timeout: 30_000 });
    await approve(page);
    say("after approving: the eligibility box", await page.getByTestId("agent-eligibility").innerText().catch(() => null));
    say("after approving: six distinctions", await page.getByTestId("agent-distinctions").innerText().catch(() => null));
    await shot(page, "F2-3-approved-eligibility");
    const recordsBefore = await page.evaluate((p) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.includes(p)).map((k) => [k, localStorage.getItem(k)])), `project.${id}.`);
    await page.getByTestId("agent-eligibility-agents").click();
    await expect(page.getByTestId("agents-view")).toBeVisible();
    say("Agents now", await page.getByTestId(`discovery-eligible-${c}-1`).innerText().catch(() => null));
    await tryIt(page, c);
    await expect(page.getByTestId("sim-surface")).toBeVisible();
    say("simulation focus", await page.evaluate(() => document.activeElement?.tagName + " " + document.activeElement?.textContent?.slice(0, 40)));
    await shot(page, "F2-4-simulation");
    await page.getByTestId("simulation-back").click();
    say("Back from the simulation: focus", await page.evaluate(() => document.activeElement?.getAttribute("data-testid")));
    await page.getByTestId("agents-back").click();
    await page.waitForTimeout(800);
    if (await page.getByTestId(`gallery-open-${c}`).count()) await page.getByTestId(`gallery-open-${c}`).click();
    say("Back to compositions: where and focus", { place: await page.getByTestId("nav-compositions").getAttribute("aria-current"), focus: await page.evaluate(() => document.activeElement?.getAttribute("data-testid")), status: await page.getByTestId("version-status").innerText().catch(() => null) });
    const recordsAfter = await page.evaluate((p) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.includes(p)).map((k) => [k, localStorage.getItem(k)])), `project.${id}.`);
    const changed = Object.keys({ ...recordsBefore, ...recordsAfter }).filter((k) => recordsBefore[k] !== recordsAfter[k]);
    say("project records changed by Agents and a simulation", changed);
    for (const k of changed) say(`  ${k} before/after (first 300)`, { before: recordsBefore[k]?.slice(0, 300), after: recordsAfter[k]?.slice(0, 300) });
    // An approved version is never edited in place: a change starts a draft.
    await showInspector(page).catch(() => {});
    const shaBefore = await page.evaluate((p) => localStorage.getItem(Object.keys(localStorage).find((k) => k.includes(p) && k.endsWith(".versions"))!), `project.${id}.`);
    const addCount = await page.getByTestId("add-data-field").count();
    const addDisabled = addCount ? await page.getByTestId("add-data-field").first().evaluate((e) => (e as HTMLButtonElement).disabled || e.getAttribute("aria-disabled") === "true") : null;
    say("on the approved version: an add-data-field control?", { addCount, addDisabled, status: await page.getByTestId("version-status").innerText().catch(() => null), editorNotes: await page.locator(".cl-note").allInnerTexts().then((t) => t.slice(0, 4)) });
    await page.screenshot({ path: `${SHOTS}/fn-F2-5-approved-in-editor-${version()}.png` });
    if (addCount && !addDisabled) {
      await page.getByTestId("add-data-field").first().click();
      await page.waitForTimeout(800);
      say("after Add data field on an approved version", { status: await page.getByTestId("version-status").innerText().catch(() => null), form: await page.getByTestId("add-data-field-form").count() });
    }
    const shaAfter = await page.evaluate((p) => localStorage.getItem(Object.keys(localStorage).find((k) => k.includes(p) && k.endsWith(".versions"))!), `project.${id}.`);
    say("approved versions record unchanged", shaBefore === shaAfter);
  });

  test("F3: approved for one A2UI version only: the reason, its path, D7 (a switch on Agents), and a reload on Agents", async ({ page }) => {
    test.setTimeout(300_000);
    await start(page);
    const id = await newProject(page, "A5R protocol", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreen(page, "ex.kept-signup");
    await convert(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
    await approve(page);
    const c = await compositionId(page, id);
    await openAgents(page);
    await expect(page.getByTestId(`discovery-eligible-${c}-1`)).toBeVisible();
    await tryIt(page, c);
    await expect(page.getByTestId("sim-surface")).toBeVisible();
    say("A2UI selector while simulating", await page.getByTestId("a2ui-version-select").count());
    await page.getByTestId("simulation-back").click();
    const other = version() === "1.0" ? "0.9.1" : "1.0";
    const select = page.getByTestId("a2ui-version-select");
    say("A2UI selector on Agents", { count: await select.count(), visible: await select.isVisible().catch(() => false) });
    await tryIt(page, c);
    await expect(page.getByTestId("sim-surface")).toBeVisible();
    // D7: the switch is on Agents' toolbar only; from the simulation, Back first.
    await page.getByTestId("simulation-back").click();
    await select.selectOption(other);
    await page.waitForTimeout(2500);
    say("after switching on Agents: still on Agents? simulation open?", { agents: await page.getByTestId("agents-view").count(), simulation: await page.getByTestId("agent-simulation").count(), notice: await page.getByTestId("version-switch-notice").innerText().catch(() => null) });
    const card = page.getByTestId(`discovery-excluded-${c}-1`);
    say(`in A2UI ${other}: the card`, await card.innerText().catch(() => null));
    await shot(page, "F3-1-other-version");
    await card.getByTestId(`discovery-open-${c}-1`).click().catch(() => {});
    await page.waitForTimeout(1200);
    say("followed: tab and primary action", { tab: await page.locator('[role="tab"][aria-selected="true"]').allInnerTexts(), primary: await page.getByTestId("primary-approve-protocol").innerText().catch(() => null) });
    if (await page.getByTestId("primary-approve-protocol").count()) {
      await page.getByTestId("primary-approve-protocol").click();
      await page.getByTestId("approve-confirm-button").click();
      await page.waitForTimeout(2000);
      await openAgents(page);
      say(`in A2UI ${other} after approving for it: eligible?`, await page.getByTestId(`discovery-eligible-${c}-1`).count());
    }
    // D7: a reload on Agents.
    if (!(await page.getByTestId("agents-view").count())) await openAgents(page);
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await page.waitForTimeout(1500);
    say("after a reload on Agents", { agents: await page.getByTestId("agents-view").count(), compositions: await page.getByTestId("nav-compositions").getAttribute("aria-current") });
  });
});
