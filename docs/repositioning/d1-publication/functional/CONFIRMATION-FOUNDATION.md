# Shared Confirmation Foundation and Inline Safety · CSA-1

**Sections 1 to 9 are the plan, written before any code or test of the increment. Accepted, merged as `d1a0f92d` and formally closed (section 41).** The authorization is [A6-DECISIONS.md](A6-DECISIONS.md), section 38. The standard is [CONFIRMATION-SAFETY.md](CONFIRMATION-SAFETY.md) ("the standard" below), sections 4 to 6, 8 to 10 and 14.

| | |
|---|---|
| Code baseline | `main` at `73948438710dce589c1d00f275f2b4b67181beb1` (#202) |
| Records it starts on | PJS-1's closure, `claude/friendly-ptolemy-grxcvv` at `6388561778a25e4371f7531e2a986eebe28f790e` |
| Branch | `claude/beautiful-cray-yd4ikn` |
| Builds | The experimental and local-only ones. **The default (production) artifact is not to change** |
| Timebox | Six hours of implementation and local verification, begun 15:59 UTC, 25 December 2026; CI waiting excluded |

## 1. Baseline, verified first

| What | Found |
|---|---|
| `main`, the closure's head and branch | As the authorization names them. The closure adds two commits to `main`, **under `docs/` only**; this branch was fast-forwarded to it, the established procedure |
| Checksums, from a clean extract of `63885617` ([baseline/manifests-63885617.txt](confirmation-foundation-evidence/baseline/manifests-63885617.txt)) | 77 manifests, 76 in full; the other is the inherited `a6-2-evidence/main-ci-failure`, 27 of 28 |
| Production, GET only ([production/](confirmation-foundation-evidence/production/)) | Deployment `c4537a62`, version `7b69fae6` at 100%; the 29 files served are byte-identical to the closure's list; hosted generation off; no authority |
| `main`'s three artifacts, built here | All guards pass |

## 2. The inventory, reconciled to the source

All of it is under `apps/composer/experimental/`, so none of it is in the default artifact.

| Finding | The exact control | Where | Today |
|---|---|---|---|
| **IS-RL-16** (first) | State **Remove…** (`state-remove`, then `state-remove-confirm`) | `workspace/state-editor.tsx` | Asks. The acting button is 8 px beside the pressed one's columns, and a tap is moved up to 16 px |
| **IS-RL-16** | **Withdraw approval…** and **Restore approval…** in the inspector (`withdraw`, `restore`) | `workspace/library.tsx`, `ApprovalLifecycle` | The same |
| **F-7**, **N-13** | The same two questions opened from the version menu (`version-withdraw`, `version-restore`) and from the canvas (`refusal-restore`) | `library.tsx`, `workspace/version-menu.tsx`, `workspace/confirm-place.ts` | Section 3. The choice among placements has no unit test |
| **IS-RL-13**; CS-3, CS-1 | **Remove step…** (`bw-step-remove`) | `shell/journeys/inspector.tsx`, `StepPosition` | The acting button can be under the finger. Pressed twice, it reached the next step's setting or order |
| **IS-RL-13**; CS-1 | A kept screen's **Remove this screen…** (`bw-remove-screen`) | the same file, `ScreenInspector` | As above |
| **N-9**; CS-1 | A data field's **Remove** (`data-field-…-remove`) | `workspace/data-fields-panel.tsx` | As above |
| **Structure Remove**; CS-1 | The structure toolbar's **Remove**, and the Delete key (`tt-remove`) | `workspace/template-tools.tsx` | As above on a pinched page. Undo exists |
| **CS-4** | Escape and the focus on every control above; Escape in the Playground's withdrawal (`pg-withdraw`) | the files above; `workspace/playground.tsx` | On a phone Escape also closes the sheet; after some acts the focus is nowhere; the Playground has no Escape |
| Discard the outline | `flow-plan-discard` | `shell/journeys/outline.tsx`; the act is in `workspace.tsx` | Acts on one press |
| Discard an unkept draft | `bw-draft-discard` | `shell/journeys/draft.tsx`; the act is in `workspace.tsx` | Acts on one press, and the next draft's Discard comes to the same place |

**Read and left out**, as not in the inventory: an example's and an outline step's Remove (CSA-3); Remove project, Remove what was copied, Discard draft in Compositions, Approve and Finalize (CSA-2); the Playground's placement.

## 3. F-7: its cause

**Established by measurement** ([f7/](confirmation-foundation-evidence/f7/)).

| | |
|---|---|
| What was seen before | A restoring or withdrawing button drawn for about a frame where the menu's item had just been pressed. The cause was not known, and two readings with a slowed processor disagreed |
| **The cause** | Opening from elsewhere takes three uncoordinated steps. (1) The question is drawn and placed. (2) **Two zero-delay timers then move the focus, first to the panel and then to the safe button, and the second makes the browser scroll the panel.** (3) The placement is corrected only on the next animation frame. **Between 2 and 3 the acting button stands under the pressed place** |
| Measured on `main`, ten openings | Under it in **5 of 10** at normal speed and in the same 5 of 10 with the processor slowed four times. In all five the first such reading is that timer's focus |
| **Counter-check** | The same build, with those two focus calls prevented from scrolling and nothing else changed: **0 of 10 and 0 of 10** |
| Why readings disagreed | The gap lasts until the next frame, so its length follows the processor's speed |

**The correction is within scope**: open, place, scroll and focus in one step, before anything is painted (CF-D7).

## 4. Decisions

| | Decision |
|---|---|
| **CF-D1** One module | `experimental/confirm/`: the placement (measured on the page, chosen by a pure function), the question's presentation, and a small hook that says which question is open. **Nothing about approval, storage or data is in it.** Each control passes it words and its existing handler |
| **CF-D2** The place pressed | It holds the safe choice, the pressed control itself as a toggle that cancels, or the question's words. Where the question replaces its control, **the safe choice takes the control's own box on the screen** |
| **CF-D3** The acting button | **36 px or more to the side** of the pressed box, so that no scrolling brings them together. Where no side has room for it, 36 px or more above or below, or outside what is seen |
| **CF-D4** The words | Under the buttons, or above them where they fit there and not below. The page or panel is scrolled only to keep the pressed place still, or by the least that shows the question; never sideways |
| **CF-D5** The focus | To the safe choice, without scrolling. Escape cancels the question and nothing around it. Cancelling gives the focus back to the control and the page back to where it was, unless the person moved it |
| **CF-D6** After the acting button | **The question goes in the same step, so it is answered once. Its place then holds words only: what was done, or why not.** They take the focus unless the existing handler gives it a named place. They stay until another question opens or that part of the page goes. **They bring nothing back, so they are not CSA-3's receipt** |
| **CF-D7** Opened from elsewhere | The panel, the question, its placement, the scroll and the focus are one step. The placement no longer runs over frames, and `confirm-place.ts` goes |
| **CF-D8** One question at a time | Opening a second cancels the first, in the same step |
| **CF-D9** What acts | The act names its step, field, state, screen or draft by id, taken when the question was asked, not by position |
| **CF-D10** The draft's bar and the outline's foot | While asked, the question takes the bar's place and its other buttons are not shown. **In the draft's bar the acting button stands above the bar**, because the next draft's bar comes to the same place |
| **CF-D11** The Playground | Escape, and the focus with it. The placement stays |
| **CF-D12** No timer, no ignored press, no delay, no pointer tracked | As the standard's S10 |

**For CSA-2 and CSA-3**: the placement works on boxes and does not know what a question is about; the hook does not know how a question is drawn. A dialog and a receipt can be added beside the question in place. Neither is started.

**Considered, not chosen:** placing by measurement over several frames (F-7's cause); a floating note over the pressed place after an act (it would cover controls the person needs next); holding the whole question's height after an act (a third of a phone's screen left blank).

## 5. Acceptance criteria

The standard's, section 9, on the experimental artifact at both A2UI versions and on the local-only one where the control exists.

| | Made exact here |
|---|---|
| **CSA-AC1** | From 6 px inside to 15 px outside each edge of the control: 2, 3 and 6 presses, 0 to 3,000 ms apart, held 0, 40 or 80 ms, by mouse, tap and a 16 px contact: nothing removed, reordered, set, granted or withdrawn |
| **CSA-AC2** | The same at 1.5, 2 and 3 times, at the left, middle and right, near the top and foot, and with what is seen moved before the first press |
| **CSA-AC3** | CF-D3 from the moment the acting button is in the document, with motion on and reduced |
| **CSA-AC4** | Opening never moves what is seen sideways; cancelling returns it; a deliberate scroll is kept |
| **CSA-AC5** | Enter twice, Space twice and Enter held never act. Escape cancels only the question: the sheet, Focus stop and Walk stay. The focus returns to the control |
| **CSA-AC6** | The acting button pressed up to six times acts once and changes no other data, order or setting. Across drafts: one press sequence discards one draft at most |
| **CSA-AC8** | The above with another editor or another question open, and from one question to the next, the phone sheet's primary button included |
| **CSA-AC9** (control) | Aimed at, the acting button acts at once by mouse, tap, Enter and Space, through the same handler |
| **CSA-AC10** | Role, name, description; the button names the act; 44 px high on narrow screens; axe clean; no overflow from 280 px |
| **CSA-AC11** | The default artifact is unchanged in content, by module |
| **CSA-AC12** | Where the acting button is outside what is seen: enabled, exposed, its place said in words in the part that is seen, one Tab stop from the safe choice |
| **CSA-AC13** | Eligibility, authority, stored records and execution unchanged: what an act stores is what `main` stores |
| **F-7** | The second review's probe, unedited, before and after, then with the processor slowed four and six times. Closed only if no press acts and the acting button is never drawn under the pressed place |

CSA-AC7 is CSA-3's. The 36 px is a minimum for placement and is not used as proof that a press is safe: CSA-AC1 is measured by pressing.

## 6. Affected files

| File | Change |
|---|---|
| `experimental/confirm/` (new) | CF-D1, with its unit tests |
| `workspace/confirm-place.ts` and its test | Replaced; its test's cases are kept in the new module's |
| `workspace/state-editor.tsx`, `library.tsx`, `version-menu.tsx`, `data-fields-panel.tsx`, `template-tools.tsx`, `playground.tsx`, `sticky-clearance.ts` | The controls; the last so that it does not scroll for the focus the question gives |
| `shell/journeys/inspector.tsx`, `outline.tsx`, `draft.tsx`, `workspace.tsx`, `workspace-css.ts` | The controls and both discards |
| `e2e/` | One new shared spec, in both experimental projects. **Changed lines in existing specs: only the presses of the two discards**, which now need a second one. Each is listed with the results |

**If a control needs a change to the default artifact, to storage, to authority or to a runtime contract, the work stops for a decision.** `preview-view.tsx` is not touched.

## 7. Limitations known at the start

| | |
|---|---|
| **CF-RL-1** | Chromium with emulated sizes, touch, pinch and keys. Nothing is claimed for a real device, another browser or a screen reader. **A8** |
| **CF-RL-2** | A person who scrolls, pinches, turns or resizes between two presses can bring another part of the page under the finger. Retained by the standard, section 5 |
| **CF-RL-3** | With Enter held, a question opens and closes until the key is let go. Nothing acts |
| **CF-RL-4** | On a pinched page Tab does not always bring the acting button wholly into view (O-1, retained, A8) |

## 8. Practices applied

Read as text, nothing installed or run ([skills/revisions.md](confirmation-foundation-evidence/skills/revisions.md)): gstack's plan review (states of an interaction, what already exists) and gate integrity (every changed test line is listed and justified); pstack's blast radius (the one fact each change is safe because of, shown by running it), root causes before fixes, failing tests first; tstack's stop at the gate. The owner's instructions take precedence where they differ.

## 9. Sequence

| Step | What |
|---|---|
| 1 | This plan |
| 2 | The shared spec, committed at application code identical to `main` and seen to fail there |
| 3 | The module and state Remove…; then the other controls |
| 4 | Passing runs, sweeps, F-7 before and after, negative controls, regression, artifact comparison, pictures |
| 5 | Evidence, checksums from a clean extract, a draft pull request, exact-head CI, production by GET |
| Stop | Independent acceptance; or, when the timebox ends, a checkpoint that says what remains |

---

# Results

## 10. What was made

The application changed last at `71b0edff`. `experimental/confirm/` holds the placement (`place.ts`, boxes only, 25 unit tests), what puts it on the page (`put.ts`), the question and the words after it (`question.tsx`), and its styles. **Nothing in it knows of approval, storage, a state or a step**; each control passes words and its existing handler.

| Finding | Control | Now |
|---|---|---|
| **IS-RL-16** | State **Remove…** | The control stays and cancels. The question opens under it, or is brought over the pressed place. The acting button is 36 px or more clear |
| **IS-RL-16** | **Withdraw approval…**, **Restore approval…** | "Keep it approved" or "Cancel" takes the pressed control's own place |
| **F-7**, **N-13** | The same two from the version menu and the canvas | One step: open, place, scroll, focus. `confirm-place.ts` is gone; the choice among placements has unit tests |
| **IS-RL-13**, CS-3, CS-1 | **Remove step…**, **Remove this screen…** | "Keep it" takes the control's place. After the act, words hold the place the next step's controls came to |
| **N-9**, CS-1 | A data field's **Remove** | As state **Remove…** |
| **CS-1** | **Structure Remove**, and the Delete key | As state **Remove…** |
| **CS-4** | All of the above, and the Playground's withdrawal | Escape cancels the question and nothing around it. The focus goes back to the control, and after an act to a named place |
| Discards | **Discard the outline**, **Discard** an unkept draft | Each asks first, in place. **A confirmation, not a receipt: what is discarded cannot be brought back, and the question says so** |

## 11. Where the work departed from the plan

| | What, and why |
|---|---|
| CF-D4, under a control that stays | The plan moved the page by the least that shows the question. **At 844×390 three taps on Structure's Remove then reached Undo**, which came to the pressed place. Now either nothing moves, or the question itself is brought over the pressed place |
| CF-D2, a control partly under a bar | The safe choice stood exactly where the control was, so both answers were cut off too. It now stands further in by the hidden part, and still covers all that could be pressed |
| **CF-D6, words over the page** | Section 4 set aside a note over the page after an act. **It is used after three acts that take their part of the page with them**: removing a screen, discarding the outline, discarding a draft. Without it, taps that went on after discarding an outline opened an example and then "Make it my screen…". It goes at the next press elsewhere, key or turn of the wheel |
| CF-D6, the words after a state's removal | They replace the line that said so before (`state-applied`), and go once the checks start |
| CF-D9 | The two approval controls cannot be pressed while an approval is being changed. A refusal could leave them so for good; it no longer can |
| A data field's Remove | It is now a toggle (`aria-expanded`), as state and Structure Remove are |

**CF-D13, added after the plan: what is seen is held.** A question is placed from where the page was when it was asked; a bar that has not yet stopped at the top is not taken to have; and the browser's own scroll anchoring is off while a question or its words stand.

### Faults of the correction, found and corrected before this pull request

| Found by | At | What | Corrected |
|---|---|---|---|
| The existing suite: eight `I4` tests of `composer-interaction-readiness.spec.ts` | `9ae53d7d` | The approval question had stopped sticking to the foot of the panel | `13cc3732`. The tests pass unchanged |
| **The sweep, pinched to 3** | `13cc3732` | **Structure's Remove, near the top of what is seen: the second tap reached Undo** | `71b0edff` (CF-D13) |
| **Looking for the same unpinched** | `13cc3732` | **At 800×360, a phone on its side, six quick taps on Remove reached Undo.** With an earlier edit, the taps would have undone it | `71b0edff` (CF-D13) |
| The sweep, pinched to 3 | `13cc3732` | Discard the outline, near the foot: what is seen moved by 156 px, and both answers were outside it | `71b0edff` (CF-D13) |

Undo was unavailable in these runs, because nothing had been edited, so nothing was changed. Each of the last three is now a test of the shared spec, and the sweeps were widened to four phones on their side, all nine controls.

## 12. F-7: before and after

The second review's probe, unedited, on seven routes from the version menu ([before](confirmation-foundation-evidence/f7/before/window-main.txt), [after](confirmation-foundation-evidence/f7/after/window-here.txt)).

| | main | here |
|---|---|---|
| Presses after which the acting button was drawn under the item pressed: normal speed | **40 of 40** | **0 of 40** |
| Processor slowed four times, six times | 22 of 40, 13 of 40 | 0 of 40, 0 of 40 |
| Second presses that began on the acting button, of 864 at each speed | 262, 125, 88 | 0, 0, 0 |
| Of them, a click on it | 60, 9, 1 | 0, 0, 0 |
| Second presses sent for real at those moments, and acted | 6 of 6, 2 of 19, 1 of 4 | None could be sent: there was no such moment |

"Here" is `a1701f91`. The three application commits after it changed which placement is preferred, kept the question sticky and hold what is seen, so the probe was run again at `71b0edff`, at normal speed: **0 of 40, and 0 of 864 second presses began on it** ([final](confirmation-foundation-evidence/f7/after/window-here-final.txt)). The shared spec asks the same at four phone sizes at both A2UI versions, and at the final commit found nothing under the pressed item.

**F-7 is resolved for what was measured**: its cause is shown (section 3), the correction removes that cause, and no press reached the acting button. What this does not cover is in section 17.

## 13. The criteria

| | Result | |
|---|---|---|
| **CSA-AC1** | **Met** | 1,067 sequences of 2, 3 or 6 presses at four sizes, over both A2UI versions: nothing changed, no other control reached. The same in the [sweeps](confirmation-foundation-evidence/sweeps/summary.txt), 2,732 sequences more: six further sizes from 280 to 1,920 px wide, four phones on their side, reduced motion, and gaps of half a second to 3 seconds. Two of the sweep's tests first pressed nothing, because a toast covered the outline's control (CF-N2); they passed once it had gone |
| **CSA-AC2** | **Met** | 396 sequences pinched to 2, two controls to 3 as well, over both A2UI versions, at the left and right and near the top, middle and foot. The same in the sweeps, 522 more: to 1.5 and to 3 times for every control, and with reduced motion |
| **CSA-AC3** | **Met** | The least distance measured is 36.0 px, from the moment the button is in the document |
| **CSA-AC4** | **Met** | Never moved sideways; cancelled, the control is where it was pressed and what is seen is as it was; a deliberate scroll is kept. **One exception in the sweeps**, at 640×320: with the drawer open, the canvas behind it brought its selected element into view while the first question was open, so the page stood 18 px lower after the cancel. The control had not moved. It did not happen again once the canvas had settled |
| **CSA-AC5** | **Met** | Each control: Enter and Space two and three times, Enter held; Escape from the safe choice and from the acting button |
| **CSA-AC6** | **Met** | Pressed on three to six times, each act happened once; the presses that went on reached no control at all |
| **CSA-AC8** | **Met** | An open data-field editor keeps what was typed; every pair of its questions; a data field and a state asked in turn, both ways; the phone sheet's Approve… below state Remove… |
| **CSA-AC9** | **Met** | Mouse, tap, Enter and Space |
| **CSA-AC10** | **Met** in Chromium | Role, name, description, target height, axe; each question asked in six small windows from 280 to 899 px wide: no overflow, no label cut, 36 px clear, 54 of 54 ([sweeps/](confirmation-foundation-evidence/sweeps/summary.txt)) |
| **CSA-AC11** | **Met** | Section 15 |
| **CSA-AC12** | **Met** | Pinched to 2, the acting button was wholly or partly outside what is seen at all 54 places tried, and to 3 at 12 more. Each time words that are seen say where it is, and it is enabled and one Tab stop away |
| **CSA-AC13** | **Met** | Each of the nine acts carried out at `main` and here, at both A2UI versions: every entry left in the browser's storage is the same, but for generated names and times ([stored/](confirmation-foundation-evidence/stored/compared.txt)). No handler that decides, stores or runs was changed |
| **F-7** | **Met** | Section 12 |

**The new spec, `composer-confirmations.spec.ts`: 122 tests at each A2UI version.** 117 were written before the application changed, and 5 since: two for gaps found in the spec, three for the faults in section 11. No expectation was weakened to make one pass.

| | main | here, `71b0edff` |
|---|---|---|
| A2UI 0.9.1 | 92 of 122 fail | 122 of 122 pass |
| A2UI 1.0 | Not run | 122 of 122 pass |

**The second review's own probe, unedited, at `71b0edff`** ([review-probe/](confirmation-foundation-evidence/review-probe/summary.txt)): twelve ways to a confirmation, the Playground's among them, at four sizes. Of 1,708 second presses by mouse and tap, none acted and no stored record changed. By Enter and Space, 96 of 96; aimed at, the acting button did what it says in 48 of 48.

The 30 that pass at `main` are the controls that never came near and the acts aimed at, which must keep passing.

## 14. Negative controls

Each takes one part of the correction away in a scratch copy, builds it and runs a narrowed part of the shared spec's tests ([controls/](confirmation-foundation-evidence/controls/)). **All 22 are caught.** The first 18 were taken from `13cc3732`, the four of CF-D13 from `71b0edff`.

| Decision | What was taken away | Tests that failed |
|---|---|---|
| CF-D7; S4 | Giving the focus may scroll the page again | **3** of 30: Q1, Q4 |
| CF-D3; S2 | The acting button 8 px from the pressed place, as before | **4** of 30: Q1, Q4 |
| CF-D2; S3 | The button at the pressed place acts | **18** of 30: Q1, Q2, Q3, Q5 |
| CF-D4; S3 | Under a control that stays, the page is moved by the least that shows the question, whatever comes to the pressed place | **1** of 30: Q1 |
| CF-D4; S4 | The browser brings the question into view | **14** of 30: Q1, Q2, Q6 |
| CF-D5; S5 | A cancel leaves the page where the question put it | **8** of 30: Q1, Q5 |
| CF-D5; S5 | A cancel scrolls back even where the person has scrolled | **1** of 30: Q5 |
| CF-D6; S6 | Nothing holds the acting button's place once it has acted | **3** of 30: Q4 |
| CF-D6; S6 | Nor where the act takes that part of the page with it | **2** of 30: Q4 |
| CF-D8; S7 | Asking a second question leaves the first open | None of the narrowed run's 30. **The spec had a gap; a test was added, and it fails** |
| CF-D5; S8 | The focus on the acting button | **6** of 30: Q1, Q3, Q6 |
| CF-D5; S8 | A cancel does not give the focus back | **4** of 30: Q3, Q5 |
| CS-4; CF-D5; S8 | Escape does nothing in a question | **5** of 31: Q3, Q5 |
| CS-4; CF-D11 | Nor in the Playground's withdrawal | **1** of 31: Q7 |
| CSA-AC12; section 5 | Not said where an acting button outside what is seen is | **3** of 31: Q2 |
| CF-D10; S12 | Discarding an outline asks nothing | **5** of 31: Q1, Q2, Q4 |
| CF-D6; answered once | The question stays until its act has finished | **1** of 31: Q4 |
| CF-D9 | Another state than the one asked about is removed | **2** of 31: Q4 |
| CF-D13; S4 | The browser's own scroll anchoring stays on while a question stands | **1** of 3: Q2 |
| CF-D13; S3 | Placed again, the question starts from where the last try had moved the page | **1** of 3: Q2 |
| CF-D13; S3 | A bar at the top of what is seen is taken to have stopped there | **1** of 3: Q2 |
| CF-D13; S3 | The question is brought over the place though a bar's other controls will stop there | **1** of 3: Q1 |

## 15. The builds

Built from `71b0edff` with no uncommitted file; every guard passes ([isolation/](confirmation-foundation-evidence/isolation/)). Compared with `main`'s:

| Artifact | What differs |
|---|---|
| **Default (production)** | **Nothing but build identifiers.** Built in the same directory as `main`'s, 27 of 30 files are byte-identical; the other three are `404.html`, `index.html` and `index.txt`. Built elsewhere, webpack numbers three modules anew, with the same content |
| Experimental | The two modules that hold the in-scope controls (Build and Compositions), and four new ones, `experimental/confirm/`. Elsewhere only the minifier's names and webpack's numbers |
| Local-only | The same six |

## 16. Existing tests

Local, on this machine ([regression/](confirmation-foundation-evidence/regression/)). CI runs all of it at the pull request's head, **except the new spec on the local-only build**, which was run by hand (`tools/local.sh`).

| Suite | Result |
|---|---|
| Experimental, A2UI 0.9.1, all but the new spec | **1,053 of 1,053.** The 342 that open an approval question, a panel or an editor passed again at `71b0edff`. The other 711 passed at `9ae53d7d`, before the corrections of section 11, which touch only `experimental/confirm/` |
| Experimental, A2UI 1.0, all but the new spec | **534 of 534**, at `13cc3732`; the other 5 are not for that version, by the suite's own rule |
| Local-only: the new spec, for the controls it has; approval in a project | 92 of 92; 12 of 12, at `71b0edff` |
| Local-only; the agent with the experimental and local-only builds | 69 of 69; 10 of 10, at `13cc3732` |
| Default: agent; smoke | 91 of 91; 294 of 294 |
| `pnpm test`; the type check | Both pass at `13cc3732`; the Composer's 2,440 unit tests and the type check again at `71b0edff` |

**One run stopped by hand:** a quarter of the first run at `9ae53d7d` was stopped to correct the `I4` fault. Its log ends with an `IS-RL-8` test "interrupted" and 37 not started. All of them passed afterwards, at `71b0edff` where they are among the 342.

**One failure not explained, and not repeated:** `R3: Edit's scroll region is named for its screen` (`composer-v6a.spec.ts`) failed once at `9ae53d7d`, while the machine was overloaded by my own parallel runs. It then passed 17 times out of 17 here and 28 out of 28 at `main`. No connection to this change was found.

**One intermittent failure of the new spec itself, explained:** `Q1 Discard a draft 320x568` failed in 2 of its first 13 runs. The words about the new project ("kept on this device…") stand in the draft's bar for six seconds; when they went between two readings the page was 72 px shorter, **though no control had moved**. The test now waits until they are gone, and a test of its own shows that neither answer moves when they go while the question is open.

**Lines changed in existing specs, all because a discard now asks:** `composer-v5-journeys.spec.ts`, two presses added; `composer-v6b.spec.ts`, three presses added, and the words "asks nothing" in a comment and a test's title. No other existing line, and no assertion, was changed.

## 17. Not measured, and what remains

| | |
|---|---|
| **CF-RL-1** to **CF-RL-4** | As in section 7. Real browsers, devices, screen readers and browser zoom are **A8's** |
| **CF-RL-5** | The words that say where the acting button is ("… is below.") are written when the question opens. They do not follow a scroll |
| **CF-RL-6** | On a control that stays, "Keep it" pressed on after it has cancelled meets what is under it: in Structure, that selects another element. Nothing authored changes |
| **CF-RL-7** | On the local-only build the Sample's approval is the connected authority's. Its dialogs are CSA-2's (IS-RL-14) and are as they were |

## 18. New findings, for the owner

None is corrected here.

| | What | Consequence | For Pilot A |
|---|---|---|---|
| **CF-N1** | After a data field is changed, "The checks need to run again." stays after they have passed. As at `main`; a state's removal no longer does this | Wrong words, nothing lost | Low. Worth a line in CSA-3 |
| **CF-N2** | On a phone on its side (375 px high or less), the words "Opened …" about a new project cover **Discard the outline** for their six seconds. As at `main` | A press there meets "Project details". Nothing lost | Low |

## 19. State

**At independent acceptance.** The work is on `claude/beautiful-cray-yd4ikn`, in a draft pull request; CI at its exact head is reported there, because this file cannot name the commit that holds it. The complete authorized inventory is implemented; nothing of it was left out.

**The timebox:** begun 15:59 UTC, the last local test ended 21:42 UTC, within the six hours.

**Checksums:** every manifest verified from a clean extract at the start and at the end ([baseline/](confirmation-foundation-evidence/baseline/)); all as before, the inherited exception of section 1 included, and this record's own in full. No earlier record was changed: under `docs/`, only this file, [A6-DECISIONS.md](A6-DECISIONS.md) and [ROADMAP.md](ROADMAP.md) were edited.

Nothing is merged, deployed or activated. Production was read by GET only, before the work and after the push: deployment `c4537a62`, version `7b69fae6` at 100%, its 29 files byte-identical ([production/](confirmation-foundation-evidence/production/)). CSA-2, CSA-3, CSA-4, the reliability checkpoint, A7 and A8 are not begun.

---

# The correction after CI (26 December 2026)

Added, not rewritten: sections 1 to 19 stand as they were at `94e2ed7c`, where CI failed.

## 20. What failed, and what is authorized

CI run 51852296198, attempt 1, at `94e2ed7c`: **8 failed, 1,823 passed**. Four existing tests of `composer-inspector-safety.spec.ts`, at both A2UI versions: `IS-RL-6 E3` at 280×620, 280×653 and 300×580, and `IS-RL-6 M3` at 360×640. All pass at `main`. **The change of CSA-1 caused them.** The run was not repeated, and its logs are kept ([correction evidence](confirmation-correction-evidence/)).

The product owner authorized one bounded correction: the shared placement behind those tests, nothing else; no assertion, threshold or workflow changed; 90 minutes of work, from 01:03 UTC, CI excluded; one push.

**Why it passed here first.** The same font is drawn slightly wider in CI. "Restore approval…" is 134 px wide here and 142 px there. I had corrected the same tests once before (`a1701f91`), by measuring on one machine only. With CI's font settings reproduced here, all eight failures return with CI's own numbers.

## 21. The causes, established before the change

**E3.** Every placement the code considered was logged at every scroll position the test uses, under both font settings.

- A wider control leaves the acting button a narrower column beside it. Its words take more lines, and the question is taller: 304 px, not 265, at 280 px wide.
- At the failing positions the question, that tall, could no longer be **all in view, clear, and on the pressed place** at once. A wider form that shares the control's columns could.
- **The order of preference put "on the pressed place" before "in no column of it".** So the form that shares columns won, although the one beside the control was measured, whole, clear and in view. Not sharing a column decided only between equals.

My first guess, that the button was refused for being under 80 px wide, was wrong: it was 86 px and accepted.

**M3.** Opened from its own control, the acting button gets what the control leaves of the row: 141 px in CI. Opened by a key from the version menu nothing was pressed, and the stylesheet drew the row: it held the safe choice's column to half the row, 5 px less than the control's own width, and the acting button took the 5 px. Here the control is narrower than half the row, so the two agreed by chance.

## 22. The correction, as planned

Where the work departed from this is in section 23.

| | |
|---|---|
| **CC-D1** | Where all of the question can be seen, an acting button in no column of the pressed box comes before the question on the pressed place. Elsewhere the order is as it was |
| **CC-D2** | Beside the pressed box, the acting button is as narrow as 36 px of clearance needs, or, where its words leave no room for that, as its longest word **as drawn**. The two fixed widths of that step (2 px, 80 px) go |
| **CC-D3** | The safe choice's column may be as wide as the control it replaces may be, by the same rule. The two buttons then stand the same whatever opened the question |

**Criteria.** The four tests, unchanged, under both font settings and both A2UI versions; the rest of that specification and the shared one the same way; presses repeated, at the edges, and with a scroll between them; deliberate confirming and cancelling; nothing clipped or overflowing; at least 36 px at rest; F-7, the sticky bar and pinch zoom; the local-only build; the default artifact unchanged in content; production by GET only.

## 23. What was made, and where it departed from the plan

Four files of `experimental/confirm/` in one commit, `d00030c5`. It reaches only a question opened **from somewhere else**: the version menu, the canvas, or a key. A control that asks in its own place does not run this code. `choose()` and every earlier assertion are as they were.

| | As made |
|---|---|
| **CC-D1** | **Replaced.** Putting "in no column" before "on the pressed place" passed every failed test, and still let the columns be shared when the panel had been scrolled before: its tabs are then already at the top, the true room is smaller, and the row beside the control showed both buttons but not the whole question. My scroll probe reached the acting button that way 6 times at 280×620. Now, if a row in no column of the pressed box shows both buttons, **only such rows are chosen from** (`chooseNear`). That is what `main` did |
| **CC-D2** | As planned |
| **CC-D3** | As planned |
| **CC-D4** | **Added.** CC-D2 and CC-D3 can cost a line, and so height. At 320×568, asked from the version menu, the question's top then stood 5 px above the foot of the panel's tabs, with this machine's fonts only, and one existing test failed: the room is measured before the tabs have stopped at the top. So once placed, the question is measured against the room again. If part of it is outside, a row less tall is tried, and kept if more is then inside |

The row less tall first stood 6 px from the control. A tap is moved by up to 16 px, and 4 taps on the control's right edge, after a scroll, reached the acting button. It now keeps 18 px, or as much as its words leave.

**In the unit tests**, "from elsewhere, to the side only if that serves as well" still holds for `choose()`. From the canvas and the menu `chooseNear` now comes before it: to the side also where only both buttons, not the whole question, are then seen. The owner's instruction to keep the side-by-side protection decides that.

**A test for any machine.** `Q8` draws the text at four widths, from a little narrower than here to well beyond CI's, on the canvas and by key. At the failed head it fails with this machine's own fonts at two of its three sizes, where every existing test passed, and with CI's at all three. The correction passes all of it. `main` passes with this machine's fonts; with CI's, and text a little wider still, it shares columns at 280 and 320 px.

## 24. The criteria

"CI's fonts" are CI's settings reproduced here; "own fonts" are this machine's. All on the artifacts of `d00030c5`, unless it says otherwise.

| | Before, `94e2ed7c` | After |
|---|---|---|
| The four tests CI failed, unchanged | CI's fonts: 8 of 8 fail, with CI's own numbers | Pass: both font settings, both A2UI versions |
| `composer-inspector-safety.spec.ts`, A2UI 0.9.1 | 4 fail with CI's fonts | CI's fonts: **all 182 pass** |
| What the correction can reach, in that and the shared specification | | Own fonts, 0.9.1: **127 of 127**. CI's fonts, 1.0: **127 of 127**. Own fonts, 1.0, a smaller set: 26 of 26. CI's fonts, 0.9.1: the shared ones are in the 70 of 70 that also hold part of the 182 |
| Pressed, the panel scrolled, pressed again at the middle and at every edge | A second press reached the acting button in **27 of 118** openings, at two sizes | **0 of 336**, at four sizes and under both font settings. At `main` 27 of 280, all taps on the right edge |
| Pressed twice and many times without a scroll, five routes, four sizes (the second review's probe, unedited) | | Mouse: 0 of 742 presses acted. Tap: 0 of 742 |
| Aimed at, or by key | | Every deliberate press acted, 40 of 40. Keys: 80 of 80 cases pass, 40 under each font setting |
| Beside the canvas's control | Up to 98 px of shared columns | At least 17 px to its side at 280 px wide, 36 px from 300 px. `main`: 4 to 12 px up to 300 px |
| Clearance at rest | 35.7 px at least | 35.5 px at least: 36, less what the browser's scrolling in whole pixels takes. A tap is moved by 16 px, twice that is 32 |
| Clipped words, overflow | None | None, in 336 openings |
| By pointer and by key | 5 px apart in CI | The same to 0.1 px, at three sizes and four text widths |
| F-7 | | `Q6` passes in all of the runs above. The window probe: 0 of 40 openings under the item, 0 of 864 second presses |
| The sticky bar (`I4`); pinch | | CI's fonts: 33 of 33; the approvals pinched to 1.5 and 3 times, 4 of 4, and to 2 times in the runs above |
| Local-only: approvals in a project; its own suite; the agent with the experimental and local-only builds | The last two never ran in CI | 12 of 12; 69 of 69; 10 of 10. The shared tests of keys, Escape and one question at a time on the local-only build: 11 of 11 |
| Unit tests; types | | The Composer's 2,443 pass, three of them new; types pass |

**Not run again here:** the shared tests of controls that ask in their own place. This code is not on their way, and CI passed them at `94e2ed7c`. I had begun a full run and stopped two of its four parts for time; what they had done had passed. CI runs all of it.

**One failure on the way, explained.** In `pnpm test`, one test of `packages/block-bench` ran past its five seconds while my own runs had the machine at nearly three times its capacity. Alone it passes, in 1.6 seconds. Nothing under `packages/` differs from `main`.

## 25. Negative controls

| One part undone | Noticed by |
|---|---|
| Rows beside the control no longer preferred | `E3` at two of the three sizes, `Q8` |
| The safe choice's column held to half the row again | `M3` at 360×640, `Q8` |
| The question not looked at again once placed | `E3` at 320×568, with own fonts |

## 26. The builds, and production

The three artifacts were built at `d00030c5`, and their guards pass. **The default artifact is unchanged in content**: 27 of its 30 files are byte-identical to `main`'s and three differ only in per-build values. In all three artifacts nothing differs unexplained. `preview-view.tsx` is untouched.

Production was read by GET only before the push: deployment `c4537a62`, version `7b69fae6` at 100%, 29 of 29 files byte-identical.

## 27. What remains, and the state

| | |
|---|---|
| **CC-RL-1** | At 280 px wide, with text about a sixth wider than here, the longest word of "Run checks and restore v4" no longer fits beside the control. The acting button is then above or below it, at least 36 px away, and a scroll between two presses can bring it there. `main` gives up sooner |
| **CC-RL-2** | At 280 px wide the question can stand over the panel's tabs by up to 34 px. All its words are seen. `main` does the same, by up to 28 px |
| **CC-RL-3** | Asked from the version menu with a pointer, where the question would not all be seen, the row is drawn less tall and its buttons are not as wide as when a key asks. On the narrowest screens the menu's item is as wide as the row, so the acting button is above or below it, not beside it, as at `main` |
| Unchanged | CF-RL-1 to CF-RL-7, CF-N1, CF-N2. Real devices, browsers and browser zoom are A8's |

**New findings outside this correction:** none.

The timebox began at 01:03 UTC; the last local test ended at 02:23 UTC. The failed run is kept as it was, at attempt 1: its logs, my account of it and the reproduction are in [failed-ci/](confirmation-correction-evidence/failed-ci/). Sections 1 to 19 and their evidence are unchanged. The result of the new run is in the pull request, because this file cannot name the commit that holds it.

Nothing is merged, deployed or activated. No later increment is begun.

## 28. CI failed a second time, and what is authorized

CI run 51883693694, attempt 1, failed at `6cae3e87`: **one test failed, 1,836 passed, 5 were skipped**. `E3`, `M3` and `Q8`, which sections 20 to 27 are about, passed at both A2UI versions. The run is preserved in [failed-ci/](confirmation-synchronization-evidence/failed-ci/) and was not repeated; the first failed run and its evidence are unchanged.

The test is CSA-1's own: `Q4 Discard a draft 390x844 Space 1 times`, at A2UI 0.9.1. The draft was discarded, once, and only that one. Its last check, "the focus is not lost", then found the focus on nothing. It had passed in run 51852296198.

The owner authorized one change ([A6-DECISIONS.md](A6-DECISIONS.md), section 40): that assertion, its records, one push, one CI run, in 30 minutes. No application code.

## 29. What is known of the cause, and what is not

**Observed.**

- When an act takes the focused button with it, the application gives the focus its new place **two frames later** (`focusLater`; one for a removed screen). That code is as at `main`.
- After a draft is discarded by key, the focus is on nothing for 8 to 22 ms at normal speed, and for up to 0.47 s with the processor slowed 20 times. It then reached the next draft in all 48 runs of the corrected build, and in all 24 of `main`.
- The old assertion read the focus once. With each frame made 100 ms late it fails in 8 of 18 cases, **on CI's line and with CI's message**: by both keys, for the four controls whose focus is given later.
- With the processor slowed 6 and 20 times instead, the old assertion passes 36 of 36: the test's own reading is then slowed too. So a busy machine alone does not explain the failure. Late frames can.

**Inferred, not confirmed: that this is what happened in CI.** CI kept no trace, picture or timing of it, and the unmodified test never failed here without the frames being delayed.

## 30. The change, and its verification

One assertion in `e2e/composer-confirmations.spec.ts`. It was read once: the focused element is not the page's body. It is now asked again until it holds, for at most the suite's ordinary 5 seconds, and asks for more: **an element that is in the page, is drawn, and says what it is** (a label or words). That is where the focus ends after each of the 45 acts, measured first. There is no sleep, retry, longer timeout, skip or condition, and every other assertion stands: acts at once, once, one item gone, the others and their order as they were, nothing reached where it stood.

| | A2UI 0.9.1 | A2UI 1.0 |
|---|---|---|
| By key, all nine controls, twice | 36 of 36 | 36 of 36 |
| By mouse and tap, all nine controls | 27 of 27 | 27 of 27 |
| Processor slowed 6 and 20 times, by key | 36 of 36 | Not run |
| Each frame 100 ms late, by key | 18 of 18 (old: 10 of 18) | 18 of 18 |
| **A build that never makes the deferred focus move**, by key | **Fails 8 of 18**: the four controls that need it, "nothing" has the focus | Fails 4 of 4, the two discards |

On that build the other five controls pass, rightly: their focus does not come from the deferred move.

**The application is the failed head's**: since `6cae3e87` only this test file and these records change. `E3`, `M3`, `Q8` and `F-7` were not run again; their evidence stands and CI runs them.

## 31. For the owner and the independent review

**An observation for the reliability checkpoint, not corrected.** Neither failed run kept a Playwright report. The workflow uploads `playwright-report/`, but no Playwright configuration asks for the reporter that writes it, so there is nothing to upload. Playwright did write its own account of the failure under `test-results/`, which is not uploaded. A failure that does not recur here, like this one, then has only the log's text to go by.

**Limits that stay, for the independent review:**

- **Narrow width (CC-RL-1).** At 280 px wide with text about a sixth wider than here, the acting button stands above or below the canvas's control, not beside it.
- **Scrolled on purpose (CC-RL-1).** There, a scroll between two presses can bring the acting button to where the finger is.
- **Part of a pixel.** At rest the clearance measures 35.5 px at least, not 36: the browser scrolls in whole pixels. The tests allow for it, as they did.
- CC-RL-2, CC-RL-3, CF-RL-1 to CF-RL-7, CF-N1 and CF-N2 are unchanged.

Nothing is merged, deployed or activated. No later increment is begun. The result of the new run is in the pull request.

## 32. The independent review, and what is authorized

The independent review of `5ea3f9b1` ([branch `claude/great-archimedes-vj080x` at `268c818b`](https://github.com/aestheticfunction/dspack-studio/tree/268c818bc2648f50ad6c827bcf71996a75d9a93e/docs/repositioning/d1-publication/confirmation-foundation-review)) asked for targeted revisions. It is not changed here. **Its CFR-1 is right, and it corrects this record:** pressed on and on at one place just outside the canvas's **Restore approval…**, on a phone 280 px wide, the application itself moved the question and a later press restored the approval. Sections 13 and 24 say that no repeated press acted. My own probes had pressed that control only inside its edges.

The owner authorized one bounded remediation ([A6-DECISIONS.md](A6-DECISIONS.md), section 41): 90 minutes, one push, one CI run.

## 33. The mechanism, confirmed

Reproduced first, with the review's probes unedited, on the reviewed build: 4 of 8 at each A2UI version, 4 of 8 with motion on ([reproduction/](confirmation-remediation-evidence/reproduction/)). The review's account is right in each step:

1. The first tap opens the question. Its acting button is 36 px above the finger and 17 px to its side.
2. The second tap meets the panel's words. The browser then gives the focus to the nearest thing that can have it, **the panel itself**.
3. `sticky-clearance.ts` keeps a focused control clear of the panel's sticky bar. It took the panel, which **holds** the bar, for a control lying under it, and scrolled it back by 67 px. That is one write to `scrollTop`, from 372 to 305, and nothing else scrolled.
4. The question came down 67 px, so the next tap, moved by the browser to the nearest button, reached **Run checks and restore v4**.

**It was wider than reported.** With the text 1 px wider per letter (about an eighth), at 280 px, the third tap in the **middle** of the control restored the approval too, and by mouse the third press near its left edge. An approval given in a project, on the local-only build, was restored the same way. Each of the 15 restorations traced here has the same steps and the same single scroll ([reproduction/all-round.txt](confirmation-remediation-evidence/reproduction/all-round.txt)); no second mechanism was found.

## 34. The correction

Two changes, seven lines added to the application and one taken out, comments included ([application.diff](confirmation-remediation-evidence/application.diff)):

| | Where | What |
|---|---|---|
| **CFR-1** | `workspace/sticky-clearance.ts`, `reveal()` | What **holds** the bar is not a control under it, so the panel is not scrolled for it |
| **CFR-3** | `confirm/put.ts`, `place()` | The browser scrolls to the nearest whole pixel. Where that left the acting button less than one pixel short of 36, above or below, the question is moved one pixel more, away from the pressed control |

**The one fact it is safe because of:** scrolling a panel cannot uncover the panel from a bar inside it, so the move left out never helped anyone. Every real control, a tab, a field, a text area, its guidance, is treated as before. No delay, ignored press, disabled button or suppressed scroll is involved, and no handler that decides, stores or runs is touched.

## 35. Before and after

`Q9` is the regression test, written from the review's probes: the canvas's control pressed three and six times, at its centre, inside each edge and up to 15 px outside, by tap and by mouse, at 280, 300 and 320 px, with the text as it is and 1 px wider. It asks that nothing is restored, **that the open question does not move**, that the acting button is 36 px clear with nothing allowed for rounding, and that a deliberate cancel and a deliberate restoration still work.

| | Reviewed, `5ea3f9b1` | Corrected, `626d6a57` |
|---|---|---|
| `Q9`, A2UI 0.9.1, CI's fonts | **6 of 6 fail**; the approval restored in four | 6 of 6 pass |
| `Q9`, A2UI 1.0, CI's fonts | **6 of 6 fail**; restored in four | 6 of 6 pass |
| `Q9`, own fonts | **4 of 6 fail**; restored in two (0.9.1) | 6 of 6 pass at each version |
| `Q9`, reduced motion, CI's fonts | Not run | 6 of 6 pass |
| **In all of `Q9`'s runs here** | | **0 of 900** sequences restored it or moved the question; 36.0 px clear at least |
| The same test on an approval **in a project, local-only build** | **6 of 6 fail**; restored in four | 6 of 6 pass; on the experimental build 6 of 6 |
| The review's sequence (its probe D, unedited): taps 4 to 15 px outside the right edge, six sizes, and the mouse | 12 of 24 restored | **0 of 124** |
| Six presses at thirteen points all round (its method), text as it is and wider | 15 of 176 restored; the panel scrolled in 75 | **0 of 432**, under both font settings, at both versions, with and without reduced motion; the rule scrolled the panel in none |
| **All twelve ways to a confirmation**, six presses at ten points, 280 and 320 px, text as it is and wider | Only the canvas's was run, at 280 px: restored in 2 of 2 tests | **0 of 363** acted, and no open question moved; seven of the ways at A2UI 1.0 too, 0 of 50 |
| Meant: cancelled, and restored | | Both at once, in every `Q9` |

At some places the second press falls on **Cancel**, which then closes the question; the presses that go on meet words. That is what the safe choice is there for. The picture shows the sequence on both builds: [before-and-after.png](confirmation-remediation-evidence/pictures/before-and-after.png).

## 36. The clearance (CFR-3)

**Closed in everything measured here.** Not rounded, from the moment the button is in the document until it rests:

| | Reviewed | Corrected |
|---|---|---|
| The canvas's question, 480 openings: six sizes from 280 to 390 px wide, ten places, four text widths, both font settings | 68 under 36 px, **35.594** at least | None under 36, **36.000** at least |
| All nine controls in their own places, 276 openings: 280, 320, 844 and 1,440 px wide, text as it is and wider | Not measured so | None under 36, 36.000 at least |
| From the version menu, 160 openings (the review's probe) | | 52 px at least |

The question stands one pixel further away in those 68 openings and where it stood in the others. Its form, clipping and overflow are the same. **Not measured to the fraction:** pages pinched larger, where `Q2` rounds to a tenth and passes, and screens that draw more than one pixel to a CSS pixel; there the browser can stop between whole pixels, and the added pixel can only add.

## 37. Corrections to this record

**CC-RL-1 is wider than I wrote (CFR-2).** It is about a person who scrolls on purpose between two presses, which the standard keeps as a limit (section 5). **CFR-1 was not that: there the application scrolled.** It is now described as follows, and replaces the row in section 27 and the two lines in section 31:

> **CC-RL-1.** Where the acting button does not stand 36 px to the side of the canvas's control, a person who scrolls the panel between two presses can bring it to where the finger is, and the second press then restores. Measured with six scrolls of 50 to 120 px, at five points, from two places:

| Width | Text as it is | A little wider (+0.5 px a letter) | An eighth wider (+1 px) |
|---|---|---|---|
| 280 px | **5 of 60**: 10 px outside the right edge | **10 of 60**: that, and just inside the right edge | **15 of 60**: the middle, the left edge and 10 px outside it |
| 300 px | 0 of 60 | **10 of 60**: just inside the right edge and 10 px outside it | **5 of 60**: 10 px outside it |
| 320 px | 0 of 60 | 0 of 60 | **5 of 60**: 10 px outside it |

> These are CI's fonts. With this machine's narrower ones: 10 of 60 at 280 and at 300 px with the wider text, otherwise none. **With CI's fonts the reviewed build gives the same numbers, cell for cell**, so this correction neither narrows nor widens the limit. `main` gives 1 of 360 in the first and last columns.

| Where this record says | It is |
|---|---|
| Section 13, CSA-AC3: met, 36.0 px at least | It was not met: 35.594 px on the canvas's question. Section 36 has what holds now |
| Section 24, "0 of 336" with a scroll between presses | True only inside the control's edges, with the text as it is |
| Section 13, CSA-AC6, and section 24: the presses that go on reach no control | After **Withdraw** at 280 and 320 px they reach the panel's **Design** tab (CFR-4). Nothing authored changes |
| CC-RL-2: the question stands over the panel's tabs by up to 34 px, at 280 px | Up to 36 px there, and with wider text also at 300 and 320 px, up to 67 px. Before this correction it was the same to a pixel. Its words are on top of the tabs, but with wider text at 320 px the panel's edge cuts the top of the first line ([picture](confirmation-remediation-evidence/pictures/over-the-tabs-320x568-wider-text-experimental-626d6a57.png)) |

**For A8, recorded and not corrected:** **CFR-4**, above; **CFR-5**, on a phone on its side (844×390) the acting buttons of **Remove this screen…**, **Discard the outline** and **Discard a draft** are 40 px high, not 44. **CF-N1** and **CF-N2** stay as they were decided.

## 38. What else was run

All on the experimental artifact of `626d6a57`, or one shown to be the same program, with CI's fonts unless it says otherwise.

| | Result |
|---|---|
| **F-7**, the review's probe, unedited, both font settings | 160 openings: the acting button never over or under the pressed item; 0 of 960 later presses acted |
| `E3` and `M3` | 18 of 18 at each A2UI version; own fonts 18 of 18 |
| `Q1` to `Q8`, A2UI 0.9.1 | 125 of 125 |
| `Q4`, `Q6`, `Q8`, A2UI 1.0 | 71 of 71 |
| **The sticky bar and the focus** (`composer-interaction-readiness.spec.ts`: tabs, fields, text areas, guidance, by key and by pointer) | 53 of 53 at A2UI 0.9.1; 53 of 53 at 1.0 |
| The review's geometry probe: six presses; a key's question against a pointer's | 0 of 64 acted; the same to 0.1 px |
| Local-only build: approvals in a project; keys, Escape and one question at a time; its agents | 12 of 12; 11 of 11; 12 of 12 |
| Unit tests of the workspace and the confirmation; types | 1,015 pass; types pass |

**Three things that look like failures and are not the application's.** The geometry probe ends each run in a failure: its last check expects no restoration, and its own step of scrolling on purpose restores one (CC-RL-1). On the reviewed build an earlier failure hid that check. Where its key step found no menu, the focus was still on its way back to another button when the probe pressed; with that waited for, 20 of 20 on both builds. And `Q9` itself cannot start on the local-only build, where the Sample's approval belongs to the connected authority (CF-RL-7), so the project's approval stands in for it above.

**Negative controls.** Without the rule for the panel, `Q9` fails 6 of 6 again and the approval is restored in four. Without the added pixel it fails at 280 px, for the clearance alone.

**Isolation.** All three artifacts were built from `626d6a57` and their guards pass. **The default artifact is unchanged in content** against `main`'s: 24 of its 30 files are byte-identical, and the other six differ only in build identifiers and module numbers. The experimental and local-only ones differ from the reviewed candidate's in two modules, the two files above ([isolation/](confirmation-remediation-evidence/isolation/)). `preview-view.tsx`, the domain handlers, the workflows and `packages/` are untouched.

**Production**, by GET only, before the push: deployment `c4537a62`, version `7b69fae6` at 100%, 29 of 29 files byte-identical to PJS-1's closure, hosted generation off.

## 39. How gstack, pstack and tstack were applied

Read as text; nothing of theirs was installed or run. Revisions and checksums are in [skills.md](confirmation-remediation-evidence/skills.md).

- **pstack, root causes first:** the review's sequence was reproduced and its scroll traced to one line before anything was changed. "Find every place with the same fault" is why all twelve ways to a confirmation were watched for movement, not only the canvas.
- **pstack, blast radius:** the one fact in section 34, shown by running the panel's own focus and sticky-bar tests, and by a build without the rule, which fails.
- **pstack, tests of behavior:** `Q9` judges by what is stored, which control was reached and where the question stands.
- **gstack, gate integrity:** no existing test, threshold or allowance is changed. `Q9` allows nothing for rounding where the older tests allow 0.5 to 0.6 px.
- **tstack, stop at the gate:** one push, then CI, then the independent re-review. Its steps that open or merge a pull request do not apply.

## 40. What remains, and the state

| | |
|---|---|
| CSA-AC1, for the canvas's control | Holds in every sequence above. The review's CFR-1 stands corrected **subject to its re-review** |
| CSA-AC3 | At least 36 px in every opening measured, with the two gaps in the measuring that section 36 names |
| **CC-RL-1** | Stays, as described in section 37 |
| CC-RL-2, CC-RL-3, CF-RL-1 to CF-RL-7 | Stay |
| CFR-4, CFR-5, CF-RL-1 | **A8.** Real devices, other browsers, screen readers and browser zoom are untested |
| CF-N1, CF-N2 | As decided |

New findings: none. The timebox began at 12:02 UTC. **CSA-1 is not accepted.** Nothing is merged, deployed or activated, and CSA-2 is not begun. The result of the new CI run is in the pull request, because this file cannot name the commit that holds it.

## 41. Accepted, integrated and closed

Sections 1 to 40 stand as written. Evidence: [confirmation-foundation-closure-evidence/](confirmation-foundation-closure-evidence/).

### 41.1 Acceptance

The owner accepted CSA-1 at `a583fe58e6f2284148fd48f60a5685c3740e0cc3` on the independent re-review ([../confirmation-foundation-rereview/REREVIEW.md](../confirmation-foundation-rereview/REREVIEW.md), `cbcd1844`, **ACCEPT**, no new finding), and authorized the merge, its verification and this closure. The first review ([../confirmation-foundation-review/REVIEW.md](../confirmation-foundation-review/REVIEW.md), `268c818b`, targeted revisions required) stands beside it. Both are preserved unedited at `3c82a7cf`: 113 of 113 and 75 of 75 checksums.

| Finding | Now |
|---|---|
| **CFR-1** | **Closed.** The re-review pressed on with the probes that found it and restored nothing |
| **CFR-3**, 36 px | **Closed: 36.000 px at the least**, measured by the re-review itself, at one device pixel to a CSS pixel and unzoomed |
| **CC-RL-1**, with CFR-2 | **Accepted as a documented limitation**, as section 37 describes it: a person who scrolls on purpose between two presses can bring the acting button under the next one, at 280 px wide and, with wider text, at 300 and 320 px |
| CFR-4, CFR-5 | A8 |
| CF-N1, CF-N2 | As decided: low, not corrected |

### 41.2 The merge and main CI

Before merging: the candidate, `main`, the reviewed tree and the required CI were as accepted; no review comment; nothing outside `docs/` changed after `626d6a57`.

| | |
|---|---|
| **Merge commit** | **`d1a0f92ddb869b528ee083353fb734120652adff`**, 2026-12-26T18:49:35Z, the call pinned to the accepted head |
| Parents | `73948438710dce589c1d00f275f2b4b67181beb1` and `a583fe58e6f2284148fd48f60a5685c3740e0cc3` |
| **Tree** | `4096275977c9b79fa8910564fa8b995d5121f2b5`, **the accepted head's** and the tested merge's (`350fb898`) |
| **Main CI** | Run **51992465771**, `push`, **attempt 1: every job passed**, to 20:45:31Z. Nothing was rerun |
| Counts | The accepted head's: units 4,622; web 109, 4 skipped; smoke 294; agent 91; experimental 1,849, 5 skipped; local-only 69; local agent 10 |
| Performance | Strip 1.0511, Overview 1.6298; at the accepted head 1.1026 and 1.6543 (limits 1.35 and 2.1). Nothing recalibrated |
| The pull request's four runs | Preserved, each at attempt 1: 51852296198 and 51883693694 failed, 51899670043 and 51950789935 passed |

### 41.3 Artifacts and production

| Check | Result |
|---|---|
| Default artifact, built at the merge | Against `main`'s before it: per-build values and module numbers only; unexplained 0. **It carries nothing of CSA-1** |
| Experimental and local-only | Against the accepted code's: per-build values only; unexplained 0. The guards pass |
| **Deployment** | The existing integration deployed the merge: deployment **`1d5a2ee2`**, version **`867f251b`**, 100% since 18:51:31Z. Its settings are `7b69fae6`'s. Nothing was deployed by hand |
| **Served** | 29 files: the 24 scripts, style sheets and fonts are byte-identical to before; the pages differ in the build id and render key. Clean of the 138 markers of experimental and local-only code. The same 29, byte for byte, after main CI |
| Hosted AI; authority | **Off**; **absent**, `/api/authority` 404 |

**Production's behavior does not change with CSA-1.** Its controls are in the experimental and local-only builds, which nothing deployed.

### 41.4 Found after the merge, not corrected

GitHub's automatic Copilot reviewer posted six comments at 19:01Z, after the acceptance, which did not consider them. Tried on a local build of the merge ([post-merge/](confirmation-foundation-closure-evidence/post-merge/)), **none removed anything unasked or restored an approval nobody confirmed.** They are recorded for the owner to place. They do not reopen CSA-1, and no reply was posted.

| | |
|---|---|
| **CF-N3** | **While a restoration runs, the canvas can ask again and a second one can be confirmed.** The approval is restored once and rightly, but the second can then say "Not restored: it changed in another tab", which is untrue. Seen in 3 of 4 trials with the processor slowed 20 times, 0 of 4 without: a restoration takes about 34 ms here |
| **CF-N4** | **After a press on the question's own words, Escape does not cancel it**, because the panel then has the focus: 4 of 4. On a phone Escape closes the panel instead. Nothing is acted on. **This narrows "Met" for Escape in CSA-AC5 (section 13)** to a focus in the question, on its control or on nothing |
| **CF-N5** | Three comments: where a removal is refused (a step, a screen, a data field), the keyboard focus may be lost. **Not reproduced**: with storage made to fail, the application did not refuse. By the source it looks possible |
| **CF-N6** | An empty item stands before the data fields: no height, one gap in the layout, one empty entry for a screen reader. Not there at `main` before |

### 41.5 Closed

| | |
|---|---|
| **To A8, carried** | CFR-4, CFR-5, CF-RL-1; clearance on pinched pages and high-density screens; real devices, browsers, screen readers and browser zoom; PJS-RL-13, PJS-RL-14 and everything assigned before |
| **To the reliability checkpoint, carried** | A failed CI run keeps no Playwright report (section 31); O-4; its six items and RO-1 to RO-4. The cause of the second CI failure stays inferred (section 29) |
| Limitations that stay | CC-RL-1 to CC-RL-3, CF-RL-1 to CF-RL-7 |
| The inherited exception | `a6-2-evidence/main-ci-failure`, 27 of 28. Every other manifest verifies in full |
| For the owner to place | CF-N3 to CF-N6 |

**CSA-1 is merged and formally closed, and the plan is ready to go on to CSA-2, which needs its own authorization.** Nothing in CSA-2, CSA-3, CSA-4, the reliability checkpoint, A7 or A8 has begun. The records are documentation-only commits on the implementation branch after the merge, with no new pull request: `3c82a7cf` the reviews, then the closure.
