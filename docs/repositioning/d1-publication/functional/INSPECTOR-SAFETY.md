# Inspector Interaction Safety · F-5 and IR-RL-5

**Authorized; at the independent acceptance checkpoint.** Extended by the owner at `5d15c3f` to resolve IS-RL-1
(sections 17 onward; [A6-DECISIONS.md](A6-DECISIONS.md), section 28), and at `6a3ac10` to resolve IS-RL-7, IS-RL-8 and IS-RL-6
(sections 29 onward; A6-DECISIONS, section 29). **Independently reviewed at `8124f74`: targeted revisions, sections 41 onward, which also correct
sections 32 to 38 by addition** (A6-DECISIONS, section 30). Sections 1 to 16 stand as written then. Sections 1 to 8 were written before any code or test of the
increment: the baseline, the reconciliation of each finding with the records, the source and the independent review,
the decisions, separate acceptance criteria, the retained limitations and the plan. The sections after them record what
was done and observed. The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 27.

| | |
|---|---|
| Code baseline | `main` at `a7094c0eb4ffc991405323888fcb8ed7720509d0` (interaction readiness's merge, #199) |
| Closure-record reference | `76876aaf712f20c0d14b725784ea92f414f8fc7e` (its formal closure, with `df4262c` and `1173c20`), on which this branch starts |
| Independent review | `e09306d872eeb83c690310570da8ce7775011e0a`, preserved unedited in [../interaction-readiness-second-corrections-review/](../interaction-readiness-second-corrections-review/) |
| Branch | `claude/friendly-volta-7nuhht` |
| Scope | Experimental only, the Composer inspector |

## 1. Baseline, verified before anything else

| What | Found |
|---|---|
| `76876aa` | Not on `main`. It and its two parents over `main` change 276 paths, **all under `docs/`**. This branch was **fast-forwarded from `a7094c0` to `76876aa`**, the established procedure (as interaction readiness started from `91315e9`) |
| Checksums, from a clean extract of `76876aa` ([identity/](inspector-safety-evidence/identity/)) | 60 manifests, 59 in full; the 60th is the inherited `a6-2-evidence/main-ci-failure/SHA256SUMS` at 27 of 28 (A6-DECISIONS 11.3) |
| Production, read-only, 14:27 UTC ([production/prod-start.txt](inspector-safety-evidence/production/prod-start.txt)) | Deployment `ab486c29`, version `c52fc021` at 100%, as the closure recorded; `HOSTED_AI` "off"; `/api/models` `scripted` only; `/api/authority` 404; no D1 database |
| Main's three artifacts | Built here; `check-default-artifact` clean of 138 markers, both deploy guards pass ([isolation/builds-main.txt](inspector-safety-evidence/isolation/builds-main.txt)) |

## 2. The two findings, as recorded

| Finding | Where | Owner's designation |
|---|---|---|
| **F-5** | The final review, section 8; INTERACTION-READINESS 26.7 | Mandatory pre-Pilot correction, separately authorized; now authorized |
| **IR-RL-5** | INTERACTION-READINESS 3.1, 18, 22.4, 23.5; the first review, section 3.6 | The same |

## 3. Reconciliation

### 3.1 F-5

**The source** (`state-editor.tsx`). Remove… is the last of four buttons in a wrapping row (`cl-tt__actions`). Pressing
it opens the confirmation below, whose own `cl-tt__actions` row starts at the panel's left with the removing button,
then "Keep it", which takes focus (`autoFocus`). The browser scrolls the panel to show "Keep it". Nothing relates
where the removing button comes to rest to where Remove… was. The confirmation has no guard, and state edits are not in
the Undo history.

**What was reproduced** ([baseline/summary.txt](inspector-safety-evidence/baseline/summary.txt)), at `main`:

| | The review and the closure record | Observed here |
|---|---|---|
| Landscape phones, 375 × 548, 360 × 640, 390 × 664, 375 × 667 | An area 12 px wide on the left of Remove… | **The same**, 11.95 px wide |
| 320 × 568 | Not tried | **The whole of Remove…, 80.7 px wide.** Remove… wraps to a second row at the panel's left edge, exactly the removing button's columns |
| Desktop panel (287 or 307 px of content) | "It does not arise at heights of 732 px or more" | True. But Remove… wraps there too, so the columns are the same 80.7 px. **At 1024 × 480, where the page scrolls instead of the panel, the removing button came to rest under the pressed place and removed the state** |
| A state nothing depends on | "146 px away sideways" | 146 px away where Remove… does not wrap; **the same columns where it does**. No place was found where the rows also met, so nothing was removed |
| The double press for real | Removed, mouse and tap, 100 and 1,000 ms | **Removed 8 of 8**: 320 × 568, 360 × 640, 844 × 390, 1024 × 480; mouse at 100 ms and tap at 1,000 ms |

So the mechanism is as the review says, and its reach is wider than recorded. The exact cause is two boxes that share
columns while the panel, or the page, decides their rows.

**Another confirmation has the same fault.** The review's recommended criterion covers any control in the inspector that
opens a confirmation. The other two were tried the same way:
- a data field's Remove: never shares columns (2 px apart at 320 px, 21 px or more elsewhere);
- **Withdraw approval…**: its confirmation's "Withdraw approval of v1" came under it at 320 × 568, 375 × 548, 640 × 360,
  844 × 390, 880 × 450 and 1024 × 480, over its whole 146 px, and **a second press withdrew the approval, 6 of 6**.

The authorization names a state's Remove… and excludes unrelated remediation, so withdrawal is **recorded for the owner
(IS-RL-1), not corrected**. It is less severe: the approval can be restored, by a decision and passing checks.

### 3.2 IR-RL-5

**The source.** `.cl-panel--inspector .cl-tabs` is `position: sticky` at the panel's top (32 px tall on a desktop, 44 px
on a phone). `sticky-clearance.ts` handles bars at the foot only: `reveal()` returns at once when no bar is shown, and
returns when the control's top is above the tabs' foot (`if (box.top < top) return`). So a control the browser brings to
the panel's top edge stays under the tabs.

**The records.** The review's walk (70 Tabs, 90 Shift+Tabs) gives, wholly and partly under the tabs going backwards at
the head: 7, 4 at 320 × 568; 7, 3 at 360 × 800; 6, 1 at 390 × 844; 7, 10 at 768 × 1024; 22, 10 at 800 × 360; 11, 12 at
844 × 390; 1, 1 at 1024 × 768; 0, 2 at 1440 × 900. It also happens forwards, onto the first field from a scrolled panel.
The source explains all of it; the failing-first tests reproduce it (section 9).

**The suggested technique does not fit.** The first review suggests I4-D1's technique at the panel's top. Tried by
injection at `main`: with `scroll-padding-top: 52px` on the panel, Shift+Tab onto the active tab scrolls the panel by
**300 to 305 px** at 390 × 844 and 125 px at 844 × 390 (the sticky tab itself lies in the padding), and a section reached
from elsewhere stands 60 px below the tabs instead of 8. Both are regressions.

### 3.3 Decisions

| | Decision |
|---|---|
| **IS-D1** (F-5) | **The removing button never stands in Remove…'s columns.** Remove… is kept at the end edge of its row, wrapped or not. The confirmation's actions become two columns: the removing button in the first, "Keep it" in a last column at least as wide as Remove…, 8 px between. The panel and the page scroll vertically only, so the two boxes cannot meet at any scroll position, window size, or delay. A second press on the same place meets "Keep it", Remove… itself (both cancel), or nothing |
| **IS-D2** (F-5) | No timer, no press ignored, no pointer tracking, no script: layout alone. The removing button acts at once, on any press or key that is aimed at it. The order in the document, the names, the focus on "Keep it", Escape and Undo are unchanged |
| **IS-D3** (F-5) | Not chosen: a delay before the button acts (excluded, and the removal at 1,000 ms shows it would not work); ignoring a press at the same point (a deliberate press there would be lost without a word); a modal dialog (centred, it can also stand under the pointer, and it is a redesign); reordering the two buttons (it moves the removing button further under Remove…); choosing a scroll position (fails where the room is short, and anything that scrolls later undoes it) |
| **IS-D4** (IR-RL-5) | `sticky-clearance.ts` gains one step: a frame after focus **arrives by keyboard**, a control under the sticky tabs, or less than 8 px below them, is brought to 8 px below them. It runs whether or not a bar is shown, before the existing steps, which then see the new position. So where the control and the bar compete for a short room the accepted rule still decides: clear of the bar, its top not under the tabs |
| **IS-D5** (IR-RL-5) | No `scroll-padding-top` (3.2). The tabs themselves, anything that contains them, and a confirmation bar with focus in it (I4-D2's case) are not touched |
| **IS-D6** (IR-RL-5) | **A pointer never causes the new move.** Focus counts as arriving by keyboard unless the last input was a pointer's press. So nothing new moves after a click or a tap: #199's mouse and touch behaviour stands, and IR-RL-9 is not widened. Focus with no input before it (assistive technology) counts as keyboard |
| **IS-D7** (IR-RL-5) | A control taller than the room between the tabs and the bar is moved by no more than the tabs' height and 8 px, so a text area's caret, which the browser has just brought to the edge, is not pushed out of view |
| **IS-D8** | Scope in source: `state-editor.tsx` (class names), `library.tsx` (three CSS rules), `sticky-clearance.ts`. No storage, journal, registry, lock, recovery, dependency or approval rule changes |

## 4. Acceptance criteria, separate for each finding

At both A2UI versions unless said. "Room": between the tabs and the bar, or the panel's foot.

### 4.1 F-5

| | Criterion |
|---|---|
| **F5-AC1** | At 320 × 568, 360 × 640, 375 × 548, 640 × 360, 844 × 390 and 1024 × 480, and at 390 × 844 and 1440 × 900 as controls, for a state others depend on and one nothing depends on: with Remove… pressed at every place it can stand (12 px apart), the removing button's box shares no column with the pressed box and is at least 8 px from it sideways |
| **F5-AC2** | At the six small sizes, with the mouse and by emulated touch: at places where the removing button's rows meet the pressed ones, Remove… pressed for real twice at its left, middle and right, 100 ms and 1,000 ms apart, removes nothing. Each size has at least one such place, so the test does not pass by missing the hazard |
| **F5-AC3** | Deliberate confirmation is unchanged: aimed at, the removing button removes at once, with no wait, by mouse, tap, Enter and Space; the declared consequences are listed as before and carried out as before |
| **F5-AC4** | Cancelling is unchanged: focus opens on "Keep it"; "Keep it", Escape and Remove… again each close the confirmation and change nothing. Shift+Tab from "Keep it" reaches the removing button |
| **F5-AC5** | The existing state and dependency tests pass unmodified; no horizontal overflow; both buttons keep their target height; no axe finding with the confirmation open |
| **F5-AC6** | F5-AC1 and AC2 fail at `main`'s artifact on those assertions. Each half of IS-D1 removed in a rebuilt artifact is caught |

### 4.2 IR-RL-5

| | Criterion |
|---|---|
| **RL5-AC1** | The review's walk (70 Tabs, 90 Shift+Tabs from the new field's name) at its eight sizes: no control is under the tabs, wholly or in part, and none is under `sheet-next`; a control's focus indicator is clear of the tabs wherever the room holds the control with 8 px on each side |
| **RL5-AC2** | One Tab forwards from the active tab onto the first field, from panel positions 20 px apart, at 360 × 800, 390 × 844, 844 × 390 and 1440 × 900: the field is clear of the tabs |
| **RL5-AC3** | With `withdraw-confirm` open in the Sample at 1440 × 900, 1024 × 768, 390 × 844 and 360 × 800: no control reached backwards is under the tabs |
| **RL5-AC4** | **I4 and #199 preserved**: P1 to P11, K1 to K7 and A1 to A3 pass with no line of that spec changed |
| **RL5-AC5** | Pointer preserved: a control partly under the tabs, pressed with the mouse (held as a click is) or tapped, receives the click and the panel does not move for it. Passes at `main` as at the head |
| **RL5-AC6** | The tabs and sections: Shift+Tab onto the active tab from a scrolled panel moves the panel by 0 px; a section reached from elsewhere stands where it did. Passes at `main` as at the head |
| **RL5-AC7** | RL5-AC1 to AC3 fail at `main`'s artifact on those assertions. Removing the step, its independence from the bar, or its keyboard-only rule, each in a rebuilt artifact, is caught |

### 4.3 Shared

| | Criterion |
|---|---|
| **IS-AC1** | Scope as IS-D8. The default artifact is unchanged and clean; the experimental and local-only artifacts differ only by the increment |
| **IS-AC2** | `pnpm test`, typecheck and every browser suite pass; performance thresholds untouched (strip 1.35; Overview 2.1, watch 1.40 to 1.70) |
| **IS-AC3** | Historical evidence unedited; evidence checksummed; production read before and after, GET only; exact-head CI read from the job logs |
| **IS-AC4** | E-17 recorded (section 5) with the preserved probe unchanged |

## 5. E-17, recorded

E-17 is my own error in the previous increment, found by GitHub's automatic post-merge review and first written down in
INTERACTION-READINESS 26.10. Recorded here at the owner's direction:

- **What is wrong.** `interaction-readiness-evidence/step-3/probe-focus-order/run.js` uses `require` and `__dirname`. It
  was run from a scratch directory and committed beneath the repository's `"type": "module"`, where it fails at once:
  "require is not defined in ES module scope".
- **What it affects.** Only whether the probe can be re-run in place. The same bytes copied outside the repository as
  `run.cjs` reproduce what it was committed to show: Chromium has already scrolled the panel (to 182) when `focusin`
  fires. The recorded second line lacks one `["scroll",0]` entry the re-runs have, as 26.10 says.
- **Confirmed again for this increment**: [e-17/e-17-confirmed.txt](inspector-safety-evidence/e-17/e-17-confirmed.txt).
- **Disposition.** The probe, its page, its output and their checksums are preserved historical evidence and are **not
  edited, renamed or re-listed**. To run it, copy it out as `run.cjs`.
- **Applied here.** This increment's probes are run once from the directory they are committed in before the evidence is
  sealed.

## 6. Retained limitations

| | |
|---|---|
| **IS-RL-1** (new) | **Withdraw approval… has F-5's hazard** (3.1). Reversible. Not authorized, not corrected; the owner's to direct |
| **IS-RL-2** | Focus moved by script after a click or tap can still rest under the tabs until the next key (IS-D6). That is `main`'s behaviour |
| **IS-RL-3** | Chromium with emulated sizes, keys and touch. Real devices, other browsers and screen readers stay A8's, F-5 on real devices (its addition 9) among them |
| **IS-RL-4** | A window so short that the room cannot hold a control: the bar is still cleared first and the top is kept, as accepted; the rest may be hidden |
| Carried | Everything in INTERACTION-READINESS 26.9 but the two findings corrected here |

## 7. Affected files

| File | Change |
|---|---|
| `apps/composer/experimental/workspace/state-editor.tsx` | Two class names |
| `apps/composer/experimental/workspace/library.tsx` | The CSS of IS-D1 |
| `apps/composer/experimental/workspace/sticky-clearance.ts` | IS-D4 to IS-D7 |
| `e2e/composer-inspector-safety.spec.ts` (new), `playwright.composer-experimental.config.ts` | The tests, at both A2UI versions |
| `docs/` | This record, its evidence, A6-DECISIONS section 27, the roadmap |

## 8. Sequence

| Step | What |
|---|---|
| 1 | This plan, before any code |
| 2 | The tests, committed at code identical to `main`, run at `main`'s artifact and seen to fail on the intended assertions |
| 3 | The corrections |
| 4 | Passing, repeated; the negative controls; the review's own walk (Q1, Q5) re-run |
| 5 | Regression, isolation, checksums, production, push, a draft pull request, exact-head CI. Stop at independent acceptance |

## 9. Failing first, at `main`'s artifact

The tests were committed (`095682c`) before any source change, and run at the artifact built from `main`'s code, at both
A2UI versions ([failing-first/](inspector-safety-evidence/failing-first/)). **33 of 50 failed at each version, each on the
assertion it was written for; the 17 that passed are the controls and three of T3's four sizes.**

| Test | At `main`, both versions |
|---|---|
| **S1** (F5-AC1), 8 sizes | Fails at all 8. The removing button shares 80.7 px of Remove…'s columns at 320 × 568, 1024 × 480 and 1440 × 900 for either kind of state, and 11.95 px at the other five when others depend on the state |
| **S2** (F5-AC2), 6 sizes, mouse and tap | Fails at all 12: the first repeated press removed the state each time |
| **S3** (F5-AC3 to AC5) | Passes: deliberate use is what it was |
| **T1** (RL5-AC1), 8 sizes | Fails at all 8. Under the tabs going backwards, wholly and in part or in the indicator: 4 and 4; 6 and 6; 6 and 1; 7 and 11; 22 and 10; 11 and 15; 1 and 1; 0 and 2 |
| **T2** (RL5-AC2), 4 sizes | Fails at all 4, from every position in which the first field was under the tabs before the Tab: 11 of 14, or 9 at 1440 × 900 |
| **T3** (RL5-AC3) | Fails at 360 × 800 (10 stops). Passes at the other three: at the desktop sizes the walk leaves the inspector after two stops |
| **T4, T5** (RL5-AC5, AC6) | Pass: controls |

T1 classes a stop by its box and its focus indicator, the review by nine points of the control, so the counts differ; the
review's own walk is re-run in section 11.

## 10. What was built, and where it departs from the plan

**F-5** (IS-D1). `state-editor.tsx`: two class names. `library.tsx`: Remove… takes `margin-inline-start: auto`, so it is at
the end of its row whether or not it wraps; the confirmation's buttons stand in a two-column grid whose last column is
at least 6.5 em. No script. At the head the removing button is **18.3 px or more** to the side of Remove… at every size,
and 126 px or more when nothing depends on the state ([pictures](inspector-safety-evidence/passing/pictures/)).

What a designer sees: Remove… stands apart at the right of its row, "Keep it" at the right of the confirmation. Both are at
the same height, size and tab position as before. Where the panel is narrow, "Remove it and update 3 declarations" wraps to
two lines.

**IR-RL-5** (IS-D4 to IS-D7). `sticky-clearance.ts`: one step before the accepted ones, and what it needs to know (the last
input, and where the panel was at the last key press). The accepted steps are not edited.

**Departures and my own errors:**

| | |
|---|---|
| **IS-D7 was wrong as planned, and is replaced** | As first built (`75d14c1`), a control taller than the room was always moved down by up to the tabs' height and 8 px. No criterion tested it, so I measured the caret of a text area dragged taller than the room. It cleared the tabs in `main`'s 13 failing cases and **put the caret under `sheet-next` in 2 that `main` shows**. Now such a control moves only as far as its end stays in the room, or, only if the browser itself scrolled the panel back to reach it, as far as the tabs cover (`677673b`) |
| **RL5-AC8 is added** | A text area taller than the room, dragged by its handle, reached by Tab and Shift+Tab with its caret on the first, middle and last line, from eight positions at 844 × 390, 800 × 360 and 390 × 844: the caret's line is clear of the tabs and the bar. Test **T6**. It fails at `main` and catches the first version |
| **T6's positions were changed once** | The control that takes away "or as far as the tabs cover" passed T6's first positions. A finer sweep (2,400 cases) showed that the clause is needed (33 hidden carets without it, 19 with it) and where. T6 now has such a position (section 12) |
| **RL5-AC2's spacing** | The plan says positions 20 px apart. The test uses 8 px, over the 104 px in which the first field passes under the tabs, which is stricter where it matters |
| **RL5-AC5's tap** | Tapped 10 px below the tabs, not 5: nearer than about 7 px Chromium gives a tap to the tab, at `main` too |
| **Two trial runs before the failing-first run** | Kept in [failing-first/trials/](inspector-safety-evidence/failing-first/trials/). In the first, several tests failed for my own reasons (Escape on a phone also closes the inspector's sheet, as at `main`; T2 looked where the field was not). The second hung in S1, where I set up a second project in one page; I stopped it |

## 11. Passing, repeated, and the review's own walk

At the head, both A2UI versions, against the artifact of `677673b` ([passing/](inspector-safety-evidence/passing/)):

| What | Result |
|---|---|
| The new spec, all 53 tests | 53 and 53 passed; T6 at its final positions 3 and 3. Then the whole spec as committed, three more times in each version: 318 of 318 ([repeated/](inspector-safety-evidence/repeated/)) |
| S2: pressed twice, mouse and tap, 6 sizes, 100 and 1,000 ms, at the left, middle and right of Remove… | Nothing removed in 144 double presses. The second press met "Keep it" (confirmation closed) or nothing (still open). Each size had 2 to 7 places where the rows met |
| `composer-interaction-readiness.spec.ts`, **not a line changed** (RL5-AC4) | 53 and 53 passed: I4, the approval bar, #199's mouse and touch, recovery |
| **The review's own walk, unedited** (its Q1), at `main` → the head | Under the tabs by Shift+Tab, wholly and partly: 320 × 568 7,4 → 0; 360 × 800 7,3 → 0; 390 × 844 6,1 → 0; 768 × 1024 7,10 → 0; 800 × 360 22,10 → 0; 844 × 390 11,12 → 0; 1024 × 768 1,1 → 0; 1440 × 900 0,2 → 0. The counts at `main` are the review's exactly. Under the bar: 0 before and after. The same at 1.0 ([q1-summary.txt](inspector-safety-evidence/review-walk/q1-summary.txt)) |
| The review's Q2, `withdraw-confirm` and `restore-confirm` open, 6 sizes, 0.9.1 | At `main` 50 stops partly under the tabs in the walks and 15 from the wheel positions, at 360 × 800 and 844 × 390; at the head none. Q4 (layout changes in one page) as before |
| The review's Q5, from every wheel position, one Tab, 4 sizes, 0.9.1 | 26 of 2,198 not clear at `main`; **none** at the head |
| Caret of a text area dragged taller than the room ([caret-fine/summary.txt](inspector-safety-evidence/passing/caret-fine/summary.txt)) | Hidden in 137 of 2,400 cases at `main`, 19 at the head. All 19 are hidden at `main` too: IS-RL-5 |
| Structure's own Remove, outside the inspector, tried for completeness | Not affected, at seven sizes: its tool row is sticky, and the second press meets the tool or the panel's text |

## 12. Negative controls

Each is one change to the head's source, built, and run at both versions
([controls/](inspector-safety-evidence/controls/); [controls.py](inspector-safety-evidence/tools/controls.py)). **All nine
are caught, by the same tests at both versions.**

| Control | Taken away | Caught by |
|---|---|---|
| f1 | The confirmation's two columns (as at `main`) | S1 at 320 × 568 and 1440 × 900; S2 at 320 × 568, mouse and tap: removed |
| f2 | Remove… at the end of its row | S1 at 320 × 568, 360 × 640 and 1440 × 900; S2 at 320 × 568, mouse and tap: removed; and at 360 × 640 by tap only. There the two share 1.5 px: the mouse, 5 px in, misses it, and Chromium gives the tap to the near button. So a margin matters for touch, and the head's is 18 px |
| f3 | The last column's least width | S1 at 320 × 568 and 1440 × 900; S2 at 320 × 568, mouse and tap: removed |
| r1 | The step | T1 at all four sizes tried, T2, T3, T6 |
| r2 | Its independence from the bar | T1 at 1024 × 768 and 1440 × 900 |
| r3 | The keyboard-only rule | T4, mouse and tap |
| r4 | The step, with `scroll-padding-top` in its place | T5 (focus on a tab scrolls the panel), T4 |
| r5 | IS-D7 as first built: a tall control always moved | T6 at 844 × 390 and 800 × 360 |
| r6 | IS-D7's second half: a tall control moved only within the room | T6 at 390 × 844, at its final positions only (section 10) |

## 13. Regression, isolation, production

| What | Result |
|---|---|
| `pnpm test`; `pnpm -r typecheck` | Both exit 0 |
| Experimental suite, complete, 0.9.1 and 1.0 | 924 passed; 405 passed, 5 skipped (the same five as in the previous increment's regression). The recovery, journal, lock and authority specs are among them |
| Local-only, smoke, agent, agent with the experimental build | 69, 131, 90 and 10 passed |
| Performance | No threshold changed (strip 1.35; Overview 2.1; watch 1.40 to 1.70); their tests are in the suites above |
| **Default artifact** | **Unchanged**: no difference from `main`'s beyond the build id; clean of 138 markers |
| Experimental and local-only artifacts | 51 of 58 files byte-identical. The one application chunk that differs holds the workspace; the webpack runtime differs by content hashes and a renaming of two letters; the rest are per-build values ([isolation/](inspector-safety-evidence/isolation/)) |
| Deployment guards | Both pass |
| Manifests, from a clean extract | 61, 60 in full: this increment's own, and every earlier one as before (the 60th at the start was the inherited `a6-2-evidence/main-ci-failure` at 27 of 28, unchanged) ([identity/](inspector-safety-evidence/identity/)) |
| Production, GET only | 17:27 UTC: the same deployment `ab486c29`, version `c52fc021` at 100%, `HOSTED_AI` "off", `/api/models` `scripted` only, `/api/authority` 404, no D1 database, as at 14:27 ([production/](inspector-safety-evidence/production/)) |
| Exact-head CI | In the pull request's description: a commit that recorded it would move the head |

`compare-artifacts.py` exits 1 for the experimental and local-only artifacts: it reports the changed chunk and the runtime,
which `pair-chunks.py` and `webpack-runtime.py` then account for.

## 14. Acceptance criteria

| | Met | By |
|---|---|---|
| F5-AC1 | Yes | S1, 8 sizes, both kinds of state: at least 18.3 px apart |
| F5-AC2 | Yes | S2, mouse and tap |
| F5-AC3, AC4 | Yes | S3: mouse, tap, Enter, Space; "Keep it", Escape, Remove… again |
| F5-AC5 | Yes | S3 (overflow, target height, axe); the states and transitions specs unmodified |
| F5-AC6 | Yes | Section 9; f1, f2, f3 |
| RL5-AC1 | Yes | T1; the review's Q1 |
| RL5-AC2, AC3 | Yes | T2; T3; the review's Q2 and Q5 |
| RL5-AC4 | Yes | `composer-interaction-readiness.spec.ts` unmodified |
| RL5-AC5, AC6 | Yes | T4; T5 |
| RL5-AC7 | Yes | Section 9; r1, r2, r3 |
| RL5-AC8 (added) | Yes | T6, at the positions it names; IS-RL-5 is what it leaves |
| IS-AC1, AC2 | Yes | Section 13 |
| IS-AC3 | Yes, with CI in the pull request | Section 13 |
| IS-AC4 | Yes | Section 5 |

## 15. Retained, and for the owner

Section 6 stands, with one addition:

| | |
|---|---|
| **IS-RL-5** (new) | A text area dragged taller than the room: where the browser scrolls nothing when focus arrives, because the caret is already within the panel, a caret under the tabs stays there. 19 of 2,400 cases, all hidden at `main` too. It was not seen without dragging |

**A decision is asked for on IS-RL-1.** A repeated press on **Withdraw approval…** withdraws the approval at six sizes, by
the mechanism corrected here for a state's Remove…. It can be restored. The authorization names F-5 only, so nothing of it
was changed.

## 16. The stop

A draft pull request, at **independent acceptance**. Nothing was merged, deployed or activated. The reliability
checkpoint, A7 and A8 are not begun.

---

# Extension: IS-RL-1, Withdraw approval…

Sections 17 to 21 were written before any code or test of the extension.

## 17. Authorization and baseline

The owner authorized a narrow extension of pull request 200, at `5d15c3fcce41951bae7d9da4c8a8938e46bdb097`, to resolve
**IS-RL-1**: apply F-5's confirmation-placement principle to **Withdraw approval…**, so that a repeated press or tap at that
control's position does not withdraw. Deliberate withdrawal, cancellation, keyboard operation and the approval semantics
are preserved. IS-RL-5 is retained under A8 and its scope is not widened. A correction that needed a substantially
different architecture, or a change of approval semantics, would stop for a decision.

`main` is still `a7094c0`. The baseline of this extension is `5d15c3f`, whose application code is `677673b`'s; its exact-head
CI passed (run 51123193621). Evidence is in
[inspector-safety-withdrawal-evidence/](inspector-safety-withdrawal-evidence/); the increment's sealed evidence is not edited.

## 18. Reconciliation

**The source** (`library.tsx`, `ApprovalLifecycle`). Withdraw approval… is one button, at the panel's left. Pressing it puts
the confirmation **in its place**: a sticky bar whose action row starts at the same left edge with "Withdraw approval of vN",
then "Keep it approved", which takes focus. So the two share the whole width of the pressed button at every size, and the
panel or the page decides whether their rows meet. This is F-5's cause exactly, and one component serves the Sample's
Publish tab and a project's Checks tab.

**Measured again at this baseline** ([baseline/summary.txt](inspector-safety-withdrawal-evidence/baseline/summary.txt)): 146 px of
shared columns at all 13 sizes; the rows meet at 320 × 568, 375 × 548, 640 × 360, 844 × 390, 880 × 450,
1024 × 480 and 1280 × 480.

**Three neighbours have the same fault, found while measuring the routes to a confirmation.** None is the control the
authorization names, and none is changed here (section 21):

| Control | What a second press at its position does |
|---|---|
| **The version menu's "Withdraw approval of vN…"**, which opens this same confirmation in the inspector | On a phone held sideways (640 × 360, 844 × 390), pressed within the left 49 px of the item: **withdraws, 4 of 4** |
| **Restore approval…**, beside this control in the source | At 320 × 568, 360 × 640, 375 × 548, 640 × 360 and 844 × 390 the rows meet. Pressed twice at two of them: **runs the checks and restores the approval, 4 of 4** |
| **The Playground's "Withdraw approval of <name>…"** | Its confirmation takes its place in the row. Tried at 1440 × 900: **withdraws, 2 of 2** |

## 19. Decisions

| | Decision |
|---|---|
| **IW-D1** | **IS-D1, applied to this control.** Withdraw approval… stands at the end edge of its row. The confirmation's buttons become two columns: "Withdraw approval of vN" in the first; "Keep it approved" in a last column wider than Withdraw approval…, 8 px between. The panel and the page scroll vertically only, so the withdrawing button cannot meet the pressed place at any scroll position, window size or delay |
| **IW-D2** | Layout alone, as IS-D2: no timer, no press ignored, no script. Names, order in the document, focus on "Keep it approved", the listed consequences and what withdrawing records are unchanged |
| **IW-D3** | Scope in source: two class names and three CSS rules in `library.tsx`. The rules of F-5 and `sticky-clearance.ts` are not edited. No authority, host, journal, lock or recovery code is touched |
| **IW-D4** | `restore-confirm` keeps its layout: it is a different decision by the designer (granting, not withdrawing), and it is not named |
| **IW-D5** | The version menu's item is not reached by this principle: it stands in the toolbar, its columns are set by the name and the menu, and no place in the confirmation is outside both its columns and the tab's button at every size. A correction would be a different one, so it is not attempted |

## 20. Acceptance criteria

At both A2UI versions.

| | Criterion |
|---|---|
| **IW-AC1** | In the Sample at 320 × 568, 360 × 640, 375 × 548, 640 × 360, 844 × 390, 1024 × 480, 390 × 844 and 1440 × 900, and in a project at 320 × 568, 844 × 390 and 1440 × 900: with Withdraw approval… pressed at every place it can stand (12 px apart), the withdrawing button is at least 8 px to the side of the pressed box |
| **IW-AC2** | At 320 × 568, 375 × 548, 640 × 360, 844 × 390 and 1024 × 480, with the mouse and by emulated touch: where the rows meet, pressed twice at its left, middle and right, 100 ms and 1,000 ms apart, the approval stands, and the authority's record is unchanged. Each case has such a place |
| **IW-AC3** | Deliberate withdrawal is unchanged: aimed at, the button withdraws at once by mouse, tap, Enter and Space; one withdrawal is recorded, of the same form as before |
| **IW-AC4** | Cancelling is unchanged: focus opens on "Keep it approved"; it closes the confirmation and changes nothing; Shift+Tab from it reaches the withdrawing button. What Escape does is what it did |
| **IW-AC5** | The consequences are listed as before; no horizontal overflow; both buttons keep their target height; no axe finding with the confirmation open |
| **IW-AC6** | The approval specs (withdrawal, restoration, the version menu, the refinements, the Playground, authority) pass with no line changed; Restore approval… and its confirmation stand where they did |
| **IW-AC7** | IW-AC1 and AC2 fail at the baseline's artifact on those assertions. Each half of IW-D1 removed, in a rebuilt artifact, is caught |
| **IW-AC8** | F-5, IR-RL-5 and what was accepted before stay intact: the increment's 53 tests and `composer-interaction-readiness.spec.ts` pass with none of their lines changed |
| **IW-AC9** | Regression, thresholds, isolation, checksums, production (GET only) and exact-head CI as IS-AC1 to IS-AC3 |

## 21. Retained limitations

| | |
|---|---|
| **IS-RL-1** | To be resolved here for the control it names |
| **IS-RL-5** | Retained under A8, unchanged |
| **IS-RL-6** (new) | The version menu's "Withdraw approval of vN…": section 18, IW-D5. For the owner |
| **IS-RL-7** (new) | Restore approval…: section 18, IW-D4. For the owner |
| **IS-RL-8** (new) | The Playground's withdrawal: section 18. For the owner |
| Carried | IS-RL-2, IS-RL-3 and IS-RL-4 |

## 22. Failing first

The tests (W1 to W4) were added to `e2e/composer-inspector-safety.spec.ts`, after its last line and with no existing line
changed, and committed (`8343228`) before any source change. At `5d15c3f`'s artifact **21 of 28 failed at each version, each on
the assertion it was written for** ([failing-first/](inspector-safety-withdrawal-evidence/failing-first/)):

| Test | Before, both versions |
|---|---|
| **W1** (IW-AC1), 8 sizes in the Sample, 3 in a project | Fails at all 11: 146 px of shared columns |
| **W2** (IW-AC2), 5 sizes, mouse and tap | Fails at all 10: the first repeated press withdrew the approval |
| **W3** (IW-AC3 to AC5), **W4** (IW-AC6) | Pass: controls |

## 23. What was built

**The correction** (`a336c93`, `library.tsx` alone). Two class names and their CSS: Withdraw approval… stands at the end of its own
row, and the confirmation's buttons stand in two columns, whose last is at least 12 em (156 px) against the control's 146 px. At
all 13 sizes measured the withdrawing button is **18 px or more** to the side of where the control was pressed
([routes/summary.txt](inspector-safety-withdrawal-evidence/passing/routes/summary.txt)). No script changed, and nothing of the
approval's own code.

What a designer sees ([pictures](inspector-safety-withdrawal-evidence/passing/pictures/)): Withdraw approval… is at the right of the
panel; in the confirmation "Keep it approved" is at the right. In a narrow panel "Withdraw approval of v4" wraps to two lines.
Restore approval…, which appears once an approval is withdrawn, is still at the left.

**Departures:**

| | |
|---|---|
| **W2 was changed once, after the correction** | In the Sample at 320 × 568 and A2UI 0.9.1 the confirmation is now a little taller, and its button no longer comes to the pressed rows anywhere, so W2's own guard ("each case has such a place") failed there; nothing was withdrawn. The Sample at that size is now pressed at its nearest place without that guard, and **a project at 320 × 568, where the rows do still meet, is pressed as well**. W2 in this form was run before the correction too: 12 of 12 fail in each version |
| **Five rules, not three** | IW-D3 says three CSS rules; the confirmation needed two more, the counterparts of F-5's |
| **Escape** | With this confirmation open, Escape does not close it, now as before; on a phone it closes the inspector's sheet and the approval stands ([escape/](inspector-safety-withdrawal-evidence/passing/escape/)). It is unlike a state's Remove…, whose confirmation Escape closes. Not changed: IW-AC4 |
| **My own test errors before the recorded run** | Two trial runs, not kept: the standing's name in the Sample ("sample", and "device" at 1.0), and a project set-up that waited for a button that never came |

## 24. Negative controls

Each is one change to the head's source, built, and run at both versions
([controls/](inspector-safety-withdrawal-evidence/controls/)). **All three are caught, by the same tests at both versions.**

| Control | Taken away | Caught by |
|---|---|---|
| w1 | The confirmation's two columns | W1 at 320 × 568 and 1440 × 900, Sample and project (25 and 6 px shared); W2 at 320 × 568 (project) and 1024 × 480, mouse and tap: withdrawn |
| w2 | The control at the end of its row | W1 at the same sizes and 640 × 360; W2 at the same, mouse and tap: withdrawn |
| w3 | The last column's least width | W1 at the sizes of w1 (15 and 6 px shared); W2 at the same, mouse and tap: withdrawn |

## 25. Regression, isolation, production

| What | Result |
|---|---|
| `pnpm test`; `pnpm -r typecheck` | Both exit 0 |
| Experimental suite, complete, 0.9.1 and 1.0 | 954 passed; 435 passed, 5 skipped. Exactly the increment's 924 and 405 with the 30 new tests in each; the same five skips. The withdrawal, authority, refinement, version menu, Playground, recovery, journal and lock specs are among them, none of their lines changed |
| **F-5, IR-RL-5, #199** (IW-AC8) | In those runs: the increment's 53 tests and `composer-interaction-readiness.spec.ts`'s 53 pass in each version, not a line changed |
| **The independent review's own Q2, unedited** | Every control by Tab and Shift+Tab, and from every wheel position, with `withdraw-confirm` and `restore-confirm` open, 6 sizes, both versions: **all clear**, as before. `withdraw-confirm` is 9 px taller on a desktop and as tall as it was at the other four sizes ([review-walk/summary.txt](inspector-safety-withdrawal-evidence/review-walk/summary.txt)). The review's other parts were not run again: what they exercise is unchanged since the increment ran them |
| The whole spec, 83 tests, three more times in each version | 498 of 498 |
| Local-only, smoke, agent, agent with the experimental build | 69, 131, 90 and 10 passed |
| Performance | No threshold changed; their tests are in the suites above |
| **Default artifact** | **Unchanged**, against `5d15c3f`'s and against `main`'s: no difference beyond per-build values; clean of 138 markers |
| Experimental and local-only artifacts | 51 of 58 files byte-identical to `5d15c3f`'s. In the application chunk that differs, exactly three places differ: the two class names and the CSS ([pair-experimental.txt](inspector-safety-withdrawal-evidence/isolation/pair-experimental.txt)). The webpack runtime differs by content hashes and a renaming of two letters; the rest are per-build values |
| Deployment guards | Both pass |
| Manifests, from a clean extract | 62, 61 in full: this extension's own, and every earlier one as before, the inherited `a6-2-evidence/main-ci-failure` at 27 of 28 among them ([identity/](inspector-safety-withdrawal-evidence/identity/)) |
| Production, GET only | 19:57 and 21:10 UTC: the same deployment `ab486c29`, version `c52fc021` at 100%, `HOSTED_AI` "off", `/api/models` `scripted` only, `/api/authority` 404, no D1 database. This branch's pushes uploaded preview versions only |
| Exact-head CI | In the pull request's description: a commit that recorded it would move the head |

One run of the regression was stopped a few minutes in and started again, so that its logs are written outside the repository until
complete. Its unfinished output was not kept; nothing had failed in it when it was stopped.

## 26. Acceptance criteria

| | Met | By |
|---|---|---|
| IW-AC1 | Yes | W1, 11 cases in each version: at least 18 px apart |
| IW-AC2 | Yes, as W2 now stands (section 23) | W2, mouse and tap |
| IW-AC3 | Yes | W3: mouse, tap, Enter, Space; one withdrawal recorded, of the same form |
| IW-AC4 | Yes | W3; the Escape probe |
| IW-AC5 | Yes | W3 |
| IW-AC6 | Yes | The existing specs unmodified; W4; Restore approval… measured the same at all 13 sizes, by both routes |
| IW-AC7 | Yes | Sections 22 and 24 |
| IW-AC8 | Yes | Section 25 |
| IW-AC9 | Yes, with CI in the pull request | Section 25 |

## 27. Retained, and for the owner

**IS-RL-1 is resolved for the control it names**, Withdraw approval… in the inspector, in the Sample and in a project. Section 21
otherwise stands:

- **IS-RL-5** stays under A8, unchanged.
- **IS-RL-6, IS-RL-7 and IS-RL-8 ask for a decision.** Each is the same fault on another control, there before this increment, and
  none is changed or made worse here. IS-RL-7 matters most: it **grants** an approval on a second press, once the checks pass. It and
  IS-RL-8 look open to the same layout rule. IS-RL-6 is not (IW-D5), and still withdraws on a phone held sideways.

## 28. The stop

Pull request 200 stays a draft, at **independent acceptance**. Nothing was merged, deployed or activated, and no review was acted on.
The reliability checkpoint, A7 and A8 are not begun.

---

# Final extension: IS-RL-7, IS-RL-8 and IS-RL-6

Sections 1 to 28 stand as written.

## 29. Authorization and baseline

Exact-head CI at `6a3ac1084ffd6c21f86a2995732aeb3a5a6f0898` passed on its first attempt (run 51172879890; `test` and `protocol-p0`
succeeded, `production-hosted-ai-off` runs on `main` only): experimental 1,389 passed and 5 skipped, the 1,329 of `5d15c3f` and the 60 tests
added since; every other count as before. Production, GET only, at 22:44 UTC: unchanged.

The owner then authorized **one final bounded extension** of pull request 200:

1. the placement principle for **Restore approval…** (IS-RL-7) and **the Playground's withdrawal** (IS-RL-8), wherever appropriate;
2. **the version menu's withdrawal** (IS-RL-6), reconciled separately: a narrow correction, with no arbitrary delay and no change of
   approval semantics; if it needed substantial architectural change, a stop for a decision;
3. one bounded inventory of the remaining approval and destructive confirmations, reported, not implemented.

The baseline is `6a3ac10`, whose application code is `a336c93`'s. `main` is still `a7094c0`. Evidence is in
[inspector-safety-final-evidence/](inspector-safety-final-evidence/); the two sealed evidence directories are not edited.

## 30. Reconciliation

Every control that opens one of these confirmations, pressed at every place it can stand, at 13 sizes and both A2UI versions
([baseline/summary.txt](inspector-safety-final-evidence/baseline/summary.txt)). "Shares" means that the acting button then lies under part of
the pressed control.

| Control | Opens | Shares |
|---|---|---|
| Restore approval…, in the inspector | `restore-confirm`, in its place, at the same left edge | At 320 × 568, 360 × 640, 375 × 548, 640 × 360, 844 × 390 and 880 × 450 (and 390 × 664 at A2UI 1.0). The columns are shared at every size |
| **Restore approval…, on the canvas**, where a withdrawn version is refused | The same confirmation, in the sheet that covers the canvas | At 640 × 360. **New: section 21 did not name it** |
| Restore approval…, the toolbar's next step | The same | Never: at least 68 px above it at every size |
| **The version menu's "Withdraw approval of vN…"** | `withdraw-confirm`, in the sheet | At 640 × 360, 844 × 390 and 880 × 450 |
| **The version menu's "Restore approval of vN…"** | `restore-confirm`, in the sheet | On upright phones too: at most sizes from 320 × 568 to 390 × 664, and at 640 × 360, 844 × 390 (a project) and 880 × 450 |
| **The Playground's "Withdraw approval of <name>…"** | Its confirmation, in its place | **At every place, at every size where it could be pressed.** The control fills the row, so the withdrawing button is always wholly under it |

**Restore and the Playground's withdrawal are F-5's cause**: the confirmation takes the control's place. **The menu's items, and the
canvas's button, are not.** They stand elsewhere, in columns set by the composition's name, the menu and the page's scroll position, and
the sheet is drawn over them. An item is 250 px wide; on a 320 px screen no column beside it is wide enough for a button. So no one
fixed layout of the confirmation can clear every such press.

Considered for those, and not chosen: a delay or a press ignored (excluded; and a deliberate press must act at once); the item leading only
to the inspector's own control (one press more for every withdrawal, and it breaks accepted behaviour); the menu moved to the window's
edge, or its items narrowed (it leaves its button, or its labels wrap, for every use of the menu); a dialog in place of the
confirmation (another architecture).

## 31. Decisions

| | Decision |
|---|---|
| **IX-D1** | **IS-RL-7, in the inspector: IW-D1 as it is.** Restore approval… stands at the end of its row; "Run checks and restore vN" is in the first column; Cancel is in a last column wider than Restore approval… |
| **IX-D2** | **IS-RL-8: the same principle, in halves.** The control keeps the row's first half, its name wrapping if it must; Cancel is in that half; the withdrawing button is in the second. A composition's name has no fixed width, so a half is what holds for every name. The order in the document (Cancel, then withdraw) does not change |
| **IX-D3** | **IS-RL-6, and Restore approval… on the canvas: the confirmation is placed clear of where the pointer pressed.** The control pressed passes its box to the confirmation it opens. If the acting button's columns are clear of that box, nothing is done. If not, the two buttons change sides, and if that clears the columns it stays so: no scrolling can then bring them together. Only where neither does (an upright phone), and the acting button would stand in the pressed rows, is the row of buttons moved within the confirmation, up or down, by the least that leaves 8 px |
| **IX-D4** | That is settled over the page's first frames after opening, while the browser and `sticky-clearance.ts` bring the focused button into view, and then never again. No press is ignored and nothing waits: the buttons act from the first frame |
| **IX-D5** | A keyboard's or an assistive technology's press gives no box, and changes nothing. The order in the document, the names, focus on the safe button, the consequences, and what is recorded do not change for anyone |
| **IX-D6** | Scope in source: `library.tsx`, `playground.tsx`, `version-menu.tsx` (the item passes itself), and one small module. F-5's rules, IW-D1's rules and `sticky-clearance.ts` are not edited. No authority, host, journal, lock or recovery code is touched |

## 32. Acceptance criteria

At both A2UI versions; at 13 sizes for the probes, and the sizes named in the tests.

| | Criterion |
|---|---|
| **IX-AC1** (IS-RL-7) | Restore approval… in the inspector, pressed at every place it can stand, in the Sample and in a project: the restoring button is at least 8 px to the side. Pressed twice for real where the rows meet, mouse and tap, 100 ms and 1,000 ms apart: nothing is restored, and no check is run |
| **IX-AC2** (IS-RL-8) | The Playground's withdrawal, at every place, from 320 px to a desktop: at least 6 px to the side (that row's own gap). Pressed twice, mouse and tap: nothing is withdrawn |
| **IX-AC3** (IS-RL-6) | The version menu's withdrawal and restoration, in the Sample and in a project with one version, from several scroll positions of the page: the acting button is at least 8 px away, sideways or vertically. Pressed twice, mouse and tap: nothing is withdrawn or restored |
| **IX-AC4** | The same for Restore approval… on the canvas. The toolbar's stays clear |
| **IX-AC5** | Deliberate use is unchanged: aimed at, each acting button acts at once, by mouse, tap, Enter and Space, and records what it did before; the restoration still runs the checks |
| **IX-AC6** | Cancelling is unchanged: focus opens on the safe button where it did; it closes the confirmation and records nothing. Opened by keyboard, the buttons stand as they do with no pointer |
| **IX-AC7** | The consequences as before; no horizontal overflow; targets keep their height; no axe finding |
| **IX-AC8** | IX-AC1 to AC4 fail at the baseline's artifact on those assertions. Each part of IX-D1 to D3 removed, in a rebuilt artifact, is caught |
| **IX-AC9** | What was accepted stays: F-5, IR-RL-5, IS-RL-1 and `composer-interaction-readiness.spec.ts` pass with none of their lines changed, except W4, which held Restore approval… where it stood because IS-RL-1's authorization did not name it. This one does; W4 is replaced by IX-AC1 |
| **IX-AC10** | Regression, thresholds, isolation, checksums, production (GET only) and exact-head CI as IS-AC1 to IS-AC3 |

Retained: IS-RL-2 to IS-RL-5 as they are, IS-RL-5 under A8; all of A8's items and every deferred obligation of A6-DECISIONS section 26.

## 33. Failing first

The tests were added to `e2e/composer-inspector-safety.spec.ts` and committed (`3b45afc`) before the correction: 64 in each version.
W4 was taken out in the same commit (IX-AC9). At `6a3ac10`'s artifact **52 of 64 failed at 0.9.1 and 48 at 1.0, each on the assertion it
was written for** ([failing-first/](inspector-safety-final-evidence/failing-first/)):

| Test | Before |
|---|---|
| **X1** (IX-AC1), 8 sizes in the Sample, 2 in a project | Fails at all 10: columns shared |
| **X2** (IX-AC1), 4 sizes, mouse and tap | Fails at all 8: the approval was restored |
| **P1** (IX-AC2), 6 sizes; **P2**, mouse at 3, tap at 2 | All 11 fail: the withdrawing button is under the control everywhere, and the approval was withdrawn |
| **M1** (IX-AC3), 11 cases | 10 fail at 0.9.1; 8 at 1.0. 1440 × 900 passes in both, the two being far apart |
| **M2** (IX-AC3), 6 cases, mouse and tap | All 12 fail at 0.9.1: withdrawn, or restored. At 1.0, 10 |
| **C1** (IX-AC4) | Fails |
| **X3, P3, M3** (IX-AC5 to AC7), 11 | Pass: controls |

The four that pass only at 1.0 are the menu's restoration in the Sample at 320 × 568 (M1, and M2 by mouse and tap) and 375 × 548 (M1). The Sample's
text is laid out differently there, and the two were already 20 and 31 px apart. All three findings fail first in both versions.

**CI reproduced it independently.** Its run at `3b45afc` (51191939687), the tests with no correction, failed on exactly these 100 tests, 52 and 48, and on no
other; 1,413 passed. That red run in the pull request's history is this evidence, not a fault in a later head.

A first form of the double press was run before that commit and corrected by it: it pressed at three points and missed the acting button at
two sizes (P2 at 844 × 390 and 1440 × 900 passed when they should not), and at 320 × 568 it chose a place where part of the
Playground's control was off the screen. It now presses at 5 points across the middle and 3 more near each edge.

## 34. What was built

**The correction** (`55e6d8c`).

| | |
|---|---|
| **Restore approval…, in the inspector** | IX-D1: the two class names IS-RL-1 introduced, and one CSS rule. At all 13 sizes the restoring button is 29 px or more to the side |
| **The Playground's withdrawal** | IX-D2: a row of two halves. 6 px or more to the side at every size |
| **The version menu's items; Restore approval… on the canvas** | IX-D3 to IX-D5: `confirm-place.ts`, about 60 lines and with its own unit tests. 8 px or more away from the menu's item, 11 px or more from the canvas's button |

[passing/routes/summary.txt](inspector-safety-final-evidence/passing/routes/summary.txt) has every route at every size, measured as the baseline was: **no place
is shared on any of them.** No line of the approval's own code changed.

What a designer sees ([pictures](inspector-safety-final-evidence/passing/pictures/)): Restore approval… is at the right of the panel, as Withdraw
approval… is. In the Playground, "Withdraw approval of Hotel search v2…" keeps to the left half and may wrap; its confirmation has Cancel
at the left and the withdrawing button from the middle. **Opened from the version menu, the confirmation can look different from
the one opened in the inspector**: on a phone held sideways its two buttons may have changed over, and on an upright phone there may be
up to about 100 px of space above or below them.

**Departures:**

| | |
|---|---|
| **IX-D3's least space, or the whole** | Where the row is sticky or the sheet is short, the least space can be used up by the sheet's own movement. The whole height of both boxes and their gaps is then tried. The decision named the least only |
| **IX-D6, the CSS** | It said IW-D1's rules are not edited. Three rules were added beside them for the changed-over order; none was changed, but the comment above them was |
| **P1's overflow check was changed after the correction** | P1 failed at 320 × 568 on the page's own width: **the Playground's toolbar is 6 px too wide there, and was before this** ([overflow.jsonl](inspector-safety-final-evidence/passing/overflow.jsonl): 326 px in both artifacts). It now checks the section that was changed. Recorded as IS-RL-9 |
| **Confirmation focus in the Playground** | Opening it does not move focus to Cancel, now as before. Not named, not changed |

**Limit.** The menu's item is 250 px wide. On an upright phone (320 to 390 px), and for the restoration in a project at 640 × 360, no
column beside it is free, so there the acting button is kept clear **above or below**, not to the side. If the page is scrolled between
the two presses it can come under the pointer. At every other size, and for every other control here, the two never share a column and
scrolling cannot bring them together.

## 35. Negative controls

Each is one change to the head's source, built, and run at both versions
([controls/summary.txt](inspector-safety-final-evidence/controls/summary.txt)). **All nine are caught at both versions; one of them only after the tests
were made stronger.**

| Control | Taken away | Caught by |
|---|---|---|
| x1 | Restore approval… at the end of its row | X1 and X2 at every size: restored |
| x2 | The confirmation's two columns | X1 at 320 × 568, 1024 × 480 and 1440 × 900; X2 at 320 × 568 |
| p1 | The Playground confirmation's halves | P1 and P2 at every size: withdrawn |
| p2 | The Playground's control in its half | P1 at every size; P2 at two |
| m1 | The menu says where it was pressed | M1 and M2, the same cases that failed before the correction |
| m2 | The canvas says where it was pressed | C1 |
| **m3** | The two buttons may change ends | **Not caught at first: all 24 tests passed in both versions.** The row then moves up or down instead, and a double press is still safe, but a scroll between the two presses can undo it. That is what IX-D3 chose the side for, and no test held it. M1 now also requires the side at the three landscape sizes (`9d269c5`); it passes at the head and fails with this control, 4 of 4 in each version |
| m4 | Space added over or under the row | M1 on upright phones; M2: restored |
| m5 | Placed again while the page settles | M1 and M2, as m4 |

That was a gap in the tests, not in the correction: the routes of section 34 had already measured the side at those sizes. No source changed.

## 36. The inventory

One bounded pass over the application's source for every control that opens an approval or a destructive confirmation, other than those
corrected here. Each was pressed for real at the places it can stand, at 320 × 568, 390 × 844, 640 × 360, 844 × 390 and 1440 × 900 (connected
dialogs: the last two and 390 × 844), and pressed twice, 100 ms apart, where it and the acting button share a place
([inventory/summary.txt](inspector-safety-final-evidence/inventory/summary.txt)). **All of it was there before this increment. Nothing below was changed.**

| | Control | A second press |
|---|---|---|
| **IS-RL-10** | **Remove, on the default build's Projects page.** "Really remove?" takes its place at the same left edge | **Removes the project at every place and every size, a desktop's among them.** Nothing else in the inventory does so on a desktop. This is the build production serves, and the project cannot be recovered |
| **IS-RL-11** | **Approve on this device…, in the inspector's Checks tab.** Opens a centred dialog | **Grants the approval** at 320 × 568, 390 × 844 and 640 × 360, at 3 or 4 of the 11 to 26 places. The toolbar's never meets its dialog |
| **IS-RL-12** | Dialogs that remove or discard: **Remove what was copied** (an unfinished restore); **Remove…**, a project, from its card's menu; **Discard draft vN…**, from the version menu | Remove what was copied: removed at every size but 1440 × 900. A project: removed on upright phones. A draft: discarded at 640 × 360 |
| **IS-RL-13** | Build's inspector: **Remove step…**; **Remove…**, a kept screen | A step: removed at every size but 1440 × 900. A screen: removed at 320 × 568 |
| **IS-RL-14** | The connected dialogs, in the local-only artifact: **Approve for A2UI…**, **Stop publishing…**, **Publish to an agent group…** | Acted at 390 × 844; Publish at 844 × 390 too. The connected **Withdraw approval…** is safe: its button is disabled until a reason is chosen |
| **IS-RL-9** | Not a confirmation, found on the way: the Playground's toolbar is 6 px wider than a 320 px screen (section 34) | - |

**Clear at every place measured:** Remove, a data field; Remove, an element of the structure; the toolbar's Approve on this device….

**Read, not measured:** leaving Build with drafts not kept ("Leave without it") opens 6 px below the bar that holds the link, so they do not meet.
"Remove from list", for an unfinished restore, uses the same dialog as "Remove what was copied" (IS-RL-12). "Promote to a draft" approves and removes nothing.
Several controls act at once with no confirmation (a draft screen's Discard, an outline's Discard, a journey's delete in the default build, an example's
Remove); a second press cannot confirm what is not asked, so they are outside this inventory.

**Bounds.** The version menu's Discard draft was pressed with the page as it opens, not at every scroll position, so it may meet its button at more
sizes than 640 × 360. A2UI 1.0 was measured at two sizes; the results were the same. "Never meets" means at these five sizes.

The corrections would not all be this one: IS-RL-10 and IS-RL-13 are F-5's shape, a confirmation in its control's place. IS-RL-11,
IS-RL-12 and IS-RL-14 are dialogs centred in the window, closer to IS-RL-6.

## 37. Regression, isolation, production

At the correction (`55e6d8c`) with M1 as strengthened (`9d269c5`). The repeats have `closeSheet` as corrected in `ef61734` too
(section 37.1).

| What | Result |
|---|---|
| `pnpm test`; `pnpm -r typecheck` | Both exit 0; `confirm-place.ts` has three unit tests |
| Experimental suite, complete, 0.9.1 and 1.0 | 1,016 passed; 497 passed, 5 skipped. Exactly `6a3ac10`'s 954 and 435, less W4's two and with the 64 new tests, in each; the same five skips |
| **F-5, IR-RL-5, IS-RL-1, #199** (IX-AC9) | In those runs, none of their lines changed but W4's |
| **The independent review's own Q2, unedited** | `withdraw-confirm` and `restore-confirm` open, 6 sizes, both versions: **all clear**, by Tab, Shift+Tab and from every wheel position. `restore-confirm` is 9 px taller on a desktop ([review-walk/summary.txt](inspector-safety-final-evidence/review-walk/summary.txt)). The spec was run from a copy outside the repository |
| The whole spec, 145 tests, three more times in each version | 868 of 870. At 0.9.1, 435 of 435; at 1.0, 433, and two that failed in their set-up (section 37.1). M3, twenty more times in each: 120 of 120 |
| Local-only, smoke, agent, agent with the experimental build | 69, 131, 90 and 10 passed |
| Performance | No threshold changed; their tests are in the suites above |
| **Default artifact** | **Unchanged**, against `6a3ac10`'s and against `main`'s: no difference beyond per-build values; clean of 138 markers |
| Experimental and local-only artifacts | One application chunk differs, by the correction alone ([pair-experimental.txt](inspector-safety-final-evidence/isolation/pair-experimental.txt)). The new module renumbered that chunk, which the runtime and the chunks that load it repeat; with the renumbering given to the tools, both exit 0. `compare-artifacts.py`, which does not know of it, exits 1 |
| Deployment guards | Both pass |
| Manifests, from a clean extract | 63, 62 in full; the inherited `a6-2-evidence/main-ci-failure` 27 of 28, as before ([identity/](inspector-safety-final-evidence/identity/)) |
| Production, GET only | Read at 23:07 UTC on 22 December and 01:16 UTC on 23 December: the same deployment `ab486c29`, version `c52fc021` at 100%; `/api/models` is scripted only, `/api/authority` 404, no D1 database |
| Exact-head CI | In the pull request's description: a commit that recorded it would move the head |

### 37.1 Two test faults found while verifying

**CI failed at four of this extension's intermediate heads**, one test each and 1,512 passed: M3 at 360 × 640 at `e994782`, `a54e8d6` and `9d269c5`, and C1 at
640 × 360 at `41964a8`. `55e6d8c`, with the same application code, had passed. **The fault was in the new tests' own helper, `closeSheet`**, not in the
application. Closing the sheet gives focus back to its button in a zero timer (`closeDrawer`, as before this work). A test that went on at once could have its key
taken by that button (M3), or the page scrolled 39 px between measuring a button and clicking there (C1). Moving that timer in small steps reproduces both:
2 of 42 and 1 of 42 without a wait, 0 of 42 and 0 of 42 with one ([passing/race/](inspector-safety-final-evidence/passing/race/)). `ef61734` makes `closeSheet` wait for that focus.
No assertion was loosened and nothing is retried or skipped.

**In the three repeats, two tests at 1.0 failed in their set-up** (P2 at 320 × 568, P3 at 844 × 390), before any press this work is about. In both, the
page had none of the 1.0 approvals that the shared fixture (`e2e/a2ui-version.ts`, not changed here) gives each test. **The likely cause is in Playwright 1.61.1**: when it
restores saved storage it waits for the write request and not for the transaction, then closes the page. The same steps with the commit held back lose
the record in 16 of 16 tries, and in 0 of 24 when the transaction is waited for. The loss itself was not caught in the act: the unmodified restore lost nothing in 776
tries, and the six tests passed 30 times each with diagnostics ([passing/storage-state/](inspector-safety-final-evidence/passing/storage-state/)). It can
affect any 1.0 test, rarely, and is recorded as **IS-RL-15**.

## 38. Acceptance criteria

| | Met | By |
|---|---|---|
| IX-AC1 | Yes | X1, X2; the routes: 29 px or more |
| IX-AC2 | Yes | P1, P2; the routes: 6 px or more |
| IX-AC3 | Yes | M1, M2; the routes: 8 px or more. With section 34's limit |
| IX-AC4 | Yes | C1; the routes, which have the toolbar's too |
| IX-AC5 | Yes | X3, P3, M3: mouse, tap, Enter, Space |
| IX-AC6 | Yes | X3, P3, M3 |
| IX-AC7 | Yes, for what was changed | X3, P3, M3; P1 on its own section, the page being 6 px too wide at 320 px as before (IS-RL-9) |
| IX-AC8 | Yes | Sections 33 and 35 |
| IX-AC9 | Yes | Section 37; the review's walk |
| IX-AC10 | Yes, with CI in the pull request | Section 37 |

## 39. Retained, and for the owner

**IS-RL-7 and IS-RL-8 are resolved. IS-RL-6 is resolved for a repeated press at the same place**; section 34's limit, a scroll between the
two presses where no column is free, remains.

- **IS-RL-5** stays under A8, unchanged, as do IS-RL-2 to IS-RL-4, all of A8's items, and the deferred obligations of A6-DECISIONS section 26.
- **IS-RL-15**, in the test tooling (section 37.1): the shared fixture could check that the approvals arrived before a test begins. Every 1.0 suite uses it, so
  it is not changed here.
- **IS-RL-9 to IS-RL-14 are new, and ask for a decision** (section 36). None is made worse here. **IS-RL-10 matters most**: it is in the build production
  serves, happens at every size, and loses a project. **IS-RL-11** comes next: it grants an approval.

## 40. The stop

Pull request 200 stays a draft, at **independent acceptance**. Nothing was merged, deployed or activated, and no review was acted on.
The reliability checkpoint, A7 and A8 are not begun.

## 41. The independent review, and what it leads to

The independent review of `8124f74` ([../inspector-safety-review/](../inspector-safety-review/), preserved unedited from `5b393a0`) accepts F-5, IR-RL-5, IS-RL-1
and IS-RL-7, and the test synchronization at `ef61734`. It asks for two revisions, which the owner authorized and nothing else (A6-DECISIONS, section 30):
**IS-TR-1**, the correction of F-6; and **IS-TR-2**, this record corrected by addition (section 48). Sections 41 to 44 were written
before any application code of the revision. Evidence is in [inspector-safety-revisions-evidence/](inspector-safety-revisions-evidence/); the three
sealed evidence directories are not edited.

## 42. F-6, reconciled

**The finding is right.** The acting button stood 6 px from the Playground's control and 8 px from the menu's item. A browser moves a tap that lands on
nothing pressable to a control near it. My tests pressed no nearer than 4 or 5 px to an edge, so they could not see it.

**How far a tap is moved** ([reach/](inspector-safety-revisions-evidence/reach/)), on a page with one button and none of this application: in this Chromium, 12 px with
Playwright's own contact and 15 px with any contact of 16 px radius or more, the widest tried 48 px. It is the same in each direction, and both at once: the
reach is a square, not a circle. So what matters is the distance along one axis. It explains the review's one landing 19.2 px away.

**It is wider than F-6 says.** The first tap is moved too. A tap a few pixels **outside** the control, on the acting button's side, presses the control; the
same tap again is then that much nearer the acting button. At `8124f74`, with Playwright's own tap, twice, 3 px outside the edge:

| Control | Inside the edge (F-6) | 3 px outside it |
|---|---|---|
| The Playground's withdrawal, 320 × 568 and 1024 × 768 | Withdrawn | **Withdrawn** |
| The menu's withdrawal, a project, 640 × 360 | Not with this tap (the review: with a 16 px contact) | **Withdrawn** |

So 18 px, which held in the review's trials inside the edge, is not enough by itself. For one repeated tap to be unable to reach both,
the two must be more than **twice** the reach apart on one axis: more than 32 px.

## 43. Decisions

| | Decision |
|---|---|
| **TR-D1** | **The distance is more than twice the furthest a tap is moved: 36 px**, twice Chromium's 16 px limit and a little more. It replaces IX-D2's 6 px and IX-D3's 8 px |
| **TR-D2** | **The Playground: the two halves stay, 36 px apart.** Nothing else about them changes |
| **TR-D3** | **The menu's items, and Restore approval… on the canvas: `confirm-place.ts` keeps 36 px, by the same steps.** One is refined: where neither order of the buttons is 36 px clear to the side, the order in which the two share no column is kept if there is one, and the row is then moved up or down for the distance. So what could not be scrolled together before still cannot be |
| **TR-D4** | No delay, no press ignored, nothing for a keyboard's press. Not edited: `withdraw`, `restore` and their handlers, `sticky-clearance.ts`, F-5's and IW-D1's rules, the tests' `closeSheet` |

Considered and not chosen: filling the pressed control's place with the safe button, so that a tap there cancels (it does not cover a tap from outside, and the button
would change its size with the composition's name); a guard that ignores a tap near the last one (an ignored press, excluded).

## 44. Acceptance criteria

At both A2UI versions, in the Sample and in a project, with Playwright's own tap and with a contact of 16 px radius, 500 ms apart.

| | Criterion |
|---|---|
| **TR1-AC1** | Tapped twice at one place at the edge that faces the acting button, 1, 3 and 6 px inside it, and at both its ends: the Playground's withdrawal, the menu's withdrawal and restoration, and Restore approval… on the canvas do nothing |
| **TR1-AC2** | The same from outside that edge, 3 to 12 px, wherever the first tap opens the confirmation |
| **TR1-AC3** | Wherever each is pressed, the acting button comes to rest more than 32 px away, to the side or above or below |
| **TR1-AC4** | TR1-AC1 to AC3 fail at `8124f74`'s artifact on those assertions. Each part of TR-D1 to D3, removed in a rebuilt artifact, is caught |
| **TR1-AC5** | Kept: deliberate confirmation, cancelling, the keyboard, the mouse, what is recorded, and "no shared column" on a phone held sideways. The tests of the review's head pass with none of their lines changed |
| **TR1-AC6** | The review's own probes, unedited, at the new head: its taps at the edge, its map, its scroll between the presses and its moment after the press, each beside its reading at `8124f74` |
| **TR2-AC1** | Each of IS-TR-2's items corrected by addition; nothing already written is changed or removed |
| **TR-AC2** | Regression, thresholds, isolation, checksums, production (GET only) and exact-head CI |

## 45. What was built

**Failing first.** E1 to E5, 37 at each version, are new in `e2e/composer-inspector-safety.spec.ts` (`ef1f61c`, before the correction; E3 was strengthened later, below). At
the reviewed head's artifact **31 fail at each version**, on the assertion each was written for ([failing-first/summary.txt](inspector-safety-revisions-evidence/failing-first/summary.txt)):
every tap at or just outside the Playground control's edge withdrew; the menu's items restored or withdrew. **E5 found one more: Restore approval… on
the canvas at 320 × 568**, 11.8 px away, restored by a 16 px contact 3 px inside its corner. The review's probe, which presses the one nearest point, had measured
that button only at sizes where it stands further off. What passes there are the places already far enough apart: controls.

**The correction**, layout only (`0a3bd60`, `7eb401c`, `41b3a5f`):

| | |
|---|---|
| **The Playground's withdrawal** | TR-D2: the two halves 36 px apart. The control's own words wrap a little sooner on a phone |
| **The menu's items, and Restore approval… on the canvas** | TR-D3: 36 px. Never less than 36.0 px at any place measured |

**It took three forms, and the tests did not see what was wrong with the first two:**

| Form | What was wrong | Found by |
|---|---|---|
| `0a3bd60` | It kept the 36 px by adding space, and in four cases that put **both buttons below the window**: the menu's withdrawal in a project at 640 × 360, and the canvas's button at 280, 320 and 375 px wide. No repeated tap acted, so all 179 tests passed; a person had to scroll before confirming or cancelling. `8124f74` had none of the four | The pictures |
| `7eb401c` | It asked whether both buttons are in view only when it moved them, not where they already stood clear. On screens 280 to 300 px wide the canvas's button could rest with its foot below the window: at 11 of 251 places here (18 at `8124f74`) | **CI, red at `7eb401c` and `94f7b9c`**: E3 at 280 × 653, at both versions, one place. Its text wraps differently from this machine's, where the test passed |
| **`41b3a5f`** | It asks it of every placement, and that the question stays below the tabs where it fits | A sweep of window sizes and text widths, below |

Those are two unintended CI failures of this revision, one cause, 2 failed and 1,581 passed in each. They are not among section 48's five. The first two forms are negative controls t15 and t16; E3 now has
the sizes that show each fault, and asks that both buttons are in view and that the question is not under the tabs.

**The sweep** ([sweep/](inspector-safety-revisions-evidence/passing/sweep/)): every route of the menu's items and the canvas's button, pressed at window sizes from 280 × 500 to 400 × 820 and from 560 × 320 to 860 × 420,
at each page scroll in steps of 40 px, and again with the letters set a little wider and a little closer. The same at the reviewed head for the first two sets:

| | Places, each version | 32 px or less from the pressed box | Least | A button not wholly in view |
|---|---|---|---|---|
| **Here**: phones, sideways, wider and closer text | 940 | **0** | **36.0 px** | **0** |
| `8124f74`: phones, sideways | 495 | 130 (129 at 1.0) | 8 px | 8 |

**Departures from TR-D3**, all in `confirm-place.ts`:

| | |
|---|---|
| **The acting button may be made narrower** | Where neither order is 36 px clear to the side, the acting button is narrowed until it is, its words on two or three lines, if that leaves it 96 px. A column beside the item is then free where it was not: in a project at 640 × 360, and for the canvas's button from 320 px |
| **Moved only to where both buttons are in view, and the question where it fits** | Else the panel is scrolled, once the page has settled: the question back to 8 px below the tabs, or the buttons raised. Where the question is taller than the room, both buttons, with as much of it as they leave |

So the section 34 limit no longer includes 640 × 360, and **on a phone held sideways, a wide screen, and the canvas from 320 px, the acting button is to the side**, as it was
or better. A menu's confirmation on an upright phone may have space above its buttons ([pictures](inspector-safety-revisions-evidence/passing/pictures/)).

**What is not as good as before.** Where the canvas's confirmation is taller than the room it has, its question can now be partly under the tabs, because
both buttons are shown first: at 6 of 354 places on phones, all 280 or 300 px wide and 500 to 580 px tall, that had it in full at `8124f74`, five of them
with the acting button 11.8 px from the press. (Wider text brings it to 320 px once.) For the menu's items, and on a phone held sideways, it is as it was. In a wide, short window (900 px or more by 355 to 400), where the page scrolls and not the panel, the canvas's
button can still rest up to 9 px below the window, 400 px and more to the side: exactly as at `8124f74`, and not changed.

## 46. Negative controls

Each is one change to the head's source, built, and run at both versions with the edge tests and the tests of the reviewed head that bear on it
([controls/summary.txt](inspector-safety-revisions-evidence/controls/summary.txt)). **Seventeen: fourteen are caught by the tests, at both
versions; one (t8) only by the review's timing probe; two (t5, t14) by nothing.**

| Control | Taken away | Caught by |
|---|---|---|
| t1, t2 | The distance: the reviewed head's 6 px and 8 px | E1, E2; E3, E4 and E5: withdrawn and restored again |
| **t3, t4** | **18 px**, the distance that held in the review's trials | E1, E2; E3, E4 and E5: one repeated tap from just outside the control still withdraws and restores. So twice the reach is needed, not once |
| t5 | The buttons may change ends, in two of the steps | **Not caught, and nothing is lost**: the order chosen after them still changes them. The control was too weak; t5b replaces it |
| t5b | The buttons may change ends, in any step | E3 at nine sizes, M1 at three: over the item or the canvas's button, or not to the side |
| t6 | The acting button made narrower | E3, a project at 640 × 360: not to the side |
| t7 | The order that shares no column kept | E3, the canvas at 280 and 300 px wide |
| **t8** | Space added over or under | **By no test of the spec**: at rest nothing is lost at any of 354 places. Caught by the review's own probe of the moment after the press (section 47): the acting button is under the item for 30 ms and not 14, and that probe's second **tap** then confirms, 8 to 10 times in 36, where with the space it never does |
| t9 | The panel scrolled to raise the buttons | E3, the canvas at 280 and 300 px wide: out of view |
| t10 | The questions whether the buttons, and the question, are in view | E3: the same, and a project's question under the tabs at 360 × 640 |
| t11 | Placed again while the page settles | E3 at nine sizes; E4: restored |
| t12 | The panel scrolled by what it does not show | E3, the canvas at 320 × 568: out of view |
| t13 | Whether the question is below the tabs | E3, a project at 360 × 640 |
| **t14** | Scrolled only once the page has settled | **Not caught, by the tests, the sweep or the timing probe.** 118 of 354 places rest a little differently, none of them closer, out of view or under the tabs. So nothing measured here depends on this condition. It is kept as built; taking it out would be a simplification, not a correction |
| **t15, t16** | **This correction's own first two forms** (section 45) | E3 at seven and at three places |

In t5b, t6 and t11, E4 also fails at one or two other sizes for a reason that is **not counted**: the nearest edge of the item is then its upper one, and a tap just
above it presses "Create draft", the item over it; the test then finds no item to press.

## 47. The review's own probes at the correction, and the limits

Run unedited, from a copy outside the repository ([review-probes/](inspector-safety-revisions-evidence/review-probes/)); beside each, the review's reading at `8124f74`.

| Probe | At `8124f74` | Here |
|---|---|---|
| **Taps at the edge** (its F-6): 18 cases, 9 distances from the edge, both contacts, both versions | On the acting button in the Playground, for restorations on upright phones, and in a project at 640 × 360 | **On it at 0 of 9, in every case.** Playwright's own tap, twice, for real: nothing acted, 18 of 18 in each version |
| **Its map**: one press at every place, 21 points of the pressed box watched. 0.9.1: 25 sizes, 692 places; 1.0: 10 sizes, 512 | At rest 6 px (the Playground) and 8 px (the menu) at the least. Under the item in passing at 39 places, and 9 | **At rest 36 px at the least.** In passing at the same 39 and 9: F-7, below |
| **Repeated for real**, at 0, 60, 150 and 1,000 ms, five times at 90 ms and four at 250 ms | By mouse never, at 320 × 568 and 844 × 390; by tap never, two cases not completed | By mouse never. **By tap only with no time at all between the two: F-7, below. At 60 ms or more: never** |
| **The keyboard**; the acting button aimed at | Passes; one aimed tap missed | The keyboard passes, all of it. Aimed "as soon as it is shown", by tap, it often misses, **on both builds alike** (25 of 48 at `8124f74`, 26 of 48 here): the probe taps a place read while the panel settles, as the review said of its one |
| **A scroll between the two presses**: 30 cases in each version | Restorations: 12 to 92 px where space was added, 33 to 248 px otherwise; withdrawals 69 to 343 px. Acted 16 of 16 | **Restorations: 39 to 155 px where space was added, 50 to 248 px otherwise; withdrawals 69 to 343 px. Still acted, 16 of 16** |
| The same by the page's own scroll, or a window 40 or 56 px shorter | Never; 2 of 21 points in one case | Never; **none** |
| **The moment after the press** (its F-7) | Measured again here: under the item 12 to 30 ms after the click, at 14 to 16 ms a time. A mouse press released at once landed on the acting button in 11 or 12 of 36 trials a case, and acted. Held 40 or 80 ms, or by this probe's tap: never | **The same**: 12 to 31 ms, 14 to 17 ms a time; 9 to 12 of 36, and acted; held, or by this probe's tap: never. At 1.0 at 360 × 640: never, on either build |

**Limits that remain.**

- **A scroll between the two presses.** On an upright phone (280 to 390 px wide), after opening the confirmation from the version menu: scrolled down 39 px or
  more, and pressed again at the same place, the acting button can be there, and it acts. The least was 12 px. On a phone held sideways, in a wide window,
  and for the canvas's button at every size, no scroll does it: 14 of the 30 cases. Section 34 names 640 × 360 as well; that no longer holds.
- **The moment after the press.** **Not closed by this revision, and no worse.** The review thought it might be, if the row were placed before it is first painted. It is placed then, and the page still moves under it
  while the panel opens. What it takes is a second mouse press within about 30 ms of the first, released in no time. **With the processor slowed four times** the review sent
  such presses and none acted; sent again here, two runs of each build, **4 of 21 acted at `8124f74` and 4 of 21 here**, within about 55 ms, by a mouse press
  released at once only.
  **A tap can do it too, which the review did not see.** Two of Playwright's own taps, each lifted in the instant it lands and sent one straight after the other, confirmed on upright phones
  in **10 of 12 runs at `8124f74` and 8 of 12 here**, in the four cases where the button passes under the item. With 60 ms or more between them, never, on either build. At 844 × 390 the same
  pair opens the Playground and withdraws nothing, on either build: that is one of the review's two cases that did not complete. A person's tap lasts longer than that and
  leaves more time before the next; a slow phone stretches the passage. So A8 has it for a real, slow device, and by tap as well.
- **Everything above is Chromium with emulated touch.** The 16 px is Chromium's; another browser's may be more. A8 has it.
## 48. IS-TR-2: this record, corrected by addition

Nothing above is changed. Where a line below differs from one above, this one holds.

| Where | What was said | What holds |
|---|---|---|
| Section 38, **IX-AC2** | Met: "6 px or more" | **Met for the mouse, and for a tap 5 px or more inside the control. Not met for a tap at its edge** (F-6): at `8124f74`, tapped twice at one place on its near edge, the Playground's control withdrew the approval at every size. Met now, by TR1-AC1 to AC3 |
| Section 38, **IX-AC3** | Met: "8 px or more. With section 34's limit" | **The same bound**: a tap at the item's edge restored on upright phones and in a project at 640 × 360, and withdrew there with a 16 px contact. Met now, with section 47's limits |
| Section 38, IX-AC4 | Met | Restore approval… on the canvas had the same fault at 320 × 568, 11.8 px away, with a 16 px contact at its corner. The review did not find it; E5 did (section 45). Met now |
| Section 34, "**Limit**" | Scrolling between the two presses can bring the acting button under the pointer | **How little it takes was not said.** The review measured, on upright phones 280 to 390 px wide, with the sheet scrolled down: **12 to 92 px** for a restoration where space was added, 33 to 248 px for other restorations, 69 to 343 px for withdrawals; a press there then **acted in 16 of 16**. The page's own scroll: never. The window 40 or 56 px shorter: 2 of 21 points in one case. **Sideways phones, wide screens and the canvas's button: at no position**; so section 34 was wrong to name 640 × 360. Measured again at this revision in section 47 |
| Section 31, IX-D4 | Settled over the first frames | **During those frames, on upright phones, the acting button passes under the item** (F-7): for one or two frames, 13 to 73 ms after the first click. The review reached it only with a mouse press released at once; not with a held press, nor by a tap at normal speed; with the processor slowed, clicks landed and none acted. Measured again in section 47, where two instant taps with no time between them reach it too; an A8 item |
| Section 37.1 | CI failed at **four** intermediate heads | **Five, none intended**: `afc0401` too (M3 at 360 × 640 at A2UI 1.0), the documentation commit just before `ef61734`. Each failed one test and passed 1,512 ([record/ci-intermediate-heads.txt](inspector-safety-revisions-evidence/record/ci-intermediate-heads.txt)). `3b45afc`, red by design, is a sixth red run and not one of them |
| Section 37, "Performance" | No threshold changed | True, and incomplete. **Two readings of the Overview in CI were above the 1.40 to 1.70 watch range: 1.737 at `1a94b73` and 1.734 at `e994782`**, both below the 2.1 limit. They are recorded as watch-range excursions, not threshold failures, as A6-DECISIONS section 26 did for 1.7257. `8124f74` read 1.691, inside the range. Nothing is recalibrated |
| Section 36, "**Clear at every place measured**" | Remove, a data field, among others | **Clear for the mouse only.** Every "clear" and "never" of that inventory was measured by where the boxes stand and by the mouse; under about 16 px, or 32 px if the tap may begin outside the control, nothing is established for touch. **A data field's Remove is not clear by tap**: at 320 × 568 its button is 4.4 px away, and two taps 1 px inside the edge removed the field (the review's N-9) |
| Section 36, **IS-RL-11** | Grants the approval at 320 × 568, 390 × 844 and 640 × 360 | **At 360 × 640 too**, which was not measured. At 844 × 390 the two are 7.2 px apart: a near miss, which a tap may not be |
| Section 37.1, **IS-RL-15** | "The likely cause is in Playwright 1.61.1" | **An unconfirmed observation; its cause is not established.** The mechanism shown is one that could lose the record; it was never seen to. Not excluded: that the application read the record late, or that the shared fixture was captured before its own write was durable. Retained as a reliability observation, in the test tooling or in the product, not known which |

Recorded from the review, needing nothing here: at A2UI 1.0 at 320 × 568 a third rapid press on Withdraw approval… opens the Playground (N-10), of IR-RL-9's
kind and not destructive.

## 49. Retained, and for the owner

**F-6 is corrected for IS-RL-8 and IS-RL-6**, with section 47's limits.

| | |
|---|---|
| **IS-RL-15** | Retained as an **unconfirmed reliability observation** (section 48). Nothing about it is changed |
| **A8** | **Every obligation stands**: A6-DECISIONS section 26's, IS-RL-2 to IS-RL-5, and the review's three new checks on real devices (its section 14): **10**, a tap at a control's edge, for what is corrected here and for F-5, IS-RL-1 and IS-RL-7; **11**, the moment after the first press (F-7) on a real, slow device; **12**, the browser's own bars and the keyboard moving the page between two presses |
| **IS-RL-9 to IS-RL-14** | Not implemented. Section 48 corrects what the inventory said of them |
| **N-9, N-10** | The review's: a data field's Remove by tap at 320 × 568; a third rapid press at A2UI 1.0. For the owner |

**New, and for the owner: IS-RL-16. The same fault from just outside the edge of two controls whose placement is accepted.** The review accepted F-5, IS-RL-1
and IS-RL-7 on taps **inside** the control, and those conclusions are not reopened: the 18 px holds there. Its 18 px is less than twice the
reach, though, so the same tap from **outside** the edge was tried, and measured only ([observation/](inspector-safety-revisions-evidence/observation/)); nothing is changed:

| Control | Distance to the side | Tapped twice from outside its edge, at seven sizes, both versions |
|---|---|---|
| **Withdraw approval…** (IS-RL-1) | 18 px at 320, 360, 1,024 and 1,440 px wide; 29.8 px at 375 | **Withdrew at 320 × 568**, by a 16 px contact 3 to 15 px outside, and at 1.0 by Playwright's own tap 9 px outside; and at 375 × 548, 15 px outside |
| **Restore approval…** (IS-RL-7) | 29.8 px at 320, 360, 375, 1,024 and 1,440 px wide | **Restored at 320 × 568, 360 × 640 and 375 × 548**, by a 16 px contact 15 px outside |
| **Remove…** (F-5) | 126 px or more | Never |

At the other sizes the two rows never share a height, or the button is 43 px or more away, and nothing acted. A tap that lands on the control itself never acted, which is what the
review accepted.

The remedy would be the one here, a wider space between the two columns. It is not made, because these three were not to be reopened.

## 50. Regression, criteria, and the stop

At `41b3a5f`, whose application code and tests are the final head's; what follows it is records and evidence.

| What | Result |
|---|---|
| `pnpm test`; `pnpm -r typecheck` | 4,598 passed, 3 skipped (`s3-interop.test.ts`, which runs only with `S3_INTEROP=1`; not touched here); clean |
| Experimental suite, complete, 0.9.1 and 1.0 | 1,587 passed (1,053 and 534), 5 skipped as before, none flaky |
| **F-5, IR-RL-5, IS-RL-1, IS-RL-7, #199** | In those runs, with none of their lines changed: the spec has 170 lines added since `8124f74` and none removed |
| The whole spec, three more times in each version | 1,092 of 1,092 |
| Local-only, smoke, agent, agent with the experimental build | 69; 131; 90; 10: all passed |
| Performance | No threshold changed. The Overview in CI: 1.636 at `7eb401c`, 1.557 at `94f7b9c`, **1.702 at `41b3a5f`: a third watch-range excursion** (1.40 to 1.70), below the 2.1 limit, on a slower run. Nothing here draws the Overview. In the local suites: 1.638 |
| **Default artifact** | **Unchanged**, against `8124f74`'s and against `main`'s: no difference beyond per-build values |
| Experimental and local-only artifacts | One application module differs, by the correction alone ([pair-experimental.txt](inspector-safety-revisions-evidence/isolation/pair-experimental.txt)). `compare-artifacts.py`, which knows nothing of the source, exits 1 in both, for that module and for the chunk loader, which is the same tokens with two one-letter names exchanged |
| Deployment guards | Both pass |
| Manifests, from a clean extract | 65 manifests; 64 verify in full, this evidence's and the review's (207 of 207) among them. The other is `a6-2-evidence/main-ci-failure`, 27 of 28, inherited unchanged from `main` ([identity/manifests-at-the-head.txt](inspector-safety-revisions-evidence/identity/manifests-at-the-head.txt)) |
| Production, GET only | Before and after: the same deployment at 100%; the branch's pushes uploaded previews only ([production/](inspector-safety-revisions-evidence/production/)) |
| CI at this revision's earlier heads | Red at `7eb401c` and `94f7b9c`, not intended (section 45). **Green at `41b3a5f`, first attempt**: 1,587 experimental tests passed, none flaky ([record/ci-this-revision.txt](inspector-safety-revisions-evidence/record/ci-this-revision.txt)) |
| Exact-head CI | In the pull request's description: a commit that recorded it would move the head |

| | Met | By |
|---|---|---|
| TR1-AC1 | **Yes** | E2, E4, E5; the review's own taps at the edge |
| TR1-AC2 | **Yes** | E2, E4, E5 |
| TR1-AC3 | **Yes**: 36.0 px at the least | E1, E3; the routes at 13 sizes; the sweep |
| TR1-AC4 | **In part.** Each fails first. Of the parts, the distance, the order kept, the raising, and section 45's narrower button and questions of view, are caught by the tests; the space over or under only by the review's timing probe (t8); that the panel is scrolled only once the page has settled, by nothing (t14) | Sections 45 and 46 |
| TR1-AC5 | **Yes** | The suites above; E3 for "no shared column" |
| TR1-AC6 | **Yes** | Section 47 |
| TR2-AC1 | Yes | Section 48 |
| TR-AC2 | Yes, with CI in the pull request | This section |

**The stop.** Pull request 200 stays a draft, at **targeted independent acceptance**. Nothing was merged, deployed or activated, and
IS-RL-10 to IS-RL-14 are not implemented. The reliability checkpoint, A7 and A8 are not begun.
