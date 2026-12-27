# CSA-2's closure: the merge, main CI and production

Evidence for [../CONFIRMATION-DIALOGS.md](../CONFIRMATION-DIALOGS.md), section 18. Production was read by GET only and not opened in a browser. Nothing was deployed by hand or rerun.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity |
| `merge/` | Checks before the merge, every manifest at the accepted head, the two calls' responses, `merge.txt`, the pull request's description at the merge |
| `preserved/` | The review, verified as preserved |
| `ci/` | `main/`: the merge's run, with its logs. `failed/` and `pr/`: the pull request's two runs; **their logs are in the review's own `ci/`**. `ci-history.txt`: the counts of all three |
| `isolation/` | The merge's three artifacts against `main`'s before it (the default) and the accepted head's (all three). `tools-checked.txt`: the same asked without what the automatic review doubts in the tools |
| `production/` | Before the merge (`before-merge/`), after it, and after main CI (`*-final`) |
| `post-merge/` | The automatic review's four comments |
| `manifests-from-a-clean-extract.txt` | Every checksum manifest at the closure commit |
| `tools/` | Adapted from the last closure's. `production-final.sh` is `production.sh` with one label changed |

The Cloudflare account id is `<account>` wherever it would appear.
