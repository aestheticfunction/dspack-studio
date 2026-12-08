// #173's emulation, instrumented: does the inserted order take effect on every page (canary), with and without a rule
// that forces a restyle, and how many genuine differences would V5's "both shipped reads agree" filter drop?
const { chromium } = require('playwright');
const PREVIOUS = 'properties, theme, utilities, reset, astryx-base', CORRECTED = 'properties, theme, reset, astryx-base, utilities';
const compare = async (page, order, force) => page.evaluate(async ({ order, force }) => {
  const still = document.createElement('style'); still.textContent = '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}'; document.head.appendChild(still);
  // canary: one rule in `utilities`, one in `reset`; whichever layer is later wins
  const cs = document.createElement('style'); cs.textContent = '@layer utilities { #lo-canary { outline-width: 3px; outline-style: solid } } @layer reset { #lo-canary { outline-width: 7px; outline-style: solid } }'; document.head.appendChild(cs);
  const can = document.createElement('i'); can.id = 'lo-canary'; document.body.appendChild(can);
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await frame();
  const els = [...document.body.querySelectorAll('*')];
  const snap = () => els.map((e) => { const c = getComputedStyle(e); const o = {}; for (let i = 0; i < c.length; i++) { const k = c[i]; if (!k.startsWith('--')) o[k] = c.getPropertyValue(k); } return o; });
  const canary = () => getComputedStyle(can).outlineWidth;
  const a = snap(); const c0 = canary();
  const st = document.createElement('style'); st.textContent = `@layer ${order};` + (force ? ' * {}' : ''); document.head.insertBefore(st, document.head.firstChild);
  await frame(); const b = snap(); const c1 = canary();
  st.remove(); await frame(); const again = snap(); const c2 = canary();
  const scopeOf = (e) => { const ds = e.closest('[data-design-system]'); return ds?.getAttribute('data-design-system') === 'shadcn' ? 'shadcn' : e.closest('[data-astryx-canvas], [data-design-system]') ? 'astryx' : 'chrome'; };
  const out = { elements: els.length, canary: [c0, c1, c2], counted: { shadcn: 0, astryx: 0, chrome: 0 }, pairs: 0, droppedByFilter: { shadcn: 0, astryx: 0, chrome: 0 }, droppedProps: {}, notRestored: 0, sample: [] };
  els.forEach((e, i) => { if (e === can) return; const A = a[i], B = b[i], G = again[i]; const diff = Object.keys(A).filter((k) => A[k] !== B[k]); if (!diff.length) { if (Object.keys(A).some((k) => A[k] !== G[k])) out.notRestored++; return; }
    const kept = diff.filter((k) => A[k] === G[k]), dropped = diff.filter((k) => A[k] !== G[k]); const sc = scopeOf(e);
    if (kept.length) { out.counted[sc]++; out.pairs += kept.length; if (sc !== 'shadcn' && out.sample.length < 6) out.sample.push(sc + ' ' + e.tagName.toLowerCase() + '#' + (e.getAttribute('data-testid') || '') + ' ' + kept.slice(0, 4).map((k) => `${k}:${A[k]}->${B[k]}`).join('; ')); }
    if (dropped.length) { out.droppedByFilter[sc]++; dropped.forEach((k) => out.droppedProps[k] = (out.droppedProps[k] || 0) + 1); } });
  still.remove(); cs.remove(); can.remove(); return out;
}, { order, force });
const newProject = async (p, source) => { await p.getByTestId('nav-projects').click(); const o = p.getByTestId('new-project-open'); await p.waitForTimeout(500); if (await o.isVisible().catch(() => false)) await o.click(); await p.getByTestId('new-project-name').fill('Layers ' + source); await p.getByTestId('new-source-' + source).click(); await p.getByTestId('new-project-create').click(); await p.getByTestId('build-prompt').waitFor({ state: 'attached' }); };
const preview = async (p, source, surface) => { await newProject(p, source); await p.getByTestId('nav-preview').click(); await p.getByTestId('registry-' + source).click(); await p.getByTestId('surface-' + surface).click(); await p.locator('[data-project-canvas]').first().waitFor(); await p.waitForTimeout(1200); };
(async () => {
  const b = await chromium.launch(); const [label, url, order] = [process.argv[2], process.argv[3], process.argv[4] === 'corrected' ? CORRECTED : PREVIOUS];
  const DISMISSED = JSON.stringify({ schema: 'composer.experimental.workspace/onboarding', version: 1, data: { dismissed: true } });
  const expPages = { 'Projects (exp)': async (p) => { await p.goto(url); await p.waitForTimeout(3000); }, 'Build first visit shadcn (exp)': async (p) => { await p.goto(url); await p.waitForTimeout(2000); await newProject(p, 'shadcn'); await p.locator('[data-testid^="starter-thumb-"]').first().waitFor(); await p.waitForTimeout(2500); }, 'Build first visit astryx (exp)': async (p) => { await p.goto(url); await p.waitForTimeout(2000); await newProject(p, 'astryx'); await p.locator('[data-testid^="starter-thumb-"]').first().waitFor(); await p.waitForTimeout(2500); } };
  const webPages = { 'apps/web home': async (p) => { await p.goto(url); await p.waitForTimeout(4000); } };
  const defPages = { 'Projects': async (p) => { await p.goto(url); await p.waitForTimeout(2500); }, 'Preview shadcn delete-project': async (p) => { await p.goto(url); await p.waitForTimeout(1500); await preview(p, 'shadcn', 'ex.delete-project-confirmation'); }, 'Preview astryx signup': async (p) => { await p.goto(url); await p.waitForTimeout(1500); await preview(p, 'astryx', 'ex.signup-basic'); } };
  const pages = process.argv[5] === 'exp' ? expPages : process.argv[5] === 'web' ? webPages : defPages;
  for (const [name, go] of Object.entries(pages)) for (const force of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); await ctx.addInitScript((v) => { try { if (!localStorage.getItem('composer.experimental.workspace.onboarding')) localStorage.setItem('composer.experimental.workspace.onboarding', v); } catch {} }, DISMISSED); await p.route('**/api/models', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: ['scripted'] }) })); await p.route('**/api/**', (r) => r.fulfill({ status: 503, body: '{}' }));
    try { await go(p); await p.mouse.move(0, 0); const r = await compare(p, order, force); console.log(label, '|', name, '|', force ? 'forced (* {})' : 'layer-only', '|', JSON.stringify(r)); } catch (e) { console.log(label, name, 'ERR', String(e).slice(0, 200)); }
    await ctx.close();
  }
  await b.close();
})();
