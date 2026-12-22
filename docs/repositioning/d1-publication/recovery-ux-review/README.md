# Pre-Pilot recovery UX correction (R-1) — independent acceptance review

The independent acceptance review of the pre-Pilot recovery UX correction, draft pull request #198 of
`aestheticfunction/dspack-studio`, at the exact head `95494f33f6deb5092ef6f37291c183e8db8c815f`. The correction is
the final A6.3b review's R-1 ([../a6-3b-corrections-review/](../a6-3b-corrections-review/), section 6): an unexpected
exception during Finish restoring or Remove what was copied, presented by the F-3 pattern, as the owner authorized in
`functional/A6-DECISIONS.md` section 21.

**Verdict: ACCEPT.** R-1 is resolved for both actions, at both packaged design systems and both A2UI versions: the
busy state clears, an alert says what happened and what is safe, the next step is beside it, focus lands on the
control to press, and the retry works. Nothing is removed, changed or listed by an exception; an exception is never
taken as a confirmation; the storage, lock and recovery modules are byte-identical. The candidate's tests fail against
`main`'s artifact where R-1 was and pass at the head; ten of my twelve one-change mutants fail them and the other two
are accounted for. Exact-head CI run 50634464804 tested a tree identical to the head's and passed without a rerun. My
own complete run of the experimental suite passed 1,116 of 1,122 with 5 skipped and one failure, in a test the pull
request does not touch, which passed 63 of 63 when repeated at the head and at `main` alike. The default artifact is
unchanged in content, production is unchanged, and the governing records are changed by addition only. **No material
finding.** The review is [REVIEW.md](REVIEW.md); what it did not establish, and my own errors, are in
[LIMITATIONS.md](LIMITATIONS.md).

Two inherited limitations were assessed and exercised, and neither is a condition of the verdict (REVIEW.md,
section 9). **RU-RL-1**: Check again, and the sweep after a returned outcome, are not guarded against a Web Locks
rejection; the data and recovery rules hold. **RU-RL-1a**: after a returned refusal of Finish restoring made from
the keyboard, focus is sometimes left on the page body. The record says this was not observed failing; I observed
it, in 22 of 1,300 presses of Enter at the head and in 5 of 400 at `main`, and in none of 3,800 clicks. The
corrected exception path lost none of 2,600. Both are for the owner to decide before Pilot; neither was within what
this pull request was authorized to change.

This directory is published on the branch `claude/beautiful-franklin-94w8ou`. The commit adds only this directory.
The pull request and its branch were not changed: nothing was pushed to it, commented, merged, deployed or
activated, no correction was implemented, and I4 was not begun (`outputs/identity/pr-state.txt`).

## Contents

| Path | What it is |
|---|---|
| `REVIEW.md` | The review and its verdict |
| `LIMITATIONS.md` | The limits of this review, and its own errors |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory (`sha256sum -c SHA256SUMS`) |
| `probes/zz-review.playwright.config.ts` | The wrapper configuration: the repository's experimental configuration with this container's browser, trace off, results outside the repository, and optionally another port, artifact directory and list of specs |
| `probes/zz-review-recovery-ux.spec.ts` | The browser probe: P1 and P1b (Finish restoring under six faults, by Tab and Enter), P2 and P2b (Remove what was copied), P3 (tab order, 320 px, the accessibility tree), P4a to P4d (RU-RL-1), P5 (RU-RL-1a, measured) |
| `probes/zz-review-recovery.test.ts` | The unit probe: a fault at every awaited or storage call of `finishRestoring` and `removeCopied`, at both design systems |
| `probes/unit-failing-first.sh` | The candidate's unit file, as first committed and as corrected, against the base's code and the head's |
| `probes/browser-runs.sh` | The probe at the head; the candidate's spec at the head three times; the candidate's spec, as at the head and as first committed, against the artifact built from `main` |
| `probes/mutants.py`, `mutant-runs.sh`, `mutant-artifacts.py` | Twelve one-change mutants of `projects-home.tsx` and an unchanged control, each built, compared with the head's artifact, and run against the candidate's spec |
| `probes/rl-1a-runs.sh`, `extra-runs.sh`, `p5-summary.py`, `rl-summary.py` | RU-RL-1a and E-6: P5 at the head's artifact, at main's and at M10's, in both orders of the series, and the tallies |
| `probes/full-experimental.sh`, `v6a-r3-runs.sh` | The complete experimental suite at the head; the one test that failed in it, repeated at the head's artifact and at main's |
| `probes/build-artifacts.sh`, `artifact-compare.py`, `marker-guard.sh` | The three artifacts at the base and at the head, their comparison, and the default-artifact guard against planted markers |
| `probes/identity-scope.sh`, `pr-state.sh`, `ci-identity.sh`, `ci-extract.py` | Scope per commit and what is preserved; the pull request's state; CI's run, jobs, steps and log totals |
| `probes/verify-manifests.py` | Every checksum manifest from a clean extract (the L-2 review's script, one comment changed) |
| `probes/observations-summary.py`, `pw-summary.py`, `page-at-failure.py` | Summaries of the probe's observations, of a Playwright report, and of the failing pages |
| `probes/production-read-only.py` | The read-only production read-out |
| `outputs/identity/` | Scope and preservation; the pull request's state during the review and at its end |
| `outputs/unit/` | The unit file at each test version against each code version; the unit probe's notes |
| `outputs/browser/` | The probe at the head and its observations, and again as published; the candidate's spec at the head; failing first against main's artifact, with what each failing page showed |
| `outputs/controls/` | The mutants: builds, diffs, artifacts, each run, the summary; E-6's first order measured |
| `outputs/rl/` | RU-RL-1a: P5 at the head and at main's artifact, with `summary.txt`, the table of every P5 run |
| `outputs/regression/` | `pnpm test` and `pnpm -r typecheck`; the experimental suite's test list; the complete experimental suite (1,116 passed, 1 failed, 5 skipped); the failed test repeated |
| `outputs/ci/` | Run 50634464804: identifiers, jobs and steps, the commit checked out and its tree, every total |
| `outputs/artifacts/` | The builds, the comparison of base and head, the marker guard |
| `outputs/preservation/` | Every checksum manifest verified from a clean extract of `95494f3` |
| `outputs/production/` | The read-only production read-out at the start and at the end |

## Reproducing

From a checkout of `95494f3` with dependencies installed:

1. `probes/build-artifacts.sh` builds the base's and the head's artifacts; `probes/artifact-compare.py` compares them.
2. Copy `probes/zz-review.playwright.config.ts` to the repository root, `probes/zz-review-recovery-ux.spec.ts` to
   `e2e/`, and `probes/zz-review-recovery.test.ts` to `apps/composer/experimental/portability/`. None of them is part
   of any suite.
3. `probes/browser-runs.sh`, then `probes/mutants.py` and `probes/mutant-runs.sh`, then `probes/rl-1a-runs.sh` and
   `probes/extra-runs.sh`, then `probes/full-experimental.sh` (and `probes/v6a-r3-runs.sh`, with the base's
   experimental artifact as `apps/composer/out-base`). Each script's header gives its arguments.
4. The unit probe, from `apps/composer`: `npx vitest run experimental/portability/zz-review-recovery.test.ts`, with
   `REVIEW_NOTES=<file>` to have it write its notes. `probes/unit-failing-first.sh` for the candidate's unit file.

The wrapper names this container's browser (`/opt/pw-browsers/chromium`) and scratch directory; change both
elsewhere. Paths in the outputs are this container's. Every value in every probe is synthetic. No account
identifier, token or address of a person appears in any file here.
