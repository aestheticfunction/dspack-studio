import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Page, TestInfo } from "@playwright/test";
import { expect } from "../wt-cand/e2e/a2ui-version";

export type Json = Record<string, any>;
export const PREFIX = "composer.experimental.workspace.";
export const TARGET = process.env.TARGET ?? "cand";
export const OUT = `${process.env.SCRATCH}/review-browser/out/${TARGET}`;
export const a2ui = (info: TestInfo) => (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
export const other = (v: string) => (v === "1.0" ? "0.9.1" : "1.0");

const SIDECAR = JSON.parse(readFileSync(`${process.env.SCRATCH}/wt-cand/apps/composer/experimental/compositions/astryx.compositions.json`, "utf8")) as { compositions: Json[] };
export const sampleVersion = (id: string, v: number) => structuredClone(SIDECAR.compositions.find((c) => c.id === id && c.version === v)!);

export const SHADCN_FINAL: Json = {
  id: "review-settings", version: 1, status: "approved", name: "Review settings", summary: "A reviewer's own finalized version.",
  parameters: [], data: [], inputs: [], actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Review settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
};

const envelope = (kind: string, data: Json) => JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version: 1, data });
export async function seedRecords(page: Page, projectId: string, records: { approved?: Json[]; drafts?: Json[] }) {
  await page.evaluate(([prefix, id, versions, drafts]) => {
    if (versions) localStorage.setItem(`${prefix}project.${id}.versions`, versions);
    if (drafts) localStorage.setItem(`${prefix}project.${id}.drafts`, drafts);
  }, [PREFIX, projectId, records.approved ? envelope("versions", { approved: records.approved, retired: [] }) : null, records.drafts ? envelope("drafts", { drafts: records.drafts }) : null] as const);
  await reload(page);
}
export async function reload(page: Page) {
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}
export async function openComposition(page: Page, id: string) {
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).or(page.getByTestId("version-status")).first()).toBeVisible({ timeout: 30_000 });
  if (await page.getByTestId("version-status").isVisible()) return null;
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${id}`)).toBeVisible({ timeout: 30_000 });
  const card = (await page.getByTestId(`gallery-card-${id}`).innerText()).replace(/\s+/g, " ").trim();
  await page.getByTestId(`gallery-open-${id}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  return card;
}

/** What the page says, at this moment, wherever a version's standing is said. */
export async function harvest(page: Page) {
  // Let the authority and the checks settle: the status has a standing.
  await page.waitForTimeout(600);
  return page.evaluate(() => {
    const q = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    const t = (id: string) => q(id)?.innerText.replace(/\s+/g, " ").trim() ?? null;
    const a = (id: string, attr: string) => q(id)?.getAttribute(attr) ?? null;
    const lines = [...new Set(document.body.innerText.split("\n").map((s) => s.replace(/\s+/g, " ").trim()).filter((s) => /approv|finaliz|withdraw|restor|can.t be read|can.t be told|usable|agents? can/i.test(s)))];
    return {
      status: t("version-status"), standing: a("version-status", "data-standing"),
      thisVersion: t("publish-this-version"), versions: t("versions"),
      byVersion: [...document.querySelectorAll<HTMLElement>('[data-testid="approval-by-version"] [data-a2ui], [data-testid="authority-approval-by-version"] [data-a2ui]')].map((e) => `${e.getAttribute("data-a2ui")} [${e.getAttribute("data-approval")}] ${e.innerText.replace(/\s+/g, " ").trim()}`),
      eligible: a("agent-eligibility", "data-eligible"),
      // The card's words without its label/answer list; the list is given as "label => answer" rows.
      eligibility: (() => { const e = q("agent-eligibility"); if (!e) return null; const c = e.cloneNode(true) as HTMLElement; c.querySelectorAll("dl").forEach((d) => d.remove()); return (c.textContent ?? "").replace(/\s+/g, " ").trim(); })(),
      facts: [...document.querySelectorAll<HTMLElement>('[data-testid="agent-eligibility"] [data-fact]')].map((d) => `${d.querySelector("dt")?.textContent?.trim()} => ${d.querySelector("dd")?.textContent?.replace(/\s+/g, " ").trim()}`),
      offered: { approveProtocol: q("approve-protocol") ? (q("approve-protocol") as HTMLButtonElement).disabled ? "disabled" : "enabled" : "absent", primaryApprove: !!q("primary-approve-protocol"), withdraw: !!q("withdraw"), restore: !!q("restore"), createDraft: !!q("create-draft"), withdrawnNote: t("approval-withdrawn") },
      lines,
    };
  });
}
export async function menu(page: Page) {
  const button = page.getByTestId("version-select");
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  await expect(page.getByTestId("version-menu")).toBeVisible();
  const r = await page.evaluate(() => ({ text: document.querySelector<HTMLElement>('[data-testid="version-menu"]')!.innerText.replace(/\s+/g, " ").trim(), items: [...document.querySelectorAll('[data-testid="version-menu"] [data-testid]')].map((e) => e.getAttribute("data-testid")) }));
  await page.keyboard.press("Escape");
  return r;
}
export async function openApproval(page: Page) {
  await page.getByTestId("version-status").click();
  await expect(page.getByTestId("tabpanel-publish").or(page.getByTestId("approval-section"))).toBeVisible();
}
export async function agents(page: Page) {
  await expect(page.getByTestId("project-agents-open").or(page.getByTestId("version-status")).first()).toBeVisible();
  if (await page.getByTestId("project-agents-open").isVisible()) await page.getByTestId("project-agents-open").click();
  else {
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-compositions").click();
    await page.getByTestId("project-agents-open-panel").click();
  }
  await expect(page.getByTestId("agents-view")).toBeVisible();
  await expect(page.getByTestId("discovery")).toHaveAttribute("data-generation", /\d+/);
  await page.waitForTimeout(500);
  return page.evaluate(() => ({
    eligible: [...document.querySelectorAll<HTMLElement>('[data-testid^="discovery-eligible-"]')].map((e) => `${e.getAttribute("data-testid")}: ${e.innerText.replace(/\s+/g, " ").trim().slice(0, 200)}`),
    excluded: [...document.querySelectorAll<HTMLElement>('[data-testid^="discovery-excluded-"]')].map((e) => `${e.getAttribute("data-testid")}: ${e.innerText.replace(/\s+/g, " ").trim().slice(0, 300)} {kinds: ${[...e.querySelectorAll("[data-kind]")].map((k) => k.getAttribute("data-kind")).join(",")}}`),
    notYet: !!document.querySelector('[data-testid="agents-not-yet"]'),
    lines: [...new Set(document.querySelector<HTMLElement>('[data-testid="agents-view"]')!.innerText.split("\n").map((s) => s.replace(/\s+/g, " ").trim()).filter((s) => /approv|finaliz|withdraw|restor|can.t be read|can.t be told|usable/i.test(s)))],
  }));
}
/** The project's (or the Sample's) device authority record, read from IndexedDB as stored. */
export const readAuthority = (page: Page, database: string) =>
  page.evaluate((name) => new Promise<any>((resolve, reject) => {
    const o = indexedDB.open(name, 1);
    o.onupgradeneeded = () => o.result.createObjectStore("authority");
    o.onerror = () => reject(o.error);
    o.onsuccess = () => { const g = o.result.transaction("authority", "readonly").objectStore("authority").get("authorization"); g.onsuccess = () => { o.result.close(); resolve(g.result ?? null); }; g.onerror = () => reject(g.error); };
  }), database);
export const writeAuthority = (page: Page, database: string, record: unknown) =>
  page.evaluate(([name, value]) => new Promise<void>((resolve, reject) => {
    const o = indexedDB.open(name as string, 1);
    o.onupgradeneeded = () => o.result.createObjectStore("authority");
    o.onerror = () => reject(o.error);
    o.onsuccess = () => { const tx = o.result.transaction("authority", "readwrite"); tx.objectStore("authority").put(value, "authorization"); tx.oncomplete = () => { o.result.close(); resolve(); }; tx.onerror = () => reject(tx.error); };
  }), [database, record] as const);
export const projectDb = (id: string) => `${PREFIX}project.${id}`;
export const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);

export function save(info: TestInfo, name: string, data: unknown) {
  const dir = `${OUT}/${info.project.name}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${name}.json`, JSON.stringify(data, null, 1) + "\n");
}
export async function shot(page: Page, info: TestInfo, name: string) {
  const dir = `${OUT}/${info.project.name}`;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage: false });
}
export async function approveHere(page: Page) {
  await openApproval(page);
  await page.getByTestId("approve-protocol").click();
  await expect(page.getByTestId("approve-confirm")).toBeVisible();
  const dialog = (await page.getByTestId("approve-confirm").innerText()).replace(/\s+/g, " ").trim();
  await page.getByTestId("approve-confirm-button").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
  return dialog;
}
export async function setA2ui(page: Page, v: string) {
  await page.evaluate(([k, x]) => sessionStorage.setItem(k, x), ["composer.experimental.workspace.a2uiVersion", v] as const);
}
