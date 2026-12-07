# V1 to V3: revised plan and acceptance criteria

Written before any code changed, as the owner's decision requires ("Revise the plan and acceptance criteria before
modifying code"). It revises section 11 of the [visual reassessment](../d13a-visual/README.md). It folds in:
- the final review's section B6 ([../d13a-remediation-review/REVIEW.md](../d13a-remediation-review/REVIEW.md));
- the owner's sections 5 to 7;
- the navigation amendment ([NAVIGATION.md](NAVIGATION.md)).

## 1. Scope and boundaries

- **Only V1, V2 and V3.** V4 (the gallery), V5 (document mode) and V6 wait for the owner's V3 visual checkpoint.
  Nothing here begins them.
- **Experimental build only.**
  - Every change to the shell in `apps/composer/app` sits behind the literal
    `process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"` check, so the default build folds it away.
  - `check-default-artifact` stays clean, and the default public app is unchanged.
  - The default build adopts the bar only after experimental visual acceptance, as its own change.
- **No changes to:** authority, runner, contracts, emitters, renderer packages, protocol baselines, the confirmation
  registry, or any shared package. The promotion fix in D1.3a was a narrow exception and is not a precedent.
- **No changes to synthetic authority boundaries.** The Sample's Playground and Agents keep their behaviour and
  wording.
- **Tests come first.** Each criterion below gets a test that fails before its change. A navigation or selector change
  in an existing spec is documented in the PR and keeps the strength of the assertion it replaces.
- **No unrelated maintenance.**

## 2. Method

The owner named the methods. Each was read at the commits recorded in [../METHODOLOGY.md](../METHODOLOGY.md) and
applied as follows. Nothing was installed, and no other model, subagent or council was used.

| Method | How it is applied here |
|---|---|
| gstack `plan-design-review` | Its principles set the targets: subtraction by default, a hierarchy on every screen, empty and refused states treated as designed screens. Its passes are the headings of the holistic assessment |
| gstack `design-review` | **Report only.** First impression first, at normal viewing size, then the checklist (hierarchy, typography, spacing, states, responsive, content), after each increment |
| pstack `experience-first` | The navigation question was settled with throwaway HTML before production code; every control on the bar must justify itself |
| pstack `subtract-before-you-add` | V2 removes and moves sentences before it adds the stage. V3 moves approval content before it removes the Approval tab |
| pstack `model-the-domain` | The bar's three contexts (no project, a project, the Sample) are one typed value, not scattered flags. The single status is derived from one function covering every state, not assembled per screen |
| pstack `sequence-verifiable-units` | V1, V2 and V3 are separate commits, each green on its own: failing test, then change |
| pstack `prove-it-works` | Measurements come from scripts run against the built experimental artifact, kept with the evidence. A green suite is not proof of visual quality; the screens are looked at |

## 3. Fixtures, widths and contexts

**Fixtures** (synthetic, made in the browser by the specs):
- a shadcn/ui project with the long name "Northwind Benefits Enrollment — Employee Self-Service", populated with a
  notification-settings composition (field, switch, select, button);
- the same with a short name ("Leave");
- an Astryx project with a refused composition;
- the Sample.

**Widths**: 320, 390, 820, 1024, 1280, 1360, 1366, 1400, 1440 and 1920 px.

**Contexts**: Projects (no project), a project, the Sample.

**Appearances**: the default dark workspace, neutral light and neutral dark.

## 4. V1: one application bar

The bar is alternative A of [NAVIGATION.md](NAVIGATION.md): one grid, in sentence case, with five kinds of item drawn
differently:
- **project identity**: the "Projects" crumb, then the project chip, whose second line says where the work is kept
  and the design system;
- **creative destinations**: Build, Compositions, Preview, Surfaces, Flows;
- **design-system destinations**, under a visible "Design system" label: Catalog, Governance, Checks, and Repository
  where it applies;
- **the project's action**: Export;
- **the application's settings**, set apart.

It keeps the eight-destination model and adds no navigation level.

| # | Criterion | How it is tested |
|---|---|---|
| V1.1 | **Fit by measurement.** One row when the content fits, two rows otherwise, never more. The switch follows a measurement of the content, never a fixed width | Bar height and row count at every width with both names. One row at 1440 with both names, and at 1366 with the short name; two rows at 1366 with the long name |
| V1.2 | **No overlap, no horizontal page overflow**, from 320 to 1920 px, with both names; 1360, 1366 and 1400 included | Pairwise bounding boxes of every bar item; `scrollWidth ≤ clientWidth` |
| V1.3 | **No vertical stack of destinations.** They share one row, or one row of their own | Every destination's top within 1 px of the first's |
| V1.4 | **The destination row scrolls well.** The current destination is wholly in view on load. A focused destination scrolls wholly into view. An edge fades only when more lies beyond it, on either side. No clipped destination stays out of view when focused | At 390 and 320 px: open a late destination, then reload; Tab through every destination; read the fade state at both ends |
| V1.5 | **Targets and text.** Destinations, chip, crumb and utilities are at least 44 px tall (and 44 px wide for icon-only buttons); chrome text is at least 12 px | Measured for each control by name |
| V1.6 | **Full keyboard access**: every destination and utility is reachable by Tab, in visual order, with a visible focus and `aria-current="page"` on the current one | Tab order and focus outline |
| V1.7 | **Stable height.** At a given width and context, the bar is the same height on every destination | Every destination of a project and of the Sample, at 1440, 1366, 820 and 390 |
| V1.8 | **Identity survives at narrow widths.** "Projects" and the device-local marker are visible at 390 and 320 px, and the full project name is in the chip's accessible name and tooltip | Visibility of both, and the chip's name |
| V1.9 | **Three contexts.** Projects (no project); a project; the Sample, whose bar carries its own destinations (Compositions, Playground, Agents) in the same style | Each drawn, with its destinations, at 1440 and 390 |
| V1.10 | **The Sample does not disappear.** It leaves the bar, and its new entry inside Projects ships in the same change. That entry is a section of its own, distinct from the designer's projects and from the read-only examples. It opens the Sample and the Playground | Entry, label and both routes |
| V1.11 | **Sticky only when it does not obscure.** Sticky only while the bar takes at most a fifth of the viewport's height; otherwise static. The root's scroll padding follows the bar's height while sticky, so a focused control is never under it | Position and scroll padding at 1440 × 900, 390 × 844 and 1280 × 400; a control focused after scrolling is wholly below the bar |
| V1.12 | **Accessibility**: axe finds nothing on the bar in the three contexts | axe, scoped to the header |
| V1.13 | **Nothing else changes.** Every destination keeps its route and test id. The default build is unchanged | The existing suites; `check-default-artifact` |

**Decided for V1, from the navigation amendment:**
- the chip truncates at 240 px;
- where the identity row does not fit, the brand word and the utilities' words go, and their accessible names stay;
- "This device" moves from the Compositions-only header slot into the chip, on every destination.

## 5. V2: stage, artboard and hierarchy

| # | Criterion | How it is tested |
|---|---|---|
| V2.1 | **The stage is derived** from the workspace appearance tokens (the shared theme compiler's output), with no literal colour in the new rules. The canvas keeps its own design-system theme: switching the workspace appearance leaves the artboard's pixels unchanged (condition 6) | `composer-appearance.spec.ts` and the condition 6 test green; a rule scan for literal colours |
| V2.2 | **Contrast**: new chrome text on the stage meets 4.5:1 in every workspace appearance, measured on the rendered page against its painted background, as condition 6 was | Contrast of each new text node in the three appearances |
| V2.3 | **The selection label never covers neighbouring content** | The label's box intersects no other element of the artboard, for elements at the top, middle and edge |
| V2.4 | **Move before remove.** A sentence leaves a surface only in the change that ships its new place. Rows 24, 52 and 61 of the [inventory](../d13a-visual/INVENTORY.md) are the named cases (below) | Each moved statement asserted in its new place; each removed one absent |
| V2.5 | **No removal based on a hypothetical dialog.** A sentence whose planned home does not exist stays where it is | Reviewed row by row in the content ledger |
| V2.6 | **No repetition across status, canvas and inspector**: each limit statement appears once per screen | At 390 and at 1440 |
| V2.7 | **Truthful distinctions are kept**: device-local storage, device approval, publication, unsupported input, preview versus execution, and the design-system binding's limits | Each asserted once, in its place |
| V2.8 | **The Checkbox and Switch insert hints are corrected.** Nothing sends their values, so the hints must not say they are "saved with the form" | Insert hints' text |
| V2.9 | **Limit statements stay available on desktop and phone** | At 1440 and 390 |

**The three named rows.**

| Row | Today | V2 |
|---|---|---|
| 24 | "Kept in this browser for this project. The project's Export does not include compositions or their approvals. They are checked and drawn with shadcn/ui as packaged: vocabulary changes made in Catalog or Governance do not apply to them." Shown under every Compositions screen | "Kept in this browser" is already said by the chip's "This device", which V1 ships. The other two clauses have no home that exists today: there is no Export dialog, and Catalog and Governance do not mention compositions. They stay, shortened to those two facts and moved to the list's foot, where they apply. Nothing moves to a dialog that does not exist (V2.5) |
| 52 | "This element shows content only: a person cannot type into it or press it." | Its fact moves into the element's own heading as a kind line ("Content only: a person can't type into it or press it"), which ships in V2. The separate paragraph then goes |
| 61 | "Surfaces this project accepted in Build … Promoting one makes a draft that opens with what you accepted; the surface and the block do not change." | It leaves only if the promotion confirmation says both facts: what the new draft opens with, and that the surface and the block do not change. If the confirmation lacks the second, V2 adds it there first. The From a block section itself does not move (V3.9) |

The full ledger, one row per sentence the increment touches, is kept with the evidence.

## 6. V3: creative toolbar, Layers and Inspector

| # | Criterion | How it is tested |
|---|---|---|
| V3.1 | **One authoritative status** in the toolbar, derived by one function. It keeps every state it replaces: incomplete draft, not checked, checking, passed, refused, changed since the last check, approved on this device, withdrawn, and the Sample's publication standing | A unit test over every state; a browser test of each state's words in the toolbar |
| V3.2 | **One contextual primary action** beside the status, whose label follows the state (Run checks, Approve…, Create draft…, Restore approval…) | Per state |
| V3.3 | **The artboard, Layers and the Inspector come first.** Secondary tools move into a "More" menu, labelled and keyboard operable | The toolbar's first row at 1024 and wider; the menu's keyboard behaviour |
| V3.4 | **The approval ledger before the Approval tab goes.** Each statement and action on today's Approval tab gets a new place and a test. An approved version's standing is readable at rest, without opening a dialog. Protocol-specific approval, withdrawal, restoration and version identity are preserved. Nothing about approval is lost | The ledger's rows, each asserted |
| V3.5 | **An accessible version menu**, a real menu button: arrow keys, Escape, focus return, each version with its status | Keyboard and screen-reader names |
| V3.6 | **Canvas share**: at least 60% of the width at 1280 px with one panel open (D1.1a's measure) | Measured |
| V3.7 | **Artboard top.** Measured on the populated long-name fixture, in the viewport's coordinates: **≤ 190 px at 1440 × 900**, **≤ 250 px at 820 × 1180**, **≤ 300 px at 390 × 844**. The tablet and phone limits take Direction A's own estimates (about 250 and 298 px) as their reference, not Direction B's document-mode figures. Today: 290, 659 and 568 | Measured |
| V3.8 | **Both panels and resizing.** With both panels open where allowed, each resizes within its bounds and the canvas keeps its minimum | Drag and keyboard resizing of each panel; widths after |
| V3.9 | **From a block stays where it is**, and the promotion report's correction (condition 3) holds: heading, summary and Promote in view at 1440 × 900, 1280 × 800 and 390 × 844 | The condition 3 test, unchanged |
| V3.10 | **The D1.1a to D1.3a suites stay green.** Their test ids are kept; any moved control's path is documented | The suites |

## 7. Visual quality

After each increment, the running experimental artifact is inspected at normal viewing size, first impression first.
The assessment covers:
- hierarchy, navigation readability, typography and spacing;
- canvas prominence and panel density;
- control consistency;
- empty and refused states;
- cohesion.

Before-and-after screenshots use the same fixtures, populated shadcn/ui and Astryx compositions, both workspace
appearances, and the responsive states. An axe-clean page or a green suite is not treated as proof of visual quality.

## 8. Direction B: recorded for later, not implemented

The owner's decisions for V4 to V6, recorded so they are not lost.

| Topic | Decision |
|---|---|
| Gallery thumbnails | Real, inert, drawn on demand by the real pipeline. A thumbnail shows what the canvas would show for that version now, or "Not shown" with the reason. Nothing is cached across sessions. No focusable descendants; hidden from assistive technology; the card is named by its text |
| A refused composition's card | An honest unavailable state: "Not shown" and why, never a picture. The prototype's card for the unresolved promotion ([../d13a-visual/prototypes/b-gallery.html](../d13a-visual/prototypes/b-gallery.html)) wrongly draws a sign-in form; it must be corrected before V4 is briefed |
| Switching compositions in document mode | The document's name becomes the sibling switcher: a menu of the project's compositions, each with its status. No new level |
| From a block | Moves inside New composition, as a second way to begin beside a blank one, with the promotion report there. Condition 3's layout holds wherever the report lands |
| The Sample | Keeps its identity: its own section in Projects, its own bar with Playground and Agents |
| Narrow widths | The document keeps the project's identity, and the route to Projects, at narrow widths |
| Sticky document chrome | The same rule as V1.11: at most a fifth of the viewport's height, otherwise static, with scroll padding |
| Surfaces and Flows | **At the V3 checkpoint**, the owner decides whether Surfaces and Flows are destinations or views of Build ([NAVIGATION.md](NAVIGATION.md), section 7). "This is a product decision, not authorization to restructure those destinations now". **Decided at the V3 checkpoint** (amendment, V4.0): they are Build's views, not destinations. A project has three places, Build, Compositions and Design system; V4 reaches Build's views from Build's own toolbar, with no second global row and every route kept; V5 makes Surfaces Build's list, Preview its stage and Flow a stage mode ([../v4/ROADMAP.md](../v4/ROADMAP.md), section 2) |

## 9. Planning corrections

Made in the planning records; nothing is implemented.

- **Portability** ([../d13a/PORTABILITY.md](../d13a/PORTABILITY.md)). The unresolved promotion report is re-derived from
  its source block, not serialized. A future imported report may keep a gate closed, but it can never open one on its
  own.
- **Catalog** ([../d13a/CATALOG.md](../d13a/CATALOG.md)). Do not ship native controls whose look implies that their
  values are collected. Decide input semantics (C5) before A2's controls become interactive, or draw them
  non-interactively until their values are collected.

## 10. Order of work

1. This plan, the navigation amendment and the planning corrections: one documentation commit.
2. V1, with its failing tests first: one commit. Inspect; screenshots.
3. V2, the same.
4. V3, the same.
5. Evidence, ledgers, the owner's review guide and the draft pull request; CI on the exact head; stop at the V3
   checkpoint.
