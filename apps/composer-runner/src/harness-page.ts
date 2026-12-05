/**
 * The harness: the demonstration's chrome, visibly outside the product frame (PUBLICATION.md §6, boundary 8). It
 * chooses the test person, resets the demonstration, flips the fault switch and runs one scenario. The product is
 * framed from its own origin; the harness's API answers only the harness's own origin.
 */
export const HARNESS_HTML = (productOrigin: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Composer demonstration harness</title>
<link rel="stylesheet" href="/harness.css">
<script src="/harness.js" defer></script>
</head>
<body>
<header class="ribbon" aria-label="Demonstration harness, outside the product">
  <p class="what"><strong>Demonstration harness</strong> · outside the product · a local test authority with synthetic people and agents. Nothing here is live.</p>
  <div class="controls">
    <label>Test person
      <select id="person" data-testid="harness-person">
        <option value="ana">Ana (author, approver, publisher)</option>
        <option value="ben">Ben (author only)</option>
      </select>
    </label>
    <label>Lose the next write's answer
      <select id="lose" data-testid="harness-lose">
        <option value="">No</option>
        <option value="after-forwarding">After the authority applied it</option>
        <option value="before-forwarding">Before it was sent</option>
      </select>
    </label>
    <label>of
      <select id="lose-only" data-testid="harness-lose-only">
        <option value="">any kind</option>
        <option value="send">Send</option>
        <option value="validate">the authority’s checks</option>
        <option value="approve">Approve</option>
        <option value="publish">Publish</option>
        <option value="stop-publishing">Stop publishing</option>
        <option value="withdraw">Withdraw</option>
        <option value="restore">Restore</option>
      </select>
    </label>
    <label class="check"><input type="checkbox" id="offline" data-testid="harness-offline"> Runner stops answering</label>
    <button type="button" id="other-v5" data-testid="harness-other-v5">Cara sends a different Hotel results v5</button>
    <button type="button" id="reset" data-testid="harness-reset">Reset demonstration</button>
  </div>
  <p class="status" id="status" role="status" data-testid="harness-status">Starting…</p>
</header>
<iframe id="product" title="Composer (local test authority)" src="${productOrigin}/" allow="clipboard-write ${productOrigin}" data-testid="harness-product"></iframe>
</body>
</html>
`;

export const HARNESS_JS = `"use strict";
const call = async (method, path, body) => {
  const r = await fetch(path, { method, headers: { "X-Composer-Harness": "1", ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return r.json();
};
const $ = (id) => document.getElementById(id);
const say = (text) => { $("status").textContent = text; };
const reloadProduct = () => { const f = $("product"); f.src = f.src; };
async function refresh() {
  const s = await call("GET", "/harness/v1/state");
  if (!s.ok) return say("The runner refused the harness.");
  const r = s.result;
  $("person").value = r.person;
  $("lose").value = r.faults.lose ?? "";
  $("lose-only").value = r.faults.loseOnly ?? "";
  $("offline").checked = r.faults.offline;
  say("Demonstration " + String(r.instance).slice(0, 8) + ", seeded at " + new Date(r.seededAt).toLocaleTimeString() + ". Signed in to the product as " + r.people[r.person].name + ".");
}
window.addEventListener("DOMContentLoaded", () => {
  $("person").addEventListener("change", async (e) => { await call("POST", "/harness/v1/person", { person: e.target.value }); reloadProduct(); await refresh(); });
  const setLose = async () => { await call("POST", "/harness/v1/faults", { lose: $("lose").value || null, loseOnly: $("lose-only").value || null }); await refresh(); };
  $("lose").addEventListener("change", setLose);
  $("lose-only").addEventListener("change", setLose);
  $("offline").addEventListener("change", async (e) => { await call("POST", "/harness/v1/faults", { offline: e.target.checked }); await refresh(); });
  $("reset").addEventListener("click", async () => { say("Reseeding…"); await call("POST", "/harness/v1/reset"); reloadProduct(); await refresh(); });
  $("other-v5").addEventListener("click", async () => { const r = await call("POST", "/harness/v1/scenarios/other-v5"); say(r.ok ? "Cara sent her own Hotel results v5 to the authority." : "The authority refused Cara's v5."); });
  refresh();
});
`;

export const HARNESS_CSS = `
:root { color-scheme: light; --ink: #1c1917; --muted: #57534e; --band: #fef3c7; --edge: #b45309; }
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; font: 14px/1.4 system-ui, sans-serif; color: var(--ink); background: #fafaf9; }
body { display: flex; flex-direction: column; }
.ribbon { background: var(--band); border-bottom: 3px dashed var(--edge); padding: 8px 16px; display: grid; gap: 6px; }
.ribbon p { margin: 0; }
.controls { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
.controls label { display: inline-flex; gap: 6px; align-items: center; color: var(--muted); }
.controls select, .controls button { font: inherit; min-height: 32px; }
.status { color: var(--muted); font-size: 13px; }
iframe { flex: 1; width: 100%; border: 0; background: white; }
`;
