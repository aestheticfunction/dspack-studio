# Pre-Pilot accessibility and interaction readiness: the second targeted revisions (TR-3, TR-4, TR-5) — targeted independent acceptance review

Pull request #199 of `aestheticfunction/dspack-studio`, draft, at the exact head
`eebbb07c33efd8340815a93e02909aa4c717c7cd` (branch `claude/brave-ramanujan-9dup9k`, base `main` at
`697aa664cd1762df12b2ef3d895adcc45e20c90e`).

This follows my two earlier reviews of the same pull request: the original at `143e516`
([../interaction-readiness-review/](../interaction-readiness-review/), published at `fad47fb`) and the targeted review
at `a520dda` ([../interaction-readiness-corrections-review/](../interaction-readiness-corrections-review/), published
at `6b04c37`), whose verdict was TARGETED REVISIONS REQUIRED on F-2, with three required revisions, TR-3, TR-4 and
TR-5. **It concentrates, as asked, on TR-3, TR-4 and TR-5 and on whether what was previously accepted is preserved.**

Read for this review: `functional/A6-DECISIONS.md` section 25 (the owner's direction);
`functional/INTERACTION-READINESS.md` sections 24 and 25 and the four lines marked elsewhere;
`functional/interaction-readiness-evidence/revisions-2/`; the pull request's description; the eight commits after
`a520dda`; and the source they touch.

Everything below that is stated as observed was run or read by me. **[run]** marks what I executed; **[read]** what I
read from the repository, from GitHub or from Cloudflare. Outputs are under `outputs/`, the probes that produced them
under `probes/`. What I did not establish, and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md); one of them is
an omission in both my earlier reviews (section 8).

## 1. Verdict

**ACCEPT.**

TR-3 resolves F-2 and F-3: a control pressed with a mouse near the sticky bar now receives its click, in every trial,
and is moved afterwards. TR-4 resolves F-4 at both subpixel positions. TR-5 corrects the record accurately and by
addition. The keyboard behaviour that TR-1 established, touch, the recovery work and the focus restoration are as they
were. Nothing in the three revisions needs to be done again.

Two things are for the owner, and neither is a condition of this verdict.

**IR-RL-9 is not material to Pilot and can be retained under A8 without further implementation** (section 7). A second
press at the same point, after a first press that made the panel move, is usually lost; near the bar's edge it can
select the neighbouring row of a list, apply the designer's own pending text, or move focus to the next field; and a
double or triple click there does not select the text pointed at, once. Nothing is removed or lost in any of these,
each happens only at the bar's edge, and each leaves the control in view so that the next press works.

**F-5 is material to Pilot, and it is separate** (section 8). A second press at the place where a state's **Remove…**
was pressed can land on the confirmation's removing button and remove the state, with the declarations that depended
on it rewritten and no Undo. It is not IR-RL-9 and TR-3 does not cause or change it: the confirmation puts focus on
"Keep it", the browser scrolls, and the removing button comes to rest under the pointer. **It is in `main`** at
landscape phone sizes. **This pull request has widened it since `143e516`**, and at 360 × 640, 375 × 667 and 390 × 664
has made it possible where at `main` it is not. Both my earlier reviews missed it. I do not make it a condition,
because the fault is the confirmation's, it is inherited, its correction is outside I4's authorization, and the three
revisions under review leave it exactly as it was. **I recommend the owner designate it, by name and beside IR-RL-5, a
mandatory correction before Pilot, separately authorized.** If the owner prefers that this pull request not carry the
widening into `main` before then, that is theirs to direct.

**The seven points I was asked to verify:**

| | | |
|---|---|---|
| 1 | F-2 and F-3 resolved for ordinary mouse activation, without degrading keyboard or touch | **Yes.** The second review's pointer probes, unedited and run alone: held as a click is held, **120 of 120** presses on F-2's cases and **30 of 30** on F-3's were delivered (30 of 120 and 0 of 30 at `a520dda`). Every control that can stand against the bar, pressed once: the panel moved while the button was down in 0 of 726 placements. Keyboard: the original probe 62 of 62 and its pairwise search byte-identical to `a520dda`'s. Touch: 70 of 70 taps delivered. Section 3 |
| 2 | F-4 resolved at the reported subpixel positions | **Yes.** At 800 × 360 from 490 px and at 844 × 390 from 444 px Summary is now moved and its hint wholly shown; my geometry probe, unedited, passes 30 of 30 where six expectations failed at `a520dda`. N-5's band is unchanged, as the owner decided. Section 4 |
| 3 | E-15 and the corrected negative controls | **E-15 is accurate**, reproduced with my own builds: NC-P4 survives P11 as first written and is caught by P11 as corrected. **The controls are meaningful**: seven of my ten mutants are caught, each by the test the record names; the three survivors (the window's blur, a cancelled press, touch and pen tracking) are not faults at the head. Section 5 |
| 4 | TR-5 | **Accurate, by addition, history kept.** Four lines changed, each kept whole with one marked insertion that matches my review; both earlier reviews preserved byte for byte. Section 6 |
| 5 | IR-RL-9 | **Not material to Pilot; retained under A8; no further implementation.** A lost second click is the common case; another control is activated only within about 5 px of the bar's edge and never destructively; a double or triple click fails to select once, a dragged selection is unaffected; ordinary repeated use works (300 of 300 presses). **Separately, F-5 is material to Pilot.** Sections 7 and 8 |
| 6 | Recovery and accessibility as accepted; regression, isolation, evidence integrity, exact-head CI | **Intact and verified.** Focus stays on Finish restoring in **1,400 of 1,400** repeated presses, and the recovery code and its compiled chunks are byte-identical to `a520dda`'s. The candidate's spec fails first at `a520dda`'s artifact (10 failed, 96 passed) and passes at the head (106, and P8 to P11 three times over). My own complete run of the experimental suite, alone: **1,223 passed, 5 skipped**, CI's totals for run 50954818539 on the exact head. Composer's units 2,415 of 2,415; types clean. The default artifact is unchanged; 57 of 58 manifests verify in full (the exception inherited); production is unchanged with hosted AI off. Sections 9 and 10 |
| 7 | The Overview reading of 1.7257 | **Recorded as a watch-range excursion, not a threshold failure.** CI's log gives 1.72569675 against a limit of 2.1, which passes; it is above the 1.40 to 1.70 watch range. The limits are unchanged in the source and nothing was recalibrated. It is recorded in the pull request's description and not in a committed file. Section 11 |

IR-RL-5 is unchanged and remains a separate mandatory correction before Pilot, not implemented here. A8's real-device,
other-browser and screen-reader verification is retained in full and not begun. The performance thresholds and every
deferred obligation are preserved (sections 11 and 13).

## 2. What was reviewed, and how

**The head** [read; `outputs/identity/`]. Pull request #199 was open, in draft and not merged at every read (07:29,
12:21 and 12:22 UTC on 2026-12-22), its head `eebbb07c33efd8340815a93e02909aa4c717c7cd`, its base `main` at
`697aa664`, 28 commits, no review and one comment (not mine). `a520dda` and `main` are both ancestors of the head.
Eight commits follow `a520dda`:

| Commit | What it changes |
|---|---|
| `63a2b52` | My second review preserved: 159 files under `docs/`, nothing else |
| `f61250a` | The record, before any code: section 24 (what was directed; F-2, F-3 and F-4 reconciled with the source; decisions and criteria); A6-DECISIONS section 25; ROADMAP |
| `c33ac44` | The candidate's spec only: tests P8 to P11 (326 lines added) |
| `85880fc`, `6650dbb` | The spec only: P9 reports each case; P10's caret and its check before typing (E-16) |
| `81f3af7` | **The fix**: `sticky-clearance.ts`, 40 lines added and 3 removed |
| `efd4a2f` | The spec only: P11 corrected (E-15). **The revised code head** |
| `eebbb07` | The record: section 25 and TR-5's four insertions; ROADMAP; 163 evidence files under `interaction-readiness-evidence/revisions-2/` |

Outside `docs/` the whole difference from `a520dda` is two files, 382 lines added and 3 removed: the module (+40 −3)
and the candidate's spec (+342). Every other file is the same blob as at `a520dda`: the recovery and focus code
(`focus-later.ts`, `restore.ts`, `locks.ts`, `restore-rows.tsx`, `library.tsx`, `report.ts`, `save-copy.ts`),
`globals.css` with the scroll padding, both deployment checks, the build and Playwright configurations, the lockfile,
every other spec, the V5 drawing spec with its limits, and the whole of `apps/composer/app`, `worker`, `lib`,
`packages`, `.github` and `acceptance`.

**What TR-3 and TR-4 are, in the source** [read]. The module now keeps one flag, `pressing`. It is set at a
`pointerdown` inside the panel when the pointer is primary and the button is the main one. It is cleared, and a frame
asked for, at a `pointerup` or `pointercancel` anywhere in the window, when the window loses focus, and at any key
press other than Shift, Control, Alt or Meta. While it is set the module does not move the panel; the move it owed is
made in the first frame after it clears. TR-4 is one condition in step 3 (section 4).

**How.** In this container (Node 22, pnpm 10.25, Chromium 158 by Playwright 1.61.1, four processors):

- The three artifacts were built from a clean worktree at `eebbb07` and compared with those I had built from `a520dda`
  and from `main` (section 10.2).
- **The original review's probe and the second review's four probes were run unedited** against the head's artifact
  (sections 3, 4 and 9), and compared line by line with their outputs at `a520dda`.
- **One new probe** was written for what TR-3 changes and the earlier ones could not see
  (`probes/zz-review-tr3.spec.ts`): an inventory of every control against the bar, real repeated presses and taps,
  text selection, repeated use, a select, the press's bookkeeping, and the confirmations. Where a comparison was
  wanted it was also run against the artifacts of `a520dda`, `143e516` and `main`.
- The candidate's spec was run against `a520dda`'s artifact (failing first), against the head's once and three times
  over, and against ten artifacts each built from the head with one change made by script, and one built the same way
  with none (section 5).
- The complete experimental suite, CI's unit and type steps, and the V5 drawing budget were run alone (section 10.1).
- CI and production were read, production by GET requests only (sections 10.4 and 10.5).

**Reused from the earlier reviews, not repeated**: their observations at `143e516`, `a520dda` and `main` where the
same probe is run again here; the original review's thirty mutants of the recovery and focus code and the second
review's sixteen of the module, whose subjects are unchanged or are covered again by the candidate's own tests; the
failing-first evidence for the original increment and for TR-1; and the reading of the record's sections 1 to 23,
which are unchanged but for the four marked lines.

## 3. TR-3: F-2 and F-3, the keyboard and touch

**F-2 and F-3 are resolved for ordinary mouse activation, and neither the keyboard nor touch is degraded.** [run]

### 3.1 The mouse

F-2 was this: at `a520dda` a control partly under the sticky bar, pressed with a mouse and held as an ordinary click
is held, was moved while the button was down and received no click. F-3 was the same for a control wholly above the
bar whose guidance was under it, since `143e516`.

**The second review's pointer probes, unedited and run alone, five times a case**
(`probes/zz-review-tr-pointer.spec.ts`, `zz-review-tr-label.spec.ts`, and parts M1 and M2 of `zz-review-tr.spec.ts`;
the same bytes as published at `6b04c37`):

| Presses delivered, of presses placed | `main` | `143e516` | `a520dda` | **`eebbb07`** |
|---|---|---|---|---|
| **F-2**: the checkbox and the Cancel button, partly under the bar, held as a click is held | 60 of 60 | 60 of 60 | 30 of 120 | **120 of 120** |
| **F-3**: the checkbox wholly above the bar, its hint under it, held | 15 of 15 | 0 of 15 | 0 of 30 | **30 of 30** |
| Clear of the bar, held (the control) | 30 of 30 | 30 of 30 | 60 of 60 | 60 of 60 |
| The same cases pressed and released at once | 105 of 105 | 105 of 105 | 208 of 210 | 210 of 210 |
| The same cases tapped | 35 of 35 | 35 of 35 | 70 of 70 | 70 of 70 |

`main` and `143e516` were run at one A2UI version in the second review and `a520dda` and the head at both, so their
counts are half and whole; the figures for the three earlier builds are that review's, reused
(`outputs/pointer/pointer-four-builds.txt`). At `a520dda` the 30 delivered were the Cancel button pressed low on its
own box; the other three of F-2's cases gave 0 of 90. At the head every case is delivered at every size and both
versions, and in every one the panel moved only after the release.

The other pointer parts agree. The checkbox pressed through its label changes in 40 of 40 presses. A text field with
its hint under the bar, pressed and then typed into, takes focus and the character in 20 of 20, and now also receives
its click event at 390 × 844, where at `a520dda` it did not. The select opens its list and keeps focus in 60 of 60;
partly under the bar its own click event is not delivered, at the head as at `a520dda`, because the browser itself
scrolls it at the press (section 7.3). The first form of the probe (parts M1 and M2) is delivered in every row, held,
at once and tapped.

**Every control, once.** My inventory places every control of the inspector that can be brought against the bar (36
controls at the portrait sizes, 47 at 844 × 390; the Design, Examples and Checks tabs) partly under it or just above
it with its guidance hidden, and presses each once with a held press: 363 placements a version at 390 × 844, 768 ×
1024 and 844 × 390. At both versions [`outputs/repeat/inventory-at-head-summary.txt`]:

- the panel moved **while the button was down in 0 of 726**;
- the click went to something other than the pressed control in **0 of 726**;
- the panel moved **after** the release in 726 of 726, by 11 to 129 px, leaving the control and its guidance clear.

The windows without the bar (1024 × 768, 1280 × 800, 1440 × 900) have nothing to press: the sheet layout, and with it
the bar, exists only under 900 px of width.

**The candidate's test.** P9 presses the checkbox and a button with the mouse, held, in F-2's placements and in F-3's,
at three sizes and both versions. It fails at `a520dda`'s artifact on every case (section 10.1) and passes at the head
once and three times over. Its controls are in section 5.

### 3.2 What is not ordinary, and is as designed

- **A key pressed while the button is down ends the wait** (TR3-D2), so that a keyboard user is never left behind a
  press that did not end. With F6 or an arrow key pressed during a held press, the panel moved 70 px while the button
  was down and the click was not delivered, 3 of 3 at both versions. Shift and Control, held through the press, do not
  end it: the click is delivered, 3 of 3 each (Alt and Meta are excluded by the same line of the source and were not
  pressed). That is the cost TR3-D2 states, and a key pressed in the middle of a click is not ordinary use.
- **The secondary button is not tracked** (TR3-D1 tracks the main button). A right press on a control partly under the
  bar moves the panel during the press; the context menu opens on the control, and nothing was to be activated.
- **A select partly under the bar** is moved at the press by the browser itself, not by the module (section 7.3). That
  is the scroll padding's effect, unchanged since `143e516`, and the record says so.

### 3.3 The keyboard

Nothing that TR-1 established is lost. The original review's probe, unedited, passes 62 of 62 asserted checks at both
versions, as at `a520dda`, and its pairwise search finds no Tab ending under the bar in 2,198 pairs a version, with a
summary byte-identical to `a520dda`'s (section 9). The candidate's P1 to P7 pass unchanged, and P11, as corrected,
shows that a press which never ends does not hold a keyboard user's reveal back: the next key ends the wait (section
5).

A press that has ended leaves nothing behind: after a press at the panel's edge that ended with `pointerup`, and after
two that ended with `pointercancel`, a reveal that became due was made as before (part U2, at both versions).

### 3.4 Touch

In Chromium a tap focuses after the finger is lifted, so the module never waits on one; the record's TR3-D3 says so
and my mutant that tracks only a mouse changes no test's result (section 5). What I observed [run]:

- **Taps on the same placements as the mouse**: 70 of 70 delivered, five times a case at both versions, as at
  `a520dda`, `143e516` and `main`. The candidate's P10 covers a tap and passes.
- **A finger that goes on to scroll** ends with `pointercancel`, and the next focus is still followed by the reveal: 3
  of 3 pans at both versions.
- **Repeated taps**: 268 of 268 first taps delivered to the control tapped, at two sizes and both versions. What the
  second tap does is IR-RL-9 (section 7), and is the same as for the mouse.

On a real phone the order of focus and release, the double tap and the moving viewport are for A8.

## 4. TR-4: F-4 at the subpixel positions

**F-4 is resolved.** [run]

F-4 was this: with a field's foot between 0 and 0.5 px under the bar's top, the module took the bar to be above the
field and returned before the step that shows the guidance, so Summary's hint stayed hidden under the bar although it
fitted. It happened at one whole-pixel panel position at each landscape size: from 490 px at 800 × 360 (the foot 0.33
px under the bar) and from 444 px at 844 × 390 (0.03 px).

TR-4 changes one condition (`sticky-clearance.ts`, step 3): the step now returns only when the bar is wholly above the
control, `!overlaps && edge.bottom <= box.top + 0.5`, where it used to return whenever the bar's top was above the
control's foot. The half-pixel tolerance of `overlaps` is untouched. [read]

I ran the previous review's geometry probe unedited (`probes/zz-review-tr.spec.ts`, parts F1, F2, X1 and J1, the same
bytes as published at `6b04c37`), with its expectations asserted, at both A2UI versions: **30 passed, 20 skipped**
(the skips are the parts not asked for). At `a520dda` six of its expectations failed, all on F-4. Compared line by
line with its summary at `a520dda` (`outputs/geometry/tr-probe-summary-a520dda-against-head.diff.txt`), the only
differences are F-4's:

| Size | Position | At `a520dda` | At `eebbb07` |
|---|---|---|---|
| 800 × 360 | 490 px | foot 0.33 px under the bar; not moved; hint not shown | moved 31 px; foot 30.67 px above the bar; hint wholly shown |
| 844 × 390 | 444 px | foot 0.03 px under the bar; not moved; hint not shown | moved 31 px; foot 30.97 px above the bar; hint wholly shown |
| 844 × 390, device pixel ratio 3 | 444 px | −0.03 px, not moved | 30.97 px, moved 31 px |

At both landscape sizes Summary is now moved at all 127 of 127 whole-pixel positions (126 at `a520dda`), its smallest
gap is 30.67 and 30.97 px, and its hint is wholly shown at every one. Nothing else in the summary changed: the state's
description, the portrait sizes, 320 × 568 and 768 × 1024, the third-of-a-pixel positions at a device pixel ratio of
3, and the Examples tab's JSON field (IR-RL-8: clear at every position reached, as before).

**N-5 is unchanged, as the owner decided.** The band in which the browser itself leaves the state's description less
than 8 px above the bar, with nothing for the module to do, is the same nine, nine, eight and eight positions (360 ×
800, 390 × 844, 320 × 568, 768 × 1024), with the same geometry of the focus indicator: at the position 0.33 px under
the bar and at the next two, the outline's lower side is under the bar and its other three sides and the border colour
are in view. TR4-D1 says so in terms and the record's TR4-AC3 observed the same. It meets I4-AC2 as written and
remains the owner's to choose.

The candidate's own test for F-4, P8, steps through every whole-pixel position at both landscape sizes (219 positions
at 800 × 360 and 245 at 844 × 390, the record says) and asserts the field's foot, the hint's 8 px and the focus
indicator. It fails at `a520dda`'s artifact and at my own rebuild with step 3 as at `a520dda` (section 5), on exactly
the two positions above.

## 5. E-15 and the negative controls

**E-15 is accurate, and the corrected controls are meaningful.** [run]

I built each control myself from the head's source, in a separate worktree, restored the source after each build (0
changed files each time), and ran the candidate's tests against the rebuilt artifact at both A2UI versions
(`probes/mutants-r3.py`, `probes/mutant-runs.sh`; `outputs/controls/mutant-summary.txt`, the full logs beside it). The
unchanged source built the same way passes (P8 to P11: 20 of 20).

| Control | What is removed | Result at both versions |
|---|---|---|
| NC-P1 | No press is tracked | **Caught.** P9 fails at all three sizes, on every F-2 case and on the F-3 case |
| NC-P2 | Only the step for a control overlapping the bar waits; the guidance step does not | **Caught.** P9 fails at all three sizes on the F-3 case alone; the F-2 cases pass, as the record predicted |
| NC-P3 | No frame is asked for when the press ends | **Caught.** P10 fails at both sizes on "once the press is over, Summary is wholly clear of the bar"; P9 passes, as the record says |
| NC-P4 | Neither the window's blur nor a key ends a press | **Survives P11 as first written** (the spec at `81f3af7`: 2 of 2 pass). **Caught by P11 as corrected** (`efd4a2f`): Summary's foot is left at 815.95 px against a bar at 775.5 |
| NC-P5 | The wait ends a frame later whether or not the press has | **Caught.** P9 fails at all three sizes on every case |
| NC-F4 | Step 3 as at `a520dda` | **Caught.** P8 fails at 800 × 360 from 490 px and at 844 × 390 from 444 px; P6 and P7 pass |

**E-15.** The record says NC-P4 was predicted to be caught by P11 and was not, because P11 placed Summary with 20 px
above the bar, where its first line lay under the scroll padding and the browser's own scroll at the Tab cleared the
field whether or not the module waited. I reproduced both halves: with TR3-D2 removed, P11 as first written passes at
both versions and P11 as corrected fails at both. The corrected test dispatches a `pointerdown` that is never
released, Tabs onto Summary placed with its first line 2 px above the scroll padding, where the browser does not
scroll, and asserts that Summary is cleared and its hint shown. Only the module's move can make that pass, and the
module moves only if the key press has ended the press. That is the dependence the first version lacked. The first run
is kept in the evidence as run (`revisions-2/controls/nc-p4-*`), and the record's TR3-AC5 carries a marked amendment
saying why. Nothing was hidden.

**What the tests do not pin.** Four more controls of my own:

| Mine | What is removed | Result |
|---|---|---|
| 1 | A key alone does not end a press (the blur still does) | Caught by P11 as corrected; survives P11 as first written |
| 2 | **The window's blur does not end a press** (a key still does) | **Survives**: no test loses the window during a press |
| 3 | **A cancelled press does not end the press** (`pointercancel`: a finger that goes on to scroll) | **Survives**: no test pans the panel |
| 4 | **Only a mouse's press is tracked** (touch and pen are not) | **Survives**: in Chromium a tap focuses after its release, so nothing waits on it (TR3-D3) |

None of the three survivors is a fault at the head. I exercised the third directly: after a touch pan (which Chromium
ends with `pointercancel`), the next focus is still followed by the reveal, three times of three at both versions
(`outputs/repeat/inventory-at-head-summary.txt`, U1). The blur path I could not exercise in a headless browser. They
are three lines of TR3-D2 and TR3-D3 that a later change could remove without a test failing; I record them as a
limitation of the tests, not a condition.

## 6. TR-5: the record

**TR-5 is accurate, and it is by addition.** [read]

Between `a520dda` and `eebbb07` the records that already existed change as follows
(`outputs/identity/scope-and-preservation.txt`): `A6-DECISIONS.md` +23 −0 (section 25); `ROADMAP.md` +11 −0; the
evidence's `README.md` +1 −0 and its manifest +164 −1; `INTERACTION-READINESS.md` +406 −4. No path is deleted or
renamed. Each of the four changed lines of `INTERACTION-READINESS.md` keeps its original sentence whole and adds one
run in italics that says when it was added and why:

| Where | Added | Against my review at `6b04c37` |
|---|---|---|
| TR1-D2 (section 22.3) | TR1-D2 considered only fields; with a control that acts on a click the move lost the click (F-2 at `a520dda`), as the guidance step had since `143e516` (F-3); since `81f3af7` no move is made during a press | Accurate (R-5) |
| IR-RL-8 (section 22.6) | The review exercised the JSON field: cleared wherever it fits; under about 350 px of height its top is kept and the line being edited shown | Accurate |
| Section 23.3, the 1.7 px case | The focus indicator is not the border colour alone: the outline's lower side is wholly under the bar there; three sides and the border colour are in view; the case meets the criteria as written and is one of a band (N-5) | Accurate (R-3, R-4) |
| Section 23.10, I4-AC2 and I4-AC3 | At `a520dda` I4-AC3 was met but for F-4, and a control pressed with a mouse near the bar was moved before the release (F-2, F-3) | Accurate (R-4) |

Section 24.5 sets the four out in a table, and section 24.2 reconciles F-2, F-3 and F-4 with the source before any
code was changed (commit `f61250a` precedes the tests and the fix). The history is kept: the statements that were
wrong at `a520dda` are still there, each followed by its correction. My two earlier reviews are preserved in the pull
request byte for byte: their trees at `eebbb07` are the trees I published at `fad47fb` and `6b04c37`, and their
manifests verify, 144 of 144 and 158 of 158.

The record is also candid where it could have been quiet. It says in terms that TR3-AC7's "no activation delivered at
`main` is lost" is **not met** for 24 double clicks a version, and records that as IR-RL-9 for the owner. It keeps the
three earlier versions of its matrix probe and says what was wrong with each. It reports the Overview reading (section
11).

Two things the record does not say, neither a condition:

- **IR-RL-9 is described more narrowly than what happens** (section 7). The record's matrix pressed six controls, none
  of them a row of a list, a field with an edit not yet applied, or a control that opens a confirmation.
- **The Examples tab's JSON field still has no test** (IR-RL-8), although the module was changed again. The record
  says so; it is a retained test obligation.

## 7. IR-RL-9, classified

**IR-RL-9 is not material to Pilot. It can be retained under A8 without further implementation.** It is wider than the
record describes, and I set out below what it is and is not. One thing that looks like it and is not it is section 8.

### 7.1 What IR-RL-9 is

TR-3 holds the module's move until the press is over (TR3-D1). So a control near the bar now receives its click and is
moved afterwards, where at `a520dda` it was moved first and lost the click. A second press at the same point of the
screen then finds whatever the move has brought there. That is the whole of it: **the first press always works, and
the panel moves once, after it.** It needs all of these: the layout with the bar (a window under 900 px wide); a
control that is partly under the bar, or within about 9 px above it with its guidance under the bar; and a second
press at the same point without aiming again.

I pressed more than the record's matrix did (it has six controls and no row of a list, no field with an edit not yet
applied and no control that opens a confirmation) [run; `outputs/repeat/`]:

- **An inventory** of every control in the inspector that can be placed against the bar: 363 placements a version on
  36 to 47 controls, at 390 × 844, 768 × 1024 and 844 × 390, one held press each. The panel moved while the button was
  down in **0 of 726**; the click went to something other than the pressed control in **0 of 726**; the panel moved
  after the release in every one, by 11 to 129 px.
- **Real repeated presses**: the same point pressed twice with the mouse, 100, 400 and 1,000 ms apart, on fourteen
  controls in up to four placements each, at the same three sizes and both versions (630 trials), and with taps at two
  sizes and both versions (268 trials).
- The same presses on nine of those controls at the artifacts of `a520dda`, `143e516` and `main`, for comparison.
- **Text selection**: a double click, a triple click and a dragged press in a multi-line and a single-line field.
- **Repeated use**: a first press as placed, then four more aimed again at the control.

### 7.2 The four things asked about

**(a) A lost second click: the common case, and harmless.** In 336 of the 630 mouse trials and 144 of the 268 tap
trials the second press landed on nothing that acts: the panel had moved the control away from the pointer. Nothing
happens. A checkbox is changed once, a button acts once, and the control is by then wholly in view with its guidance,
so a third press, aimed, works. `main` delivers both presses in all of these, because at `main` nothing moves and the
control stays under the bar.

**(b) Another control activated: it happens, narrowly, and nothing it does is destructive.** Where the first press was
within about 5 px above the bar's top on a control partly under it, the move brings the control *below* the pressed
one under the pointer. I found three forms. With the mouse each happened in every trial of its case, at every gap and
both versions (54 trials for the first two together, 36 for the third); with taps likewise (24 and 12), but for the
checkbox tapped through its label 1,000 ms apart, where the second tap reached the checkbox again:

| First press on | The second press reaches | What it does | At `main` |
|---|---|---|---|
| A state's row in the list, 3 px above the bar | The next state's row | Selects the neighbouring state (`second` → `data-collection`). Nothing is changed in the composition | Both presses on the same row |
| The state's description field, with an edit not yet applied, 3 px above the bar | The field's own Apply button | Applies the designer's own pending text: "Description saved" | Both on the field |
| The "Always supplied" checkbox, 3 px above the bar | The label of the next field (Example value) | Moves focus to that field, or, with presses 400 ms apart or less, off the checkbox to the panel. Nothing is changed | Both on the checkbox |

A band probe on seven controls, at two sizes and both versions, gives the limits: a second press reaches another
control only if the first was 1 to 5 px above the bar's top, and only on four of the seven (the state's row, its name
and description fields, and the checkbox). Pressed 6 px or more above the bar's top, it reaches nothing that acts or
the same control again. In no trial of 898 was a state or a data field removed, and nothing had to be brought back.
The second form is the nearest to a change the designer did not ask for: it saves text the designer had typed and not
yet applied, and the earlier description is not restored by Undo (state edits are not in the Undo history). It is the
designer's own text, in the field they pressed, and it can be typed over.

**(c) Text selection: a double or triple click near the bar does not select what was pointed at; a dragged selection
is unaffected.**

| Field's place | Double click (a word) | Triple click (the paragraph) | Dragged selection |
|---|---|---|---|
| Clear of the bar | Selects the word | Selects the text | As at `main` |
| Wholly above the bar, its hint under it | Selects **a different word** (the text moved 21 px under the pointer). In the single-line field at 390 × 844: nothing, and focus leaves the field | Selects the text. In the single-line field at 390 × 844: nothing, and focus leaves the field | As at `main`: the selection is made while the button is down, the panel moves after the release and the selection is kept |
| Partly under the bar (22 px above it) | **Selects nothing; focus leaves the field** (the second click lands outside it). At 768 × 1024 the multi-line field selects a different word | Selects nothing; focus leaves the field (multi-line at 768 × 1024: selects the text) | As at `main` |

Where the field selects nothing, the page's own text under the pointer (the hint) is selected instead. At `main`,
tried at 390 × 844, all of these select what was pointed at, with the field still partly under the bar. At the head
the field has by then been moved wholly into view, and the same gesture repeated selects normally. So it is a first
attempt that fails, once, on a field at the bar's edge, and it costs a second attempt. The dragged press needed a
correction of my probe before it could be read (LIMITATIONS, my errors); read stage by stage, it is the same at the
head as at `main` in every field, placement and size (72 trials at the head, 36 at `main`), and at the head the panel
did not move while the button was down in any of them [run; `outputs/repeat/drag-selection-*`].

**(d) Ordinary repeated use: unaffected.** A first press as placed and four more aimed at the control where it then
stood: **300 of 300 presses delivered** (60 trials, four controls, three sizes, both versions), the panel moving after
the first press and not again (in four trials it moved in two stages, after the first press and after the second). A
stepper pressed again and again, a row selected and selected again, a checkbox toggled back: each works, because the
control is in view after the first press. Controls clear of the bar are untouched at every build.

### 7.3 Against the earlier builds

The same presses at four builds, 390 × 844, A2UI 0.9.1 (`outputs/repeat/presses-four-builds.txt`): of 75 placements
and gaps, 30 end alike at every build and 45 differ. In those 45, `main` delivers the second press to the same
control; `a520dda` loses the *first* click in most (F-2), as does `143e516` in F-3's case; the head delivers the first
in all and loses or redirects the second. That is the trade TR-3 makes and the record states: a certain loss of the
only click is exchanged for a possible loss of a repeated one.

One part of the record's account I can confirm and sharpen. For the kind select partly under the bar, the record says
the panel moves at the first press, "most likely" by the browser's own scroll. It is the browser's: with a wrapper on
every script write of the panel's position, the panel moved 22 to 38 px while the button was down with no write by
script, and the module wrote only after the release [run; part K]. At `main` the same press moves nothing. This is the
scroll padding's doing (I4-D1), not TR-3's, and it has been so since `143e516`.

### 7.4 Classification

| | Class | Material to Pilot |
|---|---|---|
| A lost second click | A retained limitation, as recorded (IR-RL-9) | No |
| A neighbouring row selected; focus moved to another field | A retained limitation; not in the record's description | No |
| A pending edit applied by the field's own Apply | A retained limitation; not in the record's description | No |
| A double or triple click that does not select what was pointed at, once | A retained limitation; the record names the lost focus, not the selection | No |
| Ordinary repeated use | Works | — |

None of them loses work, each happens only at the bar's edge, each corrects itself by leaving the control in view, and
the alternative the record weighed (a timer that holds the move through the double-click interval) would delay the
reveal after every click near the bar by about half a second, and would still not reach the select. I agree with
TR3-D1's choice. **No further implementation is needed for IR-RL-9.** For A8: a double tap and a double click on real
devices, where the platform's own double-tap handling (zoom, word selection) differs from anything emulated here. And
I recommend the record's description of IR-RL-9 be supplemented, by addition, with the three forms in (b) and with
(c). That is bookkeeping, not a condition.

## 8. F-5: a second press where a state's Remove… was pressed can remove the state

This is not IR-RL-9, and TR-3 neither causes nor changes it. I found it while classifying IR-RL-9, because it is the
one case in which a second press reaches a control that destroys something. **It is material to Pilot.**

### 8.1 What happens

Pressing **Remove…** on a state opens a confirmation below it, and focus is put on its safe button, "Keep it". The
browser scrolls the panel to bring that button into view. For a state that other declarations depend on, the removing
button reads "Remove it and update 3 declarations" and is wide enough to reach under where Remove… was: after the
scroll, its right end lies on the leftmost 12 px of the place Remove… was pressed. **A second press there removes the
state and rewrites the declarations that depended on it. Undo does not bring it back** ("Undo: nothing to undo"; state
edits are not in the Undo history). The second press need not be quick: it removes at 100 ms and at 1,000 ms alike,
with the mouse and with a tap, because the removing button stays where it has come to rest. A designer who presses
Remove…, sees the panel jump, and presses again where they pressed is enough.

I pressed it for real, on a fresh composition each time [run; `outputs/repeat/double-press-*`]:

| Build | 844 × 390 | 360 × 640 |
|---|---|---|
| `main` | **Removed**, 4 of 4 (mouse and taps, 100 and 1,000 ms) | No such place exists; nothing to press |
| `143e516` | Removed, 4 of 4 | **Removed, 4 of 4** |
| `a520dda` | Removed, 4 of 4 | **Removed, 4 of 4** |
| `eebbb07`, both versions | Removed, 8 of 8 | **Removed, 8 of 8** |

It does not arise for a state nothing depends on (its button, "Remove it", is 146 px away sideways), nor for a data
field (322 px away), nor at any size 732 px high or more.

### 8.2 Where, by size and build

Remove… was pressed once at every place against the bar (every 6 px; every 3 px at the second group of sizes) and the
removing button's box compared with the pressed one once the panel had settled [run;
`outputs/repeat/confirmations-four-builds.txt`]. Places at which they share area, of places pressed:

| Size | `main` | `143e516` | `a520dda` | `eebbb07` |
|---|---|---|---|---|
| 640 × 360 | 14 of 35 | 14 | 14 | 14 |
| 800 × 360 | 14 of 35 | 14 | 14 | 14 |
| 667 × 375 | 12 of 38 | 14 | 14 | 14 |
| 844 × 390 | 12 of 40 | 14 | 14 | 14 |
| 880 × 450 | 7 of 48 | 14 | 14 | 14 |
| 375 × 548 (every 3 px) | 9 of 117 | 21 | 21 | 21 |
| **360 × 640** | **0 of 74** | **4** | **4** | **4** |
| **390 × 664** (every 3 px) | **0 of 149** | **5** | **5** | **5** |
| **375 × 667** (every 3 px) | **0 of 149** | **5** | **5** | **5** |
| 412 × 732, 360 × 740, 360 × 800, 390 × 844, 414 × 896, 768 × 1024, 820 × 1180 | 0 | 0 | 0 | 0 |

The shared area is 12 px wide (of a button 81 px wide) and from 1 to 44 px high (of 44). At the head the two A2UI
versions are alike and taps give the same places as the mouse.

So:

- **It is inherited.** `main` has it at every landscape phone size I tried and at 375 × 548, which is about what a
  small phone's browser leaves in portrait once its own bars are drawn.
- **The pull request widens it, and has since `143e516`.** The band of positions is higher and, where `main`'s was cut
  short, longer (880 × 450: 7 places to 14; 375 × 548: 9 to 21). And it now exists at **360 × 640, 375 × 667 and 390 ×
  664**, portrait sizes at which `main` has no such place. There it is small: a band of 12 to 18 px of panel
  positions, an area 12 px by at most 22 px.
- **TR-3, TR-4 and TR-5 do not touch it**: the three heads of the pull request give the same places, to the place.

The three heads are alike and `main` differs, and the one thing in the pull request that changes where the browser
brings a focused control is the scroll padding of I4-D1 (77 px at the head, `auto` at `main`, read at every press). I
did not isolate it with a build that lacks the padding; I state the attribution as likely, not shown.

### 8.3 Why it is not a condition of this verdict, and what I recommend

It is **mine to disclose** first. My original review accepted the scroll padding at `143e516` without pressing a
control that opens a confirmation near the bar, and my second review pressed Remove… only to see whether its click was
delivered. Neither asked where the removing button comes to rest.

I do not make it a condition, for these reasons:

1. The fault is in the confirmation, and it is in `main`. A second press on the place of the opening button should
   never reach the removing one, at any size, with or without this pull request. A revision that only restored
   `main`'s places would leave the removal reachable on every landscape phone.
2. The proper correction is a decision about the confirmation (where the removing button stands; whether it accepts a
   press at once; whether removing a state can be undone). That is outside I4's authorization, which excludes
   unrelated remediation, and it is the owner's to authorize, as IR-RL-5's is.
3. It is outside TR-3, TR-4 and TR-5, on which this review was asked to concentrate, and they leave it exactly as it
   was at the head my earlier reviews examined.
4. Nothing reaches a designer by this verdict. The default artifact and production are unchanged; Pilot is gated
   separately.

**I recommend the owner designate it, by name and beside IR-RL-5, a mandatory correction before Pilot, separately
authorized**: after a press on Remove… (for a state, and by the same rule for any control that opens a confirmation in
the inspector), no second press at the same place removes anything, at any window size, with the mouse or by touch;
with a test that fails at `main` at a landscape size and at the head at 360 × 640. If the owner would rather this pull
request did not carry the widening into `main` before that correction exists, that is theirs to direct, and it would
be a new revision, not a defect of TR-3 to TR-5.

Until it is corrected, the exposure is: a state with dependents; a window under 900 px wide and under about 700 px
high (the place exists at 667 px and not at 732); Remove… standing in a particular band above the bar; and a second
press on the left seventh of the button. Unlikely on any one press, and not recoverable when it happens.

## 9. What was previously accepted

**RU-RL-1, RU-RL-1a and RL1a-D3 are intact.** [run, read]

- **The code is the same.** `focus-later.ts`, `restore.ts`, `locks.ts`, `restore-rows.tsx`, `library.tsx`, `report.ts`
  and `save-copy.ts` are the same blobs as at `a520dda` and at `143e516`. Their compiled chunks in the experimental
  artifact (113 and 271) are byte-identical to `a520dda`'s (`outputs/isolation/`).
- **The original review's probe, unedited, gives the same result**: 62 passed and 12 skipped with its expectations
  asserted, at both versions, as at `a520dda`. Its summary differs from `a520dda`'s in two lines, neither a behaviour:
  an identifier that React generates, and a second scroll position recorded for one wheel case
  (`outputs/probe/summary-a520dda-against-head.diff.txt`). The recovery exception's parts (the notice, the data, the
  journal, the registry and the locks) read line for line as before.
- **Focus restoration repeated** (part A1, a hundred presses a case): **1,400 of 1,400** end with focus on Finish
  restoring: Enter and click; ordinary, on a zero timer, on the next microtask, and with the processor throttled four
  times; run alone (`outputs/rl/`). As at `a520dda` and at `143e516`.

**I4 for the keyboard, as TR-1 left it.** The original probe's pairwise search (one Tab from every pair of stops, at
four sizes and both versions) passes 8 of 8 and its summary is **byte-identical** to `a520dda`'s: 2,198 pairs a
version, none ending under the sticky bar. The second review's backward and forward searches pass 7 of 7, also with an
identical summary. The second review's short probe passes 6 of 6. The candidate's P1 to P7 pass unchanged (section
10.1).

**IR-RL-5 is unchanged, and remains separate and mandatory before Pilot.** The pairwise searches find the same
landings under the inspector's sticky tabs as at `a520dda` and at `143e516`, to the stop (their summaries are
byte-identical). TR-3 and TR-4 move nothing that was not moved before, only later. The owner's designation stands in
`A6-DECISIONS.md` section 25 and in the record's section 25.12: a mandatory pre-Pilot accessibility correction,
separately authorized, not implemented in this pull request. I retain it as that.

**IR-RL-8** (the Examples tab's JSON field has no test) is as it was: the field is cleared wherever it fits, at every
position I reached, and it still has no test of its own. A retained test obligation, not material.

## 10. Regression, isolation, evidence integrity, CI and production

### 10.1 Regression [run]

| What | Result |
|---|---|
| The candidate's spec at `a520dda`'s artifact (failing first) | **10 failed, 96 passed**: P8 at 800 × 360 and 844 × 390 and P9 at 390 × 844, 768 × 1024 and 844 × 390, each at both versions. P10 and P11 pass there, as the record says (a control) |
| The candidate's spec at the head | **106 passed**, none failed or flaky |
| P8 to P11 three times over | **60 passed** (twenty tests, three times each), none failed or flaky |
| The complete experimental suite, both versions, run alone | **1,223 passed, 5 skipped**, none failed, flaky or retried, in 51.7 minutes: CI's totals exactly (`outputs/regression/experimental-complete-at-head.txt`) |
| CI's unit and type steps | `pnpm test` passes in every package: Composer **2,415 of 2,415** in 120 files, 16 of them in `interaction-readiness.test.ts`; `pnpm -r typecheck` clean; the worktree unchanged afterwards (`outputs/regression/units-and-types-at-head.txt`) |

Failing first is as the record reports it: P8 fails at `a520dda` on F-4's two positions and P9 on every F-2 and F-3
case. The rest of the spec passes at `a520dda`, so the new tests fail for what they test and nothing else.

### 10.2 Artifact isolation [run]

Built by me from a clean worktree at `eebbb07` (0 tracked files changed by the build; lockfile unchanged) and compared
file by file (`outputs/isolation/`):

| Artifact | Against `a520dda` | Against `main` |
|---|---|---|
| Default | 30 files; 27 byte-identical, 3 equal but for per-build values; **none differing** | The same: **none differing** |
| Experimental | 58 files; 51 byte-identical, 5 equal but for content hashes; **2 differing**: the module's chunk (539 characters added: the flag, its listeners, `&&!pressing`, and step 3's `.bottom<=…+.5`) and the webpack runtime that names it | 5 differing, all the increment's own |
| Local-only | 1 differing chunk, the same runs | — |

The default artifact carries none of the increment (30 files clean of 138 markers; the deployment check passes), and
the recovery chunks are byte-identical to `a520dda`'s.

### 10.3 Evidence integrity [run]

58 manifests at the head: **57 verify in full**. The exception is inherited and unrelated
(`functional/a6-2-evidence/main-ci-failure`, 27 of 28), as in both earlier reviews. The increment's evidence verifies
**493 of 493**, 163 of them under `revisions-2/`. My two reviews as preserved in the pull request verify 144 of 144
and 158 of 158, and their trees are the trees I published.

### 10.4 Exact-head CI [read]

Run **50954818539**: a `pull_request` run, head `eebbb07c33efd8340815a93e02909aa4c717c7cd`, first attempt,
**success**. The test job (02:32:06 to 03:42:58 UTC on 2026-12-22) checked out a merge commit whose tree equals the
head's, since `main` has not moved. From its log (`outputs/ci/`): Composer's units 2,415 (16 in
`interaction-readiness.test.ts`, 15 in `recovery-ux.test.ts`); default 109 passed and 4 skipped; the default-artifact
check clean; smoke 131; agent 90; **experimental 1,223 passed, 5 skipped**; local-only 69; agent-experimental 10; none
failed or flaky. The protocol job succeeded.

### 10.5 Production [read, GET requests only]

At 07:30 UTC and again at 12:21 UTC on 2026-12-22: the Composer Worker serves deployment `a24faa66` of version
`fc49c96c` at 100%, the build that preceded this pull request. Hosted AI is off, the operator log is off, the database
is empty, `/api/authority` and `/health` answer 404, and none of the increment's phrases is served. Nothing was
deployed or activated, by the candidate or by me.

## 11. The Overview reading, and the thresholds

**The reading of 1.7257 is recorded as a watch-range excursion, not a threshold failure, and that is what it is.**

CI's log for run 50954818539 gives the V5 drawing budget as strip **1.2070** against a limit of 1.35 and Overview
**1.72569675** against a limit of 2.1 [read; `outputs/ci/ci-run-50954818539-v5-budget.txt`]. Both pass. The Overview
reading is above the watch range of 1.40 to 1.70 and below the limit by 0.37.

The pull request's description records it in these terms: above the watch range, below the limit, an excursion; the
limits unchanged in the source, nothing recalibrated, no run repeated; and it cites the earlier excursion of the same
size (1.7270 at `95494f3`, `A6-DECISIONS.md` section 22). That is accurate. Three things I add:

- **The limits are untouched.** The V5 spec is the same blob as at `a520dda` and at `main`; `LIMIT` is still `{ strip:
  1.35, overview: 2.1 }`.
- **It is not the change.** Run alone on this machine, the two artifacts alternately, three times each
  (`outputs/regression/v5-budget-a520dda-and-head.txt`): `a520dda`'s Overview ratio read 1.79, 1.58 and 1.76, and the
  head's 1.75, 1.82 and 1.70; the strip read 1.26, 0.98 and 1.02, and 1.00, 1.04 and 1.15. All twelve pass. The two
  builds' readings overlap, and five of the six Overview readings are above 1.70 here, two of them `a520dda`'s. V5 is
  measured at 1440 × 900, where the sticky bar does not exist, and the only compiled difference between the two
  artifacts is the module's chunk.
- **It is recorded in the pull request's description only**, which is not a committed file. The record's section 25.12
  keeps the thresholds and the watch range by name but was written before CI ran. If the owner wants the excursion in
  the committed record, it is one line by addition; I do not make it a condition.

The earlier readings on this pull request were 1.6502 at `143e516` and 1.6285 at `a520dda`, both inside the watch
range. One reading above it, with an unchanged drawing path, is noise of the size the watch range exists to show.

## 12. Findings

| | What | Class | Material | Section |
|---|---|---|---|---|
| F-2 | A control partly under the bar, pressed with a mouse, lost its click | **Resolved** by TR-3 | — | 3 |
| F-3 | The same for a control whose guidance was under the bar | **Resolved** by TR-3 | — | 3 |
| F-4 | A field under the bar by less than half a pixel kept its hint hidden | **Resolved** by TR-4 | — | 4 |
| R-3, R-4, R-5 | Inaccuracies in the record | **Corrected** by TR-5, by addition | — | 6 |
| **F-5** | **A second press where a state's Remove… was pressed can remove the state, without Undo.** Inherited from `main`; widened by this pull request since `143e516`; untouched by TR-3 to TR-5 | A defect of the confirmation, outside I4 | **Material to Pilot. Not a condition.** Recommended: a mandatory pre-Pilot correction, separately authorized | 8 |
| IR-RL-9 | A second press after the panel has moved: lost, or on a neighbouring control; a double or triple click that does not select | A retained limitation; the record's description narrower than what happens | Not material. A8 | 7 |
| N-6 | Three lines of TR3-D2 and TR3-D3 that no test pins: the window's blur, a cancelled press, touch and pen | A limitation of the tests | Not material | 5 |
| N-7 | The Overview excursion is recorded only in the pull request's description | A note | Not material | 11 |
| N-5 | The band in which the browser leaves a field less than 8 px above the bar | Unchanged; the owner's to choose | Not material | 4 |
| IR-RL-5 | The inspector's sticky tabs cover a focused control going backwards | Inherited; unchanged | **Material to Pilot; mandatory before Pilot; separately authorized** | 9 |
| IR-RL-8 | The JSON field has no test | A retained test obligation | Not material | 9 |

## 13. A8, the thresholds and the deferred obligations

**A8 is retained in full and not begun.** Everything in this review was one Chromium build at emulated sizes with
emulated input. Real devices, other browsers and screen readers remain mandatory before Pilot, with the three
additions of my original review and the three of my second. To those I add:

7. **A double tap and a double click near the bar on real devices** (IR-RL-9), where the platform's own handling of a
   double tap (zoom, word selection) is not what was emulated here.
8. **The window losing focus during a press** (TR3-D2's blur path), which a headless browser cannot exercise and no
   test pins.
9. **F-5 on real devices**, before and after its correction: where the removing button comes to rest depends on the
   real viewport's height, which a phone's browser changes as its own bars come and go.

**The performance thresholds are preserved**: strip 1.35 and Overview 2.1, with the 1.40 to 1.70 watch range. Nothing
is recalibrated (section 11).

**Every deferred obligation is preserved**, as the record's section 25.12 lists them and as both earlier reviews'
sections 11 list them: IR-RL-1 to IR-RL-9; the reviews' T-2, the 8 px and `example-json` test obligations; RO-1 to
RO-4 and the reliability checkpoint's six items; RU-RL-2 to RU-RL-4; R28 and N29. None is dropped, weakened or marked
done by this pull request or by this review.

## 14. What remains, and whose it is

| What | Whose |
|---|---|
| Whether to accept this verdict, and whether to merge | The owner |
| **F-5**: whether to designate it a mandatory pre-Pilot correction, and whether to authorize it separately or direct it here | The owner |
| **IR-RL-5**: the mandatory pre-Pilot correction already designated, not yet authorized | The owner |
| IR-RL-9: retained under A8; the record's description supplemented by addition, if the owner wishes | The owner; then the candidate |
| N-5, N-6, N-7 | The owner's to choose; none is a condition |
| **A8**: real devices, other browsers, screen readers, with the nine additions | Retained; not begun |
| The reliability assessment and every later increment | Not begun |

I implemented no correction. I did not push to, comment on or otherwise modify pull request #199 or its branch. I
merged, deployed and activated nothing, and began no other increment.
