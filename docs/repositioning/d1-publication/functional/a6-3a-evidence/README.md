# A6.3a evidence

The evidence for [../A6.3a.md](../A6.3a.md), promotion-record safety. Every file is listed in [SHA256SUMS](SHA256SUMS)
(`sha256sum -c SHA256SUMS` from this directory). The A6.3 architecture's prototype is not used as an oracle anywhere
here. Paths inside the outputs are this container's (the repository at `/home/user/dspack-studio`, a scratch
directory under `/tmp`); nothing in them is needed to read the results.

| Directory | What it holds |
|---|---|
| [identity/](identity/) | The baseline identities, tree equality and preservation (`identities.txt`); the checksum manifests from a clean extract of the checkpoint, with the inherited 27-of-28 discrepancy (`checksums-clean-extract.txt`); production (`production.txt`, a read-only GET) and `main`'s CI run (`main-ci.txt`); the same checks on the committed record (`*-at-final-head.txt`, A6.3a.md section 16) |
| [failing-first/](failing-first/) | The new tests against the checkpoint's source and artifact, before any change, in the order they were run (below) |
| [passing/](passing/) | The same tests and the Composer and composer-core units and typecheck with the correction, the first post-correction runs included |
| [negative-controls/](negative-controls/) | `negative-controls.py`, which reverts one protection at a time, runs the A6.3a suite and restores the file byte for byte (SHA-256 checked); `summary.txt` and `summary.json`; one vitest JSON report per control |
| [isolation/](isolation/) | The three artifacts built at the checkpoint and at the implementation head, compared with A6.2's script (copied unchanged from `a6-2-evidence/isolation/`), the webpack runtime's token-level difference, and the scan for A6.3a's words |
| [regression/](regression/) | A6.2's 272 portability tests, the Composer units at the checkpoint, the browser regressions and the repository's test run, with the local Playwright wrapper |
| [ci/](ci/) | Exact-head CI: the run's metadata, its jobs and the logs as GitHub served them |

## Failing first, in order

| File | Run | Result |
|---|---|---|
| `unit-run1.json`, `unit-run1.txt`, `unit-run1-summary.txt` | The first complete unit suite, against the checkpoint's source | 95 tests: 68 failed, 27 passed |
| `unit-run2.json` | One test added (the held-provenance control) | 96 tests: 68 failed, 28 passed |
| `unit-final-file-against-checkpoint.json` | The final committed test file (98 tests: two N18+ tests added, the Sample expectation corrected), run against the checkpoint's `runtime.ts` and `authoring.ts` | **98 tests: 69 failed, 29 passed** (every passing test a control) |
| `build-checkpoint-experimental.txt` | The checkpoint's experimental artifact, built for the browser runs and preserved | |
| `browser-run1-with-test-bugs.txt` | The first browser run against it | 16 failed, 2 passed; P2, P4 and P5 failures were partly my selectors (A6.3a.md, 8.3) |
| `browser-run2-p4-inspector-bug.txt` | P4 with a corrected menu item; it still waited on the inspector after the discard emptied it | 4 failed |
| `browser-run3.txt` | The corrected spec | **16 failed, 2 passed (the P5 controls)** |
| `browser-run4-p4-rewritten.txt` | P4 rewritten to the stale-page case | 4 failed: the discard replaced the unreadable record with the page's list and set the original aside as `.preserved` |

## Passing

| File | Result |
|---|---|
| `unit-run1-after-fix.json` | The first run with the correction: 96 tests, 95 passed; the one failure was my Sample expectation (A6.3a.md, 8.3) |
| `unit-a6-3a.json` | The committed file at the implementation head: 98 of 98 |
| `composer-units.txt`, `composer-core-units.txt`, `typecheck.txt` | Composer 108 files, 1,981 tests; composer-core 54 files, 1,104 tests; `pnpm -r typecheck` exit 0 |
| `build-head-experimental.txt` | The experimental artifact with the correction |
| `browser-run1-comparator.txt` | 14 of 18: P1's "nothing stored changed" compared every key, including the check evidence that opening a draft writes (A6.3a.md, 8.3) |
| `browser-final.txt` | **18 of 18** at A2UI 0.9.1 and 1.0, Astryx and shadcn/ui |

## Regression, isolation and CI

| File | Result |
|---|---|
| `regression/a6-2-portability.json` | A6.2's portability tests at the implementation head: 272 of 272 |
| `regression/composer-units-checkpoint.txt` | The Composer units at the checkpoint, before any change: 1,883 |
| `regression/root-pnpm-test.txt` | The repository's `pnpm test` at the implementation head: every package passed. The one modified path listed after it is this record's own `ROADMAP.md` edit, in progress during the run; generating the contracts changed no tracked file |
| `regression/browser-experimental-full.txt` | The experimental suite at both A2UI versions: 964 passed, 5 skipped |
| `regression/browser-smoke-and-product.txt` | The default artifact's smoke and product suites: 131 passed |
| `regression/browser-local-only.txt` | The local demonstration against the local runner: 59 passed |
| `regression/browser-against-real-agent.txt` | The experimental and local-only builds against the real local agent: 10 passed |
| `regression/playwright-wrapper-example.config.ts` | The wrapper, kept outside the repository during the runs: the repository's config with only the browser's path set, because this container's browser is not the one Playwright 1.61.1 expects |
| `isolation/compare-*.txt` | Checkpoint against implementation head: default 27 of 30 byte-identical and nothing unexplained; experimental and local-only differ exactly in the three chunks carrying the correction and the webpack runtime |
| `isolation/webpack-runtime-*.txt` | The runtime's difference: the chunk-hash map and the minifier's exchange of two local names, the token count equal |
| `isolation/markers.txt` | A6.3a's 12 string literals: none in either default artifact or any checkpoint artifact; all 12 in the head's experimental and local-only artifacts |
| `ci/summary.txt` | Run 49939046646 at the implementation head, read from its logs; `ci/production-after-ci.txt`, production unchanged after it |
