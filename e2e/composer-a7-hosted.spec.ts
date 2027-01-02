/**
 * A7, H-5: what a pilot participant reads when hosted AI is not there for them. The experimental page, as Pilot A will
 * serve it, against the replies its Worker gives (worker/pilot/refusals.mjs, imported, not copied). No model is called.
 *
 * The public Worker's `/api/models` has no `hosted`, and every other suite stubs it that way: they are the control that
 * a page without the pilot says what it always has.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { REFUSALS, refusal } from "../apps/composer/worker/pilot/refusals.mjs";
import { A2UI_VERSION_KEY, expect, test } from "./a2ui-version";
import { openNew } from "./v5";
import { buildIsOpen } from "./workspace";

type Code = keyof typeof REFUSALS;
const contract = JSON.parse(readFileSync(new URL("../packages/contracts/shadcn-v3.dspack.json", import.meta.url), "utf8")) as { examples: Array<{ id: string; surface: unknown }> };
const EXPENSE = "a form to submit an expense report for approval";
const HAIKU = { available: true, model: "anthropic/claude-haiku-4.5", label: "Claude Haiku 4.5", until: Date.now() + 3_600_000 };
const refuse = (code: Code) => ({ status: REFUSALS[code].status, body: { ...refusal(code), calls: [] } });

type Reply = (posted: string) => { status: number; body?: object; location?: string };
type Site = { reply?: Reply; size?: { width: number; height: number }; tour?: boolean; providers?: object };

/** The page against `/api/models` answering `answer`. Returns what was posted to `/api/propose`. */
async function site(page: Page, answer: object, { reply = () => refuse("no-session"), size = { width: 1440, height: 900 }, tour = false, providers }: Site = {}) {
  const asked: string[] = [];
  await page.route("**/api/**", (route) => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(answer) }));
  await page.route("**/api/propose", (route) => {
    const posted = route.request().postData() ?? "";
    asked.push(posted);
    const { status, body, location } = reply(posted);
    return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body ?? {}), ...(location ? { headers: { location } } : {}) });
  });
  if (!tour) await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  if (providers) await page.addInitScript((p) => localStorage.setItem("composer.providers.v1", JSON.stringify(p)), providers);
  await page.setViewportSize(size);
  await page.goto("/");
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  return asked;
}
async function project(page: Page) {
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill("Pilot");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await buildIsOpen(page);
}
/** The pilot Worker's answer: `hosted` is what it says for this person. */
const answerFor = (hosted: object) => ({ models: (hosted as { available: boolean }).available ? ["scripted", "hosted-ai"] : ["scripted"], hosted });
/** The pilot's Worker: `hosted` is its answer for this person, `reply` what a request to generate gets. */
async function pilot(page: Page, hosted: object, reply?: Reply) {
  const asked = await site(page, answerFor(hosted), reply ? { reply } : {});
  await project(page);
  return asked;
}
async function ask(page: Page) {
  await openNew(page, "screen");
  await page.getByTestId("build-prompt").fill(EXPENSE);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
}

test("outside a session, the page says which it is where the person would start, offers no hosted model and asks for nothing", async ({ page }) => {
  const asked = await pilot(page, { available: false, ...refusal("no-session") });
  await expect(page.getByTestId("bw-home-no-model")).toContainText(REFUSALS["no-session"].message);
  await openNew(page, "screen");
  await expect(page.getByTestId("availability-build")).toContainText(REFUSALS["no-session"].message);
  await expect(page.getByTestId("build-model")).toHaveCount(0);
  expect((await new AxeBuilder({ page }).include('[data-testid="build-new-dialog"]').withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze()).violations).toEqual([]);
  await page.getByTestId("availability-settings").click();
  await expect(page.getByTestId("hosted-availability")).toHaveText("Unavailable");
  await expect(page.getByTestId("hosted-access")).toHaveText(REFUSALS["no-session"].message);
  expect(asked).toEqual([]);
});

test("in a session, the model has the name the Worker gives it, and Settings says until when", async ({ page }) => {
  await pilot(page, HAIKU);
  await openNew(page, "screen");
  await expect(page.getByTestId("build-model").locator("option:checked")).toHaveText("Claude Haiku 4.5 (hosted)");
  await page.getByTestId("build-new-cancel").click();
  await page.getByTestId("nav-settings").click();
  await expect(page.getByTestId("active-provider")).toContainText("Hosted · Claude Haiku 4.5");
  await expect(page.getByTestId("hosted-access")).toHaveText(/^Claude Haiku 4\.5\. Your session is open until \d{1,2}:\d{2}/);
});

for (const code of ["session-expired", "session-budget", "participant-budget", "day-budget", "pilot-budget", "revoked", "paused", "rate-limited"] as Code[]) {
  test(`refused while working (${code}): the draft says so in the Worker's words, not that the model failed`, async ({ page }) => {
    await pilot(page, HAIKU, () => refuse(code));
    await ask(page);
    const frame = page.getByTestId("bw-draft-unavailable");
    await expect(frame).toContainText(`${REFUSALS[code].message} Your request is kept.`);
    await expect(frame).toContainText(EXPENSE);
    await expect(frame).not.toContainText("could not make a screen");
    await expect(page.getByTestId("bw-draft-what")).toContainText(REFUSALS[code].message);
    await expect(page.getByTestId("bw-draft-todo")).toHaveCount(0);
    expect(await page.getByTestId("bw-stage").innerText()).not.toMatch(/hosted-ai|budget"|calls|\b40[13]\b/);
  });
}

test("a Try again that is refused says why, and the draft it was for is unchanged", async ({ page }) => {
  let spent = false;
  const surface = contract.examples.find((e) => e.id === "ex.expense-report-form")!.surface;
  const call = { inputTokens: 1000, outputTokens: 500, durationMs: 5, outcome: "ok", model: "claude-haiku-4-5" };
  let calls = 0;
  await pilot(page, HAIKU, () => (spent ? refuse("day-budget") : { status: 200, body: { json: calls++ === 0 ? { intent: "structured-input", restated: EXPENSE } : surface, raw: "", model: "claude-haiku-4-5", usage: null, calls: [call] } }));
  await ask(page);
  await expect(page.getByTestId("build-accept-1")).toBeVisible();
  spent = true;
  await page.getByTestId("bw-try-again").click();
  await expect(page.getByTestId("bw-try-failed")).toHaveText(`Trying again made nothing: ${REFUSALS["day-budget"].message} This draft is unchanged.`);
  await expect(page.getByTestId("build-accept-1")).toBeVisible();
});

test("a sign-in that ended says to reload, not that the model failed", async ({ page }) => {
  await pilot(page, HAIKU, () => ({ status: 302, location: "https://synthetic-team.cloudflareaccess.com/cdn-cgi/access/login" }));
  await ask(page);
  await expect(page.getByTestId("bw-draft-unavailable")).toContainText("Your sign-in has expired. Keep any draft you want, then reload this page to sign in again.");
});

/*
 * H3: the page says what is saved, what is sent, and to whom (docs/repositioning/d1-publication/functional/DISCLOSURES.md).
 * One artifact serves the public site and the pilot, so each test gives the page one of their answers.
 */
/** The public Worker's answer with hosted AI off: no `hosted` part. */
const PUBLIC = { models: ["scripted"] };
const SENT = ["your request", "your design system’s rules and components", "example screens for the same purpose, including ones you have kept, with their requests", "that screen and the request that made it"];
const KEEPS = "This pilot’s servers don’t keep what you write or what comes back.";
const VISITS = "Cloudflare measures visits to this site.";
const AXE = ["wcag2a", "wcag2aa", "wcag22aa"];
const violations = async (page: Page, include?: string) => {
  const axe = new AxeBuilder({ page }).withTags(AXE);
  return (await (include ? axe.include(include) : axe).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};
/** `first` comes before `then` in the document, which is the order a screen reader reads them in. */
const before = (page: Page, first: string, then: string) =>
  page.evaluate(([a, b]) => !!(document.querySelector(`[data-testid="${a}"]`)!.compareDocumentPosition(document.querySelector(`[data-testid="${b}"]`)!) & Node.DOCUMENT_POSITION_FOLLOWING), [first, then] as const);

test("H3, in a session: New screen and New journey say what is sent, before the first press, with nothing to open", async ({ page }) => {
  const asked = await pilot(page, HAIKU);
  for (const [kind, box, press] of [["screen", "build-prompt", "build-run"], ["journey", "build-flow-goal", "flow-plan-run"]] as const) {
    await openNew(page, kind);
    const line = page.getByTestId("new-sends");
    await expect(line).toBeVisible();
    await expect(line).toContainText("Claude Haiku 4.5 drafts on its provider’s servers.");
    for (const part of SENT) await expect(line).toContainText(part);
    await expect(line).toContainText("The checks run in this browser.");
    // Nothing was opened for it, and it is read before the button: in the document, and with the box that takes focus,
    // where Enter presses the button. What the pilot keeps stands under the button, and is said with the box too.
    await expect(page.getByTestId("pilot-kept")).toBeVisible();
    await expect(page.getByTestId("pilot-kept")).toContainText(KEEPS);
    if (kind === "screen") await expect(page.getByTestId("build-options-wrap")).not.toHaveAttribute("open", "");
    expect(await before(page, "new-sends", press)).toBe(true);
    expect(await before(page, press, "pilot-kept")).toBe(true);
    await expect(page.getByTestId(box)).toHaveAccessibleDescription(/It is sent your request.*This pilot’s servers/s);
    expect(await violations(page, '[data-testid="build-new-dialog"]')).toEqual([]);
    await page.getByTestId("build-new-cancel").click();
  }
  expect(asked).toEqual([]);
});

test("H3, in a session: Settings says what is sent, with the pilot's line under it, and that visits are measured", async ({ page }) => {
  await pilot(page, HAIKU);
  await page.getByTestId("nav-settings").click();
  const sends = page.getByTestId("hosted-sends");
  await expect(sends).toContainText("Claude Haiku 4.5 drafts on its provider’s servers.");
  for (const part of SENT) await expect(sends).toContainText(part);
  await expect(page.getByTestId("pilot-kept")).toContainText(KEEPS);
  await expect(page.getByTestId("pilot-kept")).toContainText("saved in your project, in this browser");
  await expect(page.getByTestId("pilot-kept")).toContainText("your email address and sign-ins");
  await expect(page.getByTestId("pilot-kept")).toContainText("we can’t check that");
  expect(await before(page, "hosted-sends", "pilot-kept")).toBe(true);
  await expect(page.getByTestId("page-visits")).toHaveText(VISITS);
  expect(await violations(page)).toEqual([]);
});

test("H3, without a session: the pilot's line is still there, and no model is named that the endpoint did not name", async ({ page }) => {
  await pilot(page, { available: false, ...refusal("no-session") });
  await openNew(page, "screen");
  // Nothing is sent from here: no model is in use.
  await expect(page.getByTestId("new-sends")).toHaveCount(0);
  await page.getByTestId("availability-settings").click();
  await expect(page.getByTestId("pilot-kept")).toContainText(KEEPS);
  await expect(page.getByTestId("hosted-sends")).toContainText("The hosted model drafts on its provider’s servers.");
  await expect(page.getByTestId("hosted-sends")).not.toContainText("Haiku");
});

test("H3, no `hosted` part, as on the public site with hosted AI on: what is sent, and nothing of the pilot", async ({ page }) => {
  await site(page, { models: ["scripted", "hosted-ai"] });
  await project(page);
  await openNew(page, "screen");
  await expect(page.getByTestId("new-sends")).toContainText("drafts on its provider’s servers.");
  await expect(page.getByTestId("new-sends")).not.toContainText("pilot");
  await expect(page.getByTestId("pilot-kept")).toHaveCount(0);
  await page.getByTestId("build-new-cancel").click();
  await page.getByTestId("nav-settings").click();
  await expect(page.getByTestId("hosted-sends")).toContainText("drafts on its provider’s servers.");
  await expect(page.getByTestId("pilot-kept")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText("don’t keep");
});

test("H3, public, with no model: the start page and Settings are true, and nothing is said of what hosted AI keeps", async ({ page }) => {
  await site(page, PUBLIC);
  await expect(page.locator(".ph-hero__note")).toHaveText("Your projects are saved in this browser. Nothing to install.");
  await project(page);
  await openNew(page, "screen");
  await expect(page.getByTestId("new-sends")).toHaveCount(0);
  // Control: the scripted model's words are as before, under Options.
  await page.getByTestId("build-settings").click();
  await expect(page.getByTestId("build-privacy")).toHaveText("Example replay. No model is called, and nothing leaves this machine.");
  await page.getByTestId("build-new-cancel").click();
  await openNew(page, "journey");
  await expect(page.getByTestId("new-sends")).toHaveCount(0);
  await page.getByTestId("build-new-cancel").click();
  await page.getByTestId("nav-settings").click();
  await expect(page.getByTestId("hosted-availability")).toHaveText("Unavailable");
  await expect(page.getByTestId("hosted-sends")).toHaveText("Not available here, so nothing is sent to it.");
  await expect(page.getByTestId("pilot-kept")).toHaveCount(0);
  const main = page.locator("main");
  for (const said of ["don’t keep", "drafts on its provider’s servers", "the provider not to keep", "nothing to set up"]) await expect(main).not.toContainText(said);
  await expect(page.getByTestId("page-visits")).toHaveText(VISITS);
  expect(await violations(page)).toEqual([]);
});

for (const [where, baseUrl] of [["on this computer", "http://localhost:11434"], ["on another computer", "http://192.168.1.20:11434"]] as const) {
  test(`H3, Ollama at an address ${where}: New screen and Settings say where it goes, and on what condition it stays`, async ({ page }) => {
    await site(page, PUBLIC, { providers: { ollama: { baseUrl, model: "qwen3:30b" }, openai: null, active: "ollama:qwen3:30b" } });
    await project(page);
    await openNew(page, "screen");
    const line = page.getByTestId("new-sends");
    await expect(line).toContainText("through the local agent to the address in Settings");
    await expect(line).toContainText("If the model there runs on this computer, what you send stays on it.");
    await expect(line).not.toContainText("nothing leaves");
    await expect(page.getByTestId("pilot-kept")).toHaveCount(0);
    await page.getByTestId("build-new-cancel").click();
    await page.getByTestId("nav-settings").click();
    await expect(page.getByTestId("ollama-url")).toHaveValue(baseUrl);
    const settings = page.getByTestId("local-sends");
    await expect(settings).toContainText("through the local agent to the address set below");
    for (const part of SENT) await expect(settings).toContainText(part);
    await expect(settings).toContainText("If the model there runs on this computer, what you send stays on it.");
    for (const said of ["on your own machine", "holds the endpoint", "never stores", "nothing leaves"]) await expect(page.locator("main")).not.toContainText(said);
  });
}

// The release correction that H3 carried forward (DISCLOSURES.md, section 14), made with SW-1, which changes the same file.
for (const [which, active, providers] of [
  ["Ollama at another computer's address", "ollama:qwen3:30b", { ollama: { baseUrl: "http://192.168.1.20:11434", model: "qwen3:30b" }, openai: null }],
  ["an OpenAI-compatible provider", "openai:remote-model", { ollama: null, openai: { baseUrl: "https://models.example.com/v1", model: "remote-model" } }],
] as const) {
  test(`H3, ${which}, with the agent not running: the notice says how the model is reached, not where it runs, and nothing is asked of anyone`, async ({ page }) => {
    const toAgent: string[] = [];
    await page.route(/^http:\/\/localhost:8787/, (route) => (toAgent.push(new URL(route.request().url()).pathname), route.abort("connectionrefused")));
    const asked = await site(page, answerFor(HAIKU), { providers: { ...providers, active } });
    await project(page);
    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill(EXPENSE);
    const before = toAgent.length;
    await page.getByTestId("build-run").click();
    const notice = page.getByText("This model is reached through the local agent, which isn’t running.");
    await expect(notice.first()).toBeVisible();
    await expect(notice.first()).toContainText("Start it (pnpm --filter agent dev), or choose Hosted or Scripted in Settings.");
    await expect(page.locator("body")).not.toContainText("runs on your machine through the local agent");
    // No other provider stands in for the one that was chosen, and it is still the one chosen.
    expect(asked).toEqual([]);
    expect(toAgent.slice(before).filter((path) => path !== "/health" && path !== "/models")).toEqual([]);
    expect(JSON.parse((await page.evaluate(() => localStorage.getItem("composer.providers.v1")))!)).toMatchObject({ active });
  });
}

test("H3, the OpenAI-compatible key: passed to the agent and not saved in this browser, as the page says", async ({ page }) => {
  const KEY = "sk-h3-not-a-real-key";
  const toAgent: string[] = [];
  const elsewhere: string[] = [];
  await page.route(/^http:\/\/localhost:8787/, (route) => {
    const path = new URL(route.request().url()).pathname;
    toAgent.push(route.request().postData() ?? "");
    const body = path === "/provider/test" ? { ok: true, models: ["fixture-model"] } : path === "/models" ? { models: ["scripted"] } : { ok: true };
    return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  });
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost:8787") && `${r.url()} ${JSON.stringify(r.headers())} ${r.postData() ?? ""}`.includes(KEY)) elsewhere.push(r.url());
  });
  await site(page, PUBLIC);
  await page.getByTestId("nav-settings").click();
  await expect(page.getByTestId("agent-status")).toHaveText("Agent connected");
  await expect(page.getByTestId("openai-key")).toHaveAttribute("placeholder", "sk-… (not saved in this browser)");
  await expect(page.getByTestId("local-saved")).toContainText("A key you type is held in this page’s memory, passed to the agent and not saved.");
  await page.getByTestId("openai-key").fill(KEY);
  await page.getByTestId("openai-test").click();
  await page.getByTestId("openai-model-fixture-model").click();
  await expect(page.getByTestId("active-provider")).toContainText("fixture-model");
  expect(toAgent.join("\n")).toContain(KEY);
  expect(elsewhere).toEqual([]);
  const stored = await page.evaluate(async () => {
    const out = [JSON.stringify(localStorage), JSON.stringify(sessionStorage), document.cookie];
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((done) => { const open = indexedDB.open(name!); open.onsuccess = () => done(open.result); });
      for (const store of db.objectStoreNames) out.push(await new Promise<string>((done) => { const all = db.transaction(store).objectStore(store).getAll(); all.onsuccess = () => done(JSON.stringify(all.result)); }));
      db.close();
    }
    return out.join("\n");
  });
  expect(stored).toContain("fixture-model"); // What was stored was read: the address and the model are there.
  expect(stored).not.toContain(KEY);
  await page.reload();
  await page.getByTestId("nav-settings").click();
  await expect(page.getByTestId("openai-key")).toHaveValue("");
});

/** The words say kept screens and their requests are sent. This holds them to what is actually posted. */
test("H3, what is sent: a kept screen and its request go with the next request for the same purpose, and a change takes the screen", async ({ page }) => {
  const surface = JSON.parse(JSON.stringify(contract.examples.find((e) => e.id === "ex.expense-report-form")!.surface).replace('"Merchant"', '"Merchant KEPT-SCREEN-MARK"'));
  const call = { inputTokens: 1000, outputTokens: 500, durationMs: 5, outcome: "ok", model: "claude-haiku-4-5" };
  const ok = (json: unknown) => ({ status: 200, body: { json, raw: "", model: "claude-haiku-4-5", usage: null, calls: [call] } });
  const asked = await pilot(page, HAIKU, (posted) => ok("$defs" in (JSON.parse(posted).jsonSchema ?? {}) ? surface : { intent: "structured-input", restated: "An expense report form.", feasible: true, reason: "it fits" }));
  type Posted = { system: string; messages: Array<{ role: string; content: string }>; jsonSchema: Record<string, unknown> };
  const drafts = () => asked.map((p) => JSON.parse(p) as Posted).filter((p) => "$defs" in p.jsonSchema);
  const request = async (words: string, turn: number) => {
    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill(words);
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId(`build-accept-${turn}`)).toBeVisible();
  };
  await request("FIRST-REQUEST expense report", 1);
  expect(JSON.stringify(drafts()[0])).not.toContain("KEPT-SCREEN-MARK");
  await page.getByTestId("build-accept-1").click();
  await expect(page.getByTestId("toast")).toBeVisible();
  await request("SECOND-REQUEST expense report", 2);
  const second = drafts()[1]!;
  expect(second.messages).toContainEqual({ role: "user", content: "FIRST-REQUEST expense report" });
  expect(second.messages.some((m) => m.role === "assistant" && m.content.includes("KEPT-SCREEN-MARK"))).toBe(true);
  expect(second.system).toContain("## Component vocabulary");
  expect(second.system).toContain("## Governance rules in effect");
  expect(asked.some((p) => p.includes("SECOND-REQUEST expense report"))).toBe(true);
  await page.getByTestId("bw-change-prompt").fill("CHANGE-REQUEST shorter title");
  await page.getByTestId("build-refine").click();
  await expect.poll(() => drafts().length).toBe(3);
  const changed = drafts()[2]!.messages.map((m) => `${m.role}: ${m.content}`);
  expect(changed.at(-1)).toBe("user: CHANGE-REQUEST shorter title");
  expect(changed.at(-2)).toContain("assistant: ");
  expect(changed.at(-2)).toContain("KEPT-SCREEN-MARK");
  expect(changed.at(-3)).toBe("user: SECOND-REQUEST expense report");
});

// 844 is the screen of a 390 px phone; 667 is about what its browser leaves of it.
for (const height of [844, 667]) {
  for (const tour of [false, true]) {
    test(`H3, 390 by ${height} px${tour ? ", on a first run with the guided card" : ""}: the line is read before a button that is still in view`, async ({ page }) => {
      await site(page, answerFor(HAIKU), { size: { width: 390, height }, tour });
      await project(page);
      for (const [kind, press] of [["screen", "build-run"], ["journey", "flow-plan-run"]] as const) {
        // The guided first build opens New… itself, with its card and a request written: the fullest the dialog is.
        if (tour && kind === "screen") await page.getByTestId("build-tour-start").click();
        else await openNew(page, kind);
        if (tour && kind === "screen") await expect(page.getByTestId("build-tour")).toBeVisible();
        await expect(page.getByTestId("new-sends")).toBeInViewport({ ratio: 1 });
        await expect(page.getByTestId(press)).toBeInViewport({ ratio: 1 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
        expect(await violations(page, '[data-testid="build-new-dialog"]')).toEqual([]);
        await page.getByTestId("build-new-cancel").click();
      }
    });
  }
}

/*
 * The outline editor: "Create the journey and draft its steps" is a press that sends, and an outline can be opened from
 * the Build page without New… (H3 correction, found after the words were placed).
 */
const CREATE = "Create the journey and draft its steps";
const pending = async (page: Page) => {
  await page.getByTestId("bw-outline-item").click();
  await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
};
/** On screen in full, and on top where it stands: a bar over it would leave it in the viewport and not readable.
 *  Under one pixel past the foot is allowed: a scroll lands on a whole pixel, and what it brings there need not. */
const readable = (page: Page, id: string) =>
  page.evaluate((testId) => {
    const el = document.querySelector(`[data-testid="${testId}"]`);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || Math.floor(r.bottom) > innerHeight || r.left < 0 || r.right > innerWidth) return false;
    const at = [[r.left + 3, r.top + 3], [r.right - 3, r.top + 3], [r.left + r.width / 2, r.top + r.height / 2], [r.left + 3, r.bottom - 3], [r.right - 3, r.bottom - 3]] as const;
    return at.every(([x, y]) => el.contains(document.elementFromPoint(x, y)));
  }, id);

for (const version of ["0.9.1", "1.0"]) {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 667 }]) {
    test(`H3, A2UI ${version}, ${size.width} by ${size.height} px: a ready-made outline from the Build page says what is sent before its steps are drafted`, async ({ page }) => {
      // The same session key the A2UI 1.0 project sets (a2ui-version.ts).
      if (version !== "0.9.1") await page.addInitScript(([key, v]) => sessionStorage.setItem(key, v), [A2UI_VERSION_KEY, version] as const);
      const asked = await site(page, answerFor(HAIKU), { size });
      await project(page);
      await page.locator('[data-testid^="bw-home-journey-"]').first().click();
      const create = page.getByTestId("flow-plan-accept");
      await expect(create).toHaveText(CREATE);
      await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
      const line = page.getByTestId("outline-sends");
      await expect(line).toContainText("Claude Haiku 4.5 drafts on its provider’s servers.");
      for (const part of SENT) await expect(line).toContainText(part);
      await expect(page.getByTestId("pilot-kept")).toContainText(KEEPS);
      await expect(page.getByTestId("pilot-kept")).toContainText("request and refusal counts");
      // Before the button in the document, and said with it; what the pilot keeps stands under it.
      expect(await before(page, "outline-sends", "flow-plan-accept")).toBe(true);
      expect(await before(page, "flow-plan-accept", "pilot-kept")).toBe(true);
      await expect(create).toHaveAccessibleDescription(/It is sent your request.*This pilot’s servers/s);
      // With the button brought to the foot of the screen, the words above it are whole and uncovered; and so when the
      // keyboard reaches it. The notice that the project was opened stands there for a few seconds first.
      await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 15_000 });
      await create.evaluate((el) => el.scrollIntoView({ block: "end" }));
      expect(await readable(page, "outline-sends")).toBe(true);
      expect(await readable(page, "flow-plan-accept")).toBe(true);
      await page.evaluate(() => scrollTo(0, 0));
      await create.focus();
      expect(await readable(page, "outline-sends")).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
      expect(await violations(page, '[data-testid="flow-plan-editor"]')).toEqual([]);
      expect(asked).toEqual([]);
      await create.press("Enter");
      await expect.poll(() => asked.length).toBeGreaterThan(0);
    });
  }
}

test("H3: every way to a first generation says what is sent before it: New, each way to an outline, and a waiting step", async ({ page }) => {
  const asked = await pilot(page, HAIKU);
  const inNew = async () => {
    await expect(page.getByTestId("build-new-dialog")).toBeVisible();
    await expect(page.getByTestId("new-sends")).toContainText("It is sent your request");
    await page.getByTestId("build-new-cancel").click();
  };
  const inOutline = async () => {
    await expect(page.getByTestId("flow-plan-accept")).toHaveText(CREATE);
    await expect(page.getByTestId("outline-sends")).toContainText("It is sent your request");
  };
  // The Build page's two buttons open New…, as the list's New… does.
  await page.getByTestId("bw-home-describe-open").click();
  await inNew();
  await page.getByTestId("bw-home-outline-open").click();
  await inNew();
  await openNew(page, "screen");
  await inNew();
  expect(asked).toEqual([]);
  // A written outline chosen in New journey, and the same outline returned to from the list.
  await openNew(page, "journey");
  await expect(page.getByTestId("new-sends")).toBeVisible();
  await page.locator('[data-testid^="journey-"]').first().click();
  await inOutline();
  await page.getByTestId("nav-settings").click();
  await page.getByTestId("nav-build").click();
  await pending(page);
  await inOutline();
  expect(asked).toEqual([]);
  // A journey made from it, whose drafting is refused: its waiting steps are drafted through New….
  await page.getByTestId("flow-plan-accept").click();
  // Wait for the drafting to end: a step's draft is more than one request.
  await expect(page.getByText(/was not drafted, so the rest wait/).first()).toBeVisible();
  const sent = asked.length;
  expect(sent).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Draft this screen…" }).first().click();
  await inNew();
  expect(asked.length).toBe(sent);
});

test("H3: a provider switched while an outline waits changes what the editor says, and what it says is what is used", async ({ page }) => {
  const asked = await site(page, answerFor(HAIKU), { providers: { ollama: { baseUrl: "http://localhost:11434", model: "qwen3:30b" }, openai: null, active: "hosted-ai" } });
  await project(page);
  await page.locator('[data-testid^="bw-home-journey-"]').first().click();
  await expect(page.getByTestId("outline-sends")).toContainText("drafts on its provider’s servers.");
  const choose = async (model: string) => {
    await openNew(page, "screen");
    await page.getByTestId("build-model").selectOption(model);
    await page.getByTestId("build-new-cancel").click();
    await pending(page);
  };
  await choose("ollama:qwen3:30b");
  const line = page.getByTestId("outline-sends");
  await expect(line).toContainText("through the local agent to the address in Settings");
  await expect(line).toContainText("If the model there runs on this computer, what you send stays on it.");
  await expect(line).not.toContainText("provider’s servers");
  await expect(page.getByTestId("pilot-kept")).toHaveCount(0);
  await choose("scripted");
  // Nothing would be sent: no words, and the button no longer says it drafts.
  await expect(page.getByTestId("outline-sends")).toHaveCount(0);
  await expect(page.getByTestId("flow-plan-accept")).toHaveText("Create the journey");
  await choose("hosted-ai");
  await expect(page.getByTestId("outline-sends")).toContainText("drafts on its provider’s servers.");
  expect(asked).toEqual([]);
});

/*
 * A draft's "Try again" and "Change it". They use the draft's own model while it is offered, else the one chosen now
 * (workspace.tsx); and the local agent takes the provider of the model chosen now before the draft's (state.tsx
 * `runBuild`; apps/agent/src/project.ts). So the words are held to what is then posted, not to what is chosen.
 */
const SURFACE = contract.examples.find((e) => e.id === "ex.expense-report-form")!.surface;
const CALL = { inputTokens: 1000, outputTokens: 500, durationMs: 5, outcome: "ok", model: "claude-haiku-4-5" };
/** The hosted model, stubbed: a plan, then a screen that passes. */
const passes: Reply = (posted) => {
  const { jsonSchema } = JSON.parse(posted) as { jsonSchema?: object };
  const json = "$defs" in (jsonSchema ?? {}) ? SURFACE : { intent: "structured-input", restated: "An expense report form.", feasible: true, reason: "it fits" };
  return { status: 200, body: { json, raw: "", model: "claude-haiku-4-5", usage: null, calls: [CALL] } };
};
type Drafted = { modelRef: string; provider?: { kind: string; model: string } };
/** The local agent, stubbed: what each request to draft carried. Each answer is a draft that passes. */
async function agent(page: Page) {
  const drafted: Drafted[] = [];
  const gates = ["S1", "S2", "S3"].map((gate) => ({ gate, status: "PASS" }));
  const run = [
    { type: "RUN_STARTED", threadId: "t", runId: "r" },
    { type: "STEP_STARTED", stepName: "attempt-0" },
    { type: "CUSTOM", name: "dspack.gates", value: { index: 0, gates } },
    { type: "STEP_FINISHED", stepName: "attempt-0" },
    { type: "CUSTOM", name: "dspack.emit", value: { validations: [], warnings: [] } },
    { type: "CUSTOM", name: "dspack.audit", value: { outcome: "passed", exitCode: 0, report: { attempts: [{ index: 0, gates, surface: SURFACE }] } } },
    { type: "RUN_FINISHED", threadId: "t", runId: "r" },
  ];
  await page.route(/^http:\/\/localhost:8787/, (route) => {
    const path = new URL(route.request().url()).pathname;
    const headers = { "access-control-allow-origin": "*" };
    if (path === "/generate") {
      drafted.push((route.request().postDataJSON() as { forwardedProps: Drafted }).forwardedProps);
      return route.fulfill({ status: 200, contentType: "text/event-stream", headers, body: run.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("") });
    }
    const body = path === "/provider/test" ? { ok: true, models: ["model-a", "model-b"] } : path === "/models" ? { models: ["scripted"] } : { ok: true };
    return route.fulfill({ status: 200, contentType: "application/json", headers, body: JSON.stringify(body) });
  });
  return drafted;
}

const QWEN = { baseUrl: "http://192.168.1.20:11434", model: "qwen3:30b" };
const LM = (model: string) => ({ baseUrl: "http://localhost:1234/v1", model });
const choose = async (page: Page, model: string) => {
  await openNew(page, "screen");
  await page.getByTestId("build-model").selectOption(model);
  await page.getByTestId("build-new-cancel").click();
};
const reopen = async (page: Page) => {
  await page.getByTestId("nav-settings").click();
  await expect(page.getByTestId("page-visits")).toBeVisible();
  await page.getByTestId("nav-build").click();
  await page.getByTestId("bw-unkept-1").click();
  await expect(page.getByTestId("build-turn-1")).toHaveAttribute("data-state", "passed");
};
const withInspector = async (page: Page) => {
  if (!(await page.getByTestId("bw-change-prompt").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await expect(page.getByTestId("bw-change-prompt")).toBeVisible();
};

const HOSTED_WORDS = ["Try again and Change it: Claude Haiku 4.5 drafts on its provider’s servers.", ...SENT, "that screen and the request that made it"];
const FOLLOW_UPS: Array<{ name: string; providers: object; then?: (page: Page) => Promise<void>; says: string[]; not: string[]; goes: string }> = [
  {
    name: "a hosted draft, reopened with nothing switched",
    providers: { ollama: QWEN, openai: null, active: "hosted-ai" },
    says: HOSTED_WORDS,
    not: ["local agent"],
    goes: "hosted",
  },
  {
    name: "a hosted draft after Example replay is chosen",
    providers: { ollama: QWEN, openai: null, active: "hosted-ai" },
    then: (page) => choose(page, "scripted"),
    says: HOSTED_WORDS,
    not: ["local agent", "nothing leaves"],
    goes: "hosted",
  },
  {
    name: "a hosted draft after a local model is chosen",
    providers: { ollama: QWEN, openai: null, active: "hosted-ai" },
    then: (page) => choose(page, "ollama:qwen3:30b"),
    says: HOSTED_WORDS,
    not: ["local agent"],
    goes: "hosted",
  },
  {
    name: "a local draft whose provider is no longer offered, with Hosted chosen",
    providers: { ollama: null, openai: LM("model-a"), active: "openai:model-a" },
    then: async (page) => {
      await page.getByTestId("nav-settings").click();
      await page.getByTestId("openai-test").click();
      await page.getByTestId("openai-model-model-b").click();
      await page.getByTestId("provider-use-hosted").click();
      await page.getByTestId("nav-build").click();
    },
    says: HOSTED_WORDS,
    not: ["local agent", "model-a"],
    goes: "hosted",
  },
  {
    name: "a local draft, reopened with nothing switched",
    providers: { ollama: QWEN, openai: null, active: "ollama:qwen3:30b" },
    says: ["Try again and Change it use qwen3:30b.", "through the local agent to the address in Settings", "If the model there runs on this computer, what you send stays on it."],
    not: ["provider’s servers", "agent’s own address"],
    goes: "ollama qwen3:30b, with its settings",
  },
  {
    name: "a local draft with another local model chosen",
    providers: { ollama: QWEN, openai: LM("model-b"), active: "ollama:qwen3:30b" },
    then: (page) => choose(page, "openai:model-b"),
    says: ["Try again and Change it use model-b.", "through the local agent to the address in Settings", "The key you enter is passed to the agent and not saved in this browser."],
    not: ["qwen3", "provider’s servers"],
    goes: "openai model-b, with its settings",
  },
  {
    name: "a local Ollama draft with Hosted chosen",
    providers: { ollama: QWEN, openai: null, active: "ollama:qwen3:30b" },
    then: (page) => choose(page, "hosted-ai"),
    says: ["Try again and Change it use qwen3:30b.", "through the local agent to Ollama at the agent’s own address, which may not be the one in Settings"],
    not: ["to the address in Settings", "provider’s servers"],
    goes: "ollama:qwen3:30b, no settings",
  },
  {
    name: "a local OpenAI-compatible draft with Hosted chosen",
    providers: { ollama: null, openai: LM("model-a"), active: "openai:model-a" },
    then: (page) => choose(page, "hosted-ai"),
    says: ["Try again and Change it use model-a, which is not the model chosen now, so nothing is sent to a model."],
    not: ["goes through", "provider’s servers"],
    goes: "openai:model-a, no settings",
  },
];

for (const followUp of FOLLOW_UPS) {
  for (const control of ["Try again", "Change it"] as const) {
    test(`H3, ${control} on ${followUp.name}: the words beside it say where it then goes`, async ({ page }) => {
      const drafted = await agent(page);
      const asked = await site(page, answerFor(HAIKU), { reply: passes, providers: followUp.providers });
      await project(page);
      await ask(page);
      await expect(page.getByTestId("build-turn-1")).toHaveAttribute("data-state", "passed");
      await followUp.then?.(page);
      await reopen(page);
      await withInspector(page);
      const line = page.getByTestId("follow-sends");
      for (const said of followUp.says) await expect(line).toContainText(said);
      for (const said of followUp.not) await expect(line).not.toContainText(said);
      // One shared block on a wide window: both controls are described by it, and the Inspector has no copy.
      await expect(page.getByTestId("change-sends")).toHaveCount(0);
      const words = (await line.innerText()).trim();
      await expect(page.getByTestId("bw-try-again")).toHaveAccessibleDescription(words);
      await expect(page.getByTestId("build-refine")).toHaveAccessibleDescription(words);

      const was = { hosted: asked.length, local: drafted.length };
      if (control === "Try again") await page.getByTestId("bw-try-again").click();
      else {
        await page.getByTestId("bw-change-prompt").fill("make the title shorter");
        await page.getByTestId("build-refine").click();
      }
      const went = () => [
        ...(asked.length > was.hosted ? ["hosted"] : []),
        ...drafted.slice(was.local).map((d) => (d.provider ? `${d.provider.kind} ${d.provider.model}, with its settings` : `${d.modelRef}, no settings`)),
      ];
      await expect.poll(went).toEqual([followUp.goes]);
      await expect(page.getByTestId("bw-unkept-2")).toBeVisible();
      expect(went()).toEqual([followUp.goes]);
    });
  }
}

for (const version of ["0.9.1", "1.0"]) {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 667 }, { width: 1440, height: 560 }]) {
    test(`H3, A2UI ${version}, ${size.width} by ${size.height} px: where a draft's Try again and Change it send is read before either`, async ({ page }) => {
      if (version !== "0.9.1") await page.addInitScript(([key, v]) => sessionStorage.setItem(key, v), [A2UI_VERSION_KEY, version] as const);
      const asked = await site(page, answerFor(HAIKU), { reply: passes });
      await project(page);
      await ask(page);
      await expect(page.getByTestId("build-turn-1")).toHaveAttribute("data-state", "passed");
      await page.setViewportSize(size);
      const covers = size.width < 900 || size.height <= 600; // the bar is covered by the Inspector, or not stuck on screen
      const line = page.getByTestId("follow-sends");
      for (const said of HOSTED_WORDS) await expect(line).toContainText(said);
      await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 15_000 });
      expect(await before(page, "follow-sends", "bw-try-again")).toBe(true);
      const again = page.getByTestId("bw-try-again");
      await expect(again).toHaveAccessibleDescription(/It is sent your request/);
      await again.evaluate((el) => el.scrollIntoView({ block: "end" }));
      expect(await readable(page, "follow-sends")).toBe(true);
      expect(await readable(page, "bw-try-again")).toBe(true);
      // Where the words leave no room for a stuck bar, on a phone this short or a short window, it stays under the screen.
      const loose = size.width < 900 || size.height <= 600;
      expect(await page.getByTestId("bw-keep").evaluate((el) => getComputedStyle(el).position)).toBe(loose ? "static" : "sticky");
      expect(await violations(page, '[data-testid="build-turn-1"] [data-testid="bw-keep"]')).toEqual([]);

      await withInspector(page);
      const change = page.getByTestId("build-refine");
      await page.getByTestId("bw-change-prompt").fill("make the title shorter");
      await change.evaluate((el) => el.scrollIntoView({ block: "end" }));
      const shown = covers ? "change-sends" : "follow-sends";
      await expect(page.getByTestId("change-sends")).toHaveCount(covers ? 1 : 0);
      for (const said of HOSTED_WORDS) await expect(page.getByTestId(shown)).toContainText(said);
      expect(await before(page, shown, "build-refine")).toBe(true);
      expect(await readable(page, shown)).toBe(true);
      expect(await readable(page, "build-refine")).toBe(true);
      await expect(change).toHaveAccessibleDescription(/It is sent your request/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
      expect(await violations(page, '[data-testid="bw-inspector"]')).toEqual([]);
      // Reading and typing sent nothing: the two requests are the draft's own plan and screen.
      expect(asked).toHaveLength(2);
    });
  }
}

test("H3: a draft with nothing to change says where Try again sends, and names no other control", async ({ page }) => {
  await site(page, answerFor(HAIKU), { reply: () => ({ status: 500, body: { error: "stub", calls: [] } }) });
  await project(page);
  await ask(page);
  await expect(page.getByTestId("build-turn-1")).toHaveAttribute("data-state", "unavailable");
  await expect(page.getByTestId("follow-sends")).toContainText("Try again: Claude Haiku 4.5 drafts on its provider’s servers.");
  await expect(page.getByTestId("follow-sends")).not.toContainText("Change it:");
  await expect(page.getByTestId("bw-try-again")).toHaveAccessibleDescription(/It is sent your request/);
});

/*
 * The build, not the source: every file of the redesigned artifact is read for the sentences that were replaced. The
 * default artifact, which the public site serves today, is the control: it still holds its own, and none of the new.
 */
const REPLACED_IN_BOTH = [
  "Managed Claude through the governed AI Gateway", "Run models on your own machine", "it holds the endpoint and any key", "stores a secret",
  "stays in memory; sent only to the agent", "no API key in your browser", "nothing leaves your machine", "never in the browser",
  "provider keys stay on your machine", "nothing is uploaded", "This model runs on your machine through the local agent",
];
const REPLACED = [...REPLACED_IN_BOTH, "Everything stays in this browser", "No account, nothing to install", "nothing to set up"];
const NEW_WORDS = ["on its provider", "Cloudflare measures visits", "This pilot", "you have kept", "Your projects are saved in this browser"];
const artifact = (dir: string) => fileURLToPath(new URL(`../apps/composer/${dir}`, import.meta.url));
const built = (dir: string) =>
  readdirSync(artifact(dir), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.(js|html|txt|css|json)$/.test(f.name))
    .map((f) => readFileSync(join(f.parentPath, f.name), "utf8").replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))))
    .join("\n");

test("H3: the redesigned artifact holds none of the replaced sentences", () => {
  const all = built("out-experimental");
  expect(all).toContain("Design the screens your agents show people."); // The files were read.
  expect(REPLACED.filter((said) => all.includes(said))).toEqual([]);
});

test("H3, control: the default artifact still holds its own words, and none of the new ones", () => {
  // CI builds it before this suite. Without it here, build it: pnpm --filter composer build.
  test.skip(!process.env.CI && !existsSync(artifact("out")), "apps/composer/out is not built");
  const all = built("out");
  expect(REPLACED_IN_BOTH.filter((said) => !all.includes(said))).toEqual([]);
  expect(NEW_WORDS.filter((said) => all.includes(said))).toEqual([]);
});

test("H3: the sending words never leave a narrow window's Keep bar over a focused control", async ({ page }) => {
  await site(page, answerFor(HAIKU), { reply: passes });
  await project(page);
  await ask(page);
  await expect(page.getByTestId("build-turn-1")).toHaveAttribute("data-state", "passed");
  const keep = page.getByTestId("bw-keep");
  const position = () => keep.evaluate((el) => getComputedStyle(el).position);
  // A tall phone has room: the bar stays stuck, words and buttons in view.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(position).toBe("sticky");
  await expect(page.getByTestId("bw-try-again")).toBeInViewport({ ratio: 1 });
  // A tall 320 px screen (400% zoom of 1280 wide) has none.
  await page.setViewportSize({ width: 320, height: 720 });
  await expect.poll(position).toBe("static");
  const controls = page.getByTestId("build-canvas-1").locator("input, textarea, button, [role=radio], [role=checkbox]");
  expect(await controls.count()).toBeGreaterThan(3);
  for (const control of await controls.all()) {
    await control.focus();
    const seen = await control.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, Math.max(0, Math.min(innerHeight - 1, r.top + r.height / 2)));
      return !hit?.closest('[data-testid="bw-keep"]');
    });
    expect(seen).toBe(true);
  }
});

for (const size of [{ width: 390, height: 844 }, { width: 390, height: 667 }]) {
  test(`H3, ${size.width} by ${size.height} px: asking about a discard leaves the Keep bar where it was`, async ({ page }) => {
    await site(page, answerFor(HAIKU), { reply: passes });
    await project(page);
    await ask(page);
    await expect(page.getByTestId("build-turn-1")).toHaveAttribute("data-state", "passed");
    await page.setViewportSize(size);
    const keep = page.getByTestId("bw-keep");
    const position = () => keep.evaluate((el) => getComputedStyle(el).position);
    const was = size.height === 844 ? "sticky" : "static";
    await expect.poll(position).toBe(was);
    await page.getByTestId("bw-draft-discard").click();
    await expect(page.getByTestId("bw-draft-discard-question")).toBeVisible();
    await expect(page.getByTestId("follow-sends")).toHaveCount(0);
    expect(await position()).toBe(was);
    await page.getByTestId("bw-draft-discard-keep").click();
    await expect(page.getByTestId("follow-sends")).toBeVisible();
    expect(await position()).toBe(was);
  });
}
