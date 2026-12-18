# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: n7-probe.spec.ts >> Probe B: this tab's first look is slow (1.5 s) when its second look, after the Projects click, asks
- Location: ../../../tmp/claude-0/s/011906504873/scratchpad/pw/n7-probe.spec.ts:215:1

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3315/
Call log:
  - navigating to "http://localhost:3315/", waiting until "load"

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic [ref=e6]:
    - heading "This site can’t be reached" [level=1] [ref=e7]
    - paragraph [ref=e8]:
      - strong [ref=e9]: localhost
      - text: refused to connect.
    - generic [ref=e10]:
      - paragraph [ref=e11]: "Try:"
      - list [ref=e12]:
        - listitem [ref=e13]: Checking the connection
        - listitem [ref=e14]:
          - link "Checking the proxy and the firewall" [ref=e15] [cursor=pointer]:
            - /url: "#buttons"
    - generic [ref=e16]: ERR_CONNECTION_REFUSED
  - generic [ref=e17]:
    - button "Reload" [ref=e19] [cursor=pointer]
    - button "Details" [ref=e20] [cursor=pointer]
```

# Test source

```ts
  1   | /**
  2   |  * V5 (docs/repositioning/d1-publication/v5/V5.0.md): shared set-up for the journeys, layout and drawing specs.
  3   |  * Experimental build only. Agent-free and local: every request to /api is refused except the model list, which offers
  4   |  * the scripted Build (and, with `blocks`, the blocks beta, so a build can make a screen the project does not have).
  5   |  *
  6   |  * Projects are started through the New project dialog, then given screens and journeys by writing the project's own
  7   |  * stores (the examples delta and the flows record, as the app writes them) and reloading. The screens are copies of the
  8   |  * packaged reference's examples under new ids, so they are drawn by the same pipeline and registry as any kept result.
  9   |  */
  10  | import type { Page } from "@playwright/test";
  11  | import { readFileSync } from "node:fs";
  12  | import { expect } from "./a2ui-version";
  13  | 
  14  | const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
  15  | const BLOCKS_ON = { enabled: true, references: ["shadcn", "astryx"], blocks: ["records-table", "auth-form", "guide-steps"] };
  16  | 
  17  | export async function start(page: Page, options: { models?: string[]; blocks?: boolean } = {}) {
  18  |   const models = options.models ?? ["scripted"];
  19  |   await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  20  |   await page.route("**/api/models", (route) =>
  21  |     route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models, ...(options.blocks ? { blocks: BLOCKS_ON } : {}) }) }),
  22  |   );
  23  |   await page.addInitScript((v) => {
  24  |     if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  25  |   }, DISMISSED);
  26  |   if (options.blocks) await page.addInitScript(() => localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true })));
> 27  |   await page.goto("/");
      |              ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3315/
  28  |   await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  29  | }
  30  | 
  31  | /** Start a project on a packaged design system, through the New project dialog. It opens on Build. Returns its id. */
  32  | export async function newProject(page: Page, name: string, source: "shadcn" | "astryx" = "shadcn"): Promise<string> {
  33  |   await page.getByTestId("nav-projects").click();
  34  |   await page.getByTestId("new-project-open").click();
  35  |   await page.getByTestId("new-project-name").fill(name);
  36  |   await page.getByTestId(`new-source-${source}`).click();
  37  |   await page.getByTestId("new-project-create").click();
  38  |   // V6b: Build opens on its workspace; the request box is in New…, not on the page.
  39  |   await expect(page.getByTestId("build-frame")).toBeVisible();
  40  |   const id = await page.evaluate((n) => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === n).at(-1)?.id ?? null, name);
  41  |   if (!id) throw new Error(`no project named ${name}`);
  42  |   return id;
  43  | }
  44  | 
  45  | /**
  46  |  * V6b: open New… from Build's list (opening the list first where it is a panel or sheet) and choose what to make. The
  47  |  * dialog's request box takes focus.
  48  |  */
  49  | export async function openNew(page: Page, kind: "screen" | "journey" = "screen") {
  50  |   if (!(await page.getByTestId("bw-new").isVisible())) await page.getByTestId("bw-toggle-list").click();
  51  |   await page.getByTestId("bw-new").click();
  52  |   await expect(page.getByTestId("build-new-dialog")).toBeVisible();
  53  |   await page.getByTestId(kind === "screen" ? "build-kind-screen" : "build-kind-flow").click();
  54  |   await expect(page.getByTestId(kind === "screen" ? "build-prompt" : "build-flow-goal")).toBeVisible();
  55  | }
  56  | 
  57  | type Json = Record<string, unknown>;
  58  | const contract = (file: string) => JSON.parse(readFileSync(new URL(`../packages/contracts/${file}`, import.meta.url), "utf8")) as { examples: Json[] };
  59  | const SHADCN = contract("shadcn-v3.dspack.json");
  60  | const ASTRYX = contract("astryx.dspack.json");
  61  | 
  62  | /**
  63  |  * V6b: the deployed origin's hosted model, stubbed as composer-v6b.spec.ts stubs it, so a request makes a draft. No model
  64  |  * is called: /api/propose answers with a plan for `intent`, then the design system's own worked example `example`. Call
  65  |  * after `start` with "hosted-ai" among the models.
  66  |  */
  67  | export async function stubModel(page: Page, example: string, intent: string, source: "shadcn" | "astryx" = "shadcn") {
  68  |   const surface = (source === "shadcn" ? SHADCN : ASTRYX).examples.find((e) => e.id === example)!.surface;
  69  |   const ok = (json: unknown) => ({ json, raw: JSON.stringify(json), model: "claude-haiku-4.5", usage: { inputTokens: 1000, outputTokens: 50 }, calls: [{ inputTokens: 1000, outputTokens: 50, outcome: "ok", durationMs: 400 }] });
  70  |   await page.route("**/api/propose", (route) => {
  71  |     const body = JSON.parse(route.request().postData() ?? "{}") as Json;
  72  |     const json = "$defs" in ((body.jsonSchema ?? {}) as Json) ? surface : { intent, feasible: true, restated: `A ${intent} surface.`, reason: "it fits", block: null, blockReason: "nothing fits" };
  73  |     return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ok(json)) });
  74  |   });
  75  | }
  76  | 
  77  | /** A kept screen: a reference example's surface under a new id and name. */
  78  | export function screen(from: string, id: string, name: string, source: "shadcn" | "astryx" = "shadcn"): Json {
  79  |   const base = (source === "shadcn" ? SHADCN : ASTRYX).examples.find((e) => e.id === from);
  80  |   if (!base) throw new Error(`no example ${from}`);
  81  |   return { ...base, id, name, prompt: String(base.prompt ?? name) };
  82  | }
  83  | 
  84  | export interface SeedStep {
  85  |   id: string;
  86  |   title: string;
  87  |   surfaceId: string;
  88  |   description?: string;
  89  |   advanceOn?: string[];
  90  |   terminal?: boolean;
  91  |   on?: unknown;
  92  | }
  93  | export interface SeedFlow {
  94  |   id: string;
  95  |   name: string;
  96  |   description?: string;
  97  |   steps: SeedStep[];
  98  | }
  99  | 
  100 | /** Give a project screens and journeys, as the app stores them, and reload into it. */
  101 | export async function seed(page: Page, projectId: string, data: { screens?: Json[]; flows?: SeedFlow[] }) {
  102 |   await page.evaluate(
  103 |     ({ id, screens, flows }) => {
  104 |       if (screens) localStorage.setItem(`composer.project.examples.${id}`, JSON.stringify(screens));
  105 |       if (flows) localStorage.setItem(`composer.project.flows.${id}`, JSON.stringify(flows));
  106 |     },
  107 |     { id: projectId, screens: data.screens, flows: data.flows },
  108 |   );
  109 |   await page.reload();
  110 |   await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  111 |   await expect(page.getByTestId("build-frame")).toBeVisible();
  112 | }
  113 | 
  114 | export const storedFlows = (page: Page, projectId: string) =>
  115 |   page.evaluate((id) => JSON.parse(localStorage.getItem(`composer.project.flows.${id}`) ?? "[]") as SeedFlow[], projectId);
  116 | export const storedScreens = (page: Page, projectId: string) =>
  117 |   page.evaluate((id) => JSON.parse(localStorage.getItem(`composer.project.examples.${id}`) ?? "[]") as Json[], projectId);
  118 | 
  119 | /**
  120 |  * The fixture most specs use, on shadcn/ui: four kept screens (one the design system refuses now: it uses a
  121 |  * breadcrumb), a three-step journey with a waiting step, a journey with a waiting, a removed and a refused step, and
  122 |  * two journeys with the same name and the same number of steps.
  123 |  */
  124 | export const SCREENS = () => [
  125 |   screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate"),
  126 |   screen("ex.notification-preferences", "ex.kept-notify", "Notification settings"),
  127 |   screen("ex.expense-report-form", "ex.kept-expense", "Expense report"),
```