/**
 * Shared Confirmation Dialogs, CSA-2, the connected ones (IS-RL-14; docs/repositioning/d1-publication/functional/CONFIRMATION-DIALOGS.md): the local-only
 * build, served by its own demonstration runner with a synthetic local authority. The checks are composer-confirm-dialogs.spec.ts's M1, M3 and M4; what the
 * authority holds and what is asked of it are read, before and after, from the authority. Written before the application changed, against main at d1a0f92.
 *
 *   - L1  Approve for A2UI…, Publish to an agent group…, Stop publishing… and Withdraw approval…, each pressed two, three and six times at one place:
 *         nothing is asked of the authority.
 *   - L2  Confirmed by six presses, or by Enter held: the authority is asked once, for what the dialog said, and holds it once.
 *   - L3  Keys, focus and Escape; a withdrawal cannot be confirmed until a reason is chosen, and needs no other step.
 *
 * Nothing here is an execution: publication records only, in a synthetic authority that each test resets.
 */
import type { APIRequestContext, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { focused, keep, repeated, type Dialog } from "./confirm-dialogs";
import { boxOf, frames, hits, id, pressed, sizeOf, watched } from "./confirmations";
import { chooseVersion, openSample } from "./workspace";

const PRODUCT = "http://127.0.0.1:4517";
const HARNESS = "http://127.0.0.1:4518";
test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: process.env.CSA_MOTION === "reduce" ? "reduce" : "no-preference" } });

/** What the authority holds, read as the page reads it, without what every reading makes new. */
const held = async (request: APIRequestContext) => {
  const get = async (path: string) => (await (await request.get(`${PRODUCT}/runner/v1/${path}`, { headers: { "X-Composer-Runner": "1" } })).json()).result;
  return JSON.stringify([await get("authority"), await get("publications")], (k, v) => (/^(readAt|now|asOf|expiresAt|requestId)$/.test(k) ? undefined : v));
};

async function connected(page: Page, size: string, composition: string, version: number) {
  await page.setViewportSize(sizeOf(size));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/");
  await openSample(page);
  const status = page.getByTestId("version-status");
  const quiet = () => expect.poll(async () => /loading|Asking/.test(`${await status.getAttribute("data-standing")} ${await status.textContent()}`), { timeout: 60_000 }).toBe(false);
  await quiet();
  const item = page.getByTestId(`library-item-${composition}`);
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  await item.click();
  await quiet();
  await chooseVersion(page, version);
  await quiet();
  if (!(await page.getByTestId("tabpanel-publish").isVisible())) await status.click();
  await expect(page.getByTestId("connected-panel")).toBeVisible();
  await frames(page, 4);
}

const ask = { dialog: id("connected-dialog"), acting: id("connected-confirm"), safe: id("connected-cancel"), after: /./, scrolls: true as const, acted: async () => false };
interface Asked extends Dialog {
  /** The one request that does it. */
  path: RegExp;
  says: RegExp;
  first?: (page: Page) => Promise<void>;
}
const ASKED: Record<string, Asked> = {
  "Approve for A2UI 1.0…": { ...ask, finding: "IS-RL-14", ready: (p, s) => connected(p, s, "hotel-results", 4), opener: id("authority-approve-1.0"), path: /\/definitions\/hotel-results\/4\/approvals$/, says: /^Approved for A2UI 1\.0 on the authority: v4/ },
  "Publish to an agent group…": { ...ask, finding: "IS-RL-14", ready: (p, s) => connected(p, s, "hotel-results", 4), opener: id("authority-publish"), path: /\/publications$/, says: /^Published v4 to concierge-staging for A2UI 0\.9\.1/, first: async (p) => void (await p.getByTestId("publish-group").selectOption("concierge-staging")) },
  "Stop publishing…": { ...ask, finding: "IS-RL-14", ready: (p, s) => connected(p, s, "hotel-results", 4), opener: id("stop-concierge-test-0.9.1"), path: /\/publications\/[^/]+$/, says: /concierge-test/ },
  "Withdraw approval…": { ...ask, finding: "IS-RL-14 (safe before, and kept so)", ready: (p, s) => connected(p, s, "hotel-results", 4), opener: id("authority-withdraw"), path: /\/definitions\/hotel-results\/4\/withdrawals$/, says: /withdrawn/i, first: async (p) => void (await p.getByTestId("withdraw-reason").selectOption("incorrect")) },
};

/** What the page asks the authority to change; its checks, which an approval runs first, change nothing. */
const writes = (page: Page) => {
  const sent: string[] = [];
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    if (pathname.startsWith("/runner/v1/") && r.method() !== "GET" && !/\/(observations|validations)$/.test(pathname)) sent.push(`${r.method()} ${pathname}`);
  });
  return sent;
};

test.beforeEach(async ({ request }) => {
  const r = await request.post(`${HARNESS}/harness/v1/reset`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: {} });
  expect(r.status()).toBe(200);
});

/** Evidence sweeps only: other sizes. */
const SIZES = JSON.parse(process.env.CSA_SIZES ?? '[["390x844","tap",[0.2,0.5,0.8]],["844x390","tap",[0.7]],["1440x900","mouse",[0.3]]]') as Array<[string, "tap" | "mouse", number[]]>;
for (const [size, how, downs] of SIZES)
  test.describe(`${size}, by ${how}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const [name, d] of Object.entries(ASKED))
      test(`L1 ${name} ${size} ${how} (${d.finding}; CSA-AC1, AC3, AC4): pressed again and again at one place, nothing is asked of the authority`, async ({ page, request }) => {
        test.setTimeout(240_000);
        const sent = writes(page);
        await d.ready(page, size);
        const before = await held(request);
        const { tried, opened, wrong } = await repeated(page, { ...d, acted: async () => sent.length > 0 }, how, downs, async () => String(sent.length));
        expect(sent, "asked of the authority").toEqual([]);
        expect(wrong, "where a press acted, or the acting button was nearer than 36 px or not seen").toEqual([]);
        expect(opened).toBeGreaterThan(0);
        expect(tried).toBeGreaterThanOrEqual(5);
        expect(await held(request), "the authority holds what it held").toBe(before);
      });
  });

for (const [size, how] of [["390x844", "tap"], ["1440x900", "mouse"], ["1440x900", "Enter held"]] as const)
  test.describe(`acted ${how}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const [name, d] of Object.entries(ASKED))
      test(`L2 ${name} ${size} ${how} (CSA-AC6, AC9, AC13): confirmed, it is asked once and held once`, async ({ page, request }) => {
        test.setTimeout(180_000);
        const sent = writes(page);
        await d.ready(page, size);
        const before = await held(request);
        const cdp = await page.context().newCDPSession(page);
        await watched(page);
        await page.locator(d.opener).click();
        await expect(page.locator(d.dialog)).toBeVisible();
        await d.first?.(page);
        await expect(page.locator(d.acting)).toBeEnabled();
        const a = (await boxOf(page, d.acting))!;
        await hits(page);
        if (how === "Enter held") {
          await page.locator(d.acting).focus();
          for (let i = 0; i < 12; i++) {
            await page.keyboard.down("Enter");
            await page.waitForTimeout(33);
          }
          await page.keyboard.up("Enter");
        } else await pressed(page, cdp, how, (a.left + a.right) / 2, (a.top + a.bottom) / 2, 6, 60, 0);
        await expect(page.locator(d.dialog)).toHaveCount(0, { timeout: 60_000 });
        await expect(page.getByTestId("authoring-notice")).toContainText(d.says);
        if (how !== "Enter held") for (let i = 0; i < 3; i++) await pressed(page, cdp, how, (a.left + a.right) / 2, (a.top + a.bottom) / 2, 1, 0, 0);
        await page.waitForTimeout(400);
        expect(sent.length, sent.join(", ")).toBe(1);
        expect(sent[0]!.split(" ")[1]).toMatch(d.path);
        expect(await held(request)).not.toBe(before);
        // A key held is pressed on what has the focus then, and asks nothing more (above).
        if (how !== "Enter held") expect((await hits(page)).filter((h) => h !== "-" && h !== "connected-confirm"), "the controls that came to its place").toEqual([]);
        await expect(page.locator("dialog[open]")).toHaveCount(0);
      });
  });

for (const [name, d] of Object.entries(ASKED))
  test(`L3 ${name} 390x844 (CSA-AC5, AC10): keys, the focus, Escape; what is still to be chosen`, async ({ page, request }) => {
    test.setTimeout(180_000);
    const sent = writes(page);
    await d.ready(page, "390x844");
    const before = await held(request);
    const opener = page.locator(d.opener);
    for (const key of ["Enter", "Space"]) {
      await opener.focus();
      for (let i = 0; i < 3; i++) await page.keyboard.press(key);
      await frames(page);
      await keep(page, d);
    }
    for (const from of ["safe", "words", "words"]) {
      await opener.focus();
      await page.keyboard.press("Enter");
      const dialog = page.locator(d.dialog);
      expect(await dialog.evaluate((e) => e.matches("dialog:modal"))).toBe(true);
      await expect(page.locator(d.safe)).toBeFocused();
      const said = await dialog.evaluate((e) => ["aria-labelledby", "aria-describedby"].map((a) => (e.getAttribute(a) ?? "").split(/\s+/).filter(Boolean).map((i) => document.getElementById(i)!.textContent).join(" ")));
      expect(said[0]).toMatch(/\?$/);
      expect(said[1], "where it goes, and who is asking").toContain("Local test authority (synthetic) · signed in as Ana");
      if (from === "words") await dialog.locator("h2").click();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(page.locator("#cl-inspector"), "the panel behind it is still open").toBeVisible();
      await expect.poll(() => focused(page)).toBe(d.opener.match(/"(.+)"/)![1]);
    }
    await opener.click();
    const acting = page.locator(d.acting);
    if (name.startsWith("Withdraw")) {
      await expect(acting, "no reason, no withdrawal").toBeDisabled();
      await page.getByTestId("withdraw-reason").focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("Escape"); // a list open in the dialog closes first
      if (!(await page.locator(d.dialog).count())) await opener.click();
      await d.first!(page);
      await expect(acting).toBeEnabled();
      await page.getByTestId("withdraw-reason").selectOption("");
      await expect(acting).toBeDisabled();
    } else await expect(acting).toBeEnabled();
    await keep(page, d);
    expect(sent).toEqual([]);
    expect(await held(request)).toBe(before);
  });
