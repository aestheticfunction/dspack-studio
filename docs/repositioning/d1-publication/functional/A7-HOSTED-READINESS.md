# A7: hosted readiness for Pilot A (H-1 to H-7)

**Sections 1 to 6 were written on 28 December 2026, before any application change.** They hold the owner's decisions, the qualifications
that came with them, and the plan. What was built, and what was found, is from section 7 on.

The accepted assessment: [../a7-model-access-assessment/](../a7-model-access-assessment/A7-MODEL-ACCESS-ASSESSMENT.md) at `92913889`.
Decisions: [A6-DECISIONS.md](A6-DECISIONS.md), section 50. Evidence: [a7-hosted-readiness-evidence/](a7-hosted-readiness-evidence/).

**Nothing here activates, provisions, deploys or pays for anything.** Production is read and not changed.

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

1. A8's verification is complete, RO-2's investigation first in it.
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
is in the ledger, so nothing versioned can. A session is opened only by the operator's act, for one person, one purpose and one model, for at
most three hours. **Closed, revoked and expired are final: a session has no way back to open.** Revoking a person holds for the whole
pilot. If the switch is seen off, every open session is closed.

**What Access does and does not enforce.** Access keeps strangers out and signs the token. It is not enough for revocation: an address is
checked at sign-in only, and by Cloudflare's documentation a revocation takes from some seconds up to a minute, while the token itself stays
valid as a signature until it expires. The brief asks to stop there and present the smallest correction. **The correction is already within
what was authorized**: the session state the brief requires beside the ledger. Revoking there refuses the next request, whatever Access or
the token still says. Both are done, in that order.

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
| H-2 | `HOSTED_AI_UNTIL`, strict UTC, in the future, at most three hours ahead | Absent, malformed, past, too far: off. A rolled-back `on` is off |
| H-3 | Model and gateway from configuration, closed lists; per-model output room and time; a provider's refusal reported as one and not retried | An unlisted model or gateway never reaches the binding. The baseline's request is byte for byte the public Worker's |
| H-4 | The ledger | Each limit refuses before the call, with its own code; concurrent requests never pass a limit; a restart, a deploy or a rollback keeps the state; closed stays closed; failures hold; reconciliation stops and clears as stated |
| H-5 | Refusal codes with words; `/api/models` answers for the caller; the page shows them (experimental build only) | Each refusal a participant can meet says which it is. The default artifact is unchanged |
| H-6 | `wrangler.composer-pilot.jsonc`, a dispatched workflow, a check of the pilot Worker, a check of the configuration | The pilot declares `off`; no `workers.dev`, no previews; only the three bindings; the public checks unmodified in what they assert |
| H-7 | Each gated attempt's failed rules and repair message in the evidence; a benchmark mode choosing model, design system, repetitions and ceiling | A synthetic, unpaid run of the whole plan; the mode refuses to send without the owner's authorization |
| D-11 | `docs/deployment.md` and the comments that repeat it | No text says the gateway's 10 USD rule or the per-client limiter is a limit that has been seen to act |

Then: every workspace test, type check, the three builds, the artifact and isolation checks, and the page suites, unmodified in what they assert.

## 6. Stops

Work stops and returns to the owner if: a control cannot be shown by a test that failed first; an existing assertion would have to be
weakened; the public artifact changes beyond its per-build values; Access or the ledger turns out not to enforce what section 4 says; or the
six hours run out. **An incomplete control is reported as incomplete.**
