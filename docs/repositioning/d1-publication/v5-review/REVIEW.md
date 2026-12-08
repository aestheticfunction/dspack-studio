# Independent acceptance review: the stylesheet correction (#173), D4 (#174), V5 (#175) and the C5c planning note

**Reviewed, each at its exact head:**

| | Head | CI run | Branch |
|---|---|---|---|
| #173, stylesheet layer order | `5b74274193c1b446139da06ac91b0313cb401c4a` | 47944211907 | `claude/vibrant-shannon-v2fuf0` |
| #174, D4, the step's sentence | `4a0f2f1b5c047b1b3a012ef9d34c027b8f760080` | 47950343679 | `claude/step-description` |
| #175, V5 | `0f7dbdc0df06d43af0b060903a3584fe33e0d06a` | 47985878048 | `claude/v5-build` |
| C5c planning note | `ee772f4` | — | `claude/c5c-note`, `docs/repositioning/d1-publication/c5c/C5C.md` |

All three pull requests are drafts on `main` at `90bb018`. In each CI run `test` and `protocol-p0` passed and
`production-hosted-ai-off` was skipped, as it is on pull requests.

**This review changed no implementation code, merged nothing, deployed nothing, activated nothing, implemented neither
C5c nor the conversion, and did not begin V6.** It adds this page, its screenshots and its evidence, and nothing else.
No external human evaluation was run; that stays deferred to the authorized pilots.

## 1. Verdicts

| | Verdict | Merge blockers | Conditions before merge | Carried forward |
|---|---|---|---|---|
| **#173, stylesheet correction** | **Accept with conditions.** The production change is correct and bounded | None in the production change | L1 to L4: harden the comparison helper (test code only), in this pull request | F1 as the next small production correction; F2 with the rendering-fidelity correction |
| **#174, D4** | **Accept.** | None | None | Three stated older-version loss paths (section 3.4) |
| **#175, V5** | **Accept with conditions, as an experimental increment. Final visual acceptance is withheld** until the dialog correction lands | B1: it must not merge before #173 and #174 | V1 to V4 (section 4.9) | The dialog renderer correction; the shared thumbnail; the conversion; section 6 |
| **C5c note** | **Not yet acceptable as the architectural plan.** D1 to D8 are sound in direction. Four points must be settled in the note first (section 5.1) | — | — | — |

**Integration order** (section 7): #173 with its helper hardening, then #174, then #175 brought up to `main`, with its
conditions closed. The dialog correction and F1 are separate small production pull requests. V6 follows, then C5c.

**The primary product question.** Inside a journey, yes: Overview, Storyboard, Screen, the Inspector and Walk through
read as one professional tool. As a whole, not yet. Four things hold it back, in this order: two navigation systems
on screen at once, artboards that do not draw what the design system draws, a V4 results page inside the new frame, and
no path from a screen to a composition. Section 4.2 gives the assessment.

## 2. #173: the stylesheet layer-order correction

### 2.1 What was checked, and how

Built independently at `5b74274` (default, experimental and `apps/web`) and at `main` (the "before"), served side by
side, and compared in Chromium 158. The six guards from the previous review:

| Guard | Result | How I checked |
|---|---|---|
| **The actual layer order** | **Met.** The default stylesheet `343127325d7dd169.css` is 25,763 bytes: the statement `@layer properties, theme, reset, astryx-base, utilities;` and a blank line, then `main`'s 25,705 bytes. On `main` the first-declaration order was properties, theme, utilities, reset | Read the built files. Then a canary: one rule in `utilities` and one in `reset` on a probe element. Under the shipped order it reads the `utilities` value; under the previous order, the `reset` value; then the first again, on every page tested |
| **shadcn/ui rendering restored** | **Met.** On the delete-project surface a default button goes from no padding, no background and the canvas's text colour to 16 px side padding, the theme's primary background and its foreground colour; the outline buttons gain their 1 px border | Computed styles read on both builds ([evidence/scripts/f1f2.cjs](evidence/scripts/f1f2.cjs)); [before](screens/layer-order/main-1440-delete-project.jpg), [after](screens/layer-order/173-1440-delete-project.jpg) |
| **Astryx and Composer's chrome isolated** | **Met.** Emulating the previous order changes nothing on Projects (105 elements) or an Astryx Preview (129). On a shadcn/ui Preview it changes 25 shadcn/ui elements and 5 chrome containers, the containers in size only, because their content grew | My own instrumented comparison ([evidence/scripts/lo03.cjs](evidence/scripts/lo03.cjs)), independent of the pull request's helper |
| **Fixed-height canvases and thumbnails** | **Met**, as the record states: boxes unchanged, content up to a few tens of pixels taller, nothing newly clipped at the side | The record's re-measurement read; spot-checked through the chrome containers' size-only changes and V5's thumbnails, which are built on this order |
| **`apps/web`** | **Unchanged.** Of 35 files, 30 are byte-identical, 2 are identical under a new name, and 3 HTML and text files differ at identical sizes (build ids) | File-by-file comparison of both builds ([evidence/scripts/artdiff.py](evidence/scripts/artdiff.py)) |
| **Older-browser fallback** | **Accepted as emulated evidence, with its limits.** The emulation and its negative control are sound for what they claim. No WebKit or Gecko engine was run, by the pull request or by me (only Chromium is installed here) | Read the spec and the record's section 7 |

**The default artifact, `main` to #173:** 22 files identical by path, 2 identical under a new name, 3 HTML and text
files different at identical sizes, the stylesheet 58 bytes longer, the layout chunk 1,287 to 1,345 bytes, the webpack
runtime renamed at the same size. That is exactly what the record states.

### 2.2 The Chromium finding, and the comparison helper

V5's record says a dynamically inserted stylesheet holding only `@layer` statements may not restyle the page. I
reproduced it on bare pages ([lo01.cjs](evidence/scripts/lo01.cjs), [lo02.cjs](evidence/scripts/lo02.cjs)):

- **The order does change.** An element created after the insertion is styled with the new order.
- **Existing elements are not restyled**, unless something else invalidates them.
- **What invalidates them:** any `@property` rule anywhere in the document (Tailwind v4's sheet has many), or a
  universal rule in the inserted sheet: `* {}` and `* { --probe: 1 }` both work. An unrelated selector, `@font-face`,
  `@keyframes` and `@supports` do not.
- **Removal behaves the same way.**

**So the helper's results in Composer are valid today**, by way of Tailwind's `@property` rules, not by design. On
every Composer page I tested, the canary read shipped, previous, shipped, and the results were identical with a
layer-only sheet and with `* {}` added (Build's first visit: 234 shadcn/ui elements on #173, 195 on V5, the figure V5
reports). My earlier review's own injection experiment rested on the same accident; the canary now shows it was not
hollow.

**The proposed empty `* {}` rule is correct, and is needed before acceptance.** Without it, the helper is a silent
no-op on any page without an `@property` rule, and nothing would say so.

### 2.3 V5's change to the helper: excluding unsettled values

`535bc90` (in #175) reads the shipped order a second time after the emulation, and counts a property only if the
emulated value differs **and** the two shipped reads agree.

**For a deterministic cascade regression it conceals nothing.** A real change reads A, B, A, and is counted. On every
page I measured, the filter dropped no property at all (0 of 2,149 pairs on #173's Build, 0 of 1,967 on V5's).

**It can conceal two things, and neither is guarded:**

1. **A failed restore.** If removing the inserted sheet does not restyle (the very behaviour in section 2.2), the third
   read equals the emulated one. Every genuine change is then read as "unsettled" and dropped, and the comparison
   passes with nothing counted. The filter turns the helper's worst failure from a loud one into a silent one.
2. **A value that moves on its own and is also changed by the cascade**, such as the padding of an element that is
   animating. It is dropped whole.

V5's new test (an element that grows each frame) shows the filter removes the false positive. It does not show that
the filter keeps true positives, and it runs on a bare `setContent` page, where the emulation is the no-op described
above.

### 2.4 Conditions for #173 (test code only)

| # | Condition |
|---|---|
| **L1** | The inserted sheet carries `* {}` with the `@layer` statement, so the emulation does not rest on the page's other rules |
| **L2** | **A canary on every call.** A probe element with one rule in `utilities` and one in `reset`: the helper fails unless it reads shipped, then emulated, then shipped. This proves each comparison took effect and was undone |
| **L3** | **The unsettled filter moves here from #175, and reports what it drops.** The helper returns the dropped entries, and the specs assert the list is empty on settled pages, or holds only size and position properties of named, known-moving elements |
| **L4** | **Controls.** Positive: on a page with layered rules, an element with a self-moving height **and** a genuine cascade change (for instance padding from `utilities`) is still counted for the padding. Negative: emulating the shipped order itself counts nothing. The self-moving test runs on a page with the canary, not a bare one |

The helper then has one home, #173; #175 drops its two helper commits (`884538b`, `535bc90`) when it takes `main`.

### 2.5 F1 and F2

Both are real, neither is caused by the layer order, and both become visible in production when #173 is deployed.

**F1, sideways scroll at phone width.** Measured at 390 px on both default builds:

| Surface in Preview | `main` | #173 |
|---|---|---|
| Delete-project confirmation | 5 px too wide | **46 px** ([after](screens/layer-order/173-390-delete-project.jpg)) |
| Order detail summary | fits | 4 px |
| Expense report form | 61 px | 61 px |
| Invite teammates dialog | fits | fits |

- **Classification: a production correction, small and separate.** A canvas should scroll inside its own frame at
  narrow widths. The worst case (61 px) is already in production and is not changed by #173.
- **Not required before #173 is accepted.** #173 replaces unstyled controls with correct ones on every surface; holding
  it for a defect that predates it would keep the larger defect in production.
- **Required before the first production deployment after #173**, or directly after it, as its own pull request with
  its own default-artifact statement.
- **V5 already meets the rule.** At 390 px its canvas scrolls inside its frame (356 px wide, 405 px of content on the
  delete-project screen), and the page's scroll width equals the viewport's in every mode.

**F2, button emphasis.** Confirmed on #173: "Cancel" is drawn as the primary button; "Delete project", the
destructive trigger, as an outline button; "Delete project and all data" as a plain primary; "Save draft" and "Submit
for approval" both as primary.

- **Classification: later renderer and emission work**, not a correction to #173. It has two causes: the emitter's
  projection of shadcn/ui's variants onto the catalog's four, and `AlertDialogRender`'s fixed trigger style.
- **Not required before #173.** Before the correction no button had any emphasis.
- **It does weigh on V5's visual acceptance and on Pilot A.** On a designer's artboard every button is the same
  black bar ([a Build result](screens/interaction/11-result-not-kept.jpg)). It belongs with the dialog correction, in
  one rendering-fidelity pull request, before Pilot A. The C5c note does not place it (section 5.3, point 6).

## 3. #174: D4, the step's sentence

### 3.1 Verification

| Asked | Result | How |
|---|---|---|
| **Parser parity** | **Met.** | The pull request's shared fixtures pass both parsers. My own differential test ran 213 generated cases through the browser's `parseFlow` and `flowSchema`: they agreed on acceptance in all 213 and on values in all 51 accepted. The only differences were key order in 3 (the browser parser writes a flow's `description` after `steps`), which predates D4 and has no effect |
| **Agent save and reload** | **Met**, by the agent's unit tests at this head (`project.test.ts`, "flows in the manifest": 5 passed). I did not run a live agent |
| **Legacy editor round trip** | **Met.** In the built default artifact, rename, move, a change to what moves a step on, remove and add each kept every step's sentence, including an empty string and a waiting step; `terminal` and `on` were kept; nothing was rewritten on load | Browser, on the D4 and V5 default builds ([d401.cjs](evidence/scripts/d401.cjs)) |
| **Project-file compatibility** | **Met**, by `project-portability.test.ts` and `flows.test.ts` (52 passed) |
| **Seeding from the outline** | **Met.** In V5's experimental build an outlined journey's steps took their goal as the sentence; a blank goal left the field absent; a 300-character goal was cut to 240 | Browser ([x06.cjs](evidence/scripts/x06.cjs)) |
| **Existing flows and unknown keys** | **Met.** Flows without the field load unchanged; an unknown key is dropped; a wrong type refuses the whole flow, in both parsers |

Unit tests at `4a0f2f1`: composer-core `flows.test.ts` 17 passed; the app's two suites 52 passed.

### 3.2 The default-artifact change is accurate and bounded

`main` to D4, file by file: one script chunk changes, 681,449 to 681,682 bytes (+233), and with it the webpack
runtime's name and three HTML and text files. The chunk's difference is exactly four insertions: the schema field, the
browser parser's check, and two carry-throughs in the legacy editor. The fixtures are not in the artifact.

### 3.3 V5 adds nothing to production beyond #173 and D4

The default artifact built from V5's head differs from #173's only by that same chunk, with an identical hash, and the
runtime. V5 edits three files the default build compiles (`build-view.tsx` by 203 lines, `state.tsx`,
`preview-view.tsx`); every edit is folded away by the build flag.

### 3.4 Older versions, and what can still be lost

All three are stated in the pull request, and all three lose only the new sentence, never an existing field:

- **An older tab or build that saves a journey.** Confirmed: on `main`'s default build, any legacy-editor save drops
  every step's sentence. Loading alone does not.
- **An older local agent** writing the manifest drops it, as it drops any unknown key.
- **An export opened by an older build** imports without it.

**Recommendation, nonblocking:** say this in the release note for the deployment that carries D4. No migration is
needed. The default Build's outline still writes no sentence, as stated; only the experimental Build seeds it.

## 4. #175: V5

### 4.1 How it was exercised

- **Built from the exact head**: experimental, default and local artifacts.
- **A first impression before any implementation screenshot.** I walked a new project by hand at 1440 px
  ([screens/first-run/](screens/first-run)) before opening V5's own pictures.
- **My own fixture**, not V5's: a shadcn/ui project with ten kept screens and journeys of 3, 9, 12 and 20 steps, a
  journey with a waiting, a removed and a refused step, an outlined journey, two journeys with one name and a legacy
  journey; and an Astryx project with 12 and 20 steps ([seed.cjs](evidence/scripts/seed.cjs)).
- **Every mode at four widths**: 1440 × 900, 1024 × 768, 820 × 1180 and 390 × 844
  ([screens/journeys/](screens/journeys), 88 pictures; [grid-1.txt](evidence/grid-1.txt),
  [grid-2.txt](evidence/grid-2.txt)).
- **Both appearances**: the default dark one and Neutral light ([screens/appearance/](screens/appearance)).
- **The local connected workspace**: V5's local artifact served by the local runner on loopback, with its synthetic
  data ([screens/local/](screens/local)).
- **No paid inference.** Results came from example replays and, for Keep, the blocks beta, as V5's own tests do.

### 4.2 Product assessment: is this a professional creative environment for complete agent experiences?

**What works, and reads as one tool:**

- **The Storyboard** ([3 steps](screens/journeys/three-1440-storyboard.jpg),
  [20 steps](screens/journeys/twenty-1440-storyboard.jpg)). One readable artboard, the line above it saying where you
  are and why, the strip under it with live pictures, and an Inspector whose every field is about the selected step.
  "Moves on when someone presses", in the buttons' own words with "goes to step 3", is the clearest statement of a
  flow this product has had.
- **Overview** ([12 steps](screens/journeys/twelve-1440-overview.jpg)). Twelve legible cards on one screen at 1440,
  each with its sentence. It answers "what is this journey" at a glance.
- **Walk through** ([a step](screens/interaction/03-walk-step1.jpg), [the end](screens/interaction/05-walk-end.jpg)).
  Honest and calm: one label, the declared button moves on, anything else says "Preview only, not run", nothing typed
  is kept, and Escape returns to the step you were on.
- **The states** ([strip](screens/journeys/states-1440-storyboard.jpg),
  [Overview](screens/journeys/states-1440-overview.jpg)). Waiting, removed and refused are each distinct, named in
  plain words, and each offers a way out.
- **Light appearance** ([Storyboard](screens/appearance/neutral-light-1440-storyboard-12.jpg)) is as finished as dark.
- **The phone** ([Storyboard](screens/journeys/twelve-390-storyboard.jpg),
  [Inspector sheet](screens/appearance/neutral-light-390-inspector-sheet.jpg)) is usable, with no sideways scroll.

**What holds it back, most important first:**

1. **Two navigation systems at once** (section 4.5). The legacy Create, Surfaces, Preview and Flows row sits above
   the new workspace on every screen, with "Create" lit while a journey is open.
2. **The artboards do not draw what the design system draws** (sections 2.5 and 4.6). The first starting point, the
   invitation dialog, has no buttons. Tabs draw as a grey wireframe of component ids. Every button is primary. A
   designer judges the artboard before anything else, and these are the first things they will see.
3. **The results page is still V4's, inside the new frame.** A result fills the stage at 1,100 px instead of sitting on
   an artboard. It carries upper-case legacy buttons ("ADD THIS SAMPLE TO PROJECT", "USE IT FOR THIS FLOW STEP") and
   the words "surface", "flow", "Preview" and "Surfaces". V5 lists these words as a known limitation.
4. **"Complete agent experiences" stops at a link.** A journey is a linear walkthrough of screens with fixed example
   content, and says so honestly. The part an agent fills, a composition, is reached by "Open Compositions" and built
   again from nothing (section 4.8).
5. **Chrome takes the top of every screen.** The workspace begins 168 px down at 1440, 218 px when the notice line is
   showing, and 278 px down on a 844 px phone, a third of the screen.

### 4.3 Exercises

| Asked | Result |
|---|---|
| **Creating a screen** | Works. A result is selected, focused and listed under "Not kept · lost if you reload or leave this project" with Keep and Discard. Keep lists it under Screens; Discard removes it; leaving with one asks once ("1 result isn't kept. Keep it, or leave without it.") |
| **Creating and editing a journey** | Works three ways. Title, sentence, screen, order and removal are in the Inspector and persist at once. See findings V2, N1 and N2 |
| **Moving between Overview, Storyboard, Screen and Outline** | Works by toolbar and by 1, 2 and 3. The selection is kept across stops. Typing a digit in a field does not switch. Enter in Overview opens the step on the Storyboard; Escape leaves Screen |
| **Selection, reordering, inspection** | The strip is one tab stop, a listbox with arrows, Home and End; focus stays on it. Move earlier and Move later keep focus on the pressed button and the selection on the moved step. Reordering exists only as those two buttons (N3) |
| **3, 9, 12 and 20 steps** | No sideways scroll in any mode at any width. The selected card is always whole in the strip. Whole cards in view: 3 on the strip at 1440, 1024 and 820, 1 at 390; in Overview 12 at 1440, 6 at 1024, 12 to 16 at 820, 4 at 390 |
| **Waiting, removed, refused** | Each distinct on the card, the artboard and the Inspector, with its own actions |
| **Walk through** | Starts on the selected step (checked for each of three steps, by pointer and keyboard). The declared button moves on; another button gives "Preview only, not run. "Save draft" doesn't move this journey on." Typed text is not kept between steps. The end lists the steps, with Start over and "Back to editing step 3". Escape returns to Edit on the step showing, with focus on the switch |
| **Keeping and discarding** | As above. With no model connected, nothing can be kept (N1) |
| **First run without a model** | The starting points draw natively. See N1 and V2 |
| **The local connected workspace** | The Sample's Compositions shows its connected state ("Published to concierge-test"); a new project's Build is the V5 frame; an empty journey and a step work. Nothing V5 touches differs there |

### 4.4 Do the discrete focus stops meet the spatial-navigation intent?

**Yes. I recommend neither continuous zoom nor pan.** In use I never wanted a scale between the three stops:

- **Overview** answers "the whole journey" at a size where each card can be read.
- **Storyboard** answers "this step among its neighbours".
- **Screen** answers "this screen, as large as it gets".

V5.0's measurement stands: twelve artboards scaled to fit 1440 px would be 63 px wide each.

**Two unmet needs did appear, and neither is zoom:**

- **Reordering a long journey** (N3). Moving step 18 to position 2 is sixteen presses.
- **Reading two neighbouring screens side by side.** Overview's cards are pictures, not readable screens, and the
  Storyboard shows one. If the pilots ask for it, a two-up in Screen is the discrete answer. I would not build it
  before they do.

### 4.5 Legacy navigation

**Retaining the tabs contradicts the approved navigation.** The roadmap says: "Surfaces, Preview and Flows are
Build's, not global destinations. In V5, Surfaces becomes Build's left-hand list, Preview becomes its stage, and Flow
becomes a mode of the stage." The exploration's section 6 said the experimental workspace "no longer shows them". V5
did the three replacements and left the old row above them, so a designer sees both models and has to guess which is
real. V5's report is candid that V5.0 did not cover it.

**The smallest coherent correction**, experimental build only:

1. **Stop drawing Build's segment of the place bar.** In `place-bar.tsx`, `views` is taken only for Design system.
   Build then has one toolbar: its own.
2. **Keep the three legacy views routable**, not linked: the default build keeps them, and the experimental suites
   that reach them navigate directly.
3. **Change the words that point at them**, in the same change: the note under a result ("it appears in Preview,
   Surfaces, and any flow you compose"), "ADD THIS SAMPLE TO PROJECT" and "USE IT FOR THIS FLOW STEP".
4. **Decide what the legacy Preview still uniquely holds.** I found one thing: the renderer and wireframe-count
   controls. V5.0 put them under View or Technical details; V5 has no View. Until it does, one line under Technical
   details can open the legacy page.

This is condition V1. It is small, it removes the largest detractor from the product impression, and V6 should not
begin on top of two navigation models.

### 4.6 Dialog rendering

**The impact is functional, not only visual.** I confirmed all of it on V5's build:

- **The invitation dialog draws no button at all** on the artboard, in its thumbnail or in Walk through
  ([Edit](screens/interaction/21-dialog-step-edit.jpg), [Walk through](screens/interaction/22-dialog-step-walk.jpg)).
  It is the first of the nine starting points.
- **The Inspector still offers "Send invitations" as what moves the step on**, records it, and the card then says
  "Moves on: "Send invitations"". In Walk through that button does not exist; only Next advances. The Inspector reads
  the screen's controls from its messages, the artboard draws fewer.
- **Its description, close label and trigger are missing as well.**

**Determination:**

- **A separate correction is required before V5's final visual acceptance**, as V5 proposes: `DialogRender` is a
  default-build renderer, so it needs its own pull request, default-artifact statement and acceptance. It should carry
  F2's two causes if the owner wants one fidelity change, and it must come before Pilot A.
- **It does not block merging V5 as an experimental increment.** V5 neither caused it nor can correct it within its
  authorization.
- **One small guard belongs in V5 meanwhile** (condition V3): "Moves on" should not offer, as pressable, a control the
  artboard does not draw.

### 4.7 Thumbnail accessibility

Measured on V5's build ([x09.cjs](evidence/scripts/x09.cjs), [x10.cjs](evidence/scripts/x10.cjs)):

| | Thumbnails | Live regions inside | In Chromium's accessibility tree |
|---|---|---|---|
| Build, Overview of nine steps | 31, all inert and hidden | **0** (9 silenced) | Nothing from inside a thumbnail |
| Compositions' gallery, the Sample | 5, all inert and hidden | **15** (`role="status"`, polite) | Nothing from inside a thumbnail |

- **In Chromium the difference has no effect today**: `aria-hidden` removes both from the tree.
- **It is still worth closing.** Whether a live region inside a hidden subtree stays silent varies by browser and
  screen reader, and no screen reader has been run (B5).
- **Yes, share one mechanism.** One thumbnail component for the whole experimental workspace, used by Build's strip,
  Overview, list and picker and by Compositions' gallery, holding the four rules together: inert, hidden, nothing
  focusable, live regions silenced. It should also neutralize `role="dialog"`: Build's thumbnails still hold 4.
- **Nonblocking for V5.** It fits V6, whose subject is cohesion between the two places.

### 4.8 Performance

**The drawing is fast. The test that guards it is not sound.** These are separate findings.

**What I measured**, repeating V5's own Overview timing on my fixture at 1440 × 900
([perf01.cjs](evidence/scripts/perf01.cjs); [quiet](evidence/perf-quiet.json), [busy](evidence/perf-busy.json),
[throttled](evidence/perf-throttle4.json)):

| Condition | 3 steps | 20 steps | Twenty-step ratio, per repetition |
|---|---|---|---|
| Quiet machine, six repetitions | 23 to 27 ms | 46 to 54 ms | 1.80 to 2.20 |
| Three busy loops on four cores, four repetitions | 30 to 34 ms | 60 to 84 ms | **1.79, 2.25, 2.47, 2.78** |
| CPU throttled 4×, four repetitions | 92 to 113 ms | 316 to 326 ms | **2.88 to 3.48** |

The counts were identical in every run: 20 thumbnails mounted, 2,016 elements on the stage.

**What is wrong with the method:**

- **The baseline sits on the frame floor.** A three-step Overview takes one or two frames (15 to 36 ms per sample).
  A frame more or less on a few of its ten samples moves the ratio by 10 to 25%.
- **The ratio is not independent of the machine**, as the budget's reasoning assumes. On a slower processor the
  baseline leaves the floor and the ratio rises to about 3 with no change to the code. The limit of 2.45 was calibrated
  on a fast one.
- **The tolerance is smaller than the noise.** 25% over the highest of three runs, against a quiet-machine spread of
  22% and a loaded spread of 55%. V5's own six runs range from 1.40 to 2.61. I exceeded the limit twice in four loaded
  repetitions. Counting main-thread work instead of frames ([perf02.cjs](evidence/scripts/perf02.cjs)) was no steadier
  at ten samples.
- **So the test fails without a regression, and would miss a real one of 30%.**

**Recommendation. Do not raise 2.45, and do not leave the test as it is** (condition V4):

1. **Keep the counts as the hard gate.** They are exact, and they are what actually grows with length.
2. **Compare long with long, above the floor.** Twenty steps against twelve, under a fixed CPU throttle, medians of
   thirty interleaved samples. Linear growth is 1.67; my throttled runs gave 1.3 to 1.66. A limit near 2.1 catches
   superlinear growth and clears the noise.
3. **Calibrate on the CI machine class**, from at least ten runs, and record the distribution, not a maximum.
4. **Show it is stable** with ten consecutive CI passes before it gates anything.

### 4.9 Conditions and findings for #175

**Merge blocker**

| # | |
|---|---|
| **B1** | **#175 must not merge before #173 and #174.** Its branch holds their commits, so merging it first would put both production changes on `main` without their own acceptance. After they merge, #175 takes `main` by a merge, not a rebase, drops its two helper commits in favour of #173's hardened helper, and CI runs on the new head |

**Conditions before merge**

| # | Condition | Why |
|---|---|---|
| **V1** | The legacy tab row is gone from Build in the experimental build, with the words that point at it (section 4.5) | The approved navigation; the product impression; V6's footing |
| **V2** | **"New… → A journey, outlined" shows its request box and focuses it.** With no model connected, the box is 600 px below the fold and focus is left on the page body, so nothing visibly happens ([picture](screens/interaction/15-new-journey-from-list.jpg)). "New… → A screen" already scrolls and focuses | A defect in a primary action, on the first-run path |
| **V3** | **Honest artboards.** A screen drawn partly or wholly as a wireframe says so, as Compositions' gallery already does, and shows no component ids: "Project workspace panels" draws "overview", "activity_col" and "card_5" on its artboard, in its starting-point picture and in Walk through ([picture](screens/interaction/04-walk-last.jpg)). And "Moves on" does not offer a control the artboard does not draw (section 4.6) | Criterion 6 keeps ids under Technical details; criterion 3 |
| **V4** | The budget test is made sound without relaxing its threshold (section 4.8) | A gate that fails by chance will block unrelated work on `main` |

**Nonblocking refinements**

| # | Finding |
|---|---|
| **N1** | **With no model, a first-run designer cannot keep a screen.** Every result is a replay that is "Already in your project", so Keep never appears. An outlined journey is created with every step waiting and three results that cannot be kept; each step must then be opened and given an example by hand. Offer "Use this example for the step" in the journey's own words, or bind a replayed step to its example |
| **N2** | A journey is not reselected when its project reopens; the stage returns to the starting points |
| **N3** | Reordering is two buttons in the Inspector. For long journeys add "Move to position…" or dragging in Overview, with a keyboard equivalent |
| **N4** | A Build result is not on an artboard: it fills the stage, and carries two ways to keep it (the list's Keep and the result's own upper-case button) |
| **N5** | After one result is kept and one discarded, the status line still says "2 results" |
| **N6** | The strip gives no sign that cards continue beyond its edges; a clipped card is the only cue |
| **N7** | A kept block result is named "The auth-form block's example (demo replay)", not what was asked for (stated by V5 as older wording) |
| **N8** | The notice line ("Opened …") costs 50 px of every screen until dismissed by navigation |

### 4.10 The sixteen V5.0 criteria

| # | Criterion | My finding |
|---|---|---|
| 1 | Waiting, removed and refused | **Met** |
| 2 | Selection followed; one tab stop | **Met** |
| 3 | What moves a step on; no terminal control | **Met, with V3**: it offers a control the dialog renderer never draws |
| 4 | Walk through | **Met** |
| 5 | One honesty label | **Met**: "Walkthrough · nothing is sent", the full sentence once |
| 6 | No ids, replay box or timing outside Technical details; Export catalog in Design system | **Partly.** Results: met. Wireframe-drawn screens print component ids (V3). Export catalog's move: by V5's tests; I did not repeat it |
| 7 | Reachable at 1440, 1024, 820 and 390 | **Met** |
| 8 | Compositions' layouts and panels | **Met.** Sheets are modal dialogs, take focus and return it on Escape |
| 9 | The step's sentence | **Met**, in #174 |
| 10 | The workspace registry everywhere | **Met.** The limits are the registry's own (Tabs, Dialog) |
| 11 | Real, quiet, lazy thumbnails within a budget | **Thumbnails met. The budget's test is not sound** (V4) |
| 12 | Twelve steps usable at four widths | **Met** |
| 13 | First visit not regressed | **Met for what I repeated** (the starting points; a result selected and focused). A2 and A3 by V5's tests. See V2 and N1 |
| 14 | Three things told apart; the bridge kept | **Met** |
| 15 | Three focus stops, 1, 2 and 3, Enter, Outline | **Met** |
| 16 | Carried findings | **Met for what I repeated**: Not kept, Keep, Discard, one warning; two journeys of one name told apart by their first screen |

### 4.11 The conversion (CONVERSION.md)

**The rules are sound, and I recommend accepting them as rules.** They follow `promoteBlock`'s model, keep refusal
apart from "made, with authoring needed", add nothing to the definition schema, and are honest that the two things
never sync.

**Is the link enough for V5?** Yes. V5's criteria do not include the conversion, criterion 14 forbids the button, and
the Inspector's sentence is accurate.

**Is it enough for Pilot A?** No. If a Pilot A designer is asked to take something they explored into reusable
authoring, the link makes them rebuild it by hand, and the pilot would measure that rebuild. The conversion, or a first
cut of it, is a Pilot A prerequisite.

**When.** After V6 and the rendering-fidelity correction, and before Pilot A. Its mapping should be written against
C5c's accepted kinds even if it ships before C5c's renders: otherwise a radio group is refused and a checkbox is "not
sent" in the first cut, and converted drafts need converting again.

**Changes to the note before it is built:**

1. **Dialogs.** A screen whose dialog footer is not drawn would convert into actions on buttons nobody can see. The
   conversion depends on the dialog correction, or refuses those screens until then.
2. **Wireframe-drawn parts** are listed in the report.
3. **The 120-character limit** on a converted text input is said in the report as set by the conversion, and taken
   from the contract where the field has one.
4. **A consequential action from an AlertDialog**: the report says agents cannot run it until its confirmation step is
   reviewed, as the local demonstration already tells them.
5. **The digest** names its canonical form, the same as the definition hash's.
6. **Export.** The note says an export carries the provenance record; the product says a project's Export "does not
   include compositions or their approvals". One of the two sentences needs to change.
7. **The radio-group refusal** is tied to C5c by name, so it lifts when C5c lands.

## 5. The C5c planning note

**Reviewed as a planning proposal only. C5c's implementation is not authorized, and nothing here assumes it.**

The note is clear, accurate where I checked it against `main`, and its direction is right: one mode rule, kinds
declared on the input, the Select guard deleted not extended, consolidation first. I agree with the owner's
provisional acceptance of D1 to D8 in direction. It is not yet an architectural plan, because four of its statements
do not survive the code.

### 5.1 Four points to settle before acceptance

**P1. The authority is not isolated from `composer-core`, and the note's own rule requires a pin change.**

- **The fact.** `apps/authority` depends on `@dspack-studio/composer-core` as `workspace:*` and imports
  `instantiate`, `judgeAction`, `judgeSettle`, `parseActionMessage`, `loadCompositions`, `pinsFor` and `recheck` from
  source. Whatever C5c-1 changes in those, the authority runs at its next build.
- **The rule.** `governance.ts` says of `COMPOSITIONS_RUNTIME_VERSION` (now `r1a-3`): "Raise it with any change to
  what an instance is accepted as", naming the pipeline, the binding layout and the host's checks. C5c-1 changes the
  binding layout and acceptance.
- **The consequence.** The runtime version is part of the toolchain hash, for every design system. Raising it changes
  `toolchainSha256` for Astryx too, so every existing approval needs a re-check, and the authority's
  `prepared-gates.lock.json` no longer matches: `--update-lock`, whose own message says "every server approval needs a
  person again".
- **The note says otherwise**: "The authority: Unchanged … stays on its pinned toolchain", and that only the
  shadcn/ui profile's digest changes.
- **What to decide.** One of:
  1. **Raise the runtime version in C5c-1 and plan the transition now.** Recommended. Nothing is deployed and every
     approval is local or synthetic, so the cost is lowest today.
  2. **Do not raise it**, with an owner-accepted amendment to the rule ("raise it when an existing definition's
     acceptance can change") and golden tests over every existing definition, in both dialects, through the
     authority's own suite. The authority would then run new code under an old pin, and the note must say so.
  3. **Pin a built `composer-core` for the authority.** The only real isolation, and the largest change.

**P2. Carried values are strings today, all of them.**

- **The fact.** `acceptance.ts` refuses any carried value that is not a string (`not-text`), and returns
  `values: Record<string, string>`, each `String(value).trim()`. An `integer` reaches the caller as `"42"`.
- **The note says** a boolean "is carried as a JSON boolean".
- **What to decide.** A wire table, per kind: its type in the data model, in the action's context, in the accepted
  `values`, in what a host or agent receives, and in what is recorded. Either everything stays a string
  (`"true"`, `"false"`), or values become typed and `integer` is stated as staying a string for compatibility. Typed
  `values` change a type the authority's `execution.ts` consumes: that is part of P1's transition. Acceptance should
  refuse a wrong type, never coerce it.

**P3. The shadcn/ui profile and the emitter are read by the default build.**

- **The fact.** C5c-2 moves properties from `propMap` to dynamic and adds `checked` to Checkbox. The default build
  emits shadcn/ui surfaces from the same profile, with the same emitter.
- **The consequence.** Production's shadcn/ui messages and catalog change at C5c-2, before the roadmap's step 6. The
  note's own section 8 says production should change "once, to the semantics that stay".
- **What to decide.** Either an experimental overlay of the profile, applied behind the flag and carrying its own
  digest until step 6, or the owner's explicit acceptance of a production emission change at C5c-2, with the emitted
  messages of all fourteen shadcn/ui examples compared before and after in the default build.

**P4. The emitter question decides whether C5c can stay experimental at all. Answer it first.**

- **The fact.** `TOOLCHAIN` is `{ lint: "0.5.0", emit: "0.9.0" }`. A new `dspack-emit` changes every pin, for both
  design systems, and the authority's lock. One workspace cannot run two emitters, so the default build would move
  with it. `structuralPassthrough` exists today only in Astryx's profile, for structural data (`columns`, `data`,
  `items`); nothing shows it carrying a binding for a custom component.
- **What to change.** Move D7 from "ask then" to "answer before C5c is authorized": a read-only examination of emit
  0.9.0, half a day, no code. If a release is needed, it is a sibling-repository authorization, a version, a
  default-artifact change and a pin change.
- **One transition.** Whatever P1, P3 and P4 conclude, the runtime version, the profile digest and the emitter version
  should move in a single planned step, not three.

### 5.2 The twelve points asked

| Asked | Assessment | Change recommended |
|---|---|---|
| **Text for long text** | **Agree.** The value is text; only the control differs | The schema caps `maxLength` at **500** (`schema.ts`). Say whether long text keeps that cap or raises it, which is a schema change for every text input. Define newlines: normalization, whether a single-line field refuses them (today nothing does), and how a trace, a receipt and a confirmation show them. Note that `maxLength` counts the untrimmed value and `minLength` the trimmed one |
| **Boolean constraints; false versus unset** | **`mustBeTrue` is right.** "Never absent" is not yet true | An untouched control writes nothing, and acceptance refuses a missing value. Declare a `default` (false unless stated) and seed the data model at instantiation, in both dialects. State that a question which may go unanswered is a **choice**, not a boolean, and that an indeterminate checkbox is not supported. Consider a lint refusing `mustBeTrue` with a default of true: pre-ticked consent |
| **Single choice and declared options** | **Agree on value-not-label and on declaring options on the input** | Two sources of truth, the input and the template, held by an equality check: prefer the control drawing its options **from** the input. If both stay, define equal (values, labels, order). Define the unselected state and its wire form when not required. Give option values a grammar and limits. **Name the missing case:** options that come from data (choose one of these results) are the common agent case and are out; leave the schema open for them |
| **Sensitive on every kind** | **Agree** | Low-cardinality values leak by inference. State that a `mustBeTrue` refusal reveals the value; that a sensitive value may not be read by a guard or any state selection; that traces and receipts record only that it was provided; and that confirmation contracts never echo it. The options of a sensitive choice are public; only the selection is private |
| **Typed bindings and payloads** | See **P2** | The wire table |
| **Renderer consolidation and the shared theme** | **Agree with C5c-0 first** | `shadcn-renderers`' stylesheet is in the default build: show its compiled bytes are unchanged when the theme block moves. Extend #173's layer-order specs to the renamed package. `withAdditions` should also refuse an addition that silently replaces a base render. **The note places neither F2 nor the dialog renderer**, though the layer-order record sends F2 here and section 8 names "the rendering-fidelity correction" as a Pilot A need with no home: give it a step and an owner. Do it before C5c-0, so the packages are not churned twice |
| **Removing the Select guard** | **Agree: delete, not extend** | Keep the guard until the package's own Select passes C5b's whole shown-mode list unchanged, plus touch (the native picker), label clicks, type-ahead, and F5 passing through |
| **Both A2UI versions** | **Plausible, unverified** | In C5c-2, check against the two version schemas in the repository that a custom component may declare a dynamic boolean, that 1.0's catalog validation accepts it, and how each dialect seeds the data model. Settle the 0.9.1 action-sentence difference (B4) first: it may be the same code path |
| **Approval and toolchain compatibility** | See **P1** | "Nothing approved carries over silently" should cover Astryx as well |
| **Isolation of the authority** | **There is none at source level** (P1) | Choose one of P1's three, and add a test that the authority's execution of every existing definition is byte-identical before and after C5c-1 |
| **Default-artifact changes despite experimental activation** | **Two are understated** (P3) | C5c-1: list every call site in the default build that reaches the changed `composer-core` code, not only a file comparison. C5c-2: P3 |
| **The emitter decision and its release** | See **P4** | Answer before authorization |

### 5.3 Smaller points

1. **D6, Astryx's selectable card: agree.** The kinds are design-system neutral, so the node table should be per
   design system and refuse Astryx's controls by name.
2. **D8, the order: agree, after V6**, with the fidelity correction ahead of C5c-0 (above).
3. **The conversion** (section 4.11) should be named in the note's section 8: its mapping depends on these kinds.
4. **B5 before the default build: agree**, and the operable renders are the first that need it.
5. **Scenario data** for a boolean must include both values, or a state reachable only when it is true is never
   checked.
6. **F2 and the dialog renderer** need a line in the note either taking them or saying where they go.

## 6. Recommended prerequisites for beginning V6

1. **#173 and #174 merged**, each on its own acceptance; **#175 merged** with B1 and V1 to V4 closed.
2. **One navigation model.** V1 done. V6 is about cohesion; it should not start with two.
3. **The dialog correction merged**, and F2 decided, so V6's screens are judged on artboards that draw their buttons.
   V5's final visual acceptance follows from this.
4. **F1 merged**, or accepted by the owner as following directly.
5. **The budget test stable**: ten consecutive CI passes on the corrected method.
6. **A V6.0 specification** in V5.0's form: decisions, numbered criteria, tests that fail first. It should settle, at
   least: the shared thumbnail (section 4.7); Build's result on an artboard (N4); the remaining older words; the
   no-model path to a kept screen (N1); and where the conversion's control will sit, without building it.
7. **CONVERSION.md accepted as rules**, with section 4.11's changes, so V6 leaves its place in the Inspector.
8. **Not prerequisites for V6:** C5c, the conversion's implementation, B5, and any second browser engine. Each is a
   prerequisite for something later: B5 and a second engine for any default-build activation, the conversion for
   Pilot A.

## 7. Integration order

| Step | What | Note |
|---|---|---|
| 1 | **#173**: L1 to L4 added on its branch, CI, merge | Merge commit, not squash, so #175 recognizes the commits it already holds |
| 2 | **#174**: merge | Independent of #173. The same note on merge commits |
| 3 | **Production corrections**, each its own small pull request: the dialog renderer (with F2 if the owner wants one fidelity change), and F1 | Either may land before or after step 4. Both before Pilot A. F1 before or directly after the first production deployment of #173 |
| 4 | **#175**: merge `main` in, take #173's helper, close V1 to V4, CI on the new head, merge as experimental | Its diff is then V5 alone. Final visual acceptance when step 3's dialog correction is in |
| 5 | **V6**, from a V6.0 specification | Section 6 |
| 6 | **The C5c note amended** (section 5.1), then the owner's architectural decision | In parallel with V6; implementation after it |

**On the sequencing deviation.** V5 was built on two pull requests that had not been accepted. V5.0 planned the
stacking and said neither merges without its own acceptance, so the risk was one of process, not of code: had #175
merged first, both production changes would have reached `main` unreviewed. I have therefore judged the three
separately, on separately built artifacts, and confirmed that V5 adds nothing to production beyond them (section 3.3).
The cost of the deviation is small and already visible: V5 changed #173's helper from #175's branch, which is why L3
moves it back.

## 8. How this was checked, and its limits

- **CI as given**, on the exact heads. No full suite was repeated.
- **Independent builds**: `main`, #173, #174 and #175, each from a clean checkout of its head, compared file by file.
- **Focused tests**: D4's unit suites at its head; my own differential parser test; my own cascade comparison with a
  canary; my own repeat of the timing. The pinned gstack, pstack and tstack principles were applied selectively: the
  product was judged from first use before the implementer's pictures were opened; every claim about a test was
  checked for a positive and a negative control; every claim about governance was read against the code that enforces
  it.
- **Limits.**
  - **Chromium only.** No WebKit or Gecko engine, and no screen reader.
  - **No live model and no live agent.** Results were replays and block samples. The agent's behaviour is from its
    unit tests.
  - **The C5c assessment is by reading** `main` at `90bb018`. No C5c code was written or run, including for the
    emitter question.
  - **My fixture differs from V5's** (shadcn/ui, not Astryx, for the timings), so my absolute numbers are not V5's.
    The method's weaknesses do not depend on the fixture.
  - **One capture run collided** with another script on the same browser profile. [grid-1.txt](evidence/grid-1.txt)
    shows the failed captures; they were retaken on a rebuilt fixture ([grid-2.txt](evidence/grid-2.txt)) at 1440 and
    390 px for the states, outline and Astryx journeys.

## 9. Evidence

| Where | What |
|---|---|
| [screens/journeys/](screens/journeys) | 88 pictures: journeys of 3, 9, 12 and 20 steps in Overview, Outline, Storyboard and Screen at 1440, 1024, 820 and 390 px; the states journey, the outlined journey and a twelve-step Astryx journey at 1440 and 390 |
| [screens/first-run/](screens/first-run) | The first impression, before V5's own pictures were opened |
| [screens/interaction/](screens/interaction) | Walk through, Keep and Discard, the leave question, the outline, the dialog and wireframe findings, Compositions' gallery |
| [screens/appearance/](screens/appearance) | Neutral light at 1440, 820 and 390; the default appearance at 390; the list and Inspector sheets |
| [screens/local/](screens/local) | The local connected workspace |
| [screens/layer-order/](screens/layer-order) | #173 before and after, and F1 at 390 |
| [evidence/scripts/](evidence/scripts) | Every script used. `lib.cjs` is the shared harness; `seed.cjs` builds the fixture; `build-all.sh` built the artifacts |
| [evidence/](evidence) | The capture logs with their layout measurements, and the three timing records |
