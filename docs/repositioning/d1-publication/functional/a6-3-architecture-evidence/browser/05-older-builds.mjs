// Experiment 5 (checkpoint 6): what builds that know nothing of A6.3 do to a restored project. The two static
// artifacts built from the baseline commit are served on ONE origin, so they share storage as two releases would:
//   default       apps/composer `pnpm build`               (the same commit production version 8135182a was built from)
//   experimental  apps/composer `pnpm build:experimental`  (A6.1 + A6.2, before A6.3: it cannot bind an imported project)
// The restored project is written by the prototype (../prototype/restore.ts) from the probe page on that origin.
import { chromium, recorder, BUNDLE, ORIGIN } from "./harness.mjs";
import { readFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
const BUILDS = process.env.A63_BUILDS ?? "/tmp/claude-0/s/470327662434/scratchpad/a63/builds";
const { log, done } = recorder("05-older-builds");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain" };
const js = readFileSync(BUNDLE, "utf8");
const browser = await chromium.launch();
log(`Chromium ${browser.version()}; artifacts from ${path.basename(BUILDS)}/out-default and out-experimental, one origin ${ORIGIN}.`);

async function world() {
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  const state = { build: "default" };
  await context.route(`${ORIGIN}/**`, (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === "/real.js") return route.fulfill({ contentType: "text/javascript", body: js });
    if (u.pathname === "/probe") return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><title>probe</title><script src='/real.js'></script>" });
    if (u.pathname === "/api/models") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) });
    if (u.pathname.startsWith("/api/")) return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) });
    const root = path.join(BUILDS, `out-${state.build}`);
    let file = path.join(root, decodeURIComponent(u.pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!existsSync(file)) file = existsSync(`${file}.html`) ? `${file}.html` : path.join(root, "404.html");
    return route.fulfill({ status: file.endsWith("404.html") ? 404 : 200, contentType: TYPES[path.extname(file)] ?? "application/octet-stream", body: readFileSync(file) });
  });
  const probe = await context.newPage();
  await probe.goto(`${ORIGIN}/probe`);
  await probe.waitForFunction(() => !!globalThis.proto);
  await probe.evaluate(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  const app = async (build) => { state.build = build; const page = await context.newPage(); page.on("pageerror", (e) => log(`[${build} pageerror] ${String(e).slice(0, 200)}`)); await page.goto(`${ORIGIN}/`); await page.waitForLoadState("networkidle"); return page; };
  return { context, probe, app };
}
const entryOf = (probe, id) => probe.evaluate((id) => JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]").find((p) => p.id === id) ?? null, id);
const keysOf = (probe, id) => probe.evaluate((id) => Object.keys(localStorage).filter((k) => k.includes(id)).map((k) => k.replace(id, "<id>").replace("composer.experimental.workspace.project.", "ws:").replace("composer.project.", "p:")).sort(), id);
const digestOf = (probe, id) => probe.evaluate(async (id) => { const text = Object.keys(localStorage).filter((k) => k.startsWith(proto.prefixOf(id))).sort().map((k) => k + localStorage.getItem(k)).join("\n"); const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16); }, id);
const FILE = async (probe, reference = "astryx") => probe.evaluate(async (reference) => { const { id } = await proto.seed({ reference, name: `${reference} source`, fixture: true, journeys: 1 }); const text = (await proto.prepare(id, "2026-12-16T00:00:00.000Z")).text; real.projects.removeProject(id); await real.records.removeProjectRecords(undefined, id); return text; }, reference);

/* ---- A. the default build ---------------------------------------------------------------------------- */
{
  const { context, probe, app } = await world();
  const text = await FILE(probe);
  const restored = await probe.evaluate(async (text) => { const o = await proto.restore(text, { settleMs: 0 }); real.projects.renameProject(o.id, "Restored copy"); return o.id; }, text);
  const id = restored;
  log(`A0 a project restored by the prototype: entry ${JSON.stringify((await entryOf(probe, id)).source)}; keys ${JSON.stringify(await keysOf(probe, id))}`);
  const d0 = await digestOf(probe, id);
  let page = await app("default");
  const card = page.getByTestId(`project-${id}`);
  log(`A1 default build lists it: ${await card.count() === 1}; card text: "${(await card.innerText()).replace(/\s+/g, " ").slice(0, 120)}"`);
  // open (touchProject)
  await page.getByTestId(`project-open-${id}`).click();
  await page.waitForTimeout(600);
  const notice = await page.getByTestId("notice").innerText().catch(() => "(no notice)");
  log(`A2 opened in the default build: notice "${notice.replace(/\s+/g, " ").slice(0, 160)}"; entry source afterwards ${JSON.stringify((await entryOf(probe, id)).source)}; composition records unchanged ${(await digestOf(probe, id)) === d0}`);
  const nav = await page.evaluate(() => [...document.querySelectorAll("[data-testid^=nav-]")].map((e) => e.textContent.trim()).filter(Boolean).slice(0, 12));
  log(`A3 its navigation in the default build: ${JSON.stringify(nav)}`);
  // back to the hub
  await probe.evaluate(() => localStorage.removeItem("composer.lastProject.v1"));
  await page.goto(`${ORIGIN}/`); await page.waitForLoadState("networkidle");
  // rename
  await page.getByTestId(`project-rename-${id}`).click();
  await page.getByTestId(`project-rename-input-${id}`).fill("Renamed in the default build");
  await page.getByTestId(`project-rename-input-${id}`).press("Enter");
  await page.waitForTimeout(300);
  const e1 = await entryOf(probe, id);
  log(`A4 renamed in the default build: name "${e1.name}"; source ${JSON.stringify(e1.source)}; composition records unchanged ${(await digestOf(probe, id)) === d0}`);
  // duplicate
  const before = await probe.evaluate(() => JSON.parse(localStorage.getItem("composer.projects.v1")).map((p) => p.id));
  await page.getByTestId(`project-duplicate-${id}`).click();
  await page.waitForTimeout(400);
  const dup = await probe.evaluate((before) => JSON.parse(localStorage.getItem("composer.projects.v1")).find((p) => !before.includes(p.id)) ?? null, before);
  log(`A5 duplicated in the default build: the copy's source ${JSON.stringify(dup?.source)}; the copy's keys ${JSON.stringify(dup ? await keysOf(probe, dup.id) : null)}`);
  // export
  await probe.evaluate(() => localStorage.removeItem("composer.lastProject.v1"));
  await page.goto(`${ORIGIN}/`); await page.waitForLoadState("networkidle");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId(`project-export-${id}`).click()]);
  const exported = JSON.parse(readFileSync(await download.path(), "utf8"));
  log(`A6 exported from the default build as "${download.suggestedFilename()}": top-level keys ${JSON.stringify(Object.keys(exported))}; has a compositions section ${"compositions" in exported}; screens ${exported.contract.examples.length}; journeys ${(exported.flows ?? []).length}`);
  const replan = await probe.evaluate(async (t) => { const p = await real.plan.planRestore(t, real.env.receivingEnv()); return p.ok ? { binding: p.binding, section: p.report.section, compositions: p.report.compositions.length } : p; }, JSON.stringify(exported));
  log(`A7 that export, planned for restore: ${JSON.stringify(replan)}`);
  // remove
  await page.getByTestId(`project-delete-${id}`).click();
  await page.getByTestId(`project-delete-confirm-${id}`).click();
  await page.waitForTimeout(500);
  log(`A8 removed in the default build: entry ${JSON.stringify(await entryOf(probe, id))}; keys left ${JSON.stringify(await keysOf(probe, id))}; the prototype's unlisted-restore finder → ${JSON.stringify(await probe.evaluate(() => proto.unlistedRestored().map((u) => ({ name: u.name, registry: u.registry }))))}; vocabulary present ${await probe.evaluate((id) => localStorage.getItem(`composer.project.vocab.${id}`) !== null, id)}`);
  // import of an A6.3 copy through the default build's chooser: the A6a notice
  await page.getByTestId("import-project-input").setInputFiles({ name: "copy.composerproject.json", mimeType: "application/json", buffer: Buffer.from(text) });
  await page.waitForTimeout(900);
  log(`A9 an A6.3 copy imported through the default build's chooser: notice "${(await page.getByTestId("notice").innerText().catch(() => "(none)")).replace(/\s+/g, " ")}"`);
  const imported = await probe.evaluate(() => JSON.parse(localStorage.getItem("composer.projects.v1"))[0]);
  log(`A10 the project that import made: source ${JSON.stringify(imported.source)}; keys ${JSON.stringify(await keysOf(probe, imported.id))}`);
  await context.close();
}

/* ---- B. the experimental build before A6.3 ----------------------------------------------------------- */
{
  const { context, probe, app } = await world();
  const text = await FILE(probe);
  const id = await probe.evaluate(async (text) => (await proto.restore(text, { settleMs: 0 })).id, text);
  const d0 = await digestOf(probe, id);
  const page = await app("experimental");
  await page.getByTestId("nav-projects").click().catch(() => undefined);
  await page.waitForTimeout(300);
  const name = page.getByTestId(`project-open-${id}`);
  log(`B1 the pre-A6.3 experimental build lists the restored project: ${(await page.locator(`[data-testid*="${id}"]`).count()) > 0}`);
  await page.locator(`[data-testid="project-open-${id}"], [data-testid="project-${id}"] button`).first().click();
  await page.waitForTimeout(800);
  const places = await page.evaluate(() => [...document.querySelectorAll("[data-testid^=nav-], [data-testid^=place-]")].map((e) => `${e.getAttribute("data-testid")}=${e.textContent.trim().slice(0, 24)}`).slice(0, 14));
  log(`B2 opened there; places: ${JSON.stringify(places)}`);
  const comp = page.locator('[data-testid="nav-compositions"], [data-testid="place-compositions"]').first();
  if (await comp.count()) { await comp.click(); await page.waitForTimeout(700); }
  const main = (await page.locator("main, #main-content").first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 330);
  log(`B3 its Compositions page there: "${main}"`);
  const e = await entryOf(probe, id);
  log(`B4 afterwards: entry source ${JSON.stringify(e.source)}; composition records unchanged ${(await digestOf(probe, id)) === d0}; authority databases ${JSON.stringify(await probe.evaluate(async () => (await indexedDB.databases()).map((d) => d.name)))}`);
  // remove through its menu
  await page.getByTestId("nav-projects").click().catch(() => undefined);
  await page.waitForTimeout(300);
  await page.getByTestId(`project-menu-${id}`).click();
  await page.getByTestId(`project-delete-${id}`).click();
  await page.waitForTimeout(300);
  const dialog = (await page.locator("dialog[open]").innerText().catch(() => "")).replace(/\s+/g, " ");
  log(`B5 its Remove dialog there: "${dialog.slice(0, 260)}"`);
  await page.locator("dialog[open] button", { hasText: "Remove project" }).click();
  await page.waitForTimeout(800);
  log(`B6 removed there: entry ${JSON.stringify(await entryOf(probe, id))}; keys left ${JSON.stringify(await keysOf(probe, id))}`);
  // an A6.3 copy through its Import
  await page.getByTestId("import-project-input").setInputFiles({ name: "copy.composerproject.json", mimeType: "application/json", buffer: Buffer.from(text) });
  await page.waitForTimeout(1200);
  const warn = (await page.locator('[data-testid="import-warning"], .nt').first().innerText().catch(() => "(none found)")).replace(/\s+/g, " ");
  log(`B7 an A6.3 copy imported through the pre-A6.3 experimental build's Import…: warning "${warn.slice(0, 300)}"`);
  await context.close();
}

/* ---- C. registry entries an older writer does not understand ----------------------------------------- */
{
  const { context, probe } = await world();
  const r = await probe.evaluate(() => {
    const keep = real.projects.createProject({ name: "Ordinary", source: { kind: "reference", referenceId: "astryx" } });
    const list = JSON.parse(localStorage.getItem("composer.projects.v1"));
    // Two ways a restored project could have been marked: inside the existing "imported" kind, or as a new kind.
    list.push({ id: "bound-inside-imported", name: "A", description: "", source: { kind: "imported", compositions: { reference: "astryx" } }, restoredAt: 5, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 });
    list.push({ id: "a-new-kind", name: "B", description: "", source: { kind: "restored", reference: "astryx" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 });
    localStorage.setItem("composer.projects.v1", JSON.stringify(list));
    const listed = real.projects.listProjects().map((p) => p.id);
    real.projects.renameProject(keep.id, "Ordinary, renamed"); // any write by the existing writer
    real.projects.renameProject("bound-inside-imported", "A, renamed");
    real.projects.touchProject("bound-inside-imported");
    const after = JSON.parse(localStorage.getItem("composer.projects.v1"));
    return { listedBefore: listed, after: after.map((p) => ({ id: p.id === keep.id ? "ordinary" : p.id, source: p.source, restoredAt: p.restoredAt })) };
  });
  log(`C1 the existing reader lists: ${JSON.stringify(r.listedBefore.map((x) => (x.length > 30 ? "ordinary" : x)))}`);
  log(`C2 after the existing writer renamed and touched: ${JSON.stringify(r.after)}`);
  await context.close();
}
await browser.close();
done();
