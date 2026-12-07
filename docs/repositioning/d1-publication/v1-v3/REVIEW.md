# V1 to V3: the owner's review guide

The product-owner visual checkpoint after V3 ([PLAN.md](PLAN.md), section 10, step 5). The work stops here. Nothing
of V1 to V3 is merged without review, and nothing reaches production: every change sits behind the experimental flag,
and the default build is checked unchanged after each increment.

| Increment | Record | What it does |
|---|---|---|
| V1 | [V1.md](V1.md) | One application bar: identity, the project's destinations in two groups, Export and Settings. The Sample gets its own section on Projects |
| V2 | [V2.md](V2.md) | The stage and the artboard: the composition sits on a stage reaching the canvas's edges; the notes the plan's content ledger subtracted go, and the ones that stay are said once per screen |
| V3 | [V3.md](V3.md) | One creative toolbar: the name, the version menu, one status and one primary action, More and the panels. A project's Approval tab becomes the Approval section of Checks; both panels resize |

## 1. Build and serve the artifact

From the repository root, on the pull request's head:

```bash
pnpm install --frozen-lockfile
```

```bash
pnpm --filter composer build:experimental
```

```bash
COMPOSER_OUT_DIR=out-experimental PORT=3315 node e2e/serve-composer.mjs
```

Then open `http://localhost:3315/` in a desktop browser. Everything is synthetic and stays in the browser: no
account, no network service and no model is used. To start again from nothing, clear the site's data in the browser.

The artifact is `apps/composer/out-experimental`. The command `node apps/composer/scripts/check-experimental-deploy.mjs`
checks it (the configuration that would deploy it, and that it carries no local-runner code). A rebuild from the
same commit differs from another only in the build id and the random keys Next writes into each export (V1.md,
section 6, compared the default build this way).

## 2. Walkthrough, about fifteen minutes

**A desktop window about 1440 × 900.**

1. **Projects.** The bar holds the mark, "Projects" and Settings. The Sample has its own section, between your
   projects and the examples (V1.10). Press **Open the Sample**.
2. **The Sample's toolbar.** One row under the bar: "Hotel results", the version menu `v4`, the status "Approved in the
   sample", the quiet primary action Create draft, then More and the two panel buttons. Under it, the examples' line:
   the examples, their outcome, the A2UI version and Select. Below, the stage, with the artboard on it.
3. **More.** Press More: Fit width, and Test in Playground while the version shown is approved. Escape closes it and
   returns focus to More.
4. **The version menu.** Press `v4`. Each version is a row with its standing; the version's actions follow a rule.
   Use the arrow keys, then Escape: focus returns to the button. Open it again and choose **Create draft from v4**: the
   status becomes "Draft on this device · not checked" and the primary action Run checks. Press it: "checks pass", and
   the primary action becomes "Approve for A2UI 0.9.1…".
5. **The status.** Press it. In the Sample it opens the Publish panel, which says that publication needs a connected
   authority.
6. **The panels.** Open both (Compositions and Inspector). Drag the edge between a panel and the canvas, or focus it
   and use the arrow keys (Shift for larger steps, Home and End for the bounds). The canvas never goes below 480 px.
   Narrow the window below 1440 px: the panel opened last stays (V3, decision 15).
7. **A project of your own.** Back to Projects; make a shadcn/ui project with a long name (for example "Northwind
   Benefits Enrollment — Employee Self-Service"). In Compositions, make a composition from Preference settings. The
   bar's chip says the project is kept on this device; the opening notice does not follow you to other destinations
   (V3, decision 9).
8. **The project's approval.** The status reads "Draft on this device · checks pass". Press it: the inspector opens on
   Checks at its Approval section. There is no Approval tab. Approve with the primary action: the status becomes
   "Approved on this device for A2UI 0.9.1", and the primary action the quiet Create draft. In the version menu,
   **Withdraw approval of v1…**, confirmed in the Approval section; then **Restore approval…** from the primary action.
9. **Settings → Appearance → Neutral light**, and repeat a step or two: the stage and the toolbar in the light
   appearance.

**A tablet (820 × 1180) and a phone (390 × 844)**, in the browser's device mode: the toolbar is one row on the tablet,
two on the phone (name, version and panels; then the status and the primary action). The panels are drawers. On both,
the Sample's examples scroll within their line, and a chevron at an edge says there are more (V3, decision 17).

## 3. Screens

Before (V2's build) and after (V3's), the same fixtures, the default and neutral light appearances, desktop, tablet and
phone: [screens/v3](screens/v3). V1's and V2's are in [screens/v1](screens/v1) and [screens/v2](screens/v2).
Measurements are in each record's measurement section, and their raw figures in [evidence](evidence).

## 4. Decisions for the owner

1. **Accept V1 to V3 as the experimental workspace's look**, or say what to change. They are three commits, reviewable
   one at a time.
2. **Surfaces and Flows** (PLAN.md, section 8; [NAVIGATION.md](NAVIGATION.md), section 7): whether they stay
   destinations of a project, or become views of Build ("Build: Generate · Surfaces · Preview and flows"). This
   reduces a project's top level from eight destinations to three, changes the route to six, and adds a level. V1 to
   V3 do not depend on the answer; V4 would carry it out.
3. **V4 to V6**: section 5.

Not in this work, as the assignment set: the gallery, a focused document mode, activating the visual changes in the
default build, catalog expansion, portability, live inference, recruiting participants, or deploying an authority.

## 5. Recommendations for V4 to V6

The order the visual reassessment set ([../d13a-visual/README.md](../d13a-visual/README.md), section 11) still holds.
What V1 to V3 taught changes what each should carry.

- **V4, the Compositions gallery.** As planned: real, inert thumbnails drawn on demand, or an honest "Not shown" card;
  From a block as a second way to begin, inside New composition, with condition 3's layout wherever its report lands;
  New composition as a dialog. Correct the prototype's refused card before briefing it. Carry the Surfaces and Flows
  decision if the owner takes it. Measure the gallery against the same long-name fixture and widths as V3.7.
- **V5, document mode.** The V3 toolbar becomes the document's bar: the name becomes the sibling switcher (a menu of
  the project's compositions, each with its standing); the version menu, status and primary action stay as V3 made
  them. Two V3 limitations resolve there: the 1024 px row with the inspector open (the name leaves the row's tightest part),
  and the selection line above the artboard, which document mode has the room to make permanent. Decide then whether
  panel widths are stored. (Whether the authoring bar's Approve stays beside the toolbar's was decided earlier, by
  the review's condition C3: the toolbar owns Approve, and V4.0 removed the authoring bar. See
  [../v4/V4.0.md](../v4/V4.0.md).)
- **V6, the Sample and Agents on the same grid**, then a design-review pass at five widths for the owner, as planned.
  Include the local build's connected workspace, whose Publish panel V3 kept.
- ~~**Before V4, if the owner authorizes it**: a short moderated session with three to five designers on the V3
  toolbar (does the one status say enough; is the primary action the next step they expected; do they find
  approval in Checks). Participant recruitment is outside this work.~~

  **Amended at V4.0** (the review's condition C4): by the owner's direction, human evaluation is deferred to the
  live pilot and is not a prerequisite for V4. The three questions above are carried to that pilot. The navigation
  direction the owner took (three places: Build, Compositions, Design system) is recorded in
  [../v4/ROADMAP.md](../v4/ROADMAP.md).

