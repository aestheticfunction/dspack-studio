# Journey Deletion Safety's closure: the merge, main CI and production

Evidence for [../JOURNEY-DELETION-SAFETY.md](../JOURNEY-DELETION-SAFETY.md), section 17. Read-only on production: GET requests only, and its page was not opened in a browser. The only writes to GitHub before the closure's own commits were the two authorized calls: marking #202 ready, and merging it pinned to the accepted head. Nothing was deployed by hand or rerun.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity |
| `merge/` | Pre-merge checks, every manifest before the merge, production before it, the two calls' responses, `merge.txt` |
| `preserved/` | The review, verified as preserved |
| `ci/` | `pr/`: the accepted head's run. `main/`: the merge's. `ci-history.txt`: the counts of both |
| `isolation/` | The merge's three artifacts against `main`'s and the accepted code's |
| `production/` | After the merge and after main CI (`*-final*`): deployment, settings, hosted AI (`--config-only`, no POST), authority, the served files. `cf-postmerge.txt` was read before the deployment |
| `post-merge/` | The unrequested automatic review, and the local probe of its two findings (`node automatic-review-probe.mjs <url>`, run from the repository's `e2e/`) |
| `identity/` | Every manifest verified from a clean extract at the closure |
| `tools/` | Adapted from the last closure's |

The Cloudflare account id is `<account>` wherever it would appear.
