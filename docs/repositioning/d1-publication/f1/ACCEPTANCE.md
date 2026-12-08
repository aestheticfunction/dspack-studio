# F1: acceptance, integration and production verification

F1 (#177) was accepted by the product owner on the independent targeted review
([../177-178-review/REVIEW.md](../177-178-review/REVIEW.md), section 2), merged at its accepted head and verified on
`main` and in production. This record carries the owner's decisions, the merge, the verification and what is left
for maintenance. The record of the correction itself is [F1.md](F1.md).

## 1. The owner's decisions

| Decision | |
|---|---|
| #177 | **Accepted** at `eb643d3`, without conditions. Merged first, at that head, by merge commit, then verified on `main` and in production (sections 2 and 3) |
| The review's five refinements | **Nonblocking maintenance** (section 4). No implementation or CI cycle is started for them alone |
| Order | #177, then #178 (the dialog and button rendering correction), as the review recommends. #178 is brought up to date with `main`, keeps both new browser specs in the smoke configuration, and carries the review's preservation and this record |
| The exhibit | Not deployed separately. F1 does not touch `apps/web` |

## 2. Integration

| | |
|---|---|
| Merged head | `eb643d3bbe19134938f5561ebe7eee72af8b73b6`, the accepted head, pinned with `sha` on the merge call |
| Exact-head CI on `eb643d3` | Run [48089522557](https://github.com/aestheticfunction/dspack-studio/actions/runs/48089522557): `test` and `protocol-p0` succeeded, none flaky. Playwright: replay 109 passed and 4 skipped; the smoke configuration 74 passed (F1's 10 among them); agent mode 82; the experimental suite 526 passed and 3 skipped; the local demonstration 56. `shadcn-renderers` unit tests 32. Workers Builds succeeded; `production-hosted-ai-off` is skipped on pull requests by design |
| Merge | `9343c876523e914985cf6fbea4e5fa4f3cd5366a`, 2026-12-08 18:19 UTC, a merge commit. Its parents are `264c435` (then `main`) and `eb643d3`; its tree is `eb643d3`'s (`270b5f0`) |
| Automated review | None on #177 |

## 3. Verification on `main` and in production

**Main CI on the merge commit** (run [48128793648](https://github.com/aestheticfunction/dspack-studio/actions/runs/48128793648)):

| Job | Result |
|---|---|
| `test` | Succeeded, every step, none flaky. Unit tests (composer-core 949, the application 1105, the authority 418 and 3 skipped, block-bench 292, the agent 60, `shadcn-renderers` 32, among the rest) and type checks; the replay suite, 109 passed and 4 skipped; the default export ("30 files clean of 98 markers"); the Composer smoke and product suite, 74 passed, F1's 10 among them; agent mode, 82 passed; the experimental suite, 526 passed and 3 skipped; the isolation check ("out-local carries all 4 runner markers; out-experimental carries none"); the local demonstration, 56 passed |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production.** This is the normal automatic deployment of the default Composer. Every check was read-only.

| Check | Result |
|---|---|
| Deployment | One new deployment, `00f62f22-a4bc-4a0a-b1f5-e32d66afc927` (2026-12-08 18:21 UTC), serving version `406de197-d3cf-4a92-90eb-825542f70ecb` at 100%. The previous, `fbeb6cff-9961-40e3-9bd7-ec405fc15ce7` (2026-12-08 14:15 UTC, version `7c23ea35-6009-464c-be06-727e3281ff70`), was #174's. The versions uploaded between them (15:08, 15:53 and 17:40 UTC) are preview uploads of review branches and were never deployed |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; the smoke's hosted-generation checks passed |
| What production serves | The page's 15 references and the 4 scripts loaded on demand, compared with a default build of the merge commit ([evidence/9-production-served.txt](evidence/9-production-served.txt)). 17 are byte-identical, F1's application chunk among them (`201.d3cb88b3b16f7e5d.js`, 682,850 bytes, the size F1.md section 7 gives) with the three stylesheets, the webpack runtime and the six fonts. `main-app` differs only in one build-dependent module id. The page chunk loads the same module (46145) under the id 39060 rather than 68028. This is the build-dependent difference recorded since D1.1b |
| Default artifact | `check-default-artifact` on a default build of the merge commit: "30 files clean of 98 markers" |
| Markers in what production serves | Every script production serves, entry and on demand, scanned for the experimental markers: none |
| The correction in production | F1's own spec, `composer-canvas-containment.spec.ts`, run read-only against the deployed site (configuration in [evidence/production-containment.config.ts.txt](evidence/production-containment.config.ts.txt)): 10 of 10 passed ([evidence/10-production-containment.txt](evidence/10-production-containment.txt)). At 390 px the three wide shadcn/ui surfaces, the delete-project confirmation among them, scroll inside their canvas and the page does not scroll sideways; the frame is reachable by keyboard and named; Build's result canvas does the same; fitting frames are unchanged at 1440 and 390 px on both design systems; the frame follows the window |
| A2UI 0.9.1 | Still the default. Production serves the default build of the merge commit, and the smoke's default-build checks passed |
| Isolation | The default and deployable experimental artifacts carry no runner marker; the local-only artifact carries all four and nothing deployed serves it (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with one console error, `net::ERR_TUNNEL_CONNECTION_FAILED` ([evidence/11-production-smoke.txt](evidence/11-production-smoke.txt)). Loading production in a browser here fails exactly two requests ([../layer-order/evidence/failed-requests.cjs](../layer-order/evidence/failed-requests.cjs)): the Cloudflare Web Analytics beacon (`static.cloudflareinsights.com`), which this session's egress proxy refuses, and the default build's probe of a local agent at `localhost:8787`, which the test expects. The beacon is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. No authority Durable Object namespace (the one namespace is `af-site`'s). No Workers route, and no custom domain for one: `composer.aesthetic-function.com` is the Composer Worker's, as before. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare. The experimental build was not activated, and the exhibit was not deployed.

## 4. Nonblocking maintenance

None of these is a condition, none changes what production serves, and no CI cycle is started for them alone. They
go with the next change that touches the frame, its spec or F1.md.

| | From | What |
|---|---|---|
| M1 | The review, section 2.6, refinement 1 | **One spec case per observer.** Content that widens a nested element with no resize, and a resize with no content change, each failing when its observer is removed. Today neither the MutationObserver nor the ResizeObserver can be removed without a test noticing only because every case changes both |
| M2 | Refinement 2 | **Pin the ring margin.** The reveal case asserts that the focused control's ring, not only the control, is inside the frame, so the 4 px margin is pinned |
| M3 | Refinement 3 | **The comment in `canvas-frame.tsx`** says what the code does: the frame is a tab stop whenever it overflows |
| M4 | Refinement 4 | **F1.md** says that a control as wide as the frame or wider shows its start and keeps its end clipped; the arrows reach the rest. The review measured 1 px on three controls of the delete-project surface and 66 px on every control of the expense form at 390 px |
| M5 | Refinement 5 | **Focus when a focused frame stops overflowing.** Decide whether focus moves to the frame's first control. Today focus falls to the document body, and the next Tab lands on the frame's first control ([../177-178-review/evidence/f05-focus-on-fit.txt](../177-178-review/evidence/f05-focus-on-fit.txt)). Low value. Focus on a control inside a frame that stops overflowing, as when the dialog is dismissed, stays where it is |
