// My own fixture (not the suite's): two projects seeded the way the app stores them.
const fs = require('fs'); const H = require('./lib.cjs');
const C = (n) => JSON.parse(fs.readFileSync(H.S + '/contracts/' + n + '.json', 'utf8')).examples;
const copy = (src, from, id, name) => { const b = C(src).find(e => e.id === from); if (!b) throw new Error('no ' + from); return { ...b, id, name, prompt: String(b.prompt ?? name) }; };
const SH = [
  ['ex.invite-teammates-dialog', 'ex.r-invite', 'Invite teammates'], ['ex.notification-preferences', 'ex.r-notify', 'Notification settings'], ['ex.expense-report-form', 'ex.r-expense', 'Expense report'],
  ['ex.order-detail-summary', 'ex.r-order', 'Order detail'], ['ex.project-workspace-panels', 'ex.r-project', 'The project'], ['ex.customer-context-sheet', 'ex.r-context', 'Customer context'],
  ['ex.import-run-status', 'ex.r-import', 'Import status'], ['ex.delete-project-confirmation', 'ex.r-delete', 'Delete the project'], ['ex.support-ticket-queue', 'ex.r-queue', 'Ticket queue'],
  ['ex.docs-article-trail', 'ex.r-trail', 'Help article'],
];
const AX = [['ex.signup-basic', 'ex.r-signup', 'Sign up'], ['ex.plan-comparison', 'ex.r-plans', 'Choose a plan'], ['ex.book-consultation', 'ex.r-book', 'Book a consultation'], ['ex.recipe-creator', 'ex.r-recipe', 'Recipe'], ['ex.support-ticket-triage', 'ex.r-triage', 'Ticket triage'], ['ex.delete-project-confirmation', 'ex.r-delete', 'Delete the project']];
const TITLES = ['Welcome and eligibility', 'Choose a medical plan', 'Add dependants and beneficiaries', 'Dental and vision', 'Life and disability cover', 'Retirement contribution', 'Review payroll deductions', 'Upload supporting documents', 'Confirm your elections', 'Sign and submit', 'What happens next', 'Ask for help', 'Change of circumstances', 'Manager approval', 'Provider hand-off', 'Receive your cards', 'First claim', 'Mid-year review', 'Renewal reminder', 'Done'];
const SENT = ['Say who this is for and what they will decide.', 'Compare the plans side by side and pick one.', 'Name the people the cover extends to.', 'Optional cover, chosen separately.', 'Set the amount and who receives it.', 'Choose a percentage; the employer match is shown.', 'See what leaves each pay cheque before agreeing.', 'Proof for a dependant or a life event.', 'Everything chosen, on one screen.', 'The legal statement and a signature.'];
const journey = (id, name, n, pool, extra = {}) => ({ id, name, description: 'Enrol in this year\'s benefits, from eligibility to confirmation.', steps: Array.from({ length: n }, (_, i) => ({ id: 's' + (i + 1), title: TITLES[i % TITLES.length], surfaceId: pool[i % pool.length], ...(SENT[i] ? { description: SENT[i] } : {}), ...(extra[i] || {}) })) });
const shPool = ['ex.r-invite', 'ex.r-notify', 'ex.r-expense', 'ex.r-order', 'ex.r-project', 'ex.r-context', 'ex.r-import', 'ex.r-delete', 'ex.r-queue'];
const axPool = AX.map(a => a[1]);
const shFlows = [
  { id: 'flow.three', name: 'Bring a teammate on board', description: 'An admin invites a teammate; the teammate sets their notifications and lands in the project.', steps: [
    { id: 'a', title: 'Invite a teammate', surfaceId: 'ex.r-expense', description: 'The admin files the first expense to show how it works.', advanceOn: ['submit_for_approval'] },
    { id: 'b', title: 'Notification settings', surfaceId: 'ex.r-notify', description: 'The new teammate chooses how they hear about changes.', advanceOn: ['restore_defaults'] },
    { id: 'c', title: 'The project', surfaceId: 'ex.r-project', description: 'They land in the project, on its overview.' } ] },
  journey('flow.nine', 'Benefits enrollment, short', 9, shPool), journey('flow.twelve', 'Benefits enrollment', 12, shPool), journey('flow.twenty', 'Benefits enrollment, whole year', 20, shPool),
  { id: 'flow.states', name: 'States', steps: [ { id: 'w', title: 'Pick a plan', surfaceId: '', description: 'Compare the plans and pick one.' }, { id: 'r', title: 'Old receipt', surfaceId: 'ex.r-gone', description: 'The receipt we used to show.' }, { id: 'f', title: 'Help', surfaceId: 'ex.r-trail', description: 'Where to find help.' }, { id: 'ok', title: 'Invite', surfaceId: 'ex.r-invite' }, { id: 'ex', title: 'An example as a step', surfaceId: 'ex.order-detail-summary' } ] },
  { id: 'flow.outline', name: 'Offboarding, outlined', steps: ['Tell us who is leaving', 'Return equipment', 'Final pay and benefits', 'Close their accounts'].map((t, i) => ({ id: 'o' + i, title: t, surfaceId: '', description: SENT[i] })) },
  { id: 'flow.dupe-1', name: 'Renewal', steps: [{ id: 'a', title: 'Order', surfaceId: 'ex.r-order' }, { id: 'b', title: 'Notify', surfaceId: 'ex.r-notify' }] },
  { id: 'flow.dupe-2', name: 'Renewal', steps: [{ id: 'a', title: 'Expenses', surfaceId: 'ex.r-expense' }, { id: 'b', title: 'Notify', surfaceId: 'ex.r-notify' }] },
  { id: 'flow.legacy', name: 'Legacy, with terminal and a stale name', steps: [{ id: 'a', title: 'Expenses', surfaceId: 'ex.r-expense', advanceOn: ['submit_for_approval', 'continue_old'], terminal: true, on: [{ event: 'x', to: 'b' }] }, { id: 'b', title: 'Notify', surfaceId: 'ex.r-notify' }] },
];
const axFlows = [journey('flow.ax12', 'Sign up and choose a plan', 12, axPool), journey('flow.ax20', 'Sign up, long', 20, axPool)];
(async () => {
  const profile = process.env.PROFILE || 'v5';
  await H.run({ profile, w: 1440, h: 900 }, async (s) => {
    const p = s.page; const out = {};
    for (const [name, src, screens, flows] of [['Benefits enrollment', 'shadcn', SH.map(a => copy('shadcn', ...a)), shFlows], ['Clinic sign-up', 'astryx', AX.map(a => copy('astryx', ...a)), axFlows]]) {
      let id = (await H.projects(p)).find(x => x.name === name)?.id;
      if (!id) { await s.T('nav-projects').click(); await s.T('new-project-open').click(); await s.T('new-project-name').fill(name); await s.T('new-source-' + src).click(); await s.T('new-project-create').click(); await s.T('build-prompt').waitFor({ state: 'attached' }); id = (await H.projects(p)).find(x => x.name === name).id; }
      await p.evaluate(({ id, screens, flows }) => { localStorage.setItem('composer.project.examples.' + id, JSON.stringify(screens)); localStorage.setItem('composer.project.flows.' + id, JSON.stringify(flows)); }, { id, screens, flows });
      out[name] = id;
    }
    fs.writeFileSync(H.S + '/profiles/' + profile + '.ids.json', JSON.stringify(out)); console.log(JSON.stringify(out));
    await p.reload(); await p.waitForTimeout(2500); console.log('LIST after reload:', await s.txt('[data-testid="bw-list"]', 1200));
  });
})();
