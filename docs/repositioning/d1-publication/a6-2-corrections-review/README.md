# A6.2 corrections review: evidence folder

Targeted independent acceptance of the SF-1 and SF-2 corrections to draft PR #194, revised candidate
`8f482f5768d280eb46682e8b16e1941ff4535650`. Start with `REVIEW.md`.

| Path | What it holds |
| --- | --- |
| `REVIEW.md` | Verdict, correction dispositions, findings, evidence kinds |
| `LIMITATIONS.md` | What was not verified |
| `identity/identities.txt` | Both identity readings, CI runs, production |
| `identity/verify_preservation.py`, `preservation.txt` | Byte-preservation of the original review, architecture records and earlier reviews; file scope of each commit |
| `probes/q1-fixed-point.test.ts` | The new probe (parts A–E), run against old and revised candidates |
| `probes/output/q1*.{old,new}.txt` | Its row-by-row output on each candidate |
| `probes/original-probes-rerun/` | The original six probes rerun on the revised candidate, compared with the original outputs |
| `mutations/` | Five scratch mutations of the comparison and their results |
| `test-integrity/` | Failing-first reproduction at eb84430 and the test diff since 22996f4 |
| `regression/` | A6.2 files, composer and composer-core units, typecheck |
| `integrity/` | 17 vectors and 19 fixture hashes recomputed with the independent Python serializer |
| `ci/` | Job-log summaries of runs 49813653026 and 49823270219 |
| `scope/` | Import graph and same-directory artifact comparison of main and the candidate |
| `SHA256SUMS` | Checksums of every other file here (`sha256sum -c SHA256SUMS`) |

## How the probes were run

Detached worktrees were made at 22996f4 ("old"), 8f482f5 ("new") and eb84430. The probe file, with the helper
`review-world.ts` from the original review (`a6-2-review/probes/`), was copied untracked into
`apps/composer/review-probes/` of a worktree, run with the repository's own vitest
(`REVIEW_CANDIDATE=old|new`), and removed. The probes import the candidate's modules and the real, unchanged
storage readers and writers over in-memory stores. Nothing in any candidate tree was changed and committed;
mutations were applied in a separate scratch worktree and restored (`git status` clean, 272 tests before and after).
All worktrees were removed at the end.
