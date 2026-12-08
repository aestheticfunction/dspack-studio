// The local connected workspace (V5's local artifact, served by the local runner on loopback, synthetic data).
const H = require('./lib.cjs');
H.run({ profile: 'local', mock: false, url: 'http://127.0.0.1:4517/', init: () => { if (!localStorage.getItem('composer.experimental.workspace.onboarding')) localStorage.setItem('composer.experimental.workspace.onboarding', JSON.stringify({ schema: 'composer.experimental.workspace/onboarding', version: 1, data: { dismissed: true } })); } }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a);
  L('bar', await p.evaluate(() => { const b = document.querySelector('[data-testid="app-bar"]'); return b && [...b.attributes].map(a => a.name + '=' + a.value).join(' '); }));
  // the Sample, connected
  await s.T('nav-library').click().catch(async () => { await s.T('nav-projects').click(); await s.T('nav-library').click(); }); await p.waitForTimeout(3000);
  L('sample status', await s.txt('[data-testid="version-status"]', 300));
  await s.shot('local/01-sample-compositions-connected');
  L('sample nav', (await s.ids('[data-testid="app-bar"]')).join(' '));
  // a new project: Build is the V5 workspace
  await s.T('nav-projects').click(); await p.waitForTimeout(500); await s.T('new-project-open').click(); await s.T('new-project-name').fill('Local check'); await s.T('new-source-shadcn').click(); await s.T('new-project-create').click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(1500);
  L('frame', await p.evaluate(() => { const f = document.querySelector('[data-testid="build-frame"]'); return [...f.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name + '=' + a.value).join(' '); }));
  L('place bar', (await s.ids()).filter(x => /^nav-|place-bar/.test(x)).join(' '));
  L('stage', await s.txt('[data-testid="bw-stage"]', 500));
  L('models', await p.evaluate(() => { const m = document.querySelector('[data-testid="build-model"]'); return m && [...m.options].map(o => o.textContent).join(','); }));
  await s.shot('local/02-new-project-build');
  // empty journey with a step, then Compositions for the project
  await s.T('bw-new').click(); await s.T('bw-new-empty').click(); await p.waitForTimeout(700); await s.T('bw-add-step').click(); await p.waitForTimeout(700);
  await s.shot('local/03-empty-journey-step');
  await s.T('nav-compositions').click(); await p.waitForTimeout(2500); L('project compositions', await s.txt('main', 400));
  await s.shot('local/04-project-compositions');
  L('net', s.net.slice(0, 12).join(' | '));
});
