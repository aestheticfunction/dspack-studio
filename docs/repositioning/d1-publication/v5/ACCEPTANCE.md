# V5: acceptance, integration and production verification

The product owner accepted V5 on the final independent review
([../v5-final-review/REVIEW.md](../v5-final-review/REVIEW.md)), without conditions, and authorized #175's integration.
#175 was merged at the accepted head and verified on `main` and in production. This record carries the owner's
decisions, the merge, the verification and what moves to V6.0. The record of V5 itself is [V5.md](V5.md), and its
specification is [V5.0.md](V5.0.md).

## 1. The owner's decisions

| Decision | |
|---|---|
| V5 | **Accepted without conditions** on the final independent review (`f2a778a`, on `claude/af-composer-d1-critique-kt764z`). V1 to V4 are closed; no merge blocker remained |
| Accepted targets | #175 at `adca753de0c9f197a568829b78be27eb6926a6e6`, base `e2ef6c780fb163e3cb423c98b0ddb2956eb6f432`, CI run 48170342875 |
| Merge | A merge commit, at the accepted head, without changing it |
| The final review | Preserved under [../v5-final-review/](../v5-final-review/), with its evidence, screens and [provenance](../v5-final-review/PROVENANCE.md), in the next documentation commit rather than on the accepted head |
| Further review | None needed unless integration introduced a material implementation change. It did not: the merge commit's tree is the accepted head's |
| The experimental workspace | Not activated publicly |
| The seven refinements | Carried into V6.0 ([../v6/V6.0.md](../v6/V6.0.md), section 11). The budget's ratios are a watch item over the next ten relevant merges, from runs that happen anyway |

## 2. Integration

| | |
|---|---|
| Merged head | `adca753`, pinned with `sha` on the merge call |
| Merge | `f0d1754d9e1e4832bc5d0033d7c3818958f68929`, 2026-12-09 01:45 UTC, a merge commit. Its parents are `e2ef6c7` (then `main`, #178's merge) and `adca753`. Its tree, `6bfb7b1`, **is `adca753`'s**: `main` had not moved since the accepted base, so nothing was integrated beyond the accepted head |
| Exact-head CI on `adca753` | Run 48170342875, recorded in [V5.md](V5.md), section 5 |

## 3. Verification on `main` and in production

**Main CI on the merge commit** (run [48207487541](https://github.com/aestheticfunction/dspack-studio/actions/runs/48207487541); excerpt in [evidence/20-main-ci.txt](evidence/20-main-ci.txt)):

| Job | Result |
|---|---|
| `test` | Succeeded, none flaky. Unit tests in every package. The replay suite 109 passed and 4 skipped; the smoke configuration (the default build) 81 of 81; agent mode 82; the experimental suite 587 passed and 3 skipped; the local demonstration 56. The same counts as the accepted head's run |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |
| The V5 budget | Thumbnails mounted 6 and 12 (twelve steps), 6 and 20 (twenty), exactly as calibrated. Ratios: strip **1.01**, Overview **1.37**, both inside the calibrated ranges (0.87 to 1.23, 1.24 to 1.53). This is merge 1 of the ten-merge watch ([../v6/V6.0.md](../v6/V6.0.md), section 16) |

**Production.** This is the normal automatic deployment of the default Composer. Every check was read-only; nothing
was changed in Cloudflare.

| Check | Result |
|---|---|
| Deployment | One new deployment, `fa115c8f-6a9b-444f-a1b5-2c684513617b` (2026-12-09 01:47 UTC), serving version `61905997-623d-4bc4-b2c6-19d9c2c69d06` at 100%. The previous, `6fd95b80`, was #178's. The three versions uploaded between them (20:55, 21:56 and 00:47 UTC) were never deployed: no deployment names them ([evidence/24-production-cloudflare.txt](evidence/24-production-cloudflare.txt)) |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; the smoke's hosted-generation checks passed |
| What production serves | The page and every file it loads, entry and on demand, fetched from production and compared with a default build of the merge commit's tree ([evidence/21-production-served.txt](evidence/21-production-served.txt)). 17 of 20 files are byte-identical, among them the renderer chunk, the three stylesheets, the webpack runtime and the six fonts. The page differs by its build id, one build-dependent segment key and two chunk names. Those two chunks are the same size as the local ones. The page chunk loads the same module (46145) under a different entry id, and `main-app` differs in one module id. This is the build-dependent difference recorded since D1.1b |
| Default artifact | `check-default-artifact` on a default build of the merge commit's tree: "30 files clean of 98 markers"; over the files production serves: "20 files clean of 98 markers" |
| Isolation | CI's isolation step on the merge commit passed: the default and deployable experimental artifacts carry no runner marker, and the local-only artifact carries the connected workspace and is never deployed |
| Existing production corrections | F1's containment and #178's dialog and button rendering specs, run read-only against the deployed site: 17 of 17 passed ([evidence/22-production-corrections.txt](evidence/22-production-corrections.txt)) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with one console error, `net::ERR_TUNNEL_CONNECTION_FAILED` ([evidence/23-production-smoke.txt](evidence/23-production-smoke.txt)). The only failed requests are the Cloudflare Web Analytics beacon, which this session's egress proxy refuses, and the default build's probe of a local agent at `localhost:8787`, which the test expects. The beacon is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3), as at F1 and #178. Nothing was widened to hide it |
| A2UI 0.9.1 | Still the default |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. No authority Durable Object namespace (the one namespace is `af-site`'s). No Workers route. `composer.aesthetic-function.com` is the Composer Worker's custom domain, as before. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

The experimental build was not activated, and no authority was deployed.

## 4. What moves to V6.0

| Item | Where |
|---|---|
| The final review's seven refinements | V6.0, section 11 (R1 to R7) |
| V5's known limitations (V5.md, section 10) | Build still headed "Create": V6.0, section 3. Thumbnails cropping a dialog's actions: section 8. Tabs' wireframe: section 8 (R5). Same-named journeys in Used in, the local agent's notices naming ids, the remounted tour card and the "Preview only, not run" wording: section 11 (L1 to L4). Screen readers: L5; B5 stays required before any default-build activation. The invitation dialog at 320 px: measured again by criterion 12. A filled button's focus indicator: F2. Escape's precedence in Walk through and the budget's single machine class: unchanged and still stated |
| The V5 checkpoint review's N1 to N8 | V6.0, section 11 |
| The ten-merge budget watch | V6.0, section 16, from runs that happen anyway |
