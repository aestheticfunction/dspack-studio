// V5 exploration screens: node shoot.cjs <absolute path to this directory> <output directory>. 1440 and 390 px, DSF 2; the record keeps them at one CSS pixel per pixel, JPEG quality 82.
const { chromium } = require("playwright");
const [dir, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  for (const name of ["a-storyboard", "a-walk", "b-map", "c-script"]) {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      await p.goto(`file://${dir}/${name}.html`);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      await p.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: w === 390 });
      console.log(name, w, "horizontal overflow px:", over);
      await p.close();
    }
  }
  await b.close();
})();
