// Independent S3 review: the agent's renderer page (upstream A2UI renderer, served catalog), driven by my own script
// on the confirmation surfaces recorded in my own run's transcripts.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const T = process.argv[2];
const read = (f) => JSON.parse(fs.readFileSync(path.join(T, f), "utf8")).entries;
(async () => {
  const server = http.createServer((req, res) => { const n = req.url === "/" ? "index.html" : req.url.slice(1); if (!["index.html", "bundle.js"].includes(n)) return res.writeHead(404).end(); res.writeHead(200, { "content-type": n.endsWith(".js") ? "text/javascript" : "text/html" }).end(fs.readFileSync(path.join(__dirname, n))); });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 720, height: 900 }, deviceScaleFactor: 2 });
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
  await page.waitForFunction(() => window.__ready === true);
  for (const [protocol, task] of [["1.0", "reserve-hotel"], ["0.9.1", "convert-estimate"], ["0.9.1", "reserve-hotel"], ["1.0", "convert-estimate"]]) {
    const catalog = read(`${protocol}-discovery.json`).find((e) => e.request.path.endsWith(`/catalogs/${protocol}`)).response.body.result.catalog;
    const entries = read(`${protocol}-${task}-json.json`);
    const confirm = entries.filter((e) => e.request.path.endsWith("/surfaces")).at(-1);
    const messages = confirm.response.body.result.messages;
    const expected = task === "reserve-hotel" ? entries.find((e) => e.request.path.endsWith("/tools/hold_choice")).response.body.result.result.confirmation : entries.find((e) => e.request.path.endsWith("/tools/check_project")).request.body;
    const name = `${protocol}-${task}`;
    await page.evaluate((a) => window.renderSurface(a), { container: name, protocol, catalog, messages, fault: null });
    await page.locator(`[data-render="${name}"] [data-surface] > *`).first().waitFor();
    const view = await page.evaluate((c) => window.inspect(c), name);
    const pairs = view.pairs.map((p) => `${p.label}=${p.value}${p.visible ? "" : " (NOT VISIBLE)"}`).join("; ");
    console.log(`RENDER ${name}: pairs [${pairs}] | dialog visible ${view.dialog.visible}: "${view.dialog.title}" / "${view.dialog.description}" / buttons ${JSON.stringify(view.dialog.buttons.map((b) => b.text))} | unsupported ${JSON.stringify(view.unsupported)}`);
    console.log(`   server-side: ${JSON.stringify(expected)}`);
    if (name === "1.0-reserve-hotel" || name === "0.9.1-convert-estimate") await page.locator(`[data-render="${name}"]`).screenshot({ path: path.join(__dirname, `${name}.png`) });
    const confirmLabel = view.dialog.buttons[0].text;
    await page.locator(`[data-render="${name}"]`).getByRole("button", { name: confirmLabel, exact: true }).click();
    const out = await page.evaluate((c) => window.outbound(c), name);
    console.log(`   pressing "${confirmLabel}" emitted ${out.length} message(s): ${JSON.stringify(out[0])}`);
    for (const fault of ["swap-values", "alter-value", "hide-item", "swap-buttons"]) {
      const c = `${name}-${fault}`;
      await page.evaluate((a) => window.renderSurface(a), { container: c, protocol, catalog, messages, fault });
      await page.locator(`[data-render="${c}"] [data-surface] > *`).first().waitFor();
      const v = await page.evaluate((x) => window.inspect(x), c);
      const diff = v.pairs.filter((p, i) => p.value !== view.pairs[i].value || !p.visible).map((p) => `${p.label}=${p.value}${p.visible ? "" : " (NOT VISIBLE)"}`);
      let pressed = "";
      if (fault === "swap-buttons") { await page.locator(`[data-render="${c}"]`).getByRole("button", { name: confirmLabel, exact: true }).click().catch(() => {}); pressed = ` | pressing "${confirmLabel}" emitted ${(await page.evaluate((x) => window.outbound(x), c)).length} message(s)`; }
      console.log(`   fault ${fault}: differing or hidden pairs [${diff.join("; ")}]${pressed}`);
    }
  }
  console.log("page errors:", JSON.stringify(errors));
  await browser.close(); server.close();
})();
