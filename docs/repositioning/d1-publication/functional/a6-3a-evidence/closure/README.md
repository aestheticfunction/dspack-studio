# A6.3a closure: merge, main CI, production

The evidence for A6.3a's formal closure ([../../A6.3a.md](../../A6.3a.md), section 20). The owner accepted the final
independent review (`3637a97`, ACCEPT) and authorized the merge of #195 at `217464f`, its verification and this
documentation-only closure, following the A6.2 merge and closure procedure. Every reading here is read-only: git, GET
requests to the GitHub REST API, to Cloudflare's API and to the live site. Nothing was deployed or changed by hand.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity, verified directly |
| `merge/` | Before the merge: `premerge.txt` (the pull request, `main`, the final review's 57 files and 56/56 checksums, the original review, no code after `5575b61`, preserved records, every CI run and the head's check-runs), `identities-premerge.txt` (identities, toolchain, paths changed from `fbe5a5e`), `manifests-premerge.txt` (every manifest from a clean extract of the accepted head: 37 of 38 in full, `main-ci-failure` at 27 of 28), `cf-premerge.txt` (production before). The merge: `merge-response.json`, `merge.txt` (parents, tree equal to the accepted head's, empty diff) |
| `preserved/` | `final-review-preserved.txt`: the final review as committed in `09ea49e`, tree equal to `3637a97`'s, byte-identical to its extract, 56/56 checksums from a clean extract. |
| `ci/` | `main-ci.txt`: main CI run 50277902691, read from the job logs in `main/` (logs, jobs, steps, check-runs). `ci-history.txt`: every CI run, candidate to `main`, each read from its own log (`pr-runs-read.txt`) |
| `production/` | `production.txt` summarizes the rest: the deployment and configuration (`cf-postmerge.txt`, `workers-build.txt`, `cf-final.txt`), the served artifact against the local build and against A6.2's mirror of `8135182a`, isolation (`prod-check-default.txt`, `prod-a6-3a-markers.txt`, `prod-spot-checks.txt`), hosted AI (`prod-hosted-ai.txt`, `prod-hosted-ai-final.txt`), authority (`authority.txt`), the specs against the live site (`prod-specs.txt`, and the first run, `prod-specs-first-run-no-local-build.txt`) and the 404 probe |
| `isolation/` | `builds.txt`: the default artifact at the merge and at `main` (`fbe5a5e`), and the experimental and local-only artifacts at the merge with `check-experimental-deploy` |
| `tools/` | The read-only scripts used, so the readings can be repeated (adapted from A6.2's closure tools), and the scratch Playwright configuration for the live-site specs. The hosted-AI verifier is the repository's own `apps/composer/scripts/verify-hosted-ai-off.mjs`, run unmodified |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory |

Redaction: the Cloudflare account id in Workers Builds' dashboard links is replaced with `<account>`. Secrets in the CI
logs are masked by GitHub (`***`). Scratch paths (`/tmp/claude-0/…/scratchpad/…`) are this session's working
directories.
