# L-2 closure: main CI's second attempt, production after it, and the closure summaries

The evidence for L-2's formal closure ([../../L-2.md](../../L-2.md), section 21). The owner accepted the targeted
independent review (`90d25b0`, ACCEPT), including the AC-8 qualification, and authorized the merge of #197 at `d702f80`,
its verification and its closure. Main CI's first attempt on the merge failed (RO-2); the evidence was preserved and
the work stopped ([../main-ci-failure/](../main-ci-failure/), commit `04d9d3c`, unchanged since). The owner then
authorized one rerun of the failed `test` job against the unchanged merge commit, and closure if it passed. It passed.

Every reading here is read-only: git, GET requests to the GitHub REST API, to Cloudflare's API and to the live site. The
only write in this folder's work was the authorized request to rerun the failed jobs. Nothing was deployed or changed
by hand. The readings before the merge, the merge itself, the final review's preservation, production after the merge,
isolation, the live-site specs and the automatic post-merge review were gathered for the closure and committed with
the failure evidence; they are in [../main-ci-failure/](../main-ci-failure/) and are not repeated here.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity, verified directly, both attempts among them |
| `ci/` | `main-ci.txt`: run 50604274911, both attempts, read from the job logs. `rerun-request.txt`: the request and the jobs of attempt 2 as it began. `jobs-both-attempts.tsv`: the jobs of both attempts with their times (only `test` ran again). `attempt2-test-steps.tsv` and `run-50604274911-attempt2-test.txt`: attempt 2's `test` job. `run.txt`, `check-runs.txt`: the run and the merge's check-runs after attempt 2. `ci-history.txt`: every CI run, candidate to `main` |
| `production/` | `production.txt` summarizes production before the merge, after it (in `../main-ci-failure/production/`) and after attempt 2: `cf-final.txt` (deployment and configuration), `prod-hosted-ai-final.txt` (the repository's verifier, unmodified), `authority-final.txt`, `served-final.txt` and `prod-mirror-final-log.txt` (the served files mirrored again, byte-identical to the first reading) |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory |

The tools are those in [../main-ci-failure/tools/](../main-ci-failure/tools/) (`cf.sh`, `authority.sh`, `mirror.py`,
`ci_row.py`), run unchanged. Redaction: the Cloudflare account id is replaced with `<account>` wherever it would
appear. Secrets in the CI logs are masked by GitHub (`***`). The mirrored files are not committed; their SHA-256 are.
Every file is named `.txt`, not `.log`.
