# V4.1 and C5: acceptance, A1 and B1, integration and production verification

**Accepted with conditions.** The product owner accepted the independent checkpoint review of V4.1 (pull request #171),
C5a and C5b (pull request #172) and the V5 exploration, with conditions. The review is preserved unedited, with its 58
screenshots, its measurements and its scripts, in [../v41-c5-review/](../v41-c5-review/), in its own commit, with
[its provenance](../v41-c5-review/PROVENANCE.md).

## 1. The owner's decisions

| Decision | |
|---|---|
| V4.1 and C5 | **Accepted with conditions.** A1 is corrected before #171 merges and B1 before #172 merges |
| A1 | V4.1's record says where the Build-to-Compositions sentence really is: at the top of Build's working view, under its heading and above the request box, not "under Build's results" (section 3) |
| B1 | C5's record names the stylesheet's real layers and the corrected statement, which is subject to the correction's own record. It also says that the bound Select's behaviour is preserved architecturally and by unit tests, but is not reachable through Composer's supported composition input model. Recorded in C5's record on #172 |
| Integration | #171 first, then #172 retargeted to `main`, its scope verified and its exact head green before it merges. After each: main CI, the existing automatic deployment, default-artifact isolation, hosted AI remaining off and the authority's absence |
| Carried forward | A2 (the walkthrough keeps its card in view and moves focus), A3 (an empty Build press says why) and B2 (Build draws with the workspace registry) become V5 acceptance criteria. B3 and B4 go into the C5c note and the renderer work. **B5**, a screen-reader evaluation in at least two screen readers, is required before any default-build activation and before the design-tool pilot |
| The stylesheet's layer order | **Authorized as its own production pull request**, starting from `@layer properties, theme, reset, astryx-base, utilities;`, following the six guards of the review's section 5.4, with targeted independent acceptance before it merges. It is a rendering-fidelity correction, not an activation of the experimental workspace. It is integrated before V5's visual baseline is set |
| The agent rediscovery test | The larger time budget is accepted. No further work on it |
| V5 | Direction A, with C's step descriptions and outline view. V5.0 settles the review's domain and layout points, and the rules for making a Build screen into a composition, before implementation |
| V6 | Directly after V5. The C5c note is prepared during V5's review, as planning only |
| Pilots | Two: a design-tool pilot (A) and a live-agent pilot (B), with separate prerequisites. Approving A does not authorize B. External evaluation stays deferred |

Not authorized, and not done: V6 implementation, C5c implementation, public activation of the experimental workspace,
authority deployment, automatic merging of the stylesheet correction or of V5, additional tooling, other models,
paid inference and participants.

## 2. What the review established

**#171, V4.1: accept with conditions, no merge blockers** ([REVIEW.md](../v41-c5-review/REVIEW.md), section 3). K2, K3
and K5 from the V4 review are met. K4 is met in substance and misdescribed in one place (A1).

**#172, C5a and C5b: accept with conditions, no merge blockers** (section 4). The read-only marking is valid for each
role (section 4.3); whether screen readers announce it was not tested (B5).

**The stylesheet's layer order** (section 5): the built order is `properties < theme < utilities < reset <
astryx-base`, so Astryx's reset wins over shadcn/ui's utilities. The statement C5's record proposed creates three empty
layers, leaves `astryx-base` above the utilities and moves `properties` above them too; it works in Chromium by
accident. `@layer properties, theme, reset, astryx-base, utilities;` names the five real layers and moves only
`utilities`. The correction changes sizes as well as paint, which is why section 5.4 sets six guards.

## 3. A1

V4.1's record ([V4.1.md](V4.1.md)) said, in the K4 row and in section 3, that the bridge sentence sits "under Build's
results". It is drawn in the working view's header (`build-studio.tsx`, `data-testid="build-bridge"`), under the
heading and its note on results, and above the request box. Both places now say so. Section 3 also records what the
review measured: K5 scrolls a new result to the top, which moves the sentence about 190 px above the visible area at
the moment a result arrives. The sentence is not moved: V5 replaces it with a real action, under the conversion rules
V5.0 sets.

## 4. Integration of #171

| | |
|---|---|
| Merged head | `094d4e5` (A1 on top of the review's preservation and V4.1), pinned with "only merge this head" |
| Exact-head CI on `094d4e5` | Run [47919293195](https://github.com/aestheticfunction/dspack-studio/actions/runs/47919293195): `test`, `protocol-p0` and Workers Builds succeeded; `production-hosted-ai-off` is skipped on pull requests by design |
| Merge | `1955170`, 2026-12-07 21:43 UTC, a merge commit. Its parents are `f7abcea` (V4's merge, then `main`) and `094d4e5`; its tree is `094d4e5`'s |
| Automated review | Copilot's review of `094d4e5`, submitted after the merge (21:50 UTC), recommends two changes. Both are verified below (section 6). Neither touches the default build |

## 5. Verification on `main` and in production

**Main CI on the merge commit** (run [47926184525](https://github.com/aestheticfunction/dspack-studio/actions/runs/47926184525)):

| Job | Result |
|---|---|
| `test` | Succeeded, every step, none flaky. Unit tests and type checks; the default export ("30 files clean of 89 markers"); the replay suite, 106 passed and 4 skipped; the Composer hosted and demo suite, 50 passed; agent mode, 82 passed; the experimental suite, 513 passed and 3 skipped; the isolation check ("out-local carries all 4 runner markers; out-experimental carries none"); the local demonstration, 56 passed |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production.** This is the normal automatic deployment of the default Composer, the only deployment this
authorization covers. Every check was read-only.

| Check | Result |
|---|---|
| Deployment | One new deployment, `5d937feb-5a88-4d8a-99d7-0f438d61ee75` (2026-12-07 21:46 UTC), serving version `8761e6fa-7644-48c9-a999-3ba83c862f33` (number 510) at 100%. The previous, `50be0708-d415-4876-a3af-d772ff07a13b` (13:25 UTC, version `d73b7fa4-9336-4dcb-bd31-81cf458bd1cb`), was V4's |
| `HOSTED_AI` | `"off"` (plain text) on the active version. Version 509, `4df22425-3bf5-4844-8c01-2612eb3c9683`, the preview upload the existing branch build made for `094d4e5` (21:10 UTC), is not deployed, and `HOSTED_AI` is `"off"` there too |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; `production-hosted-ai-off` succeeded on the merge commit; the smoke's hosted-generation checks passed |
| What production serves | The page, 10 scripts (4 of them loaded on demand, found in the webpack runtime), 3 stylesheets and 6 fonts, compared with a default build of the merged tree. 17 are byte-identical, the four on-demand scripts among them. The page chunk loads the same module (46145) under the id 39060 rather than 1833, and `main-app` differs only in one build-dependent module id (48682 rather than 41582); the page names those two files and otherwise differs only in the build id and the render key. These are the same two ids as at V4: the build-dependent difference recorded since D1.1b. V4.1's changes to the shell sit behind the experimental flag and fold away |
| Default artifact | `check-default-artifact` on a default build of the merged tree: "30 files clean of 89 markers" |
| Markers in what production serves | The default-artifact check, run over those 20 files with #172's marker list (98 markers: `main`'s 89 and C5's), "20 files clean of 98 markers", the four runner markers among them |
| A2UI 0.9.1 | Still the default. Production serves the default build of the merged tree, which renders A2UI 0.9.1 alone, and the smoke's default-build checks passed |
| Isolation | The default and deployable experimental artifacts carry no runner marker; the local-only artifact carries all four and nothing deployed serves it (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, with one console error, `net::ERR_TUNNEL_CONNECTION_FAILED`. Loading production in a browser here fails exactly two requests: the Cloudflare Web Analytics beacon (`static.cloudflareinsights.com`), which this session's egress proxy refuses, and the default build's probe of a local agent at `localhost:8787`, which the test expects. The beacon is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. No authority Durable Object namespace (the one namespace is `af-site`'s). No Workers route, and no custom domain for one: `composer.aesthetic-function.com` is the Composer Worker's, as before. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare. The experimental build was not activated.

## 6. Copilot's two findings on #171

Both are in the experimental workspace, behind the flag; production does not serve them. Both are confirmed. Neither
is fixed here: #172's scope is C5, and the stylesheet correction's scope is the layer order. Both become V5 acceptance
criteria, each with a failing-first test, next to A2, A3 and B2.

| Finding | Verified | Carried into V5 |
|---|---|---|
| **A late model list loses the request box's focus.** In an unstarted Build, `build-studio.tsx` places the request box first while availability is `unknown`, and inside "Or describe your own" once it is `replay-only`. The two are different positions in the tree, so the box is replaced | Yes. With `/api/models` held until after typing, then answering `{"models":["scripted"]}`: before, focus is on the box with characters 20 to 22 selected; after, the original box is gone from the document, focus is on the page's `body` and the selection is 0 to 0. What was typed is kept ([evidence/7-late-model-list-focus.txt](evidence/7-late-model-list-focus.txt), probe [evidence/7-late-model-list-probe.cjs](evidence/7-late-model-list-probe.cjs)) | The request box keeps one place in the tree whatever the availability, and the sections around it reorder. A test answers the model list late, while someone types, and checks focus and selection |
| **"From a block" says a model must be connected.** Its empty state says a block is offered once Build makes a screen from one, "which needs a model connected". Blocks do not need a connected model: they need a packaged-reference project and the blocks beta switch, which `/api/models` reports and production's reply does not, and they run on the in-browser path, scripted or hosted (`chooseBlock` selects deterministically for `scripted`). A local model makes a project ineligible (`eligibility.ts`, reason `local-model`) | Yes, by reading `blocks-runtime.ts` and `packages/composer-core/src/blocks/eligibility.ts` | The empty state says when blocks are offered (the blocks beta, a packaged project) instead of naming a model. The assertion in `e2e/composer-v41.spec.ts` that it mentions "model" changes with it. [V4.1.md](V4.1.md) describes the wording as drawn, so it stays as V4.1's record; V5's record states the correction |

## 7. Integration of #172

| | |
|---|---|
| Scope after retargeting | Retargeted to `main` once #171 merged, with `main` merged in (`17a47d1`, no conflicts). Against `main`: C5a and C5b, their tests, the agent test budget, and documentation (the C5 record with B1 and the bound-Select note, the roadmap, V5's exploration, and #171's integration record) |
| Merged head | `f8f817b`, pinned with "only merge this head" |
| Exact-head CI on `f8f817b` | Run [47931980653](https://github.com/aestheticfunction/dspack-studio/actions/runs/47931980653): `test`, `protocol-p0` and Workers Builds succeeded; `production-hosted-ai-off` is skipped on pull requests by design |
| Merge | `90bb018`, 2026-12-07 22:47 UTC, a merge commit. Its parents are `1955170` (#171's merge, then `main`) and `f8f817b`; its tree is `f8f817b`'s |

## 8. Verification on `main` and in production, after #172

**Main CI on the merge commit** (run [47937706563](https://github.com/aestheticfunction/dspack-studio/actions/runs/47937706563)):

| Job | Result |
|---|---|
| `test` | Succeeded, every step, none flaky. Unit tests and type checks; the default export ("30 files clean of 98 markers"); the replay suite, 106 passed and 4 skipped; the Composer hosted and demo suite, 50 passed; agent mode, 82 passed; the experimental suite, 521 passed and 3 skipped (V4.1's 513 and C5's 8); the isolation check ("out-local carries all 4 runner markers; out-experimental carries none"); the local demonstration, 56 passed |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production.** The normal automatic deployment of the default Composer. Every check was read-only.

| Check | Result |
|---|---|
| Deployment | One new deployment, `5338b025-14ce-4fb0-b1c2-a7fc0c598cac` (2026-12-07 22:49 UTC), serving version `d09b1056-241b-4145-be33-f5212263a428` (number 512) at 100%. The previous, `5d937feb-5a88-4d8a-99d7-0f438d61ee75`, served #171's version 510. Version 511, `ce6f4384-4278-4c39-a68d-b840f9e6c1dd` (22:16 UTC), is the preview upload of #172's branch build and appears in no deployment |
| `HOSTED_AI` | `"off"` (plain text) on the active version, as is `BETA_OPERATOR_LOG` |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; `production-hosted-ai-off` succeeded on the merge commit; the smoke's hosted-generation checks passed |
| Default artifact | `check-default-artifact` on a default build of the merged tree: "30 files clean of 98 markers". Against the default build of `17a47d1` (C5 with #171 merged in, the code #172 merged), every script and stylesheet is byte-identical; only the build id and the three pages that name it differ. Between `17a47d1` and `90bb018` only three files under `docs/` changed |
| What production serves | The page, 10 scripts, 3 stylesheets and 6 fonts, compared with that build: 17 byte-identical. The other three differ as at every merge since D1.1b. `main-app` differs only in one build-dependent module id (48682 rather than 41582). The page chunk holds the same module, `Promise.resolve().then(n.bind(n,46145))`, under the id 39060 rather than 1833, so it sorts to another place in the chunk; it keeps the name it had at `1955170`. The page differs in those two names, the build id and the render key |
| Markers in what production serves | "20 files clean of 98 markers" |
| A2UI 0.9.1 | Still the default; C5's native controls and the A2UI 1.0 paths are in the experimental build only |
| Isolation | The default and deployable experimental artifacts carry no runner marker; the local-only artifact carries all four and nothing deployed serves it (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, on `net::ERR_TUNNEL_CONNECTION_FAILED`. The two failed requests are the Cloudflare Web Analytics beacon, which this session's egress proxy refuses, and the expected probe of a local agent at `localhost:8787`: the same accepted environmental exception as in section 5 |
| No authority | No authority Worker (the scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. The one Durable Object namespace is `af-site`'s. No Workers route; the custom domains are unchanged. The active version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare. The experimental build was not activated. The stylesheet correction follows in its
own pull request, for targeted independent acceptance.
