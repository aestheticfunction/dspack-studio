const H = require('./lib.cjs');
H.run({ profile: 'first-1440', w: 1440, h: 900 }, async (s) => {
  const p = s.page;
  await p.locator('[data-testid^="bw-journey-flow"]').first().click(); await p.waitForTimeout(800);
  console.log('LIST:', await s.txt('[data-testid="bw-list"]', 300)); console.log('STAGE:', await s.txt('[data-testid="bw-stage"]', 300));
  const st = await s.storage(); for (const [k, v] of Object.entries(st)) if (/flows/.test(k)) console.log(k, v.slice(0, 600));
  // add a step, then read storage immediately, then after a title edit
  await s.T('bw-add-step').click(); await p.waitForTimeout(800);
  let st2 = await s.storage(); for (const [k, v] of Object.entries(st2)) if (/flows/.test(k)) console.log('after add:', v.slice(0, 600));
  await s.T('bw-step-title').fill('Invite a teammate'); await p.keyboard.press('Tab'); await p.waitForTimeout(500);
  st2 = await s.storage(); for (const [k, v] of Object.entries(st2)) if (/flows/.test(k)) console.log('after title:', v.slice(0, 600));
  console.log('notice:', await s.txt('[data-testid="notice"]', 300));
});
