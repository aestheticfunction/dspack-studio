# Interaction readiness closure: the merge, main CI, production and the closure summaries

The evidence for the increment's formal closure ([../../INTERACTION-READINESS.md](../../INTERACTION-READINESS.md),
section 26). The owner accepted the final independent review (`e09306d`, ACCEPT) and authorized the merge of #199 at
`eebbb07`, its verification on `main`, in production and in artifact isolation, and its closure. Main CI passed on its first
attempt; nothing was rerun.

Every reading here is read-only: git, GET requests to the GitHub REST API, to Cloudflare's API and to the live site, and
the repository's own verifier and specs, unmodified. The only writes in this folder's work were the two authorized
calls: marking #199 ready and merging it, pinned to the accepted head. Nothing was deployed or changed by hand.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity, verified directly: the merge, the accepted head, the three reviews and the final review's preservation, every CI run, production |
| `merge/` | `premerge.txt`: the pull request, exact-head CI, the final review's manifest, the two earlier reviews, the preserved records, scope (`tools/premerge.sh`). `manifests-premerge.txt`: every manifest from clean extracts of the accepted head and of the final review. `cf-premerge.txt`, `authority-premerge.txt`: production immediately before the merge. `ready-response.json`, `merge-response.json`, `merge.txt`: the two calls and the merge's identity, its tree equal to the accepted head's |
| `preserved/` | `review-preserved.txt`: the final review committed unedited at `1173c20`, byte-identical to `e09306d`'s, 211 of 211 checksums; the two earlier reviews' trees |
| `ci/` | `pr/`: run 50954818539 at the accepted head (its jobs, steps, check-runs and each job's log). `main/`: run 51058990333 on the merge, the same, with `workers-build.txt` (the Workers Build's check-run summary, without its dashboard links). `ci-history.txt`: every CI run, candidate to `main`, with the performance strip |
| `production/` | `cf-postmerge.txt` and `cf-final.txt` (deployment and configuration after the merge and after main CI), `authority.txt` and `authority-final.txt`, `prod-hosted-ai.txt` and `prod-hosted-ai-final.txt` (the repository's verifier, unmodified), `prod-served.txt` (every served file against the merged default build), `masked-comparison.txt` (the merged default build against `main`'s, and production's pages masked), `prod-mirror-log.txt`, `prod-mirror-sha256.txt` and `prod-mirror-final-log.txt` (the 29 served files mirrored after the merge and again after main CI), `mirror-vs-fc49c96c.txt` (against Recovery UX's closure mirror), `prod-check-default.txt` (the repository's guard over the served files), `prod-spot-checks.txt`, `prod-specs.txt` (smoke, rendering and A6a's default spec against the live site), `prod-404-probe.txt` |
| `isolation/` | `builds.txt` (the merge's three artifacts and `main`'s default, with both deploy guards; `tools/build-merge-main.sh`), `compare.txt` (`../isolation/compare-artifacts.py`: the merge's default against `main`'s, and the merge's experimental and local-only builds against the head's), `runtime-and-chunks.txt` (the webpack runtime under one renaming; the increment's chunks byte-identical; every differing file paired; where RL1-D7's sentence and the module are) |
| `post-merge/` | `automatic-review.txt`: the unrequested Copilot review posted after the merge, its one comment. `probe-focus-order-check.txt`: its claim checked, and the probe run as CommonJS (INTERACTION-READINESS.md 26.10, E-17) |
| `tools/` | `premerge.sh`, `build-merge-main.sh`, `prod-closure.config.ts` (adapted from Recovery UX's closure); `cf.sh`, `authority.sh`, `main-ci.sh`, `ci_row.py`, `mirror.py`, `masked.py`, `prod_served.py`, `probe-404.cjs` (Recovery UX's, unchanged) |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory |

Redaction: the Cloudflare account id is replaced with `<account>` wherever it would appear, and the Workers Build
summary is kept without its dashboard links. Secrets in the CI logs are masked by GitHub (`***`). The mirrored files
are not committed; their SHA-256 are.
