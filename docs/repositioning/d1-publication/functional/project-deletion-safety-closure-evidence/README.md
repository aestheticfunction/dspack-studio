# Project Deletion Safety's closure: the merge, main CI and production

Evidence for [../PROJECT-DELETION-SAFETY.md](../PROJECT-DELETION-SAFETY.md), section 30. Read-only throughout: git, GET requests, and the live page loaded with nothing pressed. The only writes were the two authorized calls: marking #201 ready, and merging it pinned to the accepted head. Nothing was deployed by hand or rerun.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity |
| `merge/` | Pre-merge checks, every manifest before the merge, production before it, the two calls' responses, `merge.txt` |
| `preserved/` | Both reviews, verified as preserved |
| `ci/` | `pr/`: the accepted head's run. `main/`: the merge's. `ci-history.txt`: every run; the logs of `172449a`'s two attempts are in `../../project-deletion-safety-review/outputs/ci/` |
| `isolation/` | The merge's three artifacts against `main`'s and the accepted code's |
| `production/` | After the merge and after main CI (`*-final*`): deployment, settings, hosted AI (`--config-only`, no POST), authority, the served files |
| `post-merge/` | The unrequested automatic review, and the local run that confirmed its finding (`sideways-only.*`: D17 drawn sideways only; it fails at 2 of 3 sizes) |
| `identity/` | Every manifest verified from a clean extract at the closure |
| `tools/` | Adapted from the last closure's |

The Cloudflare account id is `<account>` wherever it would appear.
