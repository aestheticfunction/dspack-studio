# Independent acceptance review of SW-1 (draft PR #211)

2 January 2027. The review of candidate `dd6ce2c6` against `main` at `9b24f67d`, with CI run 53235381566, attempt 1.
**The review is [REVIEW.md](REVIEW.md).** Implementation: **ACCEPT**, with one finding for the owner (F-1). Public release: not ready.

Documentation only. The candidate's branch was not changed; nothing was merged, deployed or activated; no CI was rerun; no model was called and
nothing was paid for. Every probe ran in this session's container, on synthetic projects in disposable browser contexts, against artifacts built
here and served on `localhost`.

| Path | What it holds |
|---|---|
| [REVIEW.md](REVIEW.md) | The verdicts, the finding, and the evidence for each of the review's nine priorities |
| [skills.md](skills.md) | gstack, pstack and tstack: the revisions read, and where each shows |
| `ci/` | The run, its jobs and steps, and the check runs, reduced to what identifies them; the test job's whole log; `totals.txt`, the counts taken from the log's own lines |
| `probes/locks/` | `turns.mjs`: three tabs take turns under one Web Lock, in Chromium itself or its headless shell. `lag.mjs`: how late a write can be read in another tab, idle and busy |
| `probes/app/` | The reviewer's page probes (`.txt` so that no runner picks them up): `review-moment` (N1 nothing arranged, N2 a busy tab, N3 long tasks, N4 a frozen tab), `review-old-tab`, `review-sample`, `review-approve-moment`, and the runner configuration |
| `probes/negative-controls/unit.py` | 18 protections taken out of a scratch checkout one at a time |
| `outputs/locks/` | The probes' output. Files named `-busy` were measured while this review's builds ran; `-idle` afterwards |
| `outputs/app/` | The page probes' records (`.jsonl`, one line a trial) and summaries; the candidate's own two page specs run in Chromium itself against the candidate, against `main`, and (the correction tests) against the build before the corrections; H3's page spec |
| `outputs/default-build/` | The public artifact from `main` and from the candidate: every file's SHA-256 from two folders, and the comparison of the two built in one folder |
| `outputs/negative-controls/` | What failed without each protection; the first run, which misread the runner, is kept |
| `outputs/integration/` | The files of H3 (#210), of H4 (#209) and of the candidate |
| `outputs/unit-composer-tail.txt` | Composer's unit tests on the candidate, the runner's closing lines |
| `SHA256SUMS` | Every file here but itself |

## To run a probe again

The page probes need the candidate checked out, installed and built (`pnpm --filter composer build:experimental`), its artifact served
(`PORT=3415 COMPOSER_OUT_DIR=out-experimental node e2e/serve-composer.mjs`), and the probe copied into its `e2e/` folder without the `.txt`:

```bash
REVIEW_PORT=3415 REVIEW_MATCH='review-moment.spec.ts' REVIEW_OUT=n.jsonl \
  pnpm exec playwright test --config playwright.review.config.ts --project 0.9.1 -g "N2" --trace off
```

`review-old-tab` also needs `main`'s public artifact served at `REVIEW_OLD_FILES` (default `http://localhost:3418`). The lock probes need only a
Playwright and its browsers: `node turns.mjs chromium`, `node turns.mjs shell`, `node lag.mjs chromium`; the paths of the two browsers are at the
top of each file.
