/**
 * H3, R-1: where an Ollama model's request goes, against the REAL local agent (apps/agent).
 *
 * The agent lists the Ollama models it finds at its own address, so one can be used with nothing set up in Settings. No
 * address then goes with the request, and the agent uses its own: OLLAMA_URL, or localhost:11434. The Endpoint field in
 * Settings shows a default all the same. The page must say "the address in Settings" only for an address saved there.
 *
 * Each test starts its own agent with its own OLLAMA_URL. Every model server is a stub on this machine that records
 * what reached it; no model is called. The page speaks to the agent at localhost:8787 only, so its requests are passed
 * on to that test's agent.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { A2UI_VERSION_KEY } from "./a2ui-version";
import { openNew } from "./v5";
import { buildIsOpen } from "./workspace";

const contract = JSON.parse(readFileSync(new URL("../packages/contracts/shadcn-v3.dspack.json", import.meta.url), "utf8")) as { examples: Array<{ id: string; surface: unknown }> };
const SURFACE = contract.examples.find((e) => e.id === "ex.expense-report-form")!.surface;

/** An address of this machine that is not localhost: it stands for another computer. */
const ELSEWHERE = Object.values(networkInterfaces()).flat().find((i) => i && i.family === "IPv4" && !i.internal)?.address ?? "127.0.0.2";
const OTHER = { at: "the other computer", host: ELSEWHERE, port: 18434 };
const HERE = { at: "this computer, :11434", host: "127.0.0.1", port: 11434 };
const SET_UP = { at: "the address saved in Settings", host: "127.0.0.1", port: 18435 };
const SAVED_URL = `http://localhost:${SET_UP.port}`;
const DEFAULT_SHOWN = "http://localhost:11434";

const servers: Server[] = [];
let agentProcess: ChildProcess | undefined;
test.afterEach(() => {
  if (agentProcess?.pid) process.kill(-agentProcess.pid);
  agentProcess = undefined;
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    server.close();
  }
});

/** An Ollama that lists `found-model` and answers every chat with a screen. `reached` gets its name each time. */
async function ollama(reached: string[], { at, host, port }: typeof HERE) {
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    res.setHeader("content-type", "application/json");
    if (req.url === "/api/tags") return res.end(JSON.stringify({ models: [{ name: "found-model" }] }));
    const { model } = JSON.parse(Buffer.concat(chunks).toString()) as { model: string };
    reached.push(at);
    res.end(JSON.stringify({ model, message: { role: "assistant", content: JSON.stringify(SURFACE) }, done: true, prompt_eval_count: 1, eval_count: 1 }));
  });
  await new Promise<void>((up, no) => server.once("error", no).listen(port, host, up));
  servers.push(server);
}

async function agent(port: number, ollamaUrl: string | undefined) {
  const env: NodeJS.ProcessEnv = { ...process.env, PORT: String(port) };
  delete env.OLLAMA_URL;
  delete env.OLLAMA_HOST;
  if (ollamaUrl) env.OLLAMA_URL = ollamaUrl;
  const cwd = fileURLToPath(new URL("../apps/agent", import.meta.url));
  agentProcess = spawn("node_modules/.bin/tsx", ["src/server.ts"], { cwd, env, stdio: "ignore", detached: true });
  await expect.poll(() => fetch(`http://127.0.0.1:${port}/models`).then((r) => r.ok, () => false), { timeout: 30_000 }).toBe(true);
}

type Case = { name: string; ollamaUrl: "elsewhere" | "unset"; providers?: object; saved: boolean; shows: string; goes: string };
const stored = (baseUrl: string) => ({ ollama: { baseUrl, model: "found-model" }, openai: null, active: "ollama:found-model" });
const CASES: Case[] = [
  { name: "no address saved, OLLAMA_URL on another computer", ollamaUrl: "elsewhere", saved: false, shows: DEFAULT_SHOWN, goes: OTHER.at },
  { name: "no address saved, the agent's local default", ollamaUrl: "unset", saved: false, shows: DEFAULT_SHOWN, goes: HERE.at },
  { name: "the address left blank in Settings, OLLAMA_URL on another computer", ollamaUrl: "elsewhere", providers: stored(""), saved: false, shows: "", goes: OTHER.at },
  { name: "an address saved in Settings, OLLAMA_URL on another computer", ollamaUrl: "elsewhere", providers: stored(SAVED_URL), saved: true, shows: SAVED_URL, goes: SET_UP.at },
];

const IN_SETTINGS = "through the local agent to the address in Settings";
const AGENTS_OWN = "through the local agent to Ollama at the agent’s own address, which may not be the one in Settings";

async function open(page: Page, port: number, version: string, providers: object | undefined) {
  await page.route(/^http:\/\/localhost:8787\//, async (route) => {
    await route.fulfill({ response: await route.fetch({ url: route.request().url().replace("localhost:8787", `127.0.0.1:${port}`) }) });
  });
  await page.route("**/api/**", (route) => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  if (providers) await page.addInitScript((p) => localStorage.getItem("composer.providers.v1") ?? localStorage.setItem("composer.providers.v1", JSON.stringify(p)), providers);
  // The same session key the A2UI 1.0 project sets (a2ui-version.ts).
  if (version !== "0.9.1") await page.addInitScript(([key, v]) => sessionStorage.setItem(key, v), [A2UI_VERSION_KEY, version] as const);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill("Team");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await buildIsOpen(page);
}

for (const version of ["0.9.1", "1.0"]) {
  CASES.forEach((c, i) => {
    test(`H3 R-1, A2UI ${version}: ${c.name}: every place that drafts says where its request then goes`, async ({ page }) => {
      const reached: string[] = [];
      await ollama(reached, HERE);
      if (c.ollamaUrl === "elsewhere") await ollama(reached, OTHER);
      if (c.saved) await ollama(reached, SET_UP);
      const port = 8791 + i;
      await agent(port, c.ollamaUrl === "elsewhere" ? `http://${OTHER.host}:${OTHER.port}` : undefined);
      await open(page, port, version, c.providers);

      // Soft, so one run shows every place that says something else.
      const says = async (where: Locator) => {
        await expect(where).toBeVisible();
        await expect.soft(where).toContainText(c.saved ? IN_SETTINGS : AGENTS_OWN);
        if (!c.saved) await expect.soft(where).not.toContainText("to the address in Settings");
      };
      const goes = async () => {
        await expect.poll(() => reached.length).toBeGreaterThan(0);
        expect([...new Set(reached)]).toEqual([c.goes]);
        reached.length = 0;
      };

      // The model is chosen under New…, as a person chooses one the agent found: with none saved it may not be chosen yet.
      await openNew(page, "screen");
      await page.getByTestId("build-model").selectOption("ollama:found-model");
      await page.getByTestId("build-new-cancel").click();

      // New journey: the same words. Its press asks a local model for nothing.
      await openNew(page, "journey");
      await says(page.getByTestId("new-sends"));
      await page.getByTestId("build-new-cancel").click();

      // New screen, "Draft it".
      await openNew(page, "screen");
      await expect(page.getByTestId("build-model")).toHaveValue("ollama:found-model");
      await says(page.getByTestId("new-sends"));
      await page.getByTestId("build-prompt").fill("a form to submit an expense report for approval");
      await page.getByTestId("build-run").click();
      const passed = page.locator('[data-testid^="build-turn-"][data-state="passed"]');
      await expect(passed).toBeVisible();
      await goes();

      // Try again, then Change it.
      await says(page.getByTestId("follow-sends"));
      const drafts = page.locator('[data-testid^="bw-unkept-"]');
      const before = await drafts.count();
      await page.getByTestId("bw-try-again").click();
      await goes();
      await expect(drafts).toHaveCount(before + 1);
      await expect(passed).toBeVisible();
      await says(page.getByTestId("follow-sends"));
      if (!(await page.getByTestId("bw-change-prompt").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
      await page.getByTestId("bw-change-prompt").fill("make the title shorter");
      await page.getByTestId("build-refine").click();
      await goes();

      // Settings: what its paragraph says of the field under it, which shows a default when nothing is saved.
      await page.getByTestId("nav-settings").click();
      await expect(page.getByTestId("ollama-url")).toHaveValue(c.shows);
      const local = page.getByTestId("local-sends");
      if (c.saved) {
        await expect.soft(local).toContainText("through the local agent to the address set below");
        await expect.soft(local).not.toContainText("agent’s own address");
      } else {
        await expect.soft(local).toContainText("No Ollama address is saved, so an Ollama model is reached at the agent’s own address, which may not be the one shown below.");
        await expect.soft(local).not.toContainText("to the address set below");
      }

      // A ready-made outline, from Build. Last, because it drafts one step after another; the page is loaded anew, where
      // the chosen model is remembered and still nothing more is saved.
      await page.reload();
      await page.getByTestId("nav-build").click();
      await buildIsOpen(page);
      await page.locator('[data-testid^="bw-home-journey-"]').first().click();
      await says(page.getByTestId("outline-sends"));
      expect(reached).toEqual([]);
      await page.getByTestId("flow-plan-accept").click();
      await goes();
      // The later steps' requests may still be on their way when the test ends.
      await page.unrouteAll({ behavior: "ignoreErrors" });
    });
  });
}
