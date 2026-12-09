const H = require('./lib.cjs');
H.run({ profile: 'first-1440', w: 1440, h: 900 }, async (s) => {
  const p = s.page;
  // state after reload: was the unkept result lost, as it says?
  console.log('after reopen ids:', (await s.ids()).filter(i => /^bw-|^build-turn/.test(i) && !/bw-example-/.test(i)).join(' '));
  await s.T('bw-new').click(); await p.waitForTimeout(600);
  await s.shot('first/05-new-menu');
  console.log('menu:', await H.menu(p));
  console.log('new ids:', (await s.ids()).filter(i => /new|bw-/.test(i) && !/bw-example-/.test(i)).join(' '));
  console.log('dialog text:', await p.evaluate(() => { const d = document.querySelector('[role=dialog],[role=menu],[data-testid="bw-new-menu"]'); return d ? d.innerText.replace(/\n+/g, ' | ').slice(0, 800) : '(none)'; }));
});
