const { chromium } = require("playwright");
const C = '[data-project-canvas][data-design-system="shadcn"]';
(async () => {
  const browser = await chromium.launch();
  for (const [which, base] of [["before", "http://localhost:3323"], ["after", "http://localhost:3324"]]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(base + "/");
    await page.getByTestId("new-project").waitFor();
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("new-project-name").fill("P");
    await page.getByTestId("new-source-shadcn").click();
    await page.getByTestId("new-project-create").click();
    await page.getByTestId("build-prompt").waitFor();
    await page.getByTestId("nav-preview").click();
    await page.getByTestId("registry-shadcn").click();
    await page.getByTestId("surface-ex.delete-project-confirmation").click();
    await page.locator(`${C} input`).first().waitFor();
    const read = (sel, props) => page.locator(sel).first().evaluate((e, props) => { const cs = getComputedStyle(e); return props.map((p) => `${p}=${cs.getPropertyValue(p)}`).join(" "); }, props);
    console.log(which, "input ", await read(`${C} input`, ["padding", "font-size", "line-height", "border-top-width", "border-top-style", "height"]));
    console.log(which, "button", await read(`${C} button.bg-primary`, ["padding", "font-size", "line-height", "font-weight", "background-color", "color", "height"]));
    console.log(which, "card  ", await read(`${C} div.rounded-xl.border`, ["border-top-width", "border-top-style", "padding-top"]));
    console.log(which, "h3    ", await read(`${C} h3`, ["font-size", "line-height", "font-weight"]));
    await page.close();
  }
  await browser.close();
})();
