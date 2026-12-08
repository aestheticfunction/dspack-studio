# The stylesheet's cascade-layer order: a production rendering-fidelity correction

**Status.** Proposed in its own pull request, for targeted independent acceptance before it merges. The V5 checkpoint review ([v5-review/REVIEW.md](../v5-review/REVIEW.md), section 2) accepted the production change as it stands, on four conditions for the comparison helper, L1 to L4, which the owner accepted. They are implemented in test code only (section 9), for targeted acceptance of L1 to L4 before this merges. The owner authorized this correction in the V4.1 and C5 acceptance (decision 2, [v4.1/ACCEPTANCE.md](../v4.1/ACCEPTANCE.md)): "This is a rendering-fidelity correction, not authorization to activate the experimental workspace." It must be integrated before V5's visual baseline is set.

**In one sentence.** Composer's production stylesheet let Astryx's reset outrank every shadcn/ui utility, so shadcn/ui canvases drew without padding, borders, type sizes or button backgrounds; one `@layer` statement, declared before the stylesheets, puts shadcn/ui's utilities last and fixes that without changing anything outside shadcn/ui's canvases.

---

## 1. What changes

| File | Change |
|---|---|
| `apps/composer/app/layers.css` (new) | One statement and its explanation: `@layer properties, theme, reset, astryx-base, utilities;` |
| `apps/composer/app/layout.tsx` | `import "./layers.css";` before the other stylesheet imports, and one comment sentence |
| `e2e/composer-layer-order.spec.ts` (new) | Default build: the order, shadcn/ui's computed style, no change outside shadcn/ui's canvases, the `@supports` fallback path |
| `e2e/composer-layer-order-workspace.spec.ts` (new) | Experimental build: the same order, Astryx and the chrome unchanged, the prefixed package unchanged |
| `e2e/web-layer-order.spec.ts` (new) | apps/web, checked separately: its own order, shadcn/ui's computed style there, and a negative control |
| `e2e/support/layer-order.ts` (new) | The shared reading of the order and the before-and-after comparison |
| `playwright.composer-smoke.config.ts`, `playwright.composer-experimental.config.ts` | The two Composer specs added to their projects (apps/web's config picks up every non-Composer spec by pattern) |
| `packages/shadcn-form-renderers/src/styles.css` | Its comment only: it described the old order as the reason its utilities are unlayered. They stay unlayered (guard 6); the compiled sheet is byte-identical |

The statement is not behind the experimental flag. It is an approved production correction, so the default artifact changes, and only as section 6 shows: the 58-byte statement at the head of one stylesheet, otherwise byte for byte the same.

## 2. Why: the layers the stylesheet really has

The review of C5 established the facts (B1, [v41-c5-review/REVIEW.md](../v41-c5-review/REVIEW.md); C5's record corrected, [c5/C5-RECORD.md](../c5/C5-RECORD.md) section 9).

| Sheet | Layers it declares |
|---|---|
| shadcn/ui's compiled sheet (`@dspack-studio/shadcn-renderers/styles.css`, Tailwind v4.3.2) | `properties` (Tailwind's fallback values for browsers without `@property`, inside an `@supports` rule), `theme`, `utilities` |
| `@astryxdesign/core/reset.css` | `reset` |
| `@astryxdesign/core/astryx.css` | `astryx-base` |
| Composer's `globals.css` | none: unlayered, so it outranks every layer |

Composer imports no Astryx theme sheet, so there is no `astryx-theme` layer here (apps/web has one).

A layer's precedence is the order of its first declaration across the document. Composer's layout imports shadcn/ui's sheet first, so the built order was:

```
properties < theme < utilities < reset < astryx-base
```

`reset` came after `utilities` and won: `:where(*){border:0 solid}`, a transparent button background, inherited type, and no padding on form controls overrode every shadcn/ui utility on a shadcn/ui canvas. A shadcn/ui text field drew with 0 padding and no border; a button with no background, 16 px type and normal weight; a card with no border.

## 3. The statement, and why this order

```css
@layer properties, theme, reset, astryx-base, utilities;
```

- **Only `utilities` moves.** `reset` and `astryx-base` keep their order relative to each other and to `properties` and `theme`; `utilities` goes last.
- **`properties` stays first, below `utilities`.** Its `@supports` block, which only browsers without `@property` match, sets every element's `--tw-*` values with a `*` rule. If it came after `utilities`, it would reset what the utilities set (guard 5). The statement first proposed in C5's record named three layers that do not exist (`astryx`, `base`, `components`) and is not used.
- **Unlayered sheets are unaffected.** Composer's chrome (`globals.css`) and the experimental package's `sf:` utilities are unlayered and outrank every layer, before and after.
- **Declared once, first.** `layers.css` is imported before every other sheet, so its statement is the first declaration of each name whatever order the sheets below are imported in. The test reads the order from the document, not from the source.

## 4. The six guards

Every result below is from Chromium (Playwright's build); section 7 says what that leaves unverified.

### Guard 1. Computed style, not only paint

`e2e/composer-layer-order.spec.ts`, on `ex.delete-project-confirmation` in Preview (default build), reads what shadcn/ui's classes ask for:

| Part | Property | Before | After (shadcn/ui's value) |
|---|---|---|---|
| Text field, size md | padding | 0 | 4 px 12 px |
| | font size / line height | 16 / 24 px | 14 / 20 px |
| | border width | 0 | 1 px (solid) |
| | height | 36 px | 36 px |
| Button, default | padding | 0 | 8 px 16 px |
| | font size / line height / weight | 16 / 24 px / 400 | 14 / 20 px / 500 |
| | background, colour | transparent, the canvas's text colour | the theme's `--primary`, `--primary-foreground`, resolved on the canvas |
| Card | border width | 0 | 1 px (solid) |
| | padding | 24 px | 24 px (the reset does not set a `div`'s padding) |
| Card heading (h3) | font size / line height / weight | 16 / 24.9 px / 400 | 18 / 28 px / 600 |

Both columns are measured, in the two builds side by side ([evidence/11-guard1-values.txt](evidence/11-guard1-values.txt)).

Failing first: on the build before the correction the spec's order, computed-value and sensitivity tests fail (3 of 4 then; [evidence/1-layer-order-spec-before.txt](evidence/1-layer-order-spec-before.txt)); after it, all 5 pass ([evidence/2-layer-order-spec-after.txt](evidence/2-layer-order-spec-after.txt)). The workspace spec likewise: 3 fail before, 4 pass after ([evidence/3-workspace-spec-before.txt](evidence/3-workspace-spec-before.txt), [evidence/4-workspace-spec-after.txt](evidence/4-workspace-spec-after.txt)).

### Guard 2. Fixed-height canvases, starting-point pictures and gallery thumbnails, re-measured

Both builds were served side by side and measured at 1440 and 390 px ([evidence/5-guard2-remeasure.txt](evidence/5-guard2-remeasure.txt); the script is [evidence/measure.cjs](evidence/measure.cjs)). For a fixed-size picture: its box, the height of the surface drawn in it, the share of that height it shows, and how many controls it shows whole. For a canvas drawn at its own size: its size, and whether anything in it is cut off by a box with hidden overflow.

| What | Result |
|---|---|
| **Starting-point pictures** (Build, a new shadcn/ui project; 9 pictures, 250 × 150 px at 1440, 348 × 150 at 390) | Every box unchanged. Surfaces draw up to 18 px taller (delete-project 246 → 264 px at 1440), so a picture that already showed the top of its surface shows a little less of it: delete-project 61% → 57%, and one whole control instead of two at 1440 (two at 390). No picture overflows sideways. The pictures are cropped to the top by design; nothing new is cut off at the side |
| **Gallery thumbnails** (Compositions, three new compositions; 267 × 176 at 1440, 356 × 156 at 390) | Boxes unchanged; content 39 → 42 px tall, shown whole |
| **The Sample's pictures on Projects** (Astryx; fixed 250 px frames) | Identical, to the tenth of a pixel |
| **Preview canvases** (default build, 11 drawable shadcn/ui reference surfaces) | Width unchanged; height up to +35 px (delete-account 283 → 318 px). Nothing clipped at either width |
| **Build's result canvas** (default and experimental) | 605 → 650 px tall at 1440 (default); nothing clipped |
| **The composition artboard and the design system's examples** (experimental, 17 surfaces and probes) | Up to +81 px tall (customer context sheet at 390), widths within 4 px except one (below). Nothing clipped |

**One surface no longer fits a phone's width.** At 390 px, `ex.delete-project-confirmation`'s dialog buttons ("Keep project", "Delete project and all data") now have shadcn/ui's padding and do not wrap (`whitespace-nowrap` is shadcn/ui's own), so the row is 417 px wide. Before, the buttons had no padding and "Keep project" wrapped onto two lines. Section 5, F1, has the measurements, which part of this already happened before the correction, and the recommendation.

### Guard 3. Astryx and the application's chrome do not change

The comparison declares the previous order first in the running page, snapshots every element's computed style (custom properties aside), removes it, and lists every element that differs, with where it is: inside a shadcn/ui canvas, inside an Astryx canvas, or the chrome. Section 9 describes how each comparison now proves that the order took effect and was undone.

- **Projects** (default and experimental), **an Astryx surface in Preview** (`ex.signup-basic`), **the Sample's Astryx composition** and **its gallery**: no element differs.
- **On a shadcn/ui page** (Preview, Build's starting points, the design system's examples): only shadcn/ui's canvases differ. Outside them, the only differences follow the canvas's content: a container's size, and the used position of what sits below it. Nothing about Astryx or the chrome is restyled.

### Guard 4. apps/web, checked separately

apps/web does not import `layers.css`; nothing in it changes. It was checked anyway, in its own built static export ([evidence/8-apps-web.txt](evidence/8-apps-web.txt), `e2e/web-layer-order.spec.ts`):

- Its order is already `reset < astryx-base < astryx-theme < properties < theme < utilities`: its layout imports Astryx's sheets, and shadcn/ui's sheet comes later, from `app/design-system.tsx`. shadcn/ui's utilities already outrank the reset there.
- On the studio's shadcn/ui canvas (project deletion, replayed to the end), an outline button draws as shadcn/ui specifies: 8 px 16 px padding, 14 / 20 px, weight 500, a 1 px border, 36 px tall.
- Composer's corrected statement, declared first there, changes none of the canvas's 29 elements. The negative control: Composer's previous order does change it (padding and border to 0).

### Guard 5. The older-browser `@supports` fallback path

Only Chromium is available here, and Chromium does not take the fallback path. The test emulates it: it moves the rules of each `@supports` block inside the `properties` layer out into the layer itself, so they apply unconditionally, in their layer, and checks that Chromium did not match the condition (otherwise the emulation adds nothing).

- With the corrected order, shadcn/ui's canvas does not change when the fallback values apply.
- The negative control moves only `properties` above `utilities`, as the first proposal did: the fallback values then override what the utilities set, and the canvas changes.

This is an emulation. Older Safari and Firefox were not run (section 7).

### Guard 6. The experimental package's unlayered utilities stay outside this correction

`@dspack-studio/shadcn-form-renderers` (experimental only) compiles its own sheet with `sf:`-prefixed, unlayered utilities. They are left as they are: on the design system's examples (`ex.notification-preferences`, whose three switches are this package's), the comparison finds changes on shadcn/ui's layered utilities and none on any `sf:` element. Its stylesheet's comment, which gave the old order as the reason for leaving its utilities unlayered, now says that they stay unlayered until the renderer consolidation decides whether the two packages share one sheet. The compiled sheet is byte-identical.

## 5. What the correction makes visible

Neither finding is caused by the layer order. Both were hidden while every shadcn/ui button drew as unpadded text, and both will show in production once this merges. They are reported here so that the acceptance can weigh them; neither is fixed in this pull request.

### F1. A shadcn/ui canvas can make the page scroll sideways on a phone

At 390 px, measuring the page's own scroll width:

| Where | Surface | Before | After |
|---|---|---|---|
| Preview (production) | delete-project confirmation | 395 px (5 px too wide) | 436 px |
| | order detail summary | fits | 394 px |
| | expense report form | 451 px | 451 px |
| Build result (experimental) | delete-project confirmation | 391 px | 432 px |
| Design system's examples (experimental) | delete-project confirmation | fits | 433 px |

The page already scrolled sideways on two of the eleven surfaces in production before the correction. After it, three do, and delete-project by 46 px instead of 5. The cause is the canvas, not the order: a canvas frame does not contain content wider than itself at narrow widths, and a row of buttons that shadcn/ui will not wrap is now as wide as shadcn/ui draws it.

**Recommendation.** A separate, small production correction for the owner's decision: at narrow widths a canvas scrolls inside its own frame, so the page never does. That is a chrome change outside this pull request's authorization. In the workspace, V5's artboard (fit, zoom to a step, independent scaling) must meet the same rule; V5.0 carries it into V5's acceptance criteria: at phone width no artboard makes the page scroll sideways.

### F2. Button emphasis is lost between the reference and the canvas

Composer's catalog has four button variants (`primary`, `secondary`, `ghost`, `destructive`). The emitted surfaces map shadcn/ui's `outline` and `secondary` buttons to `default`, which the renderer draws as the primary button, and the AlertDialog renderer always draws its trigger as an outline button. The audit of all fourteen reference surfaces is in [evidence/6-button-variants.txt](evidence/6-button-variants.txt). For example:

| Surface | Button | Reference | Drawn after the correction |
|---|---|---|---|
| Delete project confirmation | Cancel | outline | primary (dark) |
| | Delete project (the dialog's trigger) | destructive | outline |
| Expense report form | Save draft | outline | primary |
| | Submit for approval | default | primary |
| Order detail summary | Download invoice | outline | primary |
| | Start a return | secondary | primary |

On the delete-project confirmation, "Cancel" now has the primary emphasis and "Delete project" the quiet one: the reverse of the reference. Before the correction neither had any.

**Where it belongs.** The emitted variant comes from the emitter's projection of the reference onto the catalog (outside this repository's renderers); the trigger's style from `AlertDialogRender`. Both are renderer and emission fidelity, for the C5c note and the renderer consolidation (the review's B3 and B4 already go there), not for the layer order. The owner may prefer to correct the emphasis before or with this merge; this record does not presume.

## 6. The default artifact

Built before and after with `pnpm --filter composer build` ([evidence/7-default-artifact-diff.txt](evidence/7-default-artifact-diff.txt)):

- **The stylesheet.** `2d3dddfaf8232363.css` becomes `343127325d7dd169.css`: the statement, a blank line, then the previous file byte for byte (58 bytes added). The other two stylesheets are unchanged.
- **The layout chunk** gains one empty CSS module, so its name, its module ids and the webpack runtime's name change, as do the build id and the three HTML and text files that name them.
- **The default-artifact check** passes: 30 files clean of 98 markers. No experimental code reaches it.
- **The accessibility tree and markup** of every shadcn/ui reference surface in Preview are identical before and after, 11 of 11 ([evidence/10-accessibility-tree.txt](evidence/10-accessibility-tree.txt)). The correction is CSS only.

**The base, and the full suites.** The measurements above were taken on C5's head, `9042e0f`. This branch sits on `main` at `90bb018`, the merge of C5 (#172), whose code is the same: between `9042e0f` and `90bb018` only files under `docs/` differ. Rebuilt from this branch, the default artifact equals the measured one once the build id, chunk names and render key are normalized; the experimental artifact differs only in a build timestamp in its demonstration data, and in the two lazy chunks and the webpack runtime that follow from it. On those rebuilt artifacts, locally in Chromium:

| Suite | Result |
|---|---|
| The three focused specs | Default 5 passed; workspace 4 passed; apps/web 3 passed |
| The default build's browser suites (`playwright.composer-smoke.config.ts`: the smoke, surfaces, flows, governance, P2b default and this spec) | 55 passed |
| The experimental browser suite, both projects (A2UI 0.9.1 and 1.0) | 525 passed, 3 skipped (the suite's own): `main`'s 513, C5's 8 and this correction's 4 |
| The form package's unit tests | 37 passed (its stylesheet's comment changed; its compiled sheet did not) |

## 7. What was not verified

- **One browser engine.** Every result is from Chromium. WebKit (Safari) and Gecko (Firefox) were not run, so their behaviour is inferred from the specification, not observed. Cascade layers are supported in Safari 15.4 and Firefox 97 and later.
- **The fallback path is emulated.** No browser without `@property` (Safari before 16.4, Firefox before 128) was run. The emulation applies the fallback rules in their layer and checks the result; it does not reproduce such a browser's whole cascade.
- **No screen reader.** The accessibility tree is unchanged (section 6), so no change in what a screen reader is given is expected; it was not checked with one. The owner's two-screen-reader evaluation (B5) remains before any default-build activation and the design-tool pilot.
- **Phone width is a viewport, not a device.** 390 px in Chromium; no device, zoom level or text size was tested.
- **apps/web** was checked in a local static export, not in production.
- **Production** is checked after the merge only, as for every merge: main's CI, the automatic deployment, `HOSTED_AI` off, the authority's absence, and the default artifact's markers.

## 8. Evidence

Sections 1 to 7 and their evidence (1 to 11) are as reviewed at `5b74274`. Section 9's evidence is 12 to 17.

| File | What |
|---|---|
| [evidence/1-layer-order-spec-before.txt](evidence/1-layer-order-spec-before.txt) | Default spec on the build before the correction: fails |
| [evidence/2-layer-order-spec-after.txt](evidence/2-layer-order-spec-after.txt) | Default spec after: 5 passed |
| [evidence/3-workspace-spec-before.txt](evidence/3-workspace-spec-before.txt) | Workspace spec before: 3 failed, 1 passed |
| [evidence/4-workspace-spec-after.txt](evidence/4-workspace-spec-after.txt) | Workspace spec after: 4 passed |
| [evidence/5-guard2-remeasure.txt](evidence/5-guard2-remeasure.txt) | Guard 2's measurements, both builds, both widths |
| [evidence/6-button-variants.txt](evidence/6-button-variants.txt) | F2's audit |
| [evidence/7-default-artifact-diff.txt](evidence/7-default-artifact-diff.txt) | The default artifact before and after |
| [evidence/8-apps-web.txt](evidence/8-apps-web.txt) | Guard 4's probe |
| [evidence/9-web-layer-order-spec.txt](evidence/9-web-layer-order-spec.txt) | apps/web spec: 3 passed |
| [evidence/10-accessibility-tree.txt](evidence/10-accessibility-tree.txt) | Accessibility tree and markup, 11 of 11 identical |
| [evidence/11-guard1-values.txt](evidence/11-guard1-values.txt) | Guard 1's values, before and after, read from both builds |
| [evidence/12-helper-controls-before.txt](evidence/12-helper-controls-before.txt) | The L1 to L4 controls against the previous helper: 7 of 7 fail |
| [evidence/13-helper-page-change-before.txt](evidence/13-helper-page-change-before.txt) | The page-change control against the previous helper: fails |
| [evidence/14-helper-mutations.txt](evidence/14-helper-mutations.txt) | Seven mutations of the hardened helper, each caught ([evidence/mutate.py](evidence/mutate.py)) |
| [evidence/15-workspace-page-change.txt](evidence/15-workspace-page-change.txt) | What the page-change check found on Projects, before the spec waited for the showcase |
| [evidence/16-workspace-spec-repeats.txt](evidence/16-workspace-spec-repeats.txt) | Workspace spec, hardened: 24 passed (6 repeats) |
| [evidence/17-default-spec-repeats.txt](evidence/17-default-spec-repeats.txt) | Default spec, hardened, with the controls: 39 passed (3 repeats) |
| `evidence/*.cjs` | The measurement and probe scripts (run against local builds; not part of any suite) |
| `screens/before/`, `screens/after/` | Fourteen pairs, named the same in both folders: Preview at 1440 and 390, Build's canvas, the starting points, the gallery, the design system's examples, and F1 at 390 |

## 9. The comparison helper, hardened (L1 to L4)

The review found that Guard 3's comparison held in Composer by accident ([v5-review/REVIEW.md](../v5-review/REVIEW.md), section 2.2). Chromium does not restyle existing elements when a sheet holding only `@layer` statements is inserted or removed. It does when something else invalidates them, and Tailwind's `@property` rules happen to. On a page without them, the comparison would have reported "nothing changed" without comparing anything, and nothing would have said so. The owner accepted the review's four conditions. They change `e2e/support/layer-order.ts` and the two specs that use it, and nothing else: no production code, stylesheet or artifact.

| | Condition | What the helper does now |
|---|---|---|
| **L1** | The inserted sheet carries `* {}` | The sheet is `@layer <order>;` and an empty `* {}`. Inserting and removing it restyles every element, with or without `@property` |
| **L2** | A canary on every call | Before reading, the helper draws one element outside the page's body, styled by one rule in each of two layers. It chooses the first two of the page's layers that the emulated order swaps: `utilities` and `reset` for the previous order. It reads which rule wins under the shipped order, the emulated order and the shipped order again, and throws "did not take effect" or "not restored" unless each read is what that order gives. When the emulated order swaps nothing, all three reads must be the shipped winner |
| **L3** | The unsettled filter, reported and constrained | A property counts only when the emulated read differs and the two shipped reads agree. Every value that differs between the two shipped reads is returned in `unsettled`, with its three reads and the properties it would otherwise have counted (`excluded`). The helper throws "moved on its own" unless the element matches a selector the caller passes in `opts.moving`, and only its size or position moved (`SIZE_ONLY`, `POSITION_ONLY`) |
| **L4** | Positive and negative controls | Eight tests on a page of their own: the five layers declared as Composer declares them, no `@property` rule, and the canary. An element takes its padding from whichever of `reset` and `utilities` comes last and, in some tests, grows taller on every frame. Its padding is still counted while its height is reported and excluded. Emulating the shipped order counts nothing. The comparison fails, saying why, when its order is undone at once, when the shipped order is put back by the page, when an unnamed element moves, when a named element's colour moves, and when the page adds elements while it is read |

**The page-change check, beyond L1 to L4.** The previous helper read the page's elements afresh for each snapshot and compared them by position, so an element added between reads would have misaligned the comparison silently. The three reads now cover one fixed list. The helper throws, naming what was added or removed, if that list changed while it was read. On its first runs this check found a real case ([evidence/15-workspace-page-change.txt](evidence/15-workspace-page-change.txt)). Projects' picture of the Sample (`figure#projects-showcase`) mounts after the application bar reports settled, so in 3 of 11 runs the Projects comparison started before the picture existed (the evidence holds the two batches that failed; a third, of 4, passed). The workspace spec now waits for the picture's three Astryx screens to be drawn, so they are compared too: none changes.

**The real pages.** Every comparison on a real page now asserts the canary's reads (`utilities`, `reset`, `utilities`) and an empty `unsettled`. They are: Projects and an Astryx surface in Preview in the default build; Projects with its picture, the Sample's composition, its gallery, Build's starting points and the design system's examples in the experimental build. The shadcn/ui page in Preview adds the review's negative control: the shipped order, emulated, changes nothing. The `@supports` control's own inserted sheet carries `* {}` as well.

**Failing first, and mutations.** The eight controls were committed first and failed against the previous helper: 7 of 7 L1 to L4 controls, and the page-change control ([evidence/12](evidence/12-helper-controls-before.txt), [evidence/13](evidence/13-helper-page-change-before.txt)). Then each safeguard was disabled in turn and the controls run ([evidence/14](evidence/14-helper-mutations.txt)):

| Mutation | Caught by |
|---|---|
| M1: no `* {}` | Six controls, each failing with "did not take effect": without it the order never reaches this page |
| M2: the emulated read unchecked | The order-never-takes-effect control |
| M3: the restored read unchecked | The order-not-restored control |
| M4: unsettled values counted | The self-moving positive control and the shipped-order negative control |
| M5: unnamed moving elements allowed | The moving-element control |
| M6: any property of a named element allowed | The moving-element control, on its colour case |
| M7: page changes unchecked | The page-change control |

**Results.** The default spec, 13 tests (Guards 1, 3 and 5 and the eight controls): 39 passed over 3 repeats ([evidence/17](evidence/17-default-spec-repeats.txt)). The workspace spec, 4 tests: 24 passed over 6 repeats ([evidence/16](evidence/16-workspace-spec-repeats.txt)). Both ran on local builds of this branch.

**What this does not cover.** The helper compares elements, not their `::before` and `::after` boxes, as before. The canary proves that the order reached one element outside the body, drawn and restyled with the rest; it does not read every element twice. `opts.moving` is not used by any real-page spec today. When V5 takes this helper in place of its own change (`535bc90`), its workspace spec must wait for the examples list that was still loading in its CI run on `184bef8`. It may name that list as moving only if nothing but its size moves; elements added while it is read fail the comparison either way.
