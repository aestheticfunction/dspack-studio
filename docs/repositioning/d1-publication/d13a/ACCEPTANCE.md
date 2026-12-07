# D1.3a: final acceptance, integration and production verification

**Accepted.** The product owner accepted D1.3a and its remediation ("Product-owner decision — D1.3a final acceptance
and visual foundations V1–V3"). The decision rests on the final independent review of pull request #166. That review is
preserved unedited, with its 17 screenshots and its provenance, in
[../d13a-remediation-review/](../d13a-remediation-review/), in its own commit (`4f852f3`). D1.3a is not reopened. The
review's observations are recorded below; no application code was changed for them.

## 1. The owner's decisions

| Decision | |
|---|---|
| D1.3a | **Accepted**. All six remediation conditions are closed. Merged and verified in production, as below |
| The composer-core promotion change | **Accepted** as a narrow exception (section 2.2). It sets no precedent for further shared-package work |
| Visual direction | **Direction B, incrementally**, with the review's adjustments (its section B6). Only V1, V2 and V3 are authorized; V4 to V6 wait for the owner's V3 visual checkpoint |
| V1 navigation | Before the application bar is built, compare the current flat navigation with at least two coherent alternatives. Recommend one, and adopt it in V1 only if it keeps every capability without a substantial workflow change |
| Sequence | V1 starts only after the integration gate below passes |

## 2. What the review established

### 2.1 The six conditions

The reviewer checked each condition independently, at the accepted head, in an experimental artifact they built
themselves ([REVIEW.md](../d13a-remediation-review/REVIEW.md), section A1):

| # | Condition | Disposition |
|---|---|---|
| 1 | First draft and purpose selection | **Met.** Nothing is preselected in either design system. Creating without a purpose is refused in place and focus moves to the control. Purposes that cannot be completed are disabled and say why. The state's Purpose control applies the chosen value, and a draft made dead by the old default can be recovered |
| 2 | "Remove them" | **Met.** In a real shadcn/ui promotion the repeated buttons inside the conditional branch are removed, the change is reported, and Undo restores the draft byte for byte |
| 3 | The promotion report | **Met.** The heading, the summary and Promote are all in view at 1440 × 900, 1280 × 800 and 390 × 844. The report is 387 px tall, down from 765 |
| 4 | Truthful messages | **Met.** "The checks need to run again" clears when a check starts, and survives an edit made during a check. A project's approval no longer mentions the Playground |
| 5 | Editable shadcn/ui content | **Met.** Labels, descriptions, alert text, select options and button labels can be edited and are kept after a reload. Ids, bindings, actions and version identity are unchanged. An approved version cannot be edited |
| 6 | Canvas contrast | **Met.** The lowest wireframe text contrast is 6.37:1 under every workspace appearance. Native rendering is pixel-identical to the earlier head |

### 2.2 The shared-package exception

The remediation changed `packages/composer-core/src/compositions/promotion.ts` and its unit tests. The reviewer read
the exact diff and found it **necessary and narrow** (section A2):

- `promotionPartKey` now walks a "Shown when" node's branches under the same paths that Structure and removal use. That
  mismatch was the cause of condition 2. Fixing the key in the workspace would have left two definitions of a part's
  identity.
- `PromotionReport` gains an additive `notCarriedSummary`. Nothing existing is renamed, removed or reworded.
- The stored promotion record is unchanged. The authority imports none of the promotion functions. Every script chunk of
  the default artifact is byte-identical between the two heads.

As the owner directed, this exception **is not a precedent**. It does not authorize further changes to shared packages.
The visual increments that follow make none.

### 2.3 Failing-first evidence: what was reproduced and what was read

The review keeps two kinds of evidence apart (section A3). This record keeps them apart too:

- **Unit failing-first evidence, independently reproduced.** The reviewer restored the eight implementation files to
  the earlier head (`986b290`) and kept the new tests. 11 of the 12 new unit tests failed (workspace 9, composer-core
  2). The twelfth, "an approved version's text cannot be edited", passes at both heads: it guards a rule that already
  held. All 35 pass at the accepted head.
- **Browser failing-first evidence, committed but not re-run.** The committed record
  ([remediation-failing-first.txt](remediation-failing-first.txt)) shows six of six browser tests failing at the earlier
  head. The reviewer read it and matched each first failure to a defect they had observed in the first review. They
  did not re-run it.
- **What the combined browser test shows.** The test for conditions 2 and 3 fails first on the report's layout at the
  earlier head (the heading out of view). It does not reach the removal failure there. That failure is shown instead by
  two unit tests and by the reviewer's own observation of the uncaught error in the first review.

### 2.4 Observations that do not block

Recorded, not acted on. D1.3a is not reopened for them (section A4):

1. The shadcn/ui Checkbox insert hint reads "An option a person ticks, saved with the form", but nothing sends a
   checkbox's value. It predates the remediation. V2 corrects it, together with the Switch hint, under the revised
   catalog rule.
2. After a button's label was changed to "Request leave", the action note still named the button by its id ("Send
   request would send nothing else").
3. A select still shows the raw "Value" and "Default value" properties with "Add a field" (N9 in the first review).
4. The canvas draws "Select…" while Structure lists an undrawn "Choose one" node. The inspector says honestly that it
   has nothing to set.
5. Purpose hints quote the contract's sentences, which were written for agents ("The requested UI collects structured
   values…"). They are accurate, but they are not yet in a designer's words.

**Accepted earlier, and unchanged.** The AC57 overlap with the agent suite's local server on port 8787, and the
`apps/agent` test that runs close to its 5-second limit ([REMEDIATION.md](REMEDIATION.md), section 9). Neither test
nor its limit was changed.

## 3. Integration

| | |
|---|---|
| Pull request | #166, marked ready and merged with a merge commit pinned to the accepted head (`sha` on the merge call) |
| Accepted head | `c53edeba2bf21a52c0cba26bcd655dcdf258352d`, verified unchanged before merging, with its base `c8039f6b6e12f531ade96b605b7d374f71b464c6` and its checks (run [47610566476](https://github.com/aestheticfunction/dspack-studio/actions/runs/47610566476): `test` and `protocol-p0` succeeded) |
| File scope | 164 files, as reviewed. 24 under `apps/composer/experimental`; 4 under `apps/composer/app` (`af-ui.css`, `composer.tsx`, `state.tsx`, `views/projects-view.tsx`, each change behind the experimental flag); the 2 composer-core promotion files; 4 browser specs; the experimental and local Playwright configs; 128 under `docs/`. Nothing under `apps/authority`, `apps/composer-runner`, `apps/agent`, the renderers, the A2UI packages, contracts, the lockfile or `.github` |
| Merge commit | `62402e36003f39d299ad86342d4f6244812cb1e5`, parents `c8039f6` and `c53edeb`, merged 2026-12-06 12:06 UTC |
| Tree | `73344330a3614719b5adb34782637dba9890ed7d`, identical to the accepted head's tree. The merge added nothing |

## 4. Verification on `main` and in production

**Main CI on the merge commit** (run [47647357382](https://github.com/aestheticfunction/dspack-studio/actions/runs/47647357382)):

| Job | Result |
|---|---|
| `test` | Succeeded (completed 12:36 UTC). Every package's unit tests passed (`apps/composer` 64 files), with typecheck, the S3 interop test and the web build. Browser suites: the default build 106 passed and 4 skipped; the Composer smoke 50 passed; agent mode 82 passed; the experimental build 425 passed and 3 skipped; the local demonstration 56 passed. None was flaky. `check-default-artifact`: "30 files clean of 89 markers". The isolation step: "out-local carries all 4 runner markers; out-experimental carries none" |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production.** This is the normal automatic deployment of the default Composer, the only deployment this
authorization covers. Every check was read-only.

| Check | Result |
|---|---|
| Deployment | One new deployment, `5ce78462-666f-4238-8c30-14f45180010e` (2026-12-06 12:09 UTC), serving version `72c6041f-d4ea-4a85-a8e4-be1048e4700a` (number 483) at 100% |
| `HOSTED_AI` | `"off"` (plain text) on the active version. At the time of this check the latest version is a preview upload, `1a37b390-e765-4252-8ccc-eb431d7ac4f2` (number 484), made by the existing branch build when this branch's documentation commit was pushed. It is not deployed, and `HOSTED_AI` is `"off"` there too |
| Hosted generation | Unavailable. `/api/models` answers `{"models":["scripted"]}`; `production-hosted-ai-off` succeeded on the merge commit; the smoke's hosted-generation checks passed |
| What production serves | The page, 10 scripts (4 of them loaded on demand, found in the webpack runtime) and 3 stylesheets, compared with a default build of the merged tree. 11 are byte-identical. The other two differ only in a build-dependent module id: the page chunk loads the same module under 39060 rather than 1833, and `main-app` uses 86 rather than 15. Production served both files under these same content-hashed names before this merge: D1.3a's changes to the shell sit behind the experimental flag and fold away |
| Markers in what production serves | The default-artifact check, run over those 14 files: "14 files clean of 89 markers", the four runner markers among them. On the local default build: "30 files clean of 89 markers" |
| A2UI 0.9.1 | Still the default. Production serves the default build of the merged tree, which renders A2UI 0.9.1 alone, and the smoke's default-build checks passed |
| Historical protocol baselines | Unchanged. No baseline, fixture or protocol file is in the merge's scope, and `protocol-p0` succeeded on the merge commit |
| Isolation | The default and deployable experimental artifacts carry no runner marker. The local-only artifact carries all four and nothing deployed serves it (CI's isolation step on the merge commit; the scan above) |
| Production smoke | 31 passed, 1 failed: the clean-load test, on two console errors, `net::ERR_TUNNEL_CONNECTION_FAILED`. The failed request is `https://static.cloudflareinsights.com/beacon.min.js/…`, the Cloudflare Web Analytics beacon, which this session's egress proxy refuses. That is the accepted environmental exception ([../d11b/ACCEPTANCE.md](../d11b/ACCEPTANCE.md), section 3). Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`). No D1 database. No authority Durable Object namespace (the one namespace is `af-site`'s). No Workers route on any zone, and no custom domain for one. The Composer version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare.

## 5. What follows

The visual foundations V1 to V3 began only after every check above passed. They are in the experimental build only,
on a separate draft pull request. Their plan is [../v1-v3/PLAN.md](../v1-v3/PLAN.md), and their record is kept
beside it.
