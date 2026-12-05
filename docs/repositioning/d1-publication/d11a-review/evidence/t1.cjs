// Replicates the logic of "AC15, AC28 … whatever the text metrics" and shows whether it detects the earlier defect:
// run as built, and with the correction neutralised (the status sentence not allowed to shrink, as before f51b74d).
const { chromium } = require('playwright');
(async () => {
  for (const full of [false, true]) for (const a2ui of [0, 1]) for (const mutate of [false, true]) {
    const b = await chromium.launch(full ? { args: ['--font-render-hinting=full'] } : {});
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:3315/', { waitUntil: 'networkidle' }); await p.getByTestId('nav-library').click(); await p.waitForTimeout(900);
    const d = p.getByTestId('guide-dismiss'); await d.scrollIntoViewIfNeeded(); await d.click();
    await p.setViewportSize({ width: 390, height: 844 }); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
    if (a2ui) { await p.getByTestId('a2ui-version-select').selectOption({ index: 1 }); await p.waitForTimeout(700); }
    if (mutate) await p.addStyleTag({ content: `.cl[data-layout="narrow"] .cl-vbar > .cl-status { flex: 0 0 auto !important; max-width: none !important; } .cl[data-layout="narrow"] .cl-vbar > .cl-status > span:last-child { white-space: nowrap !important; }` });
    const geometry = () => p.evaluate(() => { const box = (s) => document.querySelector(s).getBoundingClientRect(); const status = box('[data-testid="version-status"]'); const action = box('[data-primary="true"]'); return { statusTop: Math.round(status.top), statusHeight: Math.round(status.height), actionTop: Math.round(action.top), actionRight: Math.round(action.right), bar: Math.round(box('[data-testid="version-bar"]').height), frame: Math.round(box('[data-project-canvas="composer"]:not(.cl-frame--kept)').top) }; });
    const natural = await geometry();
    const spacing = await p.evaluate(() => { const bar = document.querySelector('[data-testid="version-bar"]'); const right = bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight); const action = document.querySelector('[data-primary="true"]'); const characters = (document.querySelector('[data-testid="version-status"]').textContent ?? '').length + (action.textContent ?? '').length; return (right - action.getBoundingClientRect().right + 24) / characters; });
    await p.addStyleTag({ content: `.cl-vbar > .cl-status, .cl-vbar__primary { letter-spacing: ${spacing.toFixed(2)}px; }` });
    const wide = await geometry();
    const checks = { naturalSameRow: natural.actionTop === natural.statusTop, naturalFrame340: natural.frame <= 340, wideSameRow: wide.actionTop === wide.statusTop, statusHeightSame: wide.statusHeight === natural.statusHeight, barSame: wide.bar === natural.bar, frameSame: wide.frame === natural.frame, actionInside: wide.actionRight <= 374, noOverflow: (await p.evaluate(() => document.documentElement.scrollWidth)) <= 390 };
    const failed = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
    console.log(`${full ? 'full   ' : 'default'} A2UI ${a2ui ? '1.0  ' : '0.9.1'} ${mutate ? 'CORRECTION REMOVED' : 'as built          '} → ${failed.length ? 'FAILS: ' + failed.join(', ') : 'passes'} | natural frame ${natural.frame} status ${natural.statusHeight} | wide frame ${wide.frame} status ${wide.statusHeight} spacing ${spacing.toFixed(2)}`);
    await b.close();
  }
})();
