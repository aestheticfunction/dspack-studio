# CSA-1, the confirmation foundation: independent acceptance review

**Verdict: TARGETED REVISIONS REQUIRED.** One finding blocks acceptance (CFR-1). Everything else that was checked holds.

Pull request 203, candidate `5ea3f9b159adc96f8cb0d70dcaa5f3eb7cced45d`, reviewed on 26 December 2026 between 10:43 and 11:58 UTC, inside the three-hour timebox. Nothing was merged, deployed, activated or rerun; the candidate branch was not written to; production was read by GET only. CSA-2 is not begun. The review stops here, at the product owner's decision.

What was not verified is in [LIMITATIONS.md](LIMITATIONS.md). The skill packs and how they were applied are in [skills/revisions.md](skills/revisions.md).

## 1. What was reviewed

| | Stated | Found |
|---|---|---|
| Candidate | `5ea3f9b1…` | Head of pull request 203 (open, draft, mergeable, 20 commits, 717 files, branch `claude/beautiful-cray-yd4ikn`) |
| Baseline | `73948438…` | Head of `main`, and the pull request's base. `main` has not moved |
| Tested merge | | `88d9f0b81de80b063b8a1ada8c9cdf7cf4aa0881`, parents `main` and the candidate. Its tree, `5fe33e80…`, is the candidate's tree, since `main` is the merge base |
| Passing CI | 51899670043, attempt 1 | Success at the candidate; its log checks out `88d9f0b`. `test` and `protocol-p0` passed; `production-hosted-ai-off` skipped, as on every branch. Playwright: 109 passed and 4 skipped; 294; 91; **1,837 passed and 5 skipped**; 69; 10 |
| Failed CI, preserved | 51852296198, attempt 1 | Failure at `94e2ed7c`: 8 failed (`IS-RL-6 E3` at 280×620, 280×653, 300×580 and `M3` at 360×640, in both A2UI projects), 1,823 passed, 5 skipped |
| | 51883693694, attempt 1 | Failure at `6cae3e87`: 1 failed (`Q4 Discard a draft 390x844 Space 1 times`, 0.9.1 project), 1,836 passed, 5 skipped |
| Reruns | | None. The branch has exactly these three runs, each at attempt 1. The logs the candidate preserved are byte-identical to GitHub's |
| Skipped tests | | 4: `bench.spec.ts` and three of `generated.spec.ts`, which need a manual setting. 5: tests of `composer-d11a*` and `composer-f2-buttons-experimental` that are skipped at A2UI 1.0 by their own text. The pull request adds no `skip`, `fixme` or `only`. No confirmation test is skipped |
| Production | deployment `c4537a62`, version `7b69fae6` | Deployment `c4537a62-b78e-410a-881b-e0a72a1dde1a` of 25 December, version `7b69fae6-7d5b-4998-aa1c-dc5fc7151b61` at 100%, read before the work and again after this record was pushed |

## 2. The finding that blocks acceptance

### CFR-1. Three presses at one place restore an approval, with no scroll by the person

**Where.** "Restore approval…" on the canvas, at 280 px wide, with the fonts CI uses and text at its natural width. Both A2UI versions.

**What happens.**

1. A tap 10 to 15 px to the right of the control. The browser moves it to the control, and the question opens. The acting button is 17 px to the side of the control and 35.9 px above it.
2. A second tap at the same point. It meets words of the panel. The focus moves from the safe choice to the panel itself.
3. On that focus the application scrolls the panel (`sticky-clearance.ts`, `reveal()`: `scrollTop` from 372 to 305). The question moves down by 67 px. The acting button now stands in the rows that were pressed, 7 px from the tap.
4. A third tap at the same point. The browser moves it to the acting button. The checks run and the approval is restored.

With gaps of 70 ms the three taps take under a quarter of a second. With no second press, the question does not move (watched for 2.5 s).

**How often.**

| Probe | Candidate | `main` |
|---|---|---|
| D, six taps beside the right edge, CI's fonts, A2UI 0.9.1 | **4 of 72** restored: 280×620 and 280×653, 10 px out, the control at the foot of what is seen, gaps of 70 and 250 ms | 0 of 48 |
| D, the same at A2UI 1.0 | **4 of 16**, the same four cases | not run |
| D, the same at 0.9.1 with motion on (the other probes ask for reduced motion) | **4 of 16**, the same four cases | not run |
| D, this machine's fonts | 0 of 72 | 0 of 48 |
| R, the wider matrix (section 4), the canvas at 280×620, CI's fonts | Restored at 15 px out with a 16 px contact, at both A2UI versions | not run |
| G2, six presses at four points, 280 to 320 px wide, natural and wider text | CI's fonts: **6 of 64** sequences. This machine's fonts: **3 of 64** | **0 of 64 and 0 of 64** |

G2 shows the edges of it. With the text drawn about an eighth wider (1 px of letter spacing), it also happens at 300 and 320 px wide with CI's fonts, at 280 and 300 px with this machine's fonts, and once by **mouse**, 1 px inside the control's left edge (280 px, CI's fonts, 140 ms apart). At natural width with this machine's fonts it did not happen at any size.

**Why it matters.**

- **S1**, the governing rule: repeating a press at the place first pressed never causes a consequential act. Here it does, and the act changes approval state.
- **S4** and **S11**: giving focus does not scroll, and nothing in or around an open question moves. Here the application moves it.
- **CSA-AC1** names this range: 15 px outside each edge, six presses, by tap.
- **Decision 39** kept "the side-by-side protection of the canvas's confirmation at narrow widths". `main` did not act in any of these cases.
- It is not the retained limit. CF-RL-2 and CC-RL-1 are about a person who scrolls between two presses. Here the person only presses.

**Why the candidate's evidence did not show it.** Its repeated-press and scrolled probes press at points inside the control. Its tests at the edges press twice. `Q8` reads where the buttons stand when the question opens, and 17 px to the side passes it.

**Severity: high against the criterion.** For Pilot A it is narrow but real. 280 px is rare. 300 and 320 px with larger text are not. The act is reversible by withdrawing again, and restoring still requires the checks to pass. But approval state is the thing the Pilot must protect from an unintended act.

**What a correction has to show.** That an open question does not move unless the person moves the page, at 280 to 320 px, with natural and wider text, under both font settings; and that six presses from 6 px inside to 15 px outside each edge of the canvas's control, by tap and by mouse, restore nothing. The review does not prescribe the change.

## 3. Acceptance criteria

| | Result | Basis |
|---|---|---|
| **CSA-AC1** Repeated presses, no act | **Not met** on one route in the conditions of CFR-1. Met on every other route and size pressed | Section 4; CI |
| **CSA-AC2** The same, pinched | Met as far as checked: CI, and the candidate's `Q2` for two controls here under both font settings | Section 4. Not probed independently |
| **CSA-AC3** 36 px clear from the first frame | **Not met as written**, by up to 0.41 px (section 6, first row). Never overlapping, never under the pressed point | Probe G1 |
| **CSA-AC4** No sideways movement; cancelling returns | Met where checked (`Q5 (CSA-AC4)` here; CI) | The exception at 640×320 the candidate records was not re-examined |
| **CSA-AC5** Enter, Space, Escape, focus | **Met**: 200 of 200 Enter and Space pairs opened on the safe choice and changed nothing; Escape 100 of 100, the focus back on the control | Probe R |
| **CSA-AC6** Acts once | **Met**: 98 of 98 deliberate acts removed or changed one thing, once. See CFR-4 | Probe R |
| **CSA-AC8** Another editor or question open | Met in CI and in `Q5 data fields` on the local-only build | Not probed independently |
| **CSA-AC9** Aimed at, it acts at once | **Met** by tap (98 of 98) and by Enter and Space (the candidate's `Q4`, 36 of 36 here) | Probes R, F |
| **CSA-AC10** Role, name, description, 44 px, no overflow | **Met** at the sizes named by S9: every question is a `group` with a name and a description; no clipping, cut label or page overflow in 206 openings of the canvas's question from 280 px. See CFR-5 | Probes R, G1 |
| **CSA-AC11** Default artifact unchanged | **Met** | Section 7 |
| **CSA-AC12** Acting button outside what is seen | Met in CI. Not probed here | |
| **CSA-AC13** No change to authority, storage or execution | **Met** by reading: every handler that decides, stores or runs is the one `main` has; the foundation imports only React and itself. The candidate's stored comparison was read, not rerun | Section 7 |
| **F-7** | **Met**: 104 openings from the version menu, 0 frames with the acting button under the pressed point, 0 of 624 further presses reached it | Probe V |
| The nine controls and the Playground's Escape | Each migrated control was exercised. `Q7` passes here under both font settings and both A2UI versions | Probe R; CI |
| Domain authority stays with the controls | **Met** | Section 7 |

## 4. Independent probes and negative controls

All in Chromium (Chrome for Testing 159.0.8154.112), driven through the browser's own input pipeline, against the artifacts built here from the candidate and from `main`. "CI's fonts" means only DejaVu Sans is offered, which reproduces CI's 142 px control; "this machine's fonts" resolves to Inter, 134.17 px. Sources are in [probes/](probes/), every observation in [outputs/probes/](outputs/probes/).

| Probe | What it did | Result |
|---|---|---|
| **R** Repeated activation | The nine controls and three more ways to the approval question; six presses at ten places (centre, 1 px inside each edge, 10 and 15 px outside); tap and mouse; gaps of 0 to 400 ms; 16 px contact. Sizes 280×620, 320×568, 390×844, 844×390. Both font settings at 0.9.1; CI's fonts at 1.0; four controls on the local-only build | **785 sequences, 2 acted**: the canvas route of CFR-1, once at each A2UI version. 229 outside points were not pressed because another control was within reach, and 10 inside sequences are void (section on limits) |
| **R**, keys and the deliberate act | Enter twice, Space twice, Escape; then the opener and the acting button by tap, six times | Keys 200 of 200; Escape 100 of 100; 98 of 98 acted once |
| **G** Geometry of the canvas's question | Clearance on every frame from insertion; six presses; a scroll between two presses; key against pointer; the deliberate act. 280 to 390 px wide, natural and wider text, both font settings, candidate and `main` | Section 6 and CFR-1, CFR-2. Key and pointer agree to 0.016 px. The deliberate act restores every time |
| **D, M, T** Diagnosis of CFR-1 | Press by press; whether the question moves by itself; which code scrolls | Section 2 |
| **F** Focus after an act by key | Section 5 | Section 5 |
| **V** F-7 from the version menu | Withdraw and Restore, five sizes, four points of the item, mouse and tap; the acting button's box on every frame for 20 frames, then six presses more | 104 openings: never under the pressed point; 0 of 624 presses reached it |
| The candidate's own tests | `E3`, `M3`, `Q6`, `Q7`, `Q8`: this machine's fonts at both versions, CI's fonts at 0.9.1. `Q2` (two controls), `Q4` by Enter and Space (all nine), `Q5 (CSA-AC4)`: CI's fonts at 1.0, this machine's fonts at 0.9.1 | 78 of 78; 42 of 42 |
| Local-only build, through the repository's local runner | `Q3` for seven controls, `Q4` by key for three, `Q5 data fields`; approvals in a project (`W`, `X`, `E3`); probe R for four controls | 14 of 14; 12 of 12; 32 sequences, none acted. A2UI 1.0 on this build was not verified |

**Negative controls.**

| Control | Result |
|---|---|
| `main`, in CFR-1's conditions | Did not act: 0 of 96 (probe D), 0 of 128 sequences (G2) |
| The second press left out | The question does not move |
| Focus that never arrives (probe F, `lost`) | The corrected assertion fails, 12 of 12 |
| A probe fault, found and corrected | Probe R first failed for a data field's Remove at 390×844 because the opener stood under the panel's tabs and its presses met the tabs. Brought clear, it passes under both font settings. The fault was the probe's |

## 5. The two CI corrections

### E3 and M3

| | |
|---|---|
| The defects | CI's failures read "canvas: and in no column of it … Received −88" and "−98": the acting button shared 88 to 98 px of columns with the control. `M3` failed on unequal geometry between key and pointer. Both are in CSA-1's own placement code, as the candidate says. They were verified against CI's output and the diff of `d00030c5`; `94e2ed7c` was not rebuilt here |
| The correction, measured here | Beside the control: 17 px at 280 px wide and 36 px from 300 px with CI's fonts; 29.8 px and 36.8 px with this machine's. Key and pointer within 0.016 px. `E3`, `M3` and `Q8` pass under both font settings |
| The intended act | Reachable every time: aimed at, it restored in every case tried |
| The unintended act | **Not prevented in the conditions of CFR-1** |
| A scroll between two presses | At points inside the control: 0 of 32 reached at each size and font setting, at natural width, as the candidate reports (its 0 of 336 pressed inside the control only). At 10 px outside the right edge, with CI's fonts at 280 px: **5 of 16**. With wider text: CFR-2. On `main`, in this probe: 0 at every size, point and width. The candidate reports 27 of 280 on `main` with its own probe; the two were not reconciled |
| F-7 | Probe V, above. The candidate's evidence for it is coherent with what was measured |

### Q4, the keyboard discard

| | |
|---|---|
| Test-only | **Yes.** After `6cae3e87` the only file changed outside the documents is `e2e/composer-confirmations.spec.ts`, 10 lines added and 2 removed, in one assertion |
| Bounded | Yes. It polls with the suite's own 5 s; no sleep, retry, longer timeout or skip |
| Not weakened | It asks more than before: the focused element must be in the document, drawn, and labelled. Before, anything but the page body passed |
| Lost focus still fails | **Yes.** With the application's deferred focus disabled, the assertion fails with "nothing" after 4.9 s: 8 of 8 at 0.9.1 and 4 of 4 at 1.0 |
| **Demonstrated** | After an act by key the focus is on nothing for 6 to 20 ms before the application gives it: 12 of 12 cases that defer it. With every frame 116 ms late, the old single read fails 8 of 8 and the new assertion passes in 107 to 367 ms |
| **Inferred, not shown** | That this gap is what failed in CI. It is consistent with one failure in one project, but CI kept no trace or screenshot, and the failure has not been reproduced unforced, here or by the candidate |
| What remains loose | A focus that arrives after four seconds would also pass. The requirement sets no time, and normal runs take milliseconds |

## 6. The known limitations

| Limitation | Measured here | Disposition |
|---|---|---|
| **35.5 px against 36** | The least clearance on any frame was **35.594 px**; 35.906 and 35.969 px at 280 px wide with natural text; 36.000 px or more from 300 px wide with natural text. S2 and CSA-AC3 say 36. The tests have allowed 35.4 since the first commit, so nothing was loosened, but the first statement of CSA-AC3 in the record ("36.0 px", "Met") no longer holds | **Acceptable only as a deviation the owner accepts by name.** It is 0.03 to 0.41 px, comes from scrolling in whole pixels, and is not what causes CFR-1. It is not "met": the record should say "not met as written, accepted" |
| **280 px, wider text, a deliberate scroll** (CC-RL-1) | Confirmed, and wider than recorded: see CFR-2 | **Acceptable as a documented limitation** under the standard's section 5, since the person moved the page, **once its extent is recorded correctly**. CFR-1 is not part of it |
| **CF-N1** "The checks need to run again." stays after a data field is changed | Read in the code; unchanged from `main` | **Previously assigned follow-up** (CSA-3). Wrong words, nothing lost |
| **CF-N2** "Opened …" covers Discard the outline on a phone on its side | Not re-examined | **Acceptable documented limitation**, inherited, nothing lost |
| **Real devices, screen readers, real browser zoom** | Nothing here speaks for them. Every tap in this review and in the candidate is Chromium's emulation | **Previously assigned follow-up** (A8). Not a blocker for CSA-1. CFR-1 depends on how a browser moves a tap, so A8 should include it |
| **The missing Playwright report on failure** | On both failed runs the step "Upload Playwright report on failure" ran and concluded success, yet neither run holds an artifact. No run has any | **Previously assigned**: the reliability checkpoint, item 1. Not a CSA-1 requirement |

## 7. Evidence integrity and build isolation

| | Result |
|---|---|
| Manifests | 82 in the candidate. 81 verify in full. One is partial: `functional/a6-2-evidence/main-ci-failure`, 27 of 28, `production/prod-specs.log` absent. **That is the inherited exception: `main` has the same** (75 manifests, 74 in full). The five CSA-1 manifests (242, 134, 21, 38 and 15 lines) verify in full, with no unlisted file. **No new integrity failure** |
| Earlier records | Since PJS-1's closure, CSA-1 added lines to A6-DECISIONS.md and ROADMAP.md and removed none |
| Code outside the experimental tree | None. The 23 files changed outside the documents are under `apps/composer/experimental/`, `e2e/`, and one Playwright configuration |
| Default artifact | Built from `main` and from the candidate in one directory: 30 files each, 27 byte-identical, 3 differing only in the build's own identifier. No confirmation marker in it. The repository's guard passes: 30 files clean of 138 markers |
| Experimental and local-only | The foundation is in both. The local-only artifact carries all four runner markers and the experimental one none |
| Authority, publication, execution, persistence, approval | Unchanged. `withdrawNow` and `restoreNow` call the same authority and now return what they say. Removals call the same operations. `confirm/` holds no storage, network or approval code |
| Production | Unchanged: the same deployment and version; 29 of 29 public files byte-identical to the list the candidate recorded; `/api/authority` 404; `/api/models` answers `scripted` only. Uploads after the deployment are branch previews; none is deployed |
| A later increment | Not begun. No branch, pull request or upload after the candidate, other than this review's branch |
| Test thresholds | Not loosened: the 35.4 px and 43.5 px allowances are in the first test commit |

## 8. Other findings

| | Finding | Severity | For Pilot A |
|---|---|---|---|
| **CFR-2** | CC-RL-1 understates where a deliberate scroll can bring the acting button to the pressed place. Recorded: 280 px wide with text a sixth wider. Measured: also at 280 px with CI's fonts and natural text, for a tap 10 px outside the right edge (5 of 16); and with text an eighth wider at 300 px (inside the right edge too) and at 320 px. `main` did not do so in this probe | Medium, for the record's accuracy | The limit itself is retained by the standard. Its description should be corrected with CFR-1 |
| **CFR-3** | The record still says CSA-AC3 is met at 36.0 px in section 13, and 35.5 px in section 24 | Low | Wording, with the owner's acceptance of the deviation |
| **CFR-4** | After Withdraw at 280 and 320 px wide, the presses that go on reach the panel's Design tab (8 of 98 acts). The record says they reach no control. A tab changes no authored data, so CSA-AC6 holds | Low | None |
| **CFR-5** | On a phone on its side (844×390) the acting buttons of Remove this screen…, Discard the outline and Discard a draft are 40 px high. S9 asks for 44 px "on narrow screens", which by width this is not | Low | For A8's device pass |

None of CFR-2 to CFR-5 blocks acceptance.

## 9. Recommended decision

**Do not accept CSA-1 as it stands. Authorize one bounded correction within CSA-1 for CFR-1**, with the record of CC-RL-1 corrected (CFR-2) and the 36 px deviation either accepted by name or closed (CFR-3). Then one CI run and a short re-review of that correction only.

The alternative is to accept CFR-1 as a documented limitation for Pilot A, on the ground that it needs a 280 px screen or enlarged text and emulated tap adjustment. The review does not recommend it: the act is an approval, `main` does not do it, and decision 39 said this protection was kept.

Everything else in CSA-1 can stand as reviewed.
