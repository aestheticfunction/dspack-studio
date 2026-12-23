# Inspector Interaction Safety (F-5, IR-RL-5, IS-RL-1, IS-RL-7, IS-RL-8, IS-RL-6) — independent acceptance review

Pull request #200 of `aestheticfunction/dspack-studio`, draft, at the exact head
`8124f74414e6f1785f62c032a2ad893577c98c55` (branch `claude/friendly-volta-7nuhht`, base `main` at
`a7094c0eb4ffc991405323888fcb8ed7720509d0`).

This is the independent acceptance of the Inspector Interaction Safety increment and its two authorized extensions
(`functional/A6-DECISIONS.md` sections 27, 28 and 29). It follows the review that found F-5 and designated it, beside
IR-RL-5, a mandatory correction before Pilot (`interaction-readiness-second-corrections-review/`, published at
`e09306d`; it is not on `main`, and this pull request preserves it byte for byte, so the path resolves once the pull
request is merged), and the review that first measured IR-RL-5
([../interaction-readiness-review/](../interaction-readiness-review/), section 3.6).

Read for this review: `functional/A6-DECISIONS.md` sections 26 to 29; `functional/INSPECTOR-SAFETY.md`, all 40
sections; the three evidence directories beside it (`functional/inspector-safety-evidence/`,
`functional/inspector-safety-withdrawal-evidence/`, `functional/inspector-safety-final-evidence/`); the pull
request's description; its 26 commits; and the source they touch. Those paths are the pull request's; this review is
published on its own branch from `main`, where they do not exist yet.

Everything below that is stated as observed was run or read by me. **[run]** marks what I executed; **[read]** what I
read from the repository, from GitHub or from Cloudflare. Outputs are under `outputs/`, the probes that produced them
under `probes/`. What I did not establish, and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md).

## 1. Verdict

**TARGETED REVISIONS REQUIRED.**

Most of the increment is accepted as it stands. **F-5 is corrected**: by the original review's own probe, unedited, no
place is left at which a second press where a state's Remove… was pressed can remove the state, at any of 16 sizes, at
either A2UI version, by mouse or by tap, and a finger-wide contact does not change that. **IR-RL-5 is corrected**: the
walk in which it was first counted finds no keyboard stop under the tabs at any of its eight sizes, where `main` gives
exactly the counts the first review recorded. **IS-RL-1 and IS-RL-7 are corrected** in the inspector on the same
terms as F-5. Deliberate confirmation, cancellation and the keyboard are as they were, what the authority records is
identical to `main`'s in every case compared, and the earlier interaction work is preserved.

**One thing is not corrected for touch, and it is the condition of this verdict (F-6, section 6).** For the
Playground's withdrawal (IS-RL-8) and for the version menu's items where the acting button is kept above or below the
item (IS-RL-6), the acting button is 6 px and 8 px from the control that was pressed. A browser gives a tap to a
nearby button when the tap itself lands on nothing that acts, and it reaches further than that. **Two ordinary taps at
the same place, 500 ms apart, made with the candidate's own tap primitive, withdraw the approval in the Playground at
every size I tried, 320 × 568 to 1024 × 768, at both A2UI versions; and restore an approval from the version menu on
upright phones and, in a project, at 640 × 360.** The place is the control's last 1 to 3 px on the side of the
acting button; with a contact the width of a finger it is its last 6 to 8 px. The candidate's tests press no nearer
than 4 or 5 px from a control's edge, so they pass. Acceptance criteria IX-AC2 and IX-AC3 ("Pressed twice, mouse and tap: nothing is withdrawn", "nothing is
withdrawn or restored") are recorded as met and are not met by tap. The inspector's own controls, 18 px and more from
their acting buttons, held against every contact I tried, to 32 px.

This is much less than what was there. At the baseline the Playground's withdrawing button lay under the whole control
at every size, and a second press anywhere acted. What remains is narrow, by touch only, and recoverable (a withdrawn
approval is restored by Restore approval…, which runs the checks; a restored one is withdrawn again). I make it a
condition all the same, because it is the hazard this extension was authorized to remove, on the two controls it
names; it is reached deterministically by a repeated tap at one place; the record states the opposite; and correcting
it is small and of the same kind as what was built.

**Required:**

- **IS-TR-1.** For the Playground's withdrawal, and for the version menu's withdrawal and restoration wherever the
  acting button stands above, below or beside the pressed item at less than the inspector's distance: a repeated tap
  at any point of the pressed control, its outermost pixels included, at Playwright's own contact and at a contact
  the width of a finger (16 px radius at least), does not act. With tests that fail first at `8124f74` on those taps
  and that press at the control's edges, not 4 or 5 px inside them. No delay, no ignored press and no change to
  approval semantics, as section 29 already requires. The distance is the candidate's to choose; 18 px held here.
- **IS-TR-2.** The record corrected by addition, history kept: IX-AC2 and IX-AC3 bounded by what F-6 shows; the
  moment after the press (F-7, section 6.4) and the size of section 34's scrolling limit (section 7) stated; "four"
  intermediate CI failures made five (section 9.4); the two Overview readings above the watch range recorded
  (section 11.6); the inventory's "clear at every place measured" qualified for a data field's Remove (section 12.3).

Nothing else needs to be done again. The second review can be confined to IS-TR-1 and IS-TR-2 and to whether what is
accepted here is preserved.

**The seven points I was asked to verify:**

| | | |
|---|---|---|
| 1 | F-5 and IR-RL-5 against the original review's findings and criteria | **Both corrected.** F-5: the original probe, unedited, at the head: **0 places share area** in every case, at 16 sizes, eight of them at both versions (the confirmation opened at 2,081 placements by mouse and 945 by tap; least sideways distance 18.3 px); its double press for real finds **no place to press in 24 of 24** cases, where at `main` it removes the state in **12 of 12**. With a 16 and a 24 px contact nothing lands. IR-RL-5: the original walk at the head, **0 stops under the tabs** at all eight sizes and both versions; at `main` it gives the first review's eight pairs of counts exactly. Sections 3 and 4 |
| 2 | IS-RL-1, IS-RL-6, IS-RL-7, IS-RL-8: deliberate confirmation, cancellation, repeated presses, keyboard, emulated touch | **IS-RL-1 and IS-RL-7: corrected** (18 px and 29.8 px to the side; contacts to 32 px land nothing). **IS-RL-8 and IS-RL-6: corrected for the mouse; not for a tap at the control's edge (F-6): IS-TR-1.** Deliberate confirmation acts at once and records what `main` records (44 of 44 cases identical); cancelling records nothing; opened by keyboard, focus is on the safe button and nothing is moved. Sections 5, 6 and 8 |
| 3 | The remaining IS-RL-6 limitation when scrolling between presses | **Real, larger than the record's sentence suggests, and not a material unresolved defect.** On upright phones a scroll of the sheet by as little as 12 px between the presses brings the acting button under part of the item, and a press there then **acts, 16 of 16** when constructed. It needs a deliberate scroll, in one direction, between two presses; it is not a repeated press at one place. Retained, with its size stated (IS-TR-2) and an A8 item. Section 7 |
| 4 | Approval semantics, state and dependency semantics, previously accepted behaviour | **Preserved.** The approval's and the state editor's handlers are unchanged in the source; the authority's record after each act is identical at the head and at `main`; the earlier interaction specs pass. Section 8 |
| 5 | Failing-first, negative controls, the helper correction at `ef61734` | **Failing-first reproduced** at all three baselines with my own builds. **Controls: all fourteen caught** (the candidate's ten, rebuilt by me, and four of mine), each on the assertion for the part removed. **`ef61734` is test synchronization.** It adds one wait to the tests' own helper; the application's `closeDrawer` is the same blob as `main`'s and behaves the same at `main`; I did not reproduce the CI failure in the tests' own form. Section 9 |
| 6 | The local repeat failures attributed to fixture restoration | **Not reproduced; the cause is not established, by the candidate or by me.** In 411 runs of the repository's own tests at 1.0 on the shared fixture, the Playground's fifteen eight times over among them, none failed in its set-up. The candidate's explanation is plausible and unproven; two alternatives are not excluded. Section 10 |
| 7 | Exact-head CI, regression, isolation, evidence integrity, production, thresholds | **Verified.** CI run 51218457374 on the exact head: every job that ran succeeded, 1,513 passed in the experimental suite. Default artifact unchanged from `main`'s but for build identifiers; 62 of 63 manifests verify in full (the exception inherited); production serves deployment `ab486c29`, as before, and none of this increment; strip limit 1.35 and Overview limit 2.1 unchanged; Overview read 1.691 on the exact head, inside the watch range, and above it (1.73, below the limit) at two intermediate heads, unrecorded. Section 11 |

**IS-RL-10 to IS-RL-14 are classified in section 12.** IS-RL-10 (a project removed for good by a second press, in the
build production serves, at every size) and IS-RL-11 (an approval granted by a second press) are the two that matter
most, and both are as the candidate describes; I found IS-RL-11 at one more size. They are required corrections
outside this pull request and I implemented neither.

A8's real-device, other-browser and screen-reader verification is retained in full and not begun. The performance
thresholds and every deferred obligation are preserved (section 14).

## 2. What was reviewed, and how

**The head** [read; `outputs/identity/`]. Pull request #200 was open, in draft and not merged at both reads I saved (05:47 and 06:09 UTC on 2026-12-23), its head `8124f74414e6f1785f62c032a2ad893577c98c55` on the pull request and on the remote branch, with no review and one comment, a deployment bot's from the day before. GitHub gives its last update as 03:02 UTC, which is CI finishing and is before I built anything. The base is `main` at `a7094c0e`, which is the head's merge
base. 26 commits:

| Commits | What they change |
|---|---|
| `1173c20`, `df4262c`, `76876aa` | The closure records of the earlier increment (A6-DECISIONS section 27's "closure-record reference"): my earlier review preserved, 212 files, the same tree as at `e09306d`; closure readings; INTERACTION-READINESS section 26 added. Documentation only |
| `183bc93` | The record before any code: authorization, baseline, reconciliation, plan |
| `095682c` | The candidate's spec, failing first: S and T |
| `75d14c1`, `677673b` | **The first fixes**: F-5 (two CSS rules and two class names) and IR-RL-5 (`sticky-clearance.ts`), with IS-D7 |
| `9ad89d0`, `5d15c3f` | T6; the record. **The first stop** |
| `cdd87de`, `8343228`, `a336c93` | IS-RL-1: the record, the tests (W), **the fix** (`.cl-withdraw`) |
| `1a94b73`, `76f18e8`, `6a3ac10` | The record. **The second stop** |
| `e2bb0d8`, `3b45afc`, `55e6d8c` | The final extension: the record, the tests (X, P, M, C1), **the fix** (`confirm-place.ts`, the Playground's halves, Restore approval…) |
| `e994782`, `a54e8d6`, `9d269c5`, `41964a8`, `afc0401` | The record; M1 gains a size |
| `ef61734` | The spec's helper `closeSheet` waits for focus: two lines |
| `4fcd5be`, `8124f74` | The record. **The head** |

Outside `docs/` the whole difference from `main` is nine files, 1,477 lines added and 34 removed: one new module and
its unit test (`confirm-place.ts`, 86 lines), four components and `sticky-clearance.ts` in
`apps/composer/experimental/workspace/` (158 lines changed between them), the candidate's spec (1,218 lines) and its
name added to two lists in `playwright.composer-experimental.config.ts`. Nothing in `apps/composer/app`, `worker`,
`lib`, `packages`, `.github`, `acceptance`, the lockfile, any other spec, or the V5 drawing spec with its limits. Among
existing documents only the records changed, by addition, with two lines replaced in the earlier increment's own
closure (`scope.txt`).

**What the fixes are, in the source** [read].

- F-5, IS-RL-1, IS-RL-7: the control stands at the end of its row (`margin-inline-start: auto`), and its confirmation
  is a grid whose last column, the safe button's, is at least as wide as the control (`minmax(6.5em, auto)` for a
  state; `minmax(12em, auto)` for the approval). The acting button is in the first column. The panel and the page
  scroll up and down only, so the two cannot be brought together.
- IS-RL-8: the Playground's control keeps the first half of a two-column grid with a 6 px gap; Cancel takes its
  place; the withdrawing button is in the second half.
- IS-RL-6 and Restore approval… on the canvas: the control passes its box (`pressedBox`, null for a keyboard's click)
  to the confirmation; `confirm-place.ts` then, in a layout effect and again in each of the next six frames, leaves
  the row alone if the acting button's columns are clear of the box, else changes the two buttons over, else adds
  space above or below the row until the acting button is 8 px clear of the box.
- IR-RL-5: `sticky-clearance.ts` moves a control that arrives by keyboard under the tabs to 8 px below them, and
  does nothing for a pointer.

The handlers that withdraw, restore and remove are not edited: every changed line outside the two modules is a class
name, a wrapper element, a CSS rule or the passing of the pressed box.

**How.** In this container (Node 22, pnpm 10.25, Chromium 159 by Playwright 1.61.1, four processors):

- The three artifacts were built from a clean worktree at the head, and the experimental artifact at `main`,
  `5d15c3f` and `6a3ac10` (the three baselines), with the default and local-only artifacts at `main`
  (`outputs/isolation/`).
- **The original review's probes were run unedited**, byte for byte as published at `e09306d`, against the head's
  and `main`'s artifacts (sections 3 and 4).
- **The candidate's spec** was run against each baseline's artifact (failing first), against the head's, against
  fourteen artifacts each built from the head with one change made by script, and in two copies that differ by
  `ef61734`'s two lines (section 9).
- **Five new probes** (`probes/zz-accept-*.spec.ts`): a map of every place each control can be pressed, watched in
  every frame; real repeated presses and taps; a scroll between the presses; the keyboard; aimed presses and what the
  authority then records; the walk under the tabs; the moment after the press; taps at the control's edge with
  contacts of several widths; the inventory; and what closing the sheet does to focus.
- The earlier interaction specs and composer's unit tests were run; CI and production were read, production by GET
  requests only (section 11).

**The machine was busy throughout**: several of these ran at once, at a load of 9 to 23 on four processors. Counts
of what acted are not affected. Every time in milliseconds below was measured under that load (LIMITATIONS.md).

## 3. F-5: a second press where a state's Remove… was pressed

**The rule it is held to** is the one the original review gave when it found it (its section 8.3): after a press on
Remove…, no second press at the same place removes anything, at any window size, with the mouse or by touch; with a
test that fails at `main` at a landscape size and at the head at 360 × 640.

**The original probe, unedited** [run; `outputs/original-probe/summary.txt`]. Part C presses Remove… once at every
place it can stand against the bar and compares the removing button's box with the pressed one once the panel has
settled.

| | Cases | Places at which the confirmation opened | Places sharing area | Least sideways distance |
|---|---|---|---|---|
| Head, mouse, the eight original sizes, both versions | 16 | 1,416 | **0** | 18.3 px (360 × 640) |
| Head, tap, the same sizes | 8 | 945 | **0** | 18.3 px |
| Head, mouse, eight more sizes (360 × 740 to 820 × 1180) | 8 | 665 | **0** | 18.3 px |
| `main`, mouse and tap, 360 × 640, 640 × 360, 844 × 390 | 6 | 894 | 64 | 0 |

Part CX is the double press for real, at 360 × 640 and 844 × 390, by mouse and by tap, 100, 400 and 1,000 ms apart.
At the head, both versions: **no place found at which to press, 24 of 24**, and nothing removed. At `main`: a place
found and **the state removed, 12 of 12**, with the three declarations rewritten.

**My own map** [run; `outputs/accept/summary-hazard-maps.txt`]. Part H presses each control once at every place it
can stand, at 25 sizes from 280 × 653 to 1440 × 900, and watches 21 points of the pressed box in every frame and
timer tick for 50 frames, so that a button passing under the box while the panel moves is seen and not only where it
rests. For a state's removal at the head: 854 places with dependents and 187 without at 0.9.1, 618 at 1.0; **the
removing button is never under the pressed box, at rest or in passing**; 18.3 px to the side at the least. At `main`
the same map finds 75 such places at 16 of 25 sizes.

**Pressed again for real** [run; `summary-parts.txt`, part D and DT]. Twice at 0, 60, 150 and 1,000 ms at three points
across the control, five times at 90 ms, four times at 250 ms, by mouse and by tap, at 320 × 568 and 844 × 390, with
and without dependents: no state removed in any of 224 runs of presses, and the states and the authority's record as
they were.

**A finger's width** [run; `outputs/finger/summary.txt`]. Tapped twice at the point of the control nearest the
removing button, 1 to 16 px inside its edge, with contact radii of 1, 16 and 24 px, at A2UI 0.9.1: no tap's click landed on the
removing button (it is 19.3 px away at 320 × 568 and 360 × 640), and nothing was removed.

**The candidate's tests** S1 to S3 fail at `main`'s artifact on the assertions the criteria name (S1 at 8 of 8 sizes,
S2 at 12 of 12) and pass at the head (section 9).

F-5 is corrected, to the original rule, at landscape and upright sizes, by mouse and by touch.

## 4. IR-RL-5: the inspector's sticky tabs over a focused control

**What it was** (the first review's section 3.6): going backwards by Shift+Tab through the inspector, focused controls
arrive wholly or partly under the sticky tabs, at every size under 1024 px and once at 1024; and forwards onto the
first field. A focused control wholly hidden by author content fails SC 2.4.11.

**The original walk, unedited** [run; `outputs/original-probe/summary.txt`, Q1]. 70 Tabs and then 90 Shift+Tabs
through the panel, each stop classed by what covers it.

| Size | `main`: under the tabs, wholly and partly | Head, 0.9.1 and 1.0 |
|---|---|---|
| 320 × 568 | 7, 4 | 0, 0 |
| 360 × 800 | 7, 3 | 0, 0 |
| 390 × 844 | 6, 1 | 0, 0 |
| 768 × 1024 | 7, 10 | 0, 0 |
| 800 × 360 | 22, 10 | 0, 0 |
| 844 × 390 | 11, 12 | 0, 0 |
| 1024 × 768 | 1, 1 | 0, 0 |
| 1440 × 900 | 0, 2 | 0, 0 |

The `main` column is the first review's "head" column figure for figure, as it should be, since that head is now
`main`. Its part Q2 (Withdraw approval… or Restore approval… open, then Tab, Shift+Tab, and Tab from every wheel
position) is clear at every one of 24 cases at the head; at `main` it has controls partly under the tabs at 360 × 800
and 844 × 390. Its part Q5 makes one Tab from every wheel position and from every control shown clear there, which
is the forward case: **0 of 2,198** single Tabs end under the tabs or the bar at the head (360 × 800, 390 × 844,
768 × 1024, 844 × 390), where the earlier reviews found the first field under the tabs six times a size.

**My own walk** [run; `summary-parts.txt`, parts T and TP]. Six other sizes (280 × 653 to 1366 × 768), in the Sample
and in a draft, every tab of the inspector, 80 Tabs then 110 Shift+Tabs twice over, each stop hit-tested at nine
points: **every stop that is a control of the panel is clear, 8,186 of 8,186**, at the head. At `main`, at the two
sizes run, 161 stops are under the tabs or nearer than 8 px to them. Part TP puts thirteen controls partly under the tabs,
presses each with a pointer, and then returns by keyboard: at the head the pointer's press moves nothing but one
field that moves the same 50 px at `main` (the browser's own scroll for a field taller than the room), and the
control reached again by keyboard is clear in every case in which the keyboard came back to it (10 or 11 of 13; in
the others focus had gone elsewhere); at `main` it is under the tabs in 7 or 8 of 13.

**The approval bar's correction (I4) and pull request 199's keyboard, mouse and touch behaviour are preserved**: the
module's pointer rule is untouched, the earlier specs pass (section 8.4), and the candidate's control `r3`, which makes
the new rule act for a pointer too, is caught (section 9.3).

IR-RL-5 is corrected.

## 5. IS-RL-1 and IS-RL-7: Withdraw approval… and Restore approval… in the inspector

[run; `summary-hazard-maps.txt`, `summary-parts.txt`, `outputs/finger/summary.txt`]

| | Head: places pressed | Acting button under the pressed box | Least distance to the side | Baseline |
|---|---|---|---|---|
| Withdraw approval…, Sample and project (IS-RL-1) | 1,504 at 0.9.1 and 1.0 | **Never, at rest or in passing** | 18 px | `5d15c3f`: 108 places at 19 size-and-route cases |
| Restore approval…, Sample and project (IS-RL-7) | 1,658 | **Never** | 29.8 px | `6a3ac10`: 84 places at 15 cases |

Pressed again for real, by mouse and by tap, as for F-5: nothing withdrawn and nothing restored, no check run, the
authority's record unchanged, in every case that ran to its end (294 runs of presses). One tap case, the Sample's
withdrawal at 844 × 390, did not complete, on a time-out of my own set-up under load (LIMITATIONS.md). With contacts of 1, 16, 24 and 32 px at the
control's nearest edge: no click landed on the acting button (19 to 20 px away for the withdrawal, 30 to 36 px for
the restoration), and nothing acted.

The candidate's W1 and W2 fail at `5d15c3f`'s artifact (11 of 11 and 12 of 12) and X1 and X2 at `6a3ac10`'s; all
pass at the head.

One thing seen and not a defect of the correction (N-10): at A2UI 1.0 at 320 × 568, five presses 90 ms apart at the
middle of Withdraw approval… go, in order, to the control, to "Keep it approved" (which closes the confirmation, as
intended), and then to "Test in the Playground", which stands there while the panel settles, and the page goes to the
Playground. Nothing is withdrawn and the record is unchanged. It is IR-RL-9's kind: a later press on a neighbouring
control, not destructive.

IS-RL-1 and IS-RL-7 are corrected.

## 6. IS-RL-8 and IS-RL-6: the Playground and the version menu

### 6.1 What is corrected

[run; `summary-hazard-maps.txt`]

| | Head | Baseline `6a3ac10` |
|---|---|---|
| The Playground's withdrawal (IS-RL-8) | 338 places at 10 sizes at 0.9.1, 319 at 9 sizes at 1.0 (at 1024 × 480 my probe found no place to press): the withdrawing button is **never under the pressed box**; 6 px to the side at every one | **336 of 336 places, at every size** |
| The version menu's withdrawal, Sample and project | At rest never under the item. Beside it, changed over where needed, on wide and sideways screens; above or below on upright phones | 46 places at 12 sizes |
| The version menu's restoration | The same | 31 places at 14 size-and-route cases |
| Restore approval… on the canvas | Never under the button; 11.8 px to the side at the least | 28 places at 6 sizes |

Pressed again for real with the mouse, and by tap at points 4 per cent and more inside the control: nothing acted in
any case (parts D and DT: 14 runs of presses on each of the six routes at each of 320 × 568 and 844 × 390, by mouse
and by tap; one tap case, the menu's withdrawal in the Sample at 844 × 390, did not complete on my set-up's time-out).

The candidate's P, M and C1 tests fail at `6a3ac10`'s artifact exactly as recorded (52 of 64 at 0.9.1, 48 of 64 at
1.0) and pass at the head.

### 6.2 F-6: a tap at the control's edge acts

[run; `outputs/finger/summary.txt`; probe `zz-accept-finger.spec.ts`]

A browser does not hit-test a tap as it does a mouse. When the tapped point is on nothing that acts, it gives the tap
to a control near it. In this Chromium that reach is a little under 10 px with the 1 px contact Playwright's
`touchscreen.tap` sends, and 14 to 16 px with a contact of 16 px radius, which is nearer a finger's.

The probe taps a control once, and again at the same point, at the point of the control nearest where the acting
button will stand, 1 to 16 px inside the control's edge. A recorder stops a click that lands on the acting button, so
that every inset can be tried; then the same two taps are sent with nothing stopped.

| Control | Sizes | The acting button | With Playwright's own tap, twice, 500 ms apart | With a 16 px contact |
|---|---|---|---|---|
| **The Playground's withdrawal** | 320 × 568, 390 × 844, 844 × 390, 1024 × 768 at 0.9.1; 320 × 568, 360 × 640, 640 × 360 at 1.0 | 7 px from a tap 1 px inside | **Withdrew the approval, at every size, 7 of 7.** Lands at 1 to 3 px inside | Lands at up to 8 px inside |
| **The menu's restoration** | 320 × 568 and 390 × 844 (Sample); 360 × 640 and 640 × 360 (project) | 9 to 9.9 px | **Restored, 4 of 4**, at 1 px inside | Lands at up to 6 px inside; at 1.0 at 360 × 640, 4 px inside, restored |
| The menu's withdrawal, project, 640 × 360 | | 13.5 px | Did not act | **Withdrew**, 3 px inside |
| The menu's withdrawal, Sample; the menu's items on wide screens | | 67 px and more | Did not act | Did not act |
| Restore approval… on the canvas | | 11.8 px and more; far at most sizes | Did not act | Landed once in the scan at 320 × 568 (19.2 px away); did not act when sent for real |
| A state's removal; Withdraw and Restore approval… in the inspector | | 18 to 36 px | Did not act | Did not act, to 24 and 32 px |

The mouse, twice at 2 px inside the same edge, lands on nothing in every one of these.

**Why the candidate's tests pass.** Their helper presses at a fraction of the control's box set in from its edges by
5 px across and 4 px down (`px = b.left + 5 + x*(w-10)`), so no tap is ever in the band that reaches. The geometry
assertions hold as written: the button is 6 px, and 8 px, away. It is the distances that are too small for a tap.

**What it means.** IX-AC2 says "Pressed twice, mouse and tap: nothing is withdrawn", and IX-AC3 "nothing is withdrawn
or restored"; section 38 records both as met. By tap they are not. The original rule ("no second press at the same
place … with the mouse or by touch") is not met for these two controls. On a phone the band is the last few pixels of
the item's upper or lower edge (the item is about 44 px tall) or of the Playground control's right edge; a real
finger's contact is wider than Playwright's, so on a device the band is nearer the 6 to 8 px column than the 1 to 3.
What is lost is recoverable: a withdrawal is undone by Restore approval…, which runs the checks, and a restoration by
withdrawing again. An approval restored by accident is nonetheless an approval nobody chose to give.

**Material; the condition of this verdict; IS-TR-1.**

### 6.3 What I did not find

A tap or a click anywhere else on these controls that acts when repeated at rest. The hazard map's 21 points and the
repeated presses cover the controls' interiors, and nothing there acted.

### 6.4 F-7: the moment after the press

[run; `outputs/window/summary.txt`; probe `zz-accept-window.spec.ts`]

The placement of IX-D3 is made in a layout effect and again over six frames, while the sheet opens and the browser
brings the focused button into view. On upright phones the hazard map sees the acting button under part of the menu's
item in passing: at 39 places in 14 size-and-route cases at 0.9.1 and 9 places in 4 cases at 1.0, for one or two
frames, before it comes to rest clear.

How long, and whether a press can meet it:

| | |
|---|---|
| At this machine's speed | The button is under the item in most presses, for up to about 20 ms, between about 13 and 73 ms after the click |
| A second mouse press **released at once** (held 0 ms), 14 to 51 ms after the first | Its click landed on the acting button in 0 to 7 of 36 trials a case, and **acted for real** in four of five cases when sent with nothing stopped |
| A second mouse press held 40 or 80 ms | **0 clicks** on the acting button in every case |
| A second tap, at this machine's speed | **0 clicks** |
| The processor slowed four and six times, taps 210 to 375 ms apart | A click landed in 1 to 3 of about 108 trials a case in the scan; **0 of 6 acted** when sent for real, in each case |
| The same at `6a3ac10` | Clicks landed at every hold, and acted: the passage was there before, and wider |

A person does not release a mouse button in under a frame, and a double tap does not arrive within 73 ms. So at a
desktop's speed this is not reachable by hand. On a slow phone the passage stretches toward the time a double tap
takes, and in emulation I saw clicks land there and none act. I cannot say from emulation that none would.

**Not a condition.** It is narrower than at the baseline, I could not make a person's press act, and IX-D4 says
honestly that the placement settles over the first frames. It should be stated in the record (IS-TR-2), and it is an
A8 item for a slow device (section 14). IS-TR-1 may well close it too, if the row is placed before it is first
painted.

## 7. The limit: a scroll between the two presses

The record (section 34): on an upright phone, and for the restoration in a project at 640 × 360, no column beside the
menu's item is free, so the acting button is kept above or below it; "if the page is scrolled between the two presses
it can come under the pointer".

**What scroll, and how much** [run; `summary-parts.txt`, part SC, the sweep]. For each of the menu's four routes at
each size, after one press, every scroll position of the sheet and of the page, and five changes of the window's
height, were tried, and the pressed box tested at 21 points.

| | |
|---|---|
| Sideways phones (640 × 360, 844 × 390), wide screens, and the canvas's button | **No scroll position brings the acting button under the pressed box.** The buttons have changed over and share no column with it |
| Upright phones, 280 to 390 px wide | **The sheet scrolled down** brings it under the left part of the item (6 to 9 of 21 points): by **12 to 92 px** for a restoration where space was added (12 to 13 px at the least), 33 to 248 px for other restorations, 69 to 343 px for withdrawals |
| The page scrolled | Nothing, at any position |
| The window made 40 or 56 px shorter | Under 2 of 21 points, in one case (the Sample's restoration at 390 × 844) |

**For real** [run; label `scroll-between-presses-for-real-at-head-0.9.1`]. The item pressed, the sheet scrolled by
wheel to the middle of that range, and the same point pressed again: **the approval was withdrawn or restored in 16
of 16**, the four routes at 280 × 653, 320 × 568, 360 × 640 and 390 × 844.

**Is it a material unresolved defect? No.**

- It is not the hazard that was authorized to be removed, which is an ordinary repeated press at the same place. It
  needs a third act between the two presses: a scroll of the sheet, in one direction, by a particular distance.
- By touch a scroll is a drag. A finger that moves that far between down and up makes a scroll and no click, and a
  second tap after a deliberate drag is a tap on content that has visibly moved.
- With a mouse or a trackpad a scroll of 12 px is easy, but a window 280 to 390 px wide with a mouse is not the case
  the limit arises in.
- The consequence is the recoverable one of section 6.2.
- The one unprompted change of this kind on a real phone is the browser's own bars coming and going, which changes
  the window's height by about the 56 px tried. That reached the pressed box in one case of twenty. It cannot be
  settled in emulation, and it is an A8 item (section 14).

**But the record understates it.** "It can come under the pointer" does not say that 12 px is enough for a
restoration, or that a press there then acts every time. The limit should carry its size (IS-TR-2). And because
IS-TR-1 asks for more room on exactly these routes, the candidate should re-measure it after that revision: more
space above or below may move the range, in either direction.

Retained as a limitation, with its size stated; not a condition.

## 8. What is preserved

### 8.1 Deliberate confirmation [run; `summary-parts.txt`, parts A and AT]

The acting button, aimed at and pressed as soon as it is shown, by mouse and by tap, at 320 × 568 and 640 × 360, on
all twelve routes: it acted at once in every case at the head, once, and the authority's record afterwards is what the
action means.

| Action | What the authority records |
|---|---|
| A withdrawal (inspector, menu, Playground) | `generation 0 → 1`, one entry added to `withdrawn`; the version's standing "withdrawn" |
| A restoration (inspector, menu, canvas) | The checks run; then one approval entry for the composition and version at generation 2, one entry added to `history`, `withdrawn` emptied; the standing "device" |
| A state's removal, with and without dependents | The state gone, the remaining states as expected; the authority's record untouched |

**The same at `main`**: the shape of the record after each act, the states and the standing are identical at the head
and at `main` in **44 of 44** comparable cases. One immediate tap (the menu's withdrawal in a project at 640 × 360)
did not act at the head, and three such did not at `main`: the tap is sent at a box read while the sheet is still
settling. It errs toward not acting and was there before.

### 8.2 Cancellation and the keyboard [run; part K, and the candidate's X3, P3, M3, W3, S3]

Opened by Enter and by Space at 320 × 568 and 640 × 360, both versions:

- **Focus opens on the safe button** on every route ("Keep it", "Keep it approved", "Cancel"), except Restore
  approval… on the canvas opened by key, where focus is on the inspector panel that the sheet brings forward. I did
  not compare that with `main`; the pull request changes that button only to pass its box.
- **The order in the document is what it was** (the acting button first for a state and for the approval; Cancel first
  in the Playground), whatever side each button is drawn on.
- **Opened by keyboard nothing is placed**: `pressedBox` gives null for a click without a pointer, and the row stands
  as it does with no press. My control that removes that condition is caught by the candidate's M3 (section 9.3).
- **Escape** closes a state's confirmation and leaves the approval's open, closing the sheet on a phone, as before.
- **The safe button by key** closes the confirmation and records nothing, for a state and in the Playground. For the
  approval's routes my probe had already pressed Escape, which on a phone takes focus out of the confirmation, so it
  did not exercise that step there; the candidate's own tests do, and pass.
- **The acting button by key** acted in every case, 4 of 4 a route at 0.9.1 and 2 of 2 at 1.0, and both buttons were
  in view and clear of the tabs when reached by keyboard.

### 8.3 Approval semantics and state and dependency semantics [read, run]

No line of the code that withdraws, restores, approves, checks, removes a state or rewrites its dependents is changed
(section 2). The removal with dependents still names the count ("Remove it and update 3 declarations") and still
rewrites them; a restoration still runs the checks first; a withdrawal still needs no reason in the device-local
build. Section 8.1's records are the evidence that what is written did not change.

### 8.4 Previously accepted interaction behaviour [run; `outputs/regression/`]

Seven earlier specs, none of them changed by the pull request, run at the head at both A2UI versions where the
suite lists them: **211 passed, 0 failed, 0 flaky, 0 skipped**.

| Spec | 0.9.1 | 1.0 |
|---|---|---|
| `composer-interaction-readiness.spec.ts` (pull request 199: I4, TR-1 to TR-5) | 53 | 53 |
| `composer-interaction.spec.ts` | 8 | 8 |
| `composer-playground.spec.ts` | 16 | 16 |
| `composer-recovery-ux.spec.ts` | 14 | 14 |
| `composer-withdrawal.spec.ts` | 7 | 7 |
| `composer-states.spec.ts` | 6 | not listed for 1.0 |
| `composer-a6-3b-recovery.spec.ts` | 9 | not listed for 1.0 |

The original review's own walks (section 4) are the other half of this: the bar's correction and the keyboard's
behaviour are measured there, unedited, and are clear.

The candidate's control `r3`, which makes the tabs' new rule act for a pointer as well as the keyboard, and so would
undo TR-3's rule that a pointer's press moves nothing while the button is down, is caught (section 9.3).

## 9. Failing first, the negative controls, and `ef61734`

### 9.1 Failing first [run; `outputs/candidate-spec/`]

The candidate's spec as it is at the head (sha256 `c78ed888…`), against artifacts I built from each baseline:

| Baseline | The record says | I found |
|---|---|---|
| `main`, for F-5 and IR-RL-5 | 33 of 50 fail (before T6 existed) | **36 of 53 fail**: S1 8 of 8, S2 12 of 12, T1 8 of 8, T2 4 of 4, T3 1 of 4, T6 3 of 3; S3, T4, T5 pass. The same, with T6's three |
| `5d15c3f`, for IS-RL-1 | 21 of 28 fail | **23 of 28 fail**: W1 11 of 11, W2 12 of 12; W3 passes. W2 has gained a size since |
| `6a3ac10`, for the final extension | 52 of 64 at 0.9.1, 48 of 64 at 1.0 | **52 of 64 and 48 of 64**, exactly |
| The head | | **290 of 290 pass**, 145 at each version |

Each failure is on the assertion its criterion names (the acting button's distance from the pressed control, or
"pressed twice … removed/withdrawn/restored"), not on a set-up step. The tests that pass at a baseline are the ones
for deliberate use, cancelling and the keyboard, which the corrections were to leave alone.

### 9.2 What the tests do not see

Two things, both from how the tests press, neither a fault in what they assert:

- **No press is nearer than 5 px across or 4 px down from the control's edge**, so F-6 is invisible to them (section
  6.2).
- **The second press is sent 60 ms or more after the first with a press that is held**, so the moment of section 6.4
  is invisible to them. That is the right choice for a test of ordinary use.

### 9.3 Negative controls [run; `outputs/controls/builds.txt`, `outputs/candidate-spec/summary.txt`]

Fourteen artifacts, each built from the head with one change made by script (`probes/controls.py`), the tracked files
restored after each. Ten repeat the candidate's own controls from my own builds; four are mine.

| Control | What is removed | Whose | Caught by | On |
|---|---|---|---|---|
| `f2` | F-5: Remove… at the end of its row | Candidate's | S1 8 of 8, S2 11 of 12 | The removing button's distance; "pressed twice … removed" |
| `f3` | F-5: the last column's least width | Candidate's | S1 3 of 8, S2 4 of 12 | The same |
| `w3` | IS-RL-1 and IS-RL-7: the last column's least width | Candidate's | W1 5 of 11, W2 4 of 12, X1 4 of 10, X2 2 of 8 | The same, for both controls |
| `x1` | IS-RL-7: Restore approval… at the end of its row | Candidate's | X1 10 of 10, X2 8 of 8 | The same |
| `p1` | IS-RL-8: the Playground's halves | Candidate's | P1 6 of 6, P2 5 of 5 | The same |
| `noswap` | IS-RL-6: the two buttons changing over | Candidate's | M1 4 of 11 | "and to the side of it" |
| `settle0` | IS-RL-6: placed again while the page settles | Candidate's | M1 6 of 11, M2 6 of 12 | Distance; pressed twice |
| `nopad` | IS-RL-6: space added above or below | Candidate's | M1 6 of 11, M2 6 of 12 | The same |
| `gap0` | IS-RL-6: the 8 px kept from the pressed box | **Mine** | M1 6 of 11, M2 3 of 12 | "at least 8 px from where the item was pressed"; **"pressed twice (tap)"** |
| `kbd` | IS-RL-6: nothing is placed for a keyboard's click | **Mine** | M3 1 of 3 | Opened by keyboard from the menu, the buttons stand as when the inspector's own control opens them |
| `r3` | IR-RL-5: the rule is for the keyboard only | Candidate's | T4 5 of 5 | "the panel is not moved for it" by a pointer |
| `r1` | IR-RL-5: the step that clears the tabs | Candidate's | T1 8 of 8, T2 4 of 4, T3 1 of 4, T6 3 of 3 | A stop under the tabs |
| `tabgap0` | IR-RL-5: the 8 px below the tabs | **Mine** | T1 8 of 8, T2 4 of 4, T3 1 of 4 | Nearer than 8 px |
| `lifted` | IS-D7: a tall control the browser scrolled back to | **Mine** | T6 1 of 3 | The caret's line hidden |

**All fourteen are caught, each by the tests written for the part removed and on the assertion that names it.** The
tests for deliberate use, cancelling and the keyboard (S3, W3, X3, P3, T5, and C1) pass under every control that does
not touch them, which is what they should do. The controls were run at A2UI 0.9.1; the spec's assertions are the same
at 1.0.

`gap0` is worth a second look, because it shows where the tests' sight ends. With no gap at all, the candidate's own
tap test fails on "pressed twice (tap)": a tap inside the item is given to the acting button that touches it. With
the 8 px gap the same test passes, because its taps are 4 px and more inside the item and the reach from there falls
short. Section 6.2's taps are nearer the edge than that.

### 9.4 `ef61734`: test synchronization, or concealed behaviour?

**What happened** [read; `outputs/ci/runs.txt`]. After the final fix (`55e6d8c`, whose CI passed), CI failed at
**five** later heads, one test each with 1,512 passing: M3 at 360 × 640 at `e994782` and `a54e8d6` (A2UI 0.9.1) and at
`9d269c5` and `afc0401` (1.0), and C1 at 640 × 360 at `41964a8` (1.0). None of those commits changes the application.
`ef61734` then passed, and the head passed. **The record's section 37.1 says four and leaves out `afc0401`**; the
pull request's description counts correctly (N-8).

**What `ef61734` changes** [read]. Two lines, in the spec's own helper `closeSheet`: after the sheet is seen hidden,
`await expect(page.getByTestId("toggle-inspector")).toBeFocused()`. No assertion is loosened, nothing is retried or
skipped, and no application file is touched.

**What the application does** [read, run; `outputs/closewait/summary.txt`]. `closeDrawer` (in `library.tsx`) closes
the sheet and gives focus back to the button that opens it in a timer of 0 ms, "after the commit: until then the
toggle is still inert behind the modal sheet". It is the same blob as at `main`. Measured in the page, twelve times
at each of 360 × 640 and 640 × 360, at the head and at `main` alike:

| | Head | `main` |
|---|---|---|
| The toggle has focus, after the click on Close | 6 to 54 ms | 6 to 53 ms |
| A focus made in that gap (on the version button, at the click) | Taken back by the toggle, 12 of 12 at each size; ArrowUp then goes to the toggle and the menu does not open | The same, 12 of 12 at each size |
| A focus made once the toggle has had it | Stays, 12 of 12; ArrowUp opens the menu on its first item | The same, 12 of 12 |
| The page scrolled by the toggle taking focus | 0 px, in every trial | 0 px, in every trial |

The second row is M3's failure exactly: the key goes to the toggle. So the mechanism the record gives is real, it is
in `main`, and it is not this increment's.

**Could I reproduce the failure in the tests' own form? No** [run; `probes/closewait-runs.sh`]. Two copies of the
spec that differ by exactly those two lines (the script checks the difference), M3 at 360 × 640 and C1 at 640 × 360
repeated twelve times at each version, on a machine at a load near 20: **without the wait 48 of 48 passed; with it 48
of 48**. The candidate reproduced it by delaying the page's zero timers (2 of 42 and 1 of 42 without the wait, 0
with) [read]. I did not see the 39 px scroll that C1's failure shows; in my runs the toggle was already in view.

**Judgement: test synchronization.** A test that acts within some tens of milliseconds of closing the sheet can have
its focus taken, or its target moved, by the focus the application gives back. A person cannot press a key or a
button in that gap. The behaviour is `main`'s, it is deliberate and commented, and it is the same at both artifacts.
Nothing about the corrections is hidden by the wait: the assertions that follow it are unchanged, they failed first
at the baselines with the wait absent, and they pass at the head in my runs with and without it.

Two honest limits on that judgement: I could not make the unfixed test fail, so the claim that the wait is what cured
CI rests on the candidate's delayed-timer evidence and on two green runs, not on my reproduction; and the gap is
measured under load on one machine.

## 10. The local repeat failures, and IS-RL-15

**What the record says** (section 37.1). In three repeats of the whole spec at each version, two tests at A2UI 1.0
failed in their set-up (P2 at 320 × 568, P3 at 844 × 390), before any press this work is about: the page had none of
the 1.0 approvals that the shared fixture (`e2e/a2ui-version.ts`, unchanged) gives each test. The likely cause is
given as Playwright restoring saved storage without waiting for the write's transaction. Held back by hand, the commit
is lost 16 of 16 times; waited for, 0 of 24. **The loss itself was not caught**: the unmodified restore lost nothing
in 776 tries.

**What I found** [run].

- **No test of the repository's own failed in its set-up at A2UI 1.0 in any run I made**, all of them on the shared
  fixture and on a busy machine: the candidate's spec whole (145 of 145); the Playground's fifteen tests, P1 to P3,
  eight times over (**120 of 120**), which are the tests that failed for the candidate; the two copies of the spec
  for `ef61734` (48 of 48); the earlier interaction specs (98 of 98). 411 runs of tests.
- My own probes at 1.0 had failures. I looked at each, and none is this: four are section 6.4's passage; one is a
  size at which my map found no place to press the Playground's control (the same at 0.9.1); ten were my probe's own
  fault and pass when rerun; three are the state editor's cases of my finger-width probe, which stopped looking too
  soon (my error, the same at 0.9.1, and rerun there only); and one is N-10, which I traced three times.
- I did not rerun the candidate's storage-state experiment. I read it: it shows the loss when the commit is held
  back by hand, and not otherwise.

**What can and cannot be said.**

- The two failures happened; I read their logs. They were in set-up, at 1.0 only, and in tests whose own presses were
  never reached. They are not evidence about the corrections either way.
- **The cause is not established.** The candidate showed that a restore *can* lose the record if the transaction is
  not waited for. It did not show that this is what happened: the unmodified path never lost it in 776 tries, and I
  did not see it lose it either.
- Two other explanations fit the same symptom and are not excluded by anything I or the candidate ran: **the
  application reading the authority's record late or failing to read it under load** (the page asked before the
  record was readable, and showed none), which would be the product's and not the tooling's; and **the fixture's
  storage state having been captured before its own write was durable**, which would be the fixture's.
- So "attributed to fixture restoration" should stay an attribution. IS-RL-15 is rightly recorded as open. If it is
  taken up, the check the candidate suggests (the fixture asserting that the approvals arrived before a test begins)
  would also tell the two tooling causes from the product one, and I recommend it be written to do so.

Not a condition. It bears on no assertion of this increment.

## 11. CI, regression, isolation, evidence integrity, production, thresholds

### 11.1 Exact-head CI [read; `outputs/ci/runs.txt`]

Run 51218457374, on `8124f74414e6f1785f62c032a2ad893577c98c55` merged into `a7094c0e`, first attempt: `test` and
`protocol-p0` succeeded; `production-hosted-ai-off` was skipped, as it is for a pull request. Composer's units 2,418
of 2,418. The browser suites in the workflow's order: 109, 131 and 90 passed; **the experimental suite 1,513 passed, 5
skipped**; 69 and 10 passed. Against `main`'s run that is 290 more experimental tests (the candidate's spec at both
versions) and 3 more unit tests (`confirm-place.test.ts`), and nothing fewer.

The history of the branch's runs: success at `5d15c3f`, `1a94b73`, `76f18e8`, `6a3ac10`, `55e6d8c`, `ef61734` and the
head; failure at `3b45afc`, which is the tests committed before their fix (100 failed, as intended); and the five
single-test failures of section 9.4.

### 11.2 Regression [run]

- The candidate's spec at the head: 290 of 290 (section 9.1).
- The earlier interaction specs: section 8.4.
- Composer's unit tests [`outputs/regression/unit-composer.txt`]: 2,413 of 2,418 where I first ran them, in the
  worktree that held my nineteen extra artifact directories on a machine running five browser queues. The five were
  three time-outs and two tests that scan `apps/composer` for stray sources and found my directories. All five files
  pass in a clean worktree at the head. The fault was my set-up's (LIMITATIONS.md); CI's 2,418 of 2,418 is the
  figure.
- I did not run the complete experimental suite myself. CI's exact-head run is the evidence for it.

### 11.3 Artifact isolation [run; `outputs/isolation/`]

| Pair | Result |
|---|---|
| `main` default against head default | **Identical** in all 30 files but for the build identifier and per-build keys; none of this increment's eight markers in either |
| `main` experimental against head experimental; the same for local-only | Differ in the application's chunk and in the files that name chunks by hash, as they must; the increment's markers are in the head's and not in `main`'s |
| `6a3ac10` experimental against head experimental | The same shape: the final extension's markers (`pg-halves`, `data-swapped`, `confirm-place`) appear only at the head |
| `scripts/check-default-artifact.mjs` at the head | 30 files clean of 138 markers |
| `scripts/check-experimental-deploy.mjs`, both forms | Pass: the local-only artifact carries all four runner markers, the experimental one none |

The corrected controls exist only in the experimental and local-only artifacts (`outputs/inventory/exposure-by-build.txt`).
The default artifact, which is what production serves, has none of them and is unchanged.

### 11.4 Evidence integrity [run; `outputs/identity/`]

Every `SHA256SUMS` in the repository at the head, checked from a clean extract: **63 manifests, 62 verify in full**.
The exception is `a6-2-evidence/main-ci-failure`, 27 of 28, inherited and recorded since A6.2. At `main`: 58, of
which 57. The five new manifests are this increment's three evidence directories, the preserved review and the
earlier increment's closure. The preserved review's directory is the same git tree as at `e09306d`, and its own
manifest verifies, 211 of 211.

### 11.5 Production [read, GET requests only; `outputs/production/`]

Read at 03:45 UTC and again at 06:08 UTC on 23 December, the same at both:

- Deployment `ab486c29` of 22 December, version `c52fc021` at 100 per cent: the deployment the earlier increment's
  closure records, and the one the candidate read. `HOSTED_AI` and `BETA_OPERATOR_LOG` are "off". No D1 database
  exists. `/api/authority` and `/api/authority/health` answer 404; `/api/models` answers `["scripted"]`.
- The branch's pushes uploaded thirteen preview versions under the branch's alias. None is in a deployment.
- Every file of the default artifact I built, fetched from production: 27 of 30 identical but for per-build values;
  the other three are the files that name chunks by content hash (LIMITATIONS.md). The same against my build from
  `main` and from the head.
- **None of this increment's markers is in any served file.** "Really remove?" is: production serves IS-RL-10.

I made GET requests only, and recorded no account identifier or other account value.

### 11.6 The performance thresholds

`e2e/composer-v5-drawing.spec.ts` is the same blob at the head as at `main`: `LIMIT = { strip: 1.35, overview: 2.1 }`.
CI's exact-head reading: strip 1.078, **Overview 1.691**. That passes, and is inside the 1.40 to 1.70 watch range, at
its upper edge. `main`'s run read 1.068 and 1.619.

**Two intermediate heads read above the watch range and below the limit** (N-11): **1.737 at `1a94b73`** and **1.734
at `e994782`**, both commits of documents only. The branch's thirteen runs read Overview between 1.557 and 1.737, with
a mean of 1.63 against `main`'s 1.62; the eight runs from the final fix on, whose application code is identical, span
1.557 to 1.734 by themselves. So these are the run-to-run variation the watch range exists to show, not a cost of
this increment, which changes nothing the Overview draws. They are of the same kind as the 1.7257 that A6-DECISIONS
section 26 recorded as a watch-range excursion and not a threshold failure. **Neither is recorded**, in the record or
in the pull request's description; they should be, as that one was (IS-TR-2). Nothing was recalibrated.

## 12. IS-RL-10 to IS-RL-14, classified

The inventory of section 36 was authorized as findings only. I pressed what I could of it myself [run;
`outputs/inventory/summary.txt`], at 320 × 568, 360 × 640, 390 × 844, 640 × 360, 844 × 390, 1024 × 768 and 1440 × 900
(and 1920 × 1080 for IS-RL-10), by mouse and by tap, twice 1 s apart where the acting button comes under the control.
Where both were run, the head and `main` are the same: **all of it is inherited, none of it is made worse or better
by this pull request.**

### 12.1 Exposure by build [run; `outputs/inventory/exposure-by-build.txt`]

| | Default (production serves this) | Experimental | Local-only |
|---|---|---|---|
| IS-RL-10 | **Present** | Absent: that Projects page is not in these builds | Absent |
| IS-RL-11 | Absent | Present | Present |
| IS-RL-12 (three dialogs) | Absent | Present | Present |
| IS-RL-13 (Build) | Absent | Present | Present |
| IS-RL-14 (connected dialogs) | Absent | Absent | Present |

Neither the experimental nor the local-only build is deployed or activated. So today a person can meet only
IS-RL-10.

### 12.2 Classification

| | What a second press does | Where | Severity | Recoverability | Exposure |
|---|---|---|---|---|---|
| **IS-RL-10** | **Removes the project.** "Really remove?" takes Remove's place; the removing button is under all 21 points of the pressed control | **Every size, 320 × 568 to 1920 × 1080, a desktop included**; mouse and tap; 100 ms or 1 s apart; every place | **High.** Loss of a designer's work by an ordinary double click, on a desktop | **None in the product.** Nothing is offered afterwards. Only a file the designer had already exported restores it | **Live: the default build, in production now** |
| **IS-RL-11** | **Grants the approval** ("Approve on this device…" in the inspector's Checks tab; a centred dialog) | 320 × 568, **360 × 640**, 390 × 844 (3 places each) and 640 × 360 (4 places). Not at 844 × 390, where the two are 7.2 px apart sideways, nor wider. The toolbar's control never meets its dialog | **High in kind**: it is the one act the product exists to make deliberate, and it errs toward giving authority. Narrow in place | **Recoverable**: Withdraw approval… is offered at once. The approval stands, and agents may use the composition, until someone notices | Experimental and local-only. Not in production |
| **IS-RL-12**, a project's Remove… from its card's menu | Removes the project | 320 × 568, 360 × 640, 390 × 844 (3 places each). Not at 640 px wide and above | **High** in consequence, phones only | Only from an exported file ("Restore a copy…") | Experimental and local-only |
| **IS-RL-12**, Remove what was copied (an unfinished restore) | Removes the copied data | Every size but 1440 × 900 [read: the candidate's evidence; I did not press it] | **Low to medium**: the source file still exists | By restoring from the file again | Experimental and local-only |
| **IS-RL-12**, Discard draft vN… | Discards the draft | 640 × 360 only, 6 of 9 places; the candidate notes it was not pressed at every scroll position | **Medium**: unsaved design work, one size | None offered | Experimental and local-only |
| **IS-RL-13**, Remove step… (Build) | Removes the step | 320 × 568, 640 × 360, 844 × 390 with a 1 s gap. At 360 × 640, 390 × 844 and 1024 × 768 the two share a place and my 1 s double press did not act; the candidate's, at 100 ms, did at every size but 1440 × 900 | **Medium** | None offered; rebuilt by hand | Experimental and local-only |
| **IS-RL-13**, a kept screen's Remove… | Removes the screen | 320 × 568 (mouse and tap); 360 × 640 (tap only) | **Medium**, phones only | None offered | Experimental and local-only |
| **IS-RL-14**, Approve for A2UI…, Stop publishing…, Publish to an agent group… | Approves; stops publishing; publishes | 390 × 844; Publish at 844 × 390 too [read: the candidate's evidence; I did not run the connected build's dialogs] | **High in kind** (approval and publication to agents), in a build that needs a local authority running | Recoverable by the opposite act; the connected Withdraw approval… is safe (its button is disabled until a reason is chosen) | **Local-only** |

### 12.3 What I add to the inventory

- **IS-RL-11 at 360 × 640**, a size the candidate did not press; and a near miss at 844 × 390 (7.2 px), which F-6's
  finding makes a tap's risk.
- **A data field's Remove is listed as "clear at every place measured". By tap it is not** (N-9). At 320 × 568 its
  acting button rests 4.4 px from the control; two taps 1 px inside the control's near edge **removed the field**,
  with nothing offered afterwards; the mouse did not. It is F-6's mechanism on an inherited control. The structure
  toolbar's Remove, 7.3 px away at 640 × 360, did not act. [`near-edge-removals-experimental-at-head`]
- **"Clear" in the inventory means clear for the mouse.** Every control in it that the candidate measured as clear by
  less than about 16 px should be read as not established for touch.

### 12.4 The two designated corrections

**IS-RL-10 and IS-RL-11 are required corrections outside this pull request**, as designated. I implemented neither.
What I can add for whoever takes them up: IS-RL-10 is F-5's shape (a confirmation in its control's place), and the
correction that held here against every contact is the inspector's, with 18 px and more between the two; IS-RL-11 is
a centred dialog, which is IS-RL-6's shape, and the 8 px that `confirm-place.ts` keeps is not enough for touch
(section 6.2). IS-RL-10 is the only one of the five that a person can meet today, and it is permanent; of everything
in this review it is the item with the most at stake.

## 13. Findings

| | What | Class | Material | Section |
|---|---|---|---|---|
| F-5 | A second press where a state's Remove… was pressed removed the state | **Resolved** | — | 3 |
| IR-RL-5 | The inspector's sticky tabs covered controls reached by keyboard | **Resolved** | — | 4 |
| IS-RL-1, IS-RL-7 | The same hazard as F-5 on Withdraw approval… and Restore approval… in the inspector | **Resolved** | — | 5 |
| IS-RL-8, IS-RL-6 | The same on the Playground's withdrawal, the version menu's items and the canvas's Restore approval… | **Resolved for the mouse and for a tap inside the control**; see F-6 | — | 6 |
| **F-6** | **Two taps at the control's edge nearest the acting button withdraw (Playground, every size) or restore (version menu, upright phones and a project at 640 × 360) an approval.** 6 and 8 px are within a tap's reach; the tests press no nearer than 4 or 5 px from an edge | A defect of the correction, on two controls it names | **Material. The condition of this verdict: IS-TR-1** | 6.2 |
| F-7 | For one or two frames after the press, on upright phones, the menu's acting button passes under the item. Reached by a mouse press released at once; not by a held press or a tap at this speed; clicks landed and none acted with the processor slowed | A limitation of IX-D4, narrower than at the baseline, not in the record | Not a condition. Record (IS-TR-2); A8 | 6.4 |
| IS-RL-6's limit | A scroll of the sheet between the presses, by as little as 12 px on an upright phone, brings the acting button under the item, and a press there acts | A retained limitation; understated in the record | **Not a material unresolved defect.** Record its size (IS-TR-2); A8 | 7 |
| N-8 | Section 37.1 says CI failed at four intermediate heads. It was five (`afc0401`) | An inaccuracy of the record | No. IS-TR-2 | 9.4 |
| N-9 | A data field's Remove, listed as clear, removes the field by two taps at its edge at 320 × 568 | Inherited; an omission of the inventory | No. IS-TR-2; for the owner with IS-RL-10 to 14 | 12.3 |
| N-10 | At A2UI 1.0 at 320 × 568 a third rapid press on Withdraw approval… opens the Playground | IR-RL-9's kind; not destructive | No | 5 |
| N-11 | Overview read 1.737 and 1.734 at two intermediate heads, above the watch range and below the limit, unrecorded; 1.691 on the exact head, inside the range at its upper edge | Watch-range excursions, not threshold failures; run-to-run variation | No. Record them (IS-TR-2) | 11.6 |
| IS-RL-15 | Two set-up failures at 1.0 in local repeats | Open; **cause not established** | No | 10 |
| IS-RL-10 | A second press removes a project for good, in production's build, at every size | Inherited | **Material; a required correction outside this pull request** | 12 |
| IS-RL-11 | A second press grants an approval | Inherited | **Material; a required correction outside this pull request** | 12 |
| IS-RL-12, 13, 14 | Other inherited confirmations a second press can confirm | Inherited | The owner's to place; classified in section 12.2 | 12 |
| IS-RL-9 | The Playground's toolbar is 6 px too wide at 320 px | Inherited; as recorded | No | — |

## 14. A8, the thresholds and the deferred obligations

**A8 is retained in full and not begun.** Everything in this review was one Chromium build at emulated sizes with
emulated input, touch included. Real devices, other browsers and screen readers remain mandatory before Pilot, with
the nine additions of the three earlier reviews, of which the ninth is **F-5 on real devices, before and after its
correction**. That item now has its "after", and it stays open. To the nine I add:

10. **A tap at a control's edge on real devices** (F-6): how far a real finger's tap is given to a neighbouring
    button, on Android and on iOS, for every confirmation this increment placed, the inspector's included. Emulation
    gave a reach of 10 to 16 px in one Chromium; another browser's may be more.
11. **The moment after the press on a slow device** (F-7): a double tap on the version menu's items on a phone slow
    enough that the sheet takes longer to settle than a double tap takes.
12. **The browser's own bars and the on-screen keyboard between two presses** (section 7): a change of the window's
    height that no one chose, on an upright phone, with a menu's confirmation open.

**The performance thresholds are preserved**: strip 1.35 and Overview 2.1, with the 1.40 to 1.70 watch range. Nothing
is recalibrated (section 11.6).

**Every deferred obligation is preserved**, as A6-DECISIONS section 26 and the record's sections 15, 27 and 39 list
them: IR-RL-1 to IR-RL-4 and IR-RL-6 to IR-RL-9 (IR-RL-9 under A8, as supplemented); the reviews' T-2, the 8 px and
`example-json` test obligations; N-5, N-6 and N-7; RO-1 to RO-4 and the reliability checkpoint's six items, recorded
and not authorized; RU-RL-2 to RU-RL-4; R28 and N29; Recovery UX's optional test hardening and I-1 to I-3; the typed-
input and catalog assessments; A7; L-2's RL-1 to RL-5, L-1 and L-3 to L-8; U-1, U-2, A6.3b's O-1 to O-7 and L-2's
O-1; E-17, recorded without editing the preserved evidence. And this increment's own: **IS-RL-2 to IS-RL-5** (IS-RL-5
under A8, its scope not widened), **IS-RL-9**, **IS-RL-10 to IS-RL-14** and **IS-RL-15**. None is dropped, weakened
or marked done by this pull request or by this review. IR-RL-5 and F-5 leave the list of what is owed before Pilot
only when this pull request is accepted and merged, which it is not yet.

## 15. What remains, and whose it is

| What | Whose |
|---|---|
| **IS-TR-1**: the Playground's withdrawal and the version menu's items safe against a repeated tap at the control's edge, with tests that fail first at `8124f74` | The candidate, if the owner directs it |
| **IS-TR-2**: the record corrected by addition (IX-AC2 and IX-AC3; F-7; the limit's size; five CI failures; the two Overview readings; the inventory's "clear") | The candidate, if the owner directs it |
| A second, targeted review of those two | The reviewer, when asked |
| Whether to accept this verdict; whether instead to accept F-6 as a recorded limitation under A8 | The owner. I do not recommend the second: the control is an approval's, the tap is an ordinary one, and the correction is small |
| **IS-RL-10 and IS-RL-11**: required corrections outside this pull request, each needing its own authorization | The owner |
| IS-RL-12 to IS-RL-14, N-9, and whether touch clearance becomes a rule for every confirmation | The owner |
| IS-RL-15: open, cause not established | The owner's to schedule; the tooling's or the product's, not yet known |
| **A8**: real devices, other browsers, screen readers, with the twelve additions | Retained; not begun |
| The reliability checkpoint, A7 and every later increment | Not begun |

I implemented no correction, in this pull request or outside it. I did not push to, comment on or otherwise modify
pull request #200 or its branch. I merged, deployed and activated nothing, and began no other increment.
