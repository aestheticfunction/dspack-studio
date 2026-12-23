# Pre-Pilot accessibility and interaction readiness: the second targeted revisions (TR-3, TR-4, TR-5) — targeted independent acceptance review

The targeted independent acceptance review of draft pull request #199 of `aestheticfunction/dspack-studio` at the
exact head `eebbb07c33efd8340815a93e02909aa4c717c7cd`. It follows my two earlier reviews of the same pull request: the
original at `143e516` ([../interaction-readiness-review/](../interaction-readiness-review/), published at `fad47fb`)
and the targeted review at `a520dda`
([../interaction-readiness-corrections-review/](../interaction-readiness-corrections-review/), published at
`6b04c37`), which required three revisions: **TR-3** (a control pressed with a mouse near the sticky bar receives its
click; findings F-2 and F-3), **TR-4** (a field under the bar by less than half a pixel has its guidance shown;
finding F-4) and **TR-5** (the record, by addition). As asked, it concentrates on those three and on whether what was
previously accepted is preserved.

**Verdict: ACCEPT.** TR-3 resolves F-2 and F-3: held as an ordinary click is held, 120 of 120 presses on F-2's cases
and 30 of 30 on F-3's were delivered at the head, where `a520dda` delivered 30 of 120 and 0 of 30; of 726 placements
of every control that can stand against the bar, the panel moved while the button was down in none. TR-4 resolves F-4
at both subpixel positions. TR-5 corrects the record accurately and by addition. The keyboard, touch, the recovery
work and the focus restoration are as they were.

Two things are for the owner. Neither is a condition of the verdict.

**IR-RL-9 is not material to Pilot and can be retained under A8 without further implementation.** After a first press
that makes the panel move, a second press at the same point is usually lost; within about 5 px of the bar's edge it
can select the neighbouring row of a list, apply the designer's own pending text, or move focus to the next field; and
a double or triple click there does not select the text pointed at, once. Nothing is removed or lost, and the next
press works. A dragged selection and ordinary repeated use are unaffected.

**F-5 is material to Pilot, and it is separate from IR-RL-9.** A second press at the place where a state's **Remove…**
was pressed can land on the confirmation's removing button: the state is removed, the declarations that depended on it
are rewritten, and Undo does not bring it back. TR-3 does not cause or change it. It is in `main` at landscape phone
sizes. This pull request has widened it since `143e516`, and at 360 × 640, 375 × 667 and 390 × 664 has made it
possible where at `main` it is not. **Both my earlier reviews missed it.** I do not make it a condition: the fault is
the confirmation's, it is inherited, its correction is outside I4's authorization, and TR-3 to TR-5 leave it exactly
as it was. I recommend the owner designate it, by name and beside IR-RL-5, a mandatory correction before Pilot,
separately authorized; whether this pull request should wait for it is the owner's to direct.

What was asked, in brief (REVIEW.md, section 1, has the table):

1. **F-2 and F-3 are resolved for ordinary mouse activation**, without degrading the keyboard (the original probe 62
   of 62; its pairwise search byte-identical to `a520dda`'s) or touch (70 of 70 taps delivered).
2. **F-4 is resolved** at 800 × 360 from 490 px and at 844 × 390 from 444 px; my geometry probe, unedited, passes 30
   of 30 where six expectations failed at `a520dda`.
3. **E-15 is accurate**, reproduced with my own builds, and **the corrected controls are meaningful**: seven of ten
   mutants are caught, each by the test the record names; the three survivors are not faults at the head.
4. **TR-5 is accurate, by addition, with history kept**; both earlier reviews are preserved byte for byte.
5. **IR-RL-9**: not material to Pilot; retained under A8; no further implementation. **F-5**, found while classifying
   it: material to Pilot; not a condition; recommended as a separate mandatory pre-Pilot correction.
6. **Recovery and accessibility as accepted are intact**, and **regression, isolation, evidence integrity and
   exact-head CI are verified**: 1,400 of 1,400 repeated presses keep focus; the candidate's spec fails first at
   `a520dda` and passes at the head; my own complete run of the experimental suite passed 1,223 with 5 skipped, CI's
   totals for run 50954818539 on the exact head; the default artifact is unchanged; 57 of 58 manifests verify in full
   (the exception is inherited); production serves the earlier build with hosted AI off.
7. **The Overview reading of 1.7257 is a watch-range excursion, not a threshold failure**, and is recorded as one (in
   the pull request's description). It passes the limit of 2.1; the limits are unchanged and nothing is recalibrated.

IR-RL-5 is unchanged and remains a separate mandatory correction before Pilot. A8's real-device, other-browser and
screen-reader verification is retained in full and not begun, with three additions to its list. Every deferred
obligation and the performance thresholds are preserved. The review is [REVIEW.md](REVIEW.md); what it did not
establish, and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md).

This directory is published on the branch `claude/gallant-ramanujan-ysz280`. The commit adds only this directory. The
pull request and its branch were not changed: nothing was pushed to it, commented, merged, deployed or activated, no
correction was implemented, and no other increment was begun (`outputs/identity/pr-state.txt`). The two earlier
reviews' directories are not edited.

## Contents

| Path | What it is |
|---|---|
| `REVIEW.md` | The review and its verdict |
| `LIMITATIONS.md` | The limits of this review, and its own errors, the omission of F-5 from both earlier reviews among them |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory (`sha256sum -c SHA256SUMS`) |
| `probes/zz-review.playwright.config.ts`, `probes/zz-review-ir.spec.ts` | The original review's wrapper configuration and probe, byte for byte as published at `fad47fb` |
| `probes/zz-review-tr.spec.ts`, `zz-review-tr-short.spec.ts`, `zz-review-tr-pointer.spec.ts`, `zz-review-tr-label.spec.ts` | The second review's four probes, byte for byte as published at `6b04c37` |
| `probes/zz-review-tr3.spec.ts` | **This review's probe.** S (an inventory: one held press on every control placed against the bar), W (the band above the bar in which a second press finds another control), K (a select: who moves the panel, and when), D and DT (the same point pressed, or tapped, twice for real), R (repeated use), T and TD (text selection; a dragged selection stage by stage), U1 to U4 (the press's bookkeeping: a pan, a press at the panel's edge, a key during a press, the secondary button), C and CT (Remove… pressed at every place against the bar, and where the removing button comes to rest), CX and CXT (the double press on Remove… for real, on a fresh composition each time) |
| `probes/tr3-summary.py`, `repeat-compare.py`, `confirmation-table.py`, `pointer-compare.py` | Tables of that probe's observations, and the side-by-side tables at four builds |
| `probes/probe-summary.py`, `tr-summary.py` | The earlier probes' tables, as published before |
| `probes/probe-runs.sh`, `geometry-runs.sh` | The earlier probes, unedited, at the head: the original probe and its pairwise search; the geometry probes and their searches |
| `probes/alone-runs.sh` | Every run of this review's probe, at the head and at the artifacts of `a520dda`, `143e516` and `main`; the second review's pointer probes, RU-RL-1a's repeated presses and the V5 budget, each alone. Its header lists the steps |
| `probes/spec-runs.sh` | The candidate's spec against `a520dda`'s artifact (failing first) and the head's, once and three times over |
| `probes/mutants-r3.py`, `mutant-runs.sh`, `mutant-summary-r3.py` | Ten one-change mutants of the head's module and an unchanged control, each built and run against the candidate's tests at both A2UI versions, and the table |
| `probes/full-experimental.sh`, `unit-regression.sh` | The complete experimental suite; `pnpm test` and `pnpm -r typecheck` |
| `probes/build-head.sh`, `artifact-compare.py` | The three artifacts at the head and their comparison with `a520dda`'s and `main`'s |
| `probes/identity-scope.sh`, `record-additions.py`, `pr-state.sh` | Scope per commit and what is preserved; that the record's changed lines are additions; the pull request's state |
| `probes/ci-identity.sh`, `ci-extract.py` | CI's run, jobs, steps and log totals |
| `probes/verify-manifests.py` | Every checksum manifest from a clean extract |
| `probes/production-read-only.py` | The read-only production read-out |
| `outputs/identity/` | Scope and preservation; every manifest at the head; the pull request's state during the review and at its end |
| `outputs/probe/` | The original probe, unedited, at the head: its run, observations and summary, the difference from the summary published for `a520dda`, and the pairwise search (`interrupted/` is what a run stopped at its time limit left behind) |
| `outputs/geometry/` | The second review's geometry probes, unedited, at the head: every whole-pixel position (F-4), the short viewports, the backward and forward searches, pictures, and the differences from the summaries published for `a520dda` |
| `outputs/pointer/` | The second review's pointer probes, unedited and alone, at the head; `pointer-four-builds.txt` sets them beside that review's figures for `a520dda`, `143e516` and `main` |
| `outputs/repeat/` | This review's probe. At the head: the inventory, the band, the select and the bookkeeping (`inventory-*`), repeated presses and taps (`presses-*`, `taps-*`, `presses-later-*`), repeated use, text selection (`selection-*`, `drag-selection-*`), the confirmations (`confirmations-*`, `confirmation-taps-*`), the double press (`double-press-*`). The same at `a520dda`, `143e516` and `main` where named. `presses-four-builds.txt`, `taps-four-builds.txt` and `confirmations-four-builds.txt` are the comparisons of REVIEW.md sections 7 and 8. `probe-versions/` holds the differences between the probe as each run used it and as published |
| `outputs/controls/` | The mutants: builds, diffs, each run, the summary |
| `outputs/rl/` | RU-RL-1a's repeated presses at the head |
| `outputs/regression/` | The candidate's spec; the complete experimental suite; units and types; the V5 budget, `a520dda` and the head alternately |
| `outputs/isolation/` | The builds, and the comparison of the artifacts with `a520dda`'s and `main`'s |
| `outputs/ci/` | Run 50954818539: identifiers, jobs and steps, the commit checked out and its tree, every total, the V5 ratios |
| `outputs/production/` | The read-only production read-out at the start and at the end |
| `outputs/alone-progress.txt` | The order and times of this review's own probe runs, with the checksum of the probe each used |

## Reproducing

From a checkout of `eebbb07` with dependencies installed:

1. `probes/build-head.sh` builds the three artifacts. Put the experimental artifacts built from `a520dda`, `143e516`
   and `main` beside the head's as `apps/composer/out-a520`, `out-143` and `out-base`; `probes/artifact-compare.py`
   compares them.
2. Copy `probes/zz-review.playwright.config.ts` to the repository root and the six `probes/zz-review-*.spec.ts` files
   to `e2e/`. None is part of any suite.
3. `probes/probe-runs.sh` and `probes/geometry-runs.sh` (the earlier probes); `probes/alone-runs.sh` with the steps
   wanted, the runs that depend on timing with nothing else running (steps 3, 4 and 5); `probes/spec-runs.sh`;
   `probes/full-experimental.sh`; `probes/unit-regression.sh`. `probes/mutants-r3.py` with `probes/mutant-runs.sh`
   needs a second worktree to build each mutant. Each script's header gives its arguments. `probes/tr3-summary.py` and
   the three comparison scripts make the tables.

The wrapper names this container's browser (`/opt/pw-browsers/chromium`) and scratch directory; change both elsewhere.
Paths in the outputs are this container's. Every value in every probe is synthetic. No account identifier, token or
address of a person appears in any file here.
