# Pre-Pilot accessibility and interaction readiness (I4, RU-RL-1, RU-RL-1a) — independent acceptance review

The independent acceptance review of the pre-Pilot accessibility and interaction-readiness increment, draft pull
request #199 of `aestheticfunction/dspack-studio`, at the exact head `143e516835b447a8f51dbbca505132517b4c3a4c`. The
increment is the three corrections the owner authorized in `functional/A6-DECISIONS.md` section 23: **I4** (the sticky
approval bar's obstruction of keyboard focus), **RU-RL-1** (the check for unfinished restores when it stops) and
**RU-RL-1a** (keyboard focus after a refused recovery action, and the focus-stealing concern), the last two carried
from the previous review ([../recovery-ux-review/](../recovery-ux-review/), section 9).

**Verdict: TARGETED REVISIONS REQUIRED.** One material finding, **F-1**, in I4: a multi-line text field reached by Tab
(the composition's Summary, a state's description) can still be left up to 53 per cent under the sticky approval bar,
with Summary's guidance wholly under it. It happens at 360 × 800 and 390 × 844 when the panel stands where the field
straddles the line the correction keeps clear (3 of about 610 single Tabs at each width, against 62 and 64 at `main`),
at 768 × 1024, and on the plain keyboard walk at 800 × 360 and 844 × 390. Chromium scrolls to a text area's caret, not
its box, and the correction does not allow for it. The record's I4-AC2 and I4-AC3 are recorded as met; they are not.
The field is never wholly hidden, so WCAG 2.2 SC 2.4.11 is still met. Two revisions are required: **TR-1**, keep
multi-line fields and their guidance clear of the bar, failing first, with a negative control; and **TR-2**, correct
the record by addition (I4-AC2 and I4-AC3; one comment in `sticky-clearance.ts`; the statement that `promote-confirm`
is in the inspector on the same code path, which it is not).

Everything else holds. I4 corrects the A4 review's case at 360 and 390 px and clears every other control from under
the bar and the confirmations. **RU-RL-1 is resolved**: under thirteen faults the status line is never left busy, the
alert is said, the outcome is still said, nothing is retried, and storage, journal, registry and locks are as the
action itself left them; the modules that hold those rules are byte-identical. **RU-RL-1a is resolved**: focus was on
Finish restoring after all 2,800 presses at the head, where `main` loses it in 100 of 100 with the deterministic race;
and seven kinds of deliberate focus move, five of them taken back at `main`, now stay where the designer put them.
**RL1a-D3** is the appropriate distinction. 23 of my 30 mutants fail the candidate's tests and the other 7 are
accounted for. Failing first, regression, isolation, preservation and exact-head CI run 50724356979 are as recorded;
my own complete run of the experimental suite passed 1,189 with 5 skipped, CI's totals; and the performance thresholds
are untouched. The review is [REVIEW.md](REVIEW.md); what it did not establish, and my own errors, are in
[LIMITATIONS.md](LIMITATIONS.md).

Two limitations were assessed as asked, and neither is a condition (REVIEW.md, sections 3.5 and 3.6). **IR-RL-5**, the
inspector's sticky tabs over a focused control, is inherited and outside I4, and larger than the record says: it is
material to Pilot's accessibility (an SC 2.4.11 failure for a keyboard user moving backwards) and is the owner's to
decide by name before Pilot. **IR-RL-6**: `restore-confirm`, exercised here, behaves as `withdraw-confirm` does. A8's
real-device, other-browser and screen-reader verification is retained, not begun, and every deferred obligation is
preserved.

This directory is published on the branch `claude/gallant-ramanujan-ysz280`. The commit adds only this directory. The
pull request and its branch were not changed: nothing was pushed to it, commented, merged, deployed or activated, no
correction was implemented, and the reliability assessment was not begun (`outputs/identity/pr-state.txt`).

## Contents

| Path | What it is |
|---|---|
| `REVIEW.md` | The review and its verdict |
| `LIMITATIONS.md` | The limits of this review, and its own errors |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory (`sha256sum -c SHA256SUMS`) |
| `probes/zz-review.playwright.config.ts` | The wrapper configuration: the repository's experimental configuration with this container's browser, trace off, results outside the repository, and optionally another port, artifact directory, project, worker count and list of specs |
| `probes/zz-review-ir.spec.ts` | The browser probe: Q1 to Q5 (I4: the walks at eight sizes, the confirmations, `promote-confirm`, layout changes, the pairwise search), R1 to R3 (RU-RL-1 under faults), A1 to A3 (RU-RL-1a: repeated presses, what the designer does meanwhile, two actions overlapping) |
| `probes/textarea-focus-scroll.cjs` | Outside Composer: what Chromium's own scroll does for an input, a button and a text area under a scroll padding |
| `probes/browser-runs.sh` | The candidate's spec against the artifact built from `main` (as at the head and as first committed) and at the head, once and three times more |
| `probes/unit-failing-first.sh`, `unit-regression.sh` | The candidate's unit file, as first committed and as at the head, against `main`'s code and the head's; `pnpm test` and `pnpm -r typecheck` at the head |
| `probes/mutants.py`, `mutant-runs.sh`, `mutant-summary.py` | Thirty one-change mutants of the head's source and an unchanged control, each built and run against the candidate's spec, and the table |
| `probes/probe-runs.sh`, `timing-runs.sh`, `final-runs.sh` | The probe at the head and at `main`'s artifact; the repeated presses and the V5 budget, alone; the probe as published, the complete experimental suite and Composer's units, alone |
| `probes/probe-summary.py`, `i4-compare.py` | Tables of the probe's observations; `main` against the head for I4 |
| `probes/full-experimental.sh` | The complete experimental suite at the head |
| `probes/build-artifacts.sh`, `artifact-compare.py`, `marker-guard.sh` | The three artifacts at the base and at the head, their comparison, and the default-artifact guard against a planted marker |
| `probes/identity-scope.sh`, `pr-state.sh`, `ci-identity.sh`, `ci-extract.py` | Scope per commit and what is preserved; the pull request's state; CI's run, jobs, steps and log totals |
| `probes/verify-manifests.py` | Every checksum manifest from a clean extract |
| `probes/production-read-only.py` | The read-only production read-out |
| `outputs/identity/` | Scope and preservation; the pull request's state during the review and at its end |
| `outputs/i4/` | `main` against the head, table by table (`base-and-head.txt`); the mechanism check |
| `outputs/probe/` | The probe's runs and observations: first runs, the pairwise search, the probe as published at the head and at `main`'s artifact, and their summaries |
| `outputs/rl/` | RU-RL-1a's repeated presses at the head and at `main`'s artifact; the V5 budget, `main` and head alternately |
| `outputs/browser/` | The candidate's spec at `main`'s artifact (failing first) and at the head |
| `outputs/unit/` | The unit file at each test version against each code version |
| `outputs/controls/` | The mutants: builds, diffs, each run, the summary |
| `outputs/regression/` | `pnpm test` and `pnpm -r typecheck`; the complete experimental suite; Composer's units alone |
| `outputs/ci/` | Run 50724356979: identifiers, jobs and steps, the commit checked out and its tree, every total |
| `outputs/artifacts/` | The builds, the comparison of base and head, the marker guard |
| `outputs/preservation/` | Every checksum manifest verified from a clean extract of `143e516` |
| `outputs/production/` | The read-only production read-out at the start and at the end |

## Reproducing

From a checkout of `143e516` with dependencies installed:

1. `probes/build-artifacts.sh` builds the base's and the head's artifacts; `probes/artifact-compare.py` compares them.
   Put the experimental artifact built from `main` beside the head's as `apps/composer/out-base`.
2. Copy `probes/zz-review.playwright.config.ts` to the repository root and `probes/zz-review-ir.spec.ts` to `e2e/`.
   Neither is part of any suite.
3. `probes/browser-runs.sh` and `probes/unit-failing-first.sh`; `probes/mutants.py` with `probes/mutant-runs.sh` (a
   second worktree builds each mutant); `probes/probe-runs.sh`; then, with nothing else running,
   `probes/timing-runs.sh` and `probes/final-runs.sh`. Each script's header gives its arguments.
   `probes/probe-summary.py` and `probes/i4-compare.py` make the tables.
4. `node probes/textarea-focus-scroll.cjs` for the mechanism check.

The wrapper names this container's browser (`/opt/pw-browsers/chromium`) and scratch directory; change both elsewhere.
Paths in the outputs are this container's. Every value in every probe is synthetic. No account identifier, token or
address of a person appears in any file here.
