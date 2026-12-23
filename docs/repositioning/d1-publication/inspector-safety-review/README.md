# Inspector Interaction Safety — independent acceptance review

Independent acceptance of draft pull request #200 of `aestheticfunction/dspack-studio` at the exact head
`8124f74414e6f1785f62c032a2ad893577c98c55`: the Inspector Interaction Safety increment (F-5 and IR-RL-5) and its two
authorized extensions (IS-RL-1; IS-RL-7, IS-RL-8 and IS-RL-6).

**Verdict: TARGETED REVISIONS REQUIRED.**

F-5, IR-RL-5, IS-RL-1 and IS-RL-7 are corrected and accepted. IS-RL-8 (the Playground's withdrawal) and IS-RL-6 (the
version menu's items) are corrected for the mouse and not for a tap at the control's edge: two ordinary taps at one
place there withdraw or restore an approval (F-6). Two revisions are required, IS-TR-1 (the correction, with tests)
and IS-TR-2 (the record, by addition). IS-RL-10 and IS-RL-11 are classified as required corrections outside the pull
request and were not implemented.

The reviewer implemented no correction, did not modify pull request #200 or its branch, and merged, deployed,
activated and began nothing.

## Contents

| | |
|---|---|
| [REVIEW.md](REVIEW.md) | The review: the verdict; the seven points verified; F-6 and F-7; the scrolling limit; `ef61734`; IS-RL-15; IS-RL-10 to IS-RL-14 classified; findings; A8 and the deferred obligations |
| [LIMITATIONS.md](LIMITATIONS.md) | What was not established, and the reviewer's own errors |
| `probes/` | Every probe and script. `zz-review-*.spec.ts` and `zz-review.playwright.config.ts` are the earlier review's, byte for byte as published at `e09306d`; `zz-accept-*.spec.ts` are this review's; the rest build, run and summarise |
| `outputs/` | What the probes printed, one directory per subject, each with a `progress.txt` that gives the time, the artifact, the probe's sha256 and the result of every run, and a `summary*.txt` made from the observations |
| `SHA256SUMS` | sha256 of every other file here, by path from this directory |

| `outputs/` | Subject |
|---|---|
| `identity/` | The pull request's state, scope by commit, and every manifest in the repository checked at the head and at `main` |
| `isolation/` | The artifacts built (head: default, experimental, local-only; `main`: the three; `5d15c3f` and `6a3ac10`: experimental) and compared pair by pair; the deployment checks |
| `ci/` | Every run of the branch, read from GitHub |
| `production/` | Production read at the start and at the end, GET requests only; no account value recorded |
| `original-probe/` | The earlier review's probes, unedited, at the head and at `main`: F-5 and IR-RL-5 |
| `candidate-spec/` | The candidate's spec at each baseline (failing first), at the head, and against fourteen controls |
| `controls/` | How each control artifact was built |
| `accept/` | This review's main probe: hazard maps, repeated presses, the scroll between presses, the keyboard, aimed presses, the walk under the tabs |
| `finger/` | Taps at the control's edge with contacts of several widths (F-6) |
| `window/` | The moment after the press (F-7) |
| `closewait/` | `ef61734`: the spec with and without the wait, and what closing the sheet does to focus |
| `inventory/` | IS-RL-10 to IS-RL-13 pressed at the head and at `main`; near-edge removals; exposure by build |
| `regression/` | The earlier interaction specs at the head; composer's unit tests |

## Verifying

```
cd docs/repositioning/d1-publication/inspector-safety-review
sha256sum -c SHA256SUMS
```

## Reproducing

From a clean worktree of the pull request at `8124f74` with dependencies installed (`pnpm install --frozen-lockfile`),
Node 22 and Playwright 1.61.1's Chromium:

1. `probes/build-artifacts.sh` builds the artifacts at the head and at each baseline; `probes/place-artifacts.sh`
   puts the baselines beside the head's under `apps/composer/`. `probes/controls.py` builds the fourteen controls.
2. Copy `probes/zz-review.playwright.config.ts` to the worktree's root and the `zz-*.spec.ts` files to `e2e/`. No
   tracked file is changed by any of this.
3. `probes/original-probe-runs.sh`, `probes/candidate-runs.sh`, `probes/accept-runs.sh`, `probes/closewait-runs.sh`,
   `probes/regression-runs.sh`, or `probes/spec-runs.sh` for one labelled run. Each takes the worktree, this
   directory and a scratch directory, and says so at its head.
4. The `summarise-*.py` scripts make each `summary*.txt` from the observations.

Run one queue at a time if the durations matter: this review's were measured on a busy machine (LIMITATIONS.md).
The production script needs read access to the account and makes GET requests only.
