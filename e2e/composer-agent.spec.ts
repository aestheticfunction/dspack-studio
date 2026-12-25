/**
 * Agent-mode composer: the ledger-v2 decision controls, as a person meets
 * them (dspack-studio#32).
 *
 * composer-core and the agent routes already pin every ownership transition
 * and refusal in code. This layer pins that the RENDERED controls reach
 * them: real exported UI, real agent routes, real project files on disk —
 * no mocked transport, no hand-written ledgers.
 *
 * The premise: a copy of the shipped demo project (ledger v1, human-
 * enriched). One rediscovery migrates it and produces every decision family
 * at once, all from real source:
 *   - restructure conflicts   info-card-* — authored sub-components that
 *                             source still exports top-level (issue #13)
 *   - awaiting a decision     spark-line — present in source, absent from a
 *                             human-owned v1 section, so migration ASKS
 *   - fresh facts             a changed doc comment and a new cva variant
 *                             on entries the author owns
 */
import { expect, test, type Page } from "@playwright/test";
import {
  CONFLICT,
  CONFLICT_PARENT,
  ENRICHED,
  ENUM_ENRICHED,
  FRESH_DESCRIPTION,
  NEW_TONE,
  PENDING,
  connect,
  demoProject,
  rediscover,
  type DemoOptions,
} from "./support/agent-project";

async function migrated(page: Page, options: DemoOptions = {}) {
  const project = demoProject(options);
  await connect(page, project.root);
  await rediscover(page);
  return project;
}

test("a ledger-v1 project renders ONLY the section-level ownership experience", async ({ page }) => {
  const project = demoProject();
  await connect(page, project.root);
  await page.getByTestId("nav-repository").click(); // Build-first: ownership lives on Project

  await expect(page.getByTestId("ledger-components")).toContainText("human-owned");
  await expect(page.getByTestId("ledger-tokens")).toContainText("tool-owned");
  // Nothing entry-level is invented for a v1 document.
  await expect(page.getByTestId("entry-ledger")).toHaveCount(0);
  await expect(page.getByTestId("rediscovery-report")).toHaveCount(0);
  expect(project.ledger().ledger).toBeUndefined();
  // Connecting opens a project bound to this repository (named for its folder).
  await expect(page.getByTestId("project-context")).toContainText(project.root.replace(/\/+$/, "").split("/").pop()!);
});

test("rediscovery migrates to v2 and surfaces every decision family without deciding any of them", async ({ page }) => {
  const project = await migrated(page, { newComponentInSource: true, sourceEvolved: true });

  await expect(page.getByTestId("deletions-awaiting")).toBeVisible();
  await expect(page.getByTestId(`deletion-${PENDING}`)).toBeVisible();
  await expect(page.getByTestId("conflicts-awaiting")).toBeVisible();
  await expect(page.getByTestId(`conflict-${CONFLICT}`)).toContainText(CONFLICT_PARENT);
  await expect(page.getByTestId("fresh-facts")).toBeVisible();

  const doc = project.contract();
  expect(doc.metadata["x-bootstrap"].ledger).toBe("2");
  expect(doc.components[PENDING]).toBeUndefined(); // asked, never silently added
  expect(doc.components[CONFLICT]).toBeUndefined(); // conflict, never auto-added
  expect(doc.metadata["x-bootstrap"].components[PENDING]).toBeDefined(); // memory seeded
  expect(doc.metadata["x-bootstrap"].doNotRediscover ?? []).toEqual([]); // never inferred
  await expect(page.getByTestId("entry-ledger")).toBeVisible();
  await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("orphaned");
});

test("Restore clears the memory and the next rediscovery brings the component in", async ({ page }) => {
  const project = await migrated(page, { newComponentInSource: true });

  await page.getByTestId(`restore-${PENDING}`).click();
  await expect(page.getByTestId("notice")).toContainText(/next rediscovery/i);
  await expect(page.getByTestId(`deletion-${PENDING}`)).toHaveCount(0);
  expect(project.ledger().components[PENDING]).toBeUndefined();

  await rediscover(page);
  expect(project.contract().components[PENDING]).toBeDefined();
  await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tool-owned");
});

test("Never rediscover tombstones the id, and rediscovery keeps skipping it", async ({ page }) => {
  const project = await migrated(page, { newComponentInSource: true });

  await page.getByTestId(`tombstone-${PENDING}`).click();
  await expect(page.getByTestId("notice")).toContainText(/never re-add it/i);
  await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");
  expect(project.ledger().doNotRediscover).toEqual([PENDING]);
  expect(project.ledger().components[PENDING]).toBeUndefined(); // decided: memory retired

  await rediscover(page);
  expect(project.contract().components[PENDING]).toBeUndefined();
  await expect(page.getByTestId(`deletion-${PENDING}`)).toHaveCount(0);
  await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");
});

test("Remove tombstone lets the component return", async ({ page }) => {
  const project = await migrated(page, { newComponentInSource: true });
  await page.getByTestId(`tombstone-${PENDING}`).click();
  await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");

  await page.getByTestId(`ownership-untombstone-${PENDING}`).click();
  await expect(page.getByTestId("notice")).toContainText(/may re-add/i);
  expect(project.ledger().doNotRediscover).toEqual([]);

  await rediscover(page);
  expect(project.contract().components[PENDING]).toBeDefined();
});

test("Keep nested tombstones the restructured id and the conflict stops being reported", async ({ page }) => {
  const project = await migrated(page);
  const nestedBefore = JSON.stringify(project.contract().components[CONFLICT_PARENT]);

  await page.getByTestId(`keep-nested-${CONFLICT}`).click();
  // The success sentence, not the "Saving: keeping … nested…" that precedes it.
  await expect(page.getByTestId("notice")).toContainText(/rediscovery will never re-add the top-level entry/);
  await expect(page.getByTestId(`conflict-${CONFLICT}`)).toHaveCount(0);
  expect(project.ledger().doNotRediscover).toContain(CONFLICT);

  await rediscover(page);
  await expect(page.getByTestId(`conflict-${CONFLICT}`)).toHaveCount(0);
  expect(project.contract().components[CONFLICT]).toBeUndefined();
  // The authored nested representation is untouched by the decision.
  expect(JSON.stringify(project.contract().components[CONFLICT_PARENT])).toBe(nestedBefore);
});

test("Restore top-level adds the fresh entry tool-owned and preserves the nested representation", async ({ page }) => {
  const project = await migrated(page);
  const nestedBefore = JSON.stringify(project.contract().components[CONFLICT_PARENT]);

  await page.getByTestId(`restore-top-level-${CONFLICT}`).click();
  // The success sentence, not the "Saving: restoring … top-level…" that precedes it.
  await expect(page.getByTestId("notice")).toContainText(/restored as a top-level component/);

  const doc = project.contract();
  expect(doc.components[CONFLICT]).toBeDefined();
  expect(JSON.stringify(doc.components[CONFLICT_PARENT])).toBe(nestedBefore); // both now exist
  await expect(page.getByTestId(`entry-${CONFLICT}`)).toContainText("tool-owned");
  await expect(page.getByTestId(`conflict-${CONFLICT}`)).toHaveCount(0);
  await expect(page.getByTestId("rediscovery-report")).toContainText("restored top-level");
});

test("an unresolved conflict persists across rediscoveries and is never silently re-added", async ({ page }) => {
  const project = await migrated(page);
  await expect(page.getByTestId(`conflict-${CONFLICT}`)).toBeVisible();

  await rediscover(page);
  await expect(page.getByTestId(`conflict-${CONFLICT}`)).toBeVisible(); // still asking
  expect(project.contract().components[CONFLICT]).toBeUndefined(); // still not added
  expect(project.ledger().doNotRediscover ?? []).not.toContain(CONFLICT); // never inferred
});

test("accepting a scalar-leaf fact writes exactly that value into the entry you own", async ({ page }) => {
  const project = await migrated(page, { sourceEvolved: true });
  const accept = page.getByTestId(`accept-${ENRICHED}-description`);
  await expect(accept).toBeVisible();
  expect(project.contract().components[ENRICHED].description).not.toBe(FRESH_DESCRIPTION);

  await accept.click();
  await expect(page.getByTestId("notice")).toContainText(/stays human-owned/i);
  expect(project.contract().components[ENRICHED].description).toBe(FRESH_DESCRIPTION);
  await expect(accept).toHaveCount(0); // reviewed: the fact is gone
  // Accepting does not claim ownership of the entry.
  await expect(page.getByTestId(`entry-${ENRICHED}`)).not.toContainText("tool-owned");
});

test("accepting an enum addition appends only the new value, keeping authored order", async ({ page }) => {
  const project = await migrated(page, { sourceEvolved: true });
  const before = project.contract().components[ENUM_ENRICHED].props.tone.values as string[];
  expect(before).not.toContain(NEW_TONE);

  await page.getByTestId(`accept-${ENUM_ENRICHED}-props-tone-values`).click();
  await expect(page.getByTestId("notice")).toContainText(/accepted/i);

  const after = project.contract().components[ENUM_ENRICHED].props.tone.values as string[];
  expect(after).toEqual([...before, NEW_TONE]); // append-only, order preserved
});

test("a decision survives a full page reload and reconnect", async ({ page }) => {
  const project = await migrated(page, { newComponentInSource: true });
  await page.getByTestId(`tombstone-${PENDING}`).click();
  await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");

  await page.reload();
  await connect(page, project.root);
  await page.getByTestId("nav-repository").click();
  await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");
  expect(project.ledger().doNotRediscover).toEqual([PENDING]);
});

test("a refused action is surfaced verbatim and leaves the ledger untouched", async ({ page }) => {
  const project = await migrated(page);
  await expect(page.getByTestId(`conflict-${CONFLICT}`)).toBeVisible();

  // Another window (or an editor) tombstones the id while this view is open:
  // the restore intent now contradicts a standing decision, and the tool
  // refuses the whole run rather than resolving it for us.
  const doc = project.contract();
  doc.metadata["x-bootstrap"].doNotRediscover = [CONFLICT];
  project.writeContract(doc);
  const before = JSON.stringify(project.contract());

  await page.getByTestId(`restore-top-level-${CONFLICT}`).click();
  await expect(page.getByTestId("notice")).toContainText(/refused/i);
  await expect(page.getByTestId("notice")).toContainText(/doNotRediscover|tombstone/i);
  expect(JSON.stringify(project.contract())).toBe(before); // nothing written
});

test("double activation cannot submit the same decision twice", async ({ page }) => {
  const project = await migrated(page, { newComponentInSource: true });
  const button = page.getByTestId(`tombstone-${PENDING}`);

  // Latency on the REAL save (the request still reaches the agent) makes the
  // window between the two activations observable instead of theoretical.
  await page.route("**/project/save", async (route) => {
    await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });
  await button.dispatchEvent("click");
  await expect(button).toBeDisabled();
  await button.dispatchEvent("click").catch(() => {});
  await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");

  await expect.poll(() => project.ledger().doNotRediscover).toEqual([PENDING]); // exactly once
});

test("decisions are operable by keyboard, and focus returns to the report heading after the decided row disappears", async ({ page }) => {
  const project = await migrated(page, { newComponentInSource: true });

  await page.getByTestId(`tombstone-${PENDING}`).focus();
  await expect(page.getByTestId(`tombstone-${PENDING}`)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");
  // The entry updates before the agent's save completes, so the file is read until the decision lands, exactly once.
  await expect.poll(() => project.ledger().doNotRediscover).toEqual([PENDING]);

  // The row that held focus is gone. The view moves focus to the report heading, beside the status message that
  // says what happened, once the decision has settled. This asserts that focus is restored there; it does not assert
  // that focus is never on the body at any instant. Between the row's removal and the decision settling, the browser
  // puts focus on the body, and the heading takes it back. A single read of activeElement could land in that interval.
  const heading = page.getByTestId("rediscovery-report").getByRole("heading", { name: "Last rediscovery" });
  await expect(heading, "focus did not return to the report heading after the decided row disappeared").toBeFocused();
});

test("an acknowledged casualty reads as a decision, not unfinished work (#30)", async ({ page }) => {
  const project = demoProject();
  await connect(page, project.root);
  await page.getByTestId("nav-repository").click(); // Build-first: the checklist lives on Project

  // The project home: gates pass, the acknowledgement reported alongside.
  const row = page.getByTestId("progress").filter({ hasText: "Gates green" });
  await expect(row).toContainText("Gates pass · 1 acknowledged casualty");
  await expect(row).not.toContainText("error finding");

  // The Validate view still shows the refusal, its severity, and the
  // authored reason verbatim — classified, never suppressed.
  await page.getByTestId("nav-validate").click();
  const refusal = page.getByTestId("finding-A3-emit-surface");
  await expect(refusal).toContainText("error");
  await expect(refusal).toContainText("uses-casualty");
  await expect(refusal).toContainText(/declared casualty/i);
  await expect(refusal).toContainText(/steps is an array prop/);
  await expect(page.getByTestId("acknowledged-uses-casualty")).toBeVisible();

  // The decision survives a reload.
  await page.reload();
  await connect(page, project.root);
  await page.getByTestId("nav-repository").click();
  await expect(page.getByTestId("progress").filter({ hasText: "Gates green" })).toContainText("acknowledged casualty");
});

test("a real error alongside an acknowledged casualty keeps the row failed (#30)", async ({ page }) => {
  const project = demoProject();
  // A surface referencing a component the profile does not map at all: a
  // genuine unresolved refusal, sitting beside the authored casualty.
  const { writeFileSync } = await import("node:fs");
  writeFileSync(
    `${project.root}/surfaces/unknown-component.dsurface.json`,
    JSON.stringify({ dspackSurface: "0.1", system: "Acme UI", intent: "unknown-probe", root: { component: "not-a-component" } }, null, 2),
  );
  await connect(page, project.root);
  await page.getByTestId("nav-repository").click();

  const row = page.getByTestId("progress").filter({ hasText: "Gates green" });
  await expect(row).toContainText("1 error finding · 1 acknowledged casualty");
  await page.getByTestId("nav-validate").click();
  // Only the authored one is classified; the unknown component is not.
  await expect(page.getByTestId("acknowledged-uses-casualty")).toBeVisible();
  await expect(page.getByTestId("acknowledged-unknown-component")).toHaveCount(0);
});

test("flows live in project.json: author in Preview, the FILE carries them, reconnect restores them (P4 Phase B)", async ({ page }) => {
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const project = demoProject();
  await connect(page, project.root);

  // The Flows section is first-class for a connected repository project too.
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId("preview-flows")).toBeVisible();
  await page.getByTestId("new-flow").click();
  await page.getByTestId("flow-name").fill("Status walk");
  await page.getByTestId("flow-step-surface").selectOption("ex.status-report-basic");
  await page.getByTestId("flow-add-step").click();
  await page.getByTestId("flow-step-title-0").fill("The status");
  const saved = page.waitForResponse((r) => r.url().includes("/project/save-flow"));
  await page.getByTestId("flow-save").click();
  await saved;

  // The agent is the write authority: the MANIFEST file carries the flow,
  // and every other field rides through verbatim.
  const manifest = JSON.parse(readFileSync(join(project.root, "project.json"), "utf8"));
  expect(manifest.flows).toHaveLength(1);
  expect(manifest.flows[0].name).toBe("Status walk");
  expect(manifest.flows[0].steps[0].surfaceId).toBe("ex.status-report-basic");
  expect(manifest.name).toBe("Acme UI");
  expect(manifest.contractPath).toBe("acme-ui.dspack.json");

  // Walking works over the repository surface through the identical canvas.
  await page.getByTestId("flow-flow.flow-1").click();
  await expect(page.getByTestId("flow-step-step.the-status")).toHaveClass(/st-btn--active/);

  // A reload reconnects the repository project; the flow returns from the file.
  await page.reload();
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId("flow-flow.flow-1")).toBeVisible();
});

/**
 * Persistence integrity: Composer never says a decision was made when the project did not save it.
 *
 * Every decision is a whole-document save through the agent's /project/save. The agent answers in one of four ways:
 *   - saved (200, ok);
 *   - refused (200 with findings), which writes nothing;
 *   - failed (4xx), which writes nothing;
 *   - an answer lost, or a 5xx, after which the write may or may not have landed.
 * The tests below drive each decision through each of them against the real agent and real files, and compare what
 * the screen says with what is on disk.
 */
test.describe("persistence integrity", () => {
  const SYNTHETIC = JSON.stringify({ error: "synthetic save failure" });
  const failSaves = (page: Page, status = 400) =>
    page.route("**/project/save", (route) => route.fulfill({ status, contentType: "application/json", body: SYNTHETIC }));
  /** The request reaches the agent and is written, but the browser never sees the answer. */
  const loseAnswersAfterWrite = (page: Page) =>
    page.route("**/project/save", async (route) => {
      await route.fetch();
      await route.abort("failed");
    });
  const loseAnswersBeforeWrite = (page: Page) => page.route("**/project/save", (route) => route.abort("failed"));
  const blockConnect = (page: Page) => page.route("**/project/connect", (route) => route.abort("failed"));
  // Phrases only the success notices use.
  const SUCCESS = /rediscovery will never re-add|rediscovery may re-add|will be restored from source|stays human-owned/;

  // Each decision handler, as a person reaches it.
  const decisions: Array<{
    name: string;
    options: DemoOptions;
    before?: (page: Page) => Promise<void>;
    control: string;
    /** What the screen shows while the decision is still open. */
    open: (page: Page) => Promise<void>;
    /** What the screen shows once it is made. */
    made: (page: Page) => Promise<void>;
  }> = [
    {
      name: "tombstone a deleted component",
      options: { newComponentInSource: true },
      control: `tombstone-${PENDING}`,
      open: async (page) => {
        await expect(page.getByTestId(`deletion-${PENDING}`)).toBeVisible();
        await expect(page.getByTestId(`entry-${PENDING}`)).not.toContainText("tombstoned");
      },
      made: async (page) => {
        await expect(page.getByTestId(`deletion-${PENDING}`)).toHaveCount(0);
        await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");
      },
    },
    {
      name: "restore a deleted component",
      options: { newComponentInSource: true },
      control: `restore-${PENDING}`,
      open: async (page) => {
        await expect(page.getByTestId(`deletion-${PENDING}`)).toBeVisible();
      },
      made: async (page) => {
        await expect(page.getByTestId(`deletion-${PENDING}`)).toHaveCount(0);
      },
    },
    {
      name: "keep a restructured component nested",
      options: {},
      control: `keep-nested-${CONFLICT}`,
      open: async (page) => {
        await expect(page.getByTestId(`conflict-${CONFLICT}`)).toBeVisible();
      },
      made: async (page) => {
        await expect(page.getByTestId(`conflict-${CONFLICT}`)).toHaveCount(0);
      },
    },
    {
      name: "remove a tombstone",
      options: { newComponentInSource: true },
      before: async (page) => {
        await page.getByTestId(`tombstone-${PENDING}`).click();
        await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");
      },
      control: `ownership-untombstone-${PENDING}`,
      open: async (page) => {
        await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");
      },
      made: async (page) => {
        await expect(page.getByTestId(`ownership-untombstone-${PENDING}`)).toHaveCount(0);
      },
    },
    {
      name: "accept a fresh fact",
      options: { sourceEvolved: true },
      control: `accept-${ENRICHED}-description`,
      open: async (page) => {
        await expect(page.getByTestId(`accept-${ENRICHED}-description`)).toBeVisible();
      },
      made: async (page) => {
        await expect(page.getByTestId(`accept-${ENRICHED}-description`)).toHaveCount(0);
      },
    },
  ];

  for (const d of decisions) {
    test(`${d.name}: a failed save is reported as not saved, and nothing is shown as decided`, async ({ page }) => {
      const project = await migrated(page, d.options);
      await d.before?.(page);
      const onDisk = JSON.stringify(project.contract());
      await failSaves(page);

      await page.getByTestId(d.control).click();
      await expect(page.getByTestId("notice")).toContainText(/not saved/i);
      await expect(page.getByTestId("notice")).toContainText("synthetic save failure");
      await expect(page.getByTestId("notice")).not.toContainText(SUCCESS);
      await d.open(page); // the last confirmed state, not the attempted one
      expect(JSON.stringify(project.contract())).toBe(onDisk);
    });

    test(`${d.name}: after a failed save, trying again saves it once`, async ({ page }) => {
      const project = await migrated(page, d.options);
      await d.before?.(page);
      await failSaves(page);
      await page.getByTestId(d.control).click();
      await expect(page.getByTestId("notice")).toContainText(/not saved/i);

      await page.unroute("**/project/save");
      await page.getByTestId(d.control).click();
      await expect(page.getByTestId("notice")).toContainText(SUCCESS);
      await d.made(page);
    });

    test(`${d.name}: an answer lost after the write is reconciled from disk, not retried`, async ({ page }) => {
      const project = await migrated(page, d.options);
      await d.before?.(page);
      const writes: number[] = [];
      page.on("request", (r) => r.url().endsWith("/project/save") && writes.push(1));
      await loseAnswersAfterWrite(page);

      await page.getByTestId(d.control).click();
      await expect(page.getByTestId("notice")).toContainText(SUCCESS);
      await d.made(page);
      expect(writes).toHaveLength(1);
      void project;
    });
  }

  test("restore top-level: an answer lost after the tool ran is confirmed from disk, never reported as refused", async ({ page }) => {
    const project = await migrated(page);
    await page.route("**/project/rediscover", async (route) => {
      await route.fetch();
      await route.abort("failed");
    });
    await page.getByTestId(`restore-top-level-${CONFLICT}`).click();
    await expect(page.getByTestId("notice")).toContainText(/restored as a top-level component \(confirmed from the project/);
    await expect(page.getByTestId("notice")).not.toContainText(/refused/i);
    await expect(page.getByTestId(`conflict-${CONFLICT}`)).toHaveCount(0);
    expect(project.contract().components[CONFLICT]).toBeDefined();
  });

  test("a 5xx is treated as uncertain and reconciled: here the write did not land", async ({ page }) => {
    const project = await migrated(page, { newComponentInSource: true });
    const onDisk = JSON.stringify(project.contract());
    await failSaves(page, 500);
    await page.getByTestId(`tombstone-${PENDING}`).click();
    await expect(page.getByTestId("notice")).toContainText(/not saved/i);
    await expect(page.getByTestId("notice")).toContainText(/unchanged/i);
    await expect(page.getByTestId(`deletion-${PENDING}`)).toBeVisible();
    expect(JSON.stringify(project.contract())).toBe(onDisk);
  });

  test("a lost answer that cannot be checked pauses decisions until the project is checked", async ({ page }) => {
    const project = await migrated(page, { newComponentInSource: true });
    await loseAnswersBeforeWrite(page);
    await blockConnect(page);

    await page.getByTestId(`tombstone-${PENDING}`).click();
    await expect(page.getByTestId("notice")).toContainText(/not confirmed/i);
    await expect(page.getByTestId("notice")).not.toContainText(SUCCESS);
    const unconfirmed = page.getByTestId("decision-unconfirmed");
    await expect(unconfirmed).toBeVisible();
    // Nothing else can be decided on top of a state that may be stale.
    await expect(page.getByTestId(`tombstone-${PENDING}`)).toBeDisabled();
    await expect(page.getByTestId(`restore-${PENDING}`)).toBeDisabled();
    await expect(page.getByTestId(`entry-${PENDING}`)).not.toContainText("tombstoned");

    // Still unreachable: checking says so and stays paused.
    await unconfirmed.getByRole("button", { name: "Check what was saved" }).click();
    await expect(page.getByTestId("notice")).toContainText(/cannot reach/i);
    await expect(unconfirmed).toBeVisible();

    await page.unroute("**/project/connect");
    await unconfirmed.getByRole("button", { name: "Check what was saved" }).click();
    await expect(page.getByTestId("notice")).toContainText(/was not saved/i);
    await expect(unconfirmed).toHaveCount(0);
    await expect(page.getByTestId(`tombstone-${PENDING}`)).toBeEnabled();
    expect(project.ledger().doNotRediscover).toEqual([]);
  });

  test("a lost answer whose write did land is confirmed by checking, and shown as decided", async ({ page }) => {
    const project = await migrated(page, { newComponentInSource: true });
    await loseAnswersAfterWrite(page);
    await blockConnect(page);
    await page.getByTestId(`tombstone-${PENDING}`).click();
    await expect(page.getByTestId("decision-unconfirmed")).toBeVisible();
    await expect(page.getByTestId(`entry-${PENDING}`)).not.toContainText("tombstoned");

    await page.unroute("**/project/connect");
    await page.getByTestId("decision-unconfirmed").getByRole("button", { name: "Check what was saved" }).click();
    await expect(page.getByTestId("notice")).toContainText(/was saved/i);
    await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");
    await expect(page.getByTestId(`deletion-${PENDING}`)).toHaveCount(0);
    expect(project.ledger().doNotRediscover).toEqual([PENDING]);
  });

  test("while a save is in flight the decision is announced as saving, not as made, and cannot be submitted twice", async ({ page }) => {
    const project = await migrated(page, { newComponentInSource: true });
    let saves = 0;
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    await page.route("**/project/save", async (route) => {
      saves += 1;
      await held;
      await route.continue();
    });
    const button = page.getByTestId(`tombstone-${PENDING}`);
    await button.click();
    await expect(page.getByTestId("notice")).toContainText(/saving/i);
    await expect(page.getByTestId("notice")).not.toContainText(SUCCESS);
    await expect(page.getByTestId(`entry-${PENDING}`)).not.toContainText("tombstoned");
    await expect(button).toBeDisabled();
    await button.dispatchEvent("click");
    await page.getByTestId(`restore-${PENDING}`).dispatchEvent("click");

    release();
    await expect(page.getByTestId("notice")).toContainText(/never re-add/i);
    await expect(page.getByTestId(`entry-${PENDING}`)).toContainText("tombstoned");
    expect(saves).toBe(1);
    await expect.poll(() => project.ledger().doNotRediscover).toEqual([PENDING]);
  });

  test("a failed decision survives a reload as undecided, and the keyboard path keeps focus on the report", async ({ page }) => {
    const project = await migrated(page, { newComponentInSource: true });
    await failSaves(page);
    await page.getByTestId(`tombstone-${PENDING}`).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("notice")).toContainText(/not saved/i);
    await expect(page.getByTestId("notice")).toHaveAttribute("role", "status");
    await expect(page.getByTestId("rediscovery-report").getByRole("heading", { name: "Last rediscovery" })).toBeFocused();

    await page.unroute("**/project/save");
    await page.reload();
    await connect(page, project.root);
    await page.getByTestId("nav-repository").click();
    await expect(page.getByTestId(`entry-${PENDING}`)).not.toContainText("tombstoned");
    expect(project.ledger().doNotRediscover).toEqual([]);
  });

  test("a component edit whose answer is lost and cannot be checked is not confirmed, and pauses saves where the person is", async ({ page }) => {
    const project = await migrated(page);
    const onDisk = JSON.stringify(project.contract());
    await loseAnswersBeforeWrite(page);
    await blockConnect(page);
    await page.getByTestId("nav-inventory").click();
    await page.getByTestId("inventory-info-card").click();
    await page.getByTestId("new-prop-name").fill("synthetic");
    await page.getByTestId("add-prop").click();
    await expect(page.getByTestId("save-state")).toContainText(/not confirmed/i);
    // The way out is on this view, not only on the Repository view.
    await expect(page.getByTestId("decision-unconfirmed").getByRole("button", { name: "Check what was saved" })).toBeVisible();
    await page.getByTestId("new-prop-name").fill("second");
    await page.getByTestId("add-prop").click();
    await expect(page.getByTestId("save-state")).toContainText(/paused/i);

    await page.unroute("**/project/connect");
    await page.getByTestId("decision-unconfirmed").getByRole("button", { name: "Check what was saved" }).click();
    await expect(page.getByTestId("notice")).toContainText(/was not saved/i);
    await expect(page.getByTestId("decision-unconfirmed")).toHaveCount(0);
    expect(JSON.stringify(project.contract())).toBe(onDisk);
  });

  test("a component edit whose save fails is never shown as saved", async ({ page }) => {
    const project = await migrated(page);
    const onDisk = JSON.stringify(project.contract());
    await failSaves(page);
    await page.getByTestId("nav-inventory").click();
    await page.getByTestId("inventory-info-card").click();
    await page.getByTestId("new-prop-name").fill("synthetic");
    await page.getByTestId("add-prop").click();
    await expect(page.getByTestId("save-state")).toContainText(/not saved/i);
    await expect(page.getByTestId("save-state")).not.toHaveText(/^saved$/);
    await expect(page.getByTestId("prop-synthetic")).toHaveCount(0);
    expect(JSON.stringify(project.contract())).toBe(onDisk);
  });
});

/**
 * Persistence closeout: the profile, the flows and Build-loop Accept follow the same confirmed-save rule, and an
 * answer lost in flight is settled with the agent before anything is said. Settling fences an operation that was
 * not applied, so a delayed copy of the request can never land after Composer has said "not saved".
 */
test.describe("persistence closeout", () => {
  const SYNTHETIC = JSON.stringify({ error: "synthetic save failure" });
  const AGENT = "http://localhost:8787";
  const fail = (page: Page, route: string, status = 400) =>
    page.route(`**/project/${route}`, (r) => r.fulfill({ status, contentType: "application/json", body: SYNTHETIC }));
  const loseAfterWrite = (page: Page, route: string) =>
    page.route(`**/project/${route}`, async (r) => {
      await r.fetch();
      await r.abort("failed");
    });
  /** Hold the request back (it never reaches the agent now) and keep its body, to deliver it late. */
  const captureAndDrop = async (page: Page, route: string) => {
    const bodies: string[] = [];
    await page.route(`**/project/${route}`, (r) => {
      bodies.push(r.request().postData() ?? "");
      return r.abort("failed");
    });
    return bodies;
  };
  const readJson = async (file: string) => {
    const { readFileSync } = await import("node:fs");
    return JSON.parse(readFileSync(file, "utf8"));
  };

  async function openMapper(page: Page) {
    await page.getByTestId("nav-inventory").click();
    await page.getByTestId("inventory-action-button").click(); // a component the fixture profile maps
    await page.getByTestId("nav-repository").click();
    await page.getByTestId("progress-mapper-mapping").click();
    return page.locator('[data-testid^="map-"]').first();
  }

  test("profile: a failed save is not saved, nothing is written, and the draft value is marked as such", async ({ page }) => {
    const project = await migrated(page);
    const profileFile = `${project.root}/acme.profile.json`;
    const before = JSON.stringify(await readJson(profileFile));
    const field = await openMapper(page);
    await fail(page, "save");
    await field.fill("syntheticProp");
    await field.blur();
    await expect(page.getByTestId("notice")).toContainText(/not saved/i);
    await expect(page.getByText(/^Not saved: synthetic save failure/)).toBeVisible();
    expect(JSON.stringify(await readJson(profileFile))).toBe(before);
  });

  test("profile: an answer lost after the write is settled and confirmed, written once", async ({ page }) => {
    const project = await migrated(page);
    const field = await openMapper(page);
    await loseAfterWrite(page, "save");
    await field.fill("syntheticProp");
    await field.blur();
    await expect(page.getByTestId("notice")).toContainText("Profile saved.");
    expect(JSON.stringify(await readJson(`${project.root}/acme.profile.json`))).toContain("syntheticProp");
  });

  async function startFlow(page: Page) {
    await page.getByTestId("nav-preview").click();
    await page.getByTestId("new-flow").click();
    await page.getByTestId("flow-name").fill("Status walk");
    await page.getByTestId("flow-step-surface").selectOption("ex.status-report-basic");
    await page.getByTestId("flow-add-step").click();
    await page.getByTestId("flow-step-title-0").fill("The status");
  }

  test("flows: a failed save keeps the draft open and marked unsaved; trying again saves it once", async ({ page }) => {
    const project = demoProject();
    await connect(page, project.root);
    const manifestFile = `${project.root}/project.json`;
    const before = JSON.stringify(await readJson(manifestFile));
    await startFlow(page);
    await fail(page, "save-flow");
    await page.getByTestId("flow-save").click();
    await expect(page.getByTestId("flow-save-issue")).toContainText(/not saved/i);
    await expect(page.getByTestId("flow-editor")).toBeVisible(); // the draft is still there
    await expect(page.getByTestId("flow-name")).toHaveValue("Status walk");
    expect(JSON.stringify(await readJson(manifestFile))).toBe(before);

    await page.unroute("**/project/save-flow");
    await page.getByTestId("flow-save").click();
    await expect(page.getByTestId("flow-editor")).toHaveCount(0);
    await expect(page.getByTestId("notice")).toContainText("Flows saved.");
    expect((await readJson(manifestFile)).flows).toHaveLength(1);
  });

  test("flows: an answer lost after the write is settled and confirmed; the flow exists once", async ({ page }) => {
    const project = demoProject();
    await connect(page, project.root);
    await startFlow(page);
    await loseAfterWrite(page, "save-flow");
    await page.getByTestId("flow-save").click();
    await expect(page.getByTestId("notice")).toContainText("Flows saved.");
    await expect(page.getByTestId("flow-editor")).toHaveCount(0);
    expect((await readJson(`${project.root}/project.json`)).flows).toHaveLength(1);
  });

  // PJS-1 (docs/repositioning/d1-publication/functional/JOURNEY-DELETION-SAFETY.md, PJS-AC9): the agent writes the project's file, and may not.
  test("flows: deleting one asks first; not saved, it stays and says why; saved, it goes once, however often it is pressed", async ({ page }) => {
    const project = demoProject();
    await connect(page, project.root);
    const manifestFile = `${project.root}/project.json`;
    for (const n of [1, 2]) {
      await startFlow(page);
      await page.getByTestId("flow-save").click();
      await expect(page.getByTestId(`flow-flow.flow-${n}`)).toBeVisible();
    }
    const before = await readJson(manifestFile);
    expect(before.flows).toHaveLength(2);

    // The second flow is the one shown. Asked, nothing is sent.
    let sent = 0;
    page.on("request", (r) => (sent += r.url().includes("/project/save-flow") ? 1 : 0));
    await page.getByTestId("flow-delete-flow.flow-2").click();
    const question = page.getByRole("group", { name: "Delete “Status walk”?" });
    await expect(question).toContainText("Its one step goes with it: The status. Every surface stays in the project.");
    expect(sent).toBe(0);
    await fail(page, "save-flow");
    await page.getByTestId("flow-delete-confirm-flow.flow-2").click();
    const said = page.getByTestId("preview-flows").getByRole("status");
    await expect(said).toHaveText(/^“Status walk” is still here\. Not saved: synthetic save failure/);
    await expect(said).toBeFocused();
    await expect(page.getByTestId("notice")).toContainText(/not saved/i);
    await expect(page.getByTestId("flow-flow.flow-2")).toBeVisible();
    expect(await readJson(manifestFile)).toEqual(before);

    // Saved, but slowly: the place pressed holds words while it is being saved, and after.
    await page.unroute("**/project/save-flow");
    await page.route("**/project/save-flow", async (r) => {
      await new Promise((done) => setTimeout(done, 600));
      await r.continue();
    });
    await page.getByTestId("flow-delete-flow.flow-2").click();
    sent = 0;
    const act = (await page.getByTestId("flow-delete-confirm-flow.flow-2").boundingBox())!;
    const [x, y] = [act.x + act.width / 2, act.y + act.height / 2];
    await page.evaluate(() => {
      const hits: string[] = ((window as unknown as { hits: string[] }).hits = []);
      document.addEventListener("click", (e) => hits.push((e.target as Element).closest("button, a, input, select")?.getAttribute("data-testid") ?? "-"), true);
    });
    for (let i = 0; i < 3; i++) await page.mouse.click(x, y);
    await expect(said).toHaveText("Deleting “Status walk”…");
    for (let i = 0; i < 9; i++) {
      await page.waitForTimeout(120);
      await page.mouse.click(x, y);
    }
    await expect(said).toHaveText("Deleted “Status walk”. Every surface stays in the project.");
    await page.mouse.click(x, y);
    expect((await page.evaluate(() => (window as unknown as { hits: string[] }).hits)).filter((h) => h !== "-")).toEqual(["flow-delete-confirm-flow.flow-2"]);
    expect(sent).toBe(1);
    expect(await readJson(manifestFile)).toEqual({ ...before, flows: before.flows.slice(0, 1) });
  });

  test("safeguard: once Composer says not saved, a delayed copy of that request can no longer write", async ({ page }) => {
    const project = demoProject();
    await connect(page, project.root);
    const manifestFile = `${project.root}/project.json`;
    const before = JSON.stringify(await readJson(manifestFile));
    await startFlow(page);
    const held = await captureAndDrop(page, "save-flow");
    await page.getByTestId("flow-save").click();
    await expect(page.getByTestId("flow-save-issue")).toContainText(/not saved/i);
    await expect(page.getByTestId("flow-save-issue")).toContainText(/not applied/i);
    expect(held).toHaveLength(1);

    // The same request reaches the agent late, after the outcome was settled.
    const late = await page.request.post(`${AGENT}/project/save-flow`, { data: JSON.parse(held[0]!) });
    expect(late.status()).toBe(409);
    expect(JSON.stringify(await readJson(manifestFile))).toBe(before);
  });

  test("safeguard: when the outcome cannot be settled, saves stay paused until it can", async ({ page }) => {
    const project = demoProject();
    await connect(page, project.root);
    await startFlow(page);
    await captureAndDrop(page, "save-flow");
    await page.route("**/project/settle", (r) => r.abort("failed"));
    await page.getByTestId("flow-save").click();
    await expect(page.getByTestId("flow-save-issue")).toContainText(/not confirmed/i);
    await expect(page.getByTestId("decision-unconfirmed")).toBeVisible();

    await page.unroute("**/project/settle");
    await page.getByTestId("decision-unconfirmed").getByRole("button", { name: "Check what was saved" }).click();
    await expect(page.getByTestId("notice")).toContainText(/was not saved, and it can no longer be applied/);
    await expect(page.getByTestId("decision-unconfirmed")).toHaveCount(0);
    expect((await readJson(`${project.root}/project.json`)).flows ?? []).toHaveLength(0);
  });

  // Build-loop Accept.
  async function builtTurn(page: Page) {
    const project = demoProject();
    await connect(page, project.root);
    await page.getByTestId("nav-build").click();
    await expect(page.getByTestId("build-prompt")).toBeVisible({ timeout: 20_000 });
    await page.getByTestId("build-prompt").fill("a deployment status screen");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-status")).toContainText(/latest outcome/, { timeout: 30_000 });
    await page.getByTestId("build-prompt").fill("make the title clearer");
    await page.getByTestId("build-refine").click();
    await expect(page.getByTestId("build-canvas-2")).toContainText("(refined", { timeout: 30_000 });
    return project;
  }
  const chatIds = (doc: any) => ((doc.examples ?? []) as Array<{ id: string }>).map((e) => e.id).filter((id) => /^ex\.chat-\d+$/.test(id));

  test("accept: an answer lost after the write is settled and confirmed, and creates exactly one surface", async ({ page }) => {
    const project = await builtTurn(page);
    const before = chatIds(project.contract());
    await loseAfterWrite(page, "save-example");
    await page.getByTestId("build-accept-2").click();
    await expect(page.getByTestId("build-accepted-2")).toContainText(/ex\.chat-\d+/);
    const after = chatIds(project.contract());
    expect(after).toHaveLength(before.length + 1);
  });

  test("accept: retrying after a lost answer reuses the same identity, so exactly one surface is created", async ({ page }) => {
    const project = await builtTurn(page);
    const before = chatIds(project.contract());
    const held = await captureAndDrop(page, "save-example");
    await page.getByTestId("build-accept-2").click();
    await expect(page.getByTestId("notice")).toContainText(/not saved/i);
    expect(chatIds(project.contract())).toEqual(before);
    const firstIdentity = JSON.parse(held[0]!).example.id;

    await page.unroute("**/project/save-example");
    const sent: string[] = [];
    page.on("request", (r) => r.url().endsWith("/project/save-example") && sent.push(r.postData() ?? ""));
    await page.getByTestId("build-accept-2").click();
    await expect(page.getByTestId("build-accepted-2")).toContainText(firstIdentity);
    expect(JSON.parse(sent[0]!).example.id).toBe(firstIdentity);
    expect(chatIds(project.contract())).toEqual([...before, firstIdentity]);
  });

  test("accept: a different surface already holding the identity is refused, never overwritten; the next Accept is a new one", async ({ page }) => {
    const project = await builtTurn(page);
    // Another window saves a different surface under the id this acceptance will be given.
    const doc = project.contract();
    const next = `ex.chat-${Math.max(0, ...chatIds(doc).map((id) => Number(id.split("-")[1]))) + 1}`;
    const other = { ...structuredClone(doc.examples[0]), id: next, prompt: "saved by another window" };
    doc.examples.push(other);
    project.writeContract(doc);

    await page.getByTestId("build-accept-2").click();
    await expect(page.getByTestId("notice")).toContainText(/already holds a different surface/);
    expect(project.contract().examples.find((e: any) => e.id === next)).toEqual(other);

    await page.getByTestId("build-accept-2").click();
    await expect(page.getByTestId("build-accepted-2")).toContainText(/ex\.chat-\d+/);
    const accepted = (await page.getByTestId("build-accepted-2").innerText()).match(/ex\.chat-\d+/)![0];
    expect(accepted).not.toBe(next);
    expect(project.contract().examples.find((e: any) => e.id === next)).toEqual(other);
  });

  test("accept: a held save is announced as saving and a second activation sends nothing more", async ({ page }) => {
    const project = await builtTurn(page);
    const before = chatIds(project.contract());
    let saves = 0;
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    await page.route("**/project/save-example", async (r) => {
      saves += 1;
      await held;
      await r.continue();
    });
    const accept = page.getByTestId("build-accept-2");
    await accept.click();
    await expect(page.getByTestId("notice")).toContainText(/saving: accepting/i);
    await accept.dispatchEvent("click");
    release();
    await expect(page.getByTestId("build-accepted-2")).toContainText(/ex\.chat-\d+/);
    expect(saves).toBe(1);
    expect(chatIds(project.contract())).toHaveLength(before.length + 1);
  });
});
