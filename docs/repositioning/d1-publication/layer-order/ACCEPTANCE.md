# The stylesheet's layer order: acceptance, integration and production verification

**Accepted.** The product owner accepted the targeted independent review of #173's conditions L1 to L4 at
`c610fff9813a4a6442472a1b8c9981f80aa2c948` (CI run
[48051822375](https://github.com/aestheticfunction/dspack-studio/actions/runs/48051822375)): L1 to L4 are closed and no
merge blocker remains. The review is preserved unedited in [../173-l1-l4-review/](../173-l1-l4-review/), with
[its provenance](../173-l1-l4-review/PROVENANCE.md). As the owner allowed, it is carried by the next integration (#174)
rather than by another push to #173's accepted head.

The correction itself, its six guards and L1 to L4 are recorded in [LAYER-ORDER.md](LAYER-ORDER.md). The checkpoint
review that set L1 to L4 is in [../v5-review/](../v5-review/).

## 1. The owner's decisions

| Decision | |
|---|---|
| #173 | **Accepted** at `c610fff`. Merged at that head by merge commit, then verified on `main` and in production (sections 2 and 3) |
| The review's three refinements | **Nonblocking maintenance** (section 4). No CI cycle is started for them alone |
| The checkpoint review's F1 screens | The review's correction is kept: the pair `main-390-delete-project.jpg` and `173-390-delete-project.jpg` is byte-identical and shows the top of the page, so it does not picture the overflow. The measurements stand. F1's own pull request captures before-and-after evidence that shows the overflow |
| Next | #174 is brought up to date with `main`, its three older-version loss paths documented, and merged by merge commit after exact-head CI. Then F1 and the dialog correction as separate production pull requests, each stopping for targeted acceptance. V5 remediation waits for those dependencies |

## 2. Integration

| | |
|---|---|
| Merged head | `c610fff`, the accepted head, pinned with `sha` on the merge call |
| Exact-head CI on `c610fff` | Run [48051822375](https://github.com/aestheticfunction/dspack-studio/actions/runs/48051822375): `test` and `protocol-p0` succeeded, the smoke configuration 63 passed (the 13 layer-order tests among them) and the experimental one 525 passed and 3 skipped, none flaky; Workers Builds succeeded; `production-hosted-ai-off` is skipped on pull requests by design |
| Merge | `bc507da`, 2026-12-08 13:09 UTC, a merge commit. Its parents are `90bb018` (#172's merge, then `main`) and `c610fff`; its tree is `c610fff`'s (`c1d3bbb`) |
| Automated review | Copilot's review of `c610fff`, submitted after the merge (13:18 UTC), makes seven comments, all on test code or evidence scripts. Each is checked in section 5. None touches what production serves |

## 3. Verification on `main` and in production

**Main CI on the merge commit** (run [48067176422](https://github.com/aestheticfunction/dspack-studio/actions/runs/48067176422)):

| Job | Result |
|---|---|
| `test` | Succeeded, every step, none flaky. Unit tests (composer-core 939, the application 1094, the authority 418 and 3 skipped, the agent 59, among the rest) and type checks; the replay suite, 109 passed and 4 skipped; the default export ("30 files clean of 98 markers"); the Composer smoke and product suite, 63 passed, the 13 layer-order tests among them; agent mode, 82 passed; the experimental suite, 525 passed and 3 skipped, the workspace's layer-order tests among them; the isolation check ("out-local carries all 4 runner markers; out-experimental carries none"); the local demonstration, 56 passed |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production.** This is the normal automatic deployment of the default Composer, the only deployment this
authorization covers. Every check was read-only.

| Check | Result |
|---|---|
| Deployment | One new deployment, `209e97e1-1d1e-4a99-aa93-239a0a0e8e13` (2026-12-08 13:12 UTC), serving version `26b20b1e-17ae-4405-95d8-6dcfd392124c` (number 530) at 100%. The previous, `5338b025-14ce-4fb0-b1c2-a7fc0c598cac` (2026-12-07 22:49 UTC, version `d09b1056-241b-4145-be33-f5212263a428`), was #172's |
| `HOSTED_AI` | `"off"` (plain text) on the active version. Version 529, `79c0bb83-2de8-442b-9faf-93ea3450658e`, the preview upload the existing branch build made for the review branch (12:28 UTC), is not deployed, and `HOSTED_AI` is `"off"` there too |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; `production-hosted-ai-off` succeeded on the merge commit; the smoke's hosted-generation checks passed |
| What production serves | The page, 10 scripts (4 of them loaded on demand, found in the webpack runtime), 3 stylesheets and 6 fonts, compared with a default build of the merged tree ([evidence/18-production-served.txt](evidence/18-production-served.txt)). 17 are byte-identical: the corrected stylesheet `343127325d7dd169.css`, the other two stylesheets, the webpack runtime and the four on-demand scripts among them. The page chunk loads the same module (46145) under the id 39060 rather than 68028, and `main-app` differs only in one build-dependent module id (48682 rather than 14982); the page names those two files and otherwise differs only in the build id and the render key. This is the build-dependent difference recorded since D1.1b |
| Default artifact | `check-default-artifact` on a default build of the merged tree: "30 files clean of 98 markers" |
| Markers in what production serves | The default-artifact check, run over those 20 files: "20 files clean of 98 markers", the four runner markers among them |
| The correction in production | The default build's layer-order spec, run read-only against the deployed site (configuration in [evidence/production-layer-order.config.ts.txt](evidence/production-layer-order.config.ts.txt)). First run 12 passed, 1 failed: the page-change check stopped the Projects comparison because the availability line (`p#availability-hub`) arrived during it, once `/api/models` answered over the network ([evidence/19-production-layer-order-first-run.txt](evidence/19-production-layer-order-first-run.txt)). That is the check working: a loud failure, not a wrong result. With a temporary copy of the spec that waits for that line ([the diff](evidence/20-production-layer-order-wait.diff)), 26 of 26 passed, every test twice: the five corrected layers, shadcn/ui's computed style, shadcn/ui's canvas the only change, nothing on Projects or an Astryx surface, the fallback path, and the eight controls ([evidence/20-production-layer-order-with-wait.txt](evidence/20-production-layer-order-with-wait.txt)). The wait goes into the repository's spec as maintenance (section 4, M4) |
| A2UI 0.9.1 | Still the default. Production serves the default build of the merged tree, which renders A2UI 0.9.1 alone, and the smoke's default-build checks passed |
| Isolation | The default and deployable experimental artifacts carry no runner marker; the local-only artifact carries all four and nothing deployed serves it (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with one console error, `net::ERR_TUNNEL_CONNECTION_FAILED` ([evidence/21-production-smoke.txt](evidence/21-production-smoke.txt)). Loading production in a browser here fails exactly two requests ([evidence/failed-requests.cjs](evidence/failed-requests.cjs)): the Cloudflare Web Analytics beacon (`static.cloudflareinsights.com`), which this session's egress proxy refuses, and the default build's probe of a local agent at `localhost:8787`, which the test expects. The beacon is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. No authority Durable Object namespace (the one namespace is `af-site`'s). No Workers route, and no custom domain for one: `composer.aesthetic-function.com` is the Composer Worker's, as before. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare. The experimental build was not activated.

## 4. Nonblocking maintenance

None of these is a condition, none changes what production serves, and no CI cycle is started for them alone. They
are test-only and go with the next change that touches these specs or the helper.

| | From | What |
|---|---|---|
| M1 | The targeted review, section 5.1 | **A removal control.** One test that removes an element every frame and expects "page changed … removed" |
| M2 | The targeted review, section 5.2 | **No retries for the controls.** The smoke configuration retries once in CI, so a control that failed intermittently would pass on its second attempt. Pin the eight controls to no retries |
| M3 | The targeted review, section 5.3 | **Build's first visit waits for every starting-point picture,** not only the first. It also answers Copilot's comment C3 (section 5) |
| M4 | This verification (section 3) | **The default spec waits for the availability line** before the Projects comparison, as in [the diff](evidence/20-production-layer-order-wait.diff). The line arrives when `/api/models` answers; locally that is immediate, against the deployed site it is not |
| M5 | Copilot, C1 | `evidence/mutate.py` refuses to run when the scratch baseline differs from the checkout's helper, and restores the checkout's own bytes |
| M6 | Copilot, C2 and C4 | The gallery comparison waits for drawn content in every shown thumbnail, and `previewReference` waits for the drawn surface, not only its frame |
| M7 | Copilot, C5 | The position exception (`POSITION_ONLY` in `followsCanvas`) applies only to elements placed after a canvas, such as the route announcer, rather than to any element whose only change is `top` or `bottom` |
| M8 | Copilot, C6 | The page-change check compares membership at each of the three reads, with a control that adds and removes an element during the emulated read only |
| M9 | Copilot, C7 | The two apps/web tests and `evidence/web-probe.cjs` add `* {}` to the sheets they insert, as the Composer helper does (L1) |

## 5. Copilot's seven comments on #173

All seven are on test code or evidence scripts; production does not serve them. Each was checked by reading the code
at the merged head. None is a false pass of a correction that is wrong: the ones that are real make a test weaker or
let it fail loudly in a way it should not.

| | Comment | Checked |
|---|---|---|
| C1 | `evidence/mutate.py` restores the scratch copy, not the checkout's file | **Confirmed.** The `finally` writes `v5r/helper-after.ts`, so a checkout whose helper differs from that copy loses its version, even if the first mutation's assertion fails. It is an evidence script, run by hand on a scratch copy as documented. M5 |
| C2 | The gallery comparison starts when no thumbnail is `loading`, which is not when they are drawn | **Confirmed by reading.** `gallery-view.tsx` sets `shown` as it mounts `ProtocolCanvas`, which draws its messages afterwards. A thumbnail that draws during the comparison makes the page-change check fail loudly; one that has not drawn is compared empty. It passed every run recorded. M6 |
| C3 | Build's first visit waits for the first starting-point picture only | **Confirmed.** The same as the targeted review's refinement 3. M3 |
| C4 | `previewReference` waits for the Preview frame, not the drawn surface | **Confirmed by reading.** The computed-style test then waits for a field inside the canvas; the two comparisons do not. A surface drawing during the read fails the page-change check loudly. The shadcn/ui comparison expects changes on the canvas, so an undrawn surface fails it; the Astryx comparison expects none, so an undrawn surface would pass it without checking the surface. It passed every run recorded. M6 |
| C5 | The position exception accepts any change that is only `top` or `bottom`, anywhere | **Confirmed.** `followsCanvas` accepts it whatever the element and scope. The chrome is unlayered, so the layer order cannot restyle it, but an Astryx element's `top` changed by the order would pass the no-change checks. M7 |
| C6 | Membership is checked once, after restoration | **Confirmed.** An element added and removed within the emulated read is not seen as a page change; the layout shift it causes would be counted as a cascade change, which fails the no-change checks loudly. M8 |
| C7 | The apps/web tests insert a sheet without `* {}` | **Confirmed, with a limit.** The two tests insert `@layer …;` alone. On apps/web the insertion does restyle today: its negative control, through the same insertion on the same page, changes the button's padding and border to 0 (3 of 3 passed, [evidence/9-web-layer-order-spec.txt](evidence/9-web-layer-order-spec.txt)). The targeted review found that a bare `@layer` sheet does not restyle a page without an `@property` rule (its probe P6), and apps/web's Tailwind sheets declare 48 of them (in a local export). Adding `* {}` removes the dependence. M9 |
