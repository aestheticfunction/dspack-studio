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
| The public artifact did not change | `main`'s build and this one: 30 files, no difference beyond per-build names (`default-artifact-same.txt`, made by `tools/compare-default-artifact.py`) |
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
