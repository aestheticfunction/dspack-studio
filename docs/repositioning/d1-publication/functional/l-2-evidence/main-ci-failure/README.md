# L-2: main CI failed after the merge; evidence preserved, closure not performed

**This folder is not a closure record.** L-2 is merged but **not formally closed**. The owner's authorization says:
"If main CI fails, preserve the evidence and stop before formal closure. Do not rerun without authorization." Main CI
on the merge failed, so this folder preserves the evidence and the work stops here.

Not done:
- L-2.md, A6-DECISIONS.md and ROADMAP.md are not updated: no closure section, no dispositions recorded.
- RO-1, RO-2 and RO-3 are not yet recorded in the governing records as the owner directed. That recording, and the
  deferral of the optional mutation-coverage improvements, belong to the closure, which has not been performed.
- No `l-2-evidence/closure/` folder exists. This folder was first gathered under that name and renamed when main CI
  failed; three recorded outputs (`isolation/builds.txt`, `merge/manifests-premerge.txt`) still show the earlier path
  as it was printed at the time.
- CI was not rerun.
- No code, test, threshold, timeout or workflow was changed.

Written 2026-12-20 at about 09:55Z.

## 1. The merge (merge/, preserved/)

PR #197 was marked ready and merged at the exact accepted head:

| Item | Value |
|---|---|
| Merge commit | `0f6dd7b542152a3f66abd2ddc5f03e9cacd93967`, at 2026-12-20T08:53:20Z |
| Merge call | pinned with `sha=d702f800fd24c0fb5f10a6f4bd5680b2a0931e27` |
| Parents | `c899d6f01413b13849b7f3bf026018955d73060c` (the expected base, `main` unmoved) and `d702f800fd24c0fb5f10a6f4bd5680b2a0931e27` (the accepted head) |
| Tree | `de91f59c8defc6728b05ab2915a9ec3206e127bd`, equal to the accepted head's |
| `git diff d702f80 0f6dd7b` | empty: no unreviewed change entered `main` |

Before the merge every check passed (`premerge.txt`, `identities-premerge.txt`, `manifests-premerge.txt`):
- the pull request open, draft and `clean` at `d702f80`, 15 commits, no reviews or review comments, base `c899d6f`;
- the final review `90d25b0` (parent `04505a9`): verdict "**ACCEPT.**", naming `d702f80` and base `c899d6f`; 40 files,
  **39 of 39 checksums** from a clean extract, none unlisted; absent from the accepted head;
- the first review `l-2-review/` byte-identical to `04505a9`'s (67 files, 66 of 66);
- every record preserved at `59ccf00` unchanged; all 41 review directories unchanged; 48 of 49 manifests in full from
  a clean extract of the accepted head (L-2's evidence 97 of 97), `a6-2-evidence/main-ci-failure/` at its inherited
  27 of 28;
- nothing outside `docs/` changed after `5b41ca6`; from `c899d6f`, outside `docs/`, only `discovery.ts`,
  `l2-in-flight.test.ts`, `e2e/composer-a5-lifecycle.spec.ts`, `e2e/composer-l2.spec.ts` and
  `playwright.composer-experimental.config.ts`;
- exact-head CI: run 50561990795 at `d702f80`, attempt 1, success (`test`, `protocol-p0`, Workers Builds);
- production before (08:52:52Z): deployment `48470200` serving `c5ba85c6` at 100%, `HOSTED_AI` "off", no D1, no zone
  routes, `/api/authority` 404.

**The final review is preserved**, unedited, on the implementation branch: `9ba5de8` (parent `0f6dd7b`) adds only
`l-2-corrections-review/`, 40 files, tree `3d8e21dd8e391e9cd1b8e358e8ea247e513999ba`, equal to `90d25b0`'s and
byte-identical to its extract; **39 of 39 checksums** from a clean extract; not on `main`
(`preserved/final-review-preserved.txt`).

## 2. Main CI: run 50604274911, attempt 1 (ci/)

A push on `main` at `0f6dd7b`, from 08:53:23Z to 09:38:57Z. Conclusion: **failure** (`ci/main-ci.txt`).

| Job | Result |
|---|---|
| `protocol-p0` | success, "baseline unchanged", the S3 validators passing |
| `production-hosted-ai-off` | success: ran on `main`, 20 rounds from 08:53:58Z to 09:03:30Z, spanning the deployment |
| Workers Builds | success: build `74578d0c`, version `40cab3b9` |
| `test` | **failure** at step 20, the experimental browser suite: **1 failed**, 5 skipped, 1,088 passed of 1,094 |

Before step 20 every step passed: units (Composer 2,384, composer-core 1,104, authority 421 with 3 skipped,
block-bench 305, every other package), the prepared gates, typecheck, S3 interop (190 of 190; 4 of 4), web 109
(4 skipped), smoke and product 131, agent mode 90, and `check-default-artifact` (30 files clean of 135 markers).
Strip 1.09 and Overview 1.66, inside their limits and the Overview inside its watch range. **Because step 20 failed,
steps 21 to 24 did not run:** the local-only export, the local-only isolation check, the local demonstration's suite
and the real local agent.

**The failure is RO-2**, verbatim:

```
[composer-experimental] › e2e/composer-v6d.spec.ts:102:3 › V6d, criterion 13: Agents in the shell ›
  13 and 26: Ask again keeps keyboard focus while it asks, and says so
Expected value: "Checking… (unavailable)"
Received array: ["Ask again"]
> 131 |     expect(seen.words).toContain("Checking… (unavailable)");
```

- `composer-experimental` is the A2UI 0.9.1 project. Line 129, the focus assertion, passed: focus stayed on Ask again.
  Line 131 failed: the busy words were never sampled.
- It is the same test, assertion and project as RO-2's three earlier instances (A4's first full run; A6.3b's
  corrections round; L-2's revision), each in a complete local run. **This is the fourth recorded instance, and the
  first in CI.** The test passed in CI's three runs on #197 and in the final review's complete run.
- What is known and not known is as the final review recorded it (`../../../l-2-corrections-review/REVIEW.md`, section
  6.2): **its cause is not established.** The evidence does not distinguish a busy state too brief for the
  frame-by-frame sampler from one that never appeared. This instance adds no evidence either way, and I attribute it
  to nothing.
- **Is it L-2's?** What is shown: Ask again (`discovery-panel.tsx`, `refresh`) calls `discover`, which the merge does
  not change. From `c899d6f` to `0f6dd7b`, `discovery.ts` changes only `authorizeReference`, `resolve` and one import
  (`promotionState`), and `discovery-panel.tsx` not at all. The failure also occurred twice on code without L-2 (A4,
  and A6.3b's corrections round). What is not shown: its cause, so nothing here proves L-2 cannot affect the timing of
  a complete run. I did not investigate further, because no investigation is authorized.
- **No failure artifact exists.** Step 25 uploaded nothing: "No files were found with the provided path:
  playwright-report/". The run has 0 artifacts, so there is no page snapshot, screenshot or trace. This is the
  reliability checkpoint's item 1 (CI failure-artifact collection), uncorrected.

CI history (`ci/ci-history.txt`): three pull-request runs (`e588bf1`, `aa39c97`, `d702f80`), each passing on attempt
1, then this run. Two pull-request readings of the Overview were above the 1.40 to 1.70 watch range and below the 2.1
limit, and were not reported before: **1.714 at `e588bf1` and 1.733 at `d702f80`**. Nothing was recalibrated or rerun.

## 3. Production (production/), read-only

| Check | Result |
|---|---|
| Deployment | The existing integration deployed the merge: deployment `20694888-1545-48d5-9085-86cafa7b9d25` at 08:55:53Z serves version `40cab3b9-30a6-477e-b5d0-76fe38784d9e` at 100% (Workers Build `74578d0c`). Bindings (`HOSTED_AI` and `BETA_OPERATOR_LOG` "off", `AI`, `ASSETS`, `PROPOSE_RATE_LIMIT`), compatibility date 2026-08-08 with `nodejs_compat`, handler `fetch`: identical to `c5ba85c6`'s. Unchanged at 09:48:52Z, after main CI (`cf-final.txt`) |
| The served artifact | 26 of production's 29 served files are byte-identical to A6.3b's closure mirror of `c5ba85c6`; the other three are the pages. Production serves 24 of the merged default build's 30 files byte for byte; its three pages equal the local ones once the build id, render key, entry-chunk names and the edge's beacon are masked. **The deployed default artifact is the merged default build, unchanged in content** |
| Isolation | `check-default-artifact`, unmodified, over production's 29 files: clean of all 135 markers. **L-2's refusal sentence is in no served file** and in no default build; it is in one chunk each of the merged experimental and local-only builds, each byte-identical to the revision's build of the reviewed code (`../isolation/builds.txt`). Spot checks find none of `authorizeReference`, "changed while it was being checked", the experimental workspace's namespace, A5's simulation, the runner, `/api/authority`, "block information", "Save a copy" or "Restore a copy". At the merge, locally, `check-experimental-deploy` passes (the CI step that runs it was skipped) |
| Hosted AI | Off. The repository's verifier, unmodified (with `NODE_USE_ENV_PROXY=1` for this session's proxy), after the deployment and again at 09:49Z, after main CI: `40cab3b9` "off"; the latest upload `db0831ca` (the preview from pushing `9ba5de8`, not deployed) "off"; `/api/models` only `scripted`; `/api/propose` 503 before any provider call. `production-hosted-ai-off` on `main` also passed |
| Authority | Absent: no D1 database; no Worker routes on the zone; `/api/authority` and `/api/authority/health` 404 (`authority.txt`) |
| The live site | Smoke 31 of 32: the clean-load test failed on the known environmental exception (the proxy refuses `static.cloudflareinsights.com`; Chromium's own `/favicon.ico` 404; `prod-404-probe.txt`). A second smoke test, "the default build ships no interface-block code", failed in the first run with `ENOENT` on `apps/composer/out`: it reads the local default build from disk, which I had removed after the artifact check. With the merge's default build put back it passed alone (`prod-specs-block-rerun.txt`); a harness error of mine. Rendering 54 of 54; A6a's default spec 11 of 11 (`prod-specs.txt`) |

L-2 is experimental only and is not in production.

## 4. An automatic review after the merge (post-merge/)

At 09:00:11Z, seven minutes after the merge, GitHub's Copilot reviewer (run 50604274008, started automatically, not
requested) posted a review on #197 with one comment on evidence tooling: `l-2-evidence/tools/mutations-review.py` and
`mutations.py` count a missing Vitest report as a failure, so a runner that never started would print "caught: yes". I
checked every recorded mutation output: none contains the "(no report" entry those tools write in that case, and
every "caught: yes" line names the tests that failed. **No recorded result rests on a missing report.** It is not one
of the accepted reviews; nothing was changed and no reply was posted.

## 5. What the owner is asked to decide

- **Main CI failed on the merge.** The failure is RO-2, at A2UI 0.9.1: the busy words were not sampled; focus held.
  Steps 21 to 24 (local-only and the real agent) did not run on `main`. A rerun, an investigation of RO-2 and formal
  closure each need the owner's authorization.
- **Production serves the merge** (it deploys on push, independently of CI). Its default artifact is unchanged in
  content and L-2 is absent, so nothing reached users; nothing was deployed by hand or activated.
- **Not yet recorded** in the governing records, pending closure: RO-1, RO-2 and RO-3 separately from the six-item
  checkpoint; the deferral of the optional mutation-coverage improvements; the Overview excursions above; the
  automatic review's point about the mutation tools.

## Layout

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity, verified directly |
| `merge/` | The pre-merge checks, production before, and the merge (`ready-response.json`, `merge-response.json`, `merge.txt`) |
| `preserved/` | `final-review-preserved.txt`: the final review in `9ba5de8`, 39 of 39 |
| `ci/` | `main-ci.txt` and the logs, jobs, steps and check-runs of run 50604274911 in `main/`; `ci-history.txt`, `pr-runs-read.txt` and the three pull-request `test` logs in `pr/` |
| `production/` | Deployment and configuration (`cf-postmerge.txt`, `workers-build.txt`, `cf-final.txt`); the served artifact (`prod-mirror-log.txt`, `prod-mirror-sha256.txt`, `prod-served-raw.txt`, `masked-comparison.txt`, `mirror-vs-c5ba85c6.txt`); isolation (`prod-check-default.txt`, `prod-spot-checks.txt`); hosted AI (`prod-hosted-ai.txt`, `prod-hosted-ai-final.txt`); `authority.txt`; the live-site specs (`prod-specs.txt`, `prod-specs-block-rerun.txt`) and `prod-404-probe.txt` |
| `isolation/` | `builds.txt`: the default artifact at the merge and at `main`, the experimental and local-only artifacts at the merge with `check-experimental-deploy`, their comparisons and L-2's sentence in each |
| `post-merge/` | `automatic-review.txt` |
| `tools/` | The read-only scripts used (adapted from A6.3b's closure tools), and the scratch Playwright configuration for the live-site specs. The hosted-AI verifier is the repository's own, run unmodified |
| `SHA256SUMS` | SHA-256 of every other file here, relative to this directory |

Redaction: the Cloudflare account id is replaced with `<account>` wherever it would appear. Secrets in the CI logs are
masked by GitHub (`***`). Scratch paths are this session's working directories. The files mirrored from production
are not committed; their SHA-256 are. Every file is named `.txt`, not `.log`.
