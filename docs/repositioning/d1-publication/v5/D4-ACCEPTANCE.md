# D4, the step's sentence: integration and production verification

**Accepted.** The product owner accepted D4 (#174) in the checkpoint acceptance, on condition that its three
older-version loss paths be documented. They are, in [D4-STEP-DESCRIPTION.md](D4-STEP-DESCRIPTION.md), section 3,
with their evidence. The change itself, its default-artifact impact and its tests are recorded there too.

#174 also carried the preserved targeted review of #173's conditions L1 to L4
([../173-l1-l4-review/](../173-l1-l4-review/), with [its provenance](../173-l1-l4-review/PROVENANCE.md)) and #173's
integration record ([../layer-order/ACCEPTANCE.md](../layer-order/ACCEPTANCE.md)), as the owner allowed.

## 1. Integration

| | |
|---|---|
| Brought up to date | `main` (`bc507da`, #173's merge) merged into the branch as `3ff4749`. The code is unchanged by it: the diff against `main` outside `docs/` has the same patch id (`f7be988a7a3e`) as the reviewed head `4a0f2f1` against its own base, in the same 12 files. Only documentation followed: the preserved review (`d1d274a`), the release note on older versions (`8231357`) and #173's record (`2669438`) |
| Exact-head CI on `2669438` | Run [48072223178](https://github.com/aestheticfunction/dspack-studio/actions/runs/48072223178): `test` and `protocol-p0` succeeded, none flaky; Workers Builds succeeded; `production-hosted-ai-off` is skipped on pull requests by design |
| Merge | `264c435`, 2026-12-08 14:12 UTC, a merge commit pinned to the head `2669438` with `sha`. Its parents are `bc507da` and `2669438`; its tree is `2669438`'s (`f2eba28`) |
| Automated review | None: #174 has no review and no review comment |

## 2. Verification on `main` and in production

**Main CI on the merge commit** (run [48078767800](https://github.com/aestheticfunction/dspack-studio/actions/runs/48078767800)):

| Job | Result |
|---|---|
| `test` | Succeeded, every step, none flaky. Unit tests: composer-core 949, the application 1105, the authority 418 and 3 skipped, the agent 60, among the rest. Type checks. The replay suite, 109 passed and 4 skipped. The default export, "30 files clean of 98 markers". The Composer smoke and product suite, 64 passed, D4's default-build test among them. Agent mode, 82 passed. The experimental suite, 526 passed and 3 skipped, D4's outline test among them. The isolation check, "out-local carries all 4 runner markers; out-experimental carries none". The local demonstration, 56 passed |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production.** This is the normal automatic deployment of the default Composer. Every check was read-only.

| Check | Result |
|---|---|
| Deployment | One new deployment, `fbeb6cff-9961-40e3-9bd7-ec405fc15ce7` (2026-12-08 14:15 UTC), serving version `7c23ea35-6009-464c-be06-727e3281ff70` (number 532) at 100%. The previous, `209e97e1-1d1e-4a99-aa93-239a0a0e8e13` (version `26b20b1e`, number 530), was #173's. Version 531, `9cbab6e4-7ac4-47c2-b47c-d8ccd3b66a87` (13:39 UTC), is the preview upload the existing branch build made for #174's branch; it is not deployed |
| `HOSTED_AI` | `"off"` (plain text) on the active version, and on version 531 |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; `production-hosted-ai-off` succeeded on the merge commit; the smoke's hosted-generation checks passed |
| What production serves | The page, 10 scripts (4 of them loaded on demand, found in the webpack runtime), 3 stylesheets and 6 fonts, compared with a default build of the merged tree ([evidence/d4-production/1-production-served.txt](evidence/d4-production/1-production-served.txt)). 17 are byte-identical, among them D4's chunk `451.7a183b919f63287f.js` (681,682 bytes, the file measured in D4-STEP-DESCRIPTION.md, section 2), the webpack runtime and the three stylesheets. The page chunk loads the same module (46145) under the build-dependent id 39060 rather than 1833, and `main-app` differs only in one build-dependent module id; the page differs only in naming those two files and in two per-build ids (the build id and the render key). This is the build-dependent difference recorded since D1.1b |
| Default artifact | `check-default-artifact` on the merge commit's default build (CI): "30 files clean of 98 markers" |
| Markers in what production serves | The default-artifact check over those 20 files: "20 files clean of 98 markers", the four runner markers among them |
| D4 in production | D4's default-build test, run read-only against the deployed site ([configuration](evidence/d4-production/production-d4.config.ts.txt)): a journey with step sentences is stored in the browser, read back through the default parser, a step's title is edited in the legacy editor and saved, and the sentences survive. 2 passed: the test, run twice ([evidence/d4-production/2-production-d4-legacy-editor.txt](evidence/d4-production/2-production-d4-legacy-editor.txt)). It writes only to the browser's own storage |
| A2UI 0.9.1 | Still the default. Production serves the default build of the merged tree, which renders A2UI 0.9.1 alone, and the smoke's default-build checks passed |
| Isolation | The default and deployable experimental artifacts carry no runner marker; the local-only artifact carries all four and nothing deployed serves it (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with one console error, `net::ERR_TUNNEL_CONNECTION_FAILED` ([evidence/d4-production/3-production-smoke.txt](evidence/d4-production/3-production-smoke.txt)). Loading production in a browser here fails exactly two requests ([evidence/d4-production/4-failed-requests.txt](evidence/d4-production/4-failed-requests.txt), [the script](evidence/d4-production/failed-requests.cjs)): the Cloudflare Web Analytics beacon (`static.cloudflareinsights.com`), which this session's egress proxy refuses, and the default build's probe of a local agent at `localhost:8787`, which the test expects. The beacon is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. No authority Durable Object namespace (the one namespace is `af-site`'s). No Workers route, and no custom domain for one: `composer.aesthetic-function.com` is the Composer Worker's, as before. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare. The experimental build was not activated.

**The release note now applies in production.** Production served `bc507da` until 14:15 UTC; any tab still open on
that build is an older browser build in the sense of path 1 of the release note (D4-STEP-DESCRIPTION.md, section 3)
until it reloads.

## 3. What comes next

F1 (the canvas's containment at a phone's width) follows, then the dialog and button rendering correction, each as
its own production pull request stopping for targeted acceptance. V5's remediation waits for those dependencies.
