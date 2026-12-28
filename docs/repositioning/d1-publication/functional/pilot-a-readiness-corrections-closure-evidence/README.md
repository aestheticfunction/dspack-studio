# The Pilot A readiness corrections' closure: the merge, main CI and production

Evidence for [../PILOT-A-READINESS-CORRECTIONS.md](../PILOT-A-READINESS-CORRECTIONS.md), section 12. Production was read by GET only and not opened in a browser. Nothing was deployed by hand. The one CI rerun was of the pull request's run, before acceptance, and authorized by the owner.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity |
| `merge/` | Checks before the merge, the two calls' responses, `merge.txt`, the pull request's description at the merge |
| `preserved/` | The original `DECISIONS-AFTER-CI.md` and both CI attempts' archives, unedited; `checked.txt`, their checksums and those of the files in them; `review-preserved.txt`, the review verified as preserved |
| `ci/` | `main/`: the merge's run, with its logs. `pr/`: the counts of both attempts; their logs are in the archives and in the review's own `ci/` |
| `isolation/` | The merge's three artifacts against `main`'s before it (the default) and the accepted head's (all three); `webpack-names.txt`, the one difference |
| `production/` | Before the merge (`before-merge/`), after it, and after main CI (`*-final`) |
| `post-merge/` | The automatic review and its one comment; `mirror-refs.txt`, what the comment asks, measured |
| `manifests-from-a-clean-extract.txt` | Every checksum manifest at the closure commit |
| `tools/` | Adapted from the last closure's; `mirror-refs.py` is new. `production-final.sh` is `production.sh` with one label changed |

The Cloudflare account id is `<account>` wherever it would appear.
