// Drive the independent host in a real browser: every fixture action is performed on the rendered surface (typing the
// carried values, then clicking the rendered button) and the dispatched payload is compared with Composer's.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const dir = __dirname, PRIVATE = "SYNTH-PRIVATE-0000";
const doc = JSON.parse(fs.readFileSync(path.join(dir, "instances.json"), "utf8"));
const server = http.createServer((q, r) => { const f = path.join(dir, q.url === "/" ? "index.html" : q.url); r.writeHead(fs.existsSync(f) ? 200 : 404, { "content-type": f.endsWith(".js") ? "text/javascript" : "text/html" }); r.end(fs.existsSync(f) ? fs.readFileSync(f) : ""); });
server.listen(0, async () => {
  const port = server.address().port;
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = []; page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`http://localhost:${port}/`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await page.waitForTimeout(300);
  const out = { cases: [], errors };
  for (const c of doc.cases) {
    const sec = page.locator(`[data-case="${c.id}"]`);
    const text = (await sec.innerText()).trim();
    const hosts = await sec.locator("*").evaluateAll((els) => els.filter((e) => e.tagName.startsWith("A2UI-REACT-")).length);
    // Input components bound to /input/<name>, from the case's own messages.
    const bound = {};
    for (const m of c.messages) for (const comp of m.updateComponents?.components ?? []) for (const v of Object.values(comp)) if (v && typeof v === "object" && typeof v.path === "string" && v.path.startsWith("/input/")) bound[v.path.slice(7)] = comp.id;
    const results = [];
    for (const a of c.actions) {
      await page.evaluate(() => { window.__actions = []; });
      for (const k of a.carries) {
        const want = a.message.action.context[k] === "[sensitive]" ? PRIVATE : a.message.action.context[k];
        const field = sec.locator(`[data-a2ui-id="${bound[k]}"] input, input[data-a2ui-id="${bound[k]}"]`).first();
        await field.fill(String(want));
      }
      // A confirmation dialog holds "Not now" and its own confirm button: press the confirm label it declares.
      const comp = c.messages.flatMap((m) => m.updateComponents?.components ?? []).find((x) => x.id === a.componentId) ?? {};
      const confirm = comp.actionLabel ?? comp.confirmLabel;
      const scope = sec.locator(`[data-a2ui-id="${a.componentId}"]`).locator("xpath=descendant-or-self::button");
      const btn = confirm ? sec.getByRole("button", { name: confirm, exact: true }) : scope.first();
      let clicked = true; try { await btn.click({ timeout: 3000 }); } catch { clicked = false; }
      await page.waitForTimeout(80);
      const got = (await page.evaluate(() => window.__actions))[0]?.action;
      const want = a.message.action;
      const diffs = [];
      if (!clicked) diffs.push("button not clickable");
      else if (!got) diffs.push("nothing dispatched");
      else {
        for (const f of ["name", "surfaceId", "sourceComponentId"]) if (got[f] !== want[f]) diffs.push(`${f} ${got[f]} != ${want[f]}`);
        for (const [k, v] of Object.entries(want.context)) { const exp = v === "[sensitive]" ? PRIVATE : v; if (JSON.stringify(got.context?.[k]) !== JSON.stringify(exp)) diffs.push(`context.${k} ${JSON.stringify(got.context?.[k])} != ${JSON.stringify(exp)}`); }
        if (Object.keys(got.context ?? {}).sort().join() !== Object.keys(want.context).sort().join()) diffs.push("context keys differ");
      }
      results.push({ action: a.name, component: a.componentId, ok: diffs.length === 0, diffs, privateOnWire: !!got && JSON.stringify(got.context ?? {}).includes(PRIVATE) });
    }
    out.cases.push({ id: c.id, rendered: text.length > 0, hosts, actions: results });
  }
  await page.screenshot({ path: path.join(dir, "independent-host.png"), fullPage: true });
  console.log(JSON.stringify(out, null, 1)); await b.close(); server.close();
});
