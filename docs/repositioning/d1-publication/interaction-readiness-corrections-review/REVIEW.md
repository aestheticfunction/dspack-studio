# Pre-Pilot accessibility and interaction readiness: the targeted revisions (TR-1, TR-2) — targeted independent acceptance review

Pull request #199 of `aestheticfunction/dspack-studio`, draft, at the exact head
`a520dda3ef6d36356957ceef598244bb2eb64807` (branch `claude/brave-ramanujan-9dup9k`, base `main` at
`697aa664cd1762df12b2ef3d895adcc45e20c90e`).

This follows the original independent review of the same pull request at `143e516`
([../interaction-readiness-review/](../interaction-readiness-review/), published at `fad47fb`), whose verdict was
TARGETED REVISIONS REQUIRED on one material finding, F-1, with two required revisions, TR-1 and TR-2. **It is limited,
as asked, to TR-1, to TR-2, and to whether what was previously accepted is preserved.** It does not reopen anything
else.

Read for this review: `functional/A6-DECISIONS.md` section 24 (the owner's direction of the revisions);
`functional/INTERACTION-READINESS.md` sections 22 and 23 and the four lines marked elsewhere;
`functional/interaction-readiness-evidence/revisions/`; the pull request's description; the six commits after
`143e516`; and the source they touch.

Everything below that is stated as observed was run or read by me. **[run]** marks what I executed; **[read]** what I
read from the repository, from GitHub or from Cloudflare. Outputs are under `outputs/`, the probes that produced them
under `probes/`. What I did not establish, and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md); one of them is
an omission in the original review, and it bears on the verdict.

## 1. Verdict

**TARGETED REVISIONS REQUIRED.**

TR-1 does what it was asked to do for the keyboard, and TR-2 corrects the record accurately. One thing previously
accepted is not preserved, and that is the condition of the verdict.

**F-2. With TR-1 in place, a control that is partly under the sticky approval bar and is pressed with a mouse does not
receive its click** (section 4). TR-1 moves a control clear of the bar a frame after focus arrives, however focus
arrived. With a mouse, focus arrives when the button goes down; the panel then scrolls while the button is still held;
the control is no longer under the pointer when the button comes up; and the browser delivers no click to it. The
checkbox does not change and the button does not act. The designer sees the panel jump and nothing else. Held for the
length of an ordinary click, this happened in **every trial at `a520dda`: 0 of 30 delivered** for a checkbox and for a
button pressed near the bar, at 390 × 844, 768 × 1024 and 844 × 390 and at both A2UI versions, where **`143e516` and
`main` delivered 15 of 15**. It affects the layout that has the bar (a window under 900 px wide) used with a mouse or
trackpad. Taps were delivered in every trial; the keyboard is not involved. Nothing is lost or damaged, and a second
press works. But it is a loss of activation introduced by the correction under review, it is certain rather than
occasional, and neither the record nor any test knows of it: the record's TR1-D2 names a press on a partly hidden
control as intended and considers only fields.

**F-3, which is mine to disclose.** The same mechanism has been in the pull request since `143e516`, in the step that
shows a control's guidance (I4-D2): the "Always supplied" checkbox, pressed with a mouse on its own box while its hint
is under the bar, does not change (0 of 15 at `143e516`, 0 of 30 at `a520dda`, 15 of 15 at `main`). **The original
review accepted that step without having pressed anything with a pointer while it moved the panel.** F-3 is outside
the limit set for this review and I do not make it a condition; I recommend the owner direct it with F-2, since one
rule answers both.

**Required revisions**, within section 23's authorization for I4, as TR-1 was:

- **TR-3 (the condition).** In the inspector, a control pressed with a mouse receives that click, wherever it stands
  against the sticky bar when it is pressed: a checkbox changes, a button acts. What TR-1 established for the keyboard
  is kept (P1 to P7 pass unchanged, and the original review's probe as in section 3.2). With a test that fails at
  `a520dda`: at least a checkbox and a button, partly under the bar, pressed with the mouse and held as a click is, at
  one portrait and one landscape size, at both A2UI versions. If the owner so directs, the same for a control wholly
  above the bar whose guidance is under it (F-3).
- **TR-4.** A field whose foot is under the bar by any amount, however small, has its guidance shown where it fits
  (F-4, section 3.6), with a test that steps through the bar's line a pixel at a time at a landscape size.
- **TR-5.** The record, by addition as before: F-2, F-3 and F-4 and what is done about them; the sentence on the focus
  indicator at 1.7 px and the claim of 8 px (R-3, R-4); IR-RL-8 as observed.

How TR-3 is achieved is the candidate's to decide. I note only that the record's own observation stands (a text field
matches `:focus-visible` however focus arrived), so the manner of focus cannot be read from that alone, and that F-1
must stay resolved.

**The seven points I was asked to verify:**

| | | |
|---|---|---|
| 1 | TR-1 resolves F-1, by my original probes, at the reported portrait and landscape sizes, both A2UI versions | **Yes.** The original probe, unedited: 62 passed, none failed (58 and 4 at `143e516`); 2,198 single Tabs a version, none ending under the bar. At every whole-pixel position, all but one position at each landscape size (F-4). Section 3 |
| 2 | I4-AC2 and I4-AC3, with field and guidance visibility; the 1.7 px case | **I4-AC2 met. I4-AC3 met but for F-4.** The 1.7 px case passes the criteria as written; it is one of eight or nine such positions a portrait size, and the record's reason for it is inaccurate (the focus ring's lower side is under the bar there). Not a condition. Section 3.5 |
| 3 | E-12 and the replacement control | **E-12 is accurate**, reproduced with my own builds; **NC-T3 is a meaningful replacement.** Twelve of fifteen mutants caught; the three survivors are not faults at the head. Section 5 |
| 4 | TR-2 | **Accurate, by addition, history kept.** Four lines changed, each kept whole with one marked insertion; my original review preserved byte for byte. Three small inaccuracies in the new sections, for TR-5. Section 6 |
| 5 | RU-RL-1, RU-RL-1a, RL1a-D3 | **Intact.** The code is unchanged and its compiled chunks are byte-identical; the original probe's observations are the same line for line; 1,400 of 1,400 repeated presses keep focus. Section 7 |
| 6 | IR-RL-5; IR-RL-8 | **IR-RL-5 is unchanged**, to the stop, and is designated by the owner, separately and by name, a mandatory pre-Pilot correction not implemented here. **IR-RL-8 is a retained limitation of test coverage, not material**: I exercised the field and it is cleared wherever it fits. Section 8 |
| 7 | Regression, isolation, manifests, CI run 50829525288, production, thresholds | **Verified.** The complete experimental suite, run by me alone: 1,203 passed, 5 skipped, as CI; Composer's units 2,415 of 2,415. The default artifact is unchanged and the experimental one differs only in the module's chunk. 56 of 57 manifests verify in full (the exception is inherited), the evidence 330 of 330 and my original review 144 of 144. CI ran on the exact head and succeeded. Production serves the earlier build, hosted AI off, nothing deployed. The thresholds are untouched. Section 9 |

A8's real-device, other-browser and screen-reader verification is retained in full and not begun. The performance
thresholds and every deferred obligation are preserved (section 11).

## 2. What was reviewed, and how

**The head** [read; `outputs/identity/`]. Pull request #199 was open, in draft and not merged at every read (17:22,
17:26, 18:42, 21:43 and 21:46 UTC on 2026-12-21), its head `a520dda3ef6d36356957ceef598244bb2eb64807`, its base `main`
at `697aa664`, 20 commits, no review and one comment (not mine), unchanged since 16:00:44 UTC. `143e516` and `main`
are both ancestors of the head. Six commits follow `143e516`:

| Commit | What it changes |
|---|---|
| `a27bce7` | The original review preserved: 145 files under `docs/`, nothing else |
| `3712758` | The record: section 22 (what was directed, F-1 reconciled, decisions and criteria) before any code; A6-DECISIONS section 24; ROADMAP |
| `411908d` | The candidate's spec only: tests P6 and P7 (106 lines added, 1 changed) |
| `9aca42d` | **The revised code head**: `sticky-clearance.ts` (23 lines added, 11 removed); a comment in `projects-home.tsx`; a comment in the unit file |
| `0a74521` | The record: TR-2's corrections, by addition |
| `a520dda` | The record: section 23; 117 evidence files under `interaction-readiness-evidence/revisions/` |

Outside `docs/` the whole difference from `143e516` is four files, 132 lines added and 14 removed: the module, the
spec, and the two comments. The two comment files change in comment lines only. Every other file the original review
examined is the same blob as at `143e516` (`focus-later.ts`, `words.ts`, `library.tsx`, `restore.ts`, `locks.ts`,
`restore-rows.tsx`, `report.ts`, `save-copy.ts`, the element inspector, the data form), as are both deployment checks,
the build and Playwright configurations, the lockfile, every other spec, the V5 drawing spec with its limits, and the
whole of `apps/composer/app`, `worker`, `lib`, `packages`, `.github` and `acceptance`.

**How.** In this container (Node 22, pnpm 10.25, Chromium 158 by Playwright 1.61.1, four processors):

- The three artifacts were built from a clean worktree at `a520dda` and compared with those I had built from `143e516`
  and from `main` (section 9.2).
- **The original review's probe was run unedited** against the revised head's artifact (sections 3.2, 7).
- **Three new probes** were written for what the original could not see: every whole-pixel position, the backward
  single step, the 1.7 px case with pictures, the JSON field (`zz-review-tr.spec.ts`, `zz-review-tr-short.spec.ts`); a
  press of the mouse and a tap while the panel is moved (`zz-review-tr-pointer.spec.ts`,
  `zz-review-tr-label.spec.ts`). Where a comparison was wanted they were also run against `143e516`'s artifact and
  `main`'s.
- The candidate's spec was run against `143e516`'s artifact (failing first), against the revised head's once and three
  times over, and against sixteen artifacts each built from the revised head with one change made by script (section
  5).
- The complete experimental suite, CI's unit and type steps, and the V5 drawing budget were run alone (section 9.1).
- CI and production were read, production by GET requests only (sections 9.4, 9.5).

**Reused from the original review, not repeated**: its observations at `143e516` and at `main` (they are the
comparison in sections 3 and 7); its thirty mutants of the recovery and focus code, whose compiled chunks are
byte-identical at the revised head (section 7); its failing-first evidence for the original increment; and its reading
of the record's sections 1 to 21, which are unchanged but for the four marked lines.

Nothing in pull request #199 was changed, and no correction was implemented: the mutants were built in a scratch
worktree and discarded.

## 3. TR-1 against F-1: the keyboard

### 3.1 What was changed [read]

One function, `reveal()` in `apps/composer/experimental/workspace/sticky-clearance.ts` (34 lines changed, comments
included). It runs a frame after focus arrives in the inspector, and again when the focused control's guidance reports
a size. At `143e516` it did nothing for a control that overlapped a bar standing at the panel's foot, on the premise
that the scroll padding keeps every control clear of such a bar; for a text area the premise is false (F-1). At the
revised head:

- a control that overlaps a bar at the foot **by more than half a pixel** is scrolled up until its own foot, and the
  guidance below it, end 8 px above the bar, and never so far that its top passes under the sticky tabs (TR1-D1);
- a bar in the panel's flow over a focused tab is scrolled back as before; a control wholly above the bar has its
  guidance shown as before (I4-D2);
- it applies however focus arrived: by Tab, by script, or by a press of the mouse or a tap (TR1-D2).

The record's account of F-1 (its section 22.2) is my section 3.4 reconciled with the source, and I find it accurate:
the figures are mine, the mechanism is the one I reported, and the branch it names is the one that did nothing.

### 3.2 My original probe, unedited [run]

The probe published with the original review (`zz-review-ir.spec.ts`, sha256 `1568d2c9…`, byte-identical to the
published file) run against the artifact I built from `a520dda`, its expectations on, both A2UI versions
(`outputs/probe/`):

| | At `143e516` (the original review) | At `a520dda` |
|---|---|---|
| Parts Q1 to Q4, R1 to R3, A2, A3 | 58 passed, **4 failed** (Q1 at 800 × 360 and 844 × 390, each version: F-1) | **62 passed, none failed** |
| Q1, 70 stops by Tab, eight sizes | 68 clear and 2 under the bar at each landscape size; 70 clear elsewhere | **70 clear at every size**, both versions |
| Q1, the A4 review's path to "Always supplied", and Space | clear, its hint shown, at every size | the same, to the pixel |
| Q5, one Tab from every wheel position and every control shown there | under the bar: 3 of 611 at 360 × 800, 3 of 606 at 390 × 844, 2 of 565 at 768 × 1024, 4 of 416 at 844 × 390 (A2UI 0.9.1) | **none of 2,198, at either version** (8 of 8 passed) |

The summary of the first row's run differs from the one published for `143e516` only where F-1 was: the four landscape
lines, and two incidental lines (a generated id; a second scroll position that one wheel case no longer shows).
`outputs/probe/summary-143e516-against-revised-head.diff.txt` is the whole difference. The candidate's table of the
same probe (the record's section 23.5) agrees with mine to the stop, at all three builds.

**F-1, as I reported it, is resolved**: at the three portrait sizes and the two landscape sizes, at both A2UI
versions, by the probes that found it.

### 3.3 Every whole-pixel position [run]

My search stepped the panel 40 px at a time and the candidate's new test (P6) steps it 20 px, so neither sees what
happens between. A new probe (`probes/zz-review-tr.spec.ts`, part F1) puts the panel at every whole pixel at which the
field's foot is under the bar or within 10 px above it and the control before it can be reached, and presses Tab once.
Both A2UI versions gave identical results (`outputs/i4/tr-probe-at-revised-head-summary.txt`; at `143e516`, A2UI
0.9.1, `tr-probe-at-143e516-summary.txt`).

| Size | Summary (`edit-summary`): positions; left under the bar at `143e516` → `a520dda`; hint hidden at `143e516` → `a520dda` | State's description: positions; left under the bar at `143e516` → `a520dda` |
|---|---|---|
| 320 × 568 | 127; 63 → **0**; 63 → **0** | 150; 52 → **0** |
| 360 × 800 | 126; 62 → **0**; 62 → **0** | 151; 51 → **0** |
| 390 × 844 | 126; 62 → **0**; 62 → **0** | 151; 51 → **0** |
| 768 × 1024 | 116; 63 → **0**; 63 → **0** | 150; 52 → **0** |
| 800 × 360 | 127; 62 → **0**; 63 → **1** | 92; 4 → **0** |
| 844 × 390 | 127; 62 → **0**; 63 → **1** | 118; 29 → **0** |

"Left under the bar" is by the measure of the original review: more than half a pixel of overlap, or a sampled point
of the field covered. Where the correction moves Summary, the field ends 30 px above the bar and its hint 8 px above
it; where it moves the state's description, the field ends 8 px above it. No position leaves either field under the
tabs.

So F-1 was wider than either of us had counted (about half of the positions near the bar, not three landings a size),
and the correction clears all of it but one position at each landscape size (section 3.6). 320 × 568, which neither P6
nor P7 runs, behaves as the others.

At a device pixel ratio of 3 (part F2, touch on) the results are the same at every position reached; positions a third
of a pixel apart could not be set from script (LIMITATIONS.md).

### 3.4 One step backwards, and forwards at two more sizes [run]

P7 walks backwards at the two landscape sizes only, and my Q5 searches forwards only. Parts PB and PF make the single
step from every wheel position 40 px apart and every control shown there (A2UI 0.9.1,
`outputs/i4/tr-pairs-at-revised-head-summary.txt`):

| | Single steps | Landed under the bar | Landed under the tabs, wholly or partly |
|---|---|---|---|
| One Shift+Tab, at 360 × 800, 390 × 844, 768 × 1024, 800 × 360, 844 × 390 | 2,606 | **0** | 34, 37, 37, 36, 41 (IR-RL-5, section 8) |
| One Tab, at 320 × 568 and 800 × 360 (the sizes Q5 does not run) | 964 | **0** | 6, 7 (IR-RL-5's forward case, as in Q5) |

With Q5, 7,966 single steps at the revised head, none ending under `sheet-next`.

### 3.5 I4-AC2 and I4-AC3, and the 1.7 px case

**I4-AC2** ("every control in the inspector reached by Tab, forwards and backwards, is wholly above `sheet-next`; no
reached control is hidden by it, even in part"): **met**, at every size I4 names and at the two landscape sizes, in
the walks, in 7,966 single steps and at every whole-pixel position of section 3.3, with one qualification I state
rather than hide. At four positions (the state's description from 2,045 px at 360 × 800 and from 1,958 px at 390 ×
844; Summary from 490 px at 800 × 360 and from 444 px at 844 × 390) the field's foot is 0.33 or 0.03 px below the
bar's top. That is under the half pixel that the candidate's tests and my own measure both allow, and it is not a
thing a person can see; I count the criterion met, and record the four.

**I4-AC3** ("wherever it fits between the panel's top and the bar, the guidance that follows a reached control ends
above the bar; the control itself is never moved under the panel's top or its tabs to show it"): **met but for F-4**
(section 3.6): one whole-pixel position at each landscape size at which Summary's hint is wholly under the bar
although it fits. The second half of the criterion holds everywhere I looked: no control was moved under the tabs by
the correction at any position, and where the field cannot fit (section 3.7) its top is held at the tabs. No test of
the candidate's would notice if that limit were removed (mutant t4, section 5.3: the original review's T-2, which now
covers TR1-D1's move as well).

**The 1.7 px case.** The record (section 23.3) reports that at 390 × 844, from 1,960 px, the state's description stood
1.7 px above the bar before the Tab, was not moved, "is wholly shown, and its focus indicator is its border colour,
inside its box". Measured (part X1, with pictures in `outputs/i4/shots/`):

- The measurement is right: the field is at 701.33 to 773.33 px, the bar from 775; gap 1.67 px; the browser does not
  move it (the caret's line is in view) and nor does the correction (the field does not overlap the bar).
- **Against the criteria as written it passes.** I4-AC2 asks that the control be wholly above the bar: it is. I4-AC3
  does not apply: this field has no guidance. TR1-AC1 asks that it be "wholly clear of `sheet-next` (no sampled point
  is the bar; no overlap)": it is. TR1-D1 as decided acts "when the focused control overlaps the bar", and here it
  does not. My own TR-1 asked that the field be "kept wholly clear of the sticky bar": it is. Nothing that was
  required promised the 8 px.
- **It is not one case but a band.** At every whole pixel at which the browser leaves the field's foot from half a
  pixel under the bar to 8 px above it, nothing moves it: nine positions at each of 360 × 800 and 390 × 844 (gaps
  −0.33, 0.67, 1.67, … 7.67 px), eight at 320 × 568 and at 768 × 1024, none at the landscape sizes (there the field is
  always moved). P6's positions, 20 px apart, happened on one of them.
- **The reason the record gives is not accurate.** The field's focus indicator is not only its border colour. Focused
  from the keyboard it also carries the global `:focus-visible` outline: 2 px, solid, offset 2 px
  (`apps/composer/app/globals.css`; computed style read in the page). The outline's lower side is therefore drawn 2 to
  4 px below the box, **wholly under the bar** when the gap is under 2 px (three of the nine positions, the reported
  one among them) and partly under it when the gap is under 4 px (two more). In the pictures the ring is drawn on
  three sides and cut off by the bar on the fourth.
- **It is nonetheless visibly focused.** Three sides of the ring and the changed border colour are in view, and all of
  the field's text. WCAG 2.2 SC 2.4.7 and SC 2.4.11 are met. And it is not new: the same positions gave the same gaps
  at `143e516`.

So the reported case is acceptable against the criteria, and I do not make it a condition. It is recorded as **N-5**
(the 8 px that TR1-D1 keeps for a field it moves is not kept for one the browser leaves inside that line, and the
ring's lower side is then hidden), with a correction of the record's sentence required (**R-3**, in TR-5). Whether the
8 px line should be kept there too is the owner's to choose; the rule that would close F-4 would give it at no extra
cost.

### 3.6 F-4: half a pixel under the bar, and the hint not shown [run]

At 800 × 360 from 490 px, and at 844 × 390 from 444 px, one Tab from the Name field leaves Summary's foot 0.33 px
(0.03 px) under the bar, and **Summary's hint wholly under the bar**, though field and hint fit between the tabs and
the bar. Both A2UI versions; the same at a device pixel ratio of 3; the same at `143e516`. It is the last position of
F-1's band, and TR-1 does not reach it.

The cause is in the new lines [read]. The overlap that TR1-D1 acts on is computed with half a pixel of tolerance
(`barTop < box.bottom - 0.5`). The return that follows, for a bar standing above the control, is not (`!overlaps &&
barTop < box.bottom`). A field up to half a pixel under the bar is therefore taken to be neither overlapping the bar
nor above it, but below it, and the function returns before the guidance step. At the portrait sizes the field's
fractional offset happens not to fall in that half pixel at any whole-pixel position; at the two landscape sizes it
does, at one position each. A device whose panel rests at fractional positions would meet it at other sizes.

It is small: one position in 127, the field itself hidden by a third of a pixel, and the hint is still announced by a
screen reader (it is the field's description). But it is I4-AC3 not met at a position a designer can reach, in the
lines this revision added, and no test of the candidate's can see it: P6's positions are 20 px apart. My probe's
expectations fail on it: 6 of the 30 tests of that run (F1 at the two landscape sizes and F2 at 844 × 390, at each
version). (A mutant that widens the same tolerance to 4 px, t7, is caught, but by one position at one size, 360 × 800;
section 5.3.) **Required: TR-4.**

### 3.7 The Examples tab's JSON field (IR-RL-8) [run]

The record adds IR-RL-8: TR1-D1 is general, but the inspector's third multi-line field, the Examples tab's JSON field
(`example-json`, eight rows, 172.75 px, no guidance), is on nobody's walk and is not tested. I exercised it (parts J1
and J2):

| Size | Room between the tabs and the bar | At `143e516` | At `a520dda` |
|---|---|---|---|
| 360 × 800, 390 × 844, 768 × 1024 | 542 to 566 px | left under the bar from 7 or 8 of 18 positions (as little as 21 per cent shown) | **clear from all 18**; after Control+End the last line is shown |
| 844 × 390 | 205.8 px | under the bar from 8 of 8 | **clear from all 8** |
| 800 × 360 | 181.2 px (the field and the 8 px fit with 0.4 px to spare) | under the bar from 7 of 7 | **clear from all 7** |
| 667 × 375 | 193.5 px | foot under the bar by 30 px or more | **clear** |
| 640 × 340 | 164.8 px: the field does not fit | foot under the bar by 30 px or more | top kept at the tabs, first line shown, **foot 8 px under the bar**; with the caret on the last line, that line is shown |
| 568 × 320 | 148.4 px: the field does not fit | foot under the bar by 30 px or more | top kept at the tabs, first line shown, **foot 24 px under the bar**; with the caret on the last line, that line is shown |

So F-1 applied to this field too, at every size, and neither my original review nor the candidate had seen it; TR1-D1
corrects it wherever the field fits. Where it cannot fit (a viewport under about 350 px high) the behaviour is the one
the record states: the top is kept and the rest shown as far as it goes, and the line being edited is always in view.
Classification in section 8.

## 4. F-2 and F-3: a press of the mouse, when the correction moves the panel

### 4.1 Why I looked, and what happens

TR1-D2 says the new step "applies however focus arrived … by Tab, by script, or by a tap or click on the part of a
field shown above the bar, which then moves up by the part that was under the bar". The record reasons about fields,
where a press only places the caret. The step does not know what kind of control it is moving, so I asked what it does
to a control that acts on a click.

A click is a press and a release on the same element. With a mouse, focus arrives at the press. One frame later (about
16 ms) `reveal()` scrolls the panel; an ordinary click is held for 80 to 150 ms. When the button is released the
control is no longer under the pointer, the press and the release are on different elements, and the browser sends the
click to their common ancestor instead. **The control is not activated. The panel jumps, and nothing else happens.** A
second click, now that the control is clear, works.

### 4.2 Observed, at three builds [run]

`probes/zz-review-tr-pointer.spec.ts`: the new-field form's "Always supplied" checkbox (`new-field-required`, which
has a hint below it) and its Cancel button (`new-field-cancel`, which has none), placed by script, focus nowhere, then
pressed with the mouse held as a person holds it (button down, three frames and 80 ms, button up). "Delivered" is a
click event reaching the control; for the checkbox, whether it changed is read as well, and always agreed. The figures
are from a run made alone, five trials a case at each of three sizes (`outputs/i4/alone/`). An earlier run of three
trials a case, made while other jobs of mine were running, gave the same result in every held case
(`outputs/i4/pointer-at-*`).

| Case (delivered of trials; 390 × 844, 768 × 1024 and 844 × 390 together) | `main` | `143e516` | `a520dda`, A2UI 0.9.1 and 1.0 |
|---|---|---|---|
| Control: the checkbox, and the button, well clear of the bar | 15 of 15 | 15 of 15 | 30 of 30 |
| **a.** Checkbox wholly shown, 9 px above the bar, its hint under the bar; pressed at its centre | 15 of 15 | **0 of 15**; panel moved 22 px | **0 of 30**; panel moved 22 px |
| **b.** Checkbox with 14 of its 18 px above the bar; pressed 3 px above the bar | 15 of 15 | 15 of 15 | **0 of 30**; panel moved 35 to 70 px |
| **b.** The same, pressed 3 px below its own top | 15 of 15 | 15 of 15 | **0 of 30** |
| **b.** Cancel with 14 px above the bar; pressed 3 px above the bar | 15 of 15 | 15 of 15 | **0 of 30**; panel moved 38 px |
| **b.** The same, pressed 3 px below its own top | 15 of 15 | 15 of 15 | 30 of 30 (the button is still under the pointer after it moves) |
| Every case above, **tapped** (touch, 390 × 844) | 5 of 5 each | 5 of 5 each | 10 of 10 each |

Whether the checkbox changed agreed with whether the click was delivered in every trial. The same holds at each size
and each version taken alone (`outputs/i4/alone/pointer-at-*-summary.txt`).

- **F-2** is the rows marked b: new at `a520dda`, both A2UI versions, all three sizes. It is TR1-D1 moving a control
  that is partly under the bar while the mouse button is down.
- **F-3** is row a: the same mechanism in the step I4-D2 added (the guidance of a control wholly above the bar is
  scrolled into view a frame after focus). It is in `143e516`, which I reviewed, and is unchanged at `a520dda`. It is
  not in `main`.

What it is not:

- **Not touch.** A tap sends its press, release and click together after the finger lifts, so the click is delivered
  before the frame in which the panel moves. Every tapped case was delivered at every build. This is emulated touch in
  Chromium; real devices are A8's.
- **Not the keyboard.** Space and Enter act on the focused control wherever it is.
- **Not a text field.** A field with its hint under the bar, pressed and then typed into, had focus and took the
  character in every trial at every build (part MF): the press has done its work before the panel moves. (At 390 × 844
  the field's own click event was not delivered either, which costs a text field nothing.)
- **Not a press on the label.** Pressed on its words rather than its box, "Always supplied" changed in every trial at
  every build, in both placements (part ML): a label gives its checkbox focus only when the click is complete, so the
  panel moves afterwards. A designer who aims at the words is not affected; one who aims at the box is.
- **Not the select's list.** `new-field-kind` opens its list at the press, and the list was open 300 ms after the
  release in every trial at every build (part MS). Parts MF, ML and MS were run alone, five trials a case, at 390 ×
  844 and 768 × 1024 (`outputs/i4/alone/label-at-*-summary.txt`).
- **Not the wide layouts, as far as I could construct a case.** At 1440 × 900 and 1024 × 768 there is no `sheet-next`,
  and with a confirmation open I could not place a control of the panel partly under it at the foot (part MC placed
  none). I do not claim the wide layouts are free of it; I found no case.
- With the mouse released at once (no time between press and release, which a hand does not do), the click was
  delivered in all but 2 of 210 trials at the revised head. The held timing is the one that matters, and its result
  did not vary in any trial of either run.

### 4.3 Whether it is material

Who meets F-2: a designer with a mouse or trackpad in a window under 900 px wide (the layout that has `sheet-next`): a
desktop window narrowed or set beside another, a tablet with a pointer. They press a checkbox's box, or a button, that
is partly under the approval bar, which is a natural thing to press, since most of it is in view. The first press
scrolls the panel and does nothing; the control is not where the pointer is any more. (A button moves by the part that
was hidden and 8 px, so a press in the upper part of a tall button can still land on it; a checkbox with a hint moves
by more than its own height, so no press on its box does.) For a button such as Cancel, Add or Apply the action does
not happen; for the checkbox the box does not change. Nothing is lost or damaged and the second press works, but the
designer has been told nothing.

I judge it **material to this increment, and the condition of the verdict**, for three reasons. It is a loss of
activation, which is the kind of failure this increment exists to remove, introduced by the correction under review
into behaviour that worked at `143e516` and at `main`. It is certain rather than occasional: every held press in every
trial. And it is unrecorded: TR1-D2 names the press on a partly hidden control as intended behaviour and does not
notice that the click is lost, and no test presses anything with a mouse while a control is under the bar.

I do not put it under a WCAG 2.2 success criterion; it is a functional regression for pointer users, in an increment
whose subject is interaction readiness.

### 4.4 F-3, and my own omission

F-3 is narrower: of the six controls in the Design tab that have guidance below them (part INV: Summary, the new
field's name, kind, "Always supplied" and example, and a state's title), four are text fields, where the press has
done its work before the panel moves, one is a select, whose list opens at the press, and one is the checkbox. So F-3,
as far as I can find, is one control, "Always supplied", pressed on its own 18 px box while its hint is under the bar.

**I accepted `143e516` without having tested this.** The original review tested I4 with the keyboard and the wheel.
Where it needed a tap or a click on a control already in view it put focus there by script (its LIMITATIONS.md says
so: "I did not drive that with a pointer"), and it never pressed a control with a pointer at the moment I4-D2 moves
the panel. So it did not see that the guidance step takes a control out from under the pointer. The omission is mine,
and it is recorded in this review's LIMITATIONS.md. It does not change the original verdict (which was already
TARGETED REVISIONS REQUIRED) or anything the owner accepted about RU-RL-1, RU-RL-1a or RL1a-D3, none of which is
involved.

F-3 is outside the limit set for this review (it is neither TR-1 nor TR-2, and it is previously accepted behaviour
preserved, not broken). I therefore do not make it a condition. But it is the same defect as F-2, in the same
function, and one rule answers both: **a control pressed with a pointer is not moved before the press is over**. I
recommend the owner direct it with TR-3 rather than carry it.

## 5. E-12, the replacement control, and what the tests pin

### 5.1 Failing first, and passing [run]

The candidate's spec as at the revised head (blob `ac103479…`), both A2UI versions
(`outputs/regression/candidate-spec-*.txt`):

| Against | Result |
|---|---|
| `143e516`'s artifact | **14 failed, 72 passed**: P6 at its five sizes and P7 at its two, at each version; every other test passes, as before |
| The revised head's artifact, once | **86 passed** (43 a version) |
| The same, three times over | **258 passed** |

P6 and P7 fail for F-1 and for nothing else, and pass once TR1-D1 is in place. The record's figures (section 23.2: 5
and 2 failed a version; 23.3: 43 passed a version) are what I got.

### 5.2 E-12 [run]

The record predicted (TR1-AC3) that with TR1-D1 clearing the field but not its guidance (NC-T2), P6 would fail on
Summary's hint. It did not, and E-12 says why: when focus arrives the module begins to observe the control's guidance;
the observer's first report arrives after the step has run and asks for the step again a frame later; by then the
field is clear of the bar, and the existing guidance step (I4-D2) shows the hint. Two probes are offered in support.

I built each from the revised head myself (`probes/mutants-tr.py`; the diffs are in `outputs/controls/diffs/`) and ran
P1, P2, P6 and P7 at both versions, where the candidate ran P6:

| Mine | The record's | Result | The record says |
|---|---|---|---|
| t1 | NC-T1: the module as at `143e516` | **Caught**: P6 at five sizes, P7 at two, each version | Caught, 7 of 7 |
| t2 | **NC-T2**: in the overlap case only the control is cleared | **Survived**: 24 of 24 passed | Survived, 5 of 5 |
| t2a | Probe A: TR1-D1 as built, no reveal when watched guidance reports a size | P6, P7 and P2 pass; P1 fails at 390 × 844 (its hint grows after Space, which is that reveal's own purpose) | P6 passes, 5 of 5 |
| t2b | Probe B: both | **P6 fails at all five sizes**, P7 at both, P1 at 390 × 844, each version | P6 fails, 5 of 5, on Summary's hint |
| t3 | **NC-T3**: no guidance is ever revealed; TR1-D1's move of the control kept | **Caught**: P6 at five sizes, P7 at two, P2 at three, P1 at 390 × 844, each version (22 of 24) | Caught, 6 of 7 (P6 at every size, P1 at 390 × 844) |

**E-12 is accurate.** NC-T2 survives for me as it did for the candidate. It survives because of the second reveal and
not for any other reason: with that reveal also removed (t2b) the same tests fail on the hint, and with only that
reveal removed (t2a) TR1-D1 as built still shows the hint in its own single move. The prediction in TR1-AC3 was wrong;
it is recorded as wrong, where it stands, and nothing was removed. What I confirmed is the behaviour. The order of
events inside the frame I take from the source and from the platform's rule that an observer reports an element when
it is first observed; I did not instrument it.

One thing follows that the record says only in passing: in Chromium the guidance half of TR1-D1 is not what shows the
hint. Either half alone would. That is harmless (one move instead of two, a frame apart), and it is why no control of
that half alone can be caught.

**The replacement control is meaningful.** NC-T2 was meant to show that P6's assertion on Summary's hint can fail.
NC-T3 shows exactly that: with no guidance revealed and the field still cleared, P6 fails at every size on the hint,
at both versions. It is also not a duplicate of NC-I3 (which removes the guidance step and, at the revised head,
TR1-D1's move with it): NC-T3 keeps the move. Two further mutants of mine close what NC-T3 leaves: t6 (the guidance
still revealed, the control itself not moved) is caught by P6 at every size, on the state's description; t8 (no reveal
a frame after focus, only when guidance reports) likewise. So each half of TR1-D1's effect has a test that fails
without it.

### 5.3 What the candidate's tests pin, and what they do not [run]

Sixteen mutants of the revised head's module, the candidate's tests at both versions
(`outputs/controls/mutant-summary.txt`). The unchanged control (m0) passed 86 of 86.

| Mutant | Removes | Result |
|---|---|---|
| t1, t3, t6, t8 | as above | Caught |
| t2 | NC-T2 | Survived: equivalent in effect (E-12) |
| **t4** | The limit that keeps a moved control's top below the tabs | **Survived**. The original review's T-2, now also on TR1-D1's move. The behaviour is right at the head (sections 3.3, 3.7) |
| **t5** | The 8 px kept between a cleared control and the bar | **Survived**: the tests ask that the field not overlap the bar, not how far above it ends |
| t7 | A field up to 4 px under the bar is left there | Caught, by P6 at 360 × 800 only (one of its positions leaves Summary between half a pixel and 4 px under) |
| i1 | The scroll padding (I4-D1) | Caught, **by P4 at 390 × 844 only** |
| i3 | Any scrolling on of the panel (I4-D2 and TR1-D1) | Caught: P1, P2, P6, P7 |
| i4 | The rule for a bar in the flow over a focused tab | Caught: P5 at four sizes |
| i5 | The rule for a confirmation over the tabs with focus in it | Caught: P3 at four sizes |
| i7 | The bar measured by its border box | Caught: P4 at 390 × 844 |

Twelve of the fifteen are caught, at both A2UI versions alike. Three survive (t2, t4, t5); none is a fault at the
head. t2a and t2b are the record's probes of a mechanism rather than controls of a decision, and are counted here as
caught because a test fails with each.

- **The record's note on NC-I1 is right** (i1): with TR1-D1 in place, a control left under the bar for want of the
  padding is scrolled clear a frame later, so P1 and P2 no longer notice the padding's absence; P4, which asserts the
  padding itself, still does. The padding is now pinned by one assertion at one size. That is enough to catch its
  removal, and I record it as a thinning of coverage, not a gap.
- **Nothing pins**: the 8 px (t5); the limit at the tabs (t4); the half pixel of F-4 (no position of P6 or P7 falls in
  it); a press of the mouse on anything under or near the bar (F-2, F-3); the JSON field (IR-RL-8). The first two
  behave correctly at the head. They are test obligations **T-7** and **T-8**, with T-2.

## 6. TR-2: the record and the commentary

**The corrections are accurate, and nothing historical is rewritten** [read;
`outputs/identity/scope-and-preservation.txt`, `probes/record-additions.py`].

| TR-2 asked for | What was done | Checked against |
|---|---|---|
| I4-AC2 and I4-AC3 recorded as not met at `143e516` | Section 20's row keeps "Met at 390, 360 and 768 px" and gains, marked and in italics, "**not met at `143e516`**", why, and where the state after TR-1 is recorded | My sections 3.4 and 10 (F-1, R-1): accurate |
| `promote-confirm` | Section 3.1, IR-RL-6 and the module's header now say it is in the New composition dialog's own scroller (`nc-blocks`), which the module does not watch, and that of the two only `restore-confirm` is on the inspector's code path | The source (`library.tsx`, the dialog), and my section 3.5: accurate |
| IR-RL-5 restated | The row gains my eight pairs of counts (7, 4; 7, 3; 6, 1; 7, 10; 22, 10; 11, 12; 1, 1; 0, 2), the forward case onto `edit-name`, "an SC 2.4.11 failure, material to Pilot's accessibility", and the owner's designation | My section 3.6, figure for figure; A6-DECISIONS section 24 |
| IR-RL-7 | Extended with F-1's mechanism (Chromium scrolls a text area's caret, not its box) | My section 3.4 and `textarea-focus-scroll.txt` |
| `reveal()`'s comment | Rewritten: says what each branch does, the overlap case included | The code, line by line (section 3.1): accurate, but for the half pixel of F-4 |
| `projects-home.tsx`: "Check again is never disabled" | Now "not disabled while its own check runs (only while another recovery action does)" | `restore-rows.tsx` (`disabled={busy}`), `busy` being `restoring`, which the check does not set and Finish restoring does: accurate |
| The unit file's header: "F1 to F6" | "F1 to F8" | The file has eight focus tests, F1 to F8 |

How it was done:

- **INTERACTION-READINESS.md**: 357 lines added, 4 changed. Each of the four changed lines (the rows of IR-RL-5,
  IR-RL-6, IR-RL-7, and of I4-AC2 and AC3 in the acceptance matrix) keeps every character it had, in order, with one
  marked insertion. Sections 22 and 23 are new. No line is removed.
- **A6-DECISIONS.md**: section 24 added (21 lines); sections 1 to 23 untouched. **ROADMAP.md**: 11 lines added.
- **My original review** is preserved in the branch unedited: commit `a27bce7` adds its 145 files and nothing else;
  its tree at `a520dda` (`5a0a1390…`) is the tree at `fad47fb`; 144 of 144 checksums verify from a clean extract of
  the head.
- **The earlier evidence** under `interaction-readiness-evidence/` is unchanged: 117 files added under `revisions/`,
  one row added to its README, and the manifest extended by 118 lines with the README's line replaced. No file
  deleted, renamed or otherwise modified.
- The comment-only changes compile to nothing: the chunk that holds `projects-home.tsx` is byte-identical to
  `143e516`'s (section 9.2).

**What the new sections get wrong** is small, and is theirs, not history's:

- **R-3.** Section 23.3: the state's description 1.7 px above the bar has "its focus indicator [as] its border colour,
  inside its box". It also has a 2 px outline at a 2 px offset, whose lower side is under the bar there (section 3.5).
- **R-4.** Section 23.3: "Each field, and Summary's hint, ends at least 8 px above the bar but one" is true of P6's 63
  positions. At whole-pixel steps the state's description is left inside the 8 px line at eight or nine positions a
  portrait size, and Summary's hint is hidden at one position a landscape size (sections 3.5, 3.6). Section 23.10's
  "met at the revised head" for I4-AC3 is subject to F-4.
- **R-5.** Sections 22.3 (TR1-D2) and 23 do not record what TR1-D1 does to a press of the mouse on a control that is
  not a text field (F-2), nor that the step I4-D2 added had the same effect at `143e516` (F-3).
- IR-RL-8 says the JSON field "is not" tested; it could now say that it was exercised by this review, and how it
  behaves (section 3.7).

These are for TR-5, by addition as before.

## 7. RU-RL-1, RU-RL-1a and RL1a-D3 are intact

**The code is the code I reviewed** [read; run]. `projects-home.tsx` changes in one comment; `focus-later.ts`,
`words.ts`, `restore-rows.tsx`, `restore.ts`, `locks.ts`, `report.ts` and `save-copy.ts` are the same blobs as at
`143e516`. In the built artifact the chunk that holds Projects and the recovery rows (113) and the chunk that holds
the recovery library (271) are **byte-identical** to `143e516`'s (section 9.2). What a browser runs for these three
items has not changed by one byte.

**The behaviour is the behaviour I observed** [run]. The original probe's parts for them, unedited, at the revised
head, both design systems and both A2UI versions (`outputs/probe/probe-as-published-at-revised-head-summary.txt`):

| | At `a520dda` | Against `143e516` |
|---|---|---|
| **RU-RL-1** (R1, R2, R3): Check again under five faults; a check that fails after a returned outcome; Projects' first showing under a fault | In every case the status line is not busy, the alert is "CHECK-STOPPED" with "Reload the page to check again.", focus is where the record says (Check again; the row's action; Restore a copy; the Projects link), no row is disabled, and storage changes only as the chosen action changed it: nothing is removed, no journal, registry entry or lock is touched by the stopped check | Line for line the same |
| **RU-RL-1a** (A2 "none", "key-shift", "enter-again"): no deliberate move | Focus restored to the action's control | The same |
| **RL1a-D3** (A2, the deliberate moves: by script, by Tab, by Shift+Tab, by a click on a control, by a click on a blank part of the page) | Focus stays where the designer put it, on every path | The same, row for row |
| A3: Finish restoring on another row while a slow check runs | Offered and usable | The same |
| **RU-RL-1a**, repeated (A1): Finish restoring after a returned refusal, pressed again and again, four timings, Enter and click | **1,400 of 1,400**: focus is on Finish restoring 300 ms after it settles, in every timing (100 a timing, 400 ordinary, each for Enter and for click) | 2,800 of 2,800 at `143e516` |

The summary of this run differs from the published one for `143e516` in the F-1 lines and two incidental lines only
(section 3.2); every R, A2 and A3 line is identical.

**The tests still pin them.** The candidate's K1 to K7 and A1 to A3 pass at the revised head, once and three times
over, and are unchanged in the spec (P6 and P7 are its only additions); the 16 unit tests of
`interaction-readiness.test.ts` pass, the file changed in its header comment only. The original review's thirty
mutants were not rerun: the code they mutate is unchanged, and so are the tests that caught them.

**TR-1 does not reach them.** `sticky-clearance.ts` is the inspector's; the recovery rows are on Projects, a different
page with no sticky bar. F-2 and F-3 concern a press of the mouse in the inspector and have nothing to do with
RL1a-D3's rule about focus on Projects.

The owner accepted the original review's conclusions on these three and did not reopen them (A6-DECISIONS section 24).
I find nothing that would reopen them.

## 8. IR-RL-5 and IR-RL-8

**IR-RL-5 is unchanged, in behaviour and in standing.**

- *Behaviour* [run]. On my walk (Q1) the stops under the sticky tabs going backwards, wholly and partly, are at the
  revised head exactly what they were at `143e516`, at every size and both versions: 7, 4 at 320 × 568; 7, 3 at 360 ×
  800; 6, 1 at 390 × 844; 7, 10 at 768 × 1024; 22, 10 at 800 × 360; 11, 12 at 844 × 390; 1, 1 at 1024 × 768; 0, 2 at
  1440 × 900. Forwards, Q5 finds the same landings under the tabs as before (`edit-name` six times a size;
  `new-field-cancel` once at 768 × 1024 and 844 × 390). TR1-D1 never moves a control under the tabs (section 3.3), so
  it adds nothing to IR-RL-5; and it removes nothing from it.
- *The backward single step*, which I had not measured before (part PB, section 3.4): of 2,606 single Shift+Tabs at
  five sizes, 185 land under the tabs, 90 of them wholly. This is IR-RL-5 seen another way, not an addition to it, and
  it bears out the original review's judgement that it is material: a keyboard user going backwards meets it from most
  places in the panel.
- *Standing* [read]. A6-DECISIONS section 24: "designated **a mandatory pre-Pilot accessibility correction, separately
  authorized**. **Not implemented in this pull request**", and under "Not authorized": "IR-RL-5's correction until
  separately authorized". The record repeats it in sections 18 (IR-RL-5's row), 22.1, 22.6 and 23.11. It is designated
  separately, by name, as mandatory before Pilot, and no line of this pull request implements it: no change to the
  tabs, to `library.tsx` or to any style.

**IR-RL-8: a retained limitation of test coverage; not material; not a condition.**

- What it says is true: no test of the candidate's reaches `example-json`.
- What it leaves open I have closed by observation (section 3.7): at every size the increment names, and at the two
  landscape sizes, the field is cleared from every position, at both A2UI versions; it was not at `143e516`.
- Its stated exception is real but narrow: a viewport under about 350 px high (640 × 340, 568 × 320 among those I
  tried), where an eight-row field cannot fit between the tabs and the bar. Its top stays at the tabs and its foot is
  under the bar by 8 to 24 px; the line being edited is always shown, so nothing typed is hidden. That is the
  behaviour IR-RL-4 already accepts for guidance taller than the room, and the right one when something must give.
- I class it with the original review's T-1 to T-6: **a test worth adding when the module is next touched** (a walk
  onto `example-json` at one portrait and one landscape size), which TR-3 and TR-4 will be. It is not required for
  acceptance, and it goes to A8 with the other fields for real devices, where on-screen keyboards make short viewports
  the ordinary case.

## 9. Regression, isolation, manifests, CI, production and the thresholds

### 9.1 Regression [run]

Run by me at `a520dda`, each alone (`outputs/regression/`):

| | Result | The record (section 23.6) and CI |
|---|---|---|
| The candidate's spec, both versions | 86 passed; three times over, 258 passed | 43 a version; five times over, 215 a version |
| **The complete experimental suite**, both versions | **1,203 passed, 5 skipped**, none failed or flaky (44.5 minutes) | 861 and 342 passed, 5 skipped: **1,203 passed, 5 skipped**; CI the same |
| `pnpm test`, every package | Every package passes: Composer **2,415 of 2,415** (`interaction-readiness.test.ts` 16), composer-core 1,104, authority 421 and 3 skipped, block-bench 305, and the other thirteen as in CI | Composer 2,415; CI the same |
| `pnpm -r typecheck` | 18 of 18 clean | 18 of 18 clean |
| RU-RL-1a, repeated | 1,400 of 1,400 (section 7) | not rerun by the candidate |

The count is the one at `143e516` (1,189 passed, 5 skipped) and the fourteen new tests: P6 at five sizes and P7 at
two, at each version. The five skips are the same five.

Not run by me: the local demonstration (69), agent mode (90), smoke and product (131), the experimental and local-only
builds against the real local agent (10), and the default suite (109). The candidate ran the first four and CI ran all
five at this head; the default artifact is byte-identical to `143e516`'s (9.2), and nothing those suites exercise
changed.

### 9.2 Artifact isolation [run]

The default, experimental and local-only artifacts built from a clean worktree at `a520dda` (`outputs/isolation/`):

| | Against `143e516` | Against `main` |
|---|---|---|
| **Default artifact** (what production serves) | 30 files: 27 byte-identical, 3 differing only in the build's own identifiers. **Unchanged** | **Unchanged** |
| `check-default-artifact` | 30 files clean of 138 markers | |
| **Experimental artifact** | 58 files: 51 byte-identical, 6 differing only in content hashes, and **one that differs: chunk 652**, the chunk that holds `library.tsx` with `sticky-clearance.ts`, by four runs of tokens that are TR1-D1 and nothing else (33 characters longer) | Differs in the chunks the increment touches (113, 271, 337 renumbered 652, 547 and the runtime), as at `143e516`, with TR1-D1 added |
| Chunks 113 (`projects-home.tsx`) and 271 (the recovery library) | **Byte-identical** | |
| **Local-only artifact** | The same four runs in its own copy of the module (chunk 953) and the runtime's consistent renaming | |
| `check-experimental-deploy` | "configs and artifact pass"; `out-local` carries all 4 runner markers, `out-experimental` none | |

This agrees with the record's section 23.7 (it counts three runs in the module where my comparison splits one of them
in two). TR1-AC6 and TR2-AC3 are met: nothing a default user receives changes, and in the experimental artifact only
the module's chunk does.

### 9.3 Checksum manifests [run]

From a clean extract of `a520dda` (`git archive`), every `SHA256SUMS` under `docs/`
(`outputs/identity/manifests-at-revised-head.txt`): 57 manifests, **56 verify in full**. The one that does not is
inherited and not this pull request's (`a6-2-evidence/main-ci-failure`, 27 of 28, as at `143e516` and before). In
particular:

- `functional/interaction-readiness-evidence/`: **330 of 330**, every file in the directory listed, 117 of them under
  `revisions/`;
- the preserved original review: **144 of 144**, its tree equal to the published one.

### 9.4 CI run 50829525288 [read]

Read from GitHub's REST API and the two jobs' logs (`outputs/ci/`). The run is for the event `pull_request` on head
`a520dda3ef6d36356957ceef598244bb2eb64807`, attempt 1, conclusion success, and is the only run for that commit. The
`test` job checked out the merge of `a520dda` into `697aa66`, whose tree is the head's own tree (the base is an
ancestor). From its log:

| Step | Result |
|---|---|
| `pnpm test` | Every package passes; Composer **2,415 of 2,415**, `interaction-readiness.test.ts` 16 |
| `pnpm -r typecheck` | Clean |
| Default browser suite | 109 passed, 4 skipped |
| `check-default-artifact` | 30 files clean of 138 markers |
| Smoke and product | 131 passed |
| Agent mode | 90 passed |
| **Experimental suite, both versions** | **1,203 passed, 5 skipped** (35.5 minutes) |
| Local demonstration | 69 passed |
| Experimental and local-only against the local agent | 10 passed |

No retry and no flaky, interrupted or did-not-run line in any browser step. The second job (`protocol-p0`) succeeded.
The figures in the pull request's description are these.

### 9.5 Production identity [read]

GET requests only (`outputs/production/`), at 17:28 UTC and again at 21:39 UTC, with identical results:

- The deployment serving is `a24faa66`, version `fc49c96c` at 100 per cent (Recovery UX's merge build), as at the end
  of the original review and as the record states.
- `HOSTED_AI` "off"; `BETA_OPERATOR_LOG` off; D1 databases 0; `/api/authority` 404; `/api/models` scripted only.
- None of this increment's phrases is in any script the public site serves.
- Version uploads that are **not deployed**: Cloudflare's Git integration uploads a preview for every branch push.
  `3be18ce6` (15:07 UTC) is the push of `a520dda`, under the pull request's branch alias; it is later than the
  record's own list, which was read before the push and says so. `6ba44e9d` is my original review's branch. Neither
  serves traffic.

Nothing was deployed, merged or activated by the revisions, and nothing by me.

### 9.6 The performance thresholds

`e2e/composer-v5-drawing.spec.ts` is the same blob as at `143e516` and at `main`: `LIMIT = { strip: 1.35, overview:
2.1 }`, the 1.40 to 1.70 watch range for Overview unchanged in the record, nothing recalibrated. No Playwright
configuration changed.

- CI at `a520dda`: strip **1.07**, Overview **1.63** (inside the watch range, as it has been).
- Mine, `143e516`'s artifact and the revised head's alternately, three times each, one worker: strip 0.99, 0.87, 1.19
  and Overview 1.51, 1.52, 1.74 at `143e516`'s; strip 1.19, 1.07, 1.02 and Overview 1.66, 1.62, 1.59 at the revised
  head's. All six pass, and the two sets overlap.

The revisions change one function that runs on focus in the inspector, in a chunk the V5 journeys do not exercise
differently; I would expect no effect and see none.

## 10. Findings

Numbered on from the original review's (F-1; N-1 to N-4; D3-1; T-1 to T-6; P-1; G-1; R-1, R-2).

| | What | Class | Material | Section |
|---|---|---|---|---|
| **F-2** | With TR-1, a control partly under `sheet-next` and pressed with a mouse is moved before the button is released and does not receive its click: the checkbox does not change, the button does not act. Delivered at `143e516` and at `main`. Both A2UI versions, 390 × 844, 768 × 1024, 844 × 390 | Defect introduced by TR-1; previously accepted behaviour not preserved | **Yes: the condition of the verdict** | 4 |
| **F-3** | The same mechanism in the step I4-D2 added, present since `143e516`: "Always supplied" pressed with a mouse on its own box while its hint is under the bar does not change. Not seen by the original review | Defect accepted unseen; outside this review's limit | Yes, to a pointer user; the owner's to direct; recommended with TR-3 | 4 |
| **F-4** | A field whose foot is up to half a pixel under the bar is left there and its hint is not shown: Summary, at one whole-pixel position at each of 800 × 360 and 844 × 390. The last position of F-1 | Defect in TR-1's lines; I4-AC3 not met at that position | Low; required (TR-4) | 3.6 |
| N-5 | The 8 px that TR1-D1 keeps is not kept for a field the browser leaves from half a pixel under the bar to 8 px above it (eight or nine positions a portrait size, the reported 1.7 px case among them); under 4 px the lower side of the focus ring is under the bar. The criteria as written are met | Observation | No | 3.5 |
| R-3, R-4, R-5 | The record: the focus indicator at 1.7 px; "at least 8 px above the bar but one" holds for P6's positions only; TR1-D2's effect on a press, unrecorded | Record | No; TR-5 | 6 |
| T-7 | No test presses a control with a pointer while it is under or near the bar | Test gap | With TR-3 | 4, 5.3 |
| T-8 | No test steps through the bar's line a pixel at a time; none pins the 8 px or the limit at the tabs (T-2); none reaches `example-json` | Test gap | With TR-4, in part; otherwise deferred | 3.6, 5.3, 8 |
| IR-RL-8 | The JSON field is untested; observed clear wherever it fits, top kept where it does not | Retained limitation | No | 3.7, 8 |
| IR-RL-5 | Unchanged, and designated by the owner | Mandatory before Pilot, separately authorized; not this pull request's | Material to Pilot | 8 |
| E-12 | Accurate; NC-T3 a meaningful replacement | Verified | | 5.2 |
| TR-1 on F-1 | Resolved by the probes that found it, at the reported sizes, both versions; all but F-4's one position at whole-pixel steps | Verified | | 3 |
| TR-2 | Accurate; by addition; history kept | Verified | | 6 |
| RU-RL-1, RU-RL-1a, RL1a-D3 | Intact: code byte-identical, behaviour line for line | Verified | | 7 |
| Regression, isolation, manifests, CI, production, thresholds | As reported | Verified | | 9 |

## 11. A8, the thresholds and the deferred obligations

**A8 is retained in full and not begun.** Everything in this review was observed in one Chromium build at emulated
sizes with emulated keyboard, mouse and touch. Real-device, other-browser and screen-reader verification remains
mandatory, with the original review's three additions (other engines' scroll to a focused control, including a text
area under a scroll padding; RL1a-D3 where a click does not focus and with a screen reader's reading cursor;
announcement). This review adds three for A8's list:

4. **A press and a tap on real devices and in other engines** (F-2, F-3). Where a tap focuses before the finger lifts,
   or where a click does not focus a button at all (Safari; Firefox on macOS, as I understand them), the outcome may
   differ in either direction from what Chromium's emulation shows.
5. **Panels that rest at fractional positions** on high-density screens (F-4, N-5). From script I could set whole
   pixels only.
6. **An on-screen keyboard**, which makes a viewport under 350 px high the ordinary case for a field being typed in
   (IR-RL-8).

**The performance thresholds are preserved**: strip 1.35 and Overview 2.1 with its 1.40 to 1.70 watch range, the
spec's blob unchanged, nothing recalibrated (section 9.6).

**Every deferred obligation is preserved.** The record's section 23.11 and A6-DECISIONS section 24 carry them, and I
checked the list against the original review's sections 10 and 11: IR-RL-1 (A8) unchanged and mandatory; IR-RL-2 to
IR-RL-4, IR-RL-6 (as corrected) and IR-RL-7 (as extended); IR-RL-5 with the owner's designation; IR-RL-8 added; the
original review's N-1 to N-4, D3-1, T-1 to T-6 (of which T-5 is now met by P6 and P7), P-1 and G-1; RO-1 to RO-4 and
the reliability checkpoint's six items; RU-RL-2 to RU-RL-4; R28 and N29. None is dropped, weakened or marked done
without evidence. The reliability assessment is not begun, by the candidate or by me.

## 12. What remains, and whose it is

| | Whose |
|---|---|
| **TR-3** (F-2; and F-3 if directed), **TR-4** (F-4), **TR-5** (the record), within section 23's authorization for I4 as TR-1 was | The owner's to direct; the candidate's to make |
| Whether F-3 is corrected with TR-3 (recommended) or carried by name | The owner's |
| Whether the 8 px line is kept for a field the browser leaves inside it (N-5) | The owner's; not required |
| A further targeted review, limited to TR-3 to TR-5 and to what this review found intact | An independent reviewer's, on the owner's request |
| **IR-RL-5**: mandatory before Pilot, separately authorized, not begun | The owner's to authorize |
| **A8**: real devices, other browsers, screen readers, with the six additions | Retained; not begun |
| The reliability assessment; A7; any later increment | Not begun |
| Merging, deploying or activating anything | Not authorized; not done |

Pull request #199 remains in draft at `a520dda`. I changed nothing in it, made no comment on it, implemented no
correction, and merged, deployed and activated nothing.
