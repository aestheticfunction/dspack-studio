# V1 to V3: acceptance, integration and production verification

**Accepted.** The product owner accepted the independent V1–V3 checkpoint review and authorized the integration of
pull request #167 at its reviewed head, followed by V4.0 and V4. The review is preserved unedited, with its 26
screenshots and its provenance, in [../v1-v3-review/](../v1-v3-review/), in its own commit (`74b0c57`).

## 1. The owner's decisions

| Decision | |
|---|---|
| V1 to V3 | **Accepted** at the reviewed head. Merged and verified in production, as below. The experimental build is not activated |
| The review's conditions C1 to C4 | Closed in **V4.0**, one bounded commit before V4's first feature commit, with no further review round unless a material defect or architectural issue emerges ([../v4/V4.0.md](../v4/V4.0.md)) |
| Navigation | The review's model: three places in a project, Build, Compositions and Design system. Surfaces becomes Build's list, Preview its stage and Flow a stage mode in V5; V4 may set an interim arrangement, with no second global row. Recorded in [../v4/ROADMAP.md](../v4/ROADMAP.md) |
| Human evaluation | Deferred to the live pilot. Not a prerequisite for V4 |
| The catalog's input semantics (C5) | Decided before V4's gallery thumbnails: visually faithful controls, honestly non-interactive where their input is not supported. The contract is recorded with V4 |
| V4 | Authorized, to stop at the owner's V4 checkpoint. V5 waits for it |

## 2. What the review established

**Verdict: accept with conditions. No merge blockers** ([REVIEW.md](../v1-v3-review/REVIEW.md), section 5.1). The work
is behind the experimental flag, the default build is unchanged and the exact-head CI is green.

### 2.1 The four conditions

| # | Condition | Disposition |
|---|---|---|
| C1 | Every version action reachable from the version menu: Discard draft on a draft, Open draft vN on an approved version with a newer draft | Closed in V4.0 |
| C2 | Reconcile the status wording: the two strings in its section 3.1, and decision 16's text | Closed in V4.0: short draft statuses, approvals keep their qualifier, decision 16 corrected |
| C3 | Decide the duplicate Approve now: the toolbar owns Approve, Run checks and the status; remove the Inspector's authoring foot | Closed in V4.0, with every statement and action of the foot accounted for |
| C4 | Update the roadmap record: human evaluation deferred to the live pilot; the navigation direction | Closed in V4.0: [../v4/ROADMAP.md](../v4/ROADMAP.md), with [REVIEW.md](REVIEW.md), section 5, and [PLAN.md](PLAN.md), section 8, amended in place |

### 2.2 Nonblocking refinements

Recorded here, not acted on as conditions ([REVIEW.md](../v1-v3-review/REVIEW.md), section 5.3). Where a later increment
takes one, its record says so.

| # | Refinement | Proposed placement |
|---|---|---|
| R1 | Move the Export paragraph out of the left panel's foot | V4 (the gallery replaces the left panel's list) |
| R2 | Refused state: say the failure once on the stage; stack each rule's text in Checks | V4 for the stage; V6 for Checks |
| R3 | Signal that the status opens details; the scroll offset and the notice sliver | V4 |
| R4 | The "Opened …" notice returns after every reload | V4 |
| R5 | "More" holds only "Fit width" in a project | Partly by V4.0: More now also holds "Run checks again" on a draft |
| R6 | Undo and Redo in one fixed place | V5 (the document's bar) |
| R7 | The A2UI version as the same menu pattern as the version menu | V5 |
| R8 | "Passes the design rules" reads as a second overall status | V4 |
| R9 | Two different things called "Checks" | V6 (Design system's three tabs) |

### 2.3 Work the review placed in V4 to V6

Its section 5.4 and section 8: the gallery and front door in V4, with Build's first-run experience (which the owner
widened from a wording pass to a first-run redesign); document mode in V5; Design system and the Sample on one grid in
V6. Its section 9 corrects the catalog and portability plans; those corrections stand and are kept in view in
[../v4/ROADMAP.md](../v4/ROADMAP.md), section 4.

## 3. Integration

| | |
|---|---|
| Pull request | #167, marked ready and merged with a merge commit pinned to the accepted head (`sha` on the merge call) |
| Accepted head | `df6e3f29887995a255d59ec4ed8ee5536c19cd75`, verified unchanged before merging, with its base `62402e36003f39d299ad86342d4f6244812cb1e5` and its checks (run [47681725837](https://github.com/aestheticfunction/dspack-studio/actions/runs/47681725837): `test` and `protocol-p0` succeeded) |
| File scope | 228 files, as reviewed: 14 under `apps/composer/experimental`; 1 under `apps/composer/app` (`composer.tsx`, behind the experimental flag); 26 browser specs, 2 browser test helpers and the experimental Playwright config; 184 under `docs/`. Nothing under `apps/authority`, `apps/composer-runner`, `apps/agent`, `packages/`, contracts, the lockfile or `.github` |
| Merge commit | `c0379bfa4dda853de5e08c8ce9d0a27640589740`, parents `62402e3` and `df6e3f2`, merged 2026-12-06 23:26 UTC |
| Tree | `790969d81bc9d785165223b2afbc86f2eb0a302c`, identical to the accepted head's tree. The merge added nothing |
| The review | Brought onto `main`'s line in `74b0c57`: each of its 27 files taken from `f2ddd49` and checked against that commit's blob, then [PROVENANCE.md](../v1-v3-review/PROVENANCE.md) |

## 4. Verification on `main` and in production

**Main CI on the merge commit** (run [47716196772](https://github.com/aestheticfunction/dspack-studio/actions/runs/47716196772)):

| Job | Result |
|---|---|
| `test` | Succeeded (completed 23:49 UTC). Every package's unit tests passed (`apps/composer` 66 files and 1049 tests), with typecheck, the S3 interop test and the web build. Browser suites: the default build 106 passed and 4 skipped; the Composer smoke 50 passed; agent mode 82 passed; the experimental build 475 passed and 3 skipped; the local demonstration 56 passed. None was flaky. `check-default-artifact`: "30 files clean of 89 markers". The isolation step: "out-local carries all 4 runner markers; out-experimental carries none" |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production.** This is the normal automatic deployment of the default Composer, the only deployment this
authorization covers. Every check was read-only.

| Check | Result |
|---|---|
| Deployment | One new deployment, `a853627a-498d-4620-9a40-39f9baa67fd1` (2026-12-06 23:27 UTC), serving version `a85a7120-4922-4c66-b53a-a59ac8e1547d` (number 491) at 100% |
| `HOSTED_AI` | `"off"` (plain text) on the active version. The latest version is a preview upload, `a28ef0d8-56ac-4801-a07b-a64b51da1895` (number 492), made by the existing branch build when the review's preservation commit was pushed. It is not deployed, and `HOSTED_AI` is `"off"` there too |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; `production-hosted-ai-off` succeeded on the merge commit; the smoke's hosted-generation checks passed |
| What production serves | The page, 10 scripts (4 of them loaded on demand, found in the webpack runtime), 3 stylesheets and 6 fonts, compared with a default build of the merged tree. 17 are byte-identical. The page chunk loads the same module (46145) under the id 39060 rather than 1833, and `main-app` differs only in one build-dependent module id; the page names those two files. This is the same build-dependent difference D1.3a recorded. V1 to V3's changes to the shell sit behind the experimental flag and fold away |
| Markers in what production serves | The default-artifact check, run over those 20 files: "20 files clean of 89 markers", the four runner markers among them. On the local default build: "30 files clean of 89 markers" |
| A2UI 0.9.1 | Still the default. Production serves the default build of the merged tree, which renders A2UI 0.9.1 alone, and the smoke's default-build checks passed |
| Historical protocol baselines | Unchanged. No baseline, fixture or protocol file is in the merge's scope, and `protocol-p0` succeeded on the merge commit |
| Isolation | The default and deployable experimental artifacts carry no runner marker. The local-only artifact carries all four and nothing deployed serves it (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, on the Cloudflare Web Analytics beacon (`static.cloudflareinsights.com`), which this session's egress proxy refuses. That is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. No authority Durable Object namespace (the one namespace is `af-site`'s). No Workers route on any zone, and no custom domain for one. The Composer version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare. The experimental build was not activated.

## 5. What follows

V4.0 and V4 began only after the integration gate passed. They are in the experimental build only, on a separate
draft pull request, and stop at the owner's V4 checkpoint.
