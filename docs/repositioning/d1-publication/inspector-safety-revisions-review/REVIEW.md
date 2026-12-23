# Inspector Interaction Safety, targeted revisions (IS-TR-1, IS-TR-2) — second, targeted independent acceptance review

Pull request #200 of `aestheticfunction/dspack-studio`, draft, at the exact head
`2ad50c5b02abbf808ce644b6177c887cfb2e3c7e` (branch `claude/friendly-volta-7nuhht`, base `main` at
`a7094c0eb4ffc991405323888fcb8ed7720509d0`).

This is the second, targeted review that my acceptance review of the same pull request at `8124f74` asked for
([../inspector-safety-review/](../inspector-safety-review/), published at `5b393a0`; the pull request preserves it byte
for byte). That review's verdict was TARGETED REVISIONS REQUIRED, with two revisions: **IS-TR-1**, the Playground's
withdrawal and the version menu's items made safe against a repeated tap at the control's edge (its finding F-6), with
tests that fail first; and **IS-TR-2**, the record corrected by addition. It said that a second review "can be confined
to IS-TR-1 and IS-TR-2 and to whether what is accepted here is preserved". This review is confined so.

Read for it: `functional/A6-DECISIONS.md` section 30; `functional/INSPECTOR-SAFETY.md` sections 41 to 50; the evidence
directory beside it (`functional/inspector-safety-revisions-evidence/`); the pull request's description; the nine
commits after `8124f74`; and the source they touch. Those paths are the pull request's; this review is published on its
own branch from `main`, where they do not exist yet.

Everything below that is stated as observed was run or read by me. **[run]** marks what I executed; **[read]** what I
read from the repository, from GitHub or from Cloudflare. Outputs are under `outputs/`, the probes that produced them
under `probes/`. What I did not establish, and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md). Where the first
review's evidence was enough I reused it and say so; where I ran its probes again they are its files, unedited.

## 1. Verdict

**ACCEPT.**

**IS-TR-1 is met.** For the Playground's withdrawal, for the version menu's four items and for Restore approval… on
the canvas, a repeated tap at any point of the pressed control or up to 15 px outside its edge, with Playwright's own
contact and with one the width of a finger, did not act: 1,590 pairs of taps at 9 sizes and both A2UI versions, none
of whose second taps landed on the acting button, and 112 attempts for real, none of which withdrew or restored
anything. At `8124f74` the same probe lands on the acting button at all three kinds of control and acts at each. The
acting button now rests 36 px or more from the pressed control at every one of 1,499 places I measured, where it
rested 6 and 8 px away. The tests that hold this fail first at `8124f74` on the assertions written for it, and press
at and outside the edge. No delay was added, no press is ignored, and no handler was touched.

**IS-TR-2 is met.** Each of the six corrections I asked for is in the record, made by addition, and each is right.
Nothing earlier was edited: one line of the record's header was replaced by one that adds to it, and my first review
is preserved byte for byte.

**What was accepted before is preserved.** The whole spec passes at the revised head, 364 of 364, with no line
removed; the earlier interaction specs pass, 211 of 211; deliberate confirmation and cancellation worked in 90 of 90
cases at rest; the keyboard is untouched by the placement; and what the authority records is what it recorded.

Four things are recorded for the owner. **None is a condition, and none is a reason to hold this pull request**; the
first is the one that matters.

1. **IS-RL-16 is wider than the record says, in the row that matters most (section 8).** The record classifies it as
   two controls and says of a state's Remove… "Never". **Where other states depend on the state, two taps from just
   outside Remove…'s edge remove it and rewrite its dependants, at 280, 320 and 360 px wide, in both versions**, and
   that removal has no Undo. It is the same at `8124f74` and worse at `main`; this revision neither made it nor
   touched it; the default build does not contain it. It qualifies my own first review, which said of F-5 that "a
   finger-wide contact does not change that": true of taps that land on the control, which is all I tried. It belongs
   to the consolidated pre-Pilot confirmation correction, as designated, **and that correction's scope should be
   taken from section 8 here and not from section 49 of the record**.
2. **The rapid second press (F-7) is real, by tap as the record says, and no worse (section 7.2).** Two taps with
   nothing between them restored or withdrew an approval in 6 of 24 runs at the revised head and 7 of 24 at
   `8124f74`; with 60 ms or more between them, in none of 462 trials. Retained under A8.
3. **Three lines of the placement logic are held by no test, and a fourth only by a probe outside the repository's
   tests (sections 5.3, 5.4, 7.2).** Each is harmless as measured. They should gain tests, or go, when that file is
   next worked in.
4. **The exact head's Overview reading, 1.784, is the highest in this pull request and is outside every checksummed
   file (section 9.3).** Above the watch range, below the limit, thresholds unchanged.

**The eight points I was asked to verify:**

| | | |
|---|---|---|
| 1 | F-6 resolved for ordinary edge taps, the canvas's Restore approval… included | **Yes.** 0 of 1,259 second taps on the acting button; 0 of 112 acted. The canvas's button, which I missed and the candidate found, is corrected at 280 × 653 and 320 × 568, the two sizes at which it acted, and is clear at the six others tried. Section 3 |
| 2 | 36 px gives meaningful protection without compromising deliberate use or accessibility | **Yes, in this browser.** The reach is 16 px in every direction, so 36 px leaves no one place that reaches both. Least distance 36.0 px at 37 sizes, five settings of the text, both versions and a slowed processor. Deliberate confirmation and cancellation 90 of 90. Keyboard, order, names, target size and text unchanged. One limit not in the record: a page shown smaller than about 0.9 of its size. Section 4 |
| 3 | Failing first and controls sound; the condition not shown necessary | **Sound.** 31 of 37 new tests a version fail at `8124f74` on their own assertions; the other six are checks at sizes already clear, as the record says. All 17 controls rebuilt: 14 caught, 3 not, as the record says. The remaining condition (t14) is not shown necessary by me either; it is **not a defect and not a condition of acceptance**. Section 5 |
| 4 | The final version resolves the clipping the correction introduced | **Yes.** A button out of view at 45 of 105 places in the first form, 17 of 105 in the second, **0 in the final form** at those sizes, where `8124f74` itself had 13 of 60. One place remains in a wide, short window, identical at `8124f74`. Section 6 |
| 5 | The rapid-tap and scrolling limits accurately described and rightly retained under A8 | **Yes.** The least scroll is 39 px, as stated, where it was 12; a press after it still acts. The rapid press is as stated, on both builds alike. Neither is a material unresolved defect of this revision. Section 7 |
| 6 | IS-RL-16 accurately classified; inherited or introduced | **Accurate for the two approval controls; wrong for a state's Remove…, which it says never acts and which does.** **Inherited**, and narrowed by the increment; not introduced by it and not touched by this revision. Not implemented. Section 8 |
| 7 | The record preserves the intermediate CI failures, the performance excursions and the history | **Yes**, with one reading outside it. Eight red runs, in three kinds, are all there; 1.737, 1.734 and 1.702 are there; **1.784 at the exact head is in the description only**. Six lines differ from my measurements and are listed. Section 9 |
| 8 | Previously accepted behaviour, regression, isolation, evidence integrity, exact-head CI, production | **Intact.** 364 of 364 and 211 of 211; the default artifact identical byte for byte from `main`, `8124f74` and `2ad50c5`; 64 of 65 manifests verify, the other inherited; exact-head CI green at the first attempt; production unchanged and not this pull request's. Section 10 |

I considered making the first of the four a condition, as a correction of the record. I do not, for three reasons.
The revision was asked for two things and has done both. The inaccuracy is in the classification of a finding that is
designated for a later correction, and a commit to fix one table would move an accepted head for no change in what a
person can do. And the correction is made here, in a checksummed file, with the measurements. If the owner would
rather the record itself say it before the pull request leaves draft, that is one added row and is theirs to ask.

## 2. What was reviewed, and how

**The revision.** Nine commits after `8124f74`, from `5983f26` to `2ad50c5`. Outside `docs/` they change four files,
291 lines added and 31 removed: `apps/composer/experimental/workspace/confirm-place.ts`, its unit test,
`playground.tsx` (one declaration), and `e2e/composer-inspector-safety.spec.ts` (170 lines added, none removed). The
correction was built three times (`0a3bd60`, `7eb401c`, `41b3a5f`); the last two commits are evidence and record
[read, run; `outputs/identity/scope.txt`].

**What I built** [run; `outputs/isolation/builds.txt`, `builds-again.txt`, `outputs/controls/builds.txt`]. From a clean
worktree at `2ad50c5`: the default, experimental and local-only artifacts. The default artifact again from `main` and
from `8124f74`, in the same session, for the comparison of section 10.3. Twenty control builds: the candidate's
seventeen diffs applied unedited, and three of my own. For `8124f74` and `main` as wholes I used the experimental
artifacts I built for the first review. No tracked file was changed in any worktree.

**What I ran** [run]. All in one emulated Chromium, through the repository's own Playwright set-up and a
configuration of mine beside it (`probes/zz-review.playwright.config.ts`).

| Probe | What it does | Outputs |
|---|---|---|
| The candidate's spec, whole, both versions; its E tests against `8124f74`; the tests that bear on each control against each control build | Sections 5.1, 5.3 | `outputs/candidate-spec/` |
| `zz-accept2-reach.spec.ts`, `zz-accept2-reach-zoom.spec.ts` (mine, new) | The browser's reach for a tap, on a bare page | `outputs/edge/summary-reach.txt` |
| `zz-accept2-edge.spec.ts` (mine, new) | Two taps at one position on and outside the control's edge, recorded and then for real | `outputs/edge/` |
| `zz-accept2-view.spec.ts` (mine, new) | Where both buttons rest and whether they can be seen and read; the same opened by keyboard | `outputs/view/` |
| `zz-accept2-deliberate.spec.ts` (mine, new) | The safe button and the acting button used on purpose, at rest | `outputs/deliberate/` |
| `zz-accept2-instant.spec.ts` (mine, new) | Two taps with little or no time between them | `outputs/window/` |
| `zz-accept-finger.spec.ts`, `zz-accept-is.spec.ts`, `zz-accept-window.spec.ts` (**the first review's, byte for byte**) | Its finger-width probe, its hazard map, repeated presses, keyboard, aimed presses, the scroll between presses, the walk under the tabs, the moment after the press | `outputs/finger/`, `outputs/accept/`, `outputs/window/` |
| The seven earlier interaction specs; the composer's unit tests | Regression | `outputs/regression/` |

**What I read** [read]. The pull request's state, at the start and at the end; every CI run of the revision's
commits, from the logs; Cloudflare's deployments and versions for the production Worker, by GET requests only.

**What I reused.** The first review's results at `8124f74` and at `main` stand wherever this revision changes nothing
they depend on, and I cite them and do not repeat them: F-5 by the original review's own probe, IR-RL-5 at `main`, the
authority's records at `main`, the exposure of IS-RL-10 to IS-RL-14 by build, `ef61734`, and IS-RL-15. IS-RL-10 to
IS-RL-15 are outside this review and are not reclassified.

## 3. F-6 at the revised head (point 1)

### 3.1 What was built [read]

Three source files change, and nothing outside `apps/composer/experimental/workspace/`:

- `playground.tsx`: the space between the Playground's two halves, `gap: 6px`, becomes `column-gap: 36px`. The
  withdrawing button now stands 36 px to the side of the control that opened it.
- `confirm-place.ts`: the function that places an approval confirmation's row after a control elsewhere has been
  pressed (a version-menu item, or Restore approval… on the canvas). The distance it keeps from the pressed box is
  `2 × 16 + 4 = 36 px` (`GAP`), where it was 8. It tries, in order: the row as it is, or with its two buttons changed
  over, if the acting button is then beside the pressed box; the acting button made narrower, to no less than 96 px and
  only while its words still fit; then the order that shares no column with the pressed box, with space added over or
  under the row; each accepted only if both buttons are in view and the question is not under the tabs, and failing
  that if both buttons are in view. It runs over six animation frames. Opened by keyboard it does nothing, as before.
- `confirm-place.test.ts`: the unit test's expectations follow.

The approval's handlers, the authority, the state editor and the inspector's own confirmations are not touched. No
delay is added and no press is ignored: the acting button acts from the first frame it is shown, as section 29 of the
decisions requires.

### 3.2 Taps at and outside the edge [run; `outputs/edge/summary-by-kind.txt`, `summary.txt`]

My probe (`probes/zz-accept2-edge.spec.ts`) taps twice at one position. The positions are nine across the control's
edge nearest the acting button, from 6 px inside it to 15 px outside it, and three at each end of that edge; with a
1 px contact and a 16 px contact, the second tap 500 ms after the first. The second tap's click is stopped and what
it landed on is recorded. Then the same is done for real, with nothing stopped: at the position nearest the edge at
which a second click landed, if any did; otherwise Playwright's own tap twice 3 px outside the edge and a 16 px contact
twice 9 px outside it. What the page then shows is read.

| Control | Build | Cases | Tap pairs | First tap opened the confirmation | Second tap's click on the acting button | For real: acted |
|---|---|---|---|---|---|---|
| **Playground's withdrawal** (IS-RL-8) | `8124f74`, 0.9.1 | 5 sizes | 150 | 122 | **116, in all 5 cases** | **5 of 5** |
| | **`2ad50c5`**, 0.9.1 and 1.0 | 7 sizes and 3 | 300 | 236 | **0** | **0 of 20** |
| **Version menu's four items** (IS-RL-6) | `8124f74`, 0.9.1 | 20, at 5 sizes | 540 | 449 | **86, in 6 cases** | **6 of 32** |
| | **`2ad50c5`**, 0.9.1 and 1.0 | 21 at 7 sizes, and 16 at 4 | 1,026 | 849 | **0** | **0 of 68** |
| **Restore approval… on the canvas** | `8124f74`, 0.9.1 | 5 sizes | 114 | 84 | **24, in 2 cases** | **2 of 8** |
| | **`2ad50c5`**, 0.9.1 and 1.0 | 8 sizes and 4 | 264 | 174 | **0** | **0 of 24** |

At the revised head: **1,590 tap pairs, 1,259 of which opened the confirmation, and the second tap landed on the acting
button in none; 112 attempts for real, and nothing was withdrawn or restored.** A tap up to 9 px outside the edge with
a 1 px contact, and up to 15 px outside with a 16 px contact, still opens the confirmation, as the browser's reach
predicts (section 4.1); the acting button is out of that reach of the same position at every size.

At `8124f74` the same probe acts where the first review said it would, and in two places it did not find: on the
canvas, Restore approval… restored at **280 × 653 and 320 × 568, by a 1 px contact 3 px outside the edge**. The
record's section 48 gives that fault at 320 × 568 with a 16 px contact at the control's corner; it was a little wider
than that. It is corrected at both sizes: at the revised head the canvas's acting button rests 36.3 px or more from
the button that was pressed (36.4 and 36.3 px clear of it vertically at 280 × 653 and 300 × 580; 36.8 px to the side
from 320 px wide), and nothing landed in 264 pairs.

Three of the for-real attempts are set apart in the table's source and are not second presses: at 640 × 360 and
844 × 390 the nearest edge of the menu's Restore approval… is its upper one, and Playwright's tap 3 px above it
presses Create draft, the item over it, which makes a draft. The same happens at `8124f74`, and the record's section
46 notes it of the candidate's own test.

### 3.3 The first review's probe, unedited [run; `outputs/finger/summary.txt`]

`zz-accept-finger.spec.ts`, the probe that found F-6, byte for byte as published: 18 cases at the revised head. **The
second tap's click is on the acting button at 0 of 9 positions with both contacts in every case**, and Playwright's own
tap twice for real acted in none. The distances it reports from the tap to the acting button are 37.2 px and more,
where they were 7 to 10 px.

### 3.4 The candidate's tests [run, read; `outputs/candidate-spec/`]

E1 to E5, 37 tests in each version, pass at the revised head (inside 364 of 364 for the whole spec). I read them: they
tap inside the edge and outside it, to 8 px (E4) and 12 px (E2, E5); they first require that the taps inside the edge
open the confirmation and that more than two positions opened it, so a test cannot pass by pressing nothing; and they
assert on what the page did and what the authority recorded.

**F-6 is resolved for ordinary taps at the edge, on the Playground's withdrawal, the version menu's four items and the
canvas's Restore approval…, at every size and both versions I measured.** Its limits are in sections 4.5 and 7.

## 4. The 36 px clearance (point 2)

### 4.1 Why 36, and whether it is enough [run; `outputs/edge/summary-reach.txt`]

On a bare page with one button, I measured how far from a button's edge a tap that lands on nothing is still given to
the button (`probes/zz-accept2-reach.spec.ts`). **12 px for a 1 px or an 8 px contact and for Playwright's own tap;
15.9 px for a contact of 16 px radius or more, to 48 px**; the same to the right, to the left, above, below and on the
diagonal; the same at device scale factors 1, 2 and 3. So a wider finger reaches no further than 16 px in this
browser.

A tap can therefore open the control from up to 16 px outside its edge, and the same tap again is given to the acting
button if that is within 16 px of it. The two must be more than twice the reach apart: more than 32 px. **36 px is
4 px more.** The candidate's controls t3 and t4 put 18 px there, the distance my first review said had held; rebuilt
by me, the edge tests fail on them (section 5.3). The first review's "18 px held here" was true of taps inside the
control and is not enough for a tap that begins outside it. That is my correction as much as the candidate's
(LIMITATIONS.md, section 2).

### 4.2 Across sizes, and with the text set differently [run; `outputs/view/`, `outputs/accept/summary-hazard-maps.txt`]

`probes/zz-accept2-view.spec.ts` presses each control once, at several scroll positions, and reads where both buttons
come to rest. Besides the page's own text it sets the text four other ways: letters wider, letters closer, another
typeface, and the spacing WCAG 1.4.12 asks a page to bear.

| Sweep | Sizes | Places pressed | Least distance from the pressed box to the acting button | At 32 px or less |
|---|---|---|---|---|
| Revised head, 0.9.1: text as it is, another typeface, WCAG 1.4.12 spacing | 37 | 863 | **36.0 px** | **0** |
| The same sweep run a second time | 37 | 863 | 36.0 px | 0 |
| Revised head, 0.9.1, screens 280 to 320 px wide: letters wider, letters closer | 10 | 389 | 36.0 px | 0 |
| Revised head, 1.0: text as it is, another typeface | 11 | 247 | 36.0 px | 0 |
| Revised head, 0.9.1, processor slowed four times and six times | 7 | 80 and 80 | 36.0 px | 0 |
| **`8124f74`**, 0.9.1: text as it is, another typeface | 16 | 381 | **6 px** (Playground), 8 px (menu) | **109** |

The first review's hazard map, unedited, agrees: at rest **36 px at the least** in the Playground at 413 places and
36.2 px on the menu's routes, at 12 sizes in 0.9.1 and 7 in 1.0, where it read 6 and 8 px at `8124f74`. (The moment
before the row is at rest is section 7.2.)

The clearance is meaningful protection at every size I measured, from 280 px wide to 1,440. It does not depend on the
typeface or on the words fitting on one line.

### 4.3 Deliberate confirmation and cancellation [run; `outputs/deliberate/summary.txt`, `outputs/accept/summary-parts-*.txt`]

`probes/zz-accept2-deliberate.spec.ts` opens each placed confirmation by one press and lets it come to rest. It then
presses the safe button once; opens the confirmation again and presses the acting button once. By tap and by mouse; 54
cases at 0.9.1 and 36 at 1.0.

| | Of 90 |
|---|---|
| The acting button is on top at its middle and wholly inside the window where it rests | **90** |
| Pressed once, it acts, and the authority records what it recorded before the revision | **90** |
| The safe button closes the confirmation, nothing is done and the authority's record is unchanged | **90** |
| The safe button is on top at its middle and wholly inside the window where it rests | 86 |

The four are the Playground's Cancel at 280 × 653, by tap and by mouse at each version: 2 px of it are past the left
edge of the window, because at that width the Playground's page is wider than the window and has scrolled sideways.
It is on top there and one press closed the confirmation each time. The page is wider than the window at 280 to
320 px at `8124f74` too (section 6.3).

The first review's own parts, unedited, at the revised head: the acting button aimed at as soon as it is shown (parts A
and AT) acts once and leaves the same record and standing as the first review read at `8124f74` in **24 of 24 kinds
of case** (12 controls, by mouse and by tap). Three aimed presses in 60 did not act within 30 s (a project's restoration from the menu at 640 × 360 by
mouse and at 320 × 568 by tap, and at 320 × 568 by mouse at 1.0). The probe presses a position it read while the row
was still being placed. The same probe misses 2 of 48 at `main`, where nothing is placed at all (`summary-aimed-at-main.txt`), and the
record reports 25 misses in 48 by tap at `8124f74` against 26 at the head. It is the probe's haste and not a button that
cannot be pressed: once at rest, 90 of 90 acted.

### 4.4 Accessibility [run; `outputs/view/`, `outputs/accept/`]

- **Keyboard.** Opened by Enter on the focused control, nothing is placed: no button changes ends, no space is
  added, no button is narrowed, in 20 cases at each version, and each case is identical to the same case at `8124f74`
  (20 of 20, compared at 0.9.1). Focus is on the safe button and in view; on the canvas's route at narrow sizes it is on the inspector's
  heading, as it was. The first review's keyboard part passes in every case (48 at 0.9.1, 24 at 1.0): Escape leaves an
  approval's confirmation open and closes a state's, the safe button closes by key and records nothing, and the acting
  button acts by key. My control that places for a keyboard's click as for a pointer's is caught by the candidate's M3.
- **Order.** The order of the two buttons in the document is the acting button, then the safe one, at every place,
  whichever end each is shown at; the group has its role and its label. This is as at `8124f74`.
- **Target size and text.** Neither button is less than 44 px high at any place. No button's text is cut at any place
  in any of the five settings of the text. The acting button is narrowed to no less than 96 px; where it is narrower
  than that (84 px at the least, at 280 px wide) that is its own width, and its words run to five lines there, as at
  `8124f74`.
- **In view.** Section 6.
- **The question.** At six of the canvas route's places on screens 280 to 300 px wide and 500 to 568 px high, part of
  the confirmation's question is under the inspector's tabs where at `8124f74` it was not (up to 51 px of it), with
  both buttons in view; and at four of the menu's restoration places with another typeface only. The record says six
  of 354, and "wider text brings it to 320 px once". It is a cost of keeping both buttons in view on the smallest
  screens, it is disclosed, and the question is read by scrolling up.
- **Not established.** A screen reader, switch access, a real keyboard on a phone, and the browser's own zoom. All are
  A8's.

### 4.5 One limit the record does not state: the page shown smaller [run; `outputs/edge/summary-reach.txt`]

The reach is 16 px **of the screen**, whatever the page's scale. With the page's lengths scaled by the CSS `zoom`
property on the root, the reach stayed 16 to 16.5 px on the screen at 0.67, 0.8, 1, 1.25 and 1.5, while a 36 px gap
is 24.1 px on the screen at 0.67 and 28.8 px at 0.8. Below about 0.89 the gap is less than twice the reach. So with the
page zoomed out, the protection of section 4.1 is not shown to hold. This is a stand-in measurement: emulation does
not offer the browser's own page zoom, and I did not tap the application at a reduced scale. It is an addition to A8
(section 12), not a defect of the revision: zoomed in, where a person who needs larger targets would be, the gap grows.

## 5. Failing first, the negative controls, and the conditions not shown necessary (point 3)

### 5.1 Failing first [run; `outputs/candidate-spec/failing-first-edge-tests-at-8124f74.txt`]

The 170 lines the revision adds to `e2e/composer-inspector-safety.spec.ts`, run against my own build of `8124f74`.
**31 of the 37 new tests fail in each version (62 of 74), each on the assertion it was written for**: E1, 6 of 6, "to
the side, by more than twice the browser's reach"; E2, 8 of 8, "tapped twice"; E3, 11 of 15; E4, 5 of 6; E5, 1 of 2.
The six that pass at `8124f74` are at sizes where the two were already far apart there (E3 at 1,440 × 900, 640 × 360
and 844 × 390 on the Sample and at 320 × 568 in a project; E4 at 844 × 390; E5 at 640 × 360). They are checks that
those sizes stay so, not tests of the fault. The record's section 45 says the same: 31 fail at each version, and "what
passes there are the places already far enough apart". No line of the spec is removed, so every earlier test stands
as it was accepted.

At the revised head the whole spec passes: 364 of 364, 182 in each version.

### 5.2 What the tests see [read]

The new tests measure where the buttons stand (E1, E3) and tap for real (E2, E4, E5). They do not press with a 16 px
contact from 15 px outside the edge: E4's furthest tap is 8 px outside and E2's and E5's 12 px. My probe covers to 15 px
(section 3.2), and found nothing there. E3's check that the question is not under the tabs applies from 320 px wide and
above 500 px high, which is where the record says it holds.

### 5.3 The controls [run; `outputs/controls/builds.txt`, `outputs/candidate-spec/summary-controls.txt`]

I applied each of the candidate's seventeen control diffs, unedited, to the revised head, built it, and ran the edge
tests and the earlier tests that bear on it against the build, at 0.9.1. (The candidate ran both versions.)

| Control | Takes away | My run | The record |
|---|---|---|---|
| t1, t2 | The distance: 6 px and 8 px again | Caught: 14 of 29 and 17 of 50 fail, on the distance and on "tapped twice" | Agrees |
| t3, t4 | 18 px in place of 36 | Caught: 10 of 29 and 14 of 50, the same assertions | Agrees |
| t5 | The buttons may change ends, in two of the steps | **Not caught**, 50 of 50 pass | Agrees: "the control was too weak" |
| t5b | The buttons may change ends, in any step | Caught: 12 on "to the side" and "in no column" | Agrees |
| t6 | The acting button made narrower | Caught: 1, a project at 640 × 360, "to the side of it" | Agrees |
| t7 | The order that shares no column | Caught: 3, the canvas, "in no column of it" | Agrees |
| **t8** | Space added over or under | **Not caught by the tests**, 50 of 50 pass | Agrees. The first review's timing probe catches it, as the record says, and did in my run (section 7.2) |
| t9 | The panel scrolled to raise the buttons | Caught: 3, the canvas, "wholly in view" | Agrees |
| t10 | Whether the buttons and the question are in view | Caught: 4 | Agrees |
| t11 | Placed again while the page settles | Caught: 22, among them "tapped twice" and "pressed twice" by mouse | Agrees |
| t12 | The panel scrolled by what it does not show | Caught: 1, the canvas | Agrees |
| t13 | Whether the question is below the tabs | Caught: 4 | Agrees |
| **t14** | The panel scrolled only once the page has settled | **Not caught**, 50 of 50 pass | Agrees: "by nothing" |
| t15, t16 | The correction's own first and second forms | Caught: 7 and 3, on "wholly in view" and the question | Agrees |

Five further failures, in t5b, t6 and t11, are a `TypeError` in E4's own helper before any assertion (the tap just
above the item presses Create draft). I do not count them, and neither does the record.

**The controls are sound, and the record reports them as they are, the three that are not caught included.** Fourteen
of seventeen are caught on the assertion for the part taken away.

Three more of my own, each one line:

| Control | Takes away | Result |
|---|---|---|
| kbd | Nothing is placed for a keyboard's click | **Caught** by M3 |
| narrow24 | The least width of a narrowed acting button, 96 px, made 24 | **Not caught by any test.** In my sweep it shows: the button is narrowed to 59 to 79 px with its words on five lines at 39 of 326 places. So the 96 px floor does something a person would see, and no test holds it |
| nofit | That a narrowed button's words must still fit | **Not caught by any test, nor by my sweep**: 5 of 326 places rest differently, which is fewer than differ between two runs of the unchanged head (below) |

### 5.4 t14, the condition whose necessity is not established [run; `outputs/view/summary-t14-against-run-to-run.txt`, `summary-processor-slowed.txt`]

The placement runs over six animation frames, and scrolls the panel only in the last three (`left <= PLACED`). Control
t14 scrolls it in all six. The record says that no test, sweep or timing probe tells the two apart, that 118 of 354
places "rest a little differently, none of them closer", and that the condition "is kept as built; taking it out would
be a simplification, not a correction".

What I measured:

- **The head's own resting places are not the same from one run to the next.** The same sweep of the unchanged head,
  run twice, rests at a different distance at 99 of 863 places: at 76 by 1 px or less, at 23 by more (up to 341 px
  further, up to 86 px closer). Almost all are a restoration opened from the version menu on the Sample. Where the row
  comes to rest depends on how the frames fall.
- **Against that, t14 differs more.** t14 rests more than 1 px differently from the head at 58 and 53 of 838 places in
  two comparisons, 44 of them in both and not between the head's two runs. At 10 or 11 of those places t14 rests
  **closer** than the head, by 4 to 92 px; at 43 to 47, further. So "none of them closer" does not hold in my sweep.
- **Nothing that a criterion measures changes.** With t14 the least distance is 36.0 px, as at the head; a button is out
  of view at the same one place; the question is partly under the tabs at the same 130. With the processor slowed six
  times, 80 places each: least 36.0 px for both, nothing out of view for either.
- In the timing probe: section 7.2.

**Assessment.** The condition changes where the row comes to rest at about one place in twenty, mostly for a
restoration from the menu, and changes nothing that the acceptance criteria or my probes measure. Its necessity is not
established by me either. It does no harm that I can find: with it the head meets every criterion at every place
measured, and so does the build without it. It is therefore **not a defect and not a condition of acceptance**. It is
a line of placement logic that no test holds, beside two more of the same kind (the 96 px floor, which is visible but
untested, and the words-must-fit check, which is neither). The record is candid about t14 and TR1-AC4 is marked "in
part" for it; that is accurate. I record two things for the consolidated confirmation correction, which will work in
this file: each of the three should gain a test that fails without it, or be removed; and the resting place should
not vary from run to run on an unchanged build, because a placement that depends on how the frames fall is the kind of
thing a slow device turns into a difference (A8, section 12).

## 6. The narrow-screen clipping (point 4)

### 6.1 What went wrong on the way [read, run]

The correction was built three times. The first form (`0a3bd60`) kept the 36 px by adding space, and at some sizes
that put a button below what can be seen. The second (`7eb401c`) asked whether both buttons are in view only when it
had moved them. CI failed at `7eb401c` and at the documentation commit after it, `94f7b9c`, on one test at both
versions: E3 at 280 × 653 on the Sample, "both buttons are wholly in view". The third form (`41b3a5f`) is the head's.
The candidate keeps the first two forms as controls t15 and t16.

### 6.2 The three forms measured the same way [run; `outputs/view/`]

My view probe at ten sizes where it goes wrong (280, 300 and 320 px wide by 500 to 653 high, 375 × 548 and
640 × 360), with the text as it is, in another typeface and with wider letters for the two earlier forms, and with
the text as it is, in another typeface and with WCAG 1.4.12 spacing for the two heads:

| Build | The canvas's Restore approval…: a button not wholly in view | The menu's routes |
|---|---|---|
| `8124f74`, the reviewed head (16 sizes) | 13 of 60 places, by up to 115.5 px | 0 of 293 |
| First form (t15) | **45 of 105 places**, by up to 151.5 px | 2 of 159, a project's withdrawal at 640 × 360 |
| Second form (t16) | **17 of 105 places**, by up to 88.9 px | 0 of 159 |
| **Final form, the revised head** | **0 of 60 places** at those ten sizes; over all 37 sizes 1 of 192 (the wide, short window, below); 0 of 44 at 1.0; 0 of 71 with letters wider or closer | **0 of 212** at those sizes; 0 of 646 over all 37; 0 of 183 at 1.0; 0 of 287 with letters wider or closer |

"In view" here is strict: inside what is seen of the panel, below its sticky tabs, inside the window, and on top at
five points of the button.

**The final form resolves the clipping it introduced, and it is better than the head I reviewed**, where the canvas's
button could already rest with its foot out of view at 13 of 60 places. I did not measure that in the first review
(LIMITATIONS.md, section 2); the record's section 45 gives it as 18 places at `8124f74`.

One place remains, and it is not the revision's. In a wide, short window (900 px wide, 355 to 400 px high) the
canvas's acting button can rest 8.7 px below the window at certain scroll positions. I looked for it at 4, 8 and 40
scroll positions at each of four such sizes: 3 of 8 places and 5 of 57 at the revised head, **and the same places by
the same amounts at `8124f74`** (`summary-wide-short-window.txt`). The record says the button "can still rest up to
9 px below the window, 400 px and more to the side: exactly as at `8124f74`, and not changed". That is right.

### 6.3 What else the narrower layout costs [run]

- **The Playground at 280 to 320 px wide.** The page is wider than the window there and scrolls sideways (by 46, 26
  and 6 px at 280, 300 and 320 px with the page's own text), and with a wider typeface the withdrawing button's right
  edge is past the window. Both are the same at `8124f74`: the button's right edge is where it was, and the 30 px the
  gap gained were taken from the two halves (the button is 109 px wide where it was 124, its words on two lines at
  both). Inherited, and not made worse.
- **No sideways scrolling in the inspector's panel** at any place, and no text cut.
- **The question under the tabs** at a few places on the smallest screens: section 4.4.

## 7. The two limits that remain (point 5)

### 7.1 A scroll between the two presses [run; `outputs/accept/summary-scroll.txt`]

The first review's part SC, unedited, at the revised head: after one press it sweeps the scroll position of what holds
the confirmation and finds where the acting button comes under the place that was pressed; then it turns a real wheel
by that much and presses again.

| The scroll that does it | First review, `8124f74` (30 cases) | Revised head (89 cases): the least, case by case | The record, section 47 |
|---|---|---|---|
| Restoration from the menu, space added, upright phone | 12 to 92 px; 12 to 13 px at the least | **39 to 41 px** at the least (9 cases) | 39 to 155 px |
| Restoration from the menu, otherwise, upright phone | 33 to 248 px | 48 to 81 px at the least (4 of 5 cases; at 540 × 720 no scroll does it) | 50 to 248 px |
| Withdrawal from the menu, upright phone | 69 to 343 px | 52 to 246 px at the least (13 of 14 cases; not at 540 × 720) | 69 to 343 px |
| A phone held sideways, or a wide window | At no position | **At no position**, 38 cases | Never |
| Restore approval… on the canvas, every size | At no position | **At no position**, 23 cases | Never |
| By the page's own scroll | Never | Never | Never |
| By a change of the window's height | 1 case: 2 of 21 points, 40 or 56 px shorter | 1 case of 89: the Sample's restoration at 344 × 882, 56 px shorter, 3 of 21 points | None |
| Then pressed again for real | Acted, 16 of 16 | **Acted, 26 of 26** | Still acted, 16 of 16 |

**The record describes this limit accurately.** Its least figure, 39 px, is mine. My larger set of sizes finds the
other two classes beginning a little lower than it says (48 and 52 px against 50 and 69), and one case in 89 reached
by a shorter window where it says none; these are differences of sample, and I list them in section 9.4.

The revision makes the limit smaller: the least scroll that brings the acting button under the pressed place is
**three times what it was** (39 px against 12). It is otherwise what the first review judged: it needs a deliberate
scroll, in one direction, between two presses on an upright phone, after opening the confirmation from the version
menu; it is not a repeated press at one place; and when it is done, the press acts. I judged it not a material
unresolved defect then and nothing here changes that. It is retained, with its size stated, and A8 has it for the
browser's own bars and the on-screen keyboard moving the page between two presses (section 12).

### 7.2 The moment after the press: the rapid second press (F-7) [run; `outputs/window/`, `outputs/accept/`]

**What it is.** When a version-menu item is pressed on an upright phone, the menu closes, the panel opens and the
confirmation is drawn where the item was, before it is placed clear. For about 12 ms the acting button is under the
place that was pressed. The first review found it (F-7), could not make a tap land in it, and asked that the record
state it. The revision was not asked to close it.

**The passage, measured alone on both builds** (the first review's probe, unedited; six mouse cases and two tap cases
at each):

| | `8124f74` | Revised head | Control t8 (no space added) | Control t14 |
|---|---|---|---|---|
| Acting button under the pressed place, after the click | from 11 to 25 ms | from 10 to 24 ms (to 35 ms once) | from 12 to 40 ms | from 11 to 24 ms |
| Longest unbroken span | 10 to 13 ms | 10 to 13 ms | **23 to 28 ms** | 7 to 12 ms |
| A second **mouse** press released at once: its click on the acting button | 9 to 13 of 36 a case; **67 of 216** | 9 to 12 of 36 a case; **61 of 216** | 20 and 21 of 36 | 10 and 10 of 36 |
| The same, held 40 or 80 ms | 0 of 432 | 0 of 432 | 0 of 144 | 0 of 144 |
| The same for real, one a case | **acted, 6 of 6** | **acted, 6 of 6** | acted, 2 of 2 | acted, 2 of 2 |
| A second **tap**, lifted at once: its click on the acting button | 0 of 72 | 0 of 72 | **2 of 36**, and for real it acted | 0 of 36 |

**Not closed, and no worse**: the record's words, and they are right. The passage is the same length on both builds
and a mouse press released in the same instant lands in it as often (61 against 67 of 216, within what two runs of one
build differ by). It takes a second press that begins within about 25 ms of the first and is released at once; a press
held 40 ms never landed.

**The space added over or under the row is what keeps the passage short.** Without it (t8) the passage is twice as
long, the mouse lands twice as often, and a tap lands. No test in the spec fails for t8; this probe does. The record
says so, and TR1-AC4 is marked "in part" for it. That is accurate, and it means that one part of the correction is
held only by a probe that is not in the repository's tests.

**By tap, and the record is right that a tap can do it.** The record adds what the first review did not see: two of
Playwright's own taps, each lifted in the instant it lands and sent one straight after the other, confirm on upright
phones, in 10 of 12 runs at `8124f74` and 8 of 12 at the revised head; with 60 ms or more between them, never.

I reproduced it with the first review's own part DT, unedited, run alone, four times over, on three menu routes at
320 × 568 and 360 × 640 (`summary-repeated-four-times-over-by-run.txt`):

| | `8124f74` | Revised head |
|---|---|---|
| Two taps with nothing between them: the approval was restored or withdrawn | **in 7 of 24 runs** | **in 6 of 24 runs** |
| Two mouse presses with nothing between them | in 0 of 24 runs | in 0 of 24 runs |
| Pairs with 60, 150 or 1,000 ms between, five presses at 90 ms, four at 250 ms; mouse and tap | 0 of 451 trials | **0 of 462 trials** |

Each one that acted was the first pair, at the item's edge nearest where the button passes. The two builds do not
differ. The first review ran this part beside other work and saw none; run so again in this review it again saw none
by tap, and one by mouse (below). The passage is short enough that whether a probe finds it depends on what else the
machine is doing, which is a reason to trust the larger count and not the smaller.

My own two-tap probe (`probes/zz-accept2-instant.spec.ts`) did **not** find it, on either build: 0 of 432 pairs and
0 of 48 of Playwright's own tap twice, at each; with the processor slowed four times, 0 of 288 and 0 of 32 at each. In
it the second touch reaches the page 17 to 39 ms after the first click and its click lands on the confirmation's own
box, beside the button. Its recorder listens at the window and measures on every event, and I cannot exclude that this
moves the timing. I set it aside: the unedited probe finds what the record reports.

**One line of the record's table is not borne out, in a small way.** Section 47's row "Repeated for real" says "By
mouse never" at the revised head. In this review's first run of that part, beside other work, one of 463 repeated
presses on these controls acted: a second mouse press with nothing between the two, on the menu's Restore approval…
for the Sample at 320 × 568, restored the approval. Run alone, none did in 24 runs on either build. It is F-7's
passage and nothing else, and the record's own paragraph on F-7 says that a mouse press released at once can do it.

**With the processor slowed six times**, the same probe alone on one route, three cases a build
(`summary-moment-after-the-press-processor-slowed-6-times.txt`): the confirmation is drawn 58 to 141 ms after the
click; the acting button is under the pressed place in 1 to 3 of 5 presses, about 80 to 120 ms after the click, for
8 ms or less at a time as sampled; a second press began on it in 0 to 8 of 36 trials, 73 to 170 ms after the first
click; and **the click landed on it in none, on either build**, 0 of 324 each, by mouse or by tap, held or not. So on
a slow processor the passage does not grow with the delay. It comes later, at a time when a quick second press could
begin, and it is too brief here for the press to finish on the button. The record's runs at four times found 4 of 21
acting on each build, by a mouse press released at once. The two readings are of different slowings and I do not
reconcile them; both say the builds are alike, and neither is a real device.

**Judgment.** F-7 is a real passage, on both builds, of about a hundredth of a second on this machine. To land in it
a second press must begin within about 25 ms of the first click and end at once: a mouse press released in the same
instant, or two taps sent with nothing between them. With 60 ms between the presses nothing acted in 913 trials on the
two builds, and a press held 40 ms never landed. I did not measure a person; a double tap made by hand ordinarily
leaves more than 60 ms between its two contacts, and that is the ground, a general one, for not calling this an
ordinary tap. What I cannot say is how the passage behaves on a slow phone, where it comes later and where the
emulation of a slow processor gave two different answers.

The record describes it accurately: "not closed by this revision, and no worse", by mouse and by tap, never at 60 ms
or more. It is **not a material unresolved defect of this revision**, which was not asked to close it and has not
changed it. It is **rightly retained under A8**, for a real, slow device, by mouse and by tap (section 12). I add one
recommendation: since the consolidated confirmation correction will work on these same confirmations, it should close
the passage by design, so that the acting button is never drawn under the place that was pressed, and not leave it to
be measured on devices.

## 8. IS-RL-16 (point 6)

### 8.1 What the record says [read]

Section 49 of the record raises it as new and for the owner: the inspector's own Withdraw approval… and Restore
approval…, whose placement the first review accepted on taps inside the control, still act when tapped twice from
just **outside** their edge, at 320 × 568, 360 × 640 and 375 × 548. Its table has a third row: "**Remove…** (F-5) |
126 px or more | Never". Nothing is changed for it, "because these three were not to be reopened".

The candidate found this, not I. My first review's probe tapped only inside the control, and its sentence that the
inspector's controls "held against every contact I tried, to 32 px" is true only of such taps.

### 8.2 What I measured [run; `outputs/edge/summary-by-kind.txt`, `summary.txt`]

The edge probe of section 3.2 on the inspector's own three controls, at the revised head in both versions, at
`8124f74` in both versions, and at `main`.

| Control | Acting button, to the side | Tapped twice from outside the edge, it acted at | At `8124f74` | At `main` |
|---|---|---|---|---|
| **Withdraw approval…** (IS-RL-1) | 18 px; 29.8 px at 375 px wide | **320 × 568**: Sample, 16 px contact 3 to 12 px outside (at 1.0, a 1 px contact 9 px outside); a project, a 1 px contact 9 px outside. **360 × 640, a project**: a 1 px contact 9 px outside (at 1.0; at 0.9.1 that case was run at `8124f74` only, and acts there). **375 × 548**: Sample, 16 px contact 15 px outside | The same, case for case, wherever both were run | The withdrawing button stands where the control was: any second tap on it acts |
| **Restore approval…** (IS-RL-7) | 29.8 px | **320 × 568, 360 × 640, 375 × 548** on the Sample; **360 × 640 and 375 × 548** in a project: 16 px contact 15 px outside | The same | As above |
| **A state's Remove…, where other states depend on it** (F-5) | **18.3 px**; 22.9 px at 375 px wide | **280 × 653**: 16 px contact 3 px outside. **320 × 568**: 16 px contact 3 to 6 px outside. **360 × 640**: a 1 px contact 9 px outside, and a 16 px contact 3 to 12 px outside. Both versions at 320 and 360 | The same at 320 and 360 (280 not run there) | As above |
| A state's Remove…, where nothing depends on it | 126 px or more | Nowhere, at 5 sizes | Nowhere | Not run |

Not at 375 × 548 for Remove… (the two rows do not share a height there), not at 390 × 844, and not on a phone held
sideways or in a wide window for any of the three. A tap that lands on the control itself acted nowhere, which is
what the first review accepted and is not reopened.

For real, at the revised head: Withdraw approval… withdrew in 6 of 24 attempts, Restore approval… restored in 7 of
23, and Remove… removed the state in 6 of 18 where other states depend on it. An attempt is made at the nearest
position at which a second tap had landed, so each case that could act did.

### 8.3 The record's classification is incomplete in one row that matters

**The row for Remove…, "Never", is not right.** It is right where nothing depends on the state. Where other states depend on
it the confirmation's acting button is "Remove it and update 3 declarations", it is 18.3 px to the side (the record's
own section 10 gives that figure), and **two taps from just outside the control's edge remove the state at 280, 320
and 360 px wide**. At 360 × 640 it takes no finger-wide contact: a 1 px contact 9 px outside the edge does it.

The record's evidence does not contradict this; it does not reach it. The candidate's observation of this control
(`inspector-safety-revisions-evidence/observation/`) was made only with a state that nothing depends on, where the
button is 126 px away; and at five of its seven sizes, 320 × 568 and 360 × 640 among them, the first tap opened the
confirmation at none of the positions tried, so "never" there is the result of no trial.

It matters because of what is lost. A withdrawn approval is restored by Restore approval…, and a restored one is
withdrawn again. **A removed state with its dependants rewritten has no Undo**; the first review found none, and F-5
was made a mandatory correction before Pilot for that reason.

The row for Withdraw approval… is also short of one place: it acts at 360 × 640 in a project, by a 1 px contact.

### 8.4 Classification

| | Withdraw approval… | Restore approval… | A state's Remove…, with dependants |
|---|---|---|---|
| **Severity** | High in kind: an approval withdrawn without a second deliberate act | High in kind: an approval restored without one (the checks still run first) | **High: a state removed and three declarations rewritten** |
| **Reached by** | Two taps at one place just outside the control's edge, at the end nearest the acting button; a fingertip's contact, and at two sizes Playwright's bare tap | The same, 15 px outside, a fingertip's contact only | The same; at 360 × 640 a bare tap |
| **Where** | Upright phones 320 to 375 px wide | Upright phones 320 to 375 px wide | Upright phones 280 to 360 px wide |
| **Recoverability** | Recoverable: Restore approval… | Recoverable: Withdraw approval… | **None in the product** |
| **Default build (production)** | Not exposed | Not exposed | Not exposed |
| **Experimental build** | Exposed | Exposed | Exposed |
| **Local-only build** | Exposed | Exposed | Exposed |

The default build holds none of the workspace: built from `main` and from the revised head in one session it is the
same 30 files byte for byte (section 10.3), and production serves that build.

### 8.5 Inherited, or introduced by this increment?

**Inherited, and reduced by the increment; not introduced by it, and not touched by this revision.**

- At `main` the acting button of each of the three stands in the place of the control that was pressed. My probe at
  `main` acts in 22 of 29 cases at 280 to 375 px wide, by a tap inside the control's edge and by a 1 px contact up to
  6 px outside it. That is F-5, IS-RL-1 and IS-RL-7 as they were found.
- The increment, at `8124f74`, moved each acting button to the side: 18, 29.8 and 18.3 px. That removed the fault for
  every tap that lands on the control, which is what its tests and my first review measured. It left the band from
  which a tap outside the edge is given to the control and, repeated, to the button: 18 px is less than twice the
  browser's reach.
- This revision changed none of the three: no line of the state editor or of the inspector's approval confirmations
  is in its diff, and my results at `8124f74` and at `2ad50c5` are the same case for case.

So IS-RL-16 is what remains of the inherited fault under the layout the increment built and I accepted. It is
narrower than at `main` at every size. It is new as a finding, not as a behaviour. The record's account of the two
approval controls is accurate; for Remove… it is wrong, and the correction is section 8.3's.

**It is designated for the consolidated pre-Pilot confirmation correction, and I implemented nothing.** For that
correction's scope: all three controls, the state's Remove… first among them; the distance that held here is more
than twice the reach (36 px), in whichever direction the rows allow; tests that tap from outside the edge with a
16 px contact to 15 px, at 280, 320, 360 and 375 px wide, in both versions, with a state that others depend on.

## 9. The record (point 7)

### 9.1 IS-TR-2's items [read]

Section 48 of `INSPECTOR-SAFETY.md` corrects by addition, as asked. Each item I named is there, and each is right:

| Item | Section 48 | Checked against |
|---|---|---|
| IX-AC2 and IX-AC3 bounded by F-6 | "Met for the mouse, and for a tap 5 px or more inside the control. Not met for a tap at its edge" | The first review's section 6.2 |
| The moment after the press (F-7) | Stated, with the first review's figures; measured again in section 47 | Section 7.2 here |
| The size of section 34's scrolling limit | 12 to 92 px, 33 to 248 px, 69 to 343 px; acted 16 of 16; and that section 34 was wrong to name 640 × 360 | The first review's section 7 |
| "Four" intermediate CI failures | "Five, none intended: `afc0401` too" | The CI logs [read; `outputs/ci/runs.txt`] |
| The two Overview readings above the watch range | 1.737 at `1a94b73` and 1.734 at `e994782`, "watch-range excursions, not threshold failures" | The CI logs |
| The inventory's "clear at every place measured" | "Clear for the mouse only"; a data field's Remove is not clear by tap | The first review's section 12.3 |

It adds what I did not ask for: IX-AC4 (the canvas's button), IS-RL-11 at 360 × 640, and IS-RL-15 restated as an
observation whose cause is not established.

**History is kept.** `INSPECTOR-SAFETY.md` gains 189 lines and loses one, the sentence at its head that says where the
record stands, replaced by one that adds the review. `A6-DECISIONS.md` gains 14 lines and `ROADMAP.md` 4, and neither
loses any. No file is modified or deleted under the three sealed evidence directories of the increment, the
interaction-readiness evidence, or the three earlier reviews. My first review is in the pull request as the tree
`6d1716c3`, which is the tree I published [run; `outputs/identity/scope.txt`].

### 9.2 The intermediate CI failures [read; `outputs/ci/runs.txt`]

I read the runs. Red at eight commits of the branch, for three reasons, as the description says:

- Five, not intended, before `ef61734`: `e994782`, `a54e8d6`, `9d269c5`, `41964a8`, `afc0401`; one new test each; the
  tests' own helper (first review, section 9.4).
- One intended: `3b45afc`, the new tests without the correction.
- **Two in this revision, not intended: `7eb401c` and `94f7b9c`.** Each failed the same two tests, E3 at 280 × 653 on
  the Sample at 0.9.1 and at 1.0, and passed 1,581. They were the second form's clipping (section 6), found by the
  candidate's own test on CI's text metrics and not on the candidate's machine. The record's sections 45 and 50 say
  so. This is a test doing its work, and the failure is preserved in the record and not rewritten.

Green, first attempt, at `41b3a5f`, `f190e61` and the exact head. CI ran at five of the revision's nine commits, the
heads of its five pushes. It did not run at the commit that adds the tests alone (`ef1f61c`), so the new tests' failing
first is shown by the candidate's runs and by mine (section 5.1) and not by a red run in CI.

### 9.3 The Overview readings [read]

| Head | Overview ratio | Recorded in |
|---|---|---|
| `1a94b73` | 1.737 | Section 48 |
| `e994782` | 1.734 | Section 48 |
| `8124f74` | 1.691 | Section 48 |
| `7eb401c`, `94f7b9c` | 1.636, 1.557 | Section 50 |
| `41b3a5f` | **1.702** | Section 50: "a third watch-range excursion" |
| `f190e61` | 1.671 | The description |
| **`2ad50c5`, the exact head** | **1.784** | **The description only** |

The watch range is 1.40 to 1.70 and the limit 2.1; neither is changed, and the files that name them are unchanged
since `8124f74`. Four readings in this pull request are above the range. The highest is the exact head's, and it is
recorded only in the pull request's description, because a commit that recorded it would move the head; the record
says so. That is honest, and it leaves the highest reading outside every checksummed file. **It is recorded here**
[read: run 51360953620, `"overview":1.7836530710957679`], and it should be carried into the record at the next commit
that touches it. Nothing in this revision draws the Overview, the same code read 1.671 one run earlier, and the strip
read 1.011 against a limit of 1.35. I do not read a regression into it. I do note that the last five readings are
1.56 to 1.78 and that the range's upper edge is now crossed about as often as not.

### 9.4 Where my measurements differ from the record's new sections

None of these is a condition. The first is an error of statement; the rest are differences between two samples.

| Record | Says | I measured |
|---|---|---|
| Section 49, IS-RL-16 | Of a state's Remove…: "Never"; two controls | **Three controls.** Remove… acts where other states depend on it, at 280, 320 and 360 px wide (section 8.3) |
| Section 49, IS-RL-16 | Withdraw approval… at 320 × 568 and 375 × 548 | Also at 360 × 640 in a project |
| Section 48, IX-AC4 | The canvas's button at `8124f74`: at 320 × 568, with a 16 px contact at its corner | Also at 280 × 653, and at both by a 1 px contact 3 px outside the edge. Corrected at both |
| Section 46, t14 | 118 of 354 places rest differently, "none of them closer" | 10 or 11 of 838 rest closer, by 4 to 92 px; none under 36 px. And the unchanged head itself differs between two runs at 23 places (section 5.4) |
| Section 47, repeated for real | "By mouse never" at the revised head | Section 7.2 |
| Section 47, a scroll between presses | 39 to 155 px, 50 to 248 px, 69 to 343 px; by a shorter window: none | 39 px at the least, as it says; in my 89 cases the other two classes begin at 48 and 52 px; one case of 89 by a window 56 px shorter (section 7.1) |

## 10. What is preserved (point 8)

### 10.1 Previously accepted behaviour [run; `outputs/accept/`, `outputs/candidate-spec/`, `outputs/regression/`]

- **The whole inspector-safety spec** at the revised head: 364 of 364, with no line removed since `8124f74`. It holds
  the tests for F-5, IR-RL-5, IS-RL-1, IS-RL-7, IS-RL-8 and IS-RL-6 that the first review accepted.
- **IR-RL-5.** The first review's walk under the tabs, unedited, at 15 sizes: no keyboard stop under the tabs in any
  of 30 walks, with the same counts as the first review at every size the two share; the controls put partly under
  the tabs and pressed behave as they did (`summary-walk.txt`).
- **F-5, IS-RL-1, IS-RL-7 for a press on the control.** The first review's hazard map on the inspector's own
  controls: 846 places at 7 sizes, the acting button under the pressed box at **none**, the distances 18, 18.3 and
  29.8 px as before. Its repeated presses for real, by mouse and by tap, at 0.9.1 and by mouse at 1.0: **nothing acted**
  on any of the inspector's own controls (741 presses), and the authority's record was unchanged. What section 8 adds
  is a tap from outside the edge, which that review did not try.
- **Deliberate confirmation, cancellation, the keyboard:** sections 4.3 and 4.4.
- **Approval semantics; state and dependency semantics.** No handler is in the diff. What the authority records after
  each act is what the first review read: withdrawing the Sample's approval raises the generation and adds one
  withdrawal; restoring it runs the checks, adds the approval and one line of history and clears the withdrawal; a
  project's approval stands on the device and its withdrawal and restoration change no approvals of the authority's;
  removing a state that others depend on leaves the one that depended on it, rewritten. Identical in each of the 24
  kinds of case compared, and at 1.0.
- **N-10** is as it was: at A2UI 1.0 at 320 × 568, five presses 90 ms apart on Withdraw approval… end on Test in
  Playground and open it. Nothing is withdrawn. The first review recorded it; it is not destructive.
- **The earlier interaction specs** (readiness, interaction, states, withdrawal, Playground, recovery UX, A6-3b
  recovery), both versions: **211 of 211**.
- **Unit tests** of the composer, in a clean worktree at `2ad50c5`: **2,419 of 2,419 in 121 files**, run alone as CI
  runs them; `confirm-place.test.ts` 4 of 4. A first run beside two browser queues failed two tests, one by a 5 s
  timeout and one on a value read while work was pending; neither file is changed by the pull request, and both pass
  alone (`outputs/regression/unit-composer.txt`; LIMITATIONS.md, section 3).

### 10.2 Exact-head CI [read; `outputs/ci/runs.txt`]

Run 51360953620, on `2ad50c5b02abbf808ce644b6177c887cfb2e3c7e` merged into `main` at `a7094c0`, first attempt:
**success**. Both jobs that ran succeeded; `production-hosted-ai-off` is skipped on a pull request, as before. Unit
suites passed in every package. Browser suites in the workflow's order: 109, 131 and 90 passed; the experimental suite
**1,587 passed, 5 skipped**, the same five; 69 and 10 passed. Strip 1.011, Overview 1.784 (section 9.3).

### 10.3 Artifact isolation [run; `outputs/isolation/`]

I built the default, experimental and local-only artifacts at the revised head. The deployment guards pass, and the
default artifact's 30 files hold none of the 138 markers of the experimental workspace.

Built in one session, **the default artifact from `main`, from `8124f74` and from `2ad50c5` is the same 30 files, byte
for byte**. (My first review found three small chunks differing between `main`'s default build and the head's and
called them build identifiers. Rebuilding `main` again shows the same three chunks differing between two builds of
`main` itself: it was the build session and not the source.) The experimental and local-only artifacts differ from
`8124f74`'s in the workspace's module, where the correction is, in the chunk loader, and in the same three small
chunks; I did not rebuild that pair in one session.

### 10.4 Evidence integrity [run; `outputs/identity/manifests-at-head.txt`]

From a clean extract of `2ad50c5`: 65 checksum manifests; **64 verify in full**, among them the revision's evidence
(276 of 276) and my first review as preserved (207 of 207). The other is `a6-2-evidence/main-ci-failure`, 27 of 28,
inherited unchanged from `main` and noted in every review since.

### 10.5 Production [read, GET requests only; `outputs/production/`]

Read at 16:55 UTC and again at 21:02 UTC on 23 December; the two reads are identical. The serving deployment is
`ab486c29`, version `c52fc021` at 100 %, created on 22 December at 12:38 UTC from `main`, before this revision
existed. Hosted AI and the operator log are off, there is no database, and the authority's endpoints answer 404. Of
the 30 files of the default artifact I built from the revised head, production serves 27 the same but for the build's
own identifiers; two, the page's and the main chunk, are the same size and differ in module numbers; and one, the
layout's chunk, is not served under my build's name. The same three are so for the artifact I built from `main`, and
they are the three that differ between any two build sessions here. No served file carries any marker of this
increment. Every version uploaded since is a preview with a branch alias and none is deployed. The
pull request has changed nothing that is served, and merging it would not change the default artifact (section 10.3).

### 10.6 The pull request [read; `outputs/identity/pr-state.txt`]

At the start (16:53 UTC) and at the end, before this review was committed (21:01 UTC): open, draft, not merged, head
`2ad50c5b02abbf808ce644b6177c887cfb2e3c7e`, base `main` at `a7094c0`, 35 commits, no review, no review comment, and
one comment, a bot's, from 22 December. I pushed nothing to its branch and wrote nothing on it.

## 11. Findings

| | What | Class | Material | Section |
|---|---|---|---|---|
| **F-6** | Two taps at the edge of the Playground's withdrawal, of a version-menu item or of the canvas's Restore approval… withdrew or restored an approval | **Resolved** | — | 3 |
| IS-TR-1 | The correction, with tests that fail first and press at the edge | **Met** | — | 3, 4, 5 |
| IS-TR-2 | The record corrected by addition | **Met** | — | 9.1 |
| F-7 | For about 12 ms after the press, on upright phones, the menu's acting button is under the pressed place. A mouse press released at once lands in it; so do two taps with nothing between them (6 of 24 runs; 7 of 24 at `8124f74`); nothing with 60 ms or more between | A retained limitation, the same on both builds; accurately described | **Not a material unresolved defect of this revision.** A8; to be closed in the consolidated correction | 7.2 |
| IS-RL-6's limit | A scroll of 39 px or more between the two presses, on an upright phone, after opening from the menu, brings the acting button under the pressed place, and a press there acts | A retained limitation, a third of its former size; accurately described | **Not a material unresolved defect.** A8 | 7.1 |
| **IS-RL-16** | The inspector's own Withdraw approval…, Restore approval… **and a state's Remove… where other states depend on it** act when tapped twice from just outside their edge, on upright phones 280 to 375 px wide | **Inherited**; narrowed by the increment; not touched by this revision. Experimental and local-only builds; not the default build | **Material to Pilot; not a condition here.** For the consolidated pre-Pilot confirmation correction, as designated. Remove… is not recoverable in the product | 8 |
| N-12 | Section 49 of the record says of a state's Remove… "Never", and names two controls. It acts where other states depend on the state. Withdraw approval… also acts at 360 × 640 in a project | An inaccuracy of the record, in the classification of IS-RL-16 | **Yes, to the scope of the consolidated correction.** Not a condition; corrected here | 8.3 |
| N-13 | The scroll that waits for the page to settle (t14), the 96 px floor and the words-must-fit check are held by no test; the space added over or under (t8) only by a timing probe outside the repository's tests | Untested placement logic; harmless as measured | No. Tests or removal in the consolidated correction | 5.3, 5.4, 7.2 |
| N-14 | On an unchanged build, the row rests at a different distance from one run to the next at about 3 places in 100; always 36 px or more away | A property of the placement; not in the record | No. A8 | 5.4 |
| N-15 | With the page shown smaller than about 0.9 of its size, 36 px is less than twice the tap's reach on the screen | A limit of the 36 px; measured on a stand-in | No. A8 | 4.5 |
| N-16 | The exact head's Overview reading, 1.784, is above the watch range, the highest in the pull request, and recorded only in the description | A watch-range excursion, not a threshold failure | No. To be carried into the record | 9.3 |
| N-17 | Five more lines of the record's new sections differ from my measurements (the canvas's fault at `8124f74`; t14 "none of them closer"; "by mouse never"; two scroll ranges; "none" by a shorter window) | Differences of sample | No | 9.4 |
| N-18 | At some of the smallest screens the confirmation's question is partly under the tabs after placement where it was not; the Playground's page scrolls sideways at 320 px and less, as before | A disclosed cost; an inherited condition | No | 4.4, 6.3 |
| N-10 | At A2UI 1.0 at 320 × 568 repeated rapid presses on Withdraw approval… open the Playground | As the first review recorded; not destructive | No | 10.1 |
| IS-RL-10 | A second press removes a project for good, in production's build | Inherited; outside this review | **A separate priority production correction** | 12 |
| IS-RL-11 to IS-RL-15, N-9, IS-RL-9 | As the first review left them | Outside this review | The owner's | 12 |

## 12. A8, the thresholds and the deferred obligations

**A8 is retained in full and not begun.** Everything measured here is one desktop Chromium with emulated touch. The
16 px reach on which the 36 px rests is that browser's; another browser's, or a real phone's, may be more.

The record's section 49 keeps every A8 obligation, among them the three the first review added (10: a tap at a
control's edge on real devices; 11: the moment after the first press on a real, slow device; 12: the browser's own
bars and the keyboard moving the page between two presses). I confirm those three as still owed, with what this
review changes in them:

| A8 item | After this revision |
|---|---|
| 10. A tap at a control's edge, on real devices | Still owed, now against 36 px for the Playground, the menu's items and the canvas's button, and against 18 to 29.8 px for the inspector's own three controls until IS-RL-16 is corrected. Whether a real browser reaches further than 16 px decides whether 36 px is enough |
| 11. The moment after the first press, on a real, slow device | Still owed, by mouse and by tap (section 7.2) |
| 12. The page moving between two presses | Still owed; the least scroll is now 39 px and not 12 (section 7.1) |

And two additions:

| | |
|---|---|
| **13. The page shown smaller than its natural size.** | With the page zoomed out below about 0.9 the 36 px is less than twice the reach on the screen (section 4.5). To be tried with the browser's own zoom and with a phone's display-size setting |
| **14. Where the row comes to rest on a slow device.** | On an unchanged build the resting place differs from run to run at about 3 places in 100 (section 5.4), always 36 px or more away here. On a device whose frames fall differently it should be measured, not assumed |

**The performance thresholds are unchanged**: the strip's limit 1.35 and the Overview's 2.1, and the 1.40 to 1.70
watch range. Nothing was recalibrated. The exact head read 1.784 (section 9.3).

**Every deferred finding is preserved** as the first review's section 14 left it, and nothing in this revision
implements or closes any of them: IS-RL-2 to IS-RL-5, IS-RL-9, **IS-RL-10 to IS-RL-14**, N-9 (a data field's Remove by
tap), N-10, IS-RL-15 (an unconfirmed reliability observation, cause not established), the interaction-readiness
reviews' deferred items, and the reliability checkpoint, A7 and A8 themselves. **IS-RL-10 remains a separate priority
production correction**: it is the one of these that the default build, which production serves, exposes. IS-RL-11
remains a required correction outside this pull request. I implemented none of them.

## 13. What remains, and whose it is

| What | Whose |
|---|---|
| Whether to accept this verdict, and when pull request #200 leaves draft | The owner |
| **IS-RL-10**: a separate priority production correction, needing its own authorization | The owner |
| **IS-RL-16**, in the consolidated pre-Pilot confirmation correction: **all three of the inspector's own controls, a state's Remove… where other states depend on it first** (section 8) | The owner to authorize; not begun |
| In the same correction, since it works in the same file: a test for each of the three lines of placement logic that none holds, or their removal; a resting place that does not vary on an unchanged build (section 5.4) | The owner to decide |
| The record brought up to date at the next commit that touches it: section 49's row for Remove…; the exact head's Overview reading of 1.784 (sections 8.3, 9.3) | The candidate, when next authorized to change the record |
| IS-RL-11 to IS-RL-14, N-9, and whether 36 px becomes the rule for every confirmation | The owner |
| IS-RL-15: open, cause not established | The owner's to schedule |
| **A8**: real devices, other browsers, screen readers, with the first review's twelve additions and this review's two | Retained; not begun |
| The reliability checkpoint, A7 and every later increment | Not begun |

I implemented no correction, in this pull request or outside it. I did not push to, comment on or otherwise modify
pull request #200 or its branch. I merged, deployed and activated nothing, and began no other increment.
