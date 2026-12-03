/**
 * Opens each page in ./pages in Chromium (the preinstalled Playwright) and checks what a person is shown, against
 * `expected` in the emitted record (each label with its value, and the dialog's text, worked out from the reviewed
 * template and the server's snapshot):
 *   - each label is a <dt> whose own <dd> holds its value, both visible (rendered, opaque, on screen, not hidden from
 *     assistive technology), in order, each value laid out after its own label and before the next one;
 *   - the accessibility tree has the same term/definition pairs, in the same order;
 *   - the dialog shows exactly its title, its description and its two buttons, and nothing else;
 *   - no text is carried only in a placeholder, a hidden element or an aria-hidden one;
 *   - pressing the dialog's action sends the reviewed action with the server's identifier.
 * Writes results.json, aria/<case>.yml and shots/<case>.png. Exits zero only if every emitted confirmation passes and
 * every negative control (pages/control-*, see build.mjs) fails.
 */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const here = __dirname;
const SERVER_ID = { "hotel-results": (s) => ({ hotelId: s.confirmation.hotelId }), "conversion-review": (s) => ({ estimateId: s.estimate.id }) };
const ACTION = { "hotel-results": "reserve", "conversion-review": "convert" };

(async () => {
  fs.mkdirSync(`${here}/aria`, { recursive: true });
  fs.mkdirSync(`${here}/shots`, { recursive: true });
  const browser = await chromium.launch();
  const results = [];
  for (const f of fs.readdirSync(`${here}/pages`).filter((x) => x.endsWith(".html")).sort()) {
    const name = f.replace(/\.html$/, "");
    const record = JSON.parse(fs.readFileSync(`${here}/pages/${name}.json`, "utf8"));
    const page = await browser.newPage({ viewport: { width: 480, height: 640 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("file://" + path.join(here, "pages", f));
    await page.waitForSelector("[data-a2ui-surface] dl", { timeout: 15_000 });
    const dom = await page.evaluate(() => {
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= document.documentElement.clientWidth && !el.closest("[aria-hidden=true],[hidden],[inert]");
      };
      const surface = document.querySelector("[data-a2ui-surface]");
      const lists = [...surface.querySelectorAll("dl")];
      const pairs = lists.flatMap((dl) => [...dl.querySelectorAll(":scope > dt")].map((dt) => {
        const dd = dt.nextElementSibling;
        const own = dd && dd.tagName === "DD" ? dd : null;
        const a = dt.getBoundingClientRect();
        const b = own?.getBoundingClientRect();
        return { label: dt.innerText, value: own?.innerText ?? null, labelVisible: visible(dt), valueVisible: own ? visible(own) : false, labelTop: a.top, labelLeft: a.left, valueTop: b?.top ?? null, valueLeft: b?.left ?? null };
      }));
      const dialogs = [...surface.querySelectorAll("[data-a2ui-component=AlertDialog]")];
      const d = dialogs[0];
      const heading = d?.querySelector("h1,h2,h3,h4,[role=heading]");
      const described = heading?.nextElementSibling;
      const buttons = d ? [...d.querySelectorAll("button")].map((b) => ({ text: b.innerText, visible: visible(b) })) : [];
      const hiddenText = [...surface.querySelectorAll("[placeholder],[aria-hidden=true],[hidden]")].map((e) => `${e.tagName}:${e.getAttribute("placeholder") ?? e.textContent}`).filter((x) => !/^[A-Z0-9-]+:\s*$/.test(x));
      return {
        // The canvas marks only non-default versions (packages/a2ui-ingest/src/A2uiCanvas.tsx): no mark is 0.9.1.
        version: surface.getAttribute("data-a2ui-version") ?? "0.9.1",
        lists: lists.length,
        dialogs: dialogs.length,
        pairs,
        dialog: d ? { title: heading?.innerText ?? null, titleVisible: heading ? visible(heading) : false, description: described?.innerText ?? null, descriptionVisible: described ? visible(described) : false, buttons, text: d.innerText.replace(/\s+/g, " ").trim() } : null,
        hiddenText,
        visibleText: surface.innerText.replace(/\n+/g, " | "),
      };
    });
    const aria = await page.locator("[data-a2ui-surface]").ariaSnapshot();
    if (!record.control) {
      fs.writeFileSync(`${here}/aria/${name}.yml`, aria + "\n");
      await page.screenshot({ path: `${here}/shots/${name}.png`, fullPage: true });
    }
    // The dialog's action, pressed as a person would.
    const exp = record.expected;
    const button = page.getByRole("button", { name: exp.dialog.actionLabel, exact: true });
    if (await button.count()) await button.click();
    const sent = await page.evaluate(() => window.__actions);
    await page.close();

    const fail = [];
    const check = (ok, what) => { if (!ok) fail.push(what); };
    check(errors.length === 0, `console errors: ${errors.join(" / ")}`);
    check(dom.version === record.protocol, `rendered as A2UI ${dom.version}, emitted as ${record.protocol}`);
    check(dom.lists === 1 && dom.dialogs === 1, `${dom.lists} lists and ${dom.dialogs} dialogs`);
    check(JSON.stringify(dom.pairs.map((p) => [p.label, p.value])) === JSON.stringify(exp.items), `pairs ${JSON.stringify(dom.pairs.map((p) => [p.label, p.value]))}`);
    dom.pairs.forEach((p, i) => {
      check(p.labelVisible && p.valueVisible, `${p.label}: not visible`);
      // Laid out after its own label, and before the next label.
      const next = dom.pairs[i + 1];
      check(p.valueTop > p.labelTop || (p.valueTop === p.labelTop && p.valueLeft > p.labelLeft), `${p.label}: value not after its label`);
      if (next) check(next.labelTop > p.valueTop, `${p.label}: next label not after this value`);
    });
    const ariaPairs = [];
    for (const line of aria.split("\n")) {
      const m = line.match(/^\s*- (term|definition): (.*)$/);
      if (m) m[1] === "term" ? ariaPairs.push([m[2]]) : ariaPairs[ariaPairs.length - 1]?.push(m[2]);
    }
    check(JSON.stringify(ariaPairs) === JSON.stringify(exp.items), `accessibility tree pairs ${JSON.stringify(ariaPairs)}`);
    const dl = dom.dialog;
    check(dl && dl.title === exp.dialog.title && dl.titleVisible, `dialog title ${dl?.title}`);
    check(dl && dl.description === exp.dialog.description && dl.descriptionVisible, `dialog description ${dl?.description}`);
    check(dl && JSON.stringify(dl.buttons.map((b) => b.text)) === JSON.stringify([exp.dialog.cancelLabel, exp.dialog.actionLabel]) && dl.buttons.every((b) => b.visible), `dialog buttons ${JSON.stringify(dl?.buttons)}`);
    check(dl && dl.text === [exp.dialog.title, exp.dialog.description, exp.dialog.cancelLabel, exp.dialog.actionLabel].join(" "), `dialog text "${dl?.text}"`);
    check(dom.hiddenText.length === 0, `text outside the visible text: ${dom.hiddenText.join(" || ")}`);
    const action = sent.length === 1 ? sent[0].action : null;
    const wanted = SERVER_ID[record.composition](record.snapshot);
    check(action && action.name === ACTION[record.composition] && JSON.stringify(action.context) === JSON.stringify(wanted), `pressed: ${JSON.stringify(sent)}`);
    if (record.protocol === "1.0") check(sent[0]?.message?.version === "1.0", `1.0 action message ${JSON.stringify(sent[0]?.message)}`);

    results.push({ case: name, protocol: record.protocol, contract: record.contract, ...(record.control ? { control: record.control } : {}), ok: fail.length === 0, failures: fail, rendered: { pairs: dom.pairs.map((p) => [p.label, p.value]), dialog: dl && { title: dl.title, description: dl.description, buttons: dl.buttons.map((b) => b.text) }, visibleText: dom.visibleText, pressed: action && { name: action.name, context: action.context } } });
    console.log(`${fail.length === 0 ? "PASS" : "FAIL"} ${name}${record.control ? " (a negative control: must fail)" : ""}\n  VISIBLE: ${dom.visibleText}${fail.length ? "\n  " + fail.join("\n  ") : ""}`);
  }
  await browser.close();
  fs.writeFileSync(`${here}/results.json`, JSON.stringify({ renderer: "Composer's ProtocolCanvas (A2uiCanvas, @a2ui/react) with the Astryx registry, in Chromium through Playwright " + require("playwright/package.json").version, results }, null, 1) + "\n");
  // Every emitted confirmation passes, and every negative control fails.
  const real = results.filter((r) => !r.control);
  const controls = results.filter((r) => r.control);
  process.exit(real.length === 4 && real.every((r) => r.ok) && controls.length === 4 && controls.every((r) => !r.ok) ? 0 : 1);
})();
