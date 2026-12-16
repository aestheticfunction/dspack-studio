// A6.3 ARCHITECTURE EVIDENCE ONLY. Screenshots of the integrated experimental build as it is today, and interaction
// CONCEPTS for Save a copy… / Restore a copy… drawn inside that running build with its own classes and tokens
// (sh-dialog, sh-btn, ab-pop__item, nt, ph__error, cg-scope). The concept markup is injected into the page for the
// picture and exists nowhere else: nothing here is production source, and no concept is implemented.
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const BUNDLE = process.env.A63_BUNDLE ?? "/tmp/claude-0/s/470327662434/scratchpad/a63/bundle/real.js";
const BUILD = process.env.A63_BUILD ?? "/tmp/claude-0/s/470327662434/scratchpad/a63/builds/out-experimental";
const ORIGIN = "http://localhost:4173";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".ico": "image/x-icon" };
const js = readFileSync(BUNDLE, "utf8");
const browser = await chromium.launch();

const CSS = `
.a63-n { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 5px; margin: 0 6px 0 0; border-radius: 10px; background: #ffd166; color: #14140f; font: 700 12px/1 var(--sans, system-ui); vertical-align: middle; flex: none; }
.a63-tag { display: block; margin: 14px 0 0; padding-top: 10px; border-top: 1px dashed var(--line); font: 500 11px/1.4 var(--sans, system-ui); letter-spacing: .04em; text-transform: uppercase; color: var(--fg-faint, #888); }
.a63-h { margin: 16px 0 6px; font: 600 13px/1.3 var(--sans, system-ui); color: var(--fg); }
.a63-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; font-size: 14px; color: var(--fg-body); }
.a63-list li { display: flex; gap: 8px; align-items: baseline; }
.a63-list b { font-weight: 600; color: var(--fg); min-width: 2ch; text-align: right; font-variant-numeric: tabular-nums; }
.a63-box { margin: 14px 0 0; padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--warn, #d9a441) 55%, var(--line)); border-radius: 6px; font-size: 14px; }
.a63-box--err { border-color: var(--err-line, #a55); }
.a63-box p { margin: 0 0 6px; } .a63-box p:last-child { margin: 0; }
.a63-dim { color: var(--fg-dim); font-size: 13px; }
.a63-details { margin: 14px 0 0; font-size: 13px; color: var(--fg-dim); }
.a63-details summary { cursor: pointer; color: var(--fg-body); min-height: 24px; }
.a63-details dl { margin: 8px 0 0; display: grid; grid-template-columns: max-content 1fr; gap: 4px 12px; }
.a63-details dt { color: var(--fg-dim); } .a63-details dd { margin: 0; font-family: var(--mono, ui-monospace, monospace); font-size: 12px; overflow-wrap: anywhere; color: var(--fg-body); }
.a63-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin: 12px 0 0; padding: 12px 14px; border: 1px solid color-mix(in srgb, var(--warn, #d9a441) 55%, var(--line)); border-radius: 8px; background: var(--bg-1); font-size: 14px; }
.a63-row p { margin: 0; flex: 1 1 320px; } .a63-row div { display: flex; gap: 8px; flex-wrap: wrap; }
`;

async function world(viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  await context.route(`${ORIGIN}/**`, (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === "/real.js") return route.fulfill({ contentType: "text/javascript", body: js });
    if (u.pathname === "/probe") return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><script src='/real.js'></script>" });
    if (u.pathname === "/api/models") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) });
    if (u.pathname.startsWith("/api/")) return route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
    let file = path.join(BUILD, decodeURIComponent(u.pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!existsSync(file)) file = path.join(BUILD, "404.html");
    return route.fulfill({ contentType: TYPES[path.extname(file)] ?? "application/octet-stream", body: readFileSync(file) });
  });
  const probe = await context.newPage();
  await probe.goto(`${ORIGIN}/probe`);
  await probe.waitForFunction(() => !!globalThis.proto);
  const id = await probe.evaluate(async () => {
    localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } }));
    const { id } = await proto.seed({ reference: "astryx", name: "Checkout flows", fixture: true, screens: 4, journeys: 2 });
    real.projects.createProject({ name: "Onboarding", description: "First-run screens.", source: { kind: "reference", referenceId: "shadcn" } });
    return id;
  });
  await probe.close();
  const page = await context.newPage();
  await page.goto(`${ORIGIN}/`);
  await page.waitForLoadState("networkidle");
  await page.addStyleTag({ content: CSS });
  return { context, page, id };
}
const shot = async (page, name, options = {}) => { await page.waitForTimeout(250); await page.screenshot({ path: path.join(here, `${name}.png`), ...options }); console.log(`${name}.png`); };
const closeDialogs = (page) => page.evaluate(() => document.querySelectorAll("dialog.a63").forEach((d) => { d.close(); d.remove(); }));
/** Draws a concept dialog with the build's own Modal classes (shell-ui.tsx). */
const dialog = (page, { title, text, body, actions, wide }) => page.evaluate(({ title, text, body, actions, wide }) => {
  const d = document.createElement("dialog");
  d.className = `sh-dialog${wide ? " sh-dialog--wide" : ""} a63`;
  d.innerHTML = `<h2 class="sh-dialog__title" tabindex="-1" style="outline:none">${title}</h2>${text ? `<p class="sh-dialog__text">${text}</p>` : ""}${body}<div class="sh-dialog__actions">${actions}</div><span class="a63-tag">A6.3 concept · drawn in the running build’s styles · not implemented</span>`;
  document.body.appendChild(d);
  d.showModal();
  // Focus starts on the title, so a dialog longer than a phone screen opens at its top (the record's focus rule).
  d.querySelector(".sh-dialog__title")?.focus();
  d.scrollTop = 0;
}, { title, text, body, actions, wide });
const n = (i) => `<span class="a63-n">${i}</span>`;

const SAVE_BODY = (extra = "") => `
<h3 class="a63-h">${n(1)}In this copy</h3>
<ul class="a63-list"><li><b>10</b> screens kept in Build</li><li><b>2</b> journeys</li><li><b>4</b> compositions: 3 finalized versions and 3 drafts</li></ul>
<h3 class="a63-h">${n(2)}Not in this copy</h3>
<ul class="a63-list"><li>Approvals and check results. They stay on this device; a restored copy is checked and approved again where it is opened.</li><li>Anything in Build you have not kept.</li></ul>
<p class="a63-dim" style="margin:14px 0 0">${n(3)}Builds of Composer without Compositions open this file without its compositions, and say so.</p>
${extra}
<details class="a63-details"${extra.includes("open-details") ? " open" : ""}><summary>${n(5)}Technical details</summary><dl><dt>File</dt><dd>checkout-flows.composerproject.json · 344 KB</dd><dt>Format</dt><dd>composerProjectExport 0.1, with compositions</dd><dt>Design system</dt><dd>Astryx · packaged contract 4c6ce46dcdb2…</dd><dt>Check values</dt><dd>sha256:json-stringify/1</dd></dl></details>`;
const QUALIFIED = `<!-- open-details --><div class="a63-box" role="note"><p><strong>${n(4)}Before you save</strong></p><p>Which screen each composition was made from could not be read on this device, so this copy does not say. The compositions themselves are included.</p><p>The list of earlier design-system releases this project has passed through is incomplete in this copy.</p></div>`;
const SAVE_ACTIONS = `<button class="sh-btn sh-btn--quiet">Cancel</button><button class="sh-btn sh-btn--primary">${n(6)}Save a copy</button>`;
const BLOCKED_BODY = `
<div class="a63-box a63-box--err" role="alert"><p><strong>${n(1)}This project cannot be saved yet</strong></p><p>“Hotel results” v2 is stored twice on this device in two forms, and Composer will not choose one for you.</p></div>
<p style="margin:14px 0 0;font-size:14px">${n(2)}Nothing was downloaded. A copy without that composition would be missing work you made, so Composer does not make one.</p>
<p class="a63-dim" style="margin:10px 0 0">${n(3)}Everything in this project stays as it is on this device.</p>
<p style="margin:14px 0 0;font-size:14px">${n(5)}You can still save its screens and journeys. That file will have no compositions; it is what Export gave before.</p>
<details class="a63-details" open><summary>${n(4)}Technical details</summary><dl><dt>Stopped by</dt><dd>conflicting-definitions · hotel-results@2</dd><dt>Records read</dt><dd>versions, drafts, promotions, conversions</dd></dl></details>`;
const ARRIVED_BODY = (partial) => `
<h3 class="a63-h">${n(1)}Arrived</h3>
<ul class="a63-list"><li><b>10</b> screens</li><li><b>2</b> journeys</li><li><b>${partial ? 3 : 4}</b> compositions: ${partial ? "2 finalized versions and 2 drafts" : "3 finalized versions and 3 drafts"}</li></ul>
<h3 class="a63-h">${n(2)}Before an agent can use them</h3>
<ul class="a63-list"><li>Nothing is approved on this device yet. A copy never carries approval: run the checks here and approve each version you want agents to use.</li><li>“Records table” came from a block and has block items to resolve before it can be approved.</li></ul>
${partial ? `<h3 class="a63-h">${n(3)}Kept, but this build cannot open it</h3>
<ul class="a63-list"><li>“Delete account” v2 is kept exactly as it was saved and will be in the next copy you save. This build’s shadcn/ui cannot draw it.</li></ul>
<h3 class="a63-h">${n(4)}Did not arrive</h3>
<ul class="a63-list"><li>“Hotel search”: this composition was changed in the file after it was saved, so none of its versions were restored. The file you chose still has it.</li></ul>
<h3 class="a63-h">${n(5)}Design system</h3>
<ul class="a63-list"><li>This copy was saved by a build with a different packaged release of shadcn/ui. Everything here is checked and drawn with this build’s release.</li></ul>` : ""}
<details class="a63-details"${partial ? " open" : ""}><summary>${n(partial ? 6 : 3)}Technical details</summary><dl><dt>Restored</dt><dd>16 Dec 2026, 21:52</dd>${partial ? `<dt>Refused</dt><dd>item-hash-mismatch · hotel-search</dd><dt>Not opened</dt><dd>delete-account@2 · sha256 9f2c41d0a7b3…</dd><dt>Saved with</dt><dd>shadcn/ui 3.2.0 · 992b51b82157…</dd><dt>This build</dt><dd>shadcn/ui 3.2.0 · 17f6d6d6d742…</dd>` : `<dt>Design system</dt><dd>Astryx · same packaged release as this build</dd>`}</dl></details>`;

for (const [size, viewport] of [["desktop", { width: 1440, height: 900 }], ["narrow", { width: 390, height: 844 }]]) {
  const { context, page, id } = await world(viewport);
  // ---------------- the build as it is ----------------
  await shot(page, `current-${size}-projects`);
  await page.locator(`[data-testid="project-${id}"] button`).last().click().catch(() => undefined);
  await page.waitForTimeout(200);
  await shot(page, `current-${size}-project-card-menu`);
  await page.keyboard.press("Escape");
  await page.getByTestId(`project-open-${id}`).click();
  await page.waitForTimeout(900);
  await page.getByTestId("project-context").click();
  await page.waitForTimeout(250);
  await shot(page, `current-${size}-project-chip`);

  // ---------------- concept: the chip, with Save a copy… and What arrived… ----------------
  await page.evaluate((badge) => {
    const item = document.querySelector('[data-testid="project-export"]');
    item.removeAttribute("title");
    item.innerHTML = `<span>${badge(1)}Save a copy…</span><span class="ab-pop__hint">A file with this project’s screens, journeys and compositions. Approvals stay on this device</span>`;
    const arrived = item.cloneNode(false);
    arrived.removeAttribute("data-testid");
    arrived.innerHTML = `<span>${badge(2)}What arrived…</span><span class="ab-pop__hint">From the copy restored on 16 Dec 2026</span>`;
    item.after(arrived);
  }, undefined).catch(async () => {
    await page.evaluate(() => {
      const b = (i) => `<span class="a63-n">${i}</span>`;
      const item = document.querySelector('[data-testid="project-export"]');
      item.removeAttribute("title");
      item.innerHTML = `<span>${b(1)}Save a copy…</span><span class="ab-pop__hint">A file with this project’s screens, journeys and compositions. Approvals stay on this device</span>`;
      const arrived = item.cloneNode(false);
      arrived.removeAttribute("data-testid");
      arrived.innerHTML = `<span>${b(2)}What arrived…</span><span class="ab-pop__hint">From the copy restored on 16 Dec 2026</span>`;
      item.after(arrived);
    });
  });
  await shot(page, `concept-${size}-chip`);
  await page.keyboard.press("Escape");

  // ---------------- concept: Save a copy ----------------
  await dialog(page, { title: "Save a copy of “Checkout flows”", text: "A file you can keep, or open in another browser. Restoring it makes a new project; it never changes this one.", body: SAVE_BODY(), actions: SAVE_ACTIONS });
  await shot(page, `concept-${size}-save-normal`);
  await closeDialogs(page);
  await dialog(page, { title: "Save a copy of “Checkout flows”", text: "A file you can keep, or open in another browser. Restoring it makes a new project; it never changes this one.", body: SAVE_BODY(QUALIFIED), actions: SAVE_ACTIONS });
  await shot(page, `concept-${size}-save-qualified`);
  if (size === "narrow") { await page.evaluate(() => { const d = document.querySelector("dialog.a63"); d.scrollTop = d.scrollHeight; }); await shot(page, `concept-${size}-save-qualified-scrolled`); }
  await closeDialogs(page);
  await dialog(page, { title: "Save a copy of “Checkout flows”", body: BLOCKED_BODY, actions: `<button class="sh-btn">${n(5)}Save screens and journeys only</button><button class="sh-btn sh-btn--primary">Close</button>` });
  await shot(page, `concept-${size}-save-blocked`);
  await closeDialogs(page);

  // ---------------- the Compositions page as it is, then the concept notice ----------------
  await page.getByTestId("nav-compositions").click();
  await page.waitForTimeout(1500);
  await shot(page, `current-${size}-compositions`);
  await page.evaluate(() => {
    const b = (i) => `<span class="a63-n">${i}</span>`;
    const note = document.querySelector('[data-testid="project-scope-note"]');
    if (!note) return;
    note.textContent = "Kept in this browser, for this project only. Save a copy… in the project menu includes compositions, without their approvals. They are checked and drawn with Astryx as packaged: vocabulary changes made in Catalog or Governance do not apply to them.";
    const n = document.createElement("div");
    n.className = "a63-row";
    n.setAttribute("role", "status");
    n.style.cssText = "margin:0 0 14px;border-color:var(--line)";
    n.innerHTML = `<p>${b(1)}Restored from a copy on 16 Dec 2026. 4 compositions arrived; none is approved on this device yet.</p><div><button class="sh-btn">${b(2)}What arrived</button><button class="sh-btn sh-btn--quiet">${b(3)}Dismiss</button></div>`;
    note.before(n);
  });
  await shot(page, `concept-${size}-compositions-notice`);

  // ---------------- concept: What arrived ----------------
  await dialog(page, { title: "What arrived in “Checkout flows”", text: "This project was made from a copy. The copy was not changed, and no other project was.", body: ARRIVED_BODY(false), actions: `<button class="sh-btn sh-btn--primary">Close</button>`, wide: true });
  await shot(page, `concept-${size}-arrived-normal`);
  await closeDialogs(page);
  await dialog(page, { title: "What arrived in “Account settings”", text: "This project was made from a copy. Part of the copy did not arrive; the copy was not changed, and no other project was.", body: ARRIVED_BODY(true), actions: `<button class="sh-btn sh-btn--primary">Close</button>`, wide: true });
  await shot(page, `concept-${size}-arrived-partial`);
  if (size === "narrow") { await page.evaluate(() => { const d = document.querySelector("dialog.a63"); d.scrollTop = d.scrollHeight; }); await shot(page, `concept-${size}-arrived-partial-scrolled`); }
  await closeDialogs(page);

  // ---------------- concept: Projects, with Restore a copy… and its outcomes ----------------
  await page.getByTestId("nav-projects").click();
  await page.waitForTimeout(500);
  const projects = (html) => page.evaluate((html) => {
    const b = (i) => `<span class="a63-n">${i}</span>`;
    document.querySelectorAll(".a63-injected").forEach((e) => e.remove());
    const imp = document.querySelector('[data-testid="import-project"]');
    imp.innerHTML = `${b(1)}Restore a copy…`;
    const head = document.querySelector(".ph__head") ?? imp.closest("header");
    const wrap = document.createElement("div");
    wrap.className = "a63-injected";
    wrap.innerHTML = html.replaceAll("{n2}", b(2)).replaceAll("{n3}", b(3)).replaceAll("{n4}", b(4)) + `<span class="a63-tag" style="border:0;margin-top:6px">A6.3 concept · not implemented</span>`;
    head.after(wrap);
  }, html);
  await projects(`<p class="ph__error" role="alert">{n2}That file isn’t a Composer project copy. Nothing was added to your projects.</p>`);
  await shot(page, `concept-${size}-restore-invalid-file`);
  await projects(`<div class="nt nt--progress" role="status" aria-busy="true" style="margin-top:12px"><p class="nt__text">{n2}Restoring “Checkout flows”…</p></div>`);
  await shot(page, `concept-${size}-restore-progress`);
  await projects(`<p class="ph__error" role="alert">{n2}“Checkout flows” was not restored: this browser’s storage for Composer is full. Nothing was added to your projects, and what had been copied was removed. Remove a project you no longer need, then restore the file again.</p>`);
  await shot(page, `concept-${size}-restore-failed-storage`);
  await projects(`<div class="a63-row" role="group" aria-label="A restore that could not be confirmed"><p>{n2}Composer could not confirm that “Checkout flows” was added to your projects. Nothing has been removed.</p><div><button class="sh-btn">{n3}Check again</button></div></div>`);
  await shot(page, `concept-${size}-restore-unconfirmed`);
  await projects(`<div class="a63-row" role="group" aria-label="A restore that did not finish"><p>{n2}A restore of “Checkout flows” did not finish. Everything in the file was copied to this browser, but the project was not added to your list.</p><div><button class="sh-btn sh-btn--primary">{n3}Finish restoring</button><button class="sh-btn">{n4}Remove what was copied</button></div></div>`);
  await shot(page, `concept-${size}-restore-interrupted`);
  await context.close();
}
await browser.close();
