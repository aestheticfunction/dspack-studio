# L-2 — independent acceptance review

The independent acceptance review of L-2 (in-flight reference authorization and resolution), draft pull request #197
of `aestheticfunction/dspack-studio`, at the exact head `e588bf1c87129b53222bb2e15ef09884f9b5043f`.

**Verdict: TARGETED REVISIONS REQUIRED.** The correction in `discovery.ts` satisfies the L-2 authorization-safety
obligation and no change to it is asked for. The revisions are to tests and to the record: A5's adapted L13 no longer
fails when the guard it was accepted to protect is removed, the record's reason for that is contradicted by
measurement, and the coverage can be kept (F-1); and three of the plan's decisions are pinned by no test (F-2). The
review is [REVIEW.md](REVIEW.md); what it did not establish, and my own errors, are in
[LIMITATIONS.md](LIMITATIONS.md).

This directory is published on the branch `claude/keen-albattani-yjsl5i`, which is based on `main` (`c899d6f`). This
commit adds only this directory. The pull request and its branch were not changed: nothing was pushed to it,
commented, merged, deployed or activated, no correction was implemented, and no other increment was begun
(`outputs/identity/pr-state.txt`).

## Contents

| Path | What it is |
|---|---|
| `REVIEW.md` | The review and its verdict |
| `LIMITATIONS.md` | The limits of this review, and its own errors found while working |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory (`sha256sum -c SHA256SUMS`) |
| `probes/zz-review-l2.test.ts` | The unit probe, 6 tests. One blocking change at every event of `authorizeReference` (A) and of `resolve` (B), head beside `59ccf00`'s `discovery.ts`; one change elsewhere at every event (C); pairs of changes (D); 4,320 unchanged states, head against base (E); an authority read that throws at each read (F) |
| `probes/mutation-unit.py` | 29 one-change mutants of the head's `discovery.ts` (the candidate's eleven reproduced, eighteen of mine) against the candidate's 72 unit tests and the unit probe |
| `probes/zz-review-n1.spec.ts` | The browser probe RV-N1: an evaluation held after its authorization confirmed, while discovery is pending, across a showing's refusal; L13's steps and assertions from there; the candidate's gate unchanged |
| `probes/build-mutants.py`, `browser-controls.sh`, `browser-controls-discovery.sh` | Eight rebuilt experimental artifacts (each N1 guard removed, at head and at base; mutants V-06, V-07, V-09, V-18) and the browser specs run against each |
| `probes/n1-unit-controls.py` | Each N1 guard removed in turn against the lifecycle's unit tests |
| `probes/zz-review-inspector.spec.ts`, `idb-restore-stress.mjs` | The inspector failure: the test's own steps with the authorization record read directly; the control with the record absent; contexts restored from the candidate's kept fixture state |
| `probes/build-both.sh` | The default, experimental and local-only artifacts of `59ccf00` and of the head, built in one worktree, with the repository's artifact checks |
| `probes/zz-review.playwright.config.ts` | A wrapper around the repository's own experimental Playwright configuration: the container's browser, a port, a named artifact directory, tracing off |
| `probes/verify-manifests.py`, `unit-summary.py`, `page-summary.py` | Manifest verification; summaries of vitest and Playwright JSON reports |
| `outputs/identity/` | The pull request's state before and after this review |
| `outputs/unit/` | Failing first: the test files of `78f4712`, `c418605` and `059a5a2` against the base's code; the original tests against the head; mutation M10 against the test files before and after E-2; the unit probe's observations, first oracle and strengthened |
| `outputs/mutation/` | The unit mutation campaign, both passes |
| `outputs/browser/` | The candidate's `composer-l2.spec.ts` against artifacts of the head and the base; A5's L13 and L14, as accepted and as adapted, against both; A5's whole lifecycle spec at the head |
| `outputs/a5-n1/`, `outputs/negative-controls/` | RV-N1 at the head; the N1 controls in the browser and in the unit tests; the four discovery mutants in the browser; the builds |
| `outputs/inspector/` | 300 restorations of the kept fixture state; 80 repetitions of the test's steps; the control |
| `outputs/regression/` | `pnpm test` and `pnpm -r typecheck` at the head; one complete run of the experimental suite at the head |
| `outputs/ci/` | Run 50532291157: identifiers, jobs and steps, the commit checked out and its tree, totals, every run for the head and the branch |
| `outputs/artifacts/` | What the pull request changes outside `docs/`; the artifacts of base and head compared; the build logs |
| `outputs/production/` | The read-only production read-out and the public GET requests |
| `outputs/preservation/` | Every checksum manifest verified from a clean extract of the head; what changed between `59ccf00` and the head and what did not; the preserved A6.3b final review's tree |

## Reproducing

From a checkout of `e588bf1` with dependencies installed and the artifacts built (`probes/build-both.sh`).

- **Unit probe:** copy `probes/zz-review-l2.test.ts` into `apps/composer/experimental/workspace/`, and `59ccf00`'s
  `discovery.ts` beside it as `zz-review-discovery-base.ts`; from `apps/composer` run
  `REVIEW_OUT=<file> npx vitest run experimental/workspace/zz-review-l2.test.ts`. Remove both files afterwards.
- **Unit mutants:** `probes/mutation-unit.py <worktree with the two files above> <out dir>`.
- **Browser probes:** copy `probes/zz-review-n1.spec.ts` and `probes/zz-review-inspector.spec.ts` into `e2e/` and
  `probes/zz-review.playwright.config.ts` to the repository root (its output paths are this review's container's;
  set `REVIEW_RESULTS` and `REVIEW_JSON`), then for example
  `REVIEW_EXTRA=zz-review-n1.spec.ts REVIEW_OBS=<file> npx playwright test -c zz-review.playwright.config.ts zz-review-n1 --trace off`.
- **Browser controls:** `probes/build-mutants.py <repo> <build worktree> <artifact dir> <log dir> nc-n1b …`, copy each
  artifact to `apps/composer/out-<label>` (a plain lowercase name), then `probes/browser-controls.sh` and
  `probes/browser-controls-discovery.sh`. For A5's specs as accepted, copy `59ccf00`'s
  `e2e/composer-a5-lifecycle.spec.ts` to `e2e/zz-review-a5-lifecycle-original.spec.ts`.
- **Checksums:** `sha256sum -c SHA256SUMS` from this directory.

Mutations change files only in a scratch worktree and restore them. Paths inside the outputs are this review's
container's. Every value in every probe is synthetic. No Cloudflare account value is recorded.
