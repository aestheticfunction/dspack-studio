# Interaction readiness · I4, RU-RL-1 and RU-RL-1a

**Authorized; built; at the independent acceptance checkpoint.** Sections 1 to 8 were written before any code: the
baseline, the reconciliation of each finding with the source and the accepted rules, the decisions, the acceptance
criteria (separate for each finding), the retained limitations and the plan. The sections after them record what was
done and observed. The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 23.

| | |
|---|---|
| Code baseline | `main` at `697aa664cd1762df12b2ef3d895adcc45e20c90e` (Recovery UX's merge) |
| Closure-record reference | `91315e99de55ebb7f9e41d52851c60dcfe800858` (Recovery UX's formal closure, with `19bd31c` and `e843901`), on which this branch starts |
| Branch | `claude/brave-ramanujan-9dup9k` |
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

## 4. Acceptance criteria

Separate for each finding. Evidence types in section 8.

### 4.1 I4

| | Criterion |
|---|---|
| **I4-AC1** | At 390 × 844 and 360 × 800, the A4 review's own path by keyboard alone (the new field's name, Tab to "Always supplied", Space): the checkbox is wholly visible and wholly above `sheet-next`, and its hint ends above the bar, within the panel |
| **I4-AC2** | At 390, 360 and 768 px (narrow), every control in the inspector reached by Tab, forwards and backwards, is wholly above `sheet-next`; no reached control is hidden by it, even in part |
| **I4-AC3** | Wherever it fits between the panel's top and the bar, the guidance that follows a reached control ends above the bar; the control itself is never moved under the panel's top or its tabs to show it |
| **I4-AC4** | With an approval confirmation open (`withdraw-confirm`), at 1440 × 900, 1024 × 768 and 390 × 844, every control reached by Tab in the inspector, the confirmation's own included, is wholly clear of it |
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
