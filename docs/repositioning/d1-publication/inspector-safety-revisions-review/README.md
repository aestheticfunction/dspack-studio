# Inspector Interaction Safety, targeted revisions — second, targeted independent acceptance review

Targeted independent acceptance of draft pull request #200 of `aestheticfunction/dspack-studio` at the exact head
`2ad50c5b02abbf808ce644b6177c887cfb2e3c7e`, following the acceptance review of the same pull request at `8124f74`
([../inspector-safety-review/](../inspector-safety-review/), published at `5b393a0`). It is limited to the two revisions
that review required, IS-TR-1 and IS-TR-2, and to whether what was accepted there is preserved.

**Verdict: ACCEPT.**

IS-TR-1 is met: at the revised head a repeated tap at or outside the edge of the Playground's withdrawal, of a
version-menu item or of the canvas's Restore approval… did not act, in 1,590 pairs of taps and 112 attempts for real,
where at `8124f74` it acts on all three. IS-TR-2 is met: the record is corrected by addition. What was accepted before
is preserved.

Recorded for the owner, and not conditions: IS-RL-16 is inherited and is wider than the record says (a state's
Remove…, where other states depend on the state, is removed by two taps from just outside its edge at 280 to 360 px
wide, and that cannot be undone in the product); the rapid second press (F-7) is real on both builds alike and is
retained under A8; three lines of the placement logic have no test; and the exact head's Overview reading, 1.784, is
outside the checksummed record. IS-RL-10 remains a separate priority production correction, and IS-RL-16 is for the
consolidated pre-Pilot confirmation correction. Neither was implemented.

The reviewer implemented no correction, did not modify pull request #200 or its branch, and merged, deployed,
activated and began nothing.

## Contents

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The review: the verdict; the eight points verified; F-6; the 36 px; failing first and the controls; the clipping; the two limits retained; IS-RL-16 classified; the record; what is preserved; findings; A8 and the deferred obligations |
| [LIMITATIONS.md](LIMITATIONS.md) | What was not established; what this review shows the first review to have missed; the reviewer's own errors |
| `probes/` | Every probe and script. `zz-accept-is.spec.ts`, `zz-accept-finger.spec.ts`, `zz-accept-window.spec.ts`, `zz-review.playwright.config.ts` and the summarisers `summarise-accept.py`, `summarise-finger.py`, `summarise-window.py` and `summarise-walk.py` are the first review's, byte for byte; `summarise-parts.py` is the first review's with one line changed (LIMITATIONS.md, section 3); `zz-accept2-*.spec.ts` and the rest are this review's |
| `outputs/` | What the probes printed, one directory per subject, each with a `progress.txt` that gives the time, the artifact, the probe's sha256 and the result of every run, and `summary*.txt` made from the observations |
| `SHA256SUMS` | sha256 of every other file here, by path from this directory |

| `outputs/` | Subject |
|---|---|
| `identity/` | The pull request's state at the start and at the end; the revision's scope by commit; every manifest in the repository checked at the head |
| `ci/` | Every CI run of the revision's commits, read from GitHub |
| `isolation/` | The artifacts built and compared; the default artifact from `main`, `8124f74` and `2ad50c5` in one session; the deployment guards |
| `production/` | Production read at the start and at the end, GET requests only; no account value recorded |
| `controls/` | How each of the twenty control artifacts was built |
| `candidate-spec/` | The candidate's spec at the revised head; its new tests against `8124f74` (failing first); the tests that bear on each control against each control |
| `edge/` | The browser's reach for a tap; two taps on and outside each control's edge, at the revised head, at `8124f74` and at `main` (F-6, IS-RL-16) |
| `view/` | Where both buttons rest and whether they are in view and readable, at the revised head, `8124f74`, the two earlier forms and three controls; opened by keyboard |
| `deliberate/` | The safe button and the acting button used on purpose |
| `finger/` | The first review's finger-width probe at the revised head |
| `accept/` | The first review's main probe at the revised head: hazard maps, repeated presses, the keyboard, aimed presses, the scroll between presses, the walk under the tabs; aimed presses at `main` |
| `window/` | The moment after the press (F-7), by mouse and by tap, at the revised head, `8124f74` and two controls |
| `regression/` | The earlier interaction specs at the revised head; the composer's unit tests |

## Verifying

```
cd docs/repositioning/d1-publication/inspector-safety-revisions-review
sha256sum -c SHA256SUMS
```

## Reproducing

From a clean worktree of the pull request at `2ad50c5` with dependencies installed (`pnpm install --frozen-lockfile`),
Node 22 and Playwright 1.61.1's Chromium:

1. `probes/build-artifacts.sh` builds the three artifacts at the head; `probes/rebuild-baselines.sh` builds the default
   artifact from `main` and `8124f74` in the same session; `probes/controls.py` builds the controls;
   `probes/place-artifacts.sh` puts the experimental artifacts of `8124f74` and `main` (built as the first review's
   README describes) beside the head's under `apps/composer/`.
2. Copy `probes/zz-review.playwright.config.ts` to the worktree's root and the `zz-*.spec.ts` files to `e2e/`. No
   tracked file is changed by any of this.
3. `probes/candidate-queue.sh` runs the candidate's spec, its failing-first tests and the controls;
   `probes/probe-queue.sh <step>…` runs each probe (the steps are named in the file; the timing steps `w1`, `i1`, `i2`,
   `w2`, `d3` and `w3` are to be run alone); `probes/regression-runs.sh` runs the earlier specs. Each goes through
   `probes/spec-runs.sh`, which writes the log, the observations and a line of `progress.txt`.
4. The `summarise-*.py` scripts and `compare-rest.py` make the summaries from the observations.
   `probes/verify-manifests.py`, `artifact-compare.py`, `ci-read.sh`, `pr-state.sh` and `production-read-only.py` make
   the outputs under `identity/`, `isolation/`, `ci/` and `production/`; the last three need read access to the
   repository and to the Worker, and write no account value.

Results that depend on timing (`outputs/window/`, and the aimed presses in `outputs/accept/`) will not repeat exactly.
