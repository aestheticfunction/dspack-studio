const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('file://' + __dirname + '/focus-order.html');
  await pg.focus('#a');
  await pg.keyboard.press('Tab');
  await pg.waitForTimeout(100);
  console.log('Tab:', JSON.stringify(await pg.evaluate(() => [log, document.getElementById('p').scrollTop, document.activeElement.id])));
  await pg.evaluate(() => { const p=document.getElementById('p'); p.style.scrollPaddingBottom='300px'; p.scrollTop=0; log.length=0; document.getElementById('a').focus(); });
  await pg.evaluate(() => document.getElementById('b').focus());
  await pg.waitForTimeout(100);
  console.log('script focus():', JSON.stringify(await pg.evaluate(() => [log, document.getElementById('p').scrollTop])));
  await b.close();
})();
