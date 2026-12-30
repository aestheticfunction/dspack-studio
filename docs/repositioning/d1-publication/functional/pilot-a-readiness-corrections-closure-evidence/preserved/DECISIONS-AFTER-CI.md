# Pilot A readiness corrections: the owner's decisions after CI's first attempt (28 December 2026)

**Not in the repository.** Pull request 206's branch is not to be changed, so this is kept outside it, written to be added to `functional/A6-DECISIONS.md` (as section 49), `functional/PILOT-A-READINESS-CORRECTIONS.md` and `functional/ROADMAP.md` when a commit is authorized. Section 48 stands as written.

| | Decision |
|---|---|
| **CI** | One rerun of the failed `test` job of run 52216685161 authorized, on the unchanged head `50241c05`. If it passes: both attempts are reported and the work stops at independent acceptance. If it fails: its evidence is preserved and the work stops for the owner's decision |
| **RO-2** | Recorded as its **sixth documented occurrence, the third in CI, the first at A2UI 1.0**. **Its cause remains unresolved.** Its investigation is **prioritized during A8, without weakening the test** |
| **The one-tab exception (browser history)** | **Accepted as a temporary Pilot A limitation**, on the documented requirement that Composer is reloaded before authoring is resumed after returning through browser history (`pilot-a/ONE-TAB.md`, sections 3 to 5) |
| **SW-1** | **Stays deferred.** Broader stale-write protection stays a requirement before unsupervised use |
| Not authorized | Any change to the application, tests, workflows or branch; a merge, a deployment, activation; A7, A8 |

## RO-2, the sixth occurrence

| | |
|---|---|
| Where | Run 52216685161, attempt 1, job `test` (161472825270), step 20, the experimental browser suite; head `50241c054f9b3752d9bcbfc434ee2ade2aa553f3` |
| Test | `e2e/composer-v6d.spec.ts:102`, "13 and 26: Ask again keeps keyboard focus while it asks, and says so", in `composer-experimental-a2ui-1.0` |
| Seen | Expected "Checking… (unavailable)" among the words sampled each frame for 1.5 s; sampled only "Ask again". The assertion before it, that focus never left the button, passed |
| The page after it | Ask again has the focus; "Could use now · 4" is listed. **The first occurrence in CI with its page evidence kept.** It cannot tell words that never appeared from words too brief to be sampled |
| Against this increment | Neither the test, its helpers, the page's panel nor discovery is changed by the branch (compared with `e6f30935`). That does not establish a cause |
| The rest of that suite | 2,298 passed, 5 skipped. The same test passed at A2UI 0.9.1 in the same run |
| Earlier occurrences | Five, all at A2UI 0.9.1, two of them in CI |
| Standing | **Unresolved. A passing rerun explains nothing about it** |

Evidence of attempt 1: `ci-52216685161-complete.tar.gz`, SHA-256 `d1042c91648ba96a7579deae04652cac2573aacbac2a8855744d3c787e75160b`: 13 files with a checksum manifest, among them the Playwright artifact 18024538892.

## The two attempts

Run 52216685161, both at head `50241c05`, both on the same merge into `main` `e6f30935` (`3cf6cfd8`).

| | Attempt 1 | Attempt 2 (the one authorized rerun) |
|---|---|---|
| Result | **Failed** | **Passed, every step** |
| Job `test` | 161472825270, 03:25:10 to 05:54:30 UTC | 161542784430, 06:21:11 to 09:02:59 UTC |
| Unit tests | 4,691 passed (composer 2,508) | the same |
| Replay and inspectors | 109 passed, 4 skipped | the same |
| Hosted/demo | 294 passed | the same |
| Agent mode | 91 passed | the same |
| Experimental | **1 failed (RO-2, A2UI 1.0)**, 2,298 passed, 5 skipped | 2,299 passed, 5 skipped |
| Local-only build, its isolation check | not run | passed |
| Local-only suite | not run | 97 passed |
| Real-agent suite | not run | 10 passed |
| `protocol-p0` | passed | not run again; attempt 1's result carried |
| `production-hosted-ai-off` | skipped (pull request) | skipped |
| Page evidence | uploaded and kept (18024538892) | none: nothing failed |

**The pass explains nothing about RO-2.** It stands at six documented occurrences, cause unresolved.

Evidence of attempt 2: `ci-52216685161-attempt-2.tar.gz`, SHA-256 `a5ecbf5c4afe0babfbb7e34035094ac3da1d4bbe77ac430c19b0286f9ec6598c`.

After attempt 2 (09:17:34 UTC): the head is still `50241c05`, the pull request is a draft and not merged; production is still deployment `24bcf385`, version `1a5a2e0c` at 100%.
