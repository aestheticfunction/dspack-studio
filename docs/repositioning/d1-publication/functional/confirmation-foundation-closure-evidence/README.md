# CSA-1's closure: the merge, main CI and production

Evidence for [../CONFIRMATION-FOUNDATION.md](../CONFIRMATION-FOUNDATION.md), section 41. Production was read by GET only and not opened in a browser. Nothing was deployed by hand or rerun.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity |
| `merge/` | Checks before the merge, every manifest at the accepted head, the two calls' responses, `merge.txt` |
| `preserved/` | Both reviews, verified as preserved |
| `ci/` | `pr/`: the accepted head's run. `main/`: the merge's. `ci-history.txt`: the counts of both. `runs.txt`: all five runs |
| `isolation/` | The merge's three artifacts against `main`'s before it and the accepted code's |
| `production/` | Before the merge (`before-merge/`), after it, and after main CI (`*-final`) |
| `post-merge/` | The automatic review's six comments and the local trial of them. `merge-slowed-20-times.jsonl`: the first with the processor slowed. In `main-before.jsonl` the four trials of Escape could not run: `main` had no such question |
| `tools/` | Adapted from the last closure's |

The Cloudflare account id is `<account>` wherever it would appear.
