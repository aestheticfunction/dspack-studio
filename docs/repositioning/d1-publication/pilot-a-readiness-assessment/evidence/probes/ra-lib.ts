/** Pilot A readiness assessment (not part of any suite): what the probes share. */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect } from "./a2ui-version";
import { sample, settled } from "./confirmations";
import { newComposition } from "./a6-3b";
import { newProject, start } from "./v5";
import { draftFrom, showInspector } from "./workspace";

export type Json = Record<string, any>;
export const BUILD = process.env.RA_BUILD ?? "unlabelled";
/** One row of evidence, as JSON, to RA_OUTPUT (and to the log). */
export function note(row: Json) {
  const line = JSON.stringify({ build: BUILD, ...row });
  if (process.env.RA_OUTPUT) appendFileSync(process.env.RA_OUTPUT, line + "\n");
  console.log(line);
}

export type Where = "sample-astryx" | "project-astryx" | "project-shadcn";
export const WHERES: Where[] = ["sample-astryx", "project-astryx", "project-shadcn"];

export interface Opened {
  /** localStorage key of the drafts record this workspace writes. */
  key: string;
  /** The composition's id. */
  id: string;
  projectId: string | null;
}

/** A draft, open in the workspace: the Sample's Hotel results (a draft from v1), or a new composition in a new project on a packaged design system. */
export async function openDraft(page: Page, where: Where, name = "RA composition"): Promise<Opened> {
  if (where === "sample-astryx") {
    await sample(page, "1440x900");
    await draftFrom(page, 1);
    await settled(page);
    return { key: "composer.experimental.workspace.drafts", id: "hotel-results", projectId: null };
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  const projectId = await newProject(page, `RA ${where}`, where === "project-shadcn" ? "shadcn" : "astryx");
  await newComposition(page, name);
  const key = `composer.experimental.workspace.project.${projectId}.drafts`;
  const drafts = await storedDrafts(page, key);
  return { key, id: drafts.at(-1)!.id as string, projectId };
}

export const storedDrafts = async (page: Page, key: string) => ((JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key)) ?? '{"data":{"drafts":[]}}') as Json).data.drafts as Json[]);
export const storedDraft = async (page: Page, o: Opened) => (await storedDrafts(page, o.key)).find((d) => d.id === o.id)!;

export async function toExamples(page: Page) {
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  await expect(page.getByTestId("examples-list")).toBeVisible();
}

/** Add a state through the states' own editor (the first purpose the design system offers). */
export async function addState(page: Page, name: string) {
  await page.getByTestId("state-new").click();
  await page.getByTestId("state-new-name").fill(name);
  await page.getByTestId("state-new-purpose").selectOption({ index: 1 });
  await page.getByTestId("state-new-add").click();
  await expect(page.getByTestId(`state-row-${name}`)).toBeVisible();
}

/** Write the stored drafts record as given, the way a stored draft is read at load, and reload. */
export async function rewriteStored(page: Page, o: Opened, change: (draft: Json) => void) {
  const raw = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), o.key))!) as Json;
  change((raw.data.drafts as Json[]).find((d) => d.id === o.id)!);
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [o.key, JSON.stringify(raw)] as const);
}
