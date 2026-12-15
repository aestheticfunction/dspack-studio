# Probes used in the A6a review

None of these is part of the candidate. Each was copied into a scratch worktree, run there, and removed again. The
candidate's branch, its pull request and the implementation session's checkout were never written to.

## Worktrees and builds

Two detached worktrees in a scratch folder:

- `cand` at `3195e62` (the candidate). Built: `out`, `out-experimental`, `out-local`.
- `main` at `4e63493`, where the default `out` was built, then moved to `d84bac9` (the second failing-first commit:
  the candidate's tests on main's production code) for `out-experimental` and the failing-first runs. Outside tests
  and the two Playwright configs, `d84bac9` is main.

The repository pins Playwright 1.61.1, which looks for Chromium build 1228; the container carries build 1243. A
scratch folder of symlinks named for build 1228 pointed at the installed browser, and `PLAYWRIGHT_BROWSERS_PATH` named
that folder. Nothing in the repository was changed for this.

## Written for this review

| File | Copied to | Run with | Records |
|---|---|---|---|
| `reader-probe.test.ts` | `apps/composer/app/` | `npx vitest run app/<name>` in `apps/composer`, on `3195e62` and on `4e63493` | `results/reader/` |
| `lib.ts` | `e2e/zz-a6a-review-lib.ts` | (shared by the browser probes; holds the reviewer's own storage snapshot) | |
| `default-probe.spec.ts` | `e2e/zz-a6a-review-default.spec.ts` | project `rv-default` | `results/probes/*/default-*.json` |
| `experimental-probe.spec.ts` | `e2e/zz-a6a-review-experimental.spec.ts` | project `rv-experimental` | `results/probes/*/experimental-*.json` |
| `snapshot-probe.spec.ts` | `e2e/zz-a6a-review-snapshot.spec.ts` | project `rv-snapshot` (candidate only: it imports the candidate's `e2e/a6a.ts`) | `results/probes/candidate/snapshot-*.json` |
| `s1-repro.spec.ts` | `e2e/zz-a6a-review-s1.spec.ts` | project `rv-s1` | `results/probes/*/s1-*.json`, `screenshots/s1-*.png` |
| `shots.spec.ts` | `e2e/zz-a6a-review-shots.spec.ts` | project `rv-shots` | `screenshots/*-first-populated-import.png`, `results/probes/shots/` |
| `review.config.ts` | `zz-a6a-review.config.ts` at the worktree root | `pnpm exec playwright test --config zz-a6a-review.config.ts --project=<name>` | |
| `hash-form-probe.test.ts` | `packages/composer-core/src/compositions/` | `pnpm exec vitest run src/compositions/<name>` (candidate only; section 9 of the brief) | `results/a6-inputs/` |

Environment for the browser probes: `A6A_OUT` (where records and screenshots go), `A6A_BUILD` (`candidate` or
`baseline`), `A6A_DEFAULT_PORT` and `A6A_EXPERIMENTAL_PORT` (4313 and 4315 for the candidate, 4323 and 4325 for the
baseline). The config serves the worktree's own built artifacts with the repository's `e2e/serve-composer.mjs`.

The browser probes observe and record. They assert only what they need in order to continue (that Build opened, that
the project is named). The verdict is read from the records, so the same probe runs on the baseline, where the
behaviour under review does not exist. The experimental journey (E-J) was not run on the baseline: it cannot continue
without the warning element. The baseline's per-width and refusal records were enough for the comparison.

## The candidate's own tests

Run unmodified, with the repository's own configs:

- `apps/composer/app/project-portability.test.ts` on `3195e62` and on `d84bac9`.
- `e2e/composer-a6a-default.spec.ts` (project `composer-product`) and `e2e/composer-a6a-experimental.spec.ts`
  (project `composer-experimental`) on `3195e62` and on `d84bac9`.
- The whole of `playwright.composer-smoke.config.ts` (smoke and product) on `3195e62`.

## Scratch modifications, all restored

Made in the `cand` worktree only, never committed, each reverted with `git checkout --` and each rebuilt artifact
replaced by its clean copy (digests in `../isolation/isolation.txt` and `../isolation/negative-control-full.txt`):

- `results/negative-controls/scratch-faults.diff`: an import that also alters other projects' records (default
  build) or the Sample's drafts record (experimental build), and the bring-into-view step switched off. Used to see
  the candidate's own browser tests fail.
- A scratch file holding the scan's markers written into the built default artifact, and the experimental artifact
  put in the default artifact's place, to see the unmodified scan fail (`../isolation/negative-control-full.sh`).

After the last run the worktree's source equals `3195e62` (`git diff` is empty) and the default artifact's digest is
the clean build's (`a2e73b91d10d40da`, 30 files).
