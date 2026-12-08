# Targeted acceptance review: pull requests #177 (F1) and #178 (dialog and button rendering)

| | |
|---|---|
| Reviewed | #177 at `eb643d3bbe19134938f5561ebe7eee72af8b73b6`, CI run 48089522557. #178 at `056a275c2ea2441733fdc2fd0f43a58ab7bdc629`, CI run 48098902826 |
| Base | Both branch from `main` at `264c43535e14fb838e22c3a89c036bf79e73ed85`, which is still the tip of `main` |
| Scope | Focused: the two corrections, their records, their specs and mutation controls, the default artifact, and how the two combine. The V5 review and the full repository suites were not repeated |
| #177 | **Accept.** No blocker, no condition. Five refinements, none a condition |
| #178 | **Accept.** No blocker. One condition on the record, which can be met in the same pull request or in the next one that touches it. Five refinements |
| F2 | Accept #178's scope as it is. The remaining distinctions A, B and C are recorded as one prerequisite for Pilot A in [F2-PREREQUISITE.md](F2-PREREQUISITE.md). Not implemented |
| Integration | One overlapping line. Merge #177, then #178. #175 gains no new textual conflict from either |

Nothing was changed, merged or deployed. Every run used untracked temporary files or copies of built files, since
removed. A trial merge of the two branches exists only as a local, unpushed commit.

## 1. How this was checked

- **CI.** Both runs ran on the exact heads and succeeded. Their Playwright totals are 109 (4 skipped), 74, 82, 526
  (3 skipped) and 56 for #177, and 109 (4 skipped), 71, 82, 526 (3 skipped) and 56 for #178. No test is reported
  flaky. The `shadcn-renderers` unit tests are 32 on #177 and 39 on #178
  ([evidence/ci-48089522557-totals.txt](evidence/ci-48089522557-totals.txt),
  [evidence/ci-48098902826-totals.txt](evidence/ci-48098902826-totals.txt)).
- **Four builds.** `main`, each head, and a trial merge of both, each built as the default artifact and as the
  experimental one, and served statically ([evidence/scripts/build-all.sh.txt](evidence/scripts/build-all.sh.txt)).
  The exhibit (`apps/web`) was built at `main` and at the trial merge.
- **Independent probes.** My own scripts drive the built pages; none of them is the pull requests' specs
  ([evidence/scripts/](evidence/scripts/)).
- **Mutations.** Each mutation patches a copy of the built chunk, never a tracked file, and runs the pull request's
  own spec against it.
- **Visual inspection.** I looked at each pull request's own screens and at my own captures. Sixteen of mine are in
  [screens/](screens/), with hashes in [evidence/screens.sha256](evidence/screens.sha256).
- **Browser.** Chromium 158.0.8127.36, the browser installed in the review environment, not the build Playwright
  1.61.1 pins. CI ran the pinned one. Touch was driven as real touch sequences through the browser's debugging
  protocol in a touch and mobile context. No physical phone and no screen reader was used.

## 2. #177, F1: mobile canvas containment

### 2.1 Verdict

**Accept.** Wide content now scrolls inside its canvas and the page stays still. Every item asked about holds.
Nothing found is a blocker or a condition.

### 2.2 The seven points

| Asked | Finding | Basis |
|---|---|---|
| Wide content scrolls within its canvas, not the page | **Holds.** All 17 reference surfaces at 17 widths from 320 to 1440 px, 289 cases. On `main` the page overflows in 28 and 34 frames overflow, all shadcn/ui, all at 430 px or narrower. With #177 the page overflows in 0 of 289. The same 34 frames overflow and each is a scroll box | [evidence/f01-summary.txt](evidence/f01-summary.txt) |
| Reachable by pointer | **Holds.** A horizontal wheel scrolls the frame to its end and back. A vertical wheel scrolls the page. The frame never scrolls vertically | [evidence/f02-reach.txt](evidence/f02-reach.txt) |
| Reachable by touch | **Holds.** A swipe scrolls the frame. At the frame's end the page does not move sideways. A vertical swipe on the frame scrolls the page. On `main` the same swipe pans the whole page by 46, 61 and 4 px | [evidence/f03-touch.txt](evidence/f03-touch.txt), [screens/f1-touch-390-delete-project-swiped.jpg](screens/f1-touch-390-delete-project-swiped.jpg) |
| Reachable by keyboard | **Holds.** The overflowing frame is one tab stop before its controls, with a 2 px outline. Left and Right arrows scroll it. Home, End, Page Down and Space go to the page, as they do for any horizontal-only scroll box | [evidence/f02-reach.txt](evidence/f02-reach.txt), [screens/f1-kbd-390-order-detail-frame-focused.jpg](screens/f1-kbd-390-order-detail-frame-focused.jpg) |
| Focused controls are revealed | **Holds, with one inherent limit.** Tab in both directions scrolls the frame, and only the frame, so the control and its ring are inside. A control as wide as the frame or wider shows its start at the 4 px margin, and its end stays clipped: by 1 px on three controls of the delete-project surface and by 66 px on every control of the expense form at 390 px. The arrows reach the rest | [evidence/f02-reach.txt](evidence/f02-reach.txt), [screens/f1-kbd-390-delete-project-confirmation-last-tab.jpg](screens/f1-kbd-390-delete-project-confirmation-last-tab.jpg), [screens/f1-kbd-390-expense-report-form-last-tab.jpg](screens/f1-kbd-390-expense-report-form-last-tab.jpg) |
| Overflowing frames get accessibility semantics | **Holds.** `role="region"`, an accessible name ("Customer order detail canvas", "Turn 1 result canvas") and `tabindex="0"`, on all 34 overflowing frames and on no other. axe's `scrollable-region-focusable`, `aria-allowed-attr` and `aria-roles` pass. No violation appears that `main` does not have at the same content | [evidence/axe.txt](evidence/axe.txt) |
| Frames that fit are unchanged | **Holds.** All 255 fitting frames compute `overflow: visible` and carry no `tabindex`, role or label. Frame overflow and frame height are identical to `main` in all 289 cases. The same holds at device scale 1.5, 2.625 and 3, 153 cases each, with no one-pixel false positive | [evidence/f01-summary.txt](evidence/f01-summary.txt) |
| Dynamic content | **Holds.** Changing surface resets the scroll offset and keeps the element. Wide to fitting removes the region. Content that widens by style, by class, by added text and by a changed text node is each contained and released again. Crossing the threshold by resizing, and a 24 px root font, are handled. Build's result canvas behaves the same | [evidence/f04-dynamic.txt](evidence/f04-dynamic.txt), [screens/f1-build-390-turn1.jpg](screens/f1-build-390-turn1.jpg) |
| Default-artifact impact is accurate and bounded | **Holds.** 22 of 30 files are byte-identical to `main`. The component chunk grows from 681,682 to 682,850 bytes. The page chunk and the webpack runtime are renamed. The stylesheets are identical. The experimental artifact has 42 of 51 files identical. Authority, contracts, `composer-core`, the lockfile, the workflows and `apps/web` are untouched | F1.md section 7, reproduced |

### 2.3 The before-and-after evidence

The sixteen screens in the pull request match the hashes its record lists. The corrected "before" screen,
`before-390-delete-project-page-swiped.jpg`, does show the defect: the whole page is shifted, the surface list is
cut at the left edge and the card runs to the edge of the screen. The matching "after" screen shows the frame
scrolled with the button and its ring inside, and the page where it was. My own capture of the same state agrees.
The figures the record gives for 390 px (46, 61 and 4 px of page overflow on `main`) are the ones I measured.

### 2.4 The three mutation controls, and seven of mine

The record's three reproduce exactly: M1, no focus reveal, fails 1 test. M2, never a region, fails 3. M3, every
frame a scroll box, fails 5 ([evidence/mut-f1.txt](evidence/mut-f1.txt)).

Of my seven, three are caught and are sound: no accessible name, no role, and `overflow: hidden` in place of
scrolling. Four are not caught:

| Mine | Result | Does it matter |
|---|---|---|
| R1, the MutationObserver removed | 10 of 10 pass | Yes, as a gap in the spec. Every case in the spec that changes content also changes a size the ResizeObserver sees |
| R2, the ResizeObserver removed | 10 of 10 pass | Yes, the same gap from the other side |
| R5, the reveal without its 4 px ring margin | 10 of 10 pass | Slightly. The spec checks the control is inside, not that its ring is |
| R6, the reveal by `scrollIntoView` | 10 of 10 pass | No. It scrolled the page vertically only, which the browser does on focus anyway |

The behaviour is right in the shipped code: my probes exercise each observer's path on its own and both work. The
gap is that the spec would not notice if one observer were later removed.

### 2.5 Regression risks

- **Low.** The frame only changes while it overflows, and it measures instead of guessing, so wide screens and
  fitting surfaces are as they were. That is the 255 of 255 result above.
- **A second tab stop on a canvas that already holds controls.** The frame is a tab stop whenever it overflows.
  The file's own comment describes the tab stop as being for overflow that holds no control, which is narrower
  than what the code does. The code's behaviour is the safer one and passes axe.
- **`overflow-y` computes to `auto` while the frame scrolls sideways.** CSS forces this. No frame overflows
  downward in any of the 289 cases, so no vertical scrollbar appears. A frame given a fixed height later would get
  one.
- **Focus when the frame stops overflowing while it holds focus.** Focus falls to the document body, and the next
  Tab lands on the first control inside the frame ([evidence/f05-focus-on-fit.txt](evidence/f05-focus-on-fit.txt)).
  This takes a resize or a content change while the frame itself is focused.
- **Canvases that are not wrapped.** The experimental workspace's own canvases are not, which the record says.
  #175 adds more of them (section 5.3).

### 2.6 Refinements, none a condition

1. Add one spec case per observer: content that widens a nested element with no resize, and a resize with no
   content change, each failing when its observer is removed.
2. Assert the ring margin in the reveal case, so the 4 px is pinned.
3. Make the comment in `canvas-frame.tsx` say what the code does: a tab stop whenever the frame overflows.
4. Say in F1.md that a control wider than the frame shows its start and keeps its end clipped.
5. Decide whether a frame that stops overflowing while focused should hand focus to its first control. Low value.

## 3. #178: dialog and button rendering

### 3.1 Verdict

**Accept.** Every declared part of the dialog is drawn, its behaviour is coherent, and its action is the declared
one. The button treatments are exactly the distinctions the catalog carries today. No blocker.

**One condition, on the record only.** DIALOG.md section 9 states the default artifact's change accurately, but it
does not say that the exhibit (`apps/web`) draws through the same `shadcnRegistry`. The exhibit's built artifact
changes too: 28 of 35 files identical, and its renderer chunk grows by the same 1,711 bytes. Nothing a visitor sees
changes: all 14 buttons the exhibit draws in its shadcn/ui mode have identical treatments before and after, and it
draws no Dialog ([evidence/exhibit-buttons.txt](evidence/exhibit-buttons.txt),
[evidence/web-main.sha](evidence/web-main.sha), [evidence/web-combo.sha](evidence/web-combo.sha)). The exhibit
deploys only by manual dispatch, so merging does not publish it. The record should say so in one sentence.

### 3.2 The points asked about

| Asked | Finding | Basis |
|---|---|---|
| All declared dialog parts are drawn | **Holds.** Trigger, title, description, body, close control and footer action. `main` draws the title and body only | [evidence/d01-behaviour.txt](evidence/d01-behaviour.txt), [screens/dlg-1440-invite-open.jpg](screens/dlg-1440-invite-open.jpg) |
| Opening, dismissal, reopening and focus | **Coherent.** Drawing takes no focus. Cancel, or Escape from anywhere inside the panel, hides it, sets `aria-expanded="false"` and returns focus to the trigger. The trigger reopens it, puts focus on its first control and keeps the role that was chosen. Escape outside the panel does nothing. Tab leaves the dialog after Send, as stated: it is not modal | [evidence/d01-behaviour.txt](evidence/d01-behaviour.txt), [screens/dlg-1440-invite-dismissed.jpg](screens/dlg-1440-invite-dismissed.jpg) |
| Footer actions dispatch exactly the declared action | **Holds.** Click, Enter and Space on Send invitations each dispatch one `send_invitations` and nothing else | same |
| Dismissal dispatches nothing | **Holds.** Cancel, Escape and the trigger dispatch nothing | same |
| A journey advances through the rendered button | **Holds.** Cancel does not advance. The trigger reopens. Send invitations advances to the second step with `send_invitations` logged. Returning to the first step draws the dialog open again | [evidence/d04-journey.txt](evidence/d04-journey.txt), [screens/dlg-journey-step2.jpg](screens/dlg-journey-step2.jpg) |
| Button treatments represent the catalog's distinctions | **Holds.** The catalog carries three values: `primary`, `default` and `borderless`. They are drawn filled, outlined and ghost. My table of every button, `main` against #178, matches the record's: seven buttons move from filled to outlined, three are drawn for the first time, and both confirmations, Submit for approval and Retry rejected rows are unchanged | [evidence/d03-main.tsv](evidence/d03-main.tsv), [evidence/d03-dlg.tsv](evidence/d03-dlg.tsv) |
| Accessible names and descriptions | **Holds.** The dialog is named by its title and described by its description. `aria-controls`, `aria-labelledby` and `aria-describedby` resolve. No duplicate id. Dismissed, the accessibility tree holds the trigger alone | [evidence/d01-behaviour.txt](evidence/d01-behaviour.txt), [evidence/axe.txt](evidence/axe.txt) |
| Keyboard | **Holds.** Every control is reached in order and operated with Enter or Space | same |
| Contrast | **Holds.** 19.90 to 1 for the outline treatment and 16.97 to 1 for the primary one. axe finds no new violation on any of seven surfaces, in the open, dismissed and reopened states. The contrast violations it does report are the wireframe placeholders, the same on `main` | [evidence/axe.txt](evidence/axe.txt) |
| Both A2UI versions | **Holds.** In the experimental build's corpus the dialog is drawn with the same parts and treatments at 0.9.1 and at 1.0. At 1.0 Send invitations is written as a 1.0 action message, `{"version":"1.0","action":{"name":"send_invitations","context":[]}}`, and is marked "Not sent" | [evidence/versions.txt](evidence/versions.txt), [screens/ver-combox-1.0-invite.jpg](screens/ver-combox-1.0-invite.jpg) |
| Confirmation behaviour and authority safeguards unchanged | **Holds.** `AlertDialogRender.tsx`, the stylesheet, authority, contracts, `composer-core`, the lockfile and the workflows are not in the diff. Both confirmations draw and behave as on `main`. The corpus still sends nothing | diff, and [evidence/d03-dlg.tsv](evidence/d03-dlg.tsv) |
| Default-artifact impact is accurate | **Accurate for Composer, incomplete for the exhibit.** 23 of 30 files identical to `main`. The component chunk grows from 681,682 to 683,393 bytes. Stylesheets identical. See the condition above for the exhibit | DIALOG.md section 9, reproduced |

### 3.3 Mutations

The record's six are all caught: M1 by six tests and M2 to M6 by one each. My nine are all caught as well: the
close control also dispatching, drawing taking focus, dismissal removing the content, Escape doing nothing, no
`aria-expanded`, starting closed, the outline losing its ink, no close control, and reopening leaving focus on the
trigger ([evidence/mut-dlg.txt](evidence/mut-dlg.txt)). I found no behaviour of the dialog that the spec leaves
unguarded.

### 3.4 Initially open, inline: previews, thumbnails and journeys

Nothing unexpected that needs a change. What it does:

- **Previews.** The canvas is taller, since the trigger and the open panel are both drawn. Drawing takes no focus
  and adds no scroll. At 390 px the dialog fits. At 320 px it overflows its frame by 19 px and the page by 0.
- **Thumbnails.** The experimental build's starting-point thumbnails are `inert` and `aria-hidden`. The dialog adds
  no tab stop there, takes no focus and duplicates no id. The thumbnail now shows the trigger, title, description
  and the top of the body. Its fixed height crops the footer, so the two actions are not in the picture, as with
  other tall surfaces ([evidence/d06-thumbnails.txt](evidence/d06-thumbnails.txt),
  [screens/exp-mainx-starter-invite.png](screens/exp-mainx-starter-invite.png),
  [screens/exp-dlgx-starter-invite.png](screens/exp-dlgx-starter-invite.png)).
- **Journeys.** A dismissed dialog hides the only button that advances the step, and the trigger brings it back,
  so a person cannot be stranded. Leaving a step and returning draws the dialog open again: the dismissal is not
  remembered across steps. That is the right default for a walk-through.
- **Escape.** The dialog stops the key from travelling further. In the experimental corpus, Escape inside the
  dialog dismisses the dialog and leaves the corpus open ([evidence/escape-in-corpus.txt](evidence/escape-in-corpus.txt)).
  This matters for #175 (section 5.3).
- **Modality.** The source dialog declares `modal: true`. Drawing it inline and non-modal is the canvas's stated
  convention, the same one the confirmation follows, and `aria-modal="false"` says so truthfully.

### 3.5 Refinements, none a condition

1. **The focus indicator on a filled button is weak.** A keyboard-focused primary button shows a 2 px outline in
   its own near-white ink, which cannot be seen on a white canvas, and a 1 px grey ring. This is the same on `main`
   and is not introduced here. Outlined buttons now show a dark outline, so #178 improves seven of them
   ([evidence/d02-focus.txt](evidence/d02-focus.txt), [screens/focus-dlg-send-invitations.png](screens/focus-dlg-send-invitations.png),
   [screens/focus-dlg-cancel.png](screens/focus-dlg-cancel.png)). It belongs with the fidelity correction.
2. **Focus after a journey step advances by keyboard falls to the document body.** The same happens for any button
   that advances a step on `main`.
3. **The thumbnail crops the dialog's actions.** A design choice for the experimental workspace, not for this
   pull request.
4. **Escape with focus on the trigger of an open dialog does nothing.** Reasonable, and worth one sentence in the
   record, because #175 reads that state (section 5.3).
5. **At 320 px the dialog is 19 px wider than its frame.** Contained once #177 is merged: on the trial merge the
   frame becomes the region "Invite teammates dialog canvas", dismissing removes the region with focus kept on the
   trigger, and reopening restores it ([screens/dlg-combo-320-invite.jpg](screens/dlg-combo-320-invite.jpg)).

## 4. F2

I agree with accepting #178's scope without an emitter or contract change. It draws every distinction the catalog
carries and invents none. Where the catalog is silent it made two choices, the dialog's trigger and its Cancel
drawn outlined, and both follow what the confirmation already does.

The remaining distinctions are real and each loses something the design system states:

- **A.** Outline, secondary and destructive are all emitted as `default`. Two secondary buttons are drawn outlined.
- **B.** Neither Dialog nor AlertDialog carries its trigger's emphasis. Two destructive triggers and one primary
  trigger are drawn outlined.
- **C.** The confirmation's confirm is drawn primary. That is faithful to the source, which gives it no variant,
  while the catalog's prose calls it the destructive confirm action.

The recommended correction, its order, what each part costs and who approves it are in
[F2-PREREQUISITE.md](F2-PREREQUISITE.md), recorded as a separate prerequisite for Pilot A. In short:

1. A needs no emitter release. The variant vocabulary is profile data, which the emitter at 0.9.0 passes through.
   This differs from DIALOG.md, which says A needs a release.
2. B and C need one emitter release: the profile's selector grammar cannot read a property of a sub-component.
3. C needs the contract to state the variant on the confirm action. It must never be inferred from the label.
4. All three should land as one change set, so the catalog, the digests that approvals pin and the toolchain
   epoch change once.

## 5. Integration

### 5.1 Overlap

Outside `docs/`, the two pull requests touch one common file: `playwright.composer-smoke.config.ts`, the same
`testMatch` line, where each adds its spec ([evidence/merge-conflict.diff](evidence/merge-conflict.diff)). The
resolution is to list both:
`"composer-canvas-containment.spec.ts", "composer-dialog-rendering.spec.ts"`. Nothing else overlaps. #177 changes
Composer's views, and #178 changes the `shadcn-renderers` package.

### 5.2 The combination, as tested on a trial merge

| Check | Result |
|---|---|
| Default artifact | Component chunk 684,561 bytes, which is `main` plus 1,168 plus 1,711. 22 of 30 files identical. Stylesheets identical |
| Default smoke and product suites, with both new specs | 81 passed ([evidence/combo-default-suite.txt](evidence/combo-default-suite.txt)) |
| Experimental focused set: p2b, renderer fidelity, blocks accessibility, c5, v4, v41, layer order, v2 stage, v3 toolbar | 109 passed ([evidence/combo-exp-suite.txt](evidence/combo-exp-suite.txt)) |
| `shadcn-renderers` unit tests | 39 passed |
| The dialog inside a contained frame at 320 px | Region appears, goes on dismissal with focus kept, returns on reopening |
| Width sweep, 17 surfaces at 17 widths | Page overflow in 0 of 289. 35 frames overflow, all contained. No fitting frame altered |
| axe on the overflowing frames | Same as #177 alone |
| Both A2UI versions | Same as #178 alone |

The same 289-case sweep on the trial merge gives 0 cases of page overflow and 35 overflowing frames, all contained.
The one frame more than #177 alone is the invitation dialog at 320 px. The dialog is the only surface whose frame
differs between #177 alone and the trial merge: taller at every width and 19 px wider than its frame at 320 px. The
seven buttons that become outlined change no frame's overflow or height. #178 alone adds no page overflow at any
width ([evidence/f01-combo-summary.txt](evidence/f01-combo-summary.txt)).

One interaction is worth a sentence. A dismissed dialog makes its frame shorter and narrower, so the frame can stop
being a region while focus is on the trigger inside it. Focus stays where it is.

### 5.3 Order, and bringing #175 up to date

**Order: #177, then #178.** Either order is safe, and each intermediate state is one I built and tested. #177 first
because it is the smaller change and has the user-visible defect, and because #178's CI then runs its dialog spec
and the containment spec together, which no CI run has done yet.

Steps:

1. Mark #177 ready and merge it. This redeploys the production Composer.
2. Update #178 from `main`, resolve the one line as above, and let CI run on the new head. Meet the condition in
   section 3.1 in the same push if convenient. Merge it. This redeploys again.
3. After each deployment, check production: at 390 px the delete-project surface does not move the page, and the
   invitation dialog shows Send invitations.

**#175** is at `0f7dbdc`, its base is still `90bb018`, and GitHub reports it as conflicting. Three-way trial merges,
made without a working tree, show:

- against `main` as it is: one conflict, `e2e/support/layer-order.ts`, which comes from #173;
- against `main` with both pull requests: the same single conflict. `build-view.tsx`, `preview-view.tsx` and the
  smoke configuration merge by themselves, and the merged configuration lists both new specs
  ([evidence/mt-main-v5.txt](evidence/mt-main-v5.txt), [evidence/mt-combo-v5.txt](evidence/mt-combo-v5.txt)).

So neither pull request adds a textual conflict to #175. Prerequisites for bringing it up to date:

1. #177 and #178 merged first, so #175 is updated once.
2. `layer-order.ts` resolved by keeping the helper as accepted for #173 (L1 to L4) and adding V5's own additions
   to it.
3. Full CI on the updated head. Its results and my V5 review both describe the old base and do not carry over.
4. Four checks that no conflict will point to:
   - **Escape in Walk through.** V5's handler lets an open dialog inside the artboard take Escape first. The
     dialog does, by stopping the key. Confirm on the merged head that Escape inside the invitation dialog
     dismisses it and stays in Walk through. Also decide what Escape should do with focus on the trigger of an
     open dialog: V5's handler stands aside because the trigger says `aria-expanded="true"`, and the dialog
     ignores Escape outside its panel, so the key would do nothing.
   - **V5's own canvases are not contained.** The journey artboard, its thumbnails and the playground canvas are
     plain elements, not `CanvasFrame`. Whether the artboard needs containment at narrow widths is a V5 decision.
   - **V5's recorded screens and any assertion about filled buttons go stale.** Seven buttons are outlined and
     the invitation dialog has three more.
   - **A journey can now advance through the dialog's Send invitations**, which V5's journeys did not have before.

None of this is V5 remediation, which has not begun.

## 6. Limits

- Chromium only, on Linux, at the review environment's build. No Safari, no Firefox, no physical phone.
- No screen reader. The accessibility findings are the accessibility tree, computed names and axe.
- Touch is emulated through the debugging protocol. Momentum, rubber-banding and the address bar are not.
- The experimental suites were a focused set, not all 526 tests. CI ran all of them on each head separately, and
  nothing has run them on the combination.
- #175 was merged in memory only. It was not built or run with these changes.
- The exhibit was compared by artifact and by the buttons it draws, not by its own test suite.

## 7. Evidence and provenance

| What | Where |
|---|---|
| Heads, base and CI | The table at the top. CI totals in `evidence/ci-*-totals.txt` |
| Trial merge of #177 and #178 | Local commit `260b6335aa9c5ff608935dbe8dc78e6a470b8caf`, never pushed. Its one conflict is `evidence/merge-conflict.diff` |
| Trial merges with #175 | `git merge-tree --write-tree` of `0f7dbdc` against `264c435` and against `260b633`: `evidence/mt-main-v5.txt`, `evidence/mt-combo-v5.txt` |
| Build recipe | `evidence/scripts/build-all.sh.txt` |
| Probe scripts | `evidence/scripts/*.cjs.txt`: `f01` to `f05` for F1, `d01` to `d06` for the dialog and buttons, `a01` axe, `v01` and `v02` A2UI versions and Escape, `w01` the exhibit, `lib` the shared helper |
| Mutation scripts and results | `evidence/scripts/mut-f1.py.txt`, `evidence/scripts/mut-dlg.py.txt`, `evidence/mut-f1.txt`, `evidence/mut-dlg.txt` |
| Width sweeps | `evidence/f01-*.tsv`, summarised in `evidence/f01-summary.txt` |
| Screens | `screens/`, hashes in `evidence/screens.sha256` |
| axe | axe-core 4.12.1 from the repository's own dependencies, WCAG 2.0 to 2.2 A and AA rules |

Paths inside the scripts point at the review environment's scratch directory and static servers. They record what
was run and will need those paths changed to run again.
