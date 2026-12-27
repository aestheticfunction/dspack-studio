# Independent acceptance review · CSA-2, Shared Confirmation Dialogs · pull request 204

**Verdict: ACCEPT**, with one decision that is the owner's to make at this checkpoint (finding RV-2, Class 3B) and one record to be completed at closure (RV-1). No change to the application is required.

27 December 2026. A bounded acceptance review, three hours, not an architectural audit. The candidate was not modified, nothing was merged, deployed or activated, GitHub CI was not run again, nothing was posted on the pull request, and CSA-3 was not begun. This record and its evidence are on `claude/beautiful-clarke-jn42c9`, made at `main`, apart from the candidate's branch.

Every statement below says what kind of evidence it rests on: **measured** (by this review's own probes, in `probes/`, with their output in `outputs/`), **read** (from a log or the candidate's own record), or **not verified**.

## 1. What was reviewed

| | Verified | How |
|---|---|---|
| Candidate | `35803639bb6933a828e954b85a2aa9cf223698c9`, head of pull request 204 (`claude/focused-cori-vf099u`), open, draft, mergeable | GitHub API; fetched |
| Baseline | `main` at `d1a0f92ddb869b528ee083353fb734120652adff`; it is the candidate's merge base, and `main` has not moved | git |
| Tested merge tree | Run 52056601705 checked out merge commit `bca3b199` (parents `d1a0f92d` and `35803639`). Its tree is `1519e43d`, **the candidate's own tree** | CI log lines 96 to 98; `git rev-parse` |
| Passing CI | Run 52056601705, attempt 1, head `35803639`: `test` and `protocol-p0` succeeded; `production-hosted-ai-off` skipped (it runs on `main` only) | GitHub API; log preserved in `ci/` |
| Failed CI | Run 52037814039, attempt 1, head `74165177`: `test` failed at the experimental Playwright step; the four steps after it did not run | GitHub API; **log preserved in `ci/`** |
| Counts | Experimental: 2,133 passed, 5 skipped (failed run: 2 failed, 2,131 passed, 5 skipped). Local-only 97 passed; local agent 10 passed; web 109 passed, 4 skipped; Composer unit tests 2,468 passed. The skip counts are the same in both runs | Both logs |
| Application the same in both runs | `git diff 74165177 35803639` touches `e2e/composer-confirmations.spec.ts` and `e2e/confirmations.ts` only. The application last changed at `1bd33c97`. The route tables and content-hashed chunk names of the three builds both runs made are identical line for line; both ran on the same runner image (`ubuntu-26.04` 20261214.36.1) with the same browser cache key | git; both logs |
| Production | Deployment `1d5a2ee2`, version `867f251b` at 100%, unchanged | Section 6 |
| No later increment | The diff holds nothing of CSA-3 (no receipt, no change to `editors` or `journeys/outline`), and no branch or record of it was found | git |

**Not established:** which five experimental tests are skipped. The line reporter does not name them; only that the number is the same in both runs.

Read first, in their own order: `CONFIRMATION-SAFETY.md` (the standard, S1 to S12 and CSA-AC1 to AC13), `A6-DECISIONS.md` sections 42 and 43, `ROADMAP.md` 7.65 and 7.66, `CONFIRMATION-DIALOGS.md` and its evidence, and the pull request's description.

## 2. Scope

| Authorized | Found |
|---|---|
| **CF-N4** | One rule, `escapes()` in `confirm/question.tsx`, used by the question and the Playground's helper. Read; the candidate's Q10 passed in CI at both versions |
| **IS-RL-11**, every route | `ApproveDialog` is drawn by `AskDialog`; all five openers pass the pressed box (`approve-protocol` twice, the bar's primary, the sheet's primary, `version-approve`) |
| **IS-RL-12** | Remove what was copied, Remove from list, Remove project, Discard draft: all by `AskDialog` |
| **IS-RL-14**, last | `ConnectedDialog` lost its own `<dialog>` and passes the same words and handlers to `AskDialog` |
| Send, Restore, Withdraw | Changed with it, as the record says. **Nothing of authority, publication, execution or eligibility moved**: `confirmConnected` calls the same `connection.*` methods with the same arguments; the only differences are that it returns the sentence it already showed and that the busy guard is now the dialog's. **Withdraw still requires its reason**: measured, section 3 |

Outside what the plan named, and disclosed in the record's section 9: small exports and `focusAfter` in `put.ts`; a Tab loop inside the dialog; where the focus goes after an approval. One more, not called out there: `askRemove` now reads the composition count through a static import instead of a dynamic one, so the question is complete in the step that adds it. The count and the removal are unchanged, and the default artifact does not gain the module (section 6).

## 3. Independent behaviour

**How.** The reviewer's own builds of `35803639` and of `d1a0f92d`. The candidate's helpers were used only to bring the page to each control and to read storage; every press (raw CDP mouse and touch input, 16 px contact), every measure (the reviewer's own observer of the acting button, at every change of the document and every frame, not rounded) and every judgement is this review's. Chromium only.

**Limits of these probes, stated before the results.** The browser was this session's pre-installed Chromium build 1243 (Chrome 159 headless shell), **not the build CI pins**. Fonts were this machine's (Inter). The following were planned and **not run for time**: CI's fonts, reduced motion, gaps of 3,000 ms (and of 1,000 ms beyond ten sequences), a slowed processor on the device dialogs, 280 px and 768 px widths, a pinch of 1.5, and holds on a pinched page. The first run was stopped after ten cases because it was too slow, and the matrix was cut; its ten cases are kept and counted. The candidate's own sweeps cover those conditions and were read, not repeated.

### The seven device dialogs

| Probe | Measured |
|---|---|
| **R1** Repeated presses where it asks: 2, 3 and 6 presses; gaps 0 to 350 ms, and 1,000 ms in ten sequences; holds 0, 40, 80 ms; the middle, 1 px and 6 px inside the edges, and by tap 6 and 15 px outside them; 320 × 568, 390 × 844, 844 × 390 by tap, 1440 × 900 by mouse; motion on | A2UI 0.9.1: **422 sequences, 1,484 presses**. A2UI 1.0: **126 sequences, 434 presses**. **None acted; stored data never changed.** Of 537 openings, no later press reached any control. Least clearance from the moment the button was in the document: **36.64 px** (0.9.1), **37.17 px** (1.0). Acting and safe buttons wholly in view every time. Opening moved nothing. 114 and 14 places were not tried (another control as near, or covered there) |
| **R2** Pinched to 2 and 3 at 390 × 844, what is seen moved to four places before the first tap | **40 sequences, 130 taps: none acted.** Least clearance 37 px. Opening moved what is seen by 0 px in all. The acting button was outside what is seen 3 times (Approve from the bar, pinched to 3): each time words in view said where, it was enabled and exposed, and one Tab reached it. Tab brought it into view **in part**: at 130 px of width the button does not fit whole, which is the exception the owner retained for PJS-1 (O-1). 16 places were not tried: the control's middle could not be brought into what is seen |
| **R3** Keys, 28 cases (three sizes at 0.9.1, one at 1.0) | Enter twice, Space twice, three Enters at once and Enter held: **none acted, nothing stored changed**, 112 of 112. Focus started on the safe choice 28 of 28. Tab and Shift+Tab never left the dialog; one Tab from the safe choice is the acting button (with scrolled words as one further stop at 568 × 320). Escape from the acting button cancelled the dialog alone, the panel behind unchanged, 28 of 28; focus returned to the opener (20) or its menu's button (8), never the page body. Aimed at by Enter or Space, each acted at once, 28 of 28. Native modal dialog, named, 28 of 28; described 20 of 28 (the two restore dialogs say it in the question, as before). axe: no finding. Targets 44 px or more below desktop width. Nothing wider than the window |
| **R4** The acting button pressed six times, then ten more at and around it; 28 cases | **Each acted exactly once**: one click reached the acting button, 28 of 28. Remove project took one of two projects and left the other. The ten later presses reached **no control, 280 of 280**, and stored data was the same before and after them, 28 of 28. The words of what was done stood in the button's place |
| **CSA-1 regressions** | The candidate's own Q4 (the safe choice; the acting button, with the corrected focus assertion), Q6 (F-7), Q8 (sticky clearance) and Q9 (CFR-1, CFR-3), run here unchanged at A2UI 0.9.1: **36 of 36 passed** (`outputs/csa1-regress.log.txt`). CI passed all of them at both versions |

### The connected dialogs, local-only build, synthetic authority

Requests that ask the authority to change something were counted, and what it holds was read before and after.

| Condition | Measured |
|---|---|
| Pinched to 2 and to 3 | **Approve and Withdraw**: 16 sequences, 52 taps, **no request**, authority unchanged; clearance 73 px; nothing moved. Then six taps on the acting button: **one request**, to the right path |
| Letters 1.2 px further apart | **Approve, Publish, Stop**: 18 sequences, 66 taps, no request; least clearance 36.83 px. Six taps on the acting button: one request each |
| Processor slowed four times | **Approve, Publish, Stop**: 18 sequences, 66 taps, no request; least clearance 37.11 px. Six taps: one request each |
| Withdraw's reason | With no reason chosen the acting button is disabled; six taps and a programmatic click sent **nothing**, and the dialog stayed. With a reason: one request, carrying it |
| **Not completed**, 6 of 16 cases | **Publish and Stop pinched** (four cases): after the first place, the reviewer's next opening tap met no dialog and the case stopped; whether that is the probe or the page was not established. **Withdraw with wider letters and with a slowed processor** (two): the taps after the first reached the dialog's own Reason list, which then had the focus; the reviewer's one Escape left the dialog open, as the dialog's code says it will when a list is open in it (the open list is inferred from the saved snapshot, not seen). In both snapshots no reason was chosen and the acting button was disabled. **All six stay not verified** |

## 4. The CI failure

| Asked | Found |
|---|---|
| No assertion or coverage requirement weakened | **Confirmed, read.** `expect(wrong).toEqual([])` and `expect(tried).toBeGreaterThanOrEqual(6)` are unchanged. The condition that passes over a place is the same expression; it now logs before `continue`. No limit, wait, retry or skip changed. The extra reading is asked for only when the test's name is "Discard the outline"; every other test takes the old path |
| A run that presses nothing still fails | **Confirmed, measured.** In a scratch copy, with the page covered so that no place can be pressed, the test failed at both versions with `Expected: >= 6, Received: 0`, and printed "6 of 6 places not pressed" |
| The diagnosis tells causes apart | **Sufficient for the cases tried.** The same control printed 12 lines naming the cover (`COVERED: by div[rv-cover]`) and, separately, how far the control stood from where it was to be brought and whether the page's end explains it. Setup, outside-the-view and hit-test causes have their own branches; they were read, not provoked |
| No application change between the runs | Confirmed, section 1 |
| Targeted check of Q2 | The unchanged test, four times at each version: **8 of 8 passed, all six places pressed each time**, 18 sequences each |

**One thing the reading adds.** The diagnostic lengthens the measuring call for that one test. That does not weaken it, but it changes its timing, so the second run's pass is weaker evidence still that a timing cause is gone. And in the failed run both versions' tests pressed none of their six places, in one run, about an hour apart: that pattern looks like a condition of that run more than a rare race. This is a reading, not a finding.

**Disposition: the cause is not established, and no evidence of a product regression was found. It stays at the reliability checkpoint**, with CF-N3.

## 5. Findings, and the limitations adjudicated

None blocks Pilot A.

| | Finding | Class | Pilot A |
|---|---|---|---|
| **RV-1** | **The candidate's records do not record its CI.** `A6-DECISIONS.md` section 43 allows one run and says that work stops if it fails; `ROADMAP.md` 7.66 and the record's section 17 still say it waits for its one run. Neither CI run, the failure, the decision that allowed the diagnostic commit and a second run, nor that commit appears in any record; only the pull request's description and a comment in the spec name them. The failed log was not preserved in the candidate; it is preserved here | Records | **To be written at closure**, with the owner's decision. Not a defect of the application |
| **RV-2** | **SD-RL-3, the safe choice pressed on and on.** See below | **3B** | **Needs the owner's explicit acceptance** under the standard's own rule for 3B; not a blocker |
| **RV-3** | After **Remove project** at 844 × 390, not pinched, the page stood 204 px from where it was (2 of 2 runs). The later presses met only the words of what was done, and nothing stored changed. Cause not established; the page is shorter by the removed card | 4 | No. Worth one line in the record: "nothing moves after an act" was shown pinched, and here it moved |
| **RV-4** | In the Checks tab, with the control scrolled partly under the panel's tabs, after cancelling it stood **11 px (320 × 568, 9 of 18 sequences) and 26 px (844 × 390, 4 of 7) from where it had been**; in the others, and at every other place and size, 0 px. The probe cancels by Escape and by the safe choice in turn and did not record which, so that it is Escape is inferred from the alternation. Consistent with CSA-1's sticky clearance bringing a control focused by key clear of the bar. **Not compared with `main`**: the follow-up probe was faulty | 4 | No. The question is gone by then, so no control can come under a press |
| **RV-5** | Three Enters at once on a project menu's "Remove…" leave the focus on the page body. **The same on `main`**, measured side by side. Nothing is removed | Accessibility, inherited | No. To A8 with the keyboard work already there |

### RV-2: the taps after the safe choice

Measured at 390 × 844 by tap, on the candidate and on `main`, 14 sequences each, with what changed in storage listed by key.

| After | Candidate | `main` | Consequence |
|---|---|---|---|
| "Keep it", Remove from list | A later tap opened a project | The same | Navigation. One key added, `composer.lastProject.v1`. Nothing authored changes |
| "Keep it", Remove project | A later tap opened a project | The same | Navigation; nothing stored changed |
| "Cancel", approving a draft from the phone's sheet | Not reached in these sequences | **"Add a data field" opened, and later taps went into its form**, twice | **No authored state changes**: nothing stored changed, on either build, in this review's runs or the candidate's |
| "Keep it", Remove what was copied | Not reached in 9 sequences | Not reached in 9 | The candidate's own evidence has it once on each build: **Finish restoring**, which finishes the restore |

- **Finish restoring.** Its consequence is that the copy the person had just chosen to keep is added to the list of projects. Nothing is lost, it goes the way "Keep it" points, and Remove project, which asks, takes it back. That is "a duplicate that can be removed": **Class 3B**. It was not reproduced here, so its rate was not measured.
- **Add a data field.** The record calls it new here. **It is not new**: this review reached it on `main`, and not on the candidate. No authored state changes either way.
- **Does CSA-2 worsen it? No evidence that it does.** Every destination found exists at `main`. No acting button was reached on either build, here or in the candidate's evidence.
- **Why it is the owner's.** The standard (section 3) places these taps in Class 3B, "corrected where CSA-1 or CSA-2 changes that place; what is left goes to the owner at acceptance", and 3B may be retained only with the owner's explicit acceptance. CSA-2 changed these dialogs and left this as it was, so this is what is left.

### The other dispositions

| | Disposition |
|---|---|
| **SD-N1** (Projects' late picture moves the restore rows about 180 px) | **Inherited**: the candidate's Projects page is unchanged in that part, and the record measures it at `main`. Low. Not corrected, not a blocker. A place of the right height is deferred polish, or CSA-4's, at the owner's choice |
| **SD-N2** (Projects is 296 px wide at 280 px) | **Inherited**, read. The narrowest folded phones only. Not a blocker. This review did not run 280 px |
| **Connected: pinched** | Filled for Approve and Withdraw. **Publish and Stop pinched remain not verified.** A **connected-execution readiness requirement**, not Pilot A's: section 43 gives Pilot A no connected execution |
| **Connected: letter widths** | Filled for Approve, Publish and Stop at one size. Withdraw not completed. Readiness requirement. One thing to carry with it: repeated taps where Withdraw asks can reach the dialog's own Reason list (section 3); no reason was chosen by them here, and the acting button stayed disabled and clear |
| **Connected: slowed processor** | Filled at four times for Approve, Publish and Stop. Withdraw not completed. Not at six. Readiness requirement |
| Real devices, real browser zoom, screen readers | **A8**, unchanged. Nothing here speaks for them |
| **CF-N3** and the unexplained Q2 failure | Reliability checkpoint |
| **CF-N5** | A8 |
| **CF-N6** | Deferred polish |
| SD-RL-1, 2, 4, 5, 6 | As the record states them. SD-RL-2 is CC-RL-1, accepted. A turn of the phone between two presses redraws the dialog in the middle: read in the code (`onResize`), as the standard's section 12 already allows |

CSA-1 was not reopened, and nothing above adds to the roadmap before Pilot A.

## 6. Isolation and integrity

| | Result | Evidence |
|---|---|---|
| **Default artifact** | **Unchanged but for generated build identifiers.** Built in the same folder, 27 of 30 files are byte-identical to `main`'s; `404.html`, `index.html` and `index.txt` differ in two generated tokens each and nothing else. No marker of the new dialog is in any of its files. Built in a different folder, six chunk names differ by module ids derived from the folder: shown, and why | `outputs/default-artifact-compare.txt` |
| **Build boundaries** | The repository's two guards pass on the reviewer's builds: 30 files clean of 138 markers; the local-only artifact carries all four runner markers and the experimental one none. `connected-confirm` is in the local-only artifact only | Same file |
| **Handlers** | **Read: unchanged in what they decide, store, publish and run.** Each returns the sentence it already showed. The guards against a second press moved from three handlers into the dialog; R4 and the connected probes show one effect per act. The candidate's stored-data comparison with `main` (14 of 14) was read, not repeated | `git diff`; section 3 |
| **The shared foundation is really reused** | `dialog.tsx` imports CSA-1's `GAP`, `clear` and `outside` (`place.ts`), `focusStill`, `seenNow` and `boxOf` (`put.ts`), and `sayOver`, `useSeenHeld`, `alone` and the `Answer` and `Run` types (`question.tsx`). `place.ts` is untouched. Nothing in `confirm/` names approval, storage, publication or an authority | Read |
| **Manifests** | From a clean extract of `35803639`: **87 manifests, 8,494 entries, 86 verified in full.** The one that is not is the **inherited** `a6-2-evidence/main-ci-failure`, 27 of 28. All four added by this pull request verify. **No new failure** | `outputs/manifests-from-a-clean-extract.txt` |
| **Production**, GET only | Deployment `1d5a2ee2` serves version `867f251b` at 100%. All 29 served files are byte-identical to the list recorded at the start of CSA-2. No marker of experimental code in the served index. `/api/models` answers `scripted` only. Versions 797 to 800 are uploads that no deployment serves | `outputs/production-read-only.txt` |

## 7. Acceptance criteria

Within emulated Chromium on Linux. "Read" means the candidate's evidence or CI, not repeated here.

| | Result | Basis |
|---|---|---|
| **CSA-AC1** | **Met** | R1: 548 sequences, none acted. The 1 and 3 second gaps and the slowed processor: read |
| **CSA-AC2** | **Met** for the seven; **in part** for the connected ones | R2: 40 sequences at 2 and 3. Pinch 1.5: read. Connected: Approve and Withdraw only |
| **CSA-AC3** | **Met** | Least 36.64 px, not rounded, from the first moment. Reduced motion: read |
| **CSA-AC4** | **Met, with RV-4 noted** | Opening moved nothing, pinched or not. Cancelling by the safe choice returned it exactly |
| **CSA-AC5** | **Met, with RV-5 noted as inherited** | R3 |
| **CSA-AC6** | **Met** | R4: 28 of 28 once; connected, one request each |
| **CSA-AC8** | **Met, read** | Not probed here; the candidate's M5 passed in CI at both versions |
| **CSA-AC9** | **Met** | Mouse, tap, Enter and Space each acted at once, through the handler that was there |
| **CSA-AC10** | **Met from 320 px; 280 px read** | R3: role, name, description, axe clean, no overflow |
| **CSA-AC11** | **Met** | Section 6 |
| **CSA-AC12** | **Met, with O-1's exception** | R2: 3 of 3 told, enabled, one Tab away |
| **CSA-AC13** | **Met** | Read in the diff; one effect per act measured; stored comparison read |
| **S1 to S12** | No departure found. S3: the pressed place held the dialog's words, the inert page, or once, pinched to 3, the safe choice. S10: no timer, ignored press, delay, pointer tracking or condition on visibility in `confirm/` |

## 8. Where this stops

At the product owner's acceptance checkpoint. For the owner: whether to accept SD-RL-3 as a retained Class 3B (RV-2), and that the CI history and its authorization be recorded at closure (RV-1).
