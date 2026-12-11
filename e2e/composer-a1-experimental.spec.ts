import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { newProject, openNew, screen, seed, start, storedScreens } from "./v5";

/**
 * A1, structured provenance, in the experimental workspace. Make it my screen records its source in an `x-source`
 * extension (kind, the example's id and name, the design system's name and version) and no sentence in the
 * description; the Inspector reads the record back after a reload, says when the copy and its example differ, and
 * still names an example that is no longer in the project. A record kept before A1 reads as it did. Unchanged copies
 * add nothing to what a model is sent. The model is synthetic: /api/propose is answered by the test.
 */

type Json = Record<string, unknown>;
const SHADCN = JSON.parse(readFileSync(new URL("../packages/contracts/shadcn-v3.dspack.json", import.meta.url), "utf8")) as { version: string; examples: Json[] };
const SYSTEM = { name: "shadcn/ui", version: SHADCN.version };
const example = (id: string) => SHADCN.examples.find((e) => e.id === id)!;

async function makeMine(page: Page, id: string) {
  if (!(await page.getByTestId("bw-examples").evaluate((d) => (d as HTMLDetailsElement).open))) await page.getByTestId("bw-examples").locator("summary").click();
  await page.getByTestId(`bw-example-${id}`).click();
  await page.getByTestId("bw-make-mine").click();
  await expect(page.getByTestId("bw-make-mine-name")).toBeFocused();
  await page.getByTestId("bw-make-mine-confirm").click();
  await expect(page.getByTestId("bw-title-meta")).not.toHaveText("Example");
}

test.describe("A1: structured provenance in the workspace", () => {
  test("1 and 2: Make it my screen records its source, and after a reload the Inspector names it; the example is unchanged", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A1 copy");
    await makeMine(page, "ex.notification-preferences");

    const [copy] = await storedScreens(page, id);
    expect(copy!["x-source"]).toEqual({ kind: "example-copy", example: { id: "ex.notification-preferences", name: "Notification preferences" }, system: SYSTEM });
    expect(copy!.description).toBeUndefined();
    expect(copy!.name).toBe("Notification preferences 2");
    expect(copy!.prompt).toBe(example("ex.notification-preferences").prompt);
    expect(copy!.surface).toEqual(example("ex.notification-preferences").surface);

    await page.reload();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await page.getByTestId(`bw-screen-${copy!.id}`).click();
    await expect(page.getByTestId("bw-screen-source")).toHaveText("Made from the shadcn/ui example “Notification preferences”.");
    await page.getByTestId("bw-examples").locator("summary").click();
    await page.getByTestId("bw-example-ex.notification-preferences").click();
    await expect(page.getByTestId("bw-title")).toHaveText("Notification preferences");
    await expect(page.getByTestId("bw-title-meta")).toHaveText("Example");
    await expect(page.getByTestId("bw-screen-source")).toHaveCount(0);
  });

  test("2 and 11: a changed copy, a source no longer in the project, and a record kept before A1", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A1 sources");
    const record = (exampleId: string, name: string) => ({ kind: "example-copy", example: { id: exampleId, name }, system: SYSTEM });
    const changed = { ...screen("ex.expense-report-form", "ex.chat-1", "Preferences, changed"), "x-source": record("ex.notification-preferences", "Notification preferences") };
    const gone = { ...screen("ex.notification-preferences", "ex.chat-2", "Old preferences 2"), "x-source": record("ex.retired-preferences", "Old preferences") };
    const legacy = {
      ...screen("ex.notification-preferences", "ex.chat-3", "Notification preferences (demo replay)"),
      description: "Saved from a demo replay of ex.notification-preferences. It was not generated from a request.",
    };
    await seed(page, id, { screens: [changed, gone, legacy] });

    await page.getByTestId("bw-screen-ex.chat-1").click();
    await expect(page.getByTestId("bw-screen-source")).toHaveText("Made from the shadcn/ui example “Notification preferences”. It differs from that example now.");
    await page.getByTestId("bw-screen-ex.chat-2").click();
    await expect(page.getByTestId("bw-screen-source")).toHaveText(`Made from the shadcn/ui ${SYSTEM.version} example “Old preferences”, which is no longer in this project.`);
    await page.getByTestId("bw-screen-ex.chat-3").click();
    await expect(page.getByTestId("bw-screen-source")).toHaveText("From the shadcn/ui example “Notification preferences”");
    // Reading never rewrites: the stored records are exactly as they were seeded.
    expect(await storedScreens(page, id)).toEqual([changed, gone, legacy]);
  });

  test("10: two unchanged copies add nothing to what the model is sent; the review measured 3,405 characters without them", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { models: ["scripted", "hosted-ai"] });
    const generations: Json[] = [];
    const ok = (json: unknown) => ({ json, raw: JSON.stringify(json), model: "claude-haiku-4.5", usage: { inputTokens: 1000, outputTokens: 50 }, calls: [{ inputTokens: 1000, outputTokens: 50, outcome: "ok", durationMs: 400 }] });
    await page.route("**/api/propose", (route) => {
      const body = JSON.parse(route.request().postData() ?? "{}") as Json;
      const generation = "$defs" in ((body.jsonSchema ?? {}) as Json);
      if (generation) generations.push(body);
      const json = generation
        ? example("ex.expense-report-form").surface
        : { intent: "structured-input", feasible: true, restated: "A structured-input surface.", reason: "it fits", block: null, blockReason: "nothing fits" };
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ok(json)) });
    });
    const id = await newProject(page, "A1 context");
    await makeMine(page, "ex.expense-report-form");
    await makeMine(page, "ex.expense-report-form");
    expect(await storedScreens(page, id)).toHaveLength(2);
    expect.soft((await storedScreens(page, id)).filter((s) => (s["x-source"] as Json | undefined)?.kind === "example-copy")).toHaveLength(2);

    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill("a form to request time off");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
    await expect.poll(() => generations.length).toBeGreaterThan(0);
    const messages = generations[0]!.messages as Array<{ role: string; content: unknown }>;
    test.info().annotations.push({ type: "model context", description: `${messages.length} messages, ${JSON.stringify(messages).length} characters` });
    expect(messages).toHaveLength(3);
    expect(JSON.stringify(messages).length).toBe(3405);
    expect(messages.at(-1)!.content).toBe("A structured-input surface.");
  });
});
