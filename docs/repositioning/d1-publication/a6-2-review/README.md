# A6.2 independent acceptance review: how the evidence was produced

The verdict and findings are in [REVIEW.md](REVIEW.md). This file says how each output here was made, so that it can
be made again. Nothing here is part of the product, and nothing here is imported by it.

## Worktrees

All work was done in detached worktrees outside the repository directory, removed at the end:

| Worktree | At | Used for |
|---|---|---|
| reading | candidate `22996f4` | Reading; the candidate's own tests; this review's probes, copied in untracked and removed after each run |
| mutations | candidate `22996f4` | Scratch mutations, one at a time, each reverted; verified clean |
| failing-first | `fe24277` | Reproducing the failing-first state |
| build | `main` `b0815a4`, then the candidate, in the **same directory** | Artifact comparison |

Dependencies were installed from the unchanged lockfile (`pnpm install --frozen-lockfile`). The candidate branch, the
pull request and the review branch's history were never written to by any of this.

## Probes (`probes/`)

Six vitest files and one shared helper (`review-world.ts`), written for this review. They import the candidate's
modules and the real, unchanged project modules (the shared project parser, the storage readers and writers, the
workspace runtime). They share no code with the candidate's tests or test world.

To run: copy `probes/*.ts` into `apps/composer/review-probes/` of a candidate worktree and run, from `apps/composer`:

```
REVIEW_OUT=<output dir> REVIEW_INTEGRITY=<this folder>/integrity REVIEW_F2OLD=<dir with the pre-F2 files> \
  npx vitest run review-probes/ --reporter=verbose
```

`REVIEW_F2OLD` holds three files taken with `git show 92eac91^:<path>` (the parent of the F2 commit): the shadcn/ui
vocabulary, profile and blocks as packaged before F2. They are not copied here; they are in the repository's history.

Each probe writes a text file to `REVIEW_OUT`; those are `probes/output/`. A row beginning `ok` is a checked
expectation that held; `seen` is an observation recorded without an expectation; each file ends with a count of
expectations that held and that did not. Every file ends with none that did not.

| Probe | Outputs | Covers |
|---|---|---|
| `p1-hash-crosscheck` | `p1a`, `p1b`, `p1c` | The candidate's `hash.ts` against the Python serializer's results; specification-level statements; the item manifest |
| `p2-disposition-matrix` | `p2a` to `p2h` | The disposition matrix at file, section and composition level; duplicates; numbers; provenance entries; fabricated approvals; the released A6a reader |
| `p3-parser-normalization` | `p3a` to `p3f` | What a content hash covers against what is planned; planned records through the real storage; the saver-written round trip; stored `__proto__` text; provenance field boundaries; a scratch boundary rule evaluated outside the candidate |
| `p4-saver` | `p4a` to `p4e` | The saver's dispositions over the real scoped reader; numbers; structural privacy with sentinels; negative controls; determinism and history fields |
| `p5-planner-side-effects` | `p5` | Traps on globals and wrapped modules, installed before the seven modules load; the default receiving environment; twenty negative controls |
| `p6-history-limits-releases` | `p6a` to `p6d` | Release history; the accepted integrity limits with their controls; the genuine pre-F2 and post-F2 releases in both directions; existing project content carried |

## Integrity (`integrity/`)

| File | What |
|---|---|
| `independent_serializer.py` | The hash form written from the specification's text alone, in Python. `vectors`, `sections`, `files` and `hash` modes |
| `make_cases.py`, `hash-cases.json` | Fifty JSON texts chosen for this review |
| `hash-cases.python.json` | Their serializations and hashes (or refusals) by the Python serializer; probe 1 and the Chromium harness compare against these |
| `vectors-and-fixtures.output.txt` | The 17 vectors, the candidate's four sections and the architecture's files, by the Python serializer |
| `chromium_vectors.mjs`, `chromium.output.txt` | The same in Chromium, by the specification's text in the page and by the candidate's `hash.ts` bundled unchanged. Run with `node chromium_vectors.mjs <candidate worktree> <this folder> <scratch dir>` using the repository's installed Playwright and the pre-installed Chromium; the page is an `https` origin served from memory, and no network is used |

## Mutations (`mutations/`)

`run_mutations.py <scratch worktree> <this folder> <output file>` applies each of 31 one-replacement mutations to a
scratch worktree, runs the candidate's eight test files and this review's probes, records which tests fail, and
reverts with `git checkout`. `mutation-results.txt` and `.json` are its output. The worktree is checked clean at the
end and the unmutated suite is run again.

## Test integrity (`test-integrity/`)

`failing-first-at-fe24277.reproduced.txt` is the eight test files run at `fe24277` in its own worktree, test by test,
with the totals. `failures-classified-and-test-changes.txt` classifies the 220 failures by their first error line,
compares test names, assertion counts and skip markers between `fe24277` and the candidate, and holds the complete
diff of the test files between the two.

## Regression (`regression/`)

The candidate's eight files, the composer and composer-core unit suites and the repository typecheck, run in the
reading worktree, with every test file's name and count.

## CI (`ci/`)

The job logs of runs 49763870881 and 49756048822 were downloaded with the GitHub REST API (read only) and
summarized by `summarize_ci.py`, which prints each runner's own totals. The full logs are not copied here (they are
retrievable by job id; the candidate's own evidence folder holds the earlier run's). `check-runs.txt` is the check
runs of both commits.

## Scope (`scope/`)

| File | What |
|---|---|
| `compare_artifacts.py`, `artifact-comparison.txt` | Same-directory builds of `main` and the candidate (default, experimental, local-only), paired file by file; every differing span printed and classified; marker strings from the new modules searched in all six outputs, with positive controls |
| `artifact-comparison-against-main-second-build.txt` | The same against a second build of `main`, which settles the runtime-file variance described in `DISCREPANCIES.md` D-5 |
| `import_graph.mjs`, `import-graph.txt` | Importers of the new directory and the new modules' own imports, by the TypeScript parser over every source file under `apps/` and `packages/` |
| `scope-and-protected-files.txt` | The text search for the directory and its exports; `main..candidate` by status and area; the 21 files; the protected blobs and trees at both commits |

## Identity (`identity/`)

`identities.txt` is both readings of every identity, the pull request, CI and production (the Cloudflare API, read
only; no account identifier is recorded). `earlier-reviews-and-checksums.txt` verifies every `SHA256SUMS` file in the
repository at the candidate and compares every earlier review folder with `main`.

## Checksums

`SHA256SUMS` lists every other file in this folder, with paths relative to it. From this folder:

```
sha256sum -c SHA256SUMS
```
