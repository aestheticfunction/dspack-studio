# D1.2: final acceptance, integration and production verification

**Accepted.** The product owner accepted D1.2 on the independent designer-first review of pull request #165 ("Product-owner
decision — Final D1.2 acceptance and D1.3a creative workspace"). The review found no material merge blocker. It is
preserved unedited, with its 16 screenshots and its provenance, in [../d12-review/](../d12-review/) (a separate
commit, `d761e34`). D1.2 is not reopened: the review's refinements are recorded below, and only the documentation was
corrected (R16 to R18 and the limitations; [README.md](README.md), [WALKTHROUGH.md](WALKTHROUGH.md),
[ROADMAP.md](ROADMAP.md), [../PLAN.md](../PLAN.md)).

## 1. The owner's decisions

| Decision | |
|---|---|
| D1.2 | Accepted; merged as below; production verified |
| "Observed elsewhere" | Accepted as the full extent of "publish what you tested" for D1 |
| The 760 px desktop Agents column | Accepted as provisional |
| Earlier-answer chips | Accepted; persistent observation history deferred |
| The D1.3 sequence | The independent review's revised creative-authoring sequence is accepted (D1.3a below). The authority-connected Playground, runner execution expansion and authoritative run history move outside the immediate D1.3 scope. "The next objective is creative capability, not additional governance administration." |
| Recruitment | None. No participant is recruited or contacted |

## 2. What the review established

The review's own dispositions of AC37 to AC46 ([REVIEW.md](../d12-review/REVIEW.md), section 4), with their
qualifications:

| Criterion | Disposition |
|---|---|
| AC37 Identity | **Met** |
| AC38 Source, time, key, freshness states | **Met, with R1 and R2.** Every state was observed with its own sentence. But an answer is marked old only once the page next reads the records (R1), and "Asked before the latest change to the publication records" can be untrue in letter after a failed refresh (R2) |
| AC39 Records, offers, selection as separate levels | **Met** |
| AC40 Screens in place and eligible apart, per key, never a guarantee | **Met** |
| AC41 Every blocking step; generic sentence; a version's own tasks only | **Met, with R8**: a task listed because the authority weighed the version for a capability step reads as unrelated |
| AC42 Exact-version navigation | **Met.** The "absent" case, a selected version the device does not hold, was verified by unit test only (R7): in the running product each read adopts the authority's stored definitions, so it cannot be reached |
| AC43 Staging, then the intended group, as two publications | **Met** |
| AC44 Observed elsewhere, observed only | **Met, with R4 to R6**: a later lost ask of the source group is not said; the time has no date; two keys of one group give two sentences the same React key (rendering is correct today) |
| AC45 One ask at a time | **Met** |
| AC46 Responsive and accessible | **Met for every control D1.2 adds.** With the device-evaluation disclosure ("What the Playground on this device can use") opened, its older D1.1a controls are 21 px high at every width; D1.2's target-size assertion excludes that disclosure by selector (R11) |

**Mutation controls.** The reviewer applied nine mutations. They are reported as they were done:

- **Eight independently reproduced unit mutation controls**, each caught by the unit tests: M1 (the one-ask guard),
  M2 (the refresh), M4 (the hash comparison), M5 (the A2UI filter), M6 (non-final versions), M7 (the holding hash),
  M8 (a refused task listed) and M9 (a lost ask).
- **The ninth mutation covered by a browser assertion that was read but not independently executed under mutation**:
  M3, a new answer replacing the held answers of its group. No unit test catches it; the browser spec's assertion of
  two chips was read, not run with the mutation applied. R14 asks for the unit test.

This is not a record of nine independently killed mutations.

## 3. The review's refinements, and what was done with each

Recorded, not implemented: D1.2's application code is not reopened.

| # | Refinement | Disposition |
|---|---|---|
| R1 | Re-read the records when Agents opens, or say exactly when an answer is marked old | Recorded. The limitation is now worded exactly (README section 7: "Publication changes are detected only after a relevant read") |
| R2 | "Asked before the latest change" can be untrue in letter; a wording that is always true is proposed | Recorded |
| R3 | Record F6 and F8 as limitations | Done in the documentation (README section 7) |
| R4 | After a lost ask of the source group, say so in "Observed elsewhere" | Recorded |
| R5 | Show the date when an observation is not from today | Recorded |
| R6 | Duplicate React keys for two keys of one group | Recorded |
| R7 | The absent-version case: describe it as unreachable, or cover it in the browser suite | Done in the documentation (README, AC42 and section 7) |
| R8 | Say why a capability-step task is listed | Recorded |
| R9 | Order tasks with a selected step first, or add a summary line | Recorded (reversible design) |
| R10 | On a phone, scroll to the answer after Ask now | Recorded (reversible design) |
| R11 | Give the D1.1a device-evaluation controls the same minimum height, or qualify the claim | The claim is qualified (README, AC46 and section 7); the controls are unchanged |
| R12 | Move focus to the notice or the panel heading after opening a version from Agents | Recorded |
| R13 | Let the panel's return link follow the group just published to | Recorded |
| R14 | Unit tests for F3 and M3 | Recorded |
| R15 | Run the responsive spec at 1280 and 1024 too | Recorded |
| R16 | Walkthrough C5 cannot succeed from the documented starting state | **Corrected**: a facilitator setup between C4 and C5, verified in the product against the local runner ([evidence/r16-c5-walkthrough.log.txt](evidence/r16-c5-walkthrough.log.txt)) |
| R17 | Roadmap figures overstated renderer coverage | **Corrected** in ROADMAP.md (section 1, 2.1, 2.3) |
| R18 | The `localhost:8787` probe and its CSP errors are in the deployable build too | **Recorded** as a separate maintenance item ([../PLAN.md](../PLAN.md), section 7) |

**Accepted limitations** (README section 7), as the owner listed them:

- Publication changes are detected only after a relevant read.
- Separately gathered records and answers can disagree.
- An in-flight answer across a reset may remain visible until the next read.
- The absent-version case was unit-tested rather than reproduced in the running product.
- Older device-evaluation controls are excluded from D1.2's new target-size assertion.

These are accepted local-demonstration limitations, not production-readiness guarantees.

## 4. Integration

| | |
|---|---|
| Pull request | #165, marked ready and merged with a merge commit, pinned to the accepted head (`sha` on the merge call) |
| Accepted head | `32489d9fc0f0c7b5cce152eb5ca4e1c8fe6b3c4f`, verified unchanged before merging, with its base `3667e86635ba805a16138d20d648c5adff347a40` and its checks (run [47538398137](https://github.com/aestheticfunction/dspack-studio/actions/runs/47538398137)) |
| File scope | 92 files, as reviewed: 11 under `apps/composer/experimental/workspace` (the connected workspace and the Library), `e2e/composer-local-agents.spec.ts`, `playwright.composer-local.config.ts`, and 79 under `docs/`. Nothing under `packages`, `apps/authority`, `apps/composer-runner`, the lockfile or the workflows |
| Merge commit | `c8039f6b6e12f531ade96b605b7d374f71b464c6`, parents `3667e86` and `32489d9`, merged 2026-12-05 20:52 UTC |
| Tree | `61df617bdd425e4eb035fb7e9b7aad85a9de1ce8`, identical to the accepted head's tree: the merge added nothing |

## 5. Verification on `main` and in production

**Main CI on the merge commit** (run [47567959226](https://github.com/aestheticfunction/dspack-studio/actions/runs/47567959226)):

| Job | Result |
|---|---|
| `test` | Succeeded, with D1.2's exact-head counts: unit composer 977, composer-core 937, runner 35, authority 418 (3 skipped); S3 interop 4 of 4; default build 106 (4 skipped), smoke 50, agent mode 82, experimental 407 (3 skipped), the local demonstration 55; "check-default-artifact: 30 files clean of 89 markers"; "out-local carries all 4 runner markers; out-experimental carries none" |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production** (the normal automatic deployment of the default Composer, the only deployment this authorization
covers; every check read-only):

| Check | Result |
|---|---|
| Deployment | One new deployment, `20474eae-9df7-4c87-9c09-1302bfb9bf90` (2026-12-05 20:54 UTC), serving version `374cc160-7f3b-4972-9061-e1bc4701d69d` (number 458) at 100% |
| `HOSTED_AI` | `"off"` (plain text) on the active version, which is also the latest version |
| Hosted generation | Unavailable: `/api/models` answers `{"models":["scripted"]}`; `production-hosted-ai-off` succeeded on the merge commit; the smoke's hosted-generation checks passed |
| What production serves | A default build of the merged tree was compared file by file. 16 of its static scripts and stylesheets are byte-identical to what production serves. Of the chunks the page references, every one is byte-identical except the page chunk and `main-app`, which differ only in a build-dependent module id (the page chunk loads the same module under 39060 rather than 1833; `main-app` is identical once ids are normalized). The build manifests differ only in the build id, and neither page references a layout chunk. The default artifact check passes on that build: "30 files clean of 89 markers" |
| Markers in what production serves | The default-artifact check itself, run over the 19 files production serves (the page, 15 scripts and 3 stylesheets): "19 files clean of 89 markers", the four runner markers among them |
| A2UI 0.9.1 | Still the default: what production serves is the default build of the merged tree, which renders A2UI 0.9.1 alone; D1.2 changed nothing outside the experimental workspace, and the smoke's default-build checks passed |
| Historical protocol baselines | Unchanged: no baseline, fixture or protocol file is in the merge's file scope, and `protocol-p0` succeeded on the merge commit |
| Isolation | The default and deployable experimental artifacts carry no runner marker; the local-only artifact carries all four and is served by nothing deployed (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, on one console error, `net::ERR_TUNNEL_CONNECTION_FAILED`. The failed request is `static.cloudflareinsights.com`, the Cloudflare Web Analytics beacon, which this session's egress proxy refuses: the previously accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`); no D1 database; no authority Durable Object namespace (the one namespace is `af-site`'s); no Workers route on any zone, and no custom domain for one; the Composer version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare.

## 6. What follows

The owner's decision authorized, conditionally on this verification, one thin D1.3a increment: one Composer workspace,
project-scoped device-local compositions with a stable project identity, a new composition from scratch, and the
promotion of a project's own accepted Build blocks into editable compositions. D1.3a began only after every check above
passed. Its record is [../d13a/](../d13a/README.md).
