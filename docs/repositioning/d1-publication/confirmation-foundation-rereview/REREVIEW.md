# CSA-1 after the remediation of CFR-1: targeted independent re-review

**Verdict: ACCEPT.**

- **CFR-1 is closed** in everything pressed here.
- **The 36 px criterion is met** within the conditions measured here: 36.000 px at the least, not rounded.
- **The earlier review's other findings remain valid**, with the owner's dispositions unchanged.

Pull request 203, corrected head `a583fe58e6f2284148fd48f60a5685c3740e0cc3`, re-reviewed on 26 December 2026 from 15:52 UTC, inside the 45-minute timebox. This continues the review of `5ea3f9b1` ([confirmation-foundation-review/](../confirmation-foundation-review/REVIEW.md), branch `claude/great-archimedes-vj080x` at `268c818b`), which is not rewritten. Only what the correction touches was looked at again. Nothing was merged, deployed, activated or rerun; the candidate was not written to; CSA-2 is not begun. The review stops at the product owner's acceptance.

What was not verified is in [LIMITATIONS.md](LIMITATIONS.md).

## 1. What was re-reviewed

| | Stated | Found |
|---|---|---|
| Corrected head | `a583fe58…` | Head of pull request 203 (open, draft, mergeable, 23 commits) |
| Reviewed before | `5ea3f9b1…` | An ancestor; three commits lie between: `626d6a57` (the change), `c7a8700b` and `a583fe58` (documents and evidence) |
| `main` | `73948438…` | Unmoved; the pull request's base |
| Tested merge | | `350fb898820d36ccb49751006d2953beecf05032`, parents `main` and the candidate; its tree `40962759…` is the candidate's tree |
| Passing CI | 51950789935, attempt 1 | Success at `a583fe58`; the log checks out `350fb89`. `test` and `protocol-p0` passed, `production-hosted-ai-off` skipped as on every branch. Playwright: 109; 294; 91; **1,849 passed and 5 skipped**; 69; 10. That is twelve more than before: `Q9`, six tests at each A2UI version. No rerun: the branch has four runs, each at attempt 1 |
| The remediation's diff | | Outside the documents, three files: `confirm/put.ts` (+4), `workspace/sticky-clearance.ts` (+3, −1) and `e2e/composer-confirmations.spec.ts` (+87, the new test `Q9`; no existing test changed). The documents only gain lines |
| Evidence | | 83 manifests; 82 verify in full, the remediation's among them (187 of 187, no unlisted file). The one partial is the inherited `a6-2-evidence/main-ci-failure`, as on `main`. No new integrity failure |
| Production | `c4537a62`, `7b69fae6` | The same deployment and version at 100%, read by GET |

## 2. CFR-1

**Closed.** The probes that found it were run again, unedited, on the artifact built here from `a583fe58`.

| Probe, as in the first review | Reviewed, `5ea3f9b1` | Corrected, `a583fe58` |
|---|---|---|
| **D**: six taps 10 and 15 px beside the right edge, 280×620, 280×653, 300×580, gaps of 70 and 250 ms, CI's fonts, A2UI 0.9.1 | 4 of 72 restored | **0 of 24** |
| D at A2UI 1.0 | 4 of 16 | **0 of 16** |
| D with motion on and a 16 px contact | 4 of 16 (12 px contact) | **0 of 16** |
| D by mouse, 280×620, CI's fonts | not run | **0 of 8** |
| D with this machine's fonts | 0 of 72 | **0 of 24** |
| **G2**: six presses at four points, tap and mouse, 280 to 320 px wide, text as it is and an eighth wider | CI's fonts: 6 of 64 sequences. This machine's: 3 of 64 | **0 of 64 and 0 of 64**. The mouse case (280 px, wider text, 1 px inside the left edge) no longer acts |
| G2 at A2UI 1.0, CI's fonts | not run | **0 of 32** (280 and 300 px wide) |
| **R**: six presses at up to ten places on the four ways to the approval question, 280×620 and 320×568, CI's fonts | The canvas at 280×620 restored, at both versions | **0 of 87 sequences** acted, at both versions |

A sequence of six includes every sequence of three that begins it: a restoration on the third press would show, as it did before. The candidate's `Q9` presses three and six separately.

**The mechanism is gone, and only it.** Probe S gives the focus to each thing in the panel that can take it, with the canvas's question open, on both builds, and compares.

| | Reviewed | Corrected |
|---|---|---|
| The panel itself given the focus, 280×620 | The panel scrolls back 67 px and the acting button comes down 67 px | **No scroll, no movement** |
| The same at 280×653 and 390×844 | 81 px; 130 px | None |
| Every real control (ten at each of four sizes: Close, the two answers, the tabs, the disclosures) | Scrolled clear of the bar as the rule intends | **The same control for control**, to the one pixel the clearance correction adds at 280 px. None is left covered |

**The new test detects the old defect.** `Q9` on the reviewed build, CI's fonts: **6 of 6 fail**, with the approval restored in four, the question moved by 66 to 68 px, and clearances of 35.906 and 35.594 px named. On the corrected build: 6 of 6 pass with CI's fonts at 0.9.1, 6 of 6 with this machine's, 6 of 6 with CI's fonts at A2UI 1.0.

**What must still work, does.**

| | Result |
|---|---|
| Deliberate confirmation | Probe R: the opener, then the acting button, restored or withdrew once in 10 of 10. `Q9` restores at the end of each of its tests |
| Cancellation | Probe R: Escape cancels and the focus returns to the control, 10 of 10. `Q9` cancels by the safe choice, nothing changed |
| Keys | Probe R: Enter twice and Space twice open on the safe choice and change nothing, 20 of 20. `Q4` by Enter and Space, 18 of 18 |
| Keyboard focus revealed under the sticky bar | The repository's own tests of it (`composer-interaction-readiness.spec.ts`, with `I4`): 53 tests at A2UI 0.9.1 with CI's fonts. 51 passed in the run; the two that did not (`P6 844x390`, `P7 800x360`) lost this review's own test server, and pass when run again. Probe S, above |
| A person's own scroll | Kept: `Q5 (CSA-AC4)` passes. And a scroll between two presses still has the effect CC-RL-1 describes (section 3), which is the person's act |

## 3. The remaining questions

### 36 px

**Met, in what was measured.** Probe G1 reads the acting button's distance from the pressed control on every frame from the moment it is in the document, unrounded.

| | Reviewed | Corrected |
|---|---|---|
| The canvas's question, CI's fonts, 280 to 320 px wide, natural and wider text, five places | 35.594 px at the least; 35.906 and 35.969 px at 280 px | **36.000 px at the least** (58 openings); 36.906 and 36.969 px at 280 px; 36.594 px where it was 35.594 |
| The same, this machine's fonts | 35.594 px at the least | **36.594 px at the least** (39 openings) |
| From the version menu (probe V) | 52 px at the least | 104.7 px at the least, in 48 openings at 280×653, 360×640 and 390×844 (fewer sizes than the first review's 104 openings) |

The question stands one pixel further off where it was short, and where it was not short it stands where it did. Never overlapping the pressed control, never under the pressed point. `Q9` asserts 36 px with 0.01 px allowed, where the older tests allow 0.6; those were not changed.

This says nothing for a pinched page, a screen with more than one device pixel to a CSS pixel, or real browser zoom. The record says so itself (section 36), and they are A8's.

### CC-RL-1

**Accurately recorded now.** Section 37 says it is about a person who scrolls on purpose between two presses, says "CFR-1 was not that: there the application scrolled", and gives its extent by width and text. This review's scroll probe (G3) agrees with that table where they overlap:

| | Recorded | Measured here |
|---|---|---|
| 280 px, CI's fonts, text as it is | 10 px outside the right edge | The same: 5 of 16 there, 0 of 32 inside |
| 280 px, CI's fonts, an eighth wider | The middle, the left edge, 10 px outside it | The middle, 5 of 16. The left edge is not a point of this probe |
| 300 and 320 px, CI's fonts, an eighth wider | 10 px outside the right edge | The same |
| 300 and 320 px, text as it is | None | None |
| This machine's fonts | 280 and 300 px with wider text; otherwise none | The same |

The correction neither narrows nor widens it: the cells are those of the first review, to one opening. It stays a documented limitation under the standard's section 5.

### Regression impact

| | Result |
|---|---|
| `E3`, `M3` | 18 of 18 with CI's fonts at 0.9.1; 18 of 18 with this machine's fonts at 1.0 |
| Key against pointer geometry (G4) | The same to 0.016 px, at four sizes, two text widths, both font settings |
| F-7 | `Q6`: 4 of 4 at A2UI 1.0. At 0.9.1 with CI's fonts two passed in the run and two (320×568, 375×548) lost this review's own test server; both pass when run again. Probe V: 48 openings from the version menu; the acting button is never under the item or the pressed point, and 0 of 288 presses that go on reach it |
| Sticky clearance | Above: probe S, and the repository's tests |
| Focus restoration | `Q4` by key, 18 of 18; `Q7`, the Playground's Escape, passes. Probe F: in 10 of 10 the focus arrives on something visible; it is on nothing for 0 to 20 ms on the way, as before. The test files' older assertions are not changed, so the first review's reading of them stands |
| `Q8`, `Q5 (CSA-AC4)` | Pass |

### Semantics and build isolation

| | Result |
|---|---|
| Domain semantics | Unchanged. The two changed files hold placement and scrolling only; no handler that decides, stores or runs is in the diff. Nothing under `packages/`, the workflows or `preview-view.tsx` is changed |
| Default artifact | Built here from `a583fe58`: 30 files, 27 byte-identical to `main`'s, and `index.html`, `index.txt` and `404.html` differ only in the build's identifier and one further generated token. No confirmation marker. The guard passes: 30 files clean of 138 markers |
| Experimental and local-only | Each differs from the reviewed candidate's in the chunks that hold the two changed modules and in the files that name them. The local-only artifact carries all four runner markers, the experimental one none |
| Local-only build | Probe R on four local-only routes at 390×844, A2UI 0.9.1: 0 of 32 sequences acted, as in the first review. Not run at 1.0 |
| A later increment | Not begun: the open pull requests are 203 and the old 176 |

## 4. The earlier findings

| | Now |
|---|---|
| **CFR-1** | **Closed** |
| **CFR-2**, CC-RL-1 understated | Corrected in the record (section 37). The limit stays, as the owner decided |
| **CFR-3**, the 36 px wording | Closed: the clearance is corrected and section 37 withdraws "met, 36.0 px" for the reviewed build |
| **CFR-4**, the Design tab after Withdraw | Recorded for A8, as decided. Not re-examined |
| **CFR-5**, 40 px buttons at 844×390 | Recorded for A8, as decided. Not re-examined |
| **CF-N1**, **CF-N2** | As decided. Not re-examined |
| The criteria the first review found met | Still met: nothing in the diff reaches them, and CI passed the whole suite at the corrected head |
| CSA-AC1 | Now met on the canvas route too, in what was pressed |
| CSA-AC3 | Now met, in what was measured |
| Real devices, high-density screens, screen readers, real browser zoom | A8, unchanged |

New findings: **none**.

One note for the record, not a finding. The candidate says the first review's geometry probe "ends each run in a failure" of its own making. That is right: its last check expects that nothing was restored, and its own deliberate-scroll step restores. Nine of its ten tests here end so, for that reason alone ([LIMITATIONS.md](LIMITATIONS.md)).

## 5. Recommended decision

**Accept CSA-1 at `a583fe58`**, with the limitations its record documents (CC-RL-1 and CC-RL-2 as now described), CFR-4, CFR-5 and the device, screen-reader and zoom checks under A8, and CF-N1 and CF-N2 as already decided. Merging, deploying and CSA-2 are separate decisions and were not touched.
