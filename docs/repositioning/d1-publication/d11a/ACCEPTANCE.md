# D1.1a: final acceptance, integration and production verification

**Accepted.** The product owner accepted the final independent review of the D1.1a remediation with its verdict,
ACCEPT. Conditions C1 and C2 are resolved. No further D1.1a review or remediation is required. The review is preserved
unedited in [../d11a-review/remediation-review/](../d11a-review/remediation-review/), with its provenance.

## 1. What the final review established

These are the review's own findings ([REVIEW.md](../d11a-review/remediation-review/REVIEW.md)), restated so that the
acceptance names what it rests on. They describe the accepted head, `7932e2d`.

| Item | Finding |
|---|---|
| C1, failing first | The reviewer ran the remediation spec against a build of the previous head, `e56377c`, independently: 9 C1 tests failed, each at the missing "Create draft" item in the version menu, which is the intended condition. This matches the record's "9 failed, 1 skipped, 2 passed" |
| C1, actual drafts | In the fresh A2UI 1.0 profile and in the withdrawn-v4 profile, the reviewer created draft v5, edited its summary and reloaded: the draft and the edit persisted. Storage held exactly `hotel-results@5`; v1, v3 and v4 were intact; one draft per composition |
| C1, source standing | After creating a draft, v4 still read "Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0" in the fresh case and "Approval withdrawn on this device" in the withdrawn case. Nothing was approved or restored: at A2UI 1.0 the Agents view still showed 0 eligible and 9 not eligible |
| C2, the two failures | Estimate review with Compositions open, 1280 × 800: 214 → **176** px in both default and full font hinting. Hotel results, checked draft, full hinting: 214 → **176** |
| C2, the matrix | 288 cases (5 compositions × approved, draft and checked draft × 3 panel states × natural and widened text × 2 hintings × 2 A2UI versions): 176 px in 286 cases and **189 px at most**, in two (Conversion review draft, inspector open, widened text, full hinting, A2UI 1.0). None exceeds 200. The threshold was not relaxed |
| Keyboard and example scrolling | Every example is a Tab stop and scrolls fully into view when focused; the selected example stays fully visible across panel changes and reload; the chevrons are a pointer shortcut (`aria-hidden`), which the reviewer judged acceptable because every example is reachable directly |
| Copy | The five rendered refinements were accepted as written; `eligibility.ts` and `interaction.ts` changed one string each, and the rules are unchanged |
| Accepted deviations | All four are retained with regression coverage: 11 Tab stops on a narrow first visit; 362 px on a phone's first visit; 350 px with the longest status sentence; 373 px with both |
| Independent focused run | The remediation spec plus `composer-d11a`, against the corrected build: **63 passed, 3 skipped**, the same figure as the record's own run. The three skips are by design: tests that apply to one A2UI version's project and are skipped in the other |

**The two full-hinting runs, kept apart.** The comprehensive local run under full font hinting (375 passed, 1 skipped,
2 failed) was made before the final wording-expectation updates; its two failures were a test still expecting the
superseded sentence. The run on the exact final head was the focused one (63 passed, 3 skipped). No comprehensive
full-hinting run exists on the final head. The reviewer judged this sufficient: the layout matrix runs under full
hinting inside the spec, CI's own font rendering passed every experimental browser test, and the reviewer's
independent full-hinting measurements agree. Both logs are in the repository (section 3).

## 2. Integration

| | |
|---|---|
| Pull request | #163, merged with a merge commit, pinned to the accepted head |
| Accepted head | `7932e2da27f3595af3f10092313ca2d2d18f178b`, verified unchanged before merging, with its base `8e86b83dabccb0880d22ec045b2cdca644f9149c`, its file scope and its checks (run [47453544929](https://github.com/aestheticfunction/dspack-studio/actions/runs/47453544929)) |
| Merge commit | `5bc4effff6858cde163fa9b6ff53efe43a3713ea`, parents `8e86b83` and `7932e2d` |
| Tree | `be62876f…`, identical to the accepted head's tree: the merge added nothing |

## 3. Verification on `main` and in production

**Main CI on the merge commit** (run [47461692813](https://github.com/aestheticfunction/dspack-studio/actions/runs/47461692813)):

| Job | Result |
|---|---|
| `test` | Succeeded, with every count identical to the accepted head's run: the workspaces' unit tests (Composer 873, Composer core 937, authority 417 passed and 3 skipped, the interop suite then 4 of 4 under `S3_INTEROP=1`, and the rest), typecheck and builds, then the browser suites: default 106 passed and 4 skipped, Composer smoke 50, agent mode 82, experimental 407 passed and 3 skipped |
| `protocol-p0` | Succeeded: the historical A2UI protocol baselines are unchanged |
| `production-hosted-ai-off` | Succeeded |
| Workers Builds (`dspack-studio-composer`) | Succeeded |

**Production** (the normal automatic deployment of the default Composer, as authorized; read-only checks):

| Check | Result |
|---|---|
| Deployment | One new deployment, `6fb38170-d13d-4819-99f6-262f350eaeca` (2026-12-05 01:31 UTC), serving version `ff6ca86a-688a-48e4-8241-eaca4fadbe4d` at 100% |
| `HOSTED_AI` | `"off"` on the active version, which is also the latest version |
| Hosted generation | Unavailable, as before (`production-hosted-ai-off`, and the smoke's hosted-generation checks) |
| What production serves | The served pages and chunks match a default build of the merged tree; the default artifact check passes (30 files clean of 85 markers), and none of the experimental markers appears in what production serves |
| A2UI 0.9.1 | Still the default: the default build renders A2UI 0.9.1 alone (the smoke's P2b default-build checks passed) |
| Isolation | Experimental isolation and default-artifact isolation hold (the two checks above, and CI's experimental and agent-mode suites) |
| Production smoke | 31 passed, 1 failed: the clean-load test, on one console error, `net::ERR_TUNNEL_CONNECTION_FAILED`, the Cloudflare Web Analytics beacon refused by this session's egress proxy. This is the previously accepted environmental exception ([REMEDIATION.md](REMEDIATION.md), section 9); CI's hosted smoke passes the same test. Nothing was widened to hide it |
| No authority | No authority Worker (the account's scripts are `af-site`, `dspack-studio`, `dspack-studio-composer` and `regular-superhero`), no D1 database, no authority Durable Object namespace (the one namespace is `af-site`'s), no route to one, and the Composer version's bindings are `AI`, `ASSETS`, `BETA_OPERATOR_LOG`, `HOSTED_AI` and `PROPOSE_RATE_LIMIT` |

Nothing was changed in Cloudflare.

## 4. The five logs, recovered

The remediation record cited five logs that were not in the repository, because `*.log` is ignored. They are the
original files, byte for byte, from the remediation session, renamed with a tracked extension, and the record's
references now point to them:

| File | SHA-256 |
|---|---|
| [remediation/c1-before.log.txt](remediation/c1-before.log.txt) | `0fc54309…` |
| [remediation/c1-after.log.txt](remediation/c1-after.log.txt) | `52848162…` |
| [remediation/c2-before.log.txt](remediation/c2-before.log.txt) | `de0c3023…` |
| [remediation/after-default-focused.log.txt](remediation/after-default-focused.log.txt) | `5c2bd0b6…` |
| [remediation/after-full-hinting-focused.log.txt](remediation/after-full-hinting-focused.log.txt) | `d07c43a5…` |

The comprehensive full-hinting run's log is not among them: it was a run before the final wording updates, and its
figures are recorded in section 1 above and in the review.

## 5. What follows

The owner's decision authorized, conditionally on this verification, PD4 (the local demonstration runner) and D1.1b
on the existing local synthetic authority. D1.1b began only after every check above passed.
