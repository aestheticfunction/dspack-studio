# Pre-Pilot accessibility and interaction readiness: the targeted revisions (TR-1, TR-2) — targeted independent acceptance review

The targeted independent acceptance review of draft pull request #199 of `aestheticfunction/dspack-studio` at the
exact head `a520dda3ef6d36356957ceef598244bb2eb64807`. It follows the original independent review of the same pull
request at `143e516` ([../interaction-readiness-review/](../interaction-readiness-review/), published at `fad47fb`),
which required two revisions: **TR-1** (keep multi-line fields and their guidance clear of the sticky approval bar;
finding F-1) and **TR-2** (correct the record by addition). As asked, it is limited to TR-1, to TR-2 and to whether
what was previously accepted is preserved.

**Verdict: TARGETED REVISIONS REQUIRED.** TR-1 resolves F-1 for the keyboard and TR-2 corrects the record accurately.
One thing previously accepted is not preserved. **F-2**: with TR-1 in place, a control that is partly under the sticky
approval bar and is pressed with a mouse is moved while the button is still down and does not receive its click. The
checkbox does not change; the button does not act. Held as an ordinary click is held, 0 of 30 presses were delivered
at `a520dda` for a checkbox and for a button pressed near the bar, at 390 × 844, 768 × 1024 and 844 × 390 and at both
A2UI versions, where `143e516` and `main` delivered 15 of 15. It concerns the layout that has the bar (a window under
900 px wide) used with a mouse or trackpad; taps were delivered in every trial and the keyboard is not involved.
Nothing is lost and a second press works, but it is a loss of activation introduced by the correction under review,
certain rather than occasional, and neither recorded nor tested.

**F-3 is an omission of the original review, disclosed here.** The same mechanism has been in the pull request since
`143e516`, in the step that shows a control's guidance: the "Always supplied" checkbox, pressed with a mouse on its
own box while its hint is under the bar, does not change (0 of 15 at `143e516`, 0 of 30 at `a520dda`, 15 of 15 at
`main`). The original review accepted that step without pressing anything with a pointer while it moved the panel. F-3
is outside the limit set for this review and is not a condition; I recommend the owner direct it with F-2.

Three revisions are required, within the existing authorization for I4: **TR-3** (the condition: a control pressed
with a mouse in the inspector receives that click wherever it stands against the bar, with a test that fails at
`a520dda`, and with what TR-1 established for the keyboard kept); **TR-4** (finding F-4: a field whose foot is under
the bar by less than half a pixel is left there with its hint hidden, at one whole-pixel position at each of 800 × 360
and 844 × 390); and **TR-5** (the record, by addition).

What was asked, in brief (REVIEW.md, section 1, has the table):

1. **TR-1 resolves F-1**: the original review's probe, unedited, passes 62 of 62 where it failed 4 at `143e516`; of
   2,198 single Tabs a version, none ends under the bar; 7,966 single steps in all, forwards and backwards, none under
   the bar.
2. **I4-AC2 is met; I4-AC3 is met but for F-4.** The reported 1.7 px case passes the criteria as written. It is one of
   eight or nine such positions a portrait size, and the record's reason for it is inaccurate (the lower side of the
   focus ring is under the bar there); not a condition.
3. **E-12 is accurate**, reproduced with my own builds, and **NC-T3 is a meaningful replacement control.** Twelve of
   fifteen mutants are caught; the three survivors are not faults at the head.
4. **TR-2 is accurate, by addition, with history kept**; three small inaccuracies in the new sections go to TR-5.
5. **RU-RL-1, RU-RL-1a and RL1a-D3 are intact**: the code is unchanged, its compiled chunks are byte-identical, the
   observations are the same line for line, and 1,400 of 1,400 repeated presses keep focus.
6. **IR-RL-5 is unchanged** and is designated by the owner, separately and by name, a mandatory pre-Pilot correction
   not implemented here. **IR-RL-8** is a retained limitation of test coverage, not material: exercised here, the JSON
   field is cleared wherever it fits.
7. **Regression, isolation, manifests, CI, production and thresholds are verified**: my own complete run of the
   experimental suite passed 1,203 with 5 skipped, CI's totals for run 50829525288 on the exact head; the default
   artifact is unchanged; 56 of 57 manifests verify in full (the exception is inherited); production serves the
   earlier build with hosted AI off; the performance thresholds are untouched.

A8's real-device, other-browser and screen-reader verification is retained in full and not begun, with three additions
to its list. Every deferred obligation is preserved. The review is [REVIEW.md](REVIEW.md); what it did not establish,
and my own errors, are in [LIMITATIONS.md](LIMITATIONS.md).

This directory is published on the branch `claude/gallant-ramanujan-ysz280`. The commit adds only this directory. The
pull request and its branch were not changed: nothing was pushed to it, commented, merged, deployed or activated, no
correction was implemented, and no other increment was begun (`outputs/identity/pr-state.txt`). The original review's
directory is not edited.

## Contents

| Path | What it is |
|---|---|
| `REVIEW.md` | The review and its verdict |
| `LIMITATIONS.md` | The limits of this review, and its own errors, the original review's omission among them |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory (`sha256sum -c SHA256SUMS`) |
| `probes/zz-review.playwright.config.ts`, `probes/zz-review-ir.spec.ts` | The original review's wrapper configuration and probe, byte for byte as published at `fad47fb` |
| `probes/zz-review-tr.spec.ts` | This review's probe for the keyboard: F1 (one Tab from every whole-pixel position near the bar), F2 (the same at a device pixel ratio of 3), X1 (the 1.7 px case, with pictures), PB and PF (one Shift+Tab, one Tab, from every wheel position), J1 (the Examples tab's JSON field); M1 and M2 are the first form of the pointer probe, superseded |
| `probes/zz-review-tr-short.spec.ts` | J2: the JSON field at short viewports |
| `probes/zz-review-tr-pointer.spec.ts` | The pointer probe: INV (which controls have guidance), MP (a held press of the mouse on a checkbox and a button, against the bar), MT (the same tapped), MC (the wide layouts) |
| `probes/zz-review-tr-label.spec.ts` | Its supplement: ML (the checkbox's label pressed), MF (a text field pressed and typed into), MS (a select pressed) |
| `probes/probe-runs.sh`, `tr-probe-runs.sh`, `pointer-runs.sh`, `label-runs.sh` | The runs of those probes at the revised head and, for comparison, at `143e516`'s artifact and `main`'s |
| `probes/probe-summary.py`, `tr-summary.py`, `i4-compare.py` | Tables of the probes' observations |
| `probes/candidate-spec-runs.sh` | The candidate's spec against `143e516`'s artifact (failing first) and the revised head's, once and three times over |
| `probes/mutants-tr.py`, `mutant-runs.sh`, `mutant-summary-tr.py` | Fifteen one-change mutants of the revised head's module and an unchanged control, each built and run against the candidate's tests at both A2UI versions, and the table |
| `probes/final-runs.sh` | The queue of runs that are sensitive to load, one after another: the candidate's spec, the mutants, RU-RL-1a's repeated presses, the V5 budget, the pointer probe alone, the complete experimental suite, units and types |
| `probes/full-experimental.sh`, `unit-regression.sh` | The complete experimental suite; `pnpm test` and `pnpm -r typecheck` (both called by `final-runs.sh`) |
| `probes/build-head.sh`, `artifact-compare.py` | The three artifacts at the revised head and their comparison with `143e516`'s and `main`'s |
| `probes/identity-scope.sh`, `record-additions.py`, `pr-state.sh` | Scope per commit and what is preserved; that the record's changed lines are additions; the pull request's state |
| `probes/ci-identity.sh`, `ci-extract.py` | CI's run, jobs, steps and log totals |
| `probes/verify-manifests.py` | Every checksum manifest from a clean extract |
| `probes/production-read-only.py` | The read-only production read-out |
| `outputs/identity/` | Scope and preservation; every manifest at the revised head; the pull request's state during the review and at its end |
| `outputs/probe/` | The original probe, unedited, at the revised head: its run, observations and summary, the difference from the summary published for `143e516`, and the single-Tab search at both versions |
| `outputs/i4/` | This review's probes: every whole-pixel position at the revised head and at `143e516` (`tr-probe-*`), the single steps (`tr-pairs-*`), the JSON field at short viewports (`short-*`), pictures of the 1.7 px case (`shots/`), the pointer probe under load (`pointer-*`) and its first form (`tr-pointer-*`, not relied on) |
| `outputs/i4/alone/` | The pointer probe and its supplement run alone, five trials a case, at the revised head, at `143e516` and at `main`: the figures of REVIEW.md section 4 |
| `outputs/i4/interrupted/` | What a run I had stopped left behind (LIMITATIONS.md, "My own errors", 2) |
| `outputs/controls/` | The mutants: builds, diffs, each run, the summary |
| `outputs/rl/` | RU-RL-1a's repeated presses at the revised head |
| `outputs/regression/` | The candidate's spec; the complete experimental suite; units and types; the V5 budget, `143e516` and the revised head alternately |
| `outputs/isolation/` | The builds, and the comparison of the artifacts with `143e516`'s and `main`'s |
| `outputs/ci/` | Run 50829525288: identifiers, jobs and steps, the commit checked out and its tree, every total, the V5 ratios |
| `outputs/production/` | The read-only production read-out at the start and at the end |
| `outputs/queue-progress.txt` | The order and times of the queued runs |

## Reproducing

From a checkout of `a520dda` with dependencies installed:

1. `probes/build-head.sh` builds the three artifacts. Put the experimental artifacts built from `143e516` and from
   `main` beside the head's as `apps/composer/out-143` and `apps/composer/out-base`; `probes/artifact-compare.py`
   compares them.
2. Copy `probes/zz-review.playwright.config.ts` to the repository root and the five `probes/zz-review-*.spec.ts` files
   to `e2e/`. None is part of any suite.
3. `probes/probe-runs.sh` (the original probe); `probes/tr-probe-runs.sh`; then, with nothing else running,
   `probes/label-runs.sh` and `probes/final-runs.sh`, which runs `probes/pointer-runs.sh`,
   `probes/full-experimental.sh` and `probes/unit-regression.sh` in its turn (`probes/mutants-tr.py` with
   `probes/mutant-runs.sh` needs a second worktree to build each mutant). Each script's header gives its arguments.
   `probes/probe-summary.py`, `probes/tr-summary.py` and `probes/mutant-summary-tr.py` make the tables.

The wrapper names this container's browser (`/opt/pw-browsers/chromium`) and scratch directory; change both elsewhere.
Paths in the outputs are this container's. Every value in every probe is synthetic. No account identifier, token or
address of a person appears in any file here.
