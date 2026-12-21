# Pre-Pilot accessibility and interaction readiness (I4, RU-RL-1, RU-RL-1a) — independent acceptance review

Pull request #199 of `aestheticfunction/dspack-studio`, draft, at the exact head
`143e516835b447a8f51dbbca505132517b4c3a4c` (branch `claude/brave-ramanujan-9dup9k`, base `main` at
`697aa664cd1762df12b2ef3d895adcc45e20c90e`).

Read for this review: `functional/A6-DECISIONS.md` section 23 (the owner's authorization of this increment) and the
sections it rests on; `functional/INTERACTION-READINESS.md`, all of it; `functional/interaction-readiness-evidence/`;
the previous independent review ([../recovery-ux-review/](../recovery-ux-review/), whose section 9 is RU-RL-1 and
RU-RL-1a); the pull request's description; the fourteen commits; and the source the corrections touch and call
(`sticky-clearance.ts`, `library.tsx`, `projects-home.tsx`, `focus-later.ts`, `words.ts`, `restore-rows.tsx`,
`restore.ts`, `locks.ts`).

Everything below that is stated as observed was run or read by me. **[run]** marks what I executed; **[read]** what I
read from the repository, from GitHub or from Cloudflare. Outputs are under `outputs/`, the probes that produced them
under `probes/`. What I did not establish, and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md).

## 1. Verdict

**TARGETED REVISIONS REQUIRED.**

One material finding, **F-1**, in I4. Everything else I was asked to verify holds.

**F-1. A multi-line text field reached by Tab can still be left partly under the sticky approval bar, with its
guidance wholly under it** (section 3.4). The part of the inspector I walked has two such fields, the composition's
Summary (`edit-summary`) and a state's description (`state-description-input`). At 360 × 800 and 390 × 844, when the
panel stands where the field straddles the line the correction keeps clear, one Tab from the field before it leaves 7
to 53 per cent of the field under `sheet-next`, and for Summary all of its guidance. The same happens at 768 × 1024,
and at 800 × 360 and 844 × 390 (a phone turned on its side) it happens on the plain keyboard walk, with no scrolling
by hand. The cause is the browser's, and the correction does not allow for it: Chromium scrolls to a text area's
caret, not to its box, so the scroll padding does not clear the field, and the code that would then move it does
nothing for a bar at the panel's foot. The record's I4-AC2 ("no reached control is hidden by it, even in part") and
I4-AC3 are recorded as met at 390, 360 and 768 px; they are not. The candidate's test (P2) walks once, from one
position, and does not meet the case. The field is never wholly hidden and its caret line is shown, so this is not a
failure of WCAG 2.2 SC 2.4.11; it is the obstruction I4 names, on these two controls, at the widths I4 names, left
uncorrected and recorded as corrected.

**Required revisions**, both within section 23's authorization for I4:

- **TR-1.** A multi-line field reached by Tab in the inspector is kept wholly clear of the sticky bar, and its
  guidance shown above the bar where it fits, as I4-AC2 and I4-AC3 already require of every control, wherever the
  panel stood before the move. Failing first: a test that reaches `edit-summary` and `state-description-input` from
  the positions of section 3.4 at 360 and 390 px, and the keyboard walk at one short size (844 × 390 or 800 × 360),
  failing at `143e516` and passing after, with a negative control. No layout, style, tab order or markup change is
  needed or authorized.
- **TR-2.** The record corrected by addition: I4-AC2 and I4-AC3 as observed at `143e516`; the statement in
  `sticky-clearance.ts` that "a control in the panel's flow is kept clear of a bar at the foot by the scroll padding";
  and the statements (the record's section 3.1 and IR-RL-6, the module's header) that `promote-confirm` is sticky in
  the inspector and takes the same code path, which it is not and does not (section 3.5).

What holds, and is not reopened by the revisions:

1. **I4 corrects what the A4 review reported, and most of what else the bar hid** (section 3). The A4 review's own
   path is clear at 360 and 390 px, with the checkbox and its hint above the bar before and after Space. On my walks
   no control but those two fields is under `sheet-next` in either direction at any of eight sizes, and from every
   wheel position at 360 and 390 px the landings under the bar fall from 62 and 64 to 3 and 3. With `withdraw-confirm`
   or `restore-confirm` open nothing reached is under the confirmation, and a confirmation with focus in it no longer
   stands over the tabs.
2. **RU-RL-1 is resolved** (section 4). Under five faults of Check again, six of the check after a returned outcome
   and two of the first showing, at both design systems and both A2UI versions: the status line is not left busy, the
   alert is said, the returned outcome is still said, focus is where it should be, nothing is retried, no error
   escapes, no lock is left held, and storage changes only as the action itself changed it. `restore.ts`, `locks.ts`
   and the registry are byte-identical.
3. **RU-RL-1a is resolved** (section 5). 1,400 presses of Enter and 1,400 clicks at the head, in four timings, with
   focus on Finish restoring after every one; `main`'s artifact loses focus in 100 of 100 with the deterministic race
   and in 5 of 100 Enter and 20 of 100 clicks with the processor slowed. The focus-stealing concern was real at `main`
   (five of seven kinds of deliberate move were taken back) and is corrected: all seven stay where the designer put
   them.
4. **RL1a-D3 is the appropriate distinction** for what was authorized (section 6), with three things it cannot see
   that belong to A8.
5. **The tests are sound where they claim to be, and the disclosed errors are what they are said to be** (section 7):
   E-1, P3, P5, E-10 and the controls added late. 23 of my 30 one-change mutants fail the candidate's tests; of the 7
   that pass, 3 are equivalent in effect, 4 are things the tests do not pin, and none hides a defect I could produce
   at the head.
6. **Failing first, regression, isolation, preservation and exact-head CI are as recorded** (sections 8 and 9). CI run
   50724356979 tested a tree identical to the head's and passed without a rerun. The performance thresholds are
   untouched.

On the two limitations I was asked to assess: **IR-RL-5** (the inspector's sticky tabs over a focused control) is
real, inherited, outside I4, and larger than the record's figures: it also happens forwards, and at the head a
keyboard user going backwards still meets 6 to 7 stops wholly hidden at each phone width. It is material to whether
the inspector meets SC 2.4.11 before Pilot; it is not a condition of this verdict (section 3.6). The owner should
decide it by name before Pilot. **IR-RL-6**: `restore-confirm` behaves as `withdraw-confirm` does when exercised, so
the candidate's coverage is adequate in effect; the statement about `promote-confirm` is wrong, and TR-2 corrects it
(section 3.5).

A8's real-device, other-browser and screen-reader verification is retained, with three additions from this review
(section 11). Every deferred obligation is preserved.

This verdict is on the candidate at `143e516`. Nothing was implemented, corrected, merged, deployed or activated by
this review, the pull request and its branch were not changed, and the reliability assessment was not begun.

## 2. What was reviewed, and how

- **Scope [run].** The base is an ancestor of the head; fourteen commits; nine files outside `docs/`, +1,453 −16:
  `sticky-clearance.ts` (new), `library.tsx` (one import, one hook call), `projects-home.tsx`, `focus-later.ts`,
  `words.ts`, the marker script, the unit file, the browser spec, and the spec's name added to `testMatch` in
  `playwright.composer-experimental.config.ts`. The last commit to change anything outside `docs/` is `150807a`.
  `restore.ts`, `locks.ts`, `restore-rows.tsx`, `report.ts`, `save-copy.ts`, `workspace/runtime.ts`,
  `workspace/storage.ts`, `app/project-registry.ts` and `pnpm-lock.yaml` are the same blobs; the trees
  `apps/composer/app`, `packages` and `.github` are the same; no line of `e2e/` outside the new spec changed
  (`outputs/identity/scope-and-preservation.txt`).
- **Artifacts [run].** The default, experimental and local-only artifacts built from `main` `697aa66` and from the
  head, in separate worktrees (`outputs/artifacts/`). "At `main`" below means against the experimental artifact built
  from `697aa66`; "at the head", against the one built from `143e516`.
- **The candidate's tests [run]**: the spec at `main`'s artifact (as at the head, and as first committed) and at the
  head four times; the unit file against each code version; thirty one-change mutants of the head's source, each built
  and run against the spec (sections 7 and 8).
- **My own probe [run]** (`probes/zz-review-ir.spec.ts`, not part of any suite), at the head and at `main`'s artifact,
  at both A2UI versions and, for recovery, both design systems:
  - Q1: in a draft composition, in the inspector's tab that holds the data fields, at 320 × 568, 360 × 800, 390 × 844,
    768 × 1024, 800 × 360, 844 × 390, 1024 × 768 and 1440 × 900, the A4 review's path, then 70 stops by Tab and 90 by
    Shift+Tab, each stop's box and nine sampled points against the bar and the tabs, and its guidance.
  - Q2: `withdraw-confirm` and `restore-confirm` open, at six sizes: 80 stops each way, and four Tabs from every wheel
    position 40 px apart.
  - Q3: `promote-confirm`. Q4: the layout changed in one page. Q5: from every wheel position 40 px apart and every
    control shown clear there, focus put on it without scrolling and one Tab: where the next control lands.
  - R1 to R3: RU-RL-1 under faults the candidate's tests do not use. A1: RU-RL-1a, pressed repeatedly in four timings.
    A2: what the designer does while an action is pending, up to twelve acts on each of four paths. A3: two actions
    overlapping.
- **A mechanism check outside Composer [run]** (`probes/textarea-focus-scroll.cjs`): what Chromium's own scroll does
  for an input, a button and a text area under a scroll padding.
- **Environment.** One container, 4 processors, Node 22.23.5, pnpm 10.25.0, Playwright 1.61.1 with Chromium
  158.0.8127.88, at emulated sizes with emulated keyboard, wheel and pointer input. No real device, no other browser,
  no screen reader (section 11).

## 3. I4: keyboard focus around the sticky approval bar and the confirmations

### 3.1 What was wrong, reproduced at `main` [run]

The A4 review's stop ("Always supplied", reached by Tab from the new field's name) is wholly under `sheet-next` at 360
× 800, 390 × 844 and 768 × 1024. On the walk of 70 Tabs, the stops under the bar (wholly, partly) are 14 and 6 at 320
px, 8 and 1 at 360, 1 and 8 at 390, 11 and 6 at 768, 14 and 7 at 800 × 360, and 8 and 16 at 844 × 390; none at 1024 or
1440, where no sticky bar is shown. From the wheel positions, 62 of 611 single Tabs at 360 px and 64 of 606 at 390
land under the bar. With `withdraw-confirm` open, 9 of the 160 stops are under it at every size under 1024, and with
focus in it the confirmation stands over the tabs by 20, 8, 239 and 80 px at 360 × 800, 390 × 844, 768 × 1024 and 844
× 390 (`outputs/i4/base-and-head.txt`).

### 3.2 What was changed [read]

`sticky-clearance.ts`, one hook called once from `library.tsx` on the inspector panel. While a shown, sticky `.cl-bar`
is in the panel, the panel's `scroll-padding-bottom` is the bar's height and 8 px (I4-D1), so the browser's own scroll
to a focused control stops short of the bar. A frame after focus arrives, and when the focused control's guidance
changes size, `reveal()` does one of three things (I4-D2): with focus in the bar and the bar over the tabs, scrolls
the panel back until it clears them; with the focused control and the bar overlapping, scrolls back by the overlap, as
far as the bar can travel to the foot; otherwise scrolls on until the control's guidance ends above the bar, never so
far that the control passes under the tabs. No bar, layout, style, markup or tab order changes, and nothing is done
where no sticky bar is shown. That is within what section 23 authorized, and it is not a workspace redesign.

### 3.3 At the head: `sheet-next` [run]

Identical at A2UI 0.9.1 and 1.0 (`outputs/probe/`, `outputs/i4/base-and-head.txt`):

| Size | A4 stop: `main` → head | Checkbox, bar's top, hint's end; after Space | By Tab, under the bar (wholly, partly): `main` → head | Every stop under bar or tabs, of 160: `main` → head |
|---|---|---|---|---|
| 320 × 568 | clear → clear | 335..353, 499, 392; hint 410 | 14, 6 → 0, 0 | 33 → 11 |
| **360 × 800** | wholly under → **clear** | 425..443, 731, 466; hint 499 | 8, 1 → **0, 0** | 21 → 10 |
| **390 × 844** | wholly under → **clear** | 726..744, 775, 767; 691..709, hint 766 | 1, 8 → **0, 0** | 23 → 7 |
| 768 × 1024 | wholly under → clear | 905..923, 955, 946; hint 946 | 11, 6 → 0, 0 | 29 → 17 |
| 800 × 360 | clear → clear | 165..183, 291, 206 | 14, 7 → 0, **2** | 44 → 34 |
| 844 × 390 | clear → clear | 231..249, 321, 272 | 8, 16 → 0, **2** | 47 → 25 |
| 1024 × 768 | clear → clear | no sticky bar | 0, 0 → 0, 0 | 2 → 2 |
| 1440 × 900 | clear → clear | no sticky bar | 0, 0 → 0, 0 | 2 → 2 |

At 390 px the hint under "Always supplied" grows by 34 px on Space and the panel is scrolled on by 35 px to keep it
above the bar: the case the A4 review reported, corrected as I4-D2 says. No horizontal overflow at any size. The
padding follows the layout in one page (none at 1440, 77 px for a 69 px bar at 390, 360 and 768, none again at 1024),
and the A4 path is clear after the changes (Q4). At 1024 and 1440 the counts are the same at `main` and at the head.
One thing there is not the bar's and is unchanged (**N-4**): at 1024 × 768, where no sticky bar is shown, the hint
under "Always supplied" is 65 per cent shown after Space, cut by the panel's own edge, at `main` and at the head
alike; the correction acts only while a bar is shown, as designed.

The two stops still under the bar at 800 × 360 and 844 × 390 are F-1.

### 3.4 F-1: a multi-line field is left partly under the bar [run]

**What happens.** From every wheel position of the inspector 40 px apart, and every control shown clear there, I put
focus on the control without scrolling (as a tap or a click on a control already in view does) and pressed Tab once.
At the head, every landing under `sheet-next` is one of the inspector's two text areas
(`outputs/i4/base-and-head.txt`, Q5):

| Size | Single Tabs tried | Landed under the bar: `main` → head | Every landing at the head |
|---|---|---|---|
| 360 × 800 | 611 | 62 → **3** | Name → Summary, 72% shown (671..754 against the bar from 731), its guidance 0% shown; state title → state description, 54% and 93% shown |
| 390 × 844 | 606 | 64 → **3** | Name → Summary, 47% and 78% shown (736..819 against 775), its guidance 0% shown; state title → state description, 54% shown |
| 768 × 1024 | 565 | not run → 2 | Name → Summary 69% shown, guidance 0%; state title → state description 63% |
| 844 × 390 | 416 | not run → 4 | Summary 47% and 95% shown, guidance 0%; state description 54% and 96% |

At 800 × 360 and 844 × 390 it needs no wheel: on the walk by Tab from the new field's name, `edit-summary` is reached
74 and 89 per cent shown, its guidance wholly under the bar, at both A2UI versions (Q1; this review's assertion fails
there, `outputs/probe/probe-as-published-at-head.txt`).

The ordinary case is a designer who scrolls the panel, taps Name, types, and presses Tab: if Summary straddles the
clear line, about half of it and all of its helper text are under the Approve bar.

**Why.** Chromium scrolls a newly focused input or button so that its box is clear of the scroll padding. For a text
area it scrolls its caret into view, not its box. Outside Composer, with a 77 px padding and the clear line at 523 px,
an input and a button were scrolled clear in every placement; a text area of 83 px with its caret at the start was
left 15, 35 and 44 px under the bar when its top stood 30 and 10 px above the line and 10 px below it, and was
scrolled by 0, 0 and 11 px (`outputs/i4/textarea-focus-scroll.txt`). `reveal()` then finds the control and the bar
overlapping and takes the branch written for a sticky tab under a bar in the flow (`sticky-clearance.ts`, lines 110 to
117): it scrolls back by at most `travel`, the distance from the bar's bottom to the panel's foot, which is 0 for a
bar at the foot. Nothing moves, and the function returns before the guidance is considered. The comment there says a
control in the flow "is kept clear of a bar at the foot by the scroll padding"; for a text area that is not so.

**Against `main`.** Of the landings under the bar at `main`, 7 at 360 px and 6 at 390 are text areas; at the head 3
and 3 remain. The correction clears every other control and leaves about half of these.

**Why it is material.** I4 as authorized is "correct the sticky approval bar's obstruction of keyboard focus; verify
the affected interactions at 360 and 390 px and across the relevant desktop and mobile layouts". This is that
obstruction, by that bar, at those widths, of two controls a designer fills in on every composition and state. The
candidate's own criteria say no reached control is hidden "even in part" and that guidance ends above the bar
"wherever it fits" (it fits: the field can be scrolled clear in each case), and the acceptance matrix records both as
met. The remedy is inside the module and inside the authorization. Against that: the field is never wholly hidden, the
caret's line is shown, typing works, and SC 2.4.11 (AA: not entirely hidden) is met; the stricter criterion is the
candidate's own. I weighed accepting with the residual recorded. I do not, because the record would then carry "Met"
against a criterion with reproducible counter-examples at the two widths the authorization names, and because the
defect is of the kind, and at the place, this increment exists to correct. The owner may still choose to accept it by
name; that is the owner's decision, not a finding that the criterion is met.

**Why the tests did not find it.** P2 makes one walk of 60 Tabs from one starting position, at 390, 360 and 768 px. On
that walk the text areas happen to arrive wholly out of view, where Chromium centres them. P2 does not vary the
position before the Tab, and no test runs at a short viewport.

### 3.5 The confirmations, and IR-RL-6 [run]

**`withdraw-confirm`** (the candidate's P3 and P5 use it) and **`restore-confirm`** (no candidate test), each open in
the Sample at 360 × 800, 390 × 844, 768 × 1024, 844 × 390, 1024 × 768 and 1440 × 900, both A2UI versions:

- No stop is under the confirmation, in either direction, on 80 stops each way; none from any wheel position (at
  `main`: 3 to 7 per size). `restore-confirm` gives the same result as `withdraw-confirm` in every cell.
- With focus in the confirmation it stands at least 8 px below the tabs at every size; at `main` it stood over them at
  four sizes (3.1).
- The confirmation's own buttons are reached by Tab and wholly shown.
- What remains is under the tabs, not the bar (IR-RL-5's mechanism): at 360 × 800, with `withdraw-confirm` open,
  `test-in-playground` reached backwards is 60 per cent shown, as at `main`; and at 844 × 390, where the open
  confirmation is 229 px tall and the room between it and the tabs is shorter than a control, `test-in-playground` and
  "Technical details" are 43 per cent shown in both directions (**N-3**; at `main` they were under the confirmation
  instead).

**`promote-confirm` is not what the record says it is.** The record (section 3.1, IR-RL-6) and the module's header say
the three confirmations are "the same `.cl-bar`, sticky in the same panel", taking "the same code path". In the page,
`promote-confirm` is a sticky `.cl-bar` inside the New composition dialog (`new-composition-dialog`), in the scroller
`nc-blocks`, not in the inspector; the hook watches only the inspector, and `nc-blocks` has no scroll padding at the
head (`auto`). So I4's correction does not reach it at all. Exercised at 1440 × 900, 390 × 844 and 360 × 800: its
three controls are hit at 9 of 9 sampled points, and on the dialog's walk (4 stops by Tab, 6 by Shift+Tab) no stop is
under it, at the head and at `main` alike. I found no obstruction there; I also did not search it as I searched the
inspector (LIMITATIONS.md).

**Adequacy.** For acceptance, coverage of `restore-confirm` is adequate in effect: it is the same component in the
same panel, and exercised it behaves as `withdraw-confirm` does. A test of it would cost one more row in P3's table
and is optional (T-6). The statement about `promote-confirm` is an error of fact in the record and in the code's
header, corrected by TR-2. Whether the dialog's confirmation should be verified further is the owner's to place; it is
not I4's bar and I observed no defect.

### 3.6 IR-RL-5: the sticky tabs, and whether it is material [run]

The inspector's tabs are sticky at its top. Nothing tells the browser they cover the panel's first pixels, so a
control the browser scrolls to the top edge arrives under them. This is `main`'s behaviour in lines the pull request
does not change, and section 23 names the approval bar, not the tabs. The candidate recorded it and left it alone,
correctly.

What I observed, which the record understates:

| Size | By Shift+Tab, under the tabs (wholly, partly): `main` → head |
|---|---|
| 320 × 568 | 6, 7 → 7, 4 |
| 360 × 800 | 6, 6 → 7, 3 |
| 390 × 844 | 3, 11 → 6, 1 |
| 768 × 1024 | 3, 9 → 7, 10 |
| 800 × 360 | 10, 13 → 22, 10 |
| 844 × 390 | 10, 13 → 11, 12 |
| 1024 × 768 | 1, 1 → 1, 1 |
| 1440 × 900 | 0, 2 → 0, 2 |

- **It is larger on a longer walk.** The record gives one, three and five stops at 390, 360 and 768 px at the head, on
  60 stops from the new field's name. On 90 stops after a walk of 70 the panel is crossed further, and the counts are
  those above.
- **It is not only backwards.** With the panel scrolled, one Tab forwards onto the first field (`edit-name`) lands it
  under the tabs, three times wholly and three times partly among the single Tabs at each of 360 and 390 px, at `main`
  and at the head alike (and at 768 × 1024 and 844 × 390 at the head).
- **At the head the wholly hidden stops did not fall.** Every stop under the bar or the tabs, taken together, falls at
  every narrow size (33 to 11, 21 to 10, 23 to 7, 29 to 17, 44 to 34, 47 to 25). But the stops wholly under the tabs
  going backwards are level or higher at the head (3 to 6 at 390 px, 3 to 7 at 768, 10 to 22 at 800 × 360). The
  mechanism is the same; the correction's own movements change where the panel stands when the walk turns back. I did
  not isolate which movement (LIMITATIONS.md).

**Materiality.** A control that has keyboard focus and is wholly hidden by author content fails SC 2.4.11 (AA), which
is the criterion I4 itself cites. That happens here for a keyboard user moving backwards through the inspector at
every phone and tablet size, and once at 1024 px. So IR-RL-5 is **material to Pilot's accessibility**: the same class
of defect as I4, from a neighbouring element, and after I4 it is the larger part of what remains. It is **not material
to this verdict**: it is inherited, it is outside what was authorized, the candidate disclosed it, and correcting it
here would have exceeded the authorization. I recommend the owner decide it by name before Pilot: either authorize a
bounded correction (the same technique as I4-D1 applies at the panel's top) or accept it for Pilot with A8 to verify
it on real devices. TR-1's evidence should report these counts again so that the revision is seen not to add to them.

### 3.7 E-1 and IR-RL-7

The record says I4 was built three times, that the second build (committed as `e7d8ec5`) passed every test while
lifting the confirmation over the tabs, and that the cause was Chromium scrolling to a newly focused control before
`focusin`. **[run]** I rebuilt I4 as committed in `e7d8ec5` over the head (mutant i6): against the head's spec it
fails P3 at all four widths, on the assertion added in `6aa8698`. **[read]** In the candidate's own run of that build
against the spec of its time, its control survived P3, as E-1 says. E-1 is disclosed accurately, and the hole it
describes is closed.

The dependence that remains is real and is correctly recorded as IR-RL-7: the padding must be in place before focus
moves, because the browser has already scrolled when `focusin` arrives. F-1 is a second dependence on the engine's own
scrolling, which the record did not know. Both are reasons A8's verification in other engines is not a formality
(section 11).

## 4. RU-RL-1: the check for unfinished restores, when it stops

### 4.1 At `main` [run]

Check again under a rejected lock request: "Checking…" stays, busy, for good; no alert; an unhandled rejection. The
check after a returned refusal of Finish restoring, or after Remove what was copied has removed: "Restoring…" stays
busy, focus on the page body, no alert, an unhandled rejection. After Remove from the list: nothing said, the row
still shown, an unhandled rejection. After a file that is not a copy: its own alert, and an unhandled rejection. The
first showing: no alert, two unhandled rejections. As the previous review described it, and in two more places
(`outputs/probe/probe-as-published-at-base-summary.txt`).

### 4.2 What was changed [read]

In `projects-home.tsx`, with the sentence in `words.ts`. The first showing's check, Check again, the check inside
`settle` after a returned outcome, and the check after a refused file each catch a rejection; three of them then say
`RESTORE.checkStopped`, the fourth leaves the refusal's own alert. Check again and both removals clear an earlier
alert when they start, so one raised again is announced again. Nothing is retried in place of the check, and no
storage, lock, journal or registry code is touched.

### 4.3 At the head [run]

Both design systems, both A2UI versions; every block identical across the four
(`outputs/probe/probe-as-published-at-head-observations.jsonl`):

| Case | Status line | Alert and next step | Focus | Storage | Lock requests, a second later | Page errors |
|---|---|---|---|---|---|---|
| Check again: every request rejects (TypeError); rejects with a DOMException; throws synchronously; rejects after 400 ms; the second request rejects | empty, not busy | check-stopped; "Reload the page to check again." | stays on Check again | unchanged | 1 (2 for the fifth), not repeated; none held or pending | 0 |
| Finish restoring refused, then the check's request rejects, or throws | the refusal's own sentence, shown, not busy | check-stopped | the row's Finish restoring | unchanged | 2, not repeated | 0 |
| Remove what was copied, then the check's request rejects, or throws | "Removed what was copied from “Pilot copy”.", shown | check-stopped | Restore a copy | the chosen restore's 8 keys gone; nothing else gone, added or changed; the other staged journal kept | 2 | 0 |
| Remove from the list, then every request rejects | "Removed “Pilot copy” from your projects.", shown | check-stopped | Restore a copy | the entry's 6 keys gone; nothing else | 1 | 0 |
| A file that is not a copy, every request rejects | empty | the refusal's own alert, not check-stopped | Restore a copy | unchanged | 1 | 0 |
| The first showing, every request rejecting, or throwing | empty | check-stopped | where it was | unchanged but `lastOpenedAt` on a reload (E-4) | | 0 |

- **Accurate.** The sentence claims nothing about what the check did: "Composer couldn’t check for unfinished
  restores, because of a problem it didn’t expect. What is shown below may be out of date." The rows are left as they
  were, which is what "may be out of date" says. A returned outcome is still said, and shown, not only announced. A
  stopped check is never said to have checked.
- **Actionable.** "Reload the page to check again." The control is beside it, and after a stopped Check again focus is
  still on Check again, which works when pressed again. One qualification (**N-2**): a reload opens the project opened
  last, not Projects, so the check runs when the designer next shows Projects, not on the reload itself (there, with
  Web Locks working again, the row is shown and no alert). The sentence leads to a check; it takes one more step than
  it says.
- **Data, journal, registry and locks.** The four source files that hold those rules are byte-identical, and the only
  code that may change storage after a fault is the unchanged sweep. In every case above the stored keys changed only
  as the action's own outcome changed them; an unfinished restore's staged content and journal kept their text; the
  registry's list changed only by a confirmed removal; no lock was held or pending afterwards; and the count of lock
  requests did not grow in the second after the fault, so nothing retried. The candidate's unit test D1 rejects the
  sweep at each lock request in turn and passes at `main` and at the head alike: the correction needed no change to
  `restore.ts`.
- **An exception is never taken as a confirmation**: the registry's confirmation path is unchanged, and no row is
  removed, finished or listed by any `catch` (each sets an alert, or nothing).

RU-RL-1 is resolved as authorized.

## 5. RU-RL-1a: focus after a recovery action settles

### 5.1 What was changed [read]

Every focus move made when a recovery action settles now goes through `settleFocus`: the controls are enabled and
drawn at once (`flushSync`), the move waits two frames, and "focus has moved on" is measured from where the designer
chose the action (`from`: the element that had focus and the action's own button), not from the moment the move is
asked for. `focus-later.ts` gains one option and one line.

### 5.2 Reliability [run]

Finish restoring after a returned refusal, pressed again and again, with nothing else running (`outputs/rl/`):

| Timing | `main`: Enter, focus lost | `main`: click, focus lost | Head: Enter | Head: click |
|---|---|---|---|---|
| Ordinary | 0 of 400 | 0 of 400 | **0 of 800** | **0 of 800** |
| Processor slowed 4× | 5 of 100 | 20 of 100 | **0 of 200** | **0 of 200** |
| The page's frames on a zero timer | 0 of 100 | 0 of 100 | **0 of 200** | **0 of 200** |
| The page's frames on the next microtask | 100 of 100 | 100 of 100 | **0 of 200** | **0 of 200** |

At the head focus was on the row's Finish restoring after all 2,800 presses, at both design systems and both A2UI
versions. At `main` my ordinary runs lost none of 800, where the previous review lost 22 of 1,300 and the record's
baseline 17 of 1,600 **[read]**: the loss is a race and this machine, on this day, did not lose it unaided. Slowed, or
with the frames brought forward, `main` loses it and the head does not. The mutants agree: without `flushSync`, or
with the baseline's one frame and nothing enabled first, the candidate's A1 fails (section 7.3).

### 5.3 A designer's deliberate move is not overridden [run]

While an action is pending: twelve acts after a returned refusal and after R-1's exception, six after Remove what was
copied and three after its exception, at both design systems and both A2UI versions. Where the act left focus, and
where focus is after the action settles:

| The designer… | Focus after it settles |
|---|---|
| moves focus by script to another control (as assistive technology may, with no key event): the navigation, a project's Open, the alert's dismiss button where one is shown | stays there |
| presses Tab; presses Shift+Tab | stays on the control reached |
| opens the New project dialog and is in its field | stays in the dialog |
| clicks a blank part of the page (focus goes to `main`) | stays |
| does nothing | the row's Finish restoring; Restore a copy after a removal; the Remove button after its exception |
| presses Shift; presses Enter again; presses Arrow Down; turns the wheel (focus left on the page body) | restored to the same target |

No page error in any case. **At `main` the moves by script to the navigation or to a project's Open, by Tab, by
Shift+Tab and by a click on a blank part of the page were all taken back to the target, on every path**; only the move
into the dialog, and focus put on the alert's dismiss button, stayed
(`outputs/probe/probe-as-published-at-base-summary.txt`). The separately reported focus-stealing concern was real, and
it is corrected.

### 5.4 One new narrow behaviour (N-1) [run]

`settleFocus` is now also called after Remove from the list, which never disabled the rows. If that removal's check is
slow (I delayed its lock request) and the designer presses Finish restoring on another row meanwhile, then when the
removal's check settles the rows are enabled again while Finish restoring is still running, and the status line says
the removal until Finish restoring ends and says its own outcome; focus ends on Restore a copy, where the removal put
it. At `main` the status line did the same, but the rows stayed disabled until Finish restoring ended. The action
itself is protected by its lock, which this pull request does not touch, and I could not make it change anything it
should not; it needs a slow check and a second action inside it. Not material; recorded for the owner (section 10).

RU-RL-1a is resolved as authorized, and the focus-stealing concern with it.

## 6. RL1a-D3: focus moved elsewhere, against any other interaction

RL1a-D3 decides that, during the action, **only focus put on another element stops the move**; a key, a press or a
turn of the wheel that leaves focus where it was, or nowhere, does not. In the two frames after the move is asked for,
the older rule still applies: any key, press or wheel cancels it.

**It is the appropriate distinction for what was authorized**, for four reasons:

1. **It is the signal the authorization names.** Section 23: "recovery must not override a designer who has
   deliberately moved focus elsewhere". Where focus is, is the one thing the page can read that says so.
2. **The alternative leaves a keyboard user nowhere.** While the action runs its button is disabled, and in Chromium
   focus on a disabled button is lost to the page body. A designer who then presses Enter again, or Shift, or scrolls
   to read, has focus on nothing. If any such act cancelled the move, the commonest impatient act (Enter again) would
   reproduce RU-RL-1a by rule. Restoring focus there is the lesser harm, and it is what RL1a-AC4 asks.
3. **It is not a new override.** At `main` a key or a press during the action did not stop the move either: the count
   of presses was taken when the move was asked for, after the action. The candidate's unit test F5, which states D3,
   passes at `main`'s code **[run]**. What is new is only that a focus move is now respected.
4. **It holds in every case I could make** (5.3): seven kinds of deliberate move kept, five kinds of other interaction
   restored, on four paths. The mutant that inverts D3 (a key during the action stops the move) fails the candidate's
   A3; the mutant that never restores lost focus fails A1, A2 and A3.

What D3 cannot see, none of it a reason to change it here:

- **A pointer user where a click does not move focus.** D3 reads focus. In Chromium a click on a control focuses it.
  In Safari, and in Firefox on macOS, as I understand those engines, a click on a button does not; there, a designer
  who has clicked elsewhere during the action looks, to D3, like one who has not moved, and focus is taken to the
  target. Not verifiable here (Chromium only); for A8.
- **A screen reader's reading cursor.** Moved without moving focus, it is invisible to the page; when the action
  settles, focus goes to the target and the reader follows it. That is usually what is wanted (the outcome is
  announced, and focus is on the control to press), but it is a judgement only a screen-reader run can confirm; for
  A8.
- **A scroll away.** A designer who has scrolled the row out of view and left focus nowhere has the page scrolled back
  to the row when focus is restored. In my runs the row stayed in view and the scroll position was kept. Acceptable:
  the outcome is said beside the rows.

One edge I did not exercise: a key held down so that it repeats inside the two frames after the ask cancels the move,
by the older rule, and would leave focus on the page body (LIMITATIONS.md).

## 7. Test integrity

### 7.1 What the tests are [read]

Sixteen unit tests (F1 to F8 on `focusLater`'s `from`; S1 on the sentence; D1 on the data rules) and a browser spec of
36 tests in each A2UI version: P1 to P5 (I4), K1 to K7 (RU-RL-1, each at both design systems), A1 to A3 (RU-RL-1a,
each at both). Observation is by geometry and hit-testing: each stop's box and nine sampled points against the bar,
and the guidance's box. Faults are injected into the page's own `LockManager.prototype.request` and
`requestAnimationFrame`, never into Composer's code (IR-RL-2).

### 7.2 E-1, P3, P5, E-10 and the controls added late

- **E-1** (the second build passed while lifting the confirmation over the tabs): accurate, and closed. Section 3.7.
- **P3** (with `withdraw-confirm` open, every stop clear of it; and, since `6aa8698`, a confirmation with focus in it
  not over the tabs while it could move down). **[run]** At `main` it passes at 1440 and 1024 px, as a control should,
  and fails at 390 and 360 on the intended assertions (`tab-publish` under the confirmation; the confirmation over the
  tabs with focus in it). At the head it passes at all four. It catches my mutants i5 (no rule for focus in the bar)
  and i6 (the second build), four widths each.
- **P5** (the wheel draws the confirmation over the tabs, then Tab to the active tab). **[run]** At `main` it fails at
  all four widths on the intended assertion, its precondition met ("`tab-publish` [57..89]: a sampled point is the bar
  … bar at 69..395" at 1440 px): a defect `main` has on the desktop too. It alone catches i4 (no rule for a sticky tab
  under a bar in the flow), which P3 passes, as the record says of NC-I4.
- **E-10** (the spec edited while a control run was in progress). **[read]** Confirmed in the files: that run's
  baseline ran P3 at three widths and its controls at four. It does not affect any result I rely on: **[run]** the
  spec as committed at the head, against `main`'s artifact, fails P3 at 360 and 390 and passes it at 1440 and 1024,
  and every mutant here was run against the committed spec. The disclosure is accurate and the departure harmless.
- **The controls added late.** P3's added assertion was committed in the same second as the final build (`6aa8698`,
  `d13dad2`), and P3 at 360 px and P5 after it (`150807a`); the test corrections `eacad89` and the correction
  `e7d8ec5` are nine seconds apart. So the order of commits does not show failing first for any of them (**P-1**;
  disclosed as E-6, E-8 and section 3.9). I established it by running them: each fails at `main`'s artifact on its
  intended assertion, each catches the mutant it was added for, and without each a mutant survives. They are sound
  additions, and they were needed.

### 7.3 Thirty mutants [run]

Each is one change to the head's source, built into its own experimental artifact and run against the candidate's
tests of its area at A2UI 0.9.1; the unchanged control passed the whole spec, 72 of 72 over both versions
(`outputs/controls/mutant-summary.txt`, with each diff and run). **23 caught, 7 survived.** My mutants agree with the
candidate's NC-I1 to NC-I6, NC-R1 to NC-R6 and NC-A1 to NC-A3 wherever they are the same change.

| Survivor | What it removes | Reading |
|---|---|---|
| a3 | the second frame (one frame, with `flushSync`) | Equivalent in effect here: the target is already drawn enabled |
| a7 | `from` holds only the action's button | Equivalent on the tested paths: the action's button is what had focus, or the confirmation's button is gone by the time the action settles |
| i11 | only a bar drawn sticky counts | Near-equivalent: every `.cl-bar` shown in the panel is sticky |
| **i9** | the guidance reveal no longer stops at the tabs | Not pinned: I4-AC3's "never moved under the panel's top or its tabs" has no assertion that fails (**T-2**) |
| **i10** | no measure when bars come or go | Not pinned by a test of its own; the resize observer and `focusin` cover the tested paths (**T-3**) |
| **r7** | `settle` runs the check a second time when it stops | Not pinned: "nothing is retried in place of the sweep" (**T-4**, as the previous review's T-1) |
| **r12** | a stopped Check again also says "Checked again." | Not pinned: K1 does not assert that the status line is empty after a stopped check (**T-1**) |

None of the four unpinned behaviours is wrong at the head: I observed each directly (the status line empty and the
lock requests not repeated, section 4.3; no control moved under the tabs by a reveal on my walks forwards). They are
gaps in what the tests would catch later, and optional.

### 7.4 What else the tests do not reach

- **F-1** (section 3.4): P2 walks once from one position; no test at a short viewport. TR-1.
- `restore-confirm` and `promote-confirm` have no test (section 3.5; T-6).
- "By keyboard alone" in K1 to K7 and A1 to A3 puts focus on the button by script and presses Enter; the Tab order is
  not walked there (as the previous review's T-4). My R and A parts do the same.
- Small things, none affecting a result: the unit file's header says "F1 to F6" of eight tests; a comment in
  `projects-home.tsx` says Check again "is never disabled", where it is disabled while another action runs.

The other departures the record lists check out where I tested them: **E-3** **[run]** (the unit file as first
committed forbids the sentence it requires: 1 of 16 fails against the head's code; corrected in `98f93b6`), **E-4** (a
reload sets `lastOpenedAt`; my R3 sees the same one key change), **E-6** (K7 fails at `main`).

## 8. Failing first, regression, CI and the thresholds

### 8.1 Failing first [run]

| What | Against | Result |
|---|---|---|
| The browser spec as at the head | `main`'s experimental artifact | **56 failed, 16 passed**: 28 and 8 in each A2UI version |
| The browser spec as first committed (`e593fc7`) | the same | 42 failed, 16 passed: 21 and 8 in each version, as the record's summary says |
| The unit file as at the head; and as first committed | `main`'s code | 3 failed (F1; S1 twice), 13 passed, each |
| The unit file as at the head | the head's code | 16 of 16 |

The sixteen that pass at `main` are the controls: P3 and P4 at 1440 and 1024 px, K6 (Check again with no fault) and A2
(25 presses with ordinary timing, which the record says is expected to pass at the baseline), in each version. Every
failure I read is on the assertion the test is for (`outputs/browser/`).

### 8.2 At the head [run]

- The candidate's spec: 72 of 72, then 216 of 216 on three more runs, with no failure and no flaky test.
- The complete experimental suite, both A2UI versions, once, alone: **1,189 passed, 5 skipped, none failed or flaky**,
  in 41.0 minutes with two workers: CI's totals exactly (`outputs/regression/experimental-complete-at-head.txt`).
- `pnpm test` in every package, and `pnpm -r typecheck`: every package passes with CI's counts, and the type check
  exits 0. Composer's suite: run first while two browser jobs were running, 2,413 passed and 2 failed, both in
  `experimental/workspace/simulation-lifecycle.test.ts`, a file the pull request does not touch; run alone, **2,415 of
  2,415 in 120 files**, and that file alone three times, 21 of 21 each (G-1; `outputs/regression/`).
- The V5 drawing budget, `main`'s artifact and the head's alternately, four times each, one worker, alone
  (`outputs/rl/v5-budget-base-and-head.txt`): all eight pass. The strip's ratio: `main` 1.095, 1.111, 1.119 and 1.054;
  the head 1.060, 1.101, 1.094 and 1.068, against the limit 1.35. The Overview's: `main` 1.676, 1.542, 1.681 and
  1.612; the head 1.597, 1.681, 1.642 and 1.595, against 2.1. The head is not distinguishable from `main`, and both
  stand in the Overview's 1.40 to 1.70 watch band as before.

### 8.3 CI run 50724356979 [read]

Event `pull_request`, head SHA the reviewed head, conclusion success, attempt 1, and the only run for that SHA. It
checked out the merge commit `a1560cf` of `143e516` into `697aa66`, whose tree is the head's tree, so it tested
exactly the head. Composer's units 2,415 passed in 120 files; the experimental suite 1,189 passed and 5 skipped of
1,194, with none failed or flaky; the default suite 109 passed and 4 skipped; smoke and product 131; agent 90; the
local demonstration 69; the experimental build against the local agent 10; the protocol job passed. The default
artifact was clean of 138 markers. Nothing was rerun (`outputs/ci/`).

### 8.4 The performance thresholds

Not changed: `e2e/composer-v5-drawing.spec.ts` is the same file, with the strip's limit 1.35 and the Overview's 2.1,
and no line of `e2e/` outside the new spec changed. CI's readings at the head were 1.119 and 1.650. The budget test
runs at 1440 × 900 with no sticky bar shown, where the hook sets no padding; its only work there is to look for a bar
when the panel's content changes or focus arrives. My paired runs are in 8.2. Nothing is recalibrated, and the
Overview's 1.40 to 1.70 watch stands as it was.

## 9. Artifact isolation, production, the records and preservation

- **Default artifact [run].** 30 files at `main` and at the head: 27 byte-identical, 3 equal once the build's own
  identifiers are normalised; the new sentence nowhere in it. The guard passes (138 markers at the head, 137 at
  `main`); with the marker planted in the default artifact the guard fails, and `main`'s default artifact is clean
  under the head's guard (`outputs/artifacts/`).
- **Experimental and local-only artifacts [run].** 58 files each. The differences are chunk 113 (`projects-home.tsx`),
  271 (the sentence), 337 renumbered 652 (`library.tsx` with `sticky-clearance.ts`), 547 (`focus-later.ts`) and the
  webpack runtime, each accounted for by the source change. `check-experimental-deploy` passes at both.
- **Production [read]**, GET requests only, at the start and at the end of the review (`outputs/production/`): the two
  read-outs are identical but for their time. Deployment `a24faa66` serves version `fc49c96c` at 100 per cent, which
  the record identifies as the build of the Recovery UX merge; the two versions uploaded under this branch's alias are
  previews made by the Git integration and are not deployed; `HOSTED_AI` and `BETA_OPERATOR_LOG` are "off"; the
  account has no D1 database; `/api/authority` answers 404 and `/api/models` `scripted` only; none of the increment's
  phrases is in the scripts the served page references.
- **The governing records [run].** Changed by addition only. Every checksum manifest in the tree, from a clean extract
  of `143e516`: 56 manifests, 55 verify in full; the 56th is the inherited `a6-2-evidence/main-ci-failure`, 27 of 28,
  as at every review since. `interaction-readiness-evidence` verifies 213 of 213. The preserved Recovery UX review is
  the tree published at `66092bd`, unedited (`outputs/preservation/`, `outputs/identity/`).
- **The pull request [read]**, read at the start and saved in the middle and at the end
  (`outputs/identity/pr-state.txt`): open, draft, not merged, head `143e516`, base `697aa66`, fourteen commits, last
  updated 2026-12-21T04:51:19Z at every reading; no review on it, and one comment, there at each reading. I pushed
  nothing to it and posted nothing on it.

## 10. Findings

**Material findings: one, F-1.**

"Inherited" means present at `main` `697aa66` in lines this pull request does not change. "Optional" means an
improvement the candidate or the owner may take or leave. Only F-1 and the record items under TR-2 are conditions.

| | What | Class | Material | Where |
|---|---|---|---|---|
| **F-1** | A multi-line field (`edit-summary`, `state-description-input`) reached by Tab is left up to 53 per cent under `sheet-next`, Summary's guidance wholly under it: from some panel positions at 360, 390 and 768 px, and on the plain keyboard walk at 800 × 360 and 844 × 390. I4-AC2 and I4-AC3 are recorded as met | Candidate; I4 | **Yes: TR-1** | 3.4 |
| R-1 | I4-AC2 and I4-AC3 recorded "Met"; the comment in `sticky-clearance.ts` that the padding keeps a control in the flow clear of a bar at the foot | Record | With F-1: TR-2 | 3.4 |
| R-2 | `promote-confirm` is said to be sticky in the inspector on the same code path. It is in the New composition dialog, in another scroller the hook does not watch. No obstruction observed there | Record | TR-2 (a correction of fact) | 3.5 |
| **IR-RL-5** | The sticky tabs cover focused controls: backwards at every size under 1024 px (6 to 7 wholly hidden at the phone widths at the head), once at 1024, and forwards onto the first field. Larger than the record's figures; an SC 2.4.11 failure | Inherited limitation, recorded by the candidate; understated | Not to this verdict. Material to Pilot: the owner's decision | 3.6 |
| IR-RL-6 | `restore-confirm` not exercised by the candidate. Exercised here: as `withdraw-confirm` | Record; coverage | No | 3.5 |
| IR-RL-7 | I4 depends on Chromium's order of scroll and `focusin`; F-1 adds its treatment of text areas | Retained; A8 | No | 3.7 |
| N-1 | After Remove from the list with a slow check, a Finish restoring begun meanwhile has its rows enabled again before it ends. New at the head; needs an injected delay; the action's lock is untouched | Candidate; narrow | No | 5.4 |
| N-2 | "Reload the page to check again." A reload opens the last project; the check runs when Projects is next shown | Optional (wording) | No | 4.3 |
| N-3 | With `withdraw-confirm` open at 844 × 390 the room between the tabs and the confirmation is shorter than a control: two controls 43 per cent shown, under the tabs | Inherited layout; IR-RL-5's mechanism | No | 3.5 |
| N-4 | At 1024 × 768, with no sticky bar, the hint under "Always supplied" is 65 per cent shown after Space, cut by the panel's edge | Inherited; outside I4 | No | 3.3 |
| D3-1 | RL1a-D3 reads focus: a pointer user in an engine where a click does not focus a button, and a screen reader's reading cursor, are invisible to it | Retained; A8 | No | 6 |
| T-1 | A stopped Check again that also says "Checked again." passes the candidate's tests | Optional | No | 7.3 |
| T-2 | A guidance reveal that moves the control under the tabs passes | Optional | No | 7.3 |
| T-3 | No measure when bars come or go passes | Optional | No | 7.3 |
| T-4 | A retry of the check inside `settle` passes | Optional | No | 7.3 |
| T-5 | P2 walks once from one position; no test at a short viewport | With F-1: TR-1's test | — | 3.4 |
| T-6 | No test of `restore-confirm` | Optional | No | 3.5 |
| P-1 | The commits of the late tests and of the code they test are seconds apart or after it; failing first is not shown by commit order. Disclosed; established by my runs | Record | No | 7.2 |
| G-1 | Two tests of `simulation-lifecycle.test.ts`, a file the pull request does not touch, failed in my first run of Composer's units, made while two browser jobs ran. Alone the suite passes 2,415 of 2,415 and that file 21 of 21 three times; it passed in CI | Inherited; my environment | No | 8.2 |

## 11. A8, the thresholds and the deferred obligations

**A8 is retained, not begun, and not narrowed by anything here.** Everything in this review was observed in one
Chromium build at emulated sizes with emulated input. Real iPhone and iPad, Safari, Firefox, VoiceOver, TalkBack and
every other screen reader remain A8's, R28 and N29 among them (IR-RL-1). This review adds three things for A8 to look
at, none of which it could verify:

1. **Other engines' own scroll to a focused control** (IR-RL-7, and F-1's mechanism): the order of scroll and
   `focusin`, and what each engine does for a text area under a scroll padding. I4 rests on both.
2. **RL1a-D3 where a click does not move focus, and with a screen reader's reading cursor** (section 6).
3. **Announcement.** The alert is `role="alert"`, inserted anew when raised again; the next step is a paragraph beside
   it, as at Recovery UX (the previous review's I-1). No screen reader has been run by anyone.

**Performance thresholds preserved** (8.4): the strip's 1.35 and the Overview's 2.1 with its watch, nothing
recalibrated.

**Deferred obligations preserved, none touched by the candidate or by this review:** RU-RL-2 to RU-RL-4; RO-1 to RO-4;
the reliability checkpoint's six items, which stay separate and were not begun; the mutation-script concern; the
optional test hardening T-1 to T-5 of the previous review; the typed-input assessment; the catalog assessment; A7;
L-2's RL-1 to RL-5; L-1 and L-3 to L-8; the one-showing recovery visibility limitation; U-1, U-2 and the optional
wording refinements; A6.3b's O-1 to O-7; the previous review's I-1 to I-3; N1 (O6/A8); historical evidence.

## 12. What remains, and whose it is

- **The candidate's, on the owner's word:** TR-1 and TR-2, and nothing else. A corrections review need look only at
  those, at the counts of section 3.6, and at regression; it need not reopen RU-RL-1, RU-RL-1a or RL1a-D3.
- **The owner's:** to accept this verdict or not; to direct the revisions, or to accept F-1's residual by name
  instead; to decide IR-RL-5 before Pilot (section 3.6); and, if wanted, N-1, N-2 and the optional tests.
- **A8's:** as section 11.
- **Not done by this review, and not to be inferred from it:** no correction, no change to the pull request or its
  branch, no comment on it, no merge, no deployment, no activation, and no part of the reliability assessment.
