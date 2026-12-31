Prepares restricted hosted AI for Pilot A as a separate deployment. **Nothing here is provisioned, deployed, activated or paid for.** The public Composer keeps hosted AI off, and its build is identical to `main`'s apart from per-build names.

This is the A7 increment, H-1 to H-7 and D-11, authorized on 28 December 2026. The plan, the owner's decisions, the results and the limits are in [A7-HOSTED-READINESS.md](`` https://github.com/aestheticfunction/dspack-studio/blob/claude/charming-euler-ccsvyi/docs/repositioning/d1-publication/functional/A7-HOSTED-READINESS.md ``). The operator's steps are in [PILOT-A-OPERATIONS.md](``` https://github.com/aestheticfunction/dspack-studio/blob/claude/charming-euler-ccsvyi/docs/repositioning/d1-publication/functional/PILOT-A-OPERATIONS.md ```).

**29 December: three corrections, authorized after the first CI run failed.** Each is its own commit. Decisions, evidence and limits: [A7-CORRECTIONS.md](https://github.com/aestheticfunction/dspack-studio/blob/claude/charming-euler-ccsvyi/docs/repositioning/d1-publication/functional/A7-CORRECTIONS.md).

**29 December, later: two corrections of tests, authorized after the second run failed twice** (52505885283: attempt 1 on RO-2, attempt 2 on Q2). Each of the two tests has a race of its own, inherited from `main`. That is very likely what failed; for RO-2 it is not proven, as CI kept no timing. No application code changes, and no assertion, time limit, retry or exclusion.

- **Q2, two "Remove" and "Discard" buttons at three times zoom.** The set-up now waits for the focus the application gives before it scrolls by script.
- **RO-2, "Ask again".** The test now watches before the key is pressed, and reads what the button says as it changes. It shows what the button said and was, not that a frame drew it; the owner accepted this.

Causes, natural and arranged failures, and what goes to A8: [A7-CORRECTIONS.md](https://github.com/aestheticfunction/dspack-studio/blob/claude/charming-euler-ccsvyi/docs/repositioning/d1-publication/functional/A7-CORRECTIONS.md), sections 8 and 9. Both stay open until accepted, merged and verified.

## The corrections

- **Two restores at once.** The first run (52419476652) failed on an older test in which two tabs each restore a project. Opening a restored project rewrote the whole project list without the list's lock, so one tab could drop the project the other had just added. The defect is also in `main`: the unchanged test failed naturally 9 of 120 times there and 5 of 120 here. It is very likely what failed in CI, which recorded no trace to prove it. The opening now holds the list's lock, for "Finish restoring" too. The original test and its timeout are unchanged.
- **A shutdown that a rollback cannot undo.** The operator's `close` now records a permanent shutdown in the ledger. A version counts as on only if it was uploaded after that, so restoring an older one inside its original window leaves hosted AI off. Calls already under way are still settled.
- **How the benchmark's plan is read** (B-1 to B-5), a blinded sheet for rating usefulness, and the interval on cost, in [a dated addendum](```` https://github.com/aestheticfunction/dspack-studio/blob/claude/charming-euler-ccsvyi/docs/repositioning/d1-publication/functional/A7-BENCHMARK-ADDENDUM.md ````). The original plan is unchanged. No model was called.

**Before any paid call:** the shutdown must be rehearsed on Cloudflare itself, at no cost. It relies on a restored version keeping its original upload time, which has not been tried there.

## What the increment adds

- **A second Worker for `pilot.aesthetic-function.com`** (`apps/composer/worker/pilot/`). It verifies Cloudflare Access's token itself, answers on that one hostname only, and is on only until an end time at most three hours ahead.
- **A spending ledger in a Durable Object.** Every provider call's worst case is reserved before the call, against session, participant, day and pilot limits. If a cost is not proven, the reservation stays and generation stops for everyone until the operator reconciles it with the gateway's log.
- **Sessions that no deploy or rollback can bring back.** A session is opened by the operator, in the ledger. Closed, expired and revoked are final.
- **The deployment, prepared and off:** a configuration, a dispatched workflow, guards and the operator's commands.
- **The benchmark harness,** tested on synthetic answers only. It keeps what every gated attempt failed on.
- **Reasons on the page** when hosted AI is unavailable, in the experimental build only.
- **Corrected documentation:** the gateway's 10 USD rule and the per-client limiter are no longer described as limits.

## Where to look first

For the corrections: `opened` in `experimental/shell/projects-home.tsx`; `close`, `tend` and `standing` in `worker/pilot/ledger.mjs`; `live/benchmark/summary.ts`. For the increment: `worker/pilot/ledger.mjs`, then `worker.mjs` and `cost.mjs`. The one shared file that changed is `worker/propose.mjs`, split so that both Workers use the same request reading, model call and reply.

## Verification

Every step of CI's main job passes locally, in a clean checkout installed from the lockfile.

| Check | Result |
|---|---|
| Unit tests | 4,942 pass |
| Type checks, contract gates, agent interoperability (4 of 4), artifact and isolation checks | pass |
| Page tests: main site, public Composer, agent | 111, 294 and 91 pass |
| Page tests: experimental, A2UI 0.9.1 and 1.0 | 2,318 pass, 5 skipped as on `main` |
| Page tests: local-only, agent on both builds | 97 and 10 pass |
| The test that failed in CI, unchanged, repeated on the corrected build | 160 of 160, half of them under load. Without the correction, run beside it: 154 of 160 |
| Negative controls: shutdown and ledger, benchmark | 86 of 86 and 51 of 51 caught |
| Production, read only | unchanged, hosted AI off |

The 2,318 are from a run in the working folder, on an experimental build equivalent to the final code's. In the clean checkout, 96 of them were run again: the restore, hosted and sheet files. No assertion, time limit or exclusion was changed.

## Known limits

- Whether the gateway's log returns each call's id can only be seen with a paid call. If it does not, the first reconciliation stops the pilot.
- Generation will pause in ordinary use after any timeout or busy answer, as the brief asks, until the operator runs one command.
- Turning the switch off in the dashboard alone is not a supported shutdown: a version that is still on can be restored inside its window. `close` first avoids this. The cases are in the operator's steps, section 7.

Not for merge before independent acceptance.

https://claude.ai/code/session_013DBMAfWFY5HRH2GhhfeD5P

---
_Generated by [Claude Code](https://claude.ai/code)_
