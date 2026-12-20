# A6.3b closure: merge, main CI, production

The evidence for A6.3b's formal closure ([../../A6.3b.md](../../A6.3b.md), section 23). The owner accepted the final
independent review (`5a90040`, ACCEPT) and authorized the merge of #196 at `14d14c3`, its verification and this
documentation-only closure, following the A6.2 and A6.3a merge and closure procedure. Every reading here is read-only:
git, GET requests to the GitHub REST API, to Cloudflare's API and to the live site. Nothing was deployed or changed by
hand. The only writes were the authorized ones: marking #196 ready, merging it pinned to `14d14c3`, and pushing the
documentation-only commits to the implementation branch.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity, verified directly |
| `merge/` | Before the merge: `premerge.txt` (the pull request, `main`, the final review's 66 files and 65/65 checksums, the first review, no code after `58888a5`, preserved records, every CI run and the head's check-runs), `identities-premerge.txt` (identities, toolchain, paths changed from `e2ecfde`), `manifests-premerge.txt` (every manifest from a clean extract of the accepted head: 44 of 45 in full, `main-ci-failure` at 27 of 28), `cf-premerge.txt` and `authority-premerge.txt` (production before). The merge: `ready-response.json`, `merge-response.json`, `merge.txt` (parents, tree equal to the accepted head's, empty diff) |
| `preserved/` | `final-review-preserved.txt`: the final review as committed in `405c255`, tree equal to `5a90040`'s, byte-identical to its extract, 65/65 checksums from a clean extract, not on `main` |
| `ci/` | `main-ci.txt`: main CI run 50499066120, read from the job logs in `main/` (logs, jobs, steps, check-runs). `ci-history.txt`: every CI run, candidate to `main`, each read from its own log (`pr-runs-read.txt`) |
| `production/` | `production.txt` summarizes the rest: the deployment and configuration (`cf-postmerge.txt`, `workers-build.txt`, `cf-final.txt`), the served artifact against the local build and against A6.3a's mirror of `7907a785`, isolation (`prod-check-default.txt`, `prod-a6-3b-markers.txt`, `prod-f3-marker.txt`, `prod-spot-checks.txt`), hosted AI (`prod-hosted-ai.txt`, `prod-hosted-ai-final.txt`), authority (`authority.txt`), the specs against the live site (`prod-specs.txt`) and the 404 probe |
| `isolation/` | `builds.txt`: the default artifact at the merge and at `main` (`e2ecfde`), the experimental and local-only artifacts at the merge with `check-experimental-deploy`, the comparison and A6.3b's two marker scans |
| `tools/` | The read-only scripts used, so the readings can be repeated (adapted from A6.3a's closure tools: `premerge.sh`, `build-merge-main.sh`, `prod-closure.config.ts`; `main-ci.sh` and `ci_row.py` new), and the scratch Playwright configuration for the live-site specs. The hosted-AI verifier is the repository's own `apps/composer/scripts/verify-hosted-ai-off.mjs`, run unmodified; the comparison and marker scanners are A6.3b's committed ones, run unmodified |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory |

Redaction: the Cloudflare account id in Workers Builds' dashboard links is replaced with `<account>`. Secrets in the CI
logs are masked by GitHub (`***`). Scratch paths (`/tmp/claude-0/…/scratchpad/…`) are this session's working
directories. The files mirrored from production are not committed; their SHA-256 are (`production/prod-mirror-sha256.txt`).
Every file is named `.txt`, not `.log`: the repository's `.gitignore` ignores `*.log`.
