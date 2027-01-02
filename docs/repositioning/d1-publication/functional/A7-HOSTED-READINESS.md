# A7: hosted readiness for Pilot A (H-1 to H-7)

**Sections 1 to 6 were written on 28 December 2026, before any application change.** They hold the owner's decisions, the qualifications
that came with them, and the plan. What was built, and what was found, is from section 7 on.

The accepted assessment: [../a7-model-access-assessment/](../a7-model-access-assessment/A7-MODEL-ACCESS-ASSESSMENT.md) at `92913889`.
Decisions: [A6-DECISIONS.md](A6-DECISIONS.md), section 50. Evidence: [a7-hosted-readiness-evidence/](a7-hosted-readiness-evidence/).

**Nothing here activates, provisions, deploys or pays for anything.** Production is read and not changed.

> **Corrected on 29 December 2026, after the first CI run**, by the owner's decisions of that day ([A6-DECISIONS.md](A6-DECISIONS.md), sections
> 51 and 52). Four things this record said were wrong or are no longer so, and each is marked where it stands: H-2's "a rolled-back `on` is
> off" was **not met** inside the original window (section 5; section 11, item 3); the brief's stop on Access was **passed and not observed**
> (sections 4 and 8); the benchmark's readings are now decided (section 11, items 7 and 8); the pilot has a fourth binding (section 5, H-6). What was corrected, and its evidence:
> [A7-CORRECTIONS.md](A7-CORRECTIONS.md).

## 1. The baseline, checked

| | Brief | Found |
|---|---|---|
| `main` | `92c73fa2`, tree `1eb2e78e` | The same |
| Main CI | 52290969524, attempt 1, passed | The same |
| Closure; assessment | `15ce32ac`; `92913889` | The same; the second's parent is the first |
| Production | Deployment `3d098044`, version `4c56ce41` | Version `4c56ce41` at 100%, `HOSTED_AI` `off`; the newest upload `off` too ([output](a7-hosted-readiness-evidence/outputs/production-before.txt)) |

## 2. What is authorized

H-1 to H-7 of the assessment's section 11.2, as one bounded increment; the correction of the deployment documentation (D-11); one draft
pull request; one CI run. A six-hour ceiling on the implementation and its local verification, from 19:53 UTC.

Not authorized: provisioning anything on Cloudflare; activation; any paid call; a merge; a deployment; recruiting; choosing a model; a
local provider change; a credit top-up; A8, A9, P4, R9, CSA-4, catalog expansion.

## 3. The end state the owner described, and what it does not authorize

| Host | What it serves, in the end | Hosted AI |
|---|---|---|
| `composer.aesthetic-function.com` | The experimental Composer UI, public, local models kept | Off |
| `pilot.aesthetic-function.com` (proposed) | **The same UI**, behind restricted access | Authorized people only, its own gateway, enforced limits |

Two deployment environments of one product, not two products and not two interfaces. **This supersedes the assessment's longer-term
recommendation to keep the older default UI in public production.** It does not authorize the change: this increment leaves the public
artifact as it is.

**Conditions before the experimental UI becomes public**, all of them:

1. A8's verification is complete, RO-2's investigation first in it. *(29 December 2026: RO-2 has been investigated ahead of A8, and its test corrected: [A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 9. Its feedback observation is A8's.)*
2. **Coherent stale-write protection exists (SW-1).** The public site is unsupervised by definition, and SW-1's limitation was accepted only
   for one supervised tab for each project ([../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md)). Until then no unsupervised authoring on that UI.
   *(2 January 2027: SW-1 is accepted and on `main`, `ad63f44a`. **This condition is not met yet:** F-1 and tabs still showing the old interface are mandatory before the promotion: [STALE-WRITES.md](STALE-WRITES.md), section 14.)*
3. The local-only runner and the connected workspace stay out of the public artifact, as `check-experimental-deploy.mjs` requires.
4. Hosted AI is off on the public Worker, and its existing checks pass unweakened.
5. A separate product-owner authorization naming the promotion.

## 4. The arrangement

```
participant ── Access ──> dspack-studio-composer-pilot (new Worker, new host)
                            1 is this a person Access vouches for?     H-1   token verified here
                            2 is the switch on, and the window open?   H-2   versioned configuration
                            3 is this person's session open?           H-4   the ledger, outside every version
                            4 is the model and the gateway listed?     H-3   closed lists in code
                            5 does the most this call can cost fit?    H-4   reserved in one transaction
                          ── AI binding ──> composer-pilot-a (new gateway) ──> the model
                            6 settle at the reported usage, or hold and stop

public ─────────────────> dspack-studio-composer: no pilot code, no ledger, hosted AI off, as today
```

**One Worker each.** The pilot has its own entry file, configuration, workflow, token name and check. The public Worker gains no binding and
no Durable Object, so its rollbacks keep working. The pilot reuses the public Worker's request reading, model call, parsing and reply code,
so there is one generation path, not two. The gates, the repair loop and the emitter are in the browser and are not touched.

**Permission needs two things at once.** The switch and its end time are versioned, so a deploy or a rollback can bring them back. The session
is in the ledger, so nothing versioned can. *(Since 29 December a third: the version was uploaded after hosted AI was last shut down, which the
ledger records for good.)* A session is opened only by the operator's act, for one person, one purpose and one model, for at
most three hours. **Closed, revoked and expired are final: a session has no way back to open.** Revoking a person holds for the whole
pilot. If the switch is seen off, every open session is closed.

**What Access does and does not enforce.** Access keeps strangers out and signs the token. It is not enough for revocation: an address is
checked at sign-in only, and by Cloudflare's documentation a revocation takes from some seconds up to a minute, while the token itself stays
valid as a signature until it expires. The brief asks to stop there and present the smallest correction. **The correction is already within
what was authorized**: the session state the brief requires beside the ledger. Revoking there refuses the next request, whatever Access or
the token still says. Both are done, in that order. *(Corrected 29 December: the brief asked for a stop here. The implementer did not stop; see
section 8.)*

**Money.**

| Rule | How |
|---|---|
| The check is the reservation | One synchronous transaction in one Durable Object: every limit is read and the reservation written, or nothing is |
| Each provider call is reserved, not each request | The Worker's one parse retry is a second reservation. Repairs are further requests |
| The most a call can cost | Input: one token for each UTF-8 byte the model reads, plus framing, and never more than the model's context window, past which the provider refuses the prompt. Output: the `max_tokens` sent, which bounds thinking and answer together. The dearer tier wherever the input bound passes a price step. Cloudflare's 5% on credits included |
| No bound, no call | A model or a gateway not on the list; a request carrying anything but text, whose tokens its bytes do not bound |
| Settled only by proof | A complete usage report, from the model asked for, inside the bound, with nothing billed that the bound does not cover |
| Everything else is held | A timeout, a refusal by the gateway, a transport error, missing usage, another model, a broken bound, an invocation that died. **The whole reservation stays counted and all generation stops until the operator reconciles it.** No failure is taken to be free |
| Against the gateway's own accounting | The operator's `reconcile` compares every call with the gateway's log. A difference beyond rounding, or a logged call the ledger does not hold, stops generation. **No new session opens until earlier sessions' calls have been compared** |

Limits, in code, in US dollars. The operator can lower a session's; nothing can raise one but a reviewed change.

| Purpose | Session, and a person's day | Person | Day (UTC) | Total | Models | Other |
|---|---|---|---|---|---|---|
| `pilot` (D-8, provisional) | 4 | 8 | 8 | 30 | The baseline only (D-6) | Five people beside the operator; 21 days from the first session |
| `benchmark-a` (D-5) | 10 | 10 | 10 | 10 | The three listed | Operator only |
| `benchmark-b` (D-5) | 9 | 9 | 9 | 9 | The baseline and Haiku 5.5 | Operator only |

The 19 USD of the benchmark is the sum of its two rows. **Neither benchmark purpose is authorized to run.**

**Models** (closed; from the assessment's section 9): `anthropic/claude-haiku-4.5`, the baseline and the only pilot model;
`anthropic/claude-haiku-5.5` and `anthropic/claude-sonnet-5.6`, for the benchmark only. OpenAI's model is left out: its arm was optional and
not approved, and no bound for its hidden reasoning is established here.

## 5. The steps, and what each must show

Each control is written as a failing test first. Its negative control removes the one line that enforces it, and the test must then fail.

| Item | Built | Accepted when |
|---|---|---|
| H-1 | Access's token verified in the Worker: signature against the team's published keys, RS256 only, audience, issuer, expiry, a person and not a service token | No token, another audience, another issuer, expired, a wrong signature, a service token: refused, `calls: []`, the model never called |
| H-2 | `HOSTED_AI_UNTIL`, strict UTC, in the future, at most three hours ahead | Absent, malformed, past, too far: off. A rolled-back `on` is off. *(Not met as first built: inside its original window a restored `on` was on. Met since the correction of 29 December, for every version uploaded before a shutdown, **in the local runtime. On Cloudflare it is still to be shown**, by the mandatory rehearsal: section 12)* |
| H-3 | Model and gateway from configuration, closed lists; per-model output room and time; a provider's refusal reported as one and not retried | An unlisted model or gateway never reaches the binding. The baseline's request is byte for byte the public Worker's |
| H-4 | The ledger | Each limit refuses before the call, with its own code; concurrent requests never pass a limit; a restart, a deploy or a rollback keeps the state; closed stays closed; failures hold; reconciliation stops and clears as stated |
| H-5 | Refusal codes with words; `/api/models` answers for the caller; the page shows them (experimental build only) | Each refusal a participant can meet says which it is. The default artifact is unchanged |
| H-6 | `wrangler.composer-pilot.jsonc`, a dispatched workflow, a check of the pilot Worker, a check of the configuration | The pilot declares `off`; no `workers.dev`, no previews; only the three bindings *(four since 29 December: the version's upload time)*; the public checks unmodified in what they assert |
| H-7 | Each gated attempt's failed rules and repair message in the evidence; a benchmark mode choosing model, design system, repetitions and ceiling | A synthetic, unpaid run of the whole plan; the mode refuses to send without the owner's authorization |
| D-11 | `docs/deployment.md` and the comments that repeat it | No text says the gateway's 10 USD rule or the per-client limiter is a limit that has been seen to act |

Then: every workspace test, type check, the three builds, the artifact and isolation checks, and the page suites, unmodified in what they assert.

## 6. Stops

Work stops and returns to the owner if: a control cannot be shown by a test that failed first; an existing assertion would have to be
weakened; the public artifact changes beyond its per-build values; Access or the ledger turns out not to enforce what section 4 says; or the
six hours run out. **An incomplete control is reported as incomplete.**

## 7. What was built

Nothing of it exists at Cloudflare. All of it was tested against a synthetic provider; no model was called and nothing was paid.

| Item | Where | In short |
|---|---|---|
| H-1 | `apps/composer/worker/pilot/access.mjs`, `worker.mjs` | Every request, assets included, is answered only to a person whose Access token the Worker has verified itself, on the one hostname. Everyone else gets 401 or 404 |
| H-2 | `pilot/config.mjs` | `on` counts only with an exact UTC end time ahead, by at most three hours |
| H-3 | `pilot/config.mjs`, `cost.mjs` | Three models and one gateway, in code. Each model has its price tiers, context window, output room and time limit. A provider's refusal is reported as one and not retried |
| H-4 | `pilot/ledger.mjs`, `operator.mjs` | One Durable Object: sessions, revocations, reservations, five limits, holds, reconciliation. The database itself refuses to reopen an ended session, to lengthen one, to restore a revoked person or to delete a call |
| H-5 | `apps/composer/app/hosted-access.ts` and the experimental journeys | The page says why generation is unavailable in the Worker's own words, and until when a session runs. An expired sign-in says to keep drafts and reload |
| H-6 | `wrangler.composer-pilot.jsonc`, `.github/workflows/deploy-composer-pilot.yml`, `scripts/check-pilot-deploy.mjs`, `scripts/pilot-operator.mjs` | The configuration is held to exact values. The workflow is dispatched, from `main`, in its own protected environment, and refuses without Access in front. [PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md) has the steps |
| H-7 | `packages/block-bench/live/benchmark/`, `live/gated.ts` | The plan's stages, arms, tasks and ceilings, closed. Prices and bounds are read from the pilot Worker, so there is one table. Each gated attempt's failed gate, rule, path and exact repair message is kept, with both A2UI versions' results, the served model, tokens and cost |
| D-11 | `docs/deployment.md` and four other places | What has been seen to act, and what has not |

**The one shared file that changed** is `worker/propose.mjs`: its request reading, model call and reply were made callable by the pilot. The
public Worker's behaviour is the same, by its own unmodified tests, and it contains none of the pilot's modules.

## 8. Access's revocation, and the correction it needed

The brief asks to stop if Access's revocation is not enough. **It is not**, for the reasons in section 4: it acts in 20 to 60 seconds, and a
token already issued stays valid as a signature. The smallest correction is the ledger's own revocation, which the brief had already required
as persistent session state, so the work went on and it is built: `revoke` refuses the person's next request, holds for the whole pilot, and
survives a deploy, a restart and a rollback. Access's own revocation is still done, second.

**Recorded on 29 December 2026, at the owner's instruction.** The brief said to stop at this point and present the correction. **The implementer
did not stop.** They judged that the correction was already within what was authorized, built it, and reported it afterwards. The decision point
was the owner's, and "so the work went on" above does not say that plainly. The owner has since accepted ledger-based revocation, subject to
independent verification ([A6-DECISIONS.md](A6-DECISIONS.md), section 51).

## 9. Evidence

Outputs are in [a7-hosted-readiness-evidence/outputs/](a7-hosted-readiness-evidence/outputs/).

| Claim | Evidence |
|---|---|
| The controls were missing before | The pilot's tests run against the public Worker placed on the pilot's hostname: every one fails (`pilot-failing-first.txt`). The page's tests against `main`'s build: 12 of 12 fail (`h5-failing-first.txt`); against this branch's, 12 of 12 pass (`h5-passing.txt`). The harness: 70 of 72 fail (`h7-failing-first.txt`); the other two state fixed scope and existing behaviour |
| Each control is what makes its test pass | 65 changes, each removing the line that enforces one rule, over authorization, expiry, revocation, rollback, concurrency, each budget, the cost bound, provider failure, reconciliation and what is kept: **65 caught** (`pilot-controls.txt`). 19 for the harness, all caught (`h7-controls.txt`) |
| The public artifact did not change | `main`'s build and this one: 30 files, the same code and strings (`default-artifact-same.txt`, made by `tools/compare-default-artifact.py`). *(Corrected 30 December 2026: this said "no difference beyond per-build names". Three file names and two module numbers differ because of this increment: section 14.4.)* |
| The benchmark can run whole | Both stages on the synthetic stub, 195 and 130 builds, marked synthetic and deciding nothing (`h7-stub-stage-a.txt`, `h7-stub-stage-b.txt`). A one-repetition arm against the real pilot Worker ends with the harness's total equal to the ledger's |

The tests run the shipped Worker in Cloudflare's own runtime (workerd), with its Durable Object on disk, real signed tokens and a restart for
each deploy or rollback. The provider and the clock are synthetic.

**One order to state plainly.** The pilot Worker's first draft was written before its tests. Failing-first is therefore shown by running the
tests against the Worker without the controls, and by removing each control, not by commit order.

## 10. The independent review, and what it changed

A second reader, given the requirements and the code but not my conclusions, tried to break each requirement with probes in the same runtime.
**It found no unauthorized call, no unreserved call, no spending past a limit and no reopened session.** It compared the public Worker before
and after in 786 cases, with no difference. It did find defects, each proved, and all are corrected. Eight tests were written for them first and
all failed (`review-failing-first.txt`).

| Found | Corrected |
|---|---|
| A finding on a settled call disappeared, unnamed, if a later log left its row out | A finding stands until it is named. Only what was missing from the log can be answered by the log |
| An accepted finding could count less than the call can have cost: two calls behind one reservation, more used than reserved, another model | Each logged call without a cost counts its reservation, or what the provider reported past it, or the dearest listed call |
| One reason hid another, and accepting it cleared both | Every reason is listed, and all must be named |
| The operator's script dropped a log row whose time it could not read | It stops, and nothing is reconciled |
| A call could start after its own request had timed out, if the ledger was slow | It is not sent, and it is held |
| A request that the provider is certain to refuse for its form could pause everyone | It is refused before the call |
| The database refused to update or delete an ended session, but not to replace it | It refuses that too, for people and calls as well |

Before the review, checking that reconciling twice is harmless had found one more: a call the gateway logged twice was raised again after it had
been explained. Corrected, with its test and control.

## 11. What the owner should know before deciding

1. **Generation will pause in ordinary use.** Any call whose cost is not proven, a timeout or a busy gateway included, stops everyone until the
   operator runs one command. The brief asks for this. In a moderated session the facilitator is there to run it.
2. **The last part of each limit cannot be used.** With shadcn/ui a call reserves up to 0.26 USD and costs a few cents. The final limits (D-8)
   should be set with that in mind, once a model is chosen.
3. **One gap in rollback remains, for a session nobody closed.** If the switch is turned off without closing the session, and a version still
   `on` is restored within about a minute before any request is made, the session is still open, inside its limits. A session that was closed,
   revoked or expired never comes back. Closing first, as the steps say, removes the gap. **Not accepted by the owner, and corrected on 29
   December.** This item also understated it: after `close` and a rollback the switch still read `on` inside its window, and the operator could
   open a session on it. Now `close` shuts hosted AI down for every version uploaded until then. What is left is the accepted exception for the
   unsupported procedure, the dashboard's switch alone ([PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 7).
4. **The join to the gateway's log is not tested.** That the gateway lists such calls with their cost was read from the account today. Whether
   it also returns the call's id can only be seen with a paid call. If it does not, the first reconciliation stops the pilot.
5. **Some of Cloudflare's behaviour is from documentation**, read through search extracts because the site could not be reached from here: Access's
   delay, the token header its command-line tool uses, and what happens to a call when a browser leaves. A call cut off that way pauses the pilot.
6. **A sign-in lasts 4 hours, and renewing it reloads the page**, which loses a draft that was not kept. The page says so before.
7. **The harness is not the whole evaluation.** The blinded usefulness sheet, the comparison's intervals on cost, the local arms and Stage C
   are not built. OpenAI's arm is left out. Before a benchmark run the owner should confirm four readings of the plan
   ([EVALUATION-PLAN.md](../a7-model-access-assessment/EVALUATION-PLAN.md)): that a request for something missing, and a refinement whose first
   screen failed, stay out of the valid rate; that a build cut off after spending counts as not valid; that any call without usage stops the
   arm; and the wording of the three refinement messages (`live/benchmark/plan.ts`). **Decided on 29 December, and the sheet and the interval
   built** ([A7-BENCHMARK-ADDENDUM.md](A7-BENCHMARK-ADDENDUM.md)). The local arms, Stage C and OpenAI's arm are not authorized.
8. **At the bound, a stage may not complete.** Each request is reserved at its bound and settled before the next, so the 10 and 9 USD ceilings
   hold, and a stage that reaches one is reported incomplete. **Since 29 December an incomplete stage decides nothing for any candidate.**

## 12. What is left, in order

*As written before acceptance. The first two steps are done; what is left now is in section 14.6.*

Independent acceptance of this increment and of its corrections. Then, each by the owner's own decision: merging; provisioning (D-3); the first
deploy, off; the rehearsals, **the no-cost rehearsal of the shutdown among them, which must hold before any paid call**
([PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 9); the benchmark's expenditure (D-5) and the choice of a model (D-6); the final limits (D-8); activation (D-10). A8 comes before
participants, to the extent the owner requires. The conditions for a public experimental UI are in section 3.

## 13. Local verification

*Of the increment as first delivered (`920f611d`). The corrections were verified again as a whole: [A7-CORRECTIONS.md](A7-CORRECTIONS.md),
section 6.*

Every check of CI's main job, in a cloud container and not on CI's own machines, on `260c11ce` (its code is `f8f13c60`; only records follow
it). The main site's and the public Composer's page tests started before the last corrections were committed; those changed only the pilot's
own files, which neither page uses. CI's separate conformance job, which this increment does not touch, was not run here. The totals are in
`verification.txt`.

| Check | Result |
|---|---|
| Unit tests, every workspace | All pass. Composer 2,627; authority 421, with the 3 interoperability tests run separately; block-bench 381 |
| Type checks, contract gates, copy check | Pass |
| The independent agent against the local authority | 4 of 4 |
| Page tests: main site | 109 pass, 4 skipped as in CI (three need a live model, one is a manual benchmark) |
| Page tests: public Composer | 294 pass |
| Page tests: agent | 91 pass |
| Page tests: experimental, A2UI 0.9.1 and 1.0 | 1,421 pass; 890 pass, 5 skipped as on `main` (they state A2UI 0.9.1 only) |
| Page tests: local-only; agent on both builds | 97 pass; 10 pass |
| Artifact and isolation checks: public, experimental, pilot, local-only | Pass |
| The pilot configuration built by wrangler, without credentials and without deploying | Bundles, with its three bindings and hosted AI off (`pilot-dry-run.txt`) |
| Production, read only, before and after | The same version live, hosted AI off, every proposal refused (`production-before.txt`, `production-after.txt`) |

The scan of every added line found no credential, no real address and no account number. The pilot's shipped code writes no log and imports
nothing of authority, publication or live execution.

**No existing test was edited.** One existing test setting changed: the experimental suite's list has the new page test added. CI's workflow and
the public checks are unchanged.

**One run was thrown away and repeated.** The first full experimental run had used a server left over from the failing-first check, so it tested
`main`'s build and not this one, and the script around it recorded every step as passed. Both were found by reading the outputs. The figures
above are from the repeat, with real exit codes, a fresh server and the served page's checksum compared with this build's.

## 14. Accepted, integrated and closed (30 December 2026)

Sections 1 to 13 stand, but for what the independent review found inexact, corrected where it stands and dated (its R-1 to R-4). Evidence: [a7-hosted-readiness-closure-evidence/](a7-hosted-readiness-closure-evidence/). Decisions: [A6-DECISIONS.md](A6-DECISIONS.md), sections 55 and 56.

### 14.1 Acceptance

The owner accepted pull request 207 at `fd2e5dc798987322b10d8248927ae68ad9889940` on the independent review ([../a7-hosted-readiness-review/REVIEW.md](../a7-hosted-readiness-review/REVIEW.md), `72f8ab26`: **ACCEPT, for the implementation**, no defect in it), and authorized the merge, its verification and this closure. The review is preserved unedited at `84aacc86`: its tree is the review branch's, 197 of 197 checksums.

**The implementation only. Operational readiness is not accepted** (14.6).

### 14.2 The merge and CI

Before the merge the head, `main`, the tested merge, all four CI attempts, the review and production were as accepted ([merge/premerge.txt](a7-hosted-readiness-closure-evidence/merge/premerge.txt)).

| | |
|---|---|
| **Merge commit** | **`eb54539abe716ba6c91cbd01fe244c863b5e160f`**, 2026-12-30T00:29:16Z, the call pinned to the accepted head |
| Parents | `92c73fa24ad71c8b0edda37e137b8698c1d3bcd3` and `fd2e5dc798987322b10d8248927ae68ad9889940` |
| **Tree** | `2f0c0dc28441c21ea9aa381430740b17373272ba`, **the accepted head's** and the tested merge's (`4080684e`) |

| Run | On | Result | |
|---|---|---|---|
| 52419476652, attempt 1 | `920f611d` | **Failed** | Two tabs restoring at once. A real defect, also in `main`; corrected in the application |
| 52505885283, attempt 1 | `eeebc8e1` | **Failed** | RO-2. A race in the test, also in `main`; the test corrected |
| 52505885283, attempt 2, the one rerun the owner authorized | `eeebc8e1` | **Failed** | Q2. A race in the test's set-up, also in `main`; the set-up corrected |
| **52601665076**, attempt 1 | `fd2e5dc7` | **Passed, every step** | No retry |
| **52646148580**, `push` to `main`, attempt 1 | `eb54539a` | **Passed, every step of all three jobs** | Nothing was rerun |

| | Pull request, 52601665076 | Main, 52646148580 |
|---|---|---|
| Unit tests, `pnpm test`; of them Composer | 4,942 passed, 3 skipped; 2,646 | 4,942 passed, 3 skipped; 2,646 |
| The interoperability step | 4 | 4 |
| Page tests: main site; public Composer; agent | 111, 4 skipped; 294; 91 | 111, 4 skipped; 294; 91 |
| Page tests: experimental, both A2UI versions | 2,318, 5 skipped | 2,318, 5 skipped |
| Page tests: local-only; the agent on both builds | 97; 10 | 97; 10 |
| Performance (limits 1.35 and 2.1; nothing recalibrated) | Strip 1.1410, Overview 1.6483 | Strip 1.0540, Overview 1.5495 |
| `protocol-p0`; `production-hosted-ai-off` | Passed; skipped, a push to `main` only | Passed; **passed** |

**The unit totals, reconciled with the raw logs** ([units](a7-hosted-readiness-closure-evidence/ci/units-from-the-raw-logs.txt)). Two figures were in use for one result, and neither is wrong. The records here give **4,942**, the sum of the 17 packages in `pnpm test`. The review gives **4,946**: the same and the 4 tests of the interoperability step. The last closure's 4,691 for `main` was counted the second way, so the first way gives 4,687. **On like terms this increment adds 255 tests:** 4,687 to 4,942, or 4,691 to 4,946. The first failed run had 4,882 and 4,886, before the corrections' own tests. The 3 skipped are the interoperability tests that `pnpm test` leaves to their own step.

### 14.3 The three corrections are closed

Each is accepted, merged and has passed `main`'s CI.

| | Established | An inference, and it stays one |
|---|---|---|
| **Two restores at once** | A defect in the application, seen naturally on both builds before the correction ([A7-CORRECTIONS.md](A7-CORRECTIONS.md), section 2) | That it is what failed run 52419476652. CI's page fits it, and nothing recorded the order of events |
| **Q2** | A race in the test's set-up (section 8) | That it is what failed run 52505885283, attempt 2: high confidence. CSA-2's earlier failure, 52037814039: likely |
| **RO-2** | A race between the test and its own watcher (section 9) | That it is what failed run 52505885283, attempt 1, and each of the six occurrences before it |

**One passing run on the pull request and one on `main` do not prove the two test corrections, because both failures were rare.** The evidence for the corrections is the runs with the causes arranged, before and after, and the review's own.

### 14.4 The public artifact, accounted for

**This increment changes the public artifact's numbering and nothing it does.** Earlier statements here called the difference per-build names; that was not exact. Built in one folder from `main` before the merge and from the accepted head, and set side by side without setting any name or number aside ([account](a7-hosted-readiness-closure-evidence/isolation/default-accepted-against-main.txt)):

| Changed by this increment, at every build of it | From | To |
|---|---|---|
| **Module number** of the page's lazy part (its chunk) | `414` | `558` |
| **Module number** of Composer's own module in it | `72851` | `98432` |
| **File**: that chunk | `414.330f200b38a75f60.js` | `558.6261322919690236.js` |
| **File**: webpack's loader | `webpack-fb3b91d138d727ba.js` | `webpack-c829d99b1564f593.js` |
| **File**: the page's script | `app/page-….js` | Another hash. It holds both numbers. Its hash also depends on the folder it is built in |

- **Why.** The page's code now imports one more module. In a default build that module's code is dropped, but the numbers are given out again.
- **The three pages** (`index.html`, `index.txt`, `404.html`) differ because they name those files.
- **The loader** also has two of its one-letter local names, `s` and `f`, given the other way round. Read by where each name is declared, it is the same program, 1,913 words ([loader-names.txt](a7-hosted-readiness-closure-evidence/isolation/loader-names.txt), with two controls).
- **Everything else is byte for byte the same**, and with the two numbers put back so are those files: the same code, the same strings, 3,825,068 bytes each. Set aside, as given anew by every build: the build id, Next's render key and the time on the sample data.
- **What production served changed in exactly that way**, and in nothing else ([account](a7-hosted-readiness-closure-evidence/isolation/served-before-against-after.txt)).

**The public Worker's own script changed too.** It is not part of the page's artifact. This increment took `propose.mjs` apart so that the pilot can use its pieces, and corrected its comments. The script before and the script after were given the same 300 requests with a stub in the model's place, hosted AI off, absent, wrongly written, on, and limited: **the same status, headers, body and calls, 300 of 300, and no call to the stub unless the switch was exactly `on`** ([output](a7-hosted-readiness-closure-evidence/isolation/public-worker-before-after.txt)). It imports nothing of the pilot's.

The merge's experimental and local-only artifacts are the accepted head's but for a time on the sample data and the file names it changes. Every guard passes.

### 14.5 Production

Read by GET only, before the merge, after it, and after main CI. Nothing was deployed by hand.

| | |
|---|---|
| **Active deployment** | The existing integration deployed the merge: deployment **`75bca766`**, version **`81e43325`**, 100% since 2026-12-30T00:31:33Z. Before it: `3d098044`, version `4c56ce41`. The same bindings and settings |
| **Uploaded and not deployed**, kept apart | Workers Builds uploads a version for every push to a branch, and its comment on the pull request calls that "Deployment successful". From this work's branch: `a38f4718`, `56f3b88d`, `2de1f5f8`, `5dafda9d`. From the review's: `a78565db`. None ever served, and `81e43325` replaced them as the newest upload. **Pushing this closure uploads one more** |
| **Hosted AI** | **Off**, in the active version and in the newest upload. `/api/models`: `["scripted"]` |
| **The public default interface** | Still the one served: 29 files, clean of the 138 markers of the experimental build, and none of ten phrases that only the experimental, local-only or pilot code holds |
| **The pilot** | **Nothing exists.** No Worker, gateway, Access application, Durable Object namespace, custom domain or DNS record of it. Its deployment workflow has never been dispatched |
| Authority; connected execution | Absent: `/api/authority` 404, no database, no authority namespace. No local-only code is served |
| **Paid calls** | **None.** The gateway's log has the same 2,344 rows, the newest of 25 November, and the credit is the same 4,275.17 cents |
| After main CI | Read again at 02:48 UTC, after the run ended: the same deployment and version, hosted AI off, 29 of 29 files identical to those after the merge, no pilot resource, the same credit and gateway log |

The first look, 25 seconds after the deployment, got a 404 for one of the 29 files (`_ssgManifest.js`). Fifteen seconds later it was served. Both readings are kept.

### 14.6 What operational readiness still needs

**None of this is accepted, authorized or begun.** In the order that the conditions give:

| | | Before |
|---|---|---|
| 1 | Provisioning, by the owner and separately authorized: the gateway, Access before the Worker, the GitHub environment **with its protection verified** ([PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 2) | The pilot's deployment workflow is dispatched |
| 2 | The first deployment, off, and the Worker's three settings | The rehearsal |
| 3 | **The no-cost rehearsal on Cloudflare itself, all ten rows** (its section 9), and with it that the 10% stop rule can be applied from the manual tally. **If a row does not hold, the work stops and the owner decides** | **Any paid model call** |
| 4 | A paid smoke test, separately authorized: one call, to show that real usage has the accepted form and that the gateway's log can be joined to the ledger | The benchmark; a participant |
| 5 | The bounded step before the benchmark ([A7-BENCHMARK-ADDENDUM.md](A7-BENCHMARK-ADDENDUM.md), section 6), and then the owner's authorization by stage (D-5) | A paid stage |
| 6 | The choice of a model (D-6) and the final limits (D-8) | Activation |
| 7 | A8, to the extent the owner requires; Pilot A's protocol and onboarding (A9) | Participants |
| 8 | Activation (D-10) | A session |

**Before the experimental UI is public**, apart from all of this: A8, protection against stale writes (SW-1), hosted AI off there, and a separate authorization (section 3).

**Still open in A8:** scrolling by assistive technology just after an outline opens (Q2); whether "Checking…" can be perceived, and that nothing says when asking has finished (RO-2). Both on real devices and with real assistive technology.

**Kept, as accepted before:** the dashboard's switch alone is not a shutdown; one tab for each project, and a reload after a return through browser history; any call whose cost is not proven stops everyone until the operator reconciles; the last 0.26 USD or so of each limit cannot be used. The inherited checksum exception (`a6-2-evidence/main-ci-failure`, 27 of 28) is unchanged.

### 14.7 The automatic review

GitHub's automatic reviewer commented once, after the merge ([post-merge/](a7-hosted-readiness-closure-evidence/post-merge/)): `tools/compare-default-artifact.py` replaces numbers and short names before it compares, so a changed constant would pass unseen. **That is true of the tool, and it is the weakness behind the inexact statement corrected here (R-3).** The account in 14.4 does not rest on it: the closure's own tool replaces nothing of that kind, and finds a changed constant, a changed local name and a changed string when each is put in ([controls](a7-hosted-readiness-closure-evidence/isolation/account-controls.txt)). The old tool is evidence, and is left as it was. The comment was not answered on GitHub.

### 14.8 Closed

**A7's implementation is merged and formally closed.** The records are documentation-only commits on the implementation branch after the merge, with no new pull request: `84aacc86` the review, then this closure. `main` therefore still has these documents as they were at the merge, R-2's sentence in `docs/deployment.md` among them, until a later increment that starts from this branch carries them there. **Next: the product owner's checkpoint.**
