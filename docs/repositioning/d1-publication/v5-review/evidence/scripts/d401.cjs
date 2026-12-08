// D4 in the default build: the legacy editor's every step operation keeps a sentence; the older build (main) for comparison.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [label, url] of [['D4 default', 'http://localhost:3550/'], ['main default (older build)', 'http://localhost:3520/'], ['V5 default', 'http://localhost:3531/']]) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); await p.route('**/api/**', (r) => r.fulfill({ status: 503, body: '{}' }));
    const T = (t) => p.getByTestId(t);
    try {
      await p.goto(url); await p.waitForTimeout(1500);
      await T('nav-projects').click(); await T('new-project-name').fill('Sentences'); await T('new-source-shadcn').click(); await T('new-project-create').click(); await T('build-prompt').waitFor();
      const id = await p.evaluate(() => JSON.parse(localStorage.getItem('composer.projects.v1')).at(-1).id); const key = 'composer.project.flows.' + id;
      const flows = [{ id: 'flow.a', name: 'A', description: 'The journey.', steps: [
        { id: 's1', title: 'One', surfaceId: 'ex.order-detail-summary', description: 'First sentence.', advanceOn: ['download_invoice'] },
        { id: 's2', title: 'Two', surfaceId: 'ex.expense-report-form', description: '' },
        { id: 's3', title: 'Three', surfaceId: '', description: 'A waiting step keeps its sentence.', terminal: true, on: [{ event: 'x', to: 's1' }], colour: 'red' },
        { id: 's4', title: 'Four', surfaceId: 'ex.notification-preferences', description: 'Removed below.' }] }];
      await p.evaluate(({ key, flows }) => localStorage.setItem(key, JSON.stringify(flows)), { key, flows });
      await p.reload(); await T('build-prompt').waitFor();
      const afterLoad = await p.evaluate((k) => localStorage.getItem(k), key);
      console.log(label, '| storage rewritten on load:', afterLoad !== JSON.stringify(flows));
      await T('nav-preview').click(); await T('flow-flow.a').click(); await T('flow-edit-flow.a').click();
      await T('flow-step-title-0').fill('One, renamed'); await T('flow-step-down-0').click(); await T('flow-step-advance-1').fill('download_invoice, another'); await T('flow-step-remove-3').click();
      await T('flow-step-surface').selectOption('ex.import-run-status'); await T('flow-add-step').click();
      await T('flow-save').click(); await p.waitForTimeout(600);
      const saved = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
      console.log(label, '| after legacy edit:', JSON.stringify(saved[0].steps.map((s) => ({ id: s.id, title: s.title, d: s.description, adv: s.advanceOn, terminal: s.terminal, on: s.on ? 'kept' : undefined, colour: s.colour }))));
      // duplicate the project, if offered, and read the copy's flows
    } catch (e) { console.log(label, 'ERR', String(e).slice(0, 300)); }
    await ctx.close();
  }
  await b.close();
})();
