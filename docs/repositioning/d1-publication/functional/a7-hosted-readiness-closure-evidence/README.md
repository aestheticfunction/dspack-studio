# A7 hosted readiness, closure: the merge, main CI and production

Evidence for [../A7-HOSTED-READINESS.md](../A7-HOSTED-READINESS.md), section 14. Production was read by GET only and not opened in a browser. Nothing was deployed by hand, no model was called, and no CI run was repeated.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity |
| `merge/` | Checks before the merge, the two calls' responses, `merge.txt`, the pull request's description at the merge |
| `preserved/` | `DISPOSITIONS.md`, the owner's dispositions as they were kept outside the repository, unedited. `pr207-ci-history-evidence.zip`: all four CI attempts with logs and artifacts, the three investigations and the test corrections' patches, **with one value redacted in three files**; `checked.txt` says which, with the original's checksums. `review-preserved.txt`: the review verified as preserved |
| `ci/` | `main/`: the merge's run, with its logs. `pr/`: the counts of the run that passed; its logs are in the archive and in the review's own `ci/`. `units-from-the-raw-logs.txt`: the unit tests of six runs, package by package |
| `isolation/` | The default artifact, `main` before against the accepted head and against the merge, and what production served before against after: **no name or number is set aside but what every build gives anew**. `account-controls.txt`: the same tool finds a changed constant, name and string. `loader-names.txt`: the loader's local names, with two controls. The experimental and local-only artifacts. `public-worker-before-after.txt`: the public Worker's script, 300 requests to each version with a stub |
| `production/` | Before the merge (`before-merge/`), after it, and after main CI (`*-final`). `first-read-after-25-seconds/`: the first look, with one file not yet served |
| `post-merge/` | The automatic review and its one comment; the workflows GitHub lists, and that the pilot's has never run |
| `manifests-from-a-clean-extract.txt` | Every checksum manifest at the closure commit |
| `tools/` | Adapted from the last closure's. New: `account.py`, `loader-names.cjs`, `public-worker.mjs`, `infrastructure.sh`, `units.py` |

The Cloudflare account id is `<account>` wherever it would appear.
