# Interaction readiness · I4, RU-RL-1 and RU-RL-1a

**Accepted, merged (`a7094c0`) and closed: I4 is corrected and RU-RL-1 and RU-RL-1a are satisfied; F-5 and IR-RL-5 are mandatory pre-Pilot corrections, each separately authorized (section 26).** Sections 1 to 8 were written before any code: the
baseline, the reconciliation of each finding with the source and the accepted rules, the decisions, the acceptance
criteria (separate for each finding), the retained limitations and the plan. The sections after them record what was
done and observed. The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 23.

**Targeted revisions directed and built** after the independent review (TARGETED REVISIONS REQUIRED, F-1): TR-1 and
TR-2. Section 22 was written before their code, as sections 1 to 8 were; section 23 records what was done and
observed. The direction is A6-DECISIONS section 24. The stop is at targeted independent acceptance.

**Second targeted revisions directed and built** after the targeted independent review (TARGETED REVISIONS REQUIRED,
F-2, with F-3 and F-4): TR-3, TR-4 and TR-5. Section 24 was written before their code; section 25 records what was
done and observed. The direction is A6-DECISIONS section 25. The stop is at targeted independent acceptance.

| | |
|---|---|
| Code baseline | `main` at `697aa664cd1762df12b2ef3d895adcc45e20c90e` (Recovery UX's merge) |
| Closure-record reference | `91315e99de55ebb7f9e41d52851c60dcfe800858` (Recovery UX's formal closure, with `19bd31c` and `e843901`), on which this branch starts |
| Branch | `claude/brave-ramanujan-9dup9k` |
| Code head | `150807a9187820bc838f0b44b60ce373872b6f42`, the last commit that changes code or tests; the commits after it change `docs/` only |
| Revised code head | `9aca42dead4ad46bb8d08367125fcf72d82f7b2c`, the targeted revisions' last commit that changes code or tests (section 23); the commits after it change `docs/` only |
| Second revised code head | `efd4a2ff60b11591cd9920df45654f5bdf8a3928`, the second targeted revisions' last commit that changes code or tests (section 25); the commits after it change `docs/` only |
| Authorized | A bounded pre-Pilot accessibility and interaction-readiness increment: **I4** (the sticky approval bar over keyboard focus), **RU-RL-1** (Check again and the sweep after a returned outcome, unguarded) and **RU-RL-1a** (focus lost after a refused recovery action; with it, the separately reported focus-stealing concern) |
| Not done, and not authorized | A workspace redesign; any change of recovery architecture, storage, journal, registry confirmation or lock semantics; the reliability checkpoint and its six items; RO-1 to RO-4; remediation of historical evidence; catalog expansion; A7; A8, whose real-device and screen-reader verification stays mandatory and is not begun; a merge, a deployment or an activation of this work; self-acceptance |
| Evidence | [interaction-readiness-evidence/](interaction-readiness-evidence/), with a SHA256SUMS manifest |

## 1. Baseline, verified before anything else

Saved in [interaction-readiness-evidence/identity/](interaction-readiness-evidence/identity/),
[baseline/](interaction-readiness-evidence/baseline/) and [production/](interaction-readiness-evidence/production/).

| What | Found |
|---|---|
| `origin/main` | `697aa66`, tree `2fed69f3`, equal to Recovery UX's accepted head `95494f3` |
| `91315e9` | On `claude/determined-hypatia-sehtfo`, not on `main`. It and its two parents over `main` (`e843901`, the preserved independent review; `19bd31c`, the closure readings) change 167 paths, **all under `docs/`** |
| This branch | **Fast-forwarded from `697aa66` to `91315e9`**, so the outstanding closure records are kept as they are, as Recovery UX started from L-2's closure. Code under `apps/`, `packages/` and `e2e/` and every Playwright configuration equal `main`'s |
| Governing records | `A6-DECISIONS.md` has its 22 sections. The preserved review `recovery-ux-review/` has tree `b08de4ef`, equal to `66092bd`'s |
| The files the findings name | `projects-home.tsx` blob `e24d296c` (last changed by R-1's `4e5eeb3`); `focus-later.ts` `af58e2b6`; `words.ts` `e99bf9c4`; `library.tsx` `d6ffdf59`, `restore.ts` `f957bd8f` and `restore-rows.tsx` `c76e832b` (each last changed by A6.3b's `a335bb9`) |
| Checksums, from a clean extract of `91315e9` (Recovery UX's `tools/manifests.sh`, unchanged) | **55 manifests; 54 verify in full.** The 55th is the inherited `a6-2-evidence/main-ci-failure/SHA256SUMS` at 27 of 28, acknowledged in A6-DECISIONS 11.3. Recovery UX's evidence, `closure/` and review manifests verify in full |
| Production (read-only, 23:51 UTC) | Deployment `a24faa66` serves version `fc49c96c` at 100% (Recovery UX's merge build), as its closure recorded; `HOSTED_AI` "off"; `/api/models` offers `scripted` only; `/api/authority` and `/api/authority/health` 404 |
| Toolchain | Node 22.23.5, pnpm 10.25.0. `pnpm install --frozen-lockfile` clean |
| Composer units at the baseline | **2,399 of 2,399** (119 files), as main CI run 50677108627 |

## 2. The three findings, as recorded

| | Recorded as | Where |
|---|---|---|
| **I4** | "At 390 and 360 px, a keyboard user who tabs to “Always supplied” and presses Space finds the checkbox entirely under the bottom approval bar. Every sampled point is `cl-bar`. The new hint beneath it is also covered or off screen. No focus-into-view adjustment is made." WCAG 2.2 SC 2.4.11. Retained under O6 and A8, "to be verified and resolved before Pilot A readiness" | [../a4-corrections-review/REVIEW.md](../a4-corrections-review/REVIEW.md) section 12 (I4); [A4.md](A4.md) section 21.7; ROADMAP 7.21 |
| **RU-RL-1** | Check again, and the sweep after a returned outcome (and at Projects' first showing), are not guarded against a Web Locks rejection: Check again leaves "Checking…" busy with no alert under R-1's single condition, needing no timing; after a returned outcome the busy line stays, or nothing is said and a row is stale, with focus on the page body, when the fault begins in the short interval before the sweep; at the first showing no rows and nothing said. Data and recovery rules hold. **A required pre-Pilot correction** | [RECOVERY-UX.md](RECOVERY-UX.md) 16 and 20.7; A6-DECISIONS section 22; the review's 9.2 |
| **RU-RL-1a** | After a returned refusal of Finish restoring, the one-frame focus move runs before `restoring` is cleared, so the button can still be disabled: focus left on the page body after 22 of 1,300 presses of Enter at the head, 5 of 400 at `main`, none of 3,800 clicks. **A required pre-Pilot correction**, an accessibility item (A6.3b's R27 and N28; P-7; WCAG 2.4.3) | RECOVERY-UX.md 16 and 20.7; A6-DECISIONS section 22; the review's 9.3 |
| The focus-stealing concern | The automatic post-merge review's one comment: a focus move asked for when a recovery action settles can take focus back from a control the designer reached while it was pending, because `focusLater` records the starting point when the move is asked for, not when the action began. "Recorded for the owner beside RU-RL-1a" | RECOVERY-UX.md 20.10; A6-DECISIONS section 22 |

## 3. Reconciliation

### 3.1 I4: what the source does, and what was reproduced

The inspector is a scrolling panel (`.cl-panel`, `overflow: auto`). On a phone or a narrow tablet (`layout === "narrow"`,
under 900 px) it is a bottom sheet, and while the composition is a governed draft it carries the toolbar's one next
step as a sticky bar at its foot (`sheet-next`, `.cl-bar.cl-bar--next`: the status line and Run checks or Approve).
The approval section's confirmations (`withdraw-confirm`, `restore-confirm`, and in a block's section
`promote-confirm`) are the same `.cl-bar`, sticky at the panel's foot in every layout while open. Nothing tells the
browser that the bar covers the panel's last pixels, so its own scroll to a focused control stops at the panel's edge,
under the bar.

*Corrected at the targeted revisions (TR2-D2, section 22.4): `promote-confirm` is not in the inspector. It is a sticky
`.cl-bar` in the New composition dialog (`new-composition-dialog`), in that dialog's own scroller (`nc-blocks`), which
the correction does not watch; the independent review observed no obstruction there. `withdraw-confirm` and
`restore-confirm` are the inspector's confirmations.*

Reproduced at the baseline's experimental artifact, by Tab from the new data field's name through the inspector
(`baseline/probe-i4-summary.txt`; the probe in `baseline/probes/`, not part of any suite):

| Width | Focus stops hidden entirely by the bar (of 60) | Touching it | Guidance under it |
|---|---|---|---|
| 390 × 844 | 7 | 13 | 4 |
| 360 × 800 | 7 | 8 | 5 |
| 768 × 1024 (narrow) | 11 | 13 | 3 |
| 1024 × 768, 1440 × 900 | 0 (no sticky bar is shown by default) | 0 | 0 |

The A4 review's own case is among them: "Always supplied" at 803 to 821 px under the bar from 775 px (390), and its
hint wholly under it. With a measured `scroll-padding-bottom` (the bar's height and 8 px) injected by the probe, no
stop touched the bar at any width, but at 390 and 360 px the guidance of two controls (the state title's hint; "Always
supplied"'s hint at 360) still ended under it: the browser scrolls the control into view, not what describes it.

**Observed, outside I4.** Reached backwards (Shift+Tab), controls pass under the inspector's **sticky tabs** at its top
(Design, Examples, Checks) in every layout: 10, 6 and 8 stops at 390, 360 and 768; 2 at 1024 and 1440. That is the same
class of defect (SC 2.4.11) from a different element, which I4 does not name. It is recorded here (IR-RL-5), not
corrected.

*Understated (TR2-D3, section 22.4): on the independent review's longer walk the counts are higher, and it also happens
forwards onto the first field; the review's counts and the owner's designation are with IR-RL-5 in section 18 and in
section 23.*

### 3.2 I4: established mechanisms

| Mechanism | Where | What it does |
|---|---|---|
| A measured bar height as `scroll-padding` on the scroll container | V6's Keep bar (`draft.tsx`: `--v6-keep-bar`, `.bw-stage:has(.bw-keep) { scroll-padding-bottom }`, "a focused control stays clear of it", criterion 25); the app bar (`app-bar.tsx`: measured `scrollPaddingTop` while sticky) | The browser's own scroll to a focused control, by keyboard or by script, stops clear of the bar. WCAG technique C43 |
| A region measured when its size or content changes | `keyboard-scroll.ts` (`ResizeObserver`, `MutationObserver`, one measure per frame) | The measurement follows the bar as its text wraps, it appears or it goes |
| 2.4.11 checks by sampled points | `composer-blocks-a11y.spec.ts` (`focused`), `composer-v6d.spec.ts` 12 and 26 | A focused element is entirely hidden when no sampled point of it is itself |

### 3.3 RU-RL-1: what the source does

| Path (`projects-home.tsx`) | The sweep | On a rejection, at the baseline |
|---|---|---|
| Check again (`act`, kind `check`) | `setStatus("Checking…", busy)`; `await sweep(true)`; `setStatus("Checked again.", quiet)` | No `catch`, no `finally`: "Checking…" stays busy; nothing said; the rejection escapes `void act(a)` |
| `settle`, after a returned outcome of Finish restoring (not `restored`), Remove what was copied, Remove from the list, and of Restore a copy (`unconfirmed`, `did-not-finish`, `content-missing`) | `await sweep(true)` then `setStatus(outcome)` | The outcome is never said; the busy line set before it stays (Finish restoring) or nothing is said (Remove); focus moves after it are skipped; rows stale |
| Restore a copy's `refused-file` and `not-restored` | `setStatus(null)`; `setFailure(outcome)`; `await sweep(true)` | The outcome is said (alert); the rejection escapes |
| Projects' first showing | `useEffect(() => void sweep())` | No rows; nothing said; the rejection is unhandled |
| F-3's and R-1's `catch` | `await sweep(true).catch(() => [])` | Handled already: the alert says what happened, and a sweep that fails after it is caught |

`sweepRestores` rejects when a Web Locks request for a restore's lock rejects (or anything else inside it throws; listing the stored keys does not: it is caught, corrected at step 2, section 3.8). What it
may change before rejecting is what any showing may change under its own rules (A6.3-D3): it drops the journal of a
restore already listed, and removes what a restore copied that never reached "staged", each inside that restore's lock.
It never touches a listed project or the project list. So a rejected sweep leaves the rows **possibly out of date**, and
nothing else in question.

### 3.4 RU-RL-1a and the focus-stealing concern: what the source does

`act`, after Finish restoring **returns** an outcome that is not `restored`:
`await settle(…)`; `focusLater(row's Finish restoring ?? Restore a copy, { frames: 1 })`; then `finally` clears
`restoring`. While `restoring` is set every row button is `disabled`; `focus()` on a disabled button does nothing.
`setRestoring(false)` after an `await` is drawn by a render React schedules as a task, which usually, not always, runs
before the next frame.

Made deterministic at the baseline (`baseline/probe-rl-at-91315e9.jsonl`): with the page's `requestAnimationFrame`
answered on the next microtask, so the frame comes before that render, **focus ended on the page body after 10 of 10
presses of Enter**; with ordinary frames, on Finish restoring 10 of 10. The same holds in principle for R-1's
exception path, whose move E-6 refined (re-enable, then two frames): two frames are also two microtasks under that
injection. E-6's order makes the loss rare; it does not make it impossible.

`focusLater` (`focus-later.ts`) makes a move only if focus "has not moved on" **since the move was asked for**, and no key
or press happened since then. A recovery move is asked for when the action **settles**. A designer who moved focus while
the action ran (by Tab, or by assistive technology without a key event) is where focus is when the move is asked for,
which reads as the starting point, so the move goes ahead. Reproduced at the baseline (`baseline/probe-rl-at-91315e9.jsonl`):
with the restore's lock delayed 1.5 seconds, focus moved to Open the Sample by script, or by Tab to a project's card,
**was taken back to Finish restoring** when the refusal settled; with no move, focus went to Finish restoring. The same
applies to R-1's moves and to Remove what was copied's move to Restore a copy (asked for after its `await`).

`focusLater` already has the established answer to "has the designer done anything since a moment": `mark()` and
`actedSince()` (A2's Try again), and its own rule for "focus has moved on" (still where it was, or lost on the body or
with an element that left the page). Only the moment it measures from is the wrong one here.

### 3.5 Against the accepted rules

| Accepted rule | Source | What the corrections must keep |
|---|---|---|
| Preserve on uncertainty; an unexpected exception never authorizes uncertain cleanup | A6.3-D3; A6-DECISIONS 16, 21 | A rejected sweep is caught; nothing is removed, finished or retried in its place; no recovery action is called |
| Removal only by the designer's confirmed action, inside the lock, for an unlisted id | A6.3-D4, RD-8 | Unchanged; a stale row's actions re-establish their state under the lock as before |
| An unconfirmed registry commit never authorizes deleting staged content; no second add; a listed project keeps its content | A6.3-D1, RD-1; A6.3b section 15 | Unchanged: `restore.ts`, `locks.ts`, `project-registry.ts` and every storage reader and writer are not touched |
| Rows derived from the journals and the list, never from memory | RD-1, RD-2 | A failed sweep does not invent or drop rows: what is shown stays, and the designer is told it may be out of date |
| Recovery rows reached and used by keyboard; focus never left on the page body after a recovery action | A6.3b R27, N28, P-7 (WCAG 2.4.3) | RU-RL-1a's correction; the designer's own focus is not overridden |
| A focused control is not hidden by author-created content | WCAG 2.2 SC 2.4.11; V6 criterion 25 | I4's correction |
| The one-showing recovery visibility limitation | Accepted for Pilot (A6-DECISIONS 16) | Not revisited |

### 3.6 Reconciliation decisions, named for the reviewer

Each is the smallest reading of its finding that uses an established mechanism. None widens an accepted rule. Each can
be reversed on its own.

**I4**

| | Decision | Why |
|---|---|---|
| **I4-D1** | While a sticky bar (`.cl-bar` drawn `position: sticky`) is shown in the inspector panel, the panel's `scroll-padding-bottom` is the bar's height plus 8 px, measured when the bar or the panel changes size and when bars come or go; cleared when none is shown | V6's Keep bar and the app bar (3.2); WCAG C43. It covers `sheet-next` and the approval confirmations alike, in every layout, and changes nothing where no bar is shown |
| **I4-D2** | When focus arrives on a control in the panel while a bar is shown, and the guidance that follows the control (what its `aria-describedby` names, below it, in the panel) would end under the bar, the panel is scrolled on just enough for it to end above the bar, never so far that the control passes under the panel's top or its sticky tabs | I4 names the hint beneath the checkbox; scroll-padding alone brings the control into view, not its guidance (3.1). Runs a frame after focus, after the browser's own scroll |
| **I4-D3** | One new module, `experimental/workspace/sticky-clearance.ts` (`useStickyClearance`), used once in `library.tsx` on the inspector panel | The workspace is not redesigned: no bar, layout, style of the bar or tab order changes |
| **I4-D4** | Verified at 390 × 844 and 360 × 800 (I4's widths), 768 × 1024 (a narrow tablet), 1024 × 768 (medium) and 1440 × 900 (wide), with `sheet-next` and with an approval confirmation open | "Across relevant desktop and mobile layouts": every layout in which a sticky approval bar is shown, and the two in which `sheet-next` is not, as controls |

**RU-RL-1**

| | Decision | Why |
|---|---|---|
| **RL1-D1** | One sentence pair, in `RESTORE` beside F-3's and R-1's, for a check that stopped: "Composer couldn’t check for unfinished restores, because of a problem it didn’t expect. What is shown below may be out of date." and "Reload the page to check again." It says only what is true in every case (3.3): nothing about what was or was not removed | F-3's form. Reload re-runs the sweep at Projects' showing; it is true wherever the designer is |
| **RL1-D2** | Check again: `setFailure(null)` when it starts; a `catch` around its sweep alone that clears the busy line (`setStatus(null)`) and shows the alert of RL1-D1. Focus is not moved: Check again is never disabled, and stays focused | F-3's steps. The cleared alert at the start follows RU-RD-4 (so a second failure is announced again), as every other recovery action that can raise an alert already does |
| **RL1-D3** | `settle`: a `catch` around its sweep alone. On a rejection the returned outcome is still said in the status line, not busy and not quiet (no row is known to say it), and the alert of RL1-D1 is shown | The outcome is known and true; only what the rows show is not. The focus moves after `settle` then run as they would |
| **RL1-D4** | Remove what was copied and Remove from the list both clear an earlier alert when the confirmed removal starts (`setFailure(null)` moves before the branch in `confirmRemove`) | So RL1-D3's alert is inserted anew on either path (RU-RD-4). Remove what was copied already did; Remove from the list gains it |
| **RL1-D5** | Restore a copy's `refused-file` and `not-restored`: the sweep after them is caught as F-3's and R-1's are (`.catch(() => [])`), and the outcome's alert stays | These outcomes leave no row to show, so the rows shown before stay true; replacing the outcome's alert would hide what happened |
| **RL1-D6** | Projects' first showing: a sweep that rejects shows the alert of RL1-D1 | Recorded as part of RU-RL-1 (A6-DECISIONS 22: "and at Projects' first showing"). The same handler; no action is offered that was not |
| **RL1-D7** | "check for unfinished restores" becomes a marker of `check-default-artifact` | As RU-RD-6: the default artifact must not carry it |

**RU-RL-1a and the focus-stealing concern**

| | Decision | Why |
|---|---|---|
| **RL1a-D1** | One helper in `projects-home.tsx` for every focus move made when a recovery action settles (Finish restoring's returned outcome and its exception; Remove what was copied's outcome and its exception; Remove from the list): it re-enables the controls and has them drawn at once (`flushSync(() => setRestoring(false))`), then asks `focusLater` for the move after two frames | E-6's order (re-enable, then two frames), which the review recommended, made independent of frame timing: the target is enabled in the page before the move is asked for. `flushSync` is React's own means of drawing a change at once before focus is moved |
| **RL1a-D2** | `focusLater` gains one option, `from`: the elements focus was on when the action began. With it, "focus has moved on" is measured from there, not from the moment the move is asked for: focus on another element on the page is left where the designer (or their assistive technology) put it; focus still on one of `from`, or lost on the body or with an element that has left the page, is moved. Without it, nothing changes | The established rule of `focus-later.ts`, measured from the right moment. Recorded where the designer chose the action: the row's button (and, for a removal, the confirmation's button) |
| **RL1a-D3** | A key, press or turn of the wheel during the action does not by itself stop the move; only focus moved to another element does. The existing rule still applies in the two frames after the move is asked for | The designer who pressed Enter twice, or scrolled, while the action ran has not put focus anywhere; leaving it on the body is RU-RL-1a's own failure. Recorded as a decision for the reviewer |
| **RL1a-D4** | Targets unchanged: the row's Finish restoring (after a returned outcome or an exception), the row's Remove what was copied (after its exception), Restore a copy (when the row is gone, and after any removal) | A6.3b's and R-1's targets |

### 3.7 Material decisions and invariants

**None found that the authorized scope cannot satisfy.** The corrections are presentation and focus only: one shell
module's option, one component's handlers and sentences, one workspace hook. No storage, lock, journal or registry rule
is reached.

### 3.8 Added at step 2, before any code: what the failing-first runs showed

Written after the tests were run at the baseline and before any source was changed. The decisions above stand; one is
refined, the reading of one source path is corrected, and three points of the tests' own design are recorded.

| | What | Effect |
|---|---|---|
| **I4-D2, refined** | Two cases I4-D2 as written does not reach. (a) On the A4 review's own path, Space changes "Always supplied"'s hint from one line to three while the checkbox keeps focus, so a reveal made only when focus arrives is too early for the hint that I4 names. (b) With `withdraw-confirm` open at 390 px, the confirmation is tall (about 340 px) and stands **in the panel's flow**, not at its foot; scrolled up with what precedes it, it is drawn over the foot of the sticky tabs, so a focused tab (`tab-publish`) is partly under it (`failing-first/`: "tab-publish [165..209] … bar at 201..539"). Scroll padding cannot help a control that does not scroll | The reveal also runs when the focused control's guidance changes size, and, when the bar overlaps a focused control that stays put while the panel scrolls (it sits above the bar's top), the panel is scrolled back just enough for the bar to clear it, as far as the bar can move before it reaches the foot. Both are the same module, the same frame, and only while a sticky bar is shown. I4-AC1 and I4-AC4 test them |
| **Section 3.3, corrected** | `sweepRestores` lists keys inside a `try` (`allKeys`): a throwing listing is caught, not a rejection. It rejects on a Web Locks request that rejects, or on anything else that throws inside it | No decision changes. RL1-AC6's unit test rejects at each lock request in turn |
| Test design | Check again is offered only on a row that cannot be finished (A6.3b: an unreadable journal, an unreadable list, a browser without Web Locks). A staged restore offers Finish restoring instead. K1 and K6 use an unreadable journal beside a listed project, which offers Check again and requests that restore's lock | The behaviour tested is the one RU-RL-1 names; recorded so the reviewer can see why the set-up differs from K2 to K5 |
| Test design | A3 delays only the action's own lock request, not the sweep's after it (otherwise five rows of 1.2 s each delay the re-enabling, and the test measured its own wait). After the removal's dialog closes, a first Tab can leave the document; the "Tab" move presses on (at most three times) until focus is on a control | Both observed on the first baseline runs, before any source change; the final failing-first run is of the spec as committed |
| Test design | A2 (ordinary timing, 25 Enter and 25 clicks per case) **passes at the baseline**, as expected: RU-RL-1a is intermittent under ordinary timing (22 of 1,300 in the review). It is the repeated control. The deterministic failing-first evidence is A1 (frames on the next microtask), which fails 10 of 10 at the baseline on both the returned refusal and R-1's exception path | The evidence runs of at least 1,300 presses (RL1a-AC2) are made at the baseline and at the head and compared |

### 3.9 Added at step 3, while the corrections were built: what the runs at the head showed

Written as the corrections were built, from runs kept in [interaction-readiness-evidence/step-3/](interaction-readiness-evidence/step-3/).
RU-RL-1's and RU-RL-1a's decisions were built as written and did not change. I4's were built twice before the form
that is committed last; I4-D1 ends as it was written at step 1, I4-D2 gains one case, and two tests are added.

| | What | Effect |
|---|---|---|
| **First build** (not committed) | I4-D1 and I4-D2 as written, with the case of section 3.8 for a sticky tab only where the tab's top is below the bar's. First run of the spec at the head, A2UI 0.9.1: **25 of 31** (`step-3/first-run-at-head-0.9.1.txt`). P3 failed at 1440, 1024 and 390 px: the scroll padding also applies when the browser scrolls to the confirmation's own buttons, and lifted the confirmation, which stands in the panel's flow, over the tabs; `tab-publish`, reached after it, was wholly under it (1440: the tab at 57 to 89 px, the bar at 14 to 340). P4's 390 px test failed: the padding did not follow a bar grown by its own padding, because the `ResizeObserver` watched the bar's content box. K4 failed for both design systems on the test's own design (section 17, E-4) | The bar is observed by its border box |
| **Second build**, committed in `e7d8ec5` | The padding chosen when focus arrives in the panel: none while focus is in the bar or on what follows it, so the browser's scroll there is as before. The case for a sticky tab under a bar in the flow applies to any overlap. **31 of 31** at both A2UI versions, and **155 of 155** at each repeated five times (`step-3/second-design-at-e7d8ec5/`) | Superseded. Its observations showed the confirmation lifted when Tab moved from `tab-publish` into it (A2UI 0.9.1: from 389 to 14 px at 1440, and to −52 px at 1024, partly above the panel's top), which no assertion caught: its negative control (the padding whatever focus is on) survived P3, 3 of 3 passing in each A2UI version (`negative-controls/run-1-at-e7d8ec5/`). A probe outside Composer (`step-3/probe-focus-order/`) showed why: **Chromium scrolls a newly focused element into view before it dispatches `focusin`**, on Tab and on `focus()`. A padding chosen at `focusin` is applied one move late; the means I4-D1 described ("measured at once when focus arrives, before the browser scrolls to it") cannot work |
| **Final build**, `d13dad2` | **I4-D1 as written at step 1:** the padding is the bar's height and 8 px whenever a bar is shown, in place before focus moves (measured from the bar's border box). **I4-D2 gains one case:** with focus in the confirmation, a confirmation in the panel's flow drawn over the panel's tabs is scrolled back until it clears them, as far as it can go before it reaches the foot; its control moves down with it and stays shown. The case for a sticky tab under a bar in the flow is kept for any overlap | Same module, same frame, only while a bar is shown. With focus in the confirmation it now stands 8 px below the tabs (97 px at 1440 and 1024; 217 at 390; 197 at 360). At the baseline it stood at 389 px (A2UI 0.9.1) and 431 px (1.0) at 1440 and 1024, and **over the tabs' last 8 and 20 px at 390 and 360** (`failing-first/observations.jsonl`; `negative-controls/run-3-i4-at-150807a/baseline-sources-*`) |
| **A control added to P3**, `6aa8698` | With focus in the bar, P3 checked only that the control is not covered. It now also faults a bar, with focus in it, drawn over the tabs while it could still move down (its bottom above the panel's foot): a control on the correction (I4-AC5: the stops are not made worse) | At the baseline it holds at 1440 and 1024 px; at 390 and 360 px it does not, where P3 already fails on `tab-publish`. It catches the second build at every width it runs (`negative-controls/run-2-i4-at-d13dad2/`) |
| **P3 at 360 px; P5**, `150807a` | P3 ran at 390 px but not at 360 px, the other width I4 names: added. And with focus in the confirmation kept off the tabs, P3 no longer reaches the case for a sticky tab under a bar in the flow; its negative control survived P3 (`run-2-i4-at-d13dad2/`). **P5** reaches it on a path a designer takes: with the confirmation open and focus on the control before the active tab, the panel scrolled by the wheel, 20 px at a time, until the confirmation is first drawn over the tabs, then Tab to the active tab, which must be wholly clear of it; at 1440, 1024, 390 and 360 px | Both run at the baseline's artifact (section 10). I4-AC4's widths become 1440, 1024, 390 and 360 px |

## 4. Acceptance criteria

Separate for each finding. Evidence types in section 8.

### 4.1 I4

| | Criterion |
|---|---|
| **I4-AC1** | At 390 × 844 and 360 × 800, the A4 review's own path by keyboard alone (the new field's name, Tab to "Always supplied", Space): the checkbox is wholly visible and wholly above `sheet-next`, and its hint ends above the bar, within the panel |
| **I4-AC2** | At 390, 360 and 768 px (narrow), every control in the inspector reached by Tab, forwards and backwards, is wholly above `sheet-next`; no reached control is hidden by it, even in part |
| **I4-AC3** | Wherever it fits between the panel's top and the bar, the guidance that follows a reached control ends above the bar; the control itself is never moved under the panel's top or its tabs to show it |
| **I4-AC4** | With an approval confirmation open (`withdraw-confirm`), at 1440 × 900, 1024 × 768 and 390 × 844, every control reached by Tab in the inspector, the confirmation's own included, is wholly clear of it. *Amended at step 3 (section 3.9): also at 360 × 800, and a tab reached by Tab after the wheel has drawn the confirmation over the tabs (P5)* |
| **I4-AC5** | Controls: where no sticky bar is shown (1024 × 768 and 1440 × 900 by default) the panel's scroll padding is not changed and the focus stops are as at the baseline; `sheet-next` still shows the status and its primary, reached and used by keyboard; the padding follows the bar when it appears, changes height and goes |
| **I4-AC6** | No horizontal overflow at 360 and 390 px; no new axe finding in the inspector (WCAG 2.2 AA tags) |
| **I4-AC7** | At both A2UI versions (0.9.1, 1.0). Chromium at emulated widths only: real iOS, Safari, VoiceOver and every other screen reader stay A8's (IR-RL-1) |

### 4.2 RU-RL-1

| | Criterion |
|---|---|
| **RL1-AC1** | Check again with every Web Locks request rejecting: the status line not busy and not "Checking…"; the alert (`role="alert"`) with RL1-D1's sentences; focus on Check again; the rows as they were; no page error or unhandled rejection; every stored key unchanged. Pressed again under the fault, the alert is inserted anew. Without the fault, "Checked again." (quiet), not busy, the alert cleared |
| **RL1-AC2** | Finish restoring returns a refusal and its sweep's lock request then rejects: the refusal's own sentence in the status line, not busy; the alert of RL1-D1; focus on the row's Finish restoring; no page error; storage unchanged |
| **RL1-AC3** | Remove what was copied removes and its sweep's lock request then rejects (a second unfinished restore present): "Removed what was copied from “…”." in the status line, not busy; the alert of RL1-D1; focus on Restore a copy; only the chosen restore's keys gone, the other's unchanged; no page error |
| **RL1-AC4** | Projects shown while every Web Locks request rejects: the alert of RL1-D1; no page error; storage unchanged. Shown again with Web Locks working: the row, and no alert |
| **RL1-AC5** | Restore a copy of a file that is not a copy while every Web Locks request rejects (an unfinished restore present): the refusal's own alert, not RL1-D1's; not busy; no page error; storage unchanged |
| **RL1-AC6** | Data: a rejected sweep changes nothing outside the sweep's own rules: listed projects and the list, staged content and journals of unfinished restores keep their text (unit, with the real sweep and journal) |
| **RL1-AC7** | Controls: with no fault, Check again says "Checked again." (quiet), a refusal of Finish restoring is said with focus on Finish restoring, and Remove what was copied removes and focuses Restore a copy, as before |
| **RL1-AC8** | At both design systems (Astryx, shadcn/ui) and both A2UI versions; Check again and Finish restoring by keyboard alone |

### 4.3 RU-RL-1a and the focus-stealing concern

| | Criterion |
|---|---|
| **RL1a-AC1** | Deterministic race: with the page's frames answered on the next microtask, after a returned refusal of Finish restoring pressed by Enter, focus is on the row's Finish restoring after every press (10 of 10 per case); the same on R-1's exception path |
| **RL1a-AC2** | Repeated, with ordinary timing and no injection: after a returned refusal pressed by Enter and by click, focus is on Finish restoring after every press: 25 of each per case in the suite, and at least 1,300 Enter and 1,300 click presses in the evidence runs at the head, against the baseline's count |
| **RL1a-AC3** | Focus stealing: while Finish restoring is pending, a designer who moves focus to another control, by Tab or by script (as assistive technology may, with no key event), keeps it there when the refusal settles, and when R-1's exception settles. The same for Remove what was copied |
| **RL1a-AC4** | Positive controls: with no move during the action, focus goes to the row's Finish restoring (refusal, exception) or Restore a copy (removal); a designer who presses a key but leaves focus on the page body still has focus restored |
| **RL1a-AC5** | `focusLater`'s rule, unit-tested with its fake document: with `from`, focus on another element is left; on one of `from`, or lost, it is moved; without `from`, every existing case is unchanged |
| **RL1a-AC6** | At both design systems and both A2UI versions |

### 4.4 Shared

| | Criterion |
|---|---|
| **IR-AC1** | Scope: in source, only `projects-home.tsx`, `focus-later.ts`, `words.ts`, `library.tsx` (one hook call), the new `sticky-clearance.ts`, and the marker script change; no storage, lock, journal, registry or recovery module; the default artifact unchanged in content and clean of the new marker; experimental and local-only isolation hold |
| **IR-AC2** | Failing first: each finding's new tests fail at the baseline's code on the intended assertions, their controls passing |
| **IR-AC3** | Negative controls: each part of each correction removed in a rebuilt artifact is caught by a named test, at both A2UI versions |
| **IR-AC4** | Regression: every suite passes locally and in CI at the exact head, logs read, nothing rerun to pass |

## 5. Retained limitations

| | Limitation |
|---|---|
| **IR-RL-1** | Chromium only, at emulated widths, with emulated keyboard input. Real iPhone and iPad, Safari, VoiceOver and every other screen reader are not used: **A8's real-device and assistive-technology verification (R28, N29 among them) stays mandatory and is not begun**. Announcement is evidenced by `role="alert"` and re-insertion, as RU-RL-4 |
| **IR-RL-2** | The faults for RU-RL-1 and the race for RU-RL-1a are produced by injection into the page's own browser objects (`LockManager.prototype.request`, `requestAnimationFrame`, a delayed lock), never into Composer's code, as RU-RL-3 |
| **IR-RL-3** | After a rejected sweep the rows shown may be out of date, and the designer is told so; they are not corrected until the next sweep (Check again, an action, or the next showing). RD-1 forbids inventing them |
| **IR-RL-4** | I4-D2 reveals guidance named by `aria-describedby` and placed below its control; guidance placed elsewhere, or taller than the room between the panel's top and the bar, is revealed as far as the control allows |
| **IR-RL-5** (newly observed) | The inspector's sticky tabs cover controls reached backwards, in every layout (3.1). Not I4's bar; recorded for the owner, not corrected |
| Carried | RU-RL-2 to RU-RL-4; RO-1 to RO-4, separate from the checkpoint; the reliability checkpoint's six items; the mutation-script concern; optional test hardening T-1 to T-5; the typed-input assessment; the catalog assessment; A7; A8; L-2's RL-1 to RL-5; L-1 and L-3 to L-8; the one-showing recovery visibility limitation; U-1, U-2 and the optional wording refinements; A6.3b's O-1 to O-7 and L-2's final review's O-1; the review's I-1 to I-3; N1 (O6/A8); the strip limit 1.35 and the Overview limit 2.1 with its 1.40 to 1.70 watch, nothing recalibrated |

## 6. Affected files

| | Files |
|---|---|
| Changed | `apps/composer/experimental/shell/projects-home.tsx` (RU-RL-1, RU-RL-1a); `apps/composer/experimental/shell/focus-later.ts` (RL1a-D2); `apps/composer/experimental/portability/words.ts` (RL1-D1); `apps/composer/experimental/workspace/library.tsx` (I4-D3, one call); `apps/composer/scripts/check-default-artifact.mjs` (RL1-D7) |
| New | `apps/composer/experimental/workspace/sticky-clearance.ts`; `apps/composer/experimental/portability/interaction-readiness.test.ts`; `e2e/composer-interaction-readiness.spec.ts` |
| Configuration | `playwright.composer-experimental.config.ts`: the new spec in both projects' `testMatch` |
| Records | this record; [interaction-readiness-evidence/](interaction-readiness-evidence/); [A6-DECISIONS.md](A6-DECISIONS.md), section 23; [ROADMAP.md](ROADMAP.md), section 7.49 |
| Unchanged by design | `restore.ts`, `locks.ts`, `restore-rows.tsx`, `report.ts`, `save-copy.ts`, `runtime.ts`, `storage.ts`; every file under `app/` (the project registry among them); every package; the bar's markup and styles; dependencies, workflows, timeouts and thresholds |

## 7. Implementation sequence

| Step | What |
|---|---|
| 1 | This record (sections 1 to 8), A6-DECISIONS section 23 and roadmap 7.49, and the baseline evidence; no source |
| 2 | The unit tests and the browser spec, committed at code identical to `91315e9`, run there and seen to fail on the intended assertions, with their controls passing |
| 3 | The corrections: RL1a-D2 (`focus-later.ts`), RL1-D1 (`words.ts`), RU-RL-1 and RU-RL-1a in `projects-home.tsx`, I4 (`sticky-clearance.ts`, `library.tsx`), RL1-D7 |
| 4 | The new tests pass; repeated runs of the timing-sensitive tests; bounded negative controls, each removing one part in a rebuilt artifact, at both A2UI versions |
| 5 | Regression: `pnpm test`, typecheck, the experimental suite at both A2UI versions, smoke and product, agent mode, local-only and the real agent; the isolation comparison of the three artifacts at base and head; the marker checks |
| 6 | The draft pull request, exact-head CI read, and the stop at the independent acceptance checkpoint |

## 8. Acceptance matrix, planned

Evidence types: **U** unit (the real sweep, journal and registry; `focusLater` over its fake document); **FI** fault
injection into the page's own browser objects; **B** real browser against the built experimental artifact; **KB**
keyboard alone; **R** repeated; **FF** failing first; **NC** negative control.

| Criteria | Planned evidence |
|---|---|
| I4-AC1 to AC3 | B, KB, FF at 390, 360 and 768 px: the A4 review's path; a full Tab traversal forwards and backwards, each stop's sampled points and box against the bar's, and its guidance |
| I4-AC4 | B, KB at 1440, 1024 and 390 px with `withdraw-confirm` open in the Sample (FF where the baseline covers a stop) |
| I4-AC5, AC6 | B controls at 1024 and 1440 px; `sheet-next`'s primary by keyboard; the padding before, while and after a bar; axe; overflow |
| RL1-AC1 to AC5, AC7, AC8 | B, FI, FF, both design systems and both A2UI versions; Check again and Finish restoring by keyboard |
| RL1-AC6 | U: `sweepRestores` rejecting at each lock request over listed, staged and unreadable restores; every key compared |
| RL1a-AC1 | B, FI (frames on the next microtask), KB, FF, both design systems and versions |
| RL1a-AC2 | B, KB, R: 25 Enter and 25 click presses per case in the suite; evidence runs of at least 1,300 of each at the head, and at the baseline for comparison |
| RL1a-AC3, AC4 | B, FI (a delayed lock), KB, FF: Tab and script moves during Finish restoring (refusal and exception) and Remove what was copied; no-move controls |
| RL1a-AC5 | U, FF |
| IR-AC3 | NC at both A2UI versions, both design systems: no scroll padding (I4-D1); no guidance reveal (I4-D2); Check again uncaught (RL1-D2); `settle` uncaught (RL1-D3); a `catch` that says nothing (RL1-D3); the first showing uncaught (RL1-D6); no `flushSync` (E-6's order alone, RL1a-D1); the original one-frame order (RL1a-D1); no `from` (RL1a-D2) |
| IR-AC1, AC4 | The diff; the three artifacts at base and head; `check-default-artifact`; `check-experimental-deploy`; the local suites and CI at the exact head |

## 9. What was built

The code head is `150807a` (the last commit that changes code or tests); the commits after it change `docs/` only.

| Finding | Change | Where |
|---|---|---|
| **I4** | While a sticky bar (`.cl-bar`, `position: sticky`) is shown in the inspector, the panel's `scroll-padding-bottom` is the bar's height and 8 px, measured from the bar's border box when the bar or the panel changes size, when bars come or go (one measure a frame) and when focus arrives in the panel; cleared when none is shown (I4-D1). A frame after focus arrives, and when a focused control's guidance changes size, the guidance (what its `aria-describedby` names, below it, in the panel) is scrolled into view above the bar, never moving the control under the panel's top or tabs; a bar in the panel's flow drawn over a focused sticky tab, or drawn over the tabs while focus is in the bar itself, is scrolled back until it clears them, as far as it can go before it reaches the foot (I4-D2, with section 3.9) | `experimental/workspace/sticky-clearance.ts` (new: `keepClearOfStickyBar`, `useStickyClearance`); one call in `library.tsx` on the inspector panel (I4-D3). No bar, layout, style or tab order changes |
| **RU-RL-1** | One sentence pair, `RESTORE.checkStopped` (RL1-D1). Check again clears an earlier alert when it starts and, if its sweep rejects, clears the busy line and shows the alert; focus stays on Check again (RL1-D2). `settle` catches its sweep: the outcome is still said, not busy and not quiet, with the alert (RL1-D3). Both removals clear an earlier alert when the confirmed removal starts (RL1-D4). After `refused-file` and `not-restored` a rejected sweep is caught and their own alert stays (RL1-D5). Projects' first showing shows the alert if its sweep rejects (RL1-D6). The sentence's ASCII part is a `check-default-artifact` marker (RL1-D7) | `projects-home.tsx`, `words.ts`, `check-default-artifact.mjs`. Nothing is removed, finished or retried in place of a sweep; `restore.ts`, `locks.ts`, the registry and every storage reader and writer are unchanged |
| **RU-RL-1a** and the focus-stealing concern | Every focus move made when a recovery action settles goes through one helper, `settleFocus`: the controls are enabled and drawn at once (`flushSync(() => setRestoring(false))`), then `focusLater` is asked for the move after two frames (RL1a-D1), with `from` set to where the designer chose the action (the row's button, and for a removal the confirmation's button). `focusLater`'s new `from` option measures "focus has moved on" from there: focus on any other element is left where it is; still on one of `from`, or lost, it is moved (RL1a-D2, D3). Targets unchanged (RL1a-D4) | `projects-home.tsx`; `focus-later.ts` (one option; one condition changed). Without `from`, `focusLater` is unchanged |

The diff of code against the baseline: 9 files, under `apps/composer/` and `e2e/`, and the configuration's `testMatch`
(IR-AC1; the list in section 6, as planned).

## 10. Failing first

Saved in [interaction-readiness-evidence/failing-first/](interaction-readiness-evidence/failing-first/) and, for the
tests added later, in [negative-controls/](interaction-readiness-evidence/negative-controls/) (`baseline-sources-*`:
the six source files put back as at `91315e9`, the spec at the head, the experimental artifact rebuilt).

| | At | Result | What failed |
|---|---|---|---|
| Unit, `interaction-readiness.test.ts` | `91315e9`'s code (`e593fc7`; again after `98f93b6`, section 17, E-3) | **3 failed**, 13 passed | F1 (`from` is ignored: focus moved to another element is taken back) and S1, both (`RESTORE.checkStopped` is not defined). F2 to F8 and D1 at both design systems pass: `focusLater`'s existing rules and the sweep's data rules hold before the correction |
| Browser, 29 tests, A2UI 0.9.1 and 1.0 | `91315e9`'s artifact (`e593fc7`) | **21 failed**, 8 passed, in each | P1 and P2 at every width: the reached control under `sheet-next` ("Always supplied" at 803 to 821 px under the bar from 775 at 390; 771 to 789 under 731 at 360). P3 at 390 px: `tab-publish` partly under `withdraw-confirm`. P4 at 390 px: no padding. K1 to K4: no alert. K5: the rejection unhandled (a page error). A1: focus on the page body 10 of 10, after the refusal and after the exception. A3: the script and Tab moves taken back (the "none" and "key" moves pass). **Passing, as controls:** P3 at 1440 and 1024 (no stop covered at the baseline in the Sample), P4 at 1024 and 1440, K6 at both design systems, A2 at both (section 3.8) (`failing-first-summary.txt`) |
| K7 (added in `4e2f61b`) | `91315e9`'s artifact | **4 failed** of 4 | No alert: the earlier alert is kept, not inserted anew |
| K4 and P4 at 390 px as corrected in `eacad89` (section 17, E-4, E-5) | `91315e9`'s sources, rebuilt | **3 failed** of 3 in each version | At the same assertions as before the corrections of the tests: K4 no alert, P4 no padding (`run-1-at-e7d8ec5/baseline-sources-*`) |
| P3 with the control of `6aa8698` | `91315e9`'s sources, rebuilt | P3 at 1440 and 1024 **pass**; P3 at 390 **fails**, in each version | As before: the added assertion holds at 1440 and 1024 px (`run-2-i4-at-d13dad2/baseline-sources-*`) |
| P3 at 360 px and P5 (added in `150807a`) | `91315e9`'s sources, rebuilt | **5 failed** of 5 in each version | P3 at 360: `tab-publish` under the confirmation (169 to 507 px over the tab at 145 to 189), and the confirmation over the tabs with focus in it. P5 at every width: the tab under the confirmation after the wheel (1440: the tab at 57 to 89 px, the bar from 69) (`run-3-i4-at-150807a/baseline-sources-*`) |

## 11. Passing, at the head

Saved in [interaction-readiness-evidence/passing/](interaction-readiness-evidence/passing/), at `150807a`'s code and
tests against the head's artifact from `isolation/build-both.sh`.

| | Result |
|---|---|
| Unit, `interaction-readiness.test.ts` | **16 of 16**; the Composer units **2,415 of 2,415** (120 files; at the baseline 2,399 and 119, section 1) (`passing/unit-composer.txt`) |
| Browser, `composer-interaction-readiness.spec.ts`, 36 tests, both design systems, A2UI 0.9.1 and 1.0 | **36 of 36** in each A2UI version (`passing/browser-*.txt`); repeated five times (`--repeat-each=5`): **180 of 180** in each (`passing/repeat5-*.txt`). The spec's observations are kept (`passing/observations-*.jsonl`) |
| Typecheck | `pnpm -r typecheck`: 18 of 18 packages clean (`regression/pnpm-test-and-typecheck.txt`) |

What the browser tests establish, per criterion:

| | Shown by |
|---|---|
| I4-AC1 | P1 at 390 and 360 px, by keyboard alone: "Always supplied" at 726 to 744 px with `sheet-next` from 775 (390), its hint ending at 767; after Space (the hint now three lines) the checkbox at 691 to 709, the hint ending at 766. At 360: 425 to 443, the hint ending at 466 and, after Space, at 499, the bar from 731. Every sampled point is the checkbox |
| I4-AC2, AC3 | P2 at 390, 360 and 768 px: 60 stops by Tab and 60 by Shift+Tab from the new field's name, every one wholly clear of `sheet-next`, no sampled point the bar, its guidance above the bar where it fits, and none placed under the panel's sticky tabs forwards. **Backwards, some stops are under the sticky tabs**, as at the baseline (IR-RL-5, not I4's bar, and not asserted): at 390 px one stop ("Always supplied", wholly, twice in the 60), at 360 px three (two of them in part), at 768 px five (two of them wholly), in each A2UI version (`passing/observations-*.jsonl`) |
| I4-AC4 | P3 at 1440, 1024, 390 and 360 px with `withdraw-confirm` open: every stop, the confirmation's own included, wholly clear of it, and with focus in it the confirmation 8 px below the tabs (its top at 97 px at 1440 and 1024, 217 at 390, 197 at 360), not over them. Backwards at 360 px one stop (`test-in-playground`) is a third under the sticky tabs (IR-RL-5). P5 at the same widths: `tab-publish`, reached by Tab after the wheel has first drawn the confirmation over the tabs, every sampled point itself, the confirmation scrolled back to 8 px below it |
| I4-AC5 | P4 at 1024 and 1440 px: no bar, the padding untouched at every stop (`auto` computed). P4 at 390 px: the padding equals the bar's height and 8 px as the bar appears, grows (its padding changed) and shrinks, and goes at 1440 px; `sheet-primary` reached by Tab, every sampled point itself, and used by Enter (Approve opens its dialog, closed by Escape) |
| I4-AC6 | P1: no horizontal overflow at 390 and 360 px; axe (WCAG 2.0 to 2.2 A and AA tags) finds nothing in `tabpanel-design` and `sheet-next` |
| RL1-AC1 | K1: Check again by Enter under the fault: not busy, not "Checking…", the alert (`role="alert"`) with RL1-D1's sentences and next step, focus on Check again, the rows and every stored key as before, no page error; pressed again, the alert is a new element; without the fault, "Checked again.", the alert gone |
| RL1-AC2 | K2: Finish restoring by Enter returns its refusal, then the sweep's lock request rejects: the refusal's sentence in the status line, not busy, the alert, focus on Finish restoring, storage unchanged, no page error |
| RL1-AC3 | K3: Remove what was copied by keyboard, then the sweep rejects, a second unfinished restore present: the removal said, the alert, focus on Restore a copy, only the chosen restore's keys gone. K7: Remove from the list, the same, with an earlier alert inserted anew (RL1-D4) |
| RL1-AC4 | K4: Projects shown while every lock request rejects: the alert, no page error, storage unchanged apart from the project last opened (E-4); shown again without the fault: the row, no alert |
| RL1-AC5 | K5: a file that is not a copy while every lock request rejects: the refusal's own alert, not RL1-D1's, stays; not busy; no page error |
| RL1-AC6 | D1 (unit), both design systems: `sweepRestores` rejecting at its first, second and third lock request over a listed restore with its journal, a staged restore, an unreadable journal and a project that is not a restore: every stored value equal before and after, except the listed restore's journal, dropped only when the sweep reached it (its own rule) |
| RL1-AC7 | K6, no fault: "Checked again." (quiet); a refusal said with focus on Finish restoring; Remove what was copied removes and focuses Restore a copy |
| RL1-AC8 | K1 to K7 at both design systems and both A2UI versions; Check again, Finish restoring and the removals by keyboard |
| RL1a-AC1 | A1: frames answered on the next microtask; focus on Finish restoring after 10 of 10 presses of Enter after the refusal and 10 of 10 after the exception |
| RL1a-AC2 | A2: 25 Enter and 25 clicks per case in the suite; the evidence runs of section 12 |
| RL1a-AC3, AC4 | A3: the restore's lock delayed; focus moved by script (as assistive technology may, no key) or by Tab while Finish restoring (refusal and exception) or Remove what was copied is pending stays where it was moved; with no move, and with a key that moves nothing, focus goes to the target |
| RL1a-AC5 | F1 to F8 (unit, `focusLater` over its fake document): with `from`, another element is left; one of `from`, or lost, is moved; a newer move still wins; without `from`, the existing cases unchanged |
| RL1a-AC6 | A1 to A3 at both design systems and both A2UI versions |

## 12. Repeated, the timing-sensitive tests

Saved in [interaction-readiness-evidence/repeated/](interaction-readiness-evidence/repeated/). A2 with
`IR_REPEAT=400`: 400 presses of Enter and 400 clicks per design system and A2UI version, 1,600 of each, after a
returned refusal of Finish restoring, with ordinary timing and no injection.

| | Enter: focus on the page body | Click: focus on the page body |
|---|---|---|
| Baseline `91315e9` (`a2-400-at-91315e9*`) | **17 of 1,600** (0.9.1: Astryx 5, shadcn/ui 5; 1.0: 4, 3) | **1 of 1,600** (0.9.1 shadcn/ui) |
| Head, at `e7d8ec5` (`a2-400-at-head*`) | **0 of 1,600**: focus on the row's Finish restoring after every press | **0 of 1,600** |

The head run is at `e7d8ec5`. The commits after it change `sticky-clearance.ts` and the spec's I4 tests only:
`projects-home.tsx`, `focus-later.ts` and `words.ts` are byte-identical at `e7d8ec5` and at the code head. The review
recorded 22 of 1,300 at Recovery UX's head and 5 of 400 at `main`, and none of 3,800 clicks; the baseline here lost
focus on one click of 1,600.

The whole spec repeated five times at the code head (section 11) runs A1 50 times per case and A2's 50 presses five
times per case; and the second build's runs (`step-3/second-design-at-e7d8ec5/`), with identical RU-RL-1 and RU-RL-1a
code, five times more.

## 13. Negative controls

Saved in [interaction-readiness-evidence/negative-controls/](interaction-readiness-evidence/negative-controls/), with
the scripts (`controls.py`, `nc.sh`). Each browser control is one change to the head's source, applied by script, the
experimental artifact rebuilt, the tests it takes away run at **both A2UI versions** (both design systems where the
test has them), the source then restored from git and the head's artifact rebuilt; each record holds its diff, its
build's output and every result. The unit controls change the source in place and run the unit file.

| Control | What it removes | Caught by | Result (per A2UI version) |
|---|---|---|---|
| NC-U1 (unit) | `from`: "focus has moved on" measured from the ask, as at the baseline | F1 | **Caught**, 1 of 16 failed |
| NC-U2 (unit) | RL1-D1's sentence claims an outcome ("Nothing was removed.") | S1 | **Caught**, 2 of 16 |
| NC-I1 | I4-D1: no scroll padding | P1, P2, P4 (390) | **Caught**, 6 of 6 |
| NC-I2 | I4-D1: the bar observed by its content box | P4 (390), at the padding after the bar grows | **Caught**, 1 of 1 |
| NC-I3 | I4-D2: no guidance reveal | P1 (390), P2 at every width | **Caught**, 4 of 5. P1 at 360 passes: there the checkbox stands mid-panel and its hint fits above the bar unaided; P2 at 360 catches the reveal at that width (the state title's hint) |
| NC-I4 | I4-D2: no rule for a sticky tab under a bar in the flow | P5 at every width | **Caught**, 4 of 8 (P5; P3 passes, section 3.9) |
| NC-I5 | I4-D2: no rule for a confirmation over the tabs with focus in it | P3 at every width | **Caught**, 4 of 8 (P3; P5 passes) |
| NC-I6 | I4 as committed in `e7d8ec5` (the padding chosen at `focusin`; no rule for focus in the confirmation) | P3 at every width | **Caught**, 4 of 4 |
| NC-R1 | RL1-D2: Check again's sweep not caught | K1 | **Caught**, 2 of 2 |
| NC-R2 | RL1-D3: `settle`'s sweep not caught | K2, K3 | **Caught**, 4 of 4 |
| NC-R3 | RL1-D3: caught, but nothing said | K2, K3 | **Caught**, 4 of 4 |
| NC-R4 | RL1-D4: `setFailure(null)` back where it was (Remove what was copied only) | K7, at "inserted anew" | **Caught**, 2 of 2 |
| NC-R5 | RL1-D5: the sweep after a refused file not caught | K5, at the page error | **Caught**, 2 of 2 |
| NC-R6 | RL1-D6: the first showing's sweep not caught | K4 | **Caught**, 2 of 2 |
| NC-A1 | RL1a-D1: no `flushSync` (the controls enabled by an ordinary update) | A1 | **Caught**, 2 of 2 |
| NC-A2 | RL1a-D1: the baseline's order for a refusal (one frame, nothing enabled first) | A1 | **Caught**, 2 of 2 |
| NC-A3 | RL1a-D2: no `from` | A3, the script and Tab moves taken back | **Caught**, 2 of 2 |

Three runs: `run-1-at-e7d8ec5/` (every RU-RL-1 and RU-RL-1a control, and I4's against the second build; superseded
for I4: there the control "the padding whatever focus is on" survived, section 3.9), `run-2-i4-at-d13dad2/` (I4's
controls against the final build; NC-I4 survived P3) and `run-3-i4-at-150807a/` (NC-I4 and NC-I5 with P5). The
RU-RL-1 and RU-RL-1a controls were run against `e7d8ec5`, whose `projects-home.tsx`, `focus-later.ts` and `words.ts`
are those of the code head. I4's controls in `run-2-i4-at-d13dad2/` ran P3 at four widths: P3 at 360 px had been added
to the spec in the working tree while that run was in progress, after its `baseline-sources` run (P3 at three widths)
and before its first control (section 17, E-10). Between `6aa8698` and `150807a` P3 changes only by that width and
by a helper it shares with P5, its assertions the same; `sticky-clearance.ts` is the same at `d13dad2` and at the code
head.

## 14. Regression

Saved in [interaction-readiness-evidence/regression/](interaction-readiness-evidence/regression/), at `150807a`'s code
and tests. Every browser suite ran through `tools/wrapper.config.ts` (section 17, E-9), one at a time, against the
head's three artifacts that `isolation/build-both.sh` left in place; each log is headed with what it ran (smoke and
product's at `f978555`, a commit that changes `docs/` only, so the same code and tests). Nothing was rerun to pass.

| Suite | Result |
|---|---|
| `pnpm test`, every package (`pnpm-test-and-typecheck.txt`) | Every package passes: Composer **2,415** (2,399 and this branch's 16), composer-core 1,104, authority 421 and 3 skipped, block-bench 305, shadcn-renderers 107, agent 66, shadcn-form-renderers 37, composer-runner 35, replay 25, a2ui-ingest 24, worker-runtime 19, wireframe 11, agui-bridge 10, web 6, scenarios 5, contracts 2, a2ui-versions 2 |
| `pnpm -r typecheck` | 18 of 18 packages clean |
| **The complete experimental suite**, A2UI 0.9.1 (`browser-experimental-full-part1.txt`) | **854 passed** (27.5 min) |
| **The complete experimental suite**, A2UI 1.0 (`browser-experimental-full-part2.txt`) | **335 passed, 5 skipped** (13.5 min); the skips are the 1.0 project's own, as at Recovery UX |
| Both versions | **1,189 passed, 5 skipped, none failed or flaky**: Recovery UX's 1,117 and this spec's 36 in each version |
| The local demonstration (`browser-composer-local.txt`) | 69 passed |
| Smoke and product (`browser-composer-smoke.txt`) | 131 passed. Its first run stopped before any test, on a defect in the local wrapper, not in Composer (section 17, E-11; `browser-composer-smoke-wrapper-error.txt`) |
| Agent mode (`browser-composer-agent.txt`) | 90 passed |
| The experimental and local-only builds against the real local agent (`browser-composer-agent-experimental.txt`) | 10 passed |

## 15. Isolation

Saved in [interaction-readiness-evidence/isolation/](interaction-readiness-evidence/isolation/). `build-both.sh` built
the default, experimental and local-only artifacts at the head `150807a` and at the base `91315e9` (code identical to
`main` `697aa66`), in the repository's own directory, and ran the deployment checks on each (`builds.txt`, exit 0).

| | Result |
|---|---|
| Default artifact (`out`) | **Unchanged.** 30 files each; 27 byte-identical; 404.html, index.html and index.txt equal once the build id and the render key are normalised; **0 differences unexplained** (`compare-default.txt`). `check-default-artifact`: the head's 30 files are clean of 138 markers, the base's of 137; the one added is RL1-D7's |
| Deployment checks | At head and base: `check-experimental-deploy` "configs and artifact pass"; with `--local-artifact`, "out-local carries all 4 runner markers; out-experimental carries none" |
| Experimental artifact (`out-experimental`) | 58 files each. The inherited `compare-artifacts.py` leaves 9 differences unexplained (`compare-experimental.txt`, exit 1): the change renumbered one chunk (337 to 652) and the workspace module in it (22337 to 52652), and that tool pairs chunks only by name. **`pair-chunks.py`** (new; files paired by name with content hashes, the build id and the renumbered ids as placeholders, then compared module by module: a module over 50,000 characters statement by statement, with identifiers of one or two characters as placeholders) **pairs every file: 46 byte-identical, 12 differing, none alone** (`pair-experimental.txt`). Of the 12: 404.html, index.html, index.txt and chunks 14, 176, 373 and 822 are equal once those are placeholders. Chunk 113, module 57113 (`projects-home.tsx`): 14 runs, each a part of RU-RL-1's or RU-RL-1a's correction (the first showing's `catch`, `settle`'s `try`, the `quiet` condition with `chose` and `byTestId`, the `catch` after a refused file, `settleFocus` in place of the one- and two-frame moves, Check again's `try`, `chose` at Finish restoring and at the removals, `setFailure(null)` moved). Chunk 271, module 22454 (`words.ts`): one insertion, `RESTORE.checkStopped`. Chunk 547, module 19605 (`focus-later.ts`): the `from` rule. Chunk 652 (was 337), module 52652 (`library.tsx`, with `sticky-clearance.ts` inlined): its helpers, the hook with `keepClearOfStickyBar`, a declaration list moved after them, and the closing of the chunk's last module, which changed places with module 23626 (otherwise a renaming). The webpack runtime: its id-to-hash object re-ordered for 337 to 652, then one consistent renaming of one-letter identifiers, `{i↔c}` (`webpack-runtime-renumbered-experimental.txt`, exit 0; the inherited `webpack-runtime.py`, which does not know of the renumbering, fails, `webpack-runtime-experimental.txt`) |
| Local-only artifact (`out-local`) | The same with chunk 972 to 953 and module 74972 to 24953: **46 byte-identical, 12 differing, none alone** (`pair-local.txt`). Modules 57113, 22454 and 19605 differ exactly as in the experimental artifact, character for character; module 24953 by three runs (the helpers, the hook, the moved declaration list); the webpack runtime re-ordered for 972 to 953, then one consistent renaming (`webpack-runtime-renumbered-local.txt`, exit 0) |
| The new sentence | At the head, in one file of each of the experimental and local-only artifacts (chunk 271), once; nowhere at the base; nowhere in the default artifact (`explain-experimental.txt`, `explain-local.txt`, `compare-default.txt`) |

The tools copied from `recovery-ux-evidence/isolation/` differ from it only in their paths, base and marker;
`pair-chunks.py` and `webpack-runtime-renumbered.py` are new, and their outputs are kept beside the inherited tools'.

## 16. Production

Read-only, GET requests only (`production/`), as at the baseline.

| | At the baseline (23:51 UTC, `prod-start.txt`) | At the end (03:53 UTC, `prod-end.txt`) |
|---|---|---|
| Deployment serving | `a24faa66`: version `fc49c96c` at 100% (Recovery UX's merge build) | The same |
| `HOSTED_AI` | "off" | "off" |
| `/api/models` | 200, `scripted` only | The same |
| `/api/authority`, `/api/authority/health` | 404 | 404 |
| Version uploads under this branch's alias | None | One, `dc731aa3` (03:05 UTC), from the push of `f978555`: Cloudflare's Git integration uploads a preview version for every branch's push. It is not deployed |

This branch deployed, merged and activated nothing.

## 17. Departures from the plan, and own errors

Each is kept in the evidence; nothing was rerun to pass.

| | What | Disposition |
|---|---|---|
| **E-1** | **I4-D1's means, as written, cannot work in Chromium,** and the first two builds of I4 had defects that tests caught, or did not (section 3.9). The first build's padding lifted a confirmation in the flow over the tabs; the second build chose the padding at `focusin`, which Chromium dispatches after its scroll, so it applied one move late, and **no assertion caught the lift** (its control survived P3, 3 of 3 in each A2UI version) | Found in the second build's own observations and explained by a probe. The final build is I4-D1 as written, its stated means corrected, with I4-D2's added case. P3 gained a control assertion (`6aa8698`); P3 at 360 px and P5 were added (`150807a`), each run at the baseline first, and every I4 control was run again against the final build (section 13). The second build's passing runs are kept, not presented as the head's |
| **E-2** | **A host was guessed at step 1.** Before reading the records for the production host, one read-only request was sent to a host name I had assumed; the session's proxy refused it (HTTP 403) and nothing was reached | The host recorded in the closure records was then used (section 1). Recorded as an error of method; no request other than GET was sent to any host |
| **E-3** | **S1's word check matched "unfinished"** (`finished` inside a longer word), so the test forbade the sentence it requires | Fixed in `98f93b6` (whole words only), before any source change; S1 rerun at the baseline's code: the same 3 of 16 fail (`failing-first/unit-at-91315e9-after-s1-word-fix.txt`) |
| **E-4** | **K4 compared every stored value across a reload**, and a reload opens the project last opened again, which sets its `lastOpenedAt` (the workspace's behaviour, not the sweep's). At the baseline K4 fails before that comparison (no alert), so it was first seen at the head | Corrected in `eacad89`: that time is left out of the comparison, everything else compared as stored. Rerun at the baseline's sources: fails at the same assertion as before (section 10) |
| **E-5** | **P4's check that `sheet-primary` did something** missed what Approve does: it opens its own dialog | Corrected in `eacad89`: dialogs are counted too, and the dialog is closed by Escape. At the baseline P4 fails before that check (no padding) |
| **E-6** | **K7 was added after the failing-first commit** (`4e2f61b`): RL1-D4 (Remove from the list clearing an earlier alert) had no test of its own | Run at the baseline's artifact before the corrections were built: 4 of 4 fail. NC-R4 is caught by it |
| **E-7** | Test-design fixes before the failing-first commit, each observed on the first baseline runs and recorded in section 3.8: P3's overlap rule (a bar scrolled away above a control is not over it), the tabs rule (the header's controls and the tab itself are not under the tabs), K1's set-up (an unreadable journal, so that Check again is offered), A1's alert mark (only when an alert exists), A3's delay (the action's own lock only) and its Tab move (pressed until focus is on a control) | The committed tests' runs at the baseline are the ones recorded |
| **E-8** | P5's first form computed the wheel's distance from where the tabs stood at the top of the panel, before they stick, and never drew the confirmation over them: its precondition failed at every width at the head | Corrected before `150807a`: the wheel turns 20 px at a time until the confirmation first reaches the tabs, and the precondition is asserted. The first form was not committed |
| E-9 | This container's browser, as Recovery UX's E-1: every local browser run went through `tools/wrapper.config.ts` (the browser path, trace off, output outside the repository). The repository's configurations are unchanged but for the new spec's name in `testMatch` | As recorded |
| **E-10** | **The spec was edited while a control run was in progress.** P3 at 360 px was added to the spec in the working tree after `run-2-i4-at-d13dad2/`'s `baseline-sources` run had finished and before its first control was built; the controls after it ran P3 at four widths, the baseline at three. The runner uses the spec as it stands in the working tree | Recorded in section 13. P3 at 360 px and P5 were then committed (`150807a`) and run at the baseline's sources (`run-3-i4-at-150807a/`: 5 of 5 fail), with NC-I4 and NC-I5 against them. The controls' results are not affected: P3's assertions are the same at every width |
| **E-11** | **The local wrapper broke on a configuration whose project names one spec as a string.** This branch's wrapper always rebuilt each project's `testMatch` as a list (to add the new spec with `EXTRA`); Recovery UX's left projects unchanged when not narrowing. Smoke and product's first project names its spec as a string, so the first run stopped while loading the configuration, before any test (`regression/browser-composer-smoke-wrapper-error.txt`) | The wrapper now changes `testMatch` only when `ONLY` or `EXTRA` asks, and reads one pattern or a list; its copy in `tools/` is the one used. Listing then gave 131 tests for smoke and product (as at Recovery UX), 1,194 for the experimental suite (as the runs already made) and 36 for the spec. Smoke and product then ran: 131 passed. No repository file changed |

None changes what was authorized or any accepted product rule. RL1-D1 to D7 and RL1a-D1 to D4 are as written before the
code. I4-D1 is as written, its stated means corrected (E-1); I4-D2 gains one case; I4-AC4's widths gain 360 px and its
evidence P5 (section 3.9).

## 18. Retained limitations, at the head

| | As observed |
|---|---|
| **IR-RL-1** | As written: Chromium at emulated widths, emulated keyboard input. **A8's real-device and screen-reader verification (R28, N29 among them) stays mandatory and was not begun.** Announcement is evidenced by `role="alert"` and the alert's re-insertion |
| **IR-RL-2** | As written: every fault is injected into the page's own `LockManager.prototype.request`, `requestAnimationFrame`, `SubtleCrypto.prototype.digest` or a delayed lock request; none into Composer's code |
| **IR-RL-3** | As written: after a rejected sweep the rows may be out of date, and the designer is told so |
| **IR-RL-4** | As written: guidance named by `aria-describedby`, below its control, is revealed; taller than the room, as far as the control allows |
| **IR-RL-5** | As written: the inspector's sticky tabs cover controls reached backwards (Shift+Tab), in every layout. Not I4's bar; not corrected. I4-D2's cases keep a confirmation off the tabs; they do not keep the tabs off a control. *Restated at the targeted revisions (TR2-D3): understated here. On the review's walk of 70 Tabs and 90 Shift+Tabs, wholly and partly under the tabs going backwards at the head: 7, 4 at 320 × 568; 7, 3 at 360; 6, 1 at 390; 7, 10 at 768; 22, 10 at 800 × 360; 11, 12 at 844 × 390; 1, 1 at 1024; 0, 2 at 1440 (the review's section 3.6). It also happens forwards, onto `edit-name` from a scrolled panel. An SC 2.4.11 failure, material to Pilot's accessibility. **Designated by the owner a mandatory, separately authorized pre-Pilot accessibility correction; not implemented in this pull request** (A6-DECISIONS section 24)* |
| **IR-RL-6** (new) | I4 is verified with `sheet-next` and with `withdraw-confirm`. `restore-confirm` and `promote-confirm` are the same `.cl-bar`, sticky in the same panel, and take the same code path; they are not exercised separately. *Corrected (TR2-D2): of the two, only `restore-confirm` is in the inspector and on this code path (the review exercised it: as `withdraw-confirm`); `promote-confirm` is in the New composition dialog's own scroller, which the correction does not watch (section 3.1).* A confirmation with focus in it now stands 8 px below the tabs where the padding lifted it, not where the baseline left it (at 1440 and 1024 px, its top at 97 px rather than 389 or 431): wholly shown, but placed differently |
| **IR-RL-7** (new) | I4-D1 relies on the padding being in place before focus moves, because Chromium scrolls before `focusin` (section 3.9); other engines' order is not verified here (A8). *Extended at the targeted revisions (section 22.6): Chromium scrolls a text area's caret, not its box, into view (F-1); TR1-D1 is the step after it* |
| Carried | As listed in section 5 |

## 19. Exact-head CI

In the pull request's description, read from the job logs at GitHub, as Recovery UX's was: a commit recording it would
move the head away from the run.

## 20. Acceptance matrix, as observed

| Criteria | Evidence | Observed |
|---|---|---|
| I4-AC1 | B, KB, FF, NC (P1; NC-I1, NC-I3) | Met at 390 and 360 px, both versions |
| I4-AC2, AC3 | B, KB, FF, NC (P2; NC-I1, NC-I3) | Met at 390, 360 and 768 px, both versions. *Corrected (TR2-D1, section 22.4): **not met at `143e516`**. P2's single walk met them; from other panel positions the inspector's two multi-line fields were left partly under `sheet-next`, Summary's hint wholly under it, at 360, 390 and 768 px, and on the plain walk at 800 × 360 and 844 × 390 (the review's F-1; reproduced by P6 and P7 at `143e516`, section 23). As observed after TR-1: section 23* |
| I4-AC4 | B, KB, FF, NC (P3, P5; NC-I4 to NC-I6) | Met at 1440, 1024, 390 and 360 px, both versions |
| I4-AC5, AC6 | B, KB, NC (P4; NC-I2), axe, overflow | Met |
| I4-AC7 | Both A2UI versions; Chromium only | Met as bounded; A8 not begun |
| RL1-AC1 to AC5, AC7, AC8 | B, FI, KB, FF, NC (K1 to K7; NC-R1 to NC-R6) | Met at both design systems and versions |
| RL1-AC6 | U (D1) | Met |
| RL1a-AC1 | B, FI, KB, FF, NC (A1; NC-A1, NC-A2) | Met, 10 of 10 per case |
| RL1a-AC2 | B, KB, R (A2; section 12) | Met: 0 of 1,600 Enter and 0 of 1,600 clicks at the head, against 17 and 1 at the baseline |
| RL1a-AC3, AC4 | B, FI, KB, FF, NC (A3; NC-A3) | Met |
| RL1a-AC5 | U, FF, NC (F1 to F8; NC-U1) | Met |
| IR-AC1 | Diff; isolation (section 15) | Met: 9 files, as planned in section 6; the default artifact unchanged and clean of the new marker; every experimental and local-only difference is the correction, the sentence, renumbering or renaming; both deploy guards pass |
| IR-AC2 | Section 10 | Met |
| IR-AC3 | Section 13 | Met: every control caught at both A2UI versions, after P5 was added for NC-I4 |
| IR-AC4 | Sections 14, 19 | Met locally: every suite passes at the code head, logs read, nothing rerun to pass (smoke and product's first run stopped on the wrapper, E-11). Exact-head CI in the pull request's description (section 19) |

## 21. The stop

The work stops here, at the **independent acceptance checkpoint**. The draft pull request is not merged, deployed or
activated by this branch, and the work is not accepted by its author. A7 and A8 are not begun; A8's real-device and
screen-reader verification remains mandatory. The reliability checkpoint, RO-1 to RO-4, historical evidence and the
catalogs are untouched.

## 22. Targeted revisions, after the independent review

Written before any code or test of the revision, as sections 1 to 8 were; what was done and observed follows from
section 23. The owner's direction is [A6-DECISIONS.md](A6-DECISIONS.md), section 24.

### 22.1 The review, and what the owner directed

The independent review of the pull request at `143e516` is
[../interaction-readiness-review/REVIEW.md](../interaction-readiness-review/REVIEW.md), `fad47fb` on
`claude/gallant-ramanujan-ysz280`: **TARGETED REVISIONS REQUIRED**, one material finding (F-1, in I4), two required
revisions (TR-1, TR-2), and everything else it was asked to verify holding. It is preserved unedited in this branch
(`a27bce7`): 145 files, 144 of 144 checksums, its tree (`5a0a1390…`) equal to the review's.

The owner directed TR-1 and TR-2; accepted the review's conclusions on RU-RL-1, RU-RL-1a and RL1a-D3, which are not
reopened; designated **IR-RL-5 a mandatory, separately authorized pre-Pilot accessibility correction, not implemented
in this pull request**; preserved every other deferred finding, reliability observation, A8 obligation and performance
threshold; and set the stop at **targeted independent acceptance**, with the pull request in draft and no merge,
deployment, activation or later increment authorized.

### 22.2 F-1, reconciled with the source

**What the review observed** (its section 3.4). The inspector's two multi-line fields, the composition's Summary
(`edit-summary`, three rows, described by its hint "One or two sentences: what the screen is for.") and a state's
description (`state-description-input`, two rows, described by nothing), reached by one Tab from the control before
each (`edit-name`; `state-title-input`, whose Apply is disabled until the title changes) while the field straddles
the line the scroll padding keeps clear, are left 7 to 53 per cent under `sheet-next`, and Summary's hint wholly under
it: 3 landings of about 610 single Tabs at each of 360 × 800 and 390 × 844, 2 at 768 × 1024, 4 at 844 × 390. At
800 × 360 and 844 × 390 the plain walk from the new field's name meets it with no scrolling by hand (`edit-summary`
74 and 89 per cent shown).

**The browser's part.** Chromium scrolls a newly focused input or button until its box is clear of the scroll
padding; for a text area it scrolls the caret into view, not the box (the review's
`outputs/i4/textarea-focus-scroll.txt`, outside Composer). So I4-D1's padding clears the field's first line, not the
field. This is the second dependence of I4 on the engine's own scrolling; the first is IR-RL-7.

**The module's part, read at `143e516`** (`sticky-clearance.ts`, `reveal()`, lines 91 to 128). A frame after focus
arrives, `reveal()` compares the focused control's box with the bar's:

1. Focus in the bar: the case of a confirmation lifted over the tabs (unaffected here).
2. **The control and the bar overlap** (lines 110 to 117). The comment there says a control in the panel's flow "is
   kept clear of a bar at the foot by the scroll padding", so an overlap must be a sticky tab under a bar in the flow;
   the panel is scrolled back by at most `travel`, the distance from the bar's bottom to the panel's foot. For a bar
   at the foot `travel` is 0, so nothing moves, and the function returns. **For a text area the premise is false**:
   the padding does not keep it clear, the overlap is with a bar at the foot, and the branch does nothing.
3. The bar wholly above the control: return.
4. The control wholly above the bar: its guidance below it, where it fits, is scrolled into view above the bar. A
   straddling field never reaches this step, so Summary's hint is never considered.

So the review's mechanism is confirmed in the source, and the remedy is in step 2 alone.

**The candidate's test.** P2 walks once from one position, at 390, 360 and 768 px; on that walk the text areas arrive
from wholly out of view, where Chromium centres them. No test varied the position before the Tab or ran at a short
viewport (the review's T-5).

**Other text areas.** The inspector has one more, the Examples tab's JSON field (`data-form.tsx`, eight rows), on no
walk the review or the candidate made. The correction is not specific to the two fields, so it applies there too;
P6 and P7 do not exercise it (22.6).

### 22.3 TR-1: decisions

| | Decision |
|---|---|
| **TR1-D1** | In `reveal()`, when the focused control overlaps the bar **and the bar is at the panel's foot** (`travel` 0 or less: it cannot move down), the panel is scrolled on just enough for the control's box, and the guidance below it, to end 8 px above the bar (the gap I4-D1 and I4-D2 use); never so far that the control's top passes under the panel's tabs (or, with none, its content's top). Taller than the room, the control's top is kept and the rest is shown as far as it goes (as IR-RL-4 for guidance). When the bar is in the flow above the foot (`travel` above 0), the existing scroll back for a sticky tab under it is unchanged. Step 1 (focus in the bar) and step 3 (the bar above the control) are unchanged; so is step 4 for a control wholly above the bar |
| **TR1-D2** | It applies however focus arrived, as I4-D2's guidance reveal already does: by Tab, by script, or by a tap or click on the part of a field shown above the bar, which then moves up by the part that was under the bar. The module cannot tell how focus arrived (a text field matches `:focus-visible` whichever way), and a field partly under a bar is the same obstruction to a pointer user who is about to type. *Corrected at the second targeted revisions (section 24.5, R-5): TR1-D2 considered only fields. With a control that acts on a click, the move made a frame after a mouse press took the control from under the pointer before the release, and the click was lost (F-2, at `a520dda`), as the guidance step had since `143e516` (F-3). Since `81f3af79` no move is made while a pointer's press is under way; it is made once the press is over (TR3-D1, section 25)* |
| **TR1-D3** | Only `sticky-clearance.ts` changes for TR-1: no layout, style, markup, tab order or bar change, as the review requires. The scroll padding (I4-D1) stays the means for every other control; TR1-D1 is the step after it for a control the browser leaves under the bar |
| **TR1-D4** | IR-RL-5 is not touched: the new step never moves a control under the tabs, and nothing is added for the tabs' own case. Its counts are measured again with the review's own probe (22.5, TR1-AC4) |

### 22.4 TR-2: scope

| | What is corrected, and how |
|---|---|
| **TR2-D1** | The record, by addition: the acceptance matrix (section 20) says I4-AC2 and I4-AC3 were met at `143e516`; they were not (F-1). Marked where it stands, with the observed state at `143e516` and after TR-1 recorded in the sections that follow. Nothing already written is removed |
| **TR2-D2** | The record, by addition: section 3.1 and IR-RL-6 (section 18) say `promote-confirm` is a sticky `.cl-bar` in the inspector, on the same code path. It is in the New composition dialog (`new-composition-dialog`), in its own scroller (`nc-blocks`), which the hook does not watch; the review observed no obstruction there. Marked where each stands |
| **TR2-D3** | The record, by addition: IR-RL-5's figures (sections 3.1 and 18) understate it; the review's counts (its section 3.6), its forward case onto `edit-name`, and the owner's designation are recorded with it |
| **TR2-D4** | Code commentary in `sticky-clearance.ts`: the module header's statement that `promote-confirm` is a bar of the inspector, and `reveal()`'s comment that the padding keeps a control in the flow clear of a bar at the foot. Rewritten to say what the code does |
| **TR2-D5** | The two other comment errors the review identified (its section 7.4): `projects-home.tsx` says Check again "is never disabled", where it is disabled while another action runs; the unit file's header says "F1 to F6" of its eight focus tests. Comment-only; the compiled chunk of `projects-home.tsx` is shown to be unchanged (TR2-AC3) |

### 22.5 Acceptance criteria, separate for each revision

Evidence types as in section 8.

| | Criterion |
|---|---|
| **TR1-AC1** | At 360 × 800, 390 × 844 and 768 × 1024 (portrait) and 800 × 360 and 844 × 390 (landscape), at both A2UI versions: from every panel position 20 px apart at which the control before the field is wholly shown and the field is not wholly clear of the bar's 8 px line but begins above the panel's foot, focus put on that control without scrolling (as a tap does) and one Tab: `edit-summary` (from `edit-name`) and `state-description-input` (from `state-title-input`) are wholly clear of `sheet-next` (no sampled point is the bar; no overlap), not under the tabs; and Summary's hint ends above the bar wherever it fits with the field between the tabs and the bar. Each size and field has at least one such position (P6) |
| **TR1-AC2** | At 800 × 360 and 844 × 390, at both A2UI versions: the keyboard walk from the new field's name, forwards and backwards, as P2: every control reached is wholly above `sheet-next`, and its guidance ends above it where it fits (P7) |
| **TR1-AC3** | Failing first and negative controls: P6 and P7 fail at `143e516`'s code on those assertions, at both versions. With TR1-D1 removed in a rebuilt artifact (NC-T1) they fail again; with TR1-D1 clearing the field but not its guidance (NC-T2), P6 fails on Summary's hint. Both versions. *Amended after observing (section 23.9, E-12): NC-T2 survived, equivalent in effect (the existing guidance step shows the hint a frame later), shown by two probes; NC-T3 (the field cleared, no guidance revealed) added, and caught by P6* |
| **TR1-AC4** | IR-RL-5 is not added to: the review's walk (its probe's Q1, unedited, at its eight sizes) run at the revised head, at `143e516` and at `main`; the stops under the tabs, wholly and in part, are not higher at the revised head than at `143e516` at any size. The review's single-Tab search (Q5) at its four sizes is run again: no landing under the bar |
| **TR1-AC5** | Controls: P1 to P5 and every other test of the spec pass unchanged at both versions, once and five times over; at 1024 × 768 and 1440 × 900 no padding is set and no stop is moved (P4) |
| **TR1-AC6** | Scope: in source, `sticky-clearance.ts` only (with TR2-D5's comments); the default artifact unchanged; the experimental and local-only artifacts differ from `143e516`'s only in the chunk that holds the module (and the build's renumbering) |
| **TR2-AC1** | I4-AC2 and I4-AC3 recorded as observed at `143e516` (not met) and after TR-1; section 20 marked where it stands |
| **TR2-AC2** | The `promote-confirm` statements (sections 3.1 and 18, the module's header) and `reveal()`'s comment corrected; IR-RL-5 restated with the review's counts and the owner's designation |
| **TR2-AC3** | TR2-D5's comments corrected; the compiled chunk of `projects-home.tsx` byte-identical to `143e516`'s |
| **TR-AC4** | Regression and CI: `pnpm test`, typecheck, every browser suite locally; the evidence manifests verified, the review's 144 of 144; exact-head CI read from the job logs; the performance thresholds unchanged and nothing recalibrated |

### 22.6 Retained, and added

- **IR-RL-1** (A8) unchanged and mandatory. The review's three additions for A8 (its section 11) are carried: other
  engines' scroll to a focused control, including a text area under a scroll padding; RL1a-D3 where a click does not
  focus and with a screen reader's reading cursor; announcement.
- **IR-RL-7** gains F-1's mechanism: TR1-D1 is the step after the browser's own scroll; in an engine that scrolls a
  text area's box, the step finds nothing to do; one that scrolls neither box nor caret clear is A8's to find.
- **IR-RL-8** (new): TR1-D1 is general, but only the two fields of the review's walk are tested; the Examples tab's
  JSON field (eight rows) is not. At a short viewport it may be taller than the room between the tabs and the bar;
  then its top is kept and the rest shown as far as it goes. *Added at the second targeted revisions (section 24.5): the
  second review exercised `example-json`: cleared wherever it fits at every size the increment names and at the two
  landscape sizes; under about 350 px of height its top is kept and the line being edited is shown. Not reopened;
  still not exercised by this increment's tests (section 24.6)*
- **IR-RL-5**: the owner's designation (22.1). Not corrected here.
- IR-RL-2 to IR-RL-4 and IR-RL-6 as written (IR-RL-6 with TR2-D2's correction); every deferred obligation of section 21
  and of the review's section 11 preserved.

### 22.7 Sequence

| Step | What |
|---|---|
| R1 | This section, A6-DECISIONS section 24 and roadmap 7.50; no source |
| R2 | P6 and P7 (and the two landscape sizes in the spec's table), committed at code identical to `143e516`, run against `143e516`'s experimental artifact at both A2UI versions, and seen to fail on the intended assertions |
| R3 | TR1-D1 and TR2-D4/D5 in source; TR2-D1 to D3 in the record |
| R4 | P6 and P7 pass; the spec at both versions once and five times over; NC-T1 and NC-T2 at both versions; the review's Q1 and Q5 at the revised head, `143e516` and `main` |
| R5 | Regression (every suite), isolation against `143e516` and `91315e9`, the evidence manifests, production read (GET only), the push, exact-head CI read into the pull request's description; the stop at targeted independent acceptance |

## 23. Targeted revisions: what was done and observed

The revised code head is `9aca42de`, the last commit that changes code or tests; the commits after it change `docs/`
only. Evidence in [interaction-readiness-evidence/revisions/](interaction-readiness-evidence/revisions/).

### 23.1 What was built

| Revision | Change | Where |
|---|---|---|
| **TR-1** | TR1-D1 as written. In `reveal()`, the overlap of the focused control and the bar is computed once; while the bar stands in the flow above the foot (`travel` above 0) the scroll back for a sticky tab under it is as before; when the bar is at the foot, the step goes on to the guidance step, with the control's own bottom added to what must end 8 px above the bar, capped as before so that the control's top never passes under the tabs. A control wholly above or wholly below the bar is treated as before | `sticky-clearance.ts` (23 lines added, 11 removed, comments included) |
| **TR-2**, code | The module header: the approval section's two confirmations named, and `promote-confirm` placed in the New composition dialog's own scroller, which the module does not watch; the third measure (TR1-D1) described. `reveal()`'s comment on the overlap: what the code does. `projects-home.tsx`: Check again is disabled while another recovery action runs, not while its own check does. The unit file's header: F1 to F8 | `sticky-clearance.ts`; `projects-home.tsx` and `interaction-readiness.test.ts`, comment only |
| **TR-2**, record | Section 20's I4-AC2 and I4-AC3 marked not met at `143e516`; section 3.1 and IR-RL-6 marked on `promote-confirm`; section 3.1 and IR-RL-5 restated with the review's counts and the owner's designation; IR-RL-7 extended. Each a marked addition beside what stood; nothing removed | This record |
| Tests | P6 and P7, and the two landscape sizes in the spec's table (section 22.5) | `e2e/composer-interaction-readiness.spec.ts` |

The diff of code against `143e516`: those four files. No layout, style, markup, tab-order, bar or recovery change.

### 23.2 Failing first

The spec committed with P6 and P7 (`411908d`, code identical to `143e516`), run against `143e516`'s experimental
artifact, rebuilt (`revisions/failing-first/`):

| | A2UI 0.9.1 | A2UI 1.0 | What failed |
|---|---|---|---|
| P6, five sizes | **5 failed** of 5 | **5 failed** of 5 | 26 of 63 single Tabs per version left the field under `sheet-next`: Summary from 3 of its 6 positions at every size; the state's description from 1 (800 × 360) to 3. At 360 × 800, Summary at 671 to 754 px against the bar from 731 (the review's own figure), and at 691 to 774; at 390 × 844, 736 to 819 against 775. Each a sampled point on the bar or an overlap |
| P7, two sizes | **2 failed** of 2 | **2 failed** of 2 | Summary at 229 to 312 px against the bar from 291 (800 × 360) and at 247 to 330 against 321 (844 × 390), its hint ending at 334 and 352 |

Identical at the two versions. The first run of the spec, before it was committed and identical to it, failed the same
way and is kept (`trial-1-*`). Summary's hint is not reached by P6's assertions at `143e516`, because the field itself
overlaps the bar first; that the hint assertion catches a missing reveal is shown by NC-T3 (23.4).

### 23.3 Passing, and repeated

At the revised head, both A2UI versions (`revisions/passing/`):

| | A2UI 0.9.1 | A2UI 1.0 |
|---|---|---|
| The spec, once (P1 to P7, K1 to K7, A1 to A3) | **43 passed** | **43 passed** |
| The spec, five times over (`--repeat-each=5`) | **215 passed** | **215 passed** |

- **P6** (TR1-AC1): 63 positions per version with the field across the bar's line, at least five per field and size;
  none left the field on the bar or under the tabs. Each field, and Summary's hint, ends at least 8 px above the bar
  but one: at 390 × 844 from 1,960 px the state's description already stood 1.7 px above the bar before the Tab, and
  the browser did not move it. It does not overlap the bar, so TR1-D1 does not act (as written); it is wholly shown,
  and its focus indicator is its border colour, inside its box. *Corrected at the second targeted revisions (section
  24.5, R-3 and R-4): the field's focus indicator is not its border colour alone. Focused from the keyboard it also
  carries the global `:focus-visible` outline (2 px, solid, offset 2 px), whose lower side lies 2 to 4 px below the
  box; at that position (gap 1.67 px) the ring's lower side is wholly under the bar, three sides and the border colour
  in view. The case meets the criteria as written (I4-AC2, TR1-AC1) and is one of a band (N-5: nine positions at
  360 × 800 and at 390 × 844, eight at 320 × 568 and at 768 × 1024; section 25.6). "Each field, and Summary's hint,
  ends at least 8 px above the bar but one" is true of P6's 63 positions only: a pixel at a time, the state's
  description is left inside the 8 px line at those positions (N-5, unchanged), and Summary's hint was hidden under
  the bar at one position at each landscape size (F-4, corrected by TR-4; section 25)*
- **P7** (TR1-AC2): at 800 × 360 Summary at 177 to 260 px, its hint ending at 282, the bar from 291; at 844 × 390 at
  207 to 290, the hint at 312, the bar from 321. Every other stop, forwards and backwards, as before.
- **P1 to P5** (TR1-AC5) pass unchanged, P4 included (no padding and no move at 1024 × 768 and 1440 × 900).

### 23.4 Negative controls

Each one change to the revised head's source, applied by script (`revisions/tools/controls-rev.py`, and for I4's
earlier controls the unchanged `negative-controls/controls.py`), the experimental artifact rebuilt, the tests named run
at both A2UI versions, the source restored from git and the head's artifact rebuilt (`revisions/tools/nc-rev.sh`;
`revisions/negative-controls/`):

| Control | What it removes | Tests | Result (each A2UI version) |
|---|---|---|---|
| **NC-T1** | TR1-D1: the module as at `143e516` | P6, P7 | **Caught**, 7 of 7 failed |
| **NC-T2** | TR1-D1's guidance: in the overlap case only the control is cleared | P6 | **Survived**, 5 of 5 passed. Equivalent in effect (below; E-12) |
| **NC-T3** (added after NC-T2) | No guidance revealed, TR1-D1's move of the control kept | P6, P1 | **Caught**, 6 of 7 failed: P6 at every size (Summary at 640 to 723 px, its hint ending at 745 under the bar from 731, at 360 × 800), P1 at 390 × 844 |
| Probe A (not a control) | TR1-D1 as built, without the reveal asked for when watched guidance reports a size | P6 | 5 of 5 passed: TR-1 does not depend on that second reveal |
| Probe B (not a control) | NC-T2's change, and the same reveal taken away | P6 | 5 of 5 failed, on Summary's hint |
| NC-I1 | I4-D1: no scroll padding | P1, P2, P4 at 390 | **Caught**, by P4 only: 1 failed, 5 passed (at `150807a`: 6 failed) |
| NC-I2 | I4-D1: the bar observed by its content box | P4 at 390 | **Caught**, 1 of 1 |
| NC-I3 | I4-D2: no guidance reveal (which now also removes TR1-D1's move) | P1, P2 | **Caught**, 4 of 5: P1 at 390 and P2 at every width (P1 at 360 passes, as at `150807a`) |
| NC-I4 | I4-D2: no rule for a bar in the flow over a focused tab | P3, P5 | **Caught**, by P5 at every width (4 failed, 4 passed), as at `150807a` |
| NC-I5 | I4-D2: no rule for a confirmation over the tabs with focus in it | P3, P5 | **Caught**, by P3 at every width (4 failed, 4 passed), as at `150807a` |

**NC-T2 survived, and why.** When focus arrives, the module starts observing the control's guidance; the observer's
first report comes in the same frame, after the step has run, and asks for the step again on the next frame. By then
the control has been cleared, so it no longer overlaps the bar, and the existing guidance step (I4-D2) shows the hint.
The end state is the same, reached in two moves a frame apart rather than one. Probe B, with that second reveal taken
away, fails P6 on the hint; probe A, TR1-D1 as built without it, passes. So NC-T2 is equivalent in effect in
Chromium, and TR1-D1 clears the field and its guidance in one move without relying on it. TR1-AC3 named NC-T2 as a
control P6 would catch: that prediction was wrong (E-12), and NC-T3 was added after observing it.

**NC-I1 is now caught by P4 alone.** With TR1-D1 in place, a control the browser leaves under the bar for want of the
padding is scrolled clear a frame later, so P1 and P2 no longer see the padding's absence. P4, which asserts the
padding, still does. The padding stays the means: it places a control clear in the browser's own scroll, before
`focusin`, with no second movement; TR1-D1 is the step after it, for what the padding cannot clear.

### 23.5 IR-RL-5 and the review's probe (TR1-AC4)

The review's probe (`interaction-readiness-review/probes/zz-review-ir.spec.ts` and its configuration, copied unedited
into the working tree for the runs, not committed, and removed after), parts Q1 and Q5, at the revised head, at
`143e516` and at `91315e9` (main's code), each artifact from `revisions/tools/build-three.sh`, served from its own
directory (`revisions/review-probe/`, `revisions/tools/probe-rev.sh`; the table by `revisions/tools/q1-compare.py`).

**Q1, the review's walk at its eight sizes, both A2UI versions** (identical at the two):

| Size | By Shift+Tab, under the tabs (wholly, partly): `main` · `143e516` · revised | Under the bar, both ways: `main` · `143e516` · revised |
|---|---|---|
| 320 × 568 | 6, 7 · 7, 4 · **7, 4** | 14, 6 · 0, 0 · **0, 0** |
| 360 × 800 | 6, 6 · 7, 3 · **7, 3** | 8, 1 · 0, 0 · **0, 0** |
| 390 × 844 | 3, 11 · 6, 1 · **6, 1** | 1, 8 · 0, 0 · **0, 0** |
| 768 × 1024 | 3, 9 · 7, 10 · **7, 10** | 11, 6 · 0, 0 · **0, 0** |
| 800 × 360 | 10, 13 · 22, 10 · **22, 10** | 14, 7 · 0, 2 · **0, 0** |
| 844 × 390 | 10, 13 · 11, 12 · **11, 12** | 8, 16 · 0, 2 · **0, 0** |
| 1024 × 768 | 1, 1 · 1, 1 · **1, 1** | 0, 0 · 0, 0 · **0, 0** |
| 1440 × 900 | 0, 2 · 0, 2 · **0, 2** | 0, 0 · 0, 0 · **0, 0** |

- **IR-RL-5 is not added to.** The stops under the tabs at the revised head equal `143e516`'s at every size, in each
  direction (by Tab: none under the tabs at any of the three), at both versions.
- The counts at `main` and `143e516` are the review's, to the stop (its section 3.6), in this environment.
- The review's own assertion on Q1 (no stop under a sticky bar, either way) passes at every size at the revised head:
  16 of 16. At `143e516` it failed at 800 × 360 and 844 × 390 (the review's `probe-as-published-at-head.txt`).

**Q5, one Tab from every wheel position and every control shown there, A2UI 0.9.1:**

| Size | Single Tabs (the same at each artifact) | Landed under the bar: `main` · `143e516` · revised | Under the tabs only: `143e516` · revised |
|---|---|---|---|
| 360 × 800 | 611 | 62 · 3 · **0** | 6 · 6 |
| 390 × 844 | 606 | 64 · 3 · **0** | 6 · 6 |
| 768 × 1024 | 565 | not run (as by the review) · 2 · **0** | 7 · 7 |
| 844 × 390 | 416 | not run (as by the review) · 4 · **0** | 7 · 7 |

At `143e516` every landing under the bar was one of the two text areas, Summary's with its hint hidden; at the revised
head there is none (`q5-compare.txt`). What remains not clear is IR-RL-5's forward case: `edit-name` reached under
the tabs, 6 times at each size, and `new-field-cancel` once at 768 × 1024 and 844 × 390, as at `143e516`. The counts
at `main` and `143e516` are the review's (its section 3.4), in this environment.

### 23.6 Regression

Saved in [interaction-readiness-evidence/revisions/regression/](interaction-readiness-evidence/revisions/regression/),
at `0a74521`'s code and tests (a commit after the revised code head that changes `docs/` only, so `9aca42de`'s code
and tests). Every browser suite ran through `tools/wrapper.config.ts`, one at a time, against the revised head's three
artifacts that `revisions/tools/build-three.sh` left in place (`revisions/tools/regress-rev.sh`); each log is headed
with what it ran. Nothing was rerun to pass.

| Suite | Result |
|---|---|
| `pnpm test`, every package (`pnpm-test-and-typecheck.txt`) | Every package passes, each with section 14's count: Composer **2,415**, composer-core 1,104, authority 421 and 3 skipped, block-bench 305, shadcn-renderers 107, agent 66, shadcn-form-renderers 37, composer-runner 35, replay 25, a2ui-ingest 24, worker-runtime 19, wireframe 11, agui-bridge 10, web 6, scenarios 5, contracts 2, a2ui-versions 2. The revisions add no unit test (TR1-D4) |
| `pnpm -r typecheck` | 18 of 18 packages clean |
| **The complete experimental suite**, A2UI 0.9.1 (`browser-experimental-full-part1.txt`) | **861 passed** (29.0 min): section 14's 854, and P6 at five sizes and P7 at two |
| **The complete experimental suite**, A2UI 1.0 (`browser-experimental-full-part2.txt`) | **342 passed, 5 skipped** (14.8 min): section 14's 335 and the same seven; the five skips are the 1.0 project's own, the same five tests as in section 14 |
| Both versions | **1,203 passed, 5 skipped, none failed or flaky** |
| The local demonstration (`browser-composer-local.txt`) | 69 passed |
| Smoke and product (`browser-composer-smoke.txt`) | 131 passed |
| Agent mode (`browser-composer-agent.txt`) | 90 passed |
| The experimental and local-only builds against the real local agent (`browser-composer-agent-experimental.txt`) | 10 passed |

Against `143e516`, the revisions change four files of code and tests (23.1); no performance threshold is touched and
nothing is recalibrated.

### 23.7 Isolation

The default, experimental and local-only artifacts built at the revised head, at `143e516` and at `91315e9`, in the
repository's own directory, the deployment checks run on each (`revisions/isolation/builds.txt`), and compared with
the tools in `isolation/` (`revisions/isolation/`):

| | Against `143e516` | Against `91315e9` (main's code) |
|---|---|---|
| Default artifact | **Unchanged**: 30 files, 0 differences unexplained (`compare-default-143e516.txt`) | **Unchanged**: 0 differences unexplained (`compare-default-91315e9.txt`) |
| `check-default-artifact` | 30 files clean of 138 markers at the revised head and at `143e516` | 137 at the base, as before |
| Experimental artifact | 58 files: **51 byte-identical, 7 differing, none alone, no renumbering** (`pair-experimental-143e516.txt`). Chunk 652, module 52652 (`library.tsx` with `sticky-clearance.ts`): three runs, each TR1-D1's (the overlap computed once and the `travel` condition; `!overlaps` in the return; the control's bottom pushed). 404.html, index.html, index.txt and chunks 373 and 822 equal once content hashes are placeholders. The webpack runtime: one consistent renaming, `{i↔d}` (`webpack-runtime-experimental-143e516.txt`, exit 0). **Chunk 113 (`projects-home.tsx`) byte-identical** (TR2-AC3) | **46 byte-identical, 12 differing, none alone**, with 337 renumbered 652 and 22337 52652, the same twelve files as at `150807a` (`pair-experimental-91315e9.txt`); the runtime re-ordered for 337 to 652, then one consistent renaming (`webpack-runtime-renumbered-experimental-91315e9.txt`, exit 0) |
| Local-only artifact | The same: 51 byte-identical, 7 differing, none alone; module 24953 by the same three runs; the runtime equal once hashes are placeholders (`pair-local-143e516.txt`) | 46 byte-identical, 12 differing, none alone, with 972 renumbered 953 and 74972 24953 (`pair-local-91315e9.txt`; `webpack-runtime-renumbered-local-91315e9.txt`, exit 0) |
| Deployment checks | At all three: `check-experimental-deploy` "configs and artifact pass"; with `--local-artifact`, "out-local carries all 4 runner markers; out-experimental carries none" | |
| The sentence of RL1-D7 | In chunk 271 of the experimental and local-only artifacts, once, at the revised head; nowhere at the base; nowhere in the default artifact (`explain-*-91315e9.txt`) | |

### 23.8 Production

Read-only, GET requests only, through `tools/cf.sh` (`revisions/production/`).

| | At the start of the revisions (14:04 UTC, `prod-revisions-start.txt`) | Before the push (15:03 UTC, `prod-revisions-end.txt`) |
|---|---|---|
| Deployment serving | `a24faa66`: version `fc49c96c` at 100% (Recovery UX's merge build), as at section 16's end | The same |
| `HOSTED_AI` | "off" | "off" |
| `/api/models` | 200, `scripted` only | The same |
| `/api/authority`, `/api/authority/health` | 404 | 404 |
| Version uploads since section 16 | `857e3d02` (03:56 UTC) under this branch's alias, from the push of `143e516`; `6ba44e9d` (08:42 UTC) under the review's branch's alias. Cloudflare's Git integration uploads a preview version for every branch's push; neither is deployed | None new: the same two |

The first attempt at the start passed `cf.sh` a short version id where it takes the full one: its reading of the
version's bindings failed (a Python traceback), and its other readings are as in the rerun ten seconds later; its
output is kept (`prod-revisions-start-short-version-id.txt`). A reading
after the push and exact-head CI is in the pull request's description. The revisions deployed, merged and activated
nothing.

### 23.9 Departures, and own errors

| | What | Disposition |
|---|---|---|
| **E-12** | **NC-T2 was predicted to be caught and was not.** TR1-AC3 named it as the control P6 would catch on Summary's hint. It survives because the guidance observer's first report asks for the step again a frame later, and the existing guidance step then shows the hint (23.4) | Kept as run. Explained by two probes, each run at both versions. NC-T3 added after observing it, and caught. TR1-AC3 is marked where it stands; nothing removed |
| E-13 | P6 places the panel by setting its scroll position, where the review's search turned the wheel: the module does not listen for scrolling, and the wheel leaves the panel in the same place. Each position is checked again once focus is on the control before the field, and a position the module has moved is not counted (none was) | As written in the test's own comment |
| E-14 | The two NC-T2 probes take away a reveal the product relies on (I4-D2's reveal when guidance changes size); they are probes of a mechanism, not controls of a decision, and are listed apart from them | As recorded |

None changes what was directed or any accepted rule. TR1-D1 to D4 and TR2-D1 to D5 are as written before the code.

### 23.10 Acceptance matrix for the revisions, as observed

| Criteria | Evidence | Observed |
|---|---|---|
| TR1-AC1 | B, KB, FF, NC (P6; NC-T1, NC-T3) | **Met** at 360 × 800, 390 × 844, 768 × 1024, 800 × 360 and 844 × 390, both versions: 63 positions per version, none on the bar or under the tabs; Summary's hint above the bar wherever it fits |
| TR1-AC2 | B, KB, FF, NC (P7; NC-T1) | **Met** at 800 × 360 and 844 × 390, both versions |
| TR1-AC3 | FF, NC (23.2, 23.4) | **Met as amended**: P6 and P7 fail at `143e516` at both versions; NC-T1 and NC-T3 caught at both versions. NC-T2 survived, equivalent in effect, explained by two probes (E-12) |
| TR1-AC4 | The review's probe (23.5) | **Met**: on the review's Q1 the stops under the tabs equal `143e516`'s at every size, in each direction, at both versions (none higher); its assertion passes 16 of 16; on Q5, no landing under the bar at any of its four sizes |
| TR1-AC5 | B (23.3) | **Met**: P1 to P5 and every other test pass, once and five times over, both versions |
| TR1-AC6 | Diff; isolation (23.7) | **Met**: `sticky-clearance.ts` alone in source, with TR2-D5's comments; the default artifact unchanged; against `143e516` only module 52652 (24953 local-only) differs, by TR1-D1's three runs |
| TR2-AC1 | This record | **Met**: section 20 marked; I4-AC2 and I4-AC3 as observed at `143e516` (not met) and after TR-1 (P6, P7, Q1, Q5: met) |
| TR2-AC2 | This record; the module | **Met**: sections 3.1 and 18 and the module's header corrected on `promote-confirm`; `reveal()`'s comment; IR-RL-5 restated with the owner's designation |
| TR2-AC3 | Isolation (23.7) | **Met**: both comments corrected; chunk 113 byte-identical to `143e516`'s |
| TR-AC4 | 23.6, 23.7; CI in the pull request | **Met locally**: `pnpm test` and typecheck pass; every browser suite passes, the experimental suite 1,203 and 5 skipped, none failed or flaky (23.6); the review's 144 of 144 verified (`a27bce7`); the performance thresholds untouched. The evidence manifests at the head and exact-head CI are read after this record is committed, and are in the pull request's description |
| I4-AC2, I4-AC3 (TR2-D1) | P2, P6, P7, the review's Q1 and Q5 | **Not met at `143e516`; met at the revised head** at 390, 360 and 768 px, and at 800 × 360 and 844 × 390. *Corrected at the second targeted revisions (section 24.5, R-4): at the revised head (`a520dda`) I4-AC3 is met but for F-4, Summary's hint under the bar at one whole-pixel position at each landscape size (corrected by TR-4, P8); and a control pressed with a mouse near the bar was moved before the release (F-2, F-3; corrected by TR-3, P9). Sections 25.4 and 25.11* |

### 23.11 Retained, at the revised head

- **IR-RL-1** (A8): unchanged and mandatory, with the review's three additions; not begun.
- **IR-RL-5**: designated by the owner a mandatory, separately authorized pre-Pilot accessibility correction. Not
  corrected; not added to (23.5).
- **IR-RL-7**, extended; **IR-RL-8**, new (section 22.6): the Examples tab's JSON field is not exercised.
- IR-RL-2 to IR-RL-4 and IR-RL-6 (as corrected) as written. The review's N-1 to N-4, D3-1, T-1 to T-6 (T-5 now met by
  P6 and P7), P-1 and G-1; RO-1 to RO-4 and the reliability checkpoint's six items; RU-RL-2 to RU-RL-4; every other
  obligation of section 21 and of the review's section 11; the performance thresholds (strip 1.35; Overview 2.1 with
  its 1.40 to 1.70 watch range), nothing recalibrated.

### 23.12 The stop

The work stops here, at **targeted independent acceptance**. The pull request stays in draft; it is not merged,
deployed or activated, and the revisions are not accepted by their author. RU-RL-1, RU-RL-1a and RL1a-D3 were not
reopened. IR-RL-5 is not implemented and waits for its own authorization. No subsequent increment is begun; A7 and A8
are not begun, and A8's real-device and screen-reader verification remains mandatory.

## 24. Second targeted revisions, after the targeted independent review

Written before any code or test of the revision, as sections 1 to 8 and 22 were; what was done and observed follows
from section 25. The owner's direction is [A6-DECISIONS.md](A6-DECISIONS.md), section 25.

### 24.1 The review, and what the owner directed

The targeted independent review of the pull request at `a520dda` is
[../interaction-readiness-corrections-review/REVIEW.md](../interaction-readiness-corrections-review/REVIEW.md),
published at `6b04c37` on `claude/gallant-ramanujan-ysz280`: **TARGETED REVISIONS REQUIRED**. TR-1 resolves F-1 for
the keyboard and TR-2 corrects the record accurately; one thing previously accepted is not preserved (**F-2**, the
condition); the same mechanism in I4-D2 since `143e516` is disclosed as an omission of the original review (**F-3**);
and a half-pixel gap in TR-1's own lines leaves a hint hidden at one position at each landscape size (**F-4**). It is
preserved unedited in this branch (`63a2b52`): 159 files, 158 of 158 checksums, its tree (`dfeb865a…`) equal to the
review's. The original review's preservation holds: tree `5a0a1390…`, equal to `fad47fb`'s, 144 of 144.

The owner directed TR-3 (F-2, **explicitly extended to F-3**), TR-4 (F-4) and TR-5 (the record); required the
keyboard, mouse and emulated touch matrix to be exercised together before the implementation is completed, with no
modality's correctness traded for another's; accepted the review's conclusions on E-12, RU-RL-1, RU-RL-1a, RL1a-D3
and IR-RL-8, which are not reopened; kept IR-RL-5 as designated (separately authorized, mandatory before Pilot, not
implemented here); retained every A8 obligation, the review's real-device pointer checks included; and set the stop at
**targeted independent acceptance**, with the pull request in draft and no merge, deployment, activation, unrelated
accessibility remediation or later increment authorized.

### 24.2 F-2, F-3 and F-4, reconciled with the source

**The module at `a520dda`** (`sticky-clearance.ts`). `onFocusIn` (line 155) marks a reveal due whenever focus arrives
in the panel and asks for a frame; the guidance observer does the same when the focused control's guidance changes
size (line 77). `frame()` (line 142) makes the reveal on that frame, whatever is happening to the pointer. `reveal()`
(line 99) then, in order:

1. focus in the bar: a confirmation lifted over the tabs is scrolled back (I4-D2);
2. the control overlaps a bar standing in the flow above the foot (`travel` above 0): scrolled back (I4-D2);
3. `if (!overlaps && barTop < box.bottom) return;` (line 128): taken to mean the bar stands above the control;
4. the control's top under the tabs: return;
5. what is to end 8 px above the bar: the guidance below the control, and the control itself if it overlaps the bar
   (`overlaps`, which needs more than half a pixel); the panel is scrolled on by that much, capped at the tabs (I4-D2,
   TR1-D1).

**F-2 and F-3: one mechanism.** With a mouse, focus arrives when the button goes down. The reveal is made on the next
frame (about 16 ms); an ordinary click is held 80 to 150 ms. Steps 2 and 5 move the panel while the button is down;
when it comes up the control is no longer under the pointer, the press and the release are on different elements,
and the browser delivers the click to their common ancestor. Step 5 with the control overlapping the bar is F-2
(TR1-D1, new at `a520dda`); step 5 with the control wholly above the bar and its guidance under it is F-3 (I4-D2,
since `143e516`). Nothing in the module knows a press is under way. The review's observations agree with this
reading in every row: a tap is unaffected because Chromium sends the touch's press and release before it focuses the
control (the click follows at once, before the frame); a label is unaffected because it focuses its checkbox only
when its click is complete; a text field and a select have done their work at the press.

**F-4: the tolerance of step 3.** Step 5's `overlaps` allows half a pixel; step 3 allows none. A field whose foot is
from 0 to 0.5 px under the bar's top is therefore neither "overlapping" nor "above the bar" to the code, but taken by
step 3 for a control below the bar, and the function returns before the guidance is considered. The intent of step 3
(its comment: the panel scrolled past where the bar stands, nothing below the control under it) is that the bar is
wholly above the control: its bottom at or above the control's top.

**What is not the module's**: the focus ring. `:focus-visible` (`apps/composer/app/globals.css`) draws a 2 px outline
at a 2 px offset; a text field matches it however focus arrived. Its lower side lies 2 to 4 px below the field's box.
Where TR1-D1 or I4-D2 moves a field, the field ends 8 px or more above the bar and the ring is clear of it; where the
browser leaves a field from half a pixel under the bar to 8 px above it and nothing overlaps (N-5), the ring's lower
side can be under the bar (section 23.3's sentence on the 1.7 px case is corrected in 24.5).

### 24.3 TR-3 and TR-4: decisions

| | Decision |
|---|---|
| **TR3-D1** | **A control pressed with a pointer is not moved before the press is over.** While the primary button of a pointer is down after a press in the panel (`pointerdown` with `button` 0, of a mouse, a pen or a touch contact), `frame()` makes no reveal: the reveal due a frame after focus, or on a change of the guidance's size, waits. When the press ends (`pointerup` or `pointercancel`, anywhere in the window) a frame is asked for, and the reveal is made then: after the browser has delivered the click, which it dispatches with the release, before any frame. Every step of `reveal()` waits, not only the two that F-2 and F-3 name, so the rule holds for each. The press's own end is the signal; no timer |
| **TR3-D2** | A press whose end the page does not see does not hold the step back for good: the press is also over when the window loses focus (`blur`) and at a key press other than a modifier alone (Shift, Control, Alt, Meta). Keyboard navigation never waits on a press. A press with another button (a context menu's) is not tracked, and is as at `a520dda` |
| **TR3-D3** | Touch is unchanged in Chromium: a tap's press and release come before the browser focuses the control, so the reveal finds no press under way and is made a frame after focus, as at `a520dda` (TR1-D2's tap stands). Where an engine focuses at the touch's start, the same rule holds the move until the finger lifts (A8, the review's addition 4) |
| **TR3-D4** | Preserved after the press: the reveal is still made, so a control focused by a press is cleared of the bar and has its guidance shown once the press is over (TR1-D2, I4-D2). It acts on the control that has focus when it runs, as now (`el === watched`): a designer, or assistive technology, that moved focus elsewhere during the press is followed, never overridden. The keyboard path is unchanged: no press, no wait |
| **TR3-D5** | A second press that follows a first quickly (a double click) can meet the panel as moved after the first press. Observed in the interaction matrix and recorded; not designed for here. A drag that starts on a control is not disturbed: nothing moves until the button is released |
| **TR4-D1** | Step 3 returns only when the bar is wholly above the control: `!overlaps && edge.bottom <= box.top + 0.5`. A field from 0 to 0.5 px under the bar's top then reaches step 5, and its guidance is shown above the bar, the field with it. The half-pixel tolerance of `overlaps` is unchanged, so a field with no guidance that far under the bar is left where it is (I4-AC2's measure; N-5, which the owner did not direct, is unchanged) |
| **TR-D6** | Scope: `sticky-clearance.ts` alone changes in source, with the spec. No layout, style, markup, tab order or bar change; IR-RL-5 untouched (the new rule moves nothing that was not moved before, only later) |

### 24.4 Acceptance criteria, separate for each revision

Evidence types as in section 8. "Held as a click is": the mouse button down, three of the page's frames and 80 ms,
the button up, nothing else between.

| | Criterion |
|---|---|
| **TR3-AC1** (F-2) | At 390 × 844, 768 × 1024 and 844 × 390, at both A2UI versions: `new-field-required` with 14 px of its box above `sheet-next`, pressed with the mouse 3 px above the bar and again 3 px below its own top, held as a click is, changes; `new-field-cancel` placed the same way and pressed 3 px above the bar, acts (the new field's form closes). Once the press is over, the checkbox, still focused, is wholly clear of the bar and its hint ends above it (P9) |
| **TR3-AC2** (F-3) | The same sizes and versions: `new-field-required` wholly shown 9 px above the bar, its hint under the bar, pressed with the mouse at its centre and held, changes; once the press is over its hint ends above the bar (P9) |
| **TR3-AC3** (touch preserved) | The same placements tapped (emulated touch, 390 × 844 and 844 × 390, both versions): the checkbox changes and Cancel acts; `edit-summary` partly under the bar, tapped above the bar, has focus and is then wholly clear of the bar with its hint above it, as at `a520dda` (P10) |
| **TR3-AC4** (mouse on other controls, and deliberate focus) | `edit-summary` partly under the bar, pressed with the mouse above the bar and held: focused, takes typed text, and once the press is over is wholly clear with its hint above the bar. With a press held on `new-field-required`, focus moved by script to `new-field-name`: when the press ends, focus is still on `new-field-name` and the panel is not scrolled for the checkbox. Both at 390 × 844 and 844 × 390, both versions (P10) |
| **TR3-AC5** (keyboard preserved) | P1 to P7 pass unchanged at both versions, once and five times over. A press the page did not see end (a `pointerdown` in the panel with no release) does not hold the keyboard back: Tab from it reaches `edit-summary` partly under the bar, and it is cleared with its hint shown (P11). *Amended after observing (section 25.10, E-15): as first written P11 placed Summary where the browser's own scroll cleared it, so it did not depend on the module; it now places Summary with its first line above the scroll padding and its box across the bar, both asserted* |
| **TR3-AC6** (failing first, controls) | P9 fails at `a520dda`'s artifact at both versions, on the F-2 cases and on the F-3 case. Negative controls in rebuilt artifacts, both versions: NC-P1 (no press tracked) fails P9; NC-P2 (only TR1-D1's step waits, not the guidance step) fails P9's F-3 case and passes its F-2 cases; NC-P3 (nothing asked for when the press ends) fails P10's after-the-press assertions; NC-P4 (TR3-D2 removed) fails P11; NC-P5 (the wait ends at the next frame, not at the release) fails P9. *Amended after observing (section 25.10, E-15): NC-P4 survived P11 as first written, and is caught by P11 as corrected* |
| **TR3-AC7** (the matrix) | Before the implementation is completed: keyboard (Tab, Shift+Tab, Space, Enter), mouse (held, quick, double click, press and drag off) and emulated touch (tap) on the checkbox's box, its label, Cancel, a text field, `edit-summary` and the kind select, in three placements (clear; wholly above with the guidance under the bar; partly under the bar), at 390 × 844, 768 × 1024 and 844 × 390, at both versions, at `a520dda` and at the candidate. No activation delivered at `a520dda` or at `main` is lost at the candidate; every activation lost at `a520dda` for F-2 and F-3 is delivered; the guidance shown after a press at `a520dda` is shown at the candidate once the press is over; the keyboard rows are the same. Departures recorded, not hidden. *Observed (section 25.3): met but for 24 double-click rows a version, delivered at `main`, lost at `a520dda` and at the candidate (IR-RL-9)* |
| **TR4-AC1** (F-4) | At 800 × 360 and 844 × 390, at both versions: from every whole-pixel panel position at which the control before the field can be tapped and the field's foot lies between 10 px above the bar's top and the panel's foot, one Tab: `edit-summary` and `state-description-input` end at or above the bar's top (no overlap at all), not under the tabs; Summary's hint ends at least 8 px above the bar wherever field and hint fit; and the focus indicator (the box with the computed outline width and offset) ends at or above the bar's top (P8) |
| **TR4-AC2** (failing first, control) | P8 fails at `a520dda`'s artifact at both landscape sizes and both versions (F-4's positions). With step 3 as at `a520dda` in a rebuilt artifact (NC-F4), P8 fails again |
| **TR4-AC3** (N-5 unchanged) | At 360 × 800 and 390 × 844, the whole-pixel positions at which the browser leaves `state-description-input` from half a pixel under the bar to 8 px above it are observed with the ring's geometry, at `a520dda` and at the revised head, and are the same (an evidence probe, not an assertion) |
| **TR5-AC1** | The record corrected by addition: R-3 (the 1.7 px case's focus indicator), R-4 (section 23.3's 8 px claim and 23.10's I4-AC3), R-5 (TR1-D2 and a press), IR-RL-8 as the review observed it; F-2, F-3, F-4 and N-5 recorded with what is done about each; nothing already written removed |
| **TR-AC8** | Scope and regression: in source `sticky-clearance.ts` alone; the default artifact unchanged; the experimental and local-only artifacts differ from `a520dda`'s only in the module's chunk. `pnpm test`, typecheck, every browser suite; the evidence manifests verified, the two reviews' 144 and 158 among them; production read (GET only); exact-head CI read from the job logs; the performance thresholds unchanged, nothing recalibrated |

### 24.5 TR-5: what the record says that is corrected, by addition

| | Where | The correction |
|---|---|---|
| **R-3** | Section 23.3, the 1.7 px case | The field's focus indicator is not its border colour alone: from the keyboard it also carries the global `:focus-visible` outline (2 px, offset 2 px), whose lower side lies 2 to 4 px below the box. At that position (gap 1.67 px) the ring's lower side is wholly under the bar; three sides and the border colour are in view. The case meets the criteria as written (I4-AC2, TR1-AC1) and is one of a band (N-5) |
| **R-4** | Section 23.3, "each field, and Summary's hint, ends at least 8 px above the bar but one"; section 23.10, I4-AC3 "met at the revised head" | True of P6's 63 positions only. At whole-pixel steps the state's description is left inside the 8 px line at eight or nine positions a portrait size (N-5), and Summary's hint was hidden at one position a landscape size (F-4). I4-AC3 at `a520dda` is met but for F-4 |
| **R-5** | Section 22.3, TR1-D2; section 23 | TR1-D2 names a press on a partly hidden field as intended and considers only fields. With a control that acts on a click, the move made a frame after a mouse press loses the click (F-2, at `a520dda`), as the guidance step did since `143e516` (F-3) |
| IR-RL-8 | Section 22.6 | The review exercised `example-json`: cleared wherever it fits at every size the increment names and at the two landscape sizes; under about 350 px of height its top is kept and the line being edited is shown |

### 24.6 Retained, and added

- **IR-RL-1** (A8) unchanged and mandatory, with the original review's three additions and the second review's three
  (its section 11): a press and a tap on real devices and in other engines (F-2, F-3); panels that rest at fractional
  positions (F-4, N-5); an on-screen keyboard (IR-RL-8).
- **IR-RL-5**: as designated. Not corrected; TR-3 and TR-4 move nothing that was not moved before.
- **N-5** (the review's): the 8 px line is not kept for a field the browser leaves inside it; under 4 px the ring's
  lower side is under the bar. Recorded; the owner's to choose; not changed (TR4-D1).
- The review's T-7 is answered by P9 to P11; T-8 in part by P8 (the landscape sizes, a pixel at a time). T-2 (the
  limit at the tabs), the 8 px (its mutant t5) and `example-json` remain test obligations for when the module is next
  touched.
- IR-RL-2 to IR-RL-4, IR-RL-6 and IR-RL-7 as written and amended; IR-RL-8 as observed by the review; every deferred
  obligation of sections 21, 22.6 and 23.11 and of both reviews' sections 11 preserved; the performance thresholds
  unchanged.

### 24.7 Sequence

| Step | What |
|---|---|
| S1 | This section, A6-DECISIONS section 25 and roadmap 7.51; no source |
| S2 | P8 to P11, committed at code identical to `a520dda`, run against `a520dda`'s experimental artifact at both A2UI versions, and seen to fail on the intended assertions (P10 and P11's preservation assertions pass there, as controls) |
| S3 | TR3-D1, TR3-D2 and TR4-D1 in source |
| S4 | The interaction matrix (TR3-AC7) at `a520dda` and at the candidate, both versions, before the implementation is completed; P1 to P11 pass, once and five times over; the negative controls, both versions; N-5 observed (TR4-AC3) |
| S5 | TR-5 in the record; regression (every suite), isolation against `a520dda` and `91315e9`, the evidence manifests, production read (GET only), the push, exact-head CI read into the pull request's description; the stop at targeted independent acceptance |

## 25. Second targeted revisions: what was done and observed

The code head is `efd4a2ff`, the last commit that changes code or tests; the commits after it change `docs/` only.
Evidence in [interaction-readiness-evidence/revisions-2/](interaction-readiness-evidence/revisions-2/).

### 25.1 What was built

| Revision | Change | Where |
|---|---|---|
| **TR-3** | TR3-D1 and TR3-D2 as written (`81f3af7`). A `pointerdown` in the panel with the primary button (`button` 0, `isPrimary`) sets `pressing`; `frame()` makes no reveal while it is set, and the reveal stays due. `pointerup` and `pointercancel` on the window (capture), the window's `blur`, and a `keydown` other than Shift, Control, Alt or Meta alone clear it and ask for a frame. The listeners are removed with the others. The module's header gains a paragraph on the rule | `sticky-clearance.ts` |
| **TR-4** | TR4-D1 as written (`81f3af7`): step 3 is `if (!overlaps && edge.bottom <= box.top + 0.5) return;`, its comment saying what it means | `sticky-clearance.ts` |
| Tests | P8 to P11 (section 24.4) and their header lines (`c33ac44`, corrected at `85880fc` and `6650dbb` before any source change, and P11 at `efd4a2ff`: 25.2, 25.10) | `e2e/composer-interaction-readiness.spec.ts` |

Against `a520dda`, the code and tests differ in those two files alone: `sticky-clearance.ts`, 40 lines added and 3
removed, comments included, and the spec, 342 lines added. Nothing under `packages/`, no other file under `apps/`, no
Playwright configuration, workflow or lockfile. No layout, style, markup, tab-order, bar or recovery change. The
candidate (the artifacts that 25.2 to 25.6 ran against, built from `81f3af7`'s source) and the head's artifacts carry
the same module chunk, by content hash (652 in the experimental artifact, 953 in the local-only one); the source has
not changed since.

### 25.2 Failing first

The spec with P8 to P11, committed at code identical to `a520dda`, run against `a520dda`'s experimental artifact
(`revisions-2/tools/build-one.sh a520`), at both A2UI versions (`revisions-2/failing-first/`; the run at `6650dbb`, the
spec as it stood when the source changed, is `at-a520dda-*`):

| | A2UI 0.9.1 | A2UI 1.0 | What failed |
|---|---|---|---|
| P8, two sizes (F-4) | **2 failed** of 2 | **2 failed** of 2 | At 800 × 360 from 490 px, Summary at 208.44 to 291.33 px against the bar from 291, its focus indicator to 295.33, its hint ending at 313.33; at 844 × 390 from 444 px, at 238.14 to 321.03 against 321, the indicator to 325.03, the hint at 343.03. The review's two positions; no other of 219 and 245 |
| P9, three sizes (F-2, F-3) | **3 failed** of 3 | **3 failed** of 3 | Every case, both trials, every size: the checkbox pressed 3 px above the bar and 3 px below its top (F-2), and wholly shown with its hint under the bar (F-3), did not change; Cancel did not act. 24 of 24 presses lost a version |
| P10, mouse and touch (preserved) | 4 passed | 4 passed | Controls, as expected |
| P11 (the keyboard after an unseen press) | 1 passed | 1 passed | A control, as expected: at `a520dda` nothing waits on a press. P11 as corrected (25.10, E-15) also passes there, at both versions (`after-e15/p11-at-a520dda-*`) |

Identical at the two versions. Two earlier runs are kept: `trial-1-*` (`c33ac44`), where P9 stopped at its first
failing case and P10 failed on its own typing (End moves to the end of the wrapped line, so the letter landed inside
the text), and `trial-2-*` (`85880fc`), with P9's assertions soft, case by case, and P10 moving the caret with
Control+End. At `6650dbb` P10 asserts the reveal before anything is typed, since a key press would itself ask for one.
No assertion of P8 or P9 changed between the runs.

### 25.3 The interaction matrix (TR3-AC7)

`revisions-2/tools/zz-ir-matrix.spec.ts`, copied into `e2e/` for the runs and removed after, read by
`revisions-2/tools/matrix-compare.py` and `matrix-summary.py` (`revisions-2/matrix/`). Six controls (the checkbox's
box, its label, Cancel, the example value field, the kind select, Summary), three placements (clear; wholly above the
bar with the guidance under it; partly under it), keyboard (Tab and Shift+Tab, then Space, Enter or typing), mouse
(held as a click is; quick; a double click; pressed and dragged 40 px off) and emulated touch (a tap), at 390 × 844,
768 × 1024 and 844 × 390: 339 rows a build and version where the placement applies. Run at `a520dda` and at the
candidate first, before the implementation was taken as complete (step S4), then at `143e516` and at `91315e9` (main's code;
`revisions/tools/build-three.sh`'s artifacts):

| Each A2UI version (0.9.1 · 1.0) | `main` | `143e516` | `a520dda` | Candidate |
|---|---|---|---|---|
| Rows whose input did what it is meant to | 339 · 339 | 319 · 320 | 300 · 301 | **315 · 315** |
| Rows whose activation was lost | 0 · 0 | 20 · 19 | 39 · 38 | **24 · 24**, every one a double click |
| Rows that left the control, or its guidance, under the bar after the input | 202 · 202 | 45 · 45 | 1 · 1 | **1 · 1** (Cancel's double click at 844 × 390, the same at every build: the first click closes the form, the second reopens it, the new Cancel under the bar) |

- **At the candidate, no row is worse than at `a520dda`**, at either version: no activation delivered at `a520dda` is
  lost, and nothing shown after an input at `a520dda` is under the bar at the candidate. Every keyboard row and every
  touch row is the same at the two (`compare-*.txt`).
- **Delivered at the candidate, lost at `a520dda`**: 15 rows at 0.9.1 and 14 at 1.0. The held press on the
  checkbox's box, wholly above the bar and partly under it, and on Cancel partly under it, at every size; Cancel's
  double click, whose first click now acts, at every size; and a quick press at some sizes (three rows at 0.9.1, two
  at 1.0, not the same ones: a frame falls between the press and the release or does not).
- **Lost at the candidate: 24 double clicks a version**, the same rows at both versions: the checkbox's box and its
  label, wholly above and partly under the bar, at every size (12); the example value field partly under the bar at
  every size and wholly above it at 390 × 844 and 844 × 390 (5); the kind select partly under the bar at every size
  and wholly above it at 844 × 390 (4); Summary partly under the bar at every size (3). In 21 of them the first click
  is delivered (the checkbox changes; the field or the select has focus); the reveal it called for is made on the
  frame after the release, and the second press, 100 ms later, lands on what has come under the pointer: the checkbox
  is changed once instead of twice, and a text field or the select loses focus to what the press lands on. In the
  other 3, the kind select partly under the bar, the panel moves at the first press itself, at the candidate as at
  `143e516` and `a520dda` (60 px), and neither click event reaches the select. TR-3 holds the module's moves while a
  press lasts, so this is most likely the browser's own scroll of the focused select into view, which honours the
  scroll padding (I4-D1); it was not probed. A single press on the select is as meant at every build, its list
  opening at the press.
- **All 24 are lost at `a520dda` too**, 18 of them losing the first click as well (all but the label's six). **At
  `main` all 24 are delivered**: nothing moves there, and 202 rows leave a control or its guidance under the bar. At
  `143e516`, 9 are delivered (Summary, the checkbox's box and the example value field partly under the bar, which
  `143e516` left under it) and 15 lost. TR3-D5 left the double click undesigned; TR3-AC7's "no activation delivered at
  `main` is lost" is **not met for these 24 rows**. It is recorded as **IR-RL-9** (25.10).
- The probe was corrected three times before the runs recorded, each after reading its first output at `a520dda`, not
  the candidate's: an Escape pressed after the select's rows when its list was not open reached the workspace's own
  Escape (the inspector closed, and later rows had no bar); a row's typed text was looked for at the field's end,
  where a click puts the caret where it lands; a tap typed nothing. The earlier versions' outputs are kept
  (`matrix/probe-v1/` to `probe-v3/`). A Chromium tap's events arrive in the order TR3-D3 relies on: `pointerdown`,
  `touchstart`, `pointerup`, `touchend`, `mousedown`, `focusin`, `mouseup`, `click` (`at-*-composer-experimental.jsonl`,
  `tapOrder`).

### 25.4 Passing, and repeated

At the head's code, against the candidate's experimental artifact (built from it) and the head's
(`revisions-2/candidate/`, `revisions-2/repeat/`, `revisions-2/after-e15/`):

| | A2UI 0.9.1 | A2UI 1.0 |
|---|---|---|
| The spec, once (P1 to P11, K1 to K7, A1 to A3), at `6650dbb` with the source of `81f3af7` | **53 passed** | **53 passed** |
| The spec, five times over (`--repeat-each=5`), at `81f3af7` | **265 passed** | **265 passed** |
| P11 as corrected, five times over, at `efd4a2ff` | **5 passed** | **5 passed** |
| The spec at `efd4a2ff` within the complete experimental suite (25.7) | **53 passed** | **53 passed** |

- **P8** (TR4-AC1): 219 positions at 800 × 360 (Summary 127, the state's description 92) and 245 at 844 × 390 (127,
  118), each version. Every field ends at least 8.48 px above the bar, its focus indicator at least 4.48 px, Summary's
  hint at least 8.67 px. None under the tabs.
- **P9** (TR3-AC1, AC2): 24 of 24 presses delivered a version. Once the press is over the checkbox is clear and its
  hint ends 8.22 to 8.73 px above the bar.
- **P10** (TR3-AC3, AC4): with the mouse, Summary has focus, is cleared before anything is typed (its hint at 766.95
  against the bar at 775; 312.03 against 321) and takes the typed letter; a press during which focus was moved to
  `new-field-name` leaves focus there, the panel at 965 px before and after the release (967 at 844 × 390). With
  emulated touch, both checkbox placements change and are then cleared, Cancel acts, and Summary is focused and cleared.
- **P11** (TR3-AC5), as corrected: Summary placed with its first line ending 2 px above the scroll padding (42 px of
  it above the bar, 733 to 816 px against 775); after a `pointerdown` with no release, Tab reaches it and it is
  cleared, its hint at 766.95.
- **P1 to P7** pass unchanged.

### 25.5 Negative controls

Each one change to the head's source (`revisions-2/tools/controls-rev2.py`), the experimental artifact rebuilt, the
tests named run at both A2UI versions, the source restored from git and the head's artifact rebuilt
(`revisions-2/tools/nc-rev2.sh`; `revisions-2/controls/`):

| Control | What it removes | Tests | Result (each A2UI version) |
|---|---|---|---|
| **NC-P1** | TR3-D1: no press tracked | P9 | **Caught**, 3 of 3 failed, on every F-2 and F-3 case |
| **NC-P2** | TR3-D1 for the guidance step: only a control overlapping the bar waits | P9 | **Caught** as predicted, 3 of 3 failed, on the F-3 case alone (F-2's cases pass) |
| **NC-P3** | Nothing asked for when the press ends | P9, P10 | **Caught** by P10's mouse case at both sizes (2 failed, 5 passed): Summary not cleared once the press is over. P9 passes: once the press is over the checkbox is cleared all the same, most likely because its change alters the panel and the module's mutation or size observer asks for a frame, in which the waiting reveal is made (not probed). Summary, pressed and released with nothing changed, has no such frame |
| **NC-P4** | TR3-D2: neither the window's blur nor a key press ends a press | P11, P1, P2 | **Survived** P11 as first written (6 passed): the browser's own scroll cleared the field (E-15). With P11 corrected: **caught**, 1 failed, 5 passed (`controls/after-e15/`) |
| **NC-P5** | The wait ends at the next frame, whether or not the press has | P9 | **Caught**, 3 of 3 failed, on every case |
| **NC-F4** | TR4-D1: step 3 as at `a520dda` | P8, P6 | **Caught** by P8 at both sizes (2 failed, 5 passed): Summary at 490 and 444 px, as at `a520dda`. P6's 20-px positions do not fall on F-4's |

### 25.6 N-5, unchanged (TR4-AC3)

`revisions-2/tools/zz-ir-n5.spec.ts` (P8's method: every whole-pixel position, one Tab) at six sizes, at `a520dda` and
at the candidate, both versions, compared by `revisions-2/tools/n5-compare.py` (`revisions-2/n5/`):

| Size | The state's description: positions; the band (left from half a pixel under the bar to 8 px above it) | Its focus indicator's lower side under the bar | `a520dda` and the candidate |
|---|---|---|---|
| 320 × 568 | 150; 8 positions, gaps 0.05 to 7.05 px | 4 | **The same**, to the position and the hundredth |
| 360 × 800 | 151; 9 positions, gaps −0.33 to 7.67 (the field 0.33 px under the bar at one) | 5 | **The same** |
| 390 × 844 | 151; 9 positions, gaps −0.33 to 7.67, the reported 1.67 among them | 5 | **The same** |
| 768 × 1024 | 150; 8 positions, gaps 0.3 to 7.3 | 4 | **The same** |
| 800 × 360, 844 × 390 | 92 and 118; none | 0 | **The same** |

Summary has no position in the band at a portrait size at either build. At the landscape sizes Summary's one position
each at `a520dda` (490 and 444 px: F-4) is gone at the candidate. Identical at the two versions; the review's figures
(its section 3.5), to the position.

### 25.7 Regression

Saved in [interaction-readiness-evidence/revisions-2/regression/](interaction-readiness-evidence/revisions-2/regression/),
at `efd4a2ff`'s code and tests (the working tree differed from it only under `docs/`). Every browser suite ran through
`tools/wrapper.config.ts`, one at a time, against the head's three artifacts that `revisions-2/tools/build-one.sh
head` left in place (`revisions-2/tools/chain-s5.sh`, `regress-rev2.sh`); each log is headed with what it ran.
Nothing was rerun to pass.

| Suite | Result |
|---|---|
| `pnpm test`, every package (`pnpm-test-and-typecheck.txt`) | Every package passes, each with section 23.6's count: Composer **2,415**, composer-core 1,104, authority 421 and 3 skipped, block-bench 305, shadcn-renderers 107, agent 66, shadcn-form-renderers 37, composer-runner 35, replay 25, a2ui-ingest 24, worker-runtime 19, wireframe 11, agui-bridge 10, web 6, scenarios 5, contracts 2, a2ui-versions 2. The revisions add no unit test |
| `pnpm -r typecheck` | 18 of 18 packages clean |
| **The complete experimental suite**, A2UI 0.9.1 (`browser-experimental-full-part1.txt`) | **871 passed** (30.8 min): section 23.6's 861, and P8 at two sizes, P9 at three, P10 at two with the mouse and two with touch, and P11 |
| **The complete experimental suite**, A2UI 1.0 (`browser-experimental-full-part2.txt`) | **352 passed, 5 skipped** (16.0 min): section 23.6's 342 and the same ten; the five skips are the 1.0 project's own, the same five tests as in section 23.6 |
| Both versions | **1,223 passed, 5 skipped, none failed or flaky**; this spec 53 in each |
| The local demonstration (`browser-composer-local.txt`) | 69 passed |
| Smoke and product (`browser-composer-smoke.txt`) | 131 passed |
| Agent mode (`browser-composer-agent.txt`) | 90 passed |
| The experimental and local-only builds against the real local agent (`browser-composer-agent-experimental.txt`) | 10 passed |

Against `a520dda`, the second revisions change two files of code and tests (25.1); no performance threshold is touched
and nothing is recalibrated.

### 25.8 Isolation

The head's three artifacts built in the repository's own directory, the deployment checks run on them
(`revisions-2/isolation/builds-head.txt`), and compared with `a520dda`'s (`revisions-2/tools/build-one.sh a520`) and
`91315e9`'s (section 23.7's) by the tools in `isolation/` (`revisions-2/tools/iso-rev2.sh`; `revisions-2/isolation/`):

| | Against `a520dda` | Against `91315e9` (main's code) |
|---|---|---|
| Default artifact | **Unchanged**: 30 files, 27 byte-identical; 404.html, index.html and index.txt equal once the build id and render key are placeholders; the same webpack runtime; 0 differences unexplained (`compare-default-a520dda.txt`) | **Unchanged**: 0 differences unexplained (`compare-default-91315e9.txt`) |
| `check-default-artifact` | 30 files clean of 138 markers at the head | |
| Experimental artifact | 58 files: **51 byte-identical, 7 differing, none alone, no renumbering** (`pair-experimental-a520dda.txt`). Chunk 652, module 52652 (`library.tsx` with `sticky-clearance.ts`): five runs, each TR-3's or TR-4's (the `pressing` flag declared; step 3's half-pixel; `!pressing` in `frame()`; the three handlers and their five listeners; their removal). 404.html, index.html, index.txt and chunks 373 and 822 equal once content hashes are placeholders. The webpack runtime: one consistent renaming, `{c↔d}` (`webpack-runtime-experimental-a520dda.txt`, exit 0). Chunks 113 (`projects-home.tsx`) and 271 byte-identical | **46 byte-identical, 12 differing, none alone**, with 337 renumbered 652 and 22337 52652: the same twelve files as section 23.7's (`pair-experimental-91315e9.txt`); the runtime re-ordered for 337 to 652, then one consistent renaming (`webpack-runtime-renumbered-experimental-91315e9.txt`, exit 0) |
| Local-only artifact | The same: 51 byte-identical, 7 differing, none alone; module 24953 by the same five runs; the runtime one consistent renaming (`pair-local-a520dda.txt`; `webpack-runtime-local-a520dda.txt`, exit 0) | 46 byte-identical, 12 differing, none alone, with 972 renumbered 953 and 74972 24953, the same twelve files as section 23.7's (`pair-local-91315e9.txt`); the runtime equal once re-ordered (`webpack-runtime-renumbered-local-91315e9.txt`, exit 0) |
| Deployment checks | At the head: `check-experimental-deploy` "configs and artifact pass"; with `--local-artifact`, "out-local carries all 4 runner markers; out-experimental carries none" | |
| The sentence of RL1-D7 | In chunk 271 of the experimental and local-only artifacts, once, at the head (byte-identical to `a520dda`'s); nowhere at the base (`explain-*-91315e9.txt`) | |

### 25.9 Production

Read-only, GET requests only, through `tools/cf.sh` and the three endpoints (`revisions-2/production/`).

| | At the start of the regression (01:26 UTC, `prod-revisions-2-start.txt`) | Before the push (02:30 UTC, `prod-revisions-2-end.txt`) |
|---|---|---|
| Deployment serving | `a24faa66`: version `fc49c96c` at 100% (Recovery UX's merge build), as at section 23.8 | The same |
| `HOSTED_AI` | "off" | "off" |
| `/api/models` | 200, `scripted` only | The same |
| `/api/authority`, `/api/authority/health` | 404 | 404 |
| Version uploads since section 23.8 | `3be18ce6` (15:07 UTC on 21 December) under this branch's alias, from the push of `a520dda`; `c7f892f4` (21:49 UTC) under the targeted review's branch's alias. Cloudflare's Git integration uploads a preview version for every branch's push; neither is deployed | None new: the same two |

A reading after the push and exact-head CI is in the pull request's description. The second revisions deployed,
merged and activated nothing.

### 25.10 Departures, own errors, and what is added to the retained list

| | What | Disposition |
|---|---|---|
| **E-15** | **NC-P4 was predicted to be caught by P11 and was not.** P11 placed Summary with 20 px above the bar: its first line lay under the scroll padding, so the browser's own scroll at the Tab moved the field clear whether the module's reveal waited or not. The test did not depend on what it was to test | Kept as run (`controls/nc-p4-*`). P11 corrected (`efd4a2ff`): Summary placed with its first line 2 px above the scroll padding and its box across the bar, both asserted, F-1's case, which only the module clears. Then NC-P4 caught at both versions; P11 passes at `a520dda` (a control) and five times over at the head. TR3-AC5 and TR3-AC6 marked where they stand |
| E-16 | Corrections of the new tests before any source change, each after a failing-first run at `a520dda`: P9's assertions soft, case by case; P10's caret moved with Control+End; P10's reveal asserted before typing. And the matrix probe's three corrections (25.3) | Each run kept; none changes what P8 or P9 assert |
| **TR3-AC7** | Double clicks: 24 rows a version lost at the candidate, delivered at `main` (25.3) | Not designed for, as TR3-D5 decided before the code; recorded as IR-RL-9, the owner's to direct |

New in the retained list:

- **IR-RL-9** (new): a double click on a control that is moved after the first click. Where the reveal moves it (21
  rows a version), the first click is delivered and the panel then moves, as TR3-D1 decides; the second press lands
  on what has come under the pointer: a checkbox is changed once instead of twice, and a text field or the select
  loses focus. For the kind select partly under the bar (3 rows), the panel moves at the first press, most likely by
  the browser's own scroll under the scroll padding, and neither click event reaches it, as at `143e516` and
  `a520dda`. All 24 are delivered at `main`, where nothing moves and the control or its guidance stays under the bar;
  15 are lost at `143e516` and all 24 at `a520dda`. A rule that also held the move for the platform's double-click
  interval after a release would deliver the 21, at the cost of a reveal that comes about half a second after every
  click near the bar; it is not built (TR3-D1 decided against a timer), and it would not reach the select's 3. On real
  devices it belongs with A8's pointer checks.

Every other decision is as written before the code: TR3-D1 to D5, TR4-D1 and TR-D6.

### 25.11 Acceptance matrix for the second revisions, as observed

| Criteria | Evidence | Observed |
|---|---|---|
| TR3-AC1 (F-2) | B, FF, NC (P9; NC-P1, NC-P5) | **Met** at 390 × 844, 768 × 1024 and 844 × 390, both versions: 18 of 18 F-2 presses delivered a version, the checkbox then clear with its hint above the bar; all lost at `a520dda` |
| TR3-AC2 (F-3) | B, FF, NC (P9; NC-P2) | **Met**: 6 of 6 F-3 presses delivered a version, the hint then above the bar; NC-P2 caught on the F-3 case alone |
| TR3-AC3 (touch) | B (P10 touch); the matrix | **Met**: taps unchanged, every touch row of the matrix the same as at `a520dda` |
| TR3-AC4 (mouse elsewhere; deliberate focus) | B, NC (P10; NC-P3) | **Met**: Summary focused, cleared and typed into; focus moved during a press is followed, the panel not scrolled |
| TR3-AC5 (keyboard) | B, KB, NC (P1 to P7, P11; NC-P4) | **Met as amended** (E-15): P1 to P7 unchanged, once and five times over; P11 as corrected passes five times over, and catches NC-P4 |
| TR3-AC6 (failing first, controls) | FF, NC (25.2, 25.5) | **Met as amended**: P9 fails at `a520dda` on every F-2 and F-3 case; NC-P1, NC-P2 (as predicted, on F-3 alone), NC-P3 and NC-P5 caught; NC-P4 survived the first P11 and is caught by the corrected one (E-15) |
| TR3-AC7 (the matrix) | The matrix (25.3) | **Met but for double clicks**: no row worse than at `a520dda`; every F-2 and F-3 loss of `a520dda` delivered; guidance after a press shown; keyboard and touch rows the same. **Not met** for 24 double-click rows a version delivered at `main` (IR-RL-9) |
| TR4-AC1 (F-4) | B, KB, FF, NC (P8) | **Met** at 800 × 360 and 844 × 390, both versions: 464 positions a version; fields, focus indicators and Summary's hint clear by at least 8.48, 4.48 and 8.67 px |
| TR4-AC2 | FF, NC (P8 at `a520dda`; NC-F4) | **Met**: P8 fails at `a520dda` at F-4's two positions, at both versions; NC-F4 caught by P8 |
| TR4-AC3 (N-5 unchanged) | The N-5 probe (25.6) | **Met**: the same band, to the position, at `a520dda` and the candidate, at both versions |
| TR5-AC1 | This record | **Met**: R-3 and R-4 beside section 23.3; R-4 beside section 23.10's I4-AC2 and I4-AC3; R-5 beside TR1-D2; IR-RL-8 beside section 22.6; F-2, F-3, F-4 and N-5 recorded with what was done about each (25.4 to 25.6); nothing removed |
| TR-AC8 | 25.7 to 25.9; CI and production after it in the pull request | **Met locally**: in source `sticky-clearance.ts` alone (25.1); the default artifact unchanged, and the experimental and local-only artifacts differing from `a520dda`'s only in the module's chunk, every other differing file equal once content hashes and the runtime's renaming are accounted for (25.8); `pnpm test`, typecheck and every browser suite pass, the experimental suite 1,223 and 5 skipped, none failed or flaky (25.7); production unchanged (25.9); the two reviews' 144 and 158 verified (`63a2b52`); the performance thresholds untouched. The evidence manifests at the head and exact-head CI are read after this record is committed, and are in the pull request's description |

### 25.12 Retained, at the head

- **IR-RL-1** (A8): unchanged and mandatory, with the original review's three additions and the second review's three
  (24.6), and IR-RL-9's double click on real devices; not begun.
- **IR-RL-5**: designated by the owner a mandatory, separately authorized pre-Pilot accessibility correction. Not
  corrected; TR-3 and TR-4 move nothing that was not moved before, only later.
- **IR-RL-9**, new (25.10). **N-5**: unchanged (25.6), the owner's to choose.
- IR-RL-2 to IR-RL-4, IR-RL-6 to IR-RL-8 as written and amended; the reviews' T-2, the 8 px (mutant t5) and
  `example-json` as test obligations; every deferred obligation of sections 21, 22.6, 23.11 and 24.6 and of both
  reviews' sections 11; RO-1 to RO-4 and the reliability checkpoint's six items; RU-RL-2 to RU-RL-4; the performance
  thresholds (strip 1.35; Overview 2.1 with its 1.40 to 1.70 watch range), nothing recalibrated.

### 25.13 The stop

The work stops here, at **targeted independent acceptance**. The pull request stays in draft; it is not merged,
deployed or activated, and the revisions are not accepted by their author. E-12, RU-RL-1, RU-RL-1a, RL1a-D3 and
IR-RL-8 were not reopened. IR-RL-5 is not implemented and waits for its own authorization, a mandatory correction
before Pilot. No other accessibility remediation and no subsequent increment is begun; A7 and A8 are not begun, and
A8's real-device and screen-reader verification, with the second review's pointer checks, remains mandatory.

## 26. Interaction readiness accepted, integrated and closed

Sections 1 to 25 stand as written; nothing in them is rewritten here. What the final review found beyond them is added
here (26.7). Evidence: [interaction-readiness-evidence/closure/](interaction-readiness-evidence/closure/).

### 26.1 Acceptance

The owner accepted the final independent review and authorized, following the established merge and closure
procedure (RECOVERY-UX.md, section 20):
- the merge of #199 at its exact accepted head `eebbb07c33efd8340815a93e02909aa4c717c7cd`;
- its verification on `main`, in production and of artifact isolation, with hosted AI still off and no authority
  deployed;
- the increment's formal closure, with the instruction that, if main CI failed, the evidence was to be preserved and
  the work stopped before closure, with no rerun unless authorized.

The owner also directed:
- that **F-5** be designated, **beside IR-RL-5, a separate mandatory pre-Pilot correction**, with the inherited hazard,
  its widened reach under this pull request, the destructive consequence and the absence of Undo recorded explicitly;
- that **IR-RL-9** be supplemented by addition with the final review's findings and kept under A8;
- that the **Overview reading of 1.7257** be recorded as a watch-range excursion, without changing thresholds;
- that every other deferred obligation, reliability observation and A8 requirement be preserved.

The authorization does not extend to implementing F-5, IR-RL-5 or any subsequent increment, nor to activating
experimental functionality or hosted AI.

| Review | Commit | Verdict |
|---|---|---|
| The independent acceptance review of #199 at `143e516` | `fad47fb` (`claude/gallant-ramanujan-ysz280`) | **TARGETED REVISIONS REQUIRED**: F-1. Answered by TR-1 and TR-2 (sections 22, 23) |
| The targeted independent review at `a520dda` | `6b04c37` (the same branch) | **TARGETED REVISIONS REQUIRED**: F-2, with F-3 and F-4. Answered by TR-3 to TR-5 (sections 24, 25) |
| **The final targeted independent review at `eebbb07`** | `e09306d872eeb83c690310570da8ce7775011e0a` (the same branch, parent `6b04c37`) | **ACCEPT.** TR-3 resolves F-2 and F-3 (120 of 120 and 30 of 30 held presses delivered; the panel moved during the press in 0 of 726 placements; keyboard and touch unchanged); TR-4 resolves F-4; E-15 accurate and the controls meaningful; TR-5 accurate and by addition; recovery and accessibility as accepted (focus on Finish restoring in 1,400 of 1,400 presses); regression, isolation, evidence and exact-head CI verified. **IR-RL-9 not material to Pilot**, retained under A8. **F-5 material to Pilot**, separate, not a condition; recommended a mandatory pre-Pilot correction beside IR-RL-5. Overview 1.7257 an excursion, not a failure |

### 26.2 Before merging

Every check was read directly ([closure/merge/](interaction-readiness-evidence/closure/merge/), from
[closure/tools/premerge.sh](interaction-readiness-evidence/closure/tools/premerge.sh)).

| Check | Result |
|---|---|
| The pull request | #199 at `eebbb07c33efd8340815a93e02909aa4c717c7cd`, the accepted head. Base `main` at `697aa664cd1762df12b2ef3d895adcc45e20c90e`, unmoved, and the merge base. Open, draft, mergeable and `clean`; 28 commits. No reviews or review comments; one issue comment, from the Cloudflare bot |
| Exact-head CI | Run 50954818539 at the accepted head, attempt 1: `test`, `protocol-p0` and Workers Builds succeeded. `production-hosted-ai-off` was skipped, as on every pull request, and is not counted as a pass. The branch's other runs, 50724356979 (`143e516`) and 50829525288 (`a520dda`), each attempt 1, succeeded. The last commit that changes code or tests is `efd4a2ff`; nothing outside `docs/` changed after it |
| The final review | `e09306d`, parent `6b04c37`, adds only `interaction-readiness-second-corrections-review/`: **212 tracked files, 211 of 211 checksums** from a clean extract, none unlisted; tree `c2e9666c`. It names `eebbb07` as the exact head and `697aa66` as the base, and its verdict reads "**ACCEPT.**". It was absent from the accepted head |
| The two earlier reviews | `interaction-readiness-review/` (tree `5a0a1390`) and `interaction-readiness-corrections-review/` (tree `dfeb865a`) are the same trees at the accepted head and at `e09306d` as at `fad47fb` and `6b04c37`; **144 of 144 and 158 of 158** from clean extracts of each |
| Governing and earlier records | Every record preserved at Recovery UX's closure `91315e9` is unchanged at the accepted head (`RECOVERY-UX.md`, `recovery-ux-evidence/`, L-2's, A6.3b's, A6.3a's, A6.2's and the architecture's records and evidence, V6's acceptance); all **44** review directories there are unchanged. `A6-DECISIONS.md` (+66, −0) and `ROADMAP.md` (+33, −0) changed by addition only; the only other record changed under `docs/` is this one. From a clean extract of the accepted head, **58 manifests, 57 in full**, this evidence's 493 of 493 among them; `a6-2-evidence/main-ci-failure/` stays at 27 of 28, the acknowledged inheritance. From a clean extract of the review, 56 manifests, 55 in full, its own 211 of 211 among them |
| Scope | From `697aa66`, outside `docs/`: `sticky-clearance.ts`, `interaction-readiness.test.ts` and `composer-interaction-readiness.spec.ts` (new); `projects-home.tsx`, `focus-later.ts`, `library.tsx`, `words.ts` (modified); `check-default-artifact.mjs` (one marker); `playwright.composer-experimental.config.ts` (the new spec). Nothing under `apps/composer/app/`, `packages/`, the authority, the runner, `.github/`, the lockfile or a `package.json` |
| Production | At 12:35:34Z, immediately before the merge, deployment `a24faa66` served `fc49c96c` at 100%, with `HOSTED_AI` "off", no D1 database, no Worker routes on the zone and `/api/authority` 404. Preview uploads were not deployed: this branch's (`dc731aa3`, `857e3d02`, `3be18ce6`, `867439b1`) and the review branch's (`6ba44e9d`, `c7f892f4`, `aa0cdbd7`) |
| Performance at the accepted head | Strip **1.2070**; Overview **1.7257**, above the 1.40 to 1.70 watch range and below the 2.1 limit (26.6) |

No change was made to the candidate after its acceptance.

### 26.3 The merge

#199 was marked ready and merged by merge commit **`a7094c0eb4ffc991405323888fcb8ed7720509d0`**
(2026-12-22T12:35:57Z). The merge call was pinned to the accepted head with `sha`.

| | |
|---|---|
| Parents | `697aa664cd1762df12b2ef3d895adcc45e20c90e` (`main`) and `eebbb07c33efd8340815a93e02909aa4c717c7cd` (the accepted head) |
| Tree | `3d20f6bc598311275e0320a5796506e62d0acf81`, the accepted head's. `git diff eebbb07 a7094c0` is empty: no unreviewed change entered `main` |

The final review was then preserved, unedited, on the implementation branch: `1173c20` (parent `a7094c0`) adds only
`interaction-readiness-second-corrections-review/`, 212 files, tree `c2e9666c`, equal to `e09306d`'s and
byte-identical to its extract, 211 of 211 checksums from a clean extract. It is not on `main`, so the merge's tree
stays the accepted head's. The two earlier reviews were already in the accepted head, preserved unedited at `a27bce7` and `63a2b52`, and are
unchanged.

Evidence: [closure/merge/merge.txt](interaction-readiness-evidence/closure/merge/merge.txt) and
[closure/preserved/](interaction-readiness-evidence/closure/preserved/).

### 26.4 Main CI

Run **51058990333** on the merge (`push`, attempt 1) **succeeded**, 12:36:01Z to 13:32:41Z, every job on its first
attempt. Nothing was rerun. Every result below was read from the job logs
([closure/ci/main/](interaction-readiness-evidence/closure/ci/main/)).

| Check | Result |
|---|---|
| Unit tests | Composer **2,415** (`interaction-readiness.test.ts` among them); composer-core **1,104**; authority **421** (3 skipped); block-bench 305; shadcn-renderers 107; agent 66; shadcn-form-renderers 37; composer-runner 35; replay 25; a2ui-ingest 24; worker-runtime 19; wireframe 11; agui-bridge 10; web 6; scenarios 5; contracts 2; a2ui-versions 2 |
| Types and gates | `pnpm -r typecheck`: 18 packages. `prepare-gates: artifact 038449ff… matches its lock` |
| Interop | Independent agent: "2 A2UI versions, 8 journeys, **190/190** checks passed". S3 interop **4 of 4** |
| Browser suites | web **109 passed, 4 skipped**; smoke and product **131**; agent mode **90**; experimental **1,223 passed, 5 skipped**, at both A2UI versions, the increment's spec among them; local-only **69**; real local agent **10**. No failed, flaky, retried or did-not-run line; "Upload Playwright report on failure" skipped, as when nothing fails |
| Default artifact | `check-default-artifact: 30 files clean of 138 markers` |
| Isolation | `check-experimental-deploy: out-local carries all 4 runner markers; out-experimental carries none` |
| Performance | Strip **1.0679** (limit 1.35). Overview **1.6186** (limit 2.1), inside the 1.40 to 1.70 watch range |
| Protocol P0 | **"baseline unchanged"**. S3 validators: MCP 146 (1 n/a), A2UI 166, AG-UI 128, every control ok |
| Hosted AI off | **Ran on `main` and passed**: 20 rounds from 12:36:24Z to 12:45:57Z, spanning the deployment at 12:38:21Z |
| Workers Builds | Passed: build `aa1e7f0c`, version `c52fc021` |

**Every required check has a passing result on `a7094c0`, from one attempt.**

### 26.5 Production

Every check was read-only: GET requests to Cloudflare's API and the live site, and the repository's own verifier and
specs, unmodified ([closure/production/](interaction-readiness-evidence/closure/production/)). The increment adds
nothing to the default artifact, so production is compared with a default build of the merged tree
([closure/isolation/](interaction-readiness-evidence/closure/isolation/)).

| Check | Result |
|---|---|
| Deployment | The existing integration deployed the merge: Workers Builds uploaded **`c52fc021-484f-4d61-bf21-5edafece83e5`**, and deployment **`ab486c29-3de3-49ef-9264-4290b2c8e702`** has served it at 100% since 12:38:21Z, 2 min 24 s after the merge. Nothing was deployed by hand and no setting changed. Bindings (`HOSTED_AI` and `BETA_OPERATOR_LOG` "off", `AI`, `ASSETS`, `PROPOSE_RATE_LIMIT`), compatibility date 2026-08-08 with `nodejs_compat`, and handler `fetch` are identical to `fc49c96c`'s. Unchanged at 13:34:10Z, after main CI |
| The served artifact | The merged default build against `main`'s (`697aa66`), built in the same directory: 30 paths, 27 byte-identical, the three pages equal once the build id and render key are normalised, **0 differences unexplained**. Production serves 24 of the 30 local files byte for byte; its three pages equal the local ones once the build id, render key, entry-chunk names and the edge's analytics beacon are masked; the three local names it does not serve are the entry chunks. **Against Recovery UX's closure mirror of `fc49c96c`, 26 of production's 29 served files are byte-identical**; the other three are the pages. Mirrored again after main CI: byte-identical to the first reading. **The deployed default artifact is the merged default build, unchanged in content** |
| Isolation, as served | The repository's `check-default-artifact`, unmodified, over production's 29 served files: **clean of all 138 markers**, RL1-D7's sentence among them. None of the increment's markers is served ("check for unfinished restores", `scrollPaddingBottom`, `keepClearOfStickyBar`, `cl-bar`, "Check again", `edit-summary`, `new-field-required`, `sheet-next`), nor "Finish restoring", "Remove what was copied", "Restore a copy", "unfinished restore" or R-1's sentence. The one served file with the word "pressing" is chunk `414`, byte-identical to its copy in `fc49c96c`: catalog prose ("pressing Escape") |
| Isolation, as built | At the merge: `check-default-artifact` clean of 138 markers (137 at `697aa66`); `check-experimental-deploy`, with and without `--local-artifact`, passes. The merge's experimental and local-only builds against the head's (the same code, `efd4a2ff`'s): the increment's chunks **byte-identical** (`113` and `271` in both; the module's, `652` in the experimental and `953` in the local-only build); the webpack runtime the same program under one renaming; `373`, `822` and the pages equal once content hashes, the build id and the render key are placeholders. RL1-D7's sentence in chunk `271` of the experimental and local-only builds only; the module's scroll-padding write in its own chunk only; neither in any file of the default build |
| Hosted AI | Off: `production-hosted-ai-off` ran on `main` and passed (26.4). The repository's verifier, unmodified: `HOSTED_AI` "off" on `c52fc021`, the active version, and on the latest upload (`95aa2e79`, then `18b4023e` after main CI, previews from this branch, not deployed); `/api/models` offers only `scripted`; `/api/propose` is refused (503 "unavailable") before any provider call |
| Authority | Absent: no D1 database; the only Durable Object namespace is another site's (`af-site`), as before; no Worker routes on the zone; `/api/authority` and `/api/authority/health` return 404. The same before the merge and after it |
| Production smoke | **31 of 32** against the live site. The failure is the clean-load test, the known environmental exception: this session's proxy refuses `static.cloudflareinsights.com` (20 refusals), and Chromium also logged its own `/favicon.ico` 404, which the site has never served. The probe shows the same lines as Recovery UX's ([prod-404-probe.txt](interaction-readiness-evidence/closure/production/prod-404-probe.txt)) |
| Production rendering | **54 of 54** |
| A6a's default build | A6a's default spec against the live site: **11 of 11** |

**The increment was not exercised through production**, and it is not present there: it is experimental only. Its
acceptance rests on the three independent reviews, the failing-first and passing tests, the negative controls, the
interaction matrix, the regression evidence and artifact isolation.

### 26.6 Every CI run, candidate to `main`

Each row was read from the run's own `test` log ([closure/ci/ci-history.txt](interaction-readiness-evidence/closure/ci/ci-history.txt)).
CI runs on `main` and on pull requests. The pull request was opened at `143e516`, and the commits before it were
pushed without one, so they had no run.

| Run | Attempt | Head | What the head is | Result: Composer units; experimental browser tests; strip / Overview |
|---|---|---|---|---|
| 50724356979 | 1 | `143e516` | the candidate the original review examined | passed; 2,415; 1,189 (5 skipped); 1.1190 / 1.6502 |
| 50829525288 | 1 | `a520dda` | the first revisions, examined by the targeted review | passed; 2,415; 1,203 (5 skipped); 1.0737 / 1.6285 |
| 50954818539 | 1 | `eebbb07` | **the accepted head** | passed; 2,415; 1,223 (5 skipped); 1.2070 / **1.7257** |
| 51058990333 | 1 | `a7094c0` | **`main`, the merge** | passed; 2,415; 1,223 (5 skipped); 1.0679 / 1.6186 |

On every row `protocol-p0` passed with "baseline unchanged" and Workers Builds passed. `production-hosted-ai-off` was
skipped on the pull-request runs (it runs only on `main`) and is not a pass there; it ran on `main` and passed. No run
was repeated.

**The Overview watch: an excursion, recorded at the owner's direction.** One reading was above the 1.40 to 1.70 watch
range and below the 2.1 limit: **1.7257 (CI's log: 1.72569675) at `eebbb07`, the accepted head**, run 50954818539.
It was reported in the pull request's description when CI ran, and until now in no committed file (the final review's
N-7). It is a watch-range excursion, not a threshold failure. The final review found it not to be the change: run alone,
the two artifacts alternately, `a520dda`'s Overview read 1.79, 1.58 and 1.76 and the head's 1.75, 1.82 and 1.70, all
passing; V5 is measured at 1440 × 900, where the sticky bar does not exist, and the only compiled difference between
the two is the module's chunk. It is of the size of Recovery UX's 1.7270 at `95494f3`. `main` then measured 1.6186, inside the range. **The limits
(strip 1.35, Overview 2.1) and the 1.40 to 1.70 watch range are unchanged; nothing was recalibrated and no run was
repeated for it.**

### 26.7 Final dispositions

| Finding | Disposition |
|---|---|
| The increment: I4, RU-RL-1 and RU-RL-1a, with TR-1 to TR-5 | **Accepted** by the final review. **RU-RL-1 and RU-RL-1a, the required pre-Pilot corrections recorded at Recovery UX's closure (A6-DECISIONS section 22), are satisfied**, with the separately reported focus-stealing concern (RL1a-D3 accepted). **I4 is corrected**: a control reached by the keyboard, and, after TR-3, one pressed with a mouse or tapped, is kept clear of the sticky approval bar with its guidance, at the sizes the record and the reviews give, in Chromium |
| **F-5**: a second press where a state's Remove… was pressed can remove the state (the final review's section 8) | **Designated by the owner, beside IR-RL-5, a separate mandatory pre-Pilot correction.** Not corrected here, and not authorized: it needs its own authorization. As the owner directed, recorded explicitly: **the hazard.** Pressing Remove… on a state that other declarations depend on opens the confirmation and puts focus on its safe button, "Keep it"; the browser scrolls the panel to bring it into view; the removing button, "Remove it and update 3 declarations" (81 px wide), comes to rest with its right end on the leftmost 12 px of where Remove… was pressed (an area 12 px wide and 1 to 44 px high). A second press there, with the mouse or a tap, at 100 ms or 1,000 ms, lands on it. **Inherited:** at `main` it removed the state 4 of 4 times at 844 × 390, and the place exists there at 640 × 360 (14 of 35 positions), 800 × 360 (14 of 35), 667 × 375 (12 of 38), 844 × 390 (12 of 40), 880 × 450 (7 of 48) and 375 × 548 (9 of 117). **Widened by this pull request, since `143e516`, and unchanged by TR-3 to TR-5:** 14 positions at every landscape size tried (667 × 375 and 844 × 390 from 12; 880 × 450 from 7) and 21 at 375 × 548 (from 9); and **new at portrait sizes where `main` has no such place**: 360 × 640 (0 to 4 of 74), 390 × 664 (0 to 5 of 149) and 375 × 667 (0 to 5 of 149), where it removed the state 4 of 4 times at `143e516` and at `a520dda` and 8 of 8 at `eebbb07`. The three heads give the same places; the review attributes the widening, as likely and not shown, to I4-D1's scroll padding (77 px at the head, `auto` at `main`). It does not arise at heights of 732 px or more, for a state nothing depends on (its button is 146 px away), or for a data field (322 px away). **The destructive consequence:** the state is removed and the declarations that depended on it are rewritten. **No Undo:** Undo answers "nothing to undo"; state edits are not in the Undo history, so neither the state nor the declarations can be brought back. **The exposure until it is corrected:** a state with dependents; a window under 900 px wide and under about 700 px high; Remove… in a particular band above the bar; a second press on the left seventh of the removing button. Unlikely on any one press, and not recoverable when it happens. **The review's recommended criterion**, for the correction's authorization: after a press on Remove… (for a state, and by the same rule for any control in the inspector that opens a confirmation), no second press at the same place removes anything, at any window size, with the mouse or by touch; with a test that fails at `main` at a landscape size and at the head at 360 × 640. On real devices it is A8's addition 9 |
| **IR-RL-5**: the inspector's sticky tabs cover a control reached going backwards | **Unchanged: a mandatory pre-Pilot accessibility correction, separately authorized** (A6-DECISIONS section 24). Not corrected; the final review finds it unchanged by TR-3 and TR-4 |
| **IR-RL-9**: a second press after the panel has moved (section 25.10) | **Not material to Pilot; retained under A8; no further implementation**, as the final review concludes and the owner directs. **Supplemented by addition** with what the final review found, beyond section 25.10's description: **(a)** the common case is a lost second press: in 336 of 630 mouse trials and 144 of 268 taps the second press landed on nothing that acts, because the control had moved away; nothing happens, and the control is then in view with its guidance, so the next aimed press works. **(b)** Another control is activated only where the first press was 1 to 5 px above the bar's top, on a control partly under it, and only on four of the seven controls of the review's band probe; three forms, each in every trial of its case with the mouse and with taps (but for the checkbox tapped through its label 1,000 ms apart): a state's row → **the next state's row is selected**; the state's description field with an edit not yet applied → **its own Apply applies the designer's pending text** ("Description saved"; the earlier description is not restored by Undo, as state edits are not in the Undo history; it is the designer's own text, in the field they pressed, and can be typed over); the "Always supplied" checkbox → **focus moves to the Example value field's label**, or, with presses 400 ms apart or less, off the checkbox to the panel. In none of 898 trials was a state or a data field removed. **(c)** A double or triple click near the bar **does not select what was pointed at, once**: in a field wholly above the bar with its hint under it, a double click selects a different word (the text moved 21 px under the pointer); in a field partly under the bar it selects nothing and focus leaves the field; a dragged selection is unaffected (72 trials at the head, 36 at `main`); repeated, the gesture selects normally. **(d)** Ordinary repeated use works: 300 of 300 presses aimed at the control after the first. Across 726 held presses on every control that can stand against the bar, the panel moved while the button was down in 0 and the click went elsewhere in 0. **The kind select's move at the first press is the browser's own scroll** (the scroll padding, I4-D1, since `143e516`), not TR-3's, as section 25.10 said was likely. On real devices: A8's additions 7 (a double tap and a double click) and 8 (the window losing focus during a press) |
| **The Overview excursion** (26.6) | **Recorded as a watch-range excursion**, at the owner's direction: 1.7257 at `eebbb07`, below the 2.1 limit. The thresholds and the watch range unchanged; nothing recalibrated or rerun |
| N-5 | Unchanged (section 25.6): the band in which the browser leaves a field less than 8 px above the bar. The owner's to choose; not a condition |
| N-6 | Recorded as the final review wrote it: three lines of TR3-D2 and TR3-D3 that no test pins (the window's blur, a cancelled press, touch and pen tracking); not faults at the head. The blur path is A8's addition 8 |
| N-7 | Resolved by addition: the excursion is now in this committed record (26.6) |
| IR-RL-8 | **Retained** as the final review classifies it: a test obligation (the Examples tab's JSON field has no test) |
| E-12, RU-RL-1, RU-RL-1a, RL1a-D3 | As accepted by the targeted review and the owner; not reopened. The final review finds them intact |
| **The automatic post-merge review** (26.10) | **Recorded for the owner**, with my own error E-17. Not one of the accepted reviews; not authorized; nothing changed; no reply posted |
| Retained | Every limitation, obligation and deferral of 26.9 |

**Additions to sections 25.10 and 25.12, not corrections of them.** Section 25.10's description of IR-RL-9 was
accurate as far as it went and narrower than what happens; the table above supplements it. Section 25.12's retained
list stands, with F-5 added beside IR-RL-5. Section 25.12 kept the thresholds by name before CI ran; 26.6 adds the
excursion.

The accepted architecture is not widened, no storage, journal, registry confirmation, lock or recovery rule is changed,
and no accepted decision is reopened.

### 26.8 Interaction readiness is closed

- **The increment is merged and formally closed:** merged at `a7094c0`, its tree the accepted head's, and verified on
  `main` (run 51058990333, attempt 1, every job passing) and in production.
- **RU-RL-1 and RU-RL-1a, required pre-Pilot corrections, are satisfied; I4 is corrected.**
- **F-5 and IR-RL-5 are mandatory pre-Pilot corrections**, not begun; each needs its own authorization.
- **It is experimental only.** It is in no artifact production serves, and nothing was activated. Hosted AI is off; no
  authority is deployed.
- The next roadmap increment has not begun.

### 26.9 Carried, and every deferral, unchanged

Nothing below was decided, implemented, dropped or rescheduled by the closure, except where 26.7 records the owner's
dispositions.

- **F-5 and IR-RL-5, mandatory pre-Pilot corrections, each separately authorized** (26.7).
- **IR-RL-9**, supplemented, under A8; **IR-RL-1 to IR-RL-4 and IR-RL-6 to IR-RL-8** as written and amended; N-5 and
  N-6; the reviews' T-2, the 8 px (mutant t5) and `example-json` test obligations.
- **A8, mandatory before Pilot, not begun:** real devices, other browsers and screen readers, R28 and N29 among them,
  with the nine additions of the three reviews: the original review's three (other engines' scroll to a focused
  control, a text area under a scroll padding included; RL1a-D3 where a click does not focus and with a screen reader's
  reading cursor; announcement), the targeted review's three (its section 11, additions 4 to 6, the pointer checks)
  and the final review's three (7, a double tap and a double click near the bar; 8, the window losing focus during a
  press; 9, F-5 on real devices, before and after its correction).
- RU-RL-2 to RU-RL-4 as written.
- **RO-1, RO-2, RO-3 and RO-4**, unresolved pre-Pilot reliability observations, separate from the checkpoint. RO-2 is
  recurring and requires targeted investigation. Any investigation, and whether any joins the checkpoint, is
  separately authorized.
- **The mutation-script concern** (L-2.md 21.7), for the pre-Pilot reliability assessment.
- **The pre-Pilot A reliability checkpoint**, recorded, not authorized, with its **six** items, unchanged:
  1. CI failure-artifact collection, with screenshots and traces retained;
  2. the intermittent Sample Agents presentation at A2UI 1.0;
  3. the inherited disclosure test race;
  4. the unexplained stage-height failure;
  5. the two optional F-1 mutation-coverage gaps (A6.2's);
  6. the block-bench dry-run timeout on `main`.
- **Optional test hardening**: Recovery UX's review's T-1 to T-5. L-2's final review's O-1 deferred.
- **The typed-input assessment**, **the catalog assessment** and **A7**.
- **L-2's RL-1 to RL-5**, RL-1's residual window among them; **L-1 and L-3 to L-8**; A6.3-D2's, D5's and D12's
  limitations; the unsigned-file limitation; **the one-showing recovery visibility limitation**, accepted for Pilot and
  not revisited; U-1 and U-2 and every optional wording refinement not made; A6.3b's O-1 to O-7 and T-1, T-2 deferred;
  Recovery UX's review's I-1 to I-3.
- **The existing performance thresholds and watches:** strip limit 1.35; Overview limit 2.1 with its 1.40 to 1.70
  watch range; the excursions recorded (L-2's, Recovery UX's 1.7270 and this 1.7257); nothing recalibrated.
- Activation, hosted AI, authority provisioning, package publication and paid inference: not authorized.

### 26.10 Discrepancies, errors and decisions

- **Production served the merge while main CI was running.** The existing integration deploys on push to `main`,
  independently of CI, as at every earlier closure. What it deployed is the merged default build, unchanged in content,
  with the increment absent (26.5). Main CI then passed. Nothing was deployed by hand.
- **The production version changed** from `fc49c96c` to `c52fc021`, through the existing integration, as the merge's
  build. Its content equals the merged default build apart from per-build values, 26 of its 29 served files are
  byte-identical to `fc49c96c`'s, and its configuration is identical.
- **The automatic post-merge review.** Seven and a half minutes after the merge, GitHub's Copilot reviewer, started automatically
  (run 51058990594, "Running Copilot Code Review", on `a7094c0`), posted a review on #199 (12:43:30Z, "COMMENTED", on
  commit `eebbb07`). It was not requested and is not one of the accepted reviews. Its one comment, on
  `interaction-readiness-evidence/step-3/probe-focus-order/run.js`: the probe uses `require` and `__dirname` beneath the
  root package's `"type": "module"`, so running it where it is committed fails at once. **Checked, the claim holds**
  ([closure/post-merge/probe-focus-order-check.txt](interaction-readiness-evidence/closure/post-merge/probe-focus-order-check.txt)):
  `node run.js` in place fails with "require is not defined in ES module scope". **E-17, my own error:** I ran the probe
  from a scratch directory, where no package scope made it an ES module, and committed it under one that does, without
  running it there. The same bytes, copied outside the repository as `run.cjs` beside a copy of `focus-order.html`, run
  five times: the `Tab:` line equals the recorded output each time; the `script focus():` line has, each time, one
  entry more than the recorded output, `["scroll",0]` before `focusin` on `b` (the scroll event of the probe's own reset
  of the panel to 0, logged after the log was cleared; why the recorded run lacks it is not investigated). What the
  probe was committed to show holds in all five: Chromium had scrolled the panel to 182 when `focusin` on `b` fired
  (section 3.9). The committed probe is preserved evidence and is not changed here; renaming it `.cjs` (with the
  manifest updated) is the owner's to direct. No reply was posted
  ([closure/post-merge/automatic-review.txt](interaction-readiness-evidence/closure/post-merge/automatic-review.txt)).
- **One tooling error of mine, before its output was committed.** `compare-artifacts.py` was first called with its
  arguments in Recovery UX's closure order (directories first, then the label); it takes the label first, and failed.
  It was called again correctly; the committed output is the second.
- **The hosted-AI verifier's network.** Run unmodified with `NODE_USE_ENV_PROXY=1` and a placeholder token the proxy
  replaces, as at the earlier closures.
- **The favicon 404.** As at earlier closures, the clean-load smoke test logged Chromium's own `/favicon.ico` 404
  beside the beacon refusal. Not new.
- **Names.** The final review's F-5 is not A6.3a's F-5 (a promotion's provenance, A6-DECISIONS section 12), and its
  F-2 to F-4 are not A6.3a's either. Its N-5 to N-7 continue the targeted review's N-numbers; its additions 7 to 9
  continue A8's list. E-17 continues this record's own errors.
- **The status line above section 1 is edited in place** to say that the increment is closed, as Recovery UX's was at
  its closure. The header table and sections 1 to 25 are otherwise unchanged.
- **Redaction.** The Cloudflare account id is replaced with `<account>` wherever it would appear in the committed copy;
  the Workers Build summary is kept without its dashboard links.
- **Not verified:** the increment in production (it is not there); Firefox, Safari, real iOS and Android devices; any
  screen reader. Chromium only.
- **Decision:** the closure records follow Recovery UX's pattern: documentation-only commits on the implementation branch
  after the merge, with no new pull request:
  - `1173c20` preserves the final review, unedited;
  - `df4262c` commits the closure readings gathered while main CI ran;
  - the closure commit records the rest.

**Next:** the next roadmap increment requires its own authorization; nothing in it has started. Before Pilot, F-5 and
IR-RL-5 (mandatory corrections), the reliability checkpoint's six items, RO-2's targeted investigation, RO-1, RO-3 and
RO-4, the mutation-script concern, the typed-input assessment and the catalog assessment each need their own
authorization, and A8's real-device, other-browser and screen-reader verification remains, with its nine additions. No
experimental activation, hosted AI, authority provisioning, package publication or paid inference.
