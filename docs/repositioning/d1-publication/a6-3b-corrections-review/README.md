# A6.3b corrections F-1 to F-3 — targeted independent acceptance review

The targeted independent acceptance review of pull request #196 of `aestheticfunction/dspack-studio` at
`14d14c3293a0840213657921256ab9eaf4e8df95`: the corrections F-1, F-2 and F-3 that the owner authorized after the first
independent review ([../a6-3b-review/](../a6-3b-review/), commit `756311c0bd20b5d152843671688c9416de5ba794`, of
`6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852`).

**Verdict: ACCEPT — ready for product-owner merge authorization.** F-1, F-2 and F-3 are closed and no material
finding remains. The unpresented exceptions in Finish restoring and Remove what was copied are not material and can
safely be deferred, if recorded. The review is [REVIEW.md](REVIEW.md); what it did not establish is
[LIMITATIONS.md](LIMITATIONS.md).

This directory is published on the branch `claude/nice-darwin-jrawqr`, which is based on `main` (`e2ecfde`) and
already holds the first review. This commit adds only this directory. The pull request and its branch were not
changed: nothing was pushed to it, commented, merged, deployed or activated, no change was implemented, and the next
roadmap increment was not begun.

## Contents

| Path | What it is |
|---|---|
| `REVIEW.md` | The review and its verdict |
| `LIMITATIONS.md` | The limits of this review, and its own errors found while working |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory (`sha256sum -c SHA256SUMS`) |
| `probes/zz-review-a63b-r2.test.ts` | The unit probe, 175 tests. The first review's sections A to E and G unchanged; F rewritten for the corrected behaviour; H (Save a copy against the real approval, 36 record states), I (an exception at every awaited point of a restore, then the sweep) and J (exceptions inside Finish restoring and Remove what was copied) added |
| `probes/zz-review-r2.spec.ts` | The browser probe, 8 tests at each A2UI version: F-1 in the page with the screens-and-journeys file and what is said after it (A); F-3 for three faults (B); exceptions inside Finish restoring and Remove what was copied (C) |
| `probes/zz-review.playwright.config.ts` | The first review's wrapper around the repository's own experimental Playwright configuration, unchanged: the container's browser, and a named artifact |
| `probes/mutation-unit.py` | 13 single-change mutants of the corrected lines and of `promotionsRead`, run against the round's unit tests and A6.3b's earlier ones |
| `probes/mutation-page.py`, `page-summary.py` | Nine page-level changes in four rebuilt artifacts, the corrections spec run against each, and each failure attributed to its assertion |
| `probes/preservation.sh` | What changed between `6c9f2fe` and `14d14c3` and what did not; the preserved first review; the governing records |
| `probes/isolation.sh`, `word-scan.sh`, `build-head.sh` | The default artifact of `main` and of the head built at one path and compared; the word scan of the three artifacts; the three builds |
| `probes/verify-manifests.py`, `ci-extract.py`, `production-readout.py`, `public-get.py` | Manifest verification, the CI extract, and the read-only production read-outs |
| `outputs/identity/` | The change inventory and record preservation; all 45 evidence manifests verified from a clean extract of the head; the pull request's state before and after this review |
| `outputs/unit/` | `pnpm test` totals at the head; failing first at `178430a`; the unit probe's run and observations |
| `outputs/browser/` | Failing first against an artifact built from `178430a`; the browser probe's run and observations (and its first attempt, with my own two errors); the A6.3b, A6a-experimental and A6.3a specs at the head |
| `outputs/mutation/` | The unit campaign; for each of the four control builds the diff, the build's end, the run and the summary by assertion |
| `outputs/ci/` | Extract of the exact-head run 50453912394: identifiers, each job's steps, totals, checks and the performance ratios |
| `outputs/artifacts/` | The default artifact comparison; the repository's artifact checks at the head; the word scan; the ends of the build logs |
| `outputs/production/` | The read-only production read-out and the public GET requests |
| `outputs/screens/` | Seven screenshots from the browser probe, Chromium, at 1280 and 320 pixels wide |

## Reproducing

Everything runs from a checkout of `14d14c3` with dependencies installed and the three artifacts built
(`probes/build-head.sh`).

- **Unit probe:** copy `probes/zz-review-a63b-r2.test.ts` into `apps/composer/experimental/workspace/` and, from
  `apps/composer`, run `REVIEW_OUT=<file> npx vitest run experimental/workspace/zz-review-a63b-r2.test.ts`. Remove
  the file afterwards.
- **Browser probe:** copy `probes/zz-review-r2.spec.ts` into `e2e/` and `probes/zz-review.playwright.config.ts` to
  the repository root, then run
  `REVIEW_EXTRA=zz-review-r2.spec.ts REVIEW_OBS=<file> REVIEW_SHOTS=<dir> npx playwright test -c zz-review.playwright.config.ts zz-review-r2 --trace off`.
- **Negative controls:** `probes/mutation-unit.py <scratch-worktree> <out-dir>`, and
  `probes/mutation-page.py build <scratch-worktree> <artifact-worktree> <out-dir>` then
  `probes/mutation-page.py run <artifact-worktree> <out-dir>`. They change files only in the scratch worktree and
  restore them.
- **Checksums:** `sha256sum -c SHA256SUMS` from this directory.

Paths inside the outputs are this review's container's. Every value in every probe is synthetic. No Cloudflare
account value is recorded.
