# A6.2: main CI failed after the merge; evidence preserved, closure not performed

**This folder is not a closure record.** A6.2 is merged but **not formally closed**. The owner's closure brief says: "If a
main CI failure occurs, preserve the logs and available artifacts and stop before formal closure. Do not repeatedly
rerun CI or modify code, tests or thresholds to obtain a favorable result." Main CI failed, so this folder preserves
the evidence and the work stops here.

Not done:
- A6.2.md, ROADMAP.md, ACCEPTANCE.md, A6-DECISIONS.md, PORTABILITY.md and SAVE-AND-RESTORE.md are not updated.
- No `a6-2-evidence/closure/` folder exists.
- CI was not rerun.
- No code, test, threshold or workflow was changed.

Written 2026-12-16 about 18:05Z.

## 1. The merge (merge/)

PR #194 was merged at the exact accepted head:

| Item | Value |
|---|---|
| Merge commit | `fbe5a5ec873183c512ba8c423c8b03e8059b4cda`, at 2026-12-16T17:46:02Z |
| Merge call | pinned with `sha=8f482f5768d280eb46682e8b16e1941ff4535650` |
| Parents | `b0815a4af501150509f36ed8f4028bd027f08ea9` (the expected base) and `8f482f5768d280eb46682e8b16e1941ff4535650` (the accepted head) |
| Tree | `7040217882d4d7d0b74e37d92fdaa66f8f116a23`, equal to the accepted head's |
| `git diff 8f482f5 fbe5a5e` | empty, so no unreviewed change entered main |

The pre-merge checks are in `premerge.txt`, `identities-premerge.txt` and `preserved-premerge.txt`; all passed:
- the final review's verdict, and its 32 files with 31/31 checksums;
- the original review, identical to `adf2b09`;
- both architecture records unchanged, and every earlier review unchanged;
- no code or test change after `d5ef1ed`;
- PR state `clean` with no review threads;
- both correction CI runs on attempt 1;
- production serving 095857fd before the merge.

## 2. Main CI: run 49863271135, attempt 1 (ci/)

The run was a push on `main` at `fbe5a5e`, from 17:46:06Z to 17:56:05Z. Conclusion: **failure**.

| Job | Result |
|---|---|
| `test` | **failure** at step 9, "Unit tests". Steps 10–24 (typecheck, static export, S3 interop, every browser suite, the isolation checks) were **skipped** by the failure. They did not run on main. |
| `protocol-p0` | success: "baseline unchanged"; S3 validators MCP 146 (n/a 1, controls 5), A2UI 166 (controls 10), AG-UI 128 (controls 5) |
| `production-hosted-ai-off` | success: ran on `main`, 20 rounds spanning the deployment; `/api/models` `["scripted"]`; `/api/propose` 503 before any provider call |
| Workers Builds: dspack-studio-composer | success: build ccf46431-fb64-4c14-8485-07fb89fa1129, version 8135182a-e55d-46ad-8595-d2a7e9a7d09c |

The run produced no artifacts. The "Upload Playwright report on failure" step ran, but no browser suite had run.

**The failure.**
- Package: `packages/block-bench`.
- Test: `live/dry-run.test.ts > dry run > runs on the approved sidecars with no allowance, and refuses a draft sidecar or block unless allowed, marking that run provisional`.
- Error: "Test timed out in 5000ms" (vitest's default timeout), at `live/dry-run.test.ts:41:3`.
- Totals: block-bench 1 failed, 304 passed (305); 1 of 20 files failed.

**Unit results in the same step** (`pnpm -r test`):

| Package | Tests |
|---|---|
| composer-core | 1,104 passed |
| Composer | 1,883 passed (A6.2's eight files: 272 = 44 + 43 + 89 + 29 + 39 + 11 + 8 + 9) |
| authority | 421 passed, 3 skipped |
| agent | 66 |
| shadcn-renderers | 107 |
| shadcn-form-renderers | 37 |
| composer-runner | 35 |
| replay | 25 |
| a2ui-ingest | 24 |
| worker-runtime | 19 |
| wireframe-renderers | 11 |
| agui-bridge | 10 |
| web | 6 |
| scenarios | 5 |
| a2ui-versions | 2 |
| contracts | 2 |

Nothing else failed. Because the job stopped there, main has no typecheck, prepared-gates, interop, browser-suite,
default-artifact, isolation or performance results for `fbe5a5e`. The owner's expected list for those is unmet. The
accepted head `8f482f5` (run 49823270219) and `d5ef1ed` (run 49813653026) passed all of them on their first attempts.

**What is known about the failure.** These are observations, not a conclusion:
- The merge changes nothing under `packages/`, `apps/authority` or `apps/composer-runner` (`git diff b0815a4 fbe5a5e`
  is empty there). Nothing block-bench imports or reads was changed by A6.2.
- The same test, at the same block-bench source, in this PR's earlier CI runs:

  | Run | Head | Test time | File time (14 tests) |
  |---|---|---|---|
  | 49763870881 | 22996f4 | 3,533 ms | 98,780 ms |
  | 49813653026 | d5ef1ed | 2,336 ms | 59,076 ms |
  | 49823270219 | 8f482f5 | 2,769 ms | 93,082 ms |
  | 49863271135 | fbe5a5e (main) | over 5,000 ms (timed out at 5,450 ms) | 102.81 s for the package |

- Run here at `fbe5a5e`'s `packages/` (identical to `HEAD`'s), alone, three times: it passed each time in 768, 674
  and 681 ms, with the file taking 29.6, 28.2 and 28.4 s.
- In CI, `pnpm -r test` runs block-bench in parallel with the authority and Composer suites. The test's limit is
  vitest's default 5,000 ms, and its earlier CI times were already within roughly half that limit.
- The 45 failed runs catalogued by the A6.1 corrections review
  (`a6-1-corrections-review/ci/earlier-failed-runs-signatures.txt`) do not include this signature. Main's 24 earlier ci
  runs listed by the API all ended in success, one of them on a second attempt (47829990472, the composer-v40 C2
  race).

The timing points to contention on the CI runner, not a defect the merge introduced, but that is an inference. Whether
to rerun the job once, accept the failure as an environmental flake, or authorize something else is the owner's
decision. Nothing here makes it. The `test` job's untested steps (typecheck through the real-local-agent suite)
remain unverified on `main` until a decision is made.

## 3. Production, read-only (production/)

The existing integration deployed the merge; nothing was deployed or changed by hand.
- **Deployment** ca948f8a-982a-4a63-acbd-d7f621a86a83, at 17:48:33Z, serves version 8135182a at 100%.
- **Configuration** (`merge/cf-postmerge.txt`), identical to 095857fd's:
  - bindings AI, ASSETS, BETA_OPERATOR_LOG "off", HOSTED_AI "off" and PROPOSE_RATE_LIMIT;
  - compatibility date 2026-08-08, with nodejs_compat;
  - handler fetch.
- **Preview uploads**, including b3c56069 from the final review branch, were never deployed.

This production reading was made while the closure decision was pending. It is recorded for completeness and does not
make up for the missing main CI results.

**The default artifact** (`masked-comparison.txt`, `prod-served-raw.txt`, `prod-mirror-sha256.txt`):
- The merged tree's default build against main's `b0815a4` build, made here in the same directory: the same 30 paths,
  27 files byte-identical. The three pages are equal once the build id and the per-build render key are normalised.
- 24 of the local build's 30 files are served byte for byte. Both build manifests are among them, under production's
  build id `WD97JPW9ciCL4l0vM7D3Z`.
- The three pages are equal to the local build once these are masked:
  - the build id;
  - the render key;
  - the entry-chunk names;
  - Cloudflare's edge analytics beacon, with the newline the edge adds before `</body>`.
- The three local names production does not serve are the entry chunks (page, main-app, layout).
- Production's entry chunks `page-267d1ce63e7dcce8.js` and `main-app-392e6a9158150230.js` are the names recorded at
  A6.1's closure, and A6a's before it. Diffed against the local chunks, they differ only in webpack's numeric module ids
  (39060/68333 and 48682/82862), which depend on the build environment.

**Isolation in production's served files.** All 29 served files were mirrored (`prod-mirror-sha256.txt`).
- `check-default-artifact`, unmodified, over those files: "29 files clean of 123 markers". The files were swapped into
  `apps/composer/out` for the run and the local build was moved back.
- `scan-new-markers.mjs`: its positive control found markers in five of the six modules. `history.ts` has no
  distinctive literal; the isolation unit test covers it. The scan found 0 of production's 29 files carrying a new
  marker. **No A6.2 portability module is shipped.**
- Explicit spot checks found 0 files for each of: `composer.experimental.workspace.`, "Try it as an agent would",
  `composer-runner`, `local-runner`, `approvedToStore` and `/api/authority`. So the experimental workspace, A5's
  simulation and the local runner are absent.

**Hosted AI** (`prod-hosted-ai.txt`, the unmodified `verify-hosted-ai-off.mjs`):
- the active version, 8135182a at 100%, has HOSTED_AI "off";
- the latest upload is the active version;
- `/api/models` returns `["scripted"]`;
- `/api/propose` returns 503 "unavailable", refused before any provider call.

**Authority** (`authority.txt`):
- no D1 database;
- the only Durable Object namespace is af-site's;
- no Worker routes on the zone;
- `composer.aesthetic-function.com` belongs to dspack-studio-composer;
- `/api/authority` and `/api/authority/health` return 404.

**Production specs against the live site** (`prod-specs.log`). The arrangement was A6.1's closure arrangement: a
scratch config, not committed; Chromium; 2 workers; retries 1; 90 s; `--trace off`; 97 tests. The run went from 17:55:24Z
to 17:57:45Z: 96 passed, 1 failed, 0 flaky.
- **smoke:** 31 of 32. The clean-load test failed in both attempts, on two console entries:
  - `net::ERR_TUNNEL_CONNECTION_FAILED`: this session's proxy refuses `static.cloudflareinsights.com` (20 rejections
    reported). This is the known environmental exception.
  - "the server responded with a status of 404 ()". `prod-404-probe.txt` shows it is Chromium's own request for
    `/favicon.ico`, which this site has never served: neither main's build nor the merged build has a favicon. The
    browser logs it on some first loads, not others. Earlier closures recorded it (`v6/ACCEPTANCE.md`, lines 826 and
    873); A6.1's run did not happen to log it.
- **production** (the rendering specs) and **a6a** (A6a's default-build spec) passed in full: 54 + 11 tests.

A6.2's pure functions were **not** exercised through production. They are not in the default artifact. Both exposed
exporters are unchanged, and the interface produces no project file with compositions.

## 4. Other commits on the branch

- **4c836dd3b72b2b70cc1e2585142b5207d31d7c28** preserves the final independent review (`85399eb`), unedited, in
  `a6-2-corrections-review/`: 32 files, tree 1ac03737358890d807bef016da4e708068d1d070, 31/31 checksums. Section 7 of the
  owner's brief authorized it after the merge, without the closure condition.
- This folder's commit is documentation-only, on top of it. Neither is on `main`.

## 5. Tools (tools/)

Read-only scripts written for this check, kept so the readings can be repeated. They issue GET requests only.

| Script | Purpose |
|---|---|
| `prod_served.py` | fetch production's files by name |
| `mirror.py` | mirror the served files |
| `masked.py` | the masked comparison |
| `probe-404.cjs` | identify the 404 |
| `cf.sh` | the Cloudflare snapshot |
| `ci-extract.sh` | the CI logs |

`workers-build.txt` has the account id in its dashboard links replaced with `<account>`.
