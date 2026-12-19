# A6.3b — independent acceptance review

The independent acceptance review of pull request #196 of `aestheticfunction/dspack-studio` at
`6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852`: A6.3b (persistence, recovery and the Save and Restore experience) with the
test-only correction to N7.

**Verdict: TARGETED REVISIONS REQUIRED.** One material finding, F-1: a restored project that has lost its record of
which compositions came from blocks is saved with nothing said and without that provenance, and the restored copy's
block-made draft is then approved. The review is [REVIEW.md](REVIEW.md); what it did not establish is
[LIMITATIONS.md](LIMITATIONS.md).

This directory is published on its own branch, based on `main` (`e2ecfde`), and adds nothing else. The pull request and
its branch were not changed: nothing was pushed to it, commented, merged, deployed or activated, no correction was
implemented, and the next roadmap increment was not begun.

## Contents

| Path | What it is |
|---|---|
| `REVIEW.md` | The review and its verdict |
| `LIMITATIONS.md` | The limits of this review, and its own errors found while working |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory (`sha256sum -c SHA256SUMS`) |
| `probes/zz-review-a63b.test.ts` | This review's unit probe, 123 tests: the commit matrix (A), the sweep matrix and restored content without an entry (B, B2), Finish restoring and Remove what was copied (C), existing projects and storage failures (D), what a copy carries and D8's inputs (E), RD-5 through Save a copy (F), an exception inside a restore (G) |
| `probes/zz-review-rd5-save.spec.ts` | F-1 through the page: the four steps and the malformed-record comparison, at both A2UI versions |
| `probes/zz-review-one-showing.spec.ts` | The one-showing limitation in two real pages: forced (P1, P3) and forty natural attempts (P2) |
| `probes/zz-review-ui.spec.ts` | The dialogs, the row, the confirm and a restore whose digest fails, at 1440, 390 and 320 pixels |
| `probes/zz-review-notes.spec.ts` | A saver note is said above the Save button (F-2) |
| `probes/zz-review.playwright.config.ts` | A wrapper around the repository's own experimental Playwright configuration (unchanged) that uses the container's browser and can serve a named artifact |
| `probes/make-n7-copies.sh` | Writes the N7 of `a51cdd4`, unchanged, and a copy of the corrected file without its idle waits, for repetition |
| `probes/mutation-campaign.py` | The 57 single-change mutants and how each was run and restored |
| `probes/mutation-browser-stage.py` | Rebuilds a unit-level survivor into the artifact and runs A6.3b's browser specs against it |
| `probes/mutation-builds.sh` | The five page-level controls for N6 and N7 (m1 to m5) |
| `probes/build-head.sh`, `isolation.sh`, `word-scan.sh`, `preservation.sh`, `verify-manifests.py`, `ci-extract.py`, `production-readout.py` | The build, artifact comparison, word scan, record preservation, manifest, CI-extract and read-only production scripts |
| `outputs/identity/` | Every evidence manifest verified from a clean extract of the head; governing records compared with the commits that closed them; the scope of the N7 correction |
| `outputs/unit/` | `pnpm test` totals at the head; this review's unit probe, its run and its observations |
| `outputs/browser/` | A6.3b's browser specs at the head (52 of 52); this review's four browser probes with their observations; the N7 repetitions; the candidate's cross-artifact spec run here |
| `outputs/page-controls/` | m1 to m5: the exact change and the result of N6 and N7 against each rebuilt artifact |
| `outputs/mutation/` | `summary.txt` and `campaign.json` for the 57 mutants; the browser stage for four survivors |
| `outputs/ci/` | Extracts of the exact-head run 50399262317: identifiers, each job's steps, totals, checks and the performance ratios |
| `outputs/artifacts/` | The default artifact of `main` and of the head compared file by file; the artifact checks at the head; this review's word scan of the three artifacts |
| `outputs/production/` | The active deployment and recent versions (identifiers, times, percentages, binding names and types only) and public GET results |
| `outputs/screens/` | Eight screenshots: F-1's dialog and its result, and the dialogs and row at the three widths |

## Reproducing

The probes are review-only files and are not part of the pull request. Check out `6c9f2fe`, install
(`pnpm install --frozen-lockfile`) and run `pnpm build:contracts`.

- **Unit probe.** Copy `probes/zz-review-a63b.test.ts` into `apps/composer/experimental/workspace/` and, from
  `apps/composer`, run `npx vitest run experimental/workspace/zz-review-a63b.test.ts`. Set `REVIEW_OUT` to a file to
  collect the observations. Remove the file before running the whole suite: A6.2's isolation test scans that directory.
- **Browser probes.** Build the experimental artifact (`pnpm --filter composer build:experimental`), copy
  `probes/zz-review.playwright.config.ts` to the repository root and the `zz-review-*.spec.ts` files into `e2e/`, then,
  for example, `REVIEW_EXTRA=zz-review-rd5-save.spec.ts npx playwright test --config zz-review.playwright.config.ts
  zz-review-rd5-save --trace off`. `REVIEW_OBS` names the observations file, `REVIEW_SHOTS` a directory for
  screenshots, `REVIEW_OUT_DIR` another artifact directory under `apps/composer`, and `REVIEW_PORT` its port. The
  wrapper names this container's Chromium; change `executablePath` for another machine.
- **Mutants, artifact comparison and the rest.** The scripts take their worktrees and output directories as arguments;
  each begins with its usage.

Scratch paths that appear in the outputs (`/tmp/claude-0/…/scratchpad/…`) are the review session's working
directories; LIMITATIONS.md names them.
