# A6.3a — final independent acceptance review (corrections and R-1)

The independent acceptance review of pull request #195 of `aestheticfunction/dspack-studio` at
`217464fbe490de75ed7ab6cfd1558a935cb74cf7`: A6.3a (promotion-record safety) with its first correction cycle (F-1 to F-6,
L-4, L-5) and the supplemental R-1 correction.

**Verdict: ACCEPT — ready for product-owner merge authorization.** The review is [REVIEW.md](REVIEW.md); what it did not
establish is [LIMITATIONS.md](LIMITATIONS.md).

This directory is published on its own branch, based on `main` (`fbe5a5e`), and adds nothing else. The pull request and
its branch were not changed: nothing was pushed, commented, merged, deployed or activated, and A6.3b was not begun.

## Contents

| Path | What it is |
|---|---|
| `REVIEW.md` | The review and its verdict |
| `LIMITATIONS.md` | The limits of this review |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory (`sha256sum -c SHA256SUMS`) |
| `probes/zz-accept-writers.test.ts` | This review's probe of all seven draft writers (P), legitimate workflows (Q), interleavings (R), the Send gate (S), and F-5 and conflicts (T): 116 tests |
| `probes/zz-accept-source.test.ts` | Probe W: the Build source is part of an entry's identity: 4 tests |
| `probes/mutation-campaign.py` | The 33 single-change mutants and how each was run and restored |
| `probes/playwright-experimental.config.ts`, `playwright-local.config.ts` | Wrappers around the repository's own Playwright configurations (unchanged) that select specs and use the container's browser |
| `probes/build-all.sh`, `compare-artifacts.py`, `verify-manifests.py`, `ci-extract.sh` | The build, comparison, manifest and log-extraction scripts |
| `outputs/unit/` | `pnpm test` at the head; this review's probes; the first review's unit probes A, B, C and E rerun at the head |
| `outputs/failing-first/` | The head's tests against the earlier source (`a3acba2`, `c12c789`) |
| `outputs/mutation/` | Results of the 33 mutants (`summary.txt`, `campaign.json`, `campaign-log.txt`) |
| `outputs/page-controls/` | Three page-level controls in rebuilt artifacts, with the exact change applied |
| `outputs/browser/` | The A6.3a specs, the connected spec, the first review's page (U, V) and connected (K) probes rerun, and the existing New composition and Convert specs, all at the head |
| `outputs/ci/` | Metadata, job steps, extracted totals and the performance lines of runs 50192325528 (`5575b61`) and 50201282011 (`217464f`) |
| `outputs/artifacts/` | Default and experimental artifacts compared between `main` and the head; marker and string searches |
| `outputs/production/` | The active deployment and recent versions (identifiers, times and percentages only) |
| `outputs/identity/` | Every evidence manifest verified from a clean extract of the head |

## Reproducing

The probes are review-only files and are not part of the pull request. To run them, check out `217464f`, install
(`pnpm install --frozen-lockfile`), copy `probes/zz-accept-*.test.ts` and the first review's
`a6-3a-review/probes/zz-review-harness.ts` into `apps/composer/experimental/workspace/`, and from `apps/composer` run
`npx vitest run experimental/workspace/zz-accept-writers.test.ts experimental/workspace/zz-accept-source.test.ts`. Set
`REVIEW_OUT` to a file to collect the observations. The scripts and wrapper configurations name this review's scratch
directories; change those paths to your own. The first review's probes are in `a6-3a-review/probes/` in the pull request
and were run unmodified.

Scratch paths that appear in the outputs (`/tmp/claude-0/…/scratchpad/…`) are the review session's working directories:
`pr` and `mut` are detached worktrees of `217464f`, and `clean` is a clean extract of it.
