# Restricted hosted generation for Pilot A: activation and shutdown runbook

**Prepared on 28 December 2026. Not executed. Not authorized.** It is written for the arrangement the assessment recommends
([A7-MODEL-ACCESS-ASSESSMENT.md](A7-MODEL-ACCESS-ASSESSMENT.md), section 6.4): a separate pilot Worker and hostname behind Cloudflare Access,
with the Worker's own checks. Section 11 says what changes if the owner keeps the single host.

**Most of it cannot be executed today.** Steps marked **(H-n)** depend on implementation that does not exist (assessment, section 11.2).
Where a step uses something that exists, the command is given exactly. Where it uses something to be built, the step says what must be
true, and the implementation's own record will supply the command.

Names used here: **the public Worker** is `dspack-studio-composer` on `composer.aesthetic-function.com`; **the pilot Worker**, **the pilot
host** and **the pilot gateway** are the new ones, named by the owner at decision D-1.

## 0. Preconditions, all of them

| # | Precondition |
|---|---|
| 1 | The owner's recorded decisions D-1 to D-4 and D-8; for a first paid call, D-10 |
| 2 | The implementation increment accepted on independent review, merged, and its CI passed |
| 3 | A8 complete to the extent the owner requires before participants |
| 4 | Credit balance at least the pilot's total plus 5 USD; **automatic top-up not configured** |
| 5 | The onboarding text exists and carries the one-tab rule ([../pilot-a/ONE-TAB.md](../pilot-a/ONE-TAB.md), section 5) and what is sent to the provider (assessment, section 7.3) |
| 6 | Section 2's checks all passed, today |

If any is not met, stop. Do not work round one.

## 1. One-time setup (the owner, in the Cloudflare dashboard)

Done once, with hosted generation off throughout. Each line is a setting the owner makes; nothing in the repository makes it.

**The pilot gateway**

1. Create it. Log collection **off**. Authentication **on**. Caching off. Retries off.
2. Rate limit: 20 requests in 60 s, fixed window. (The shared gateway's 5 is too low for a journey.)
3. A daily budget of 8 USD as the second line behind the Worker's ledger. This is Cloudflare's Policies feature, in beta: once the first
   policy is published, the gateway refuses every request that matches none, so the one policy must cover every request on this gateway.
   It is approximate, and it allows requests if it cannot be evaluated. **It is not the limit; the ledger is.**
4. Leave `ds-ai-gateway` exactly as it is.

**The pilot Worker and host**

5. Deploy the pilot Worker by its dispatched workflow **(H-6)**, with `HOSTED_AI` `off`. Do not connect Workers Builds to it.
6. Confirm in its settings: `workers.dev` disabled; preview URLs disabled; the route's previews disabled; bindings are the AI binding,
   the assets and the ledger, and nothing else.

**Access**

7. A new self-hosted application for the pilot host, the whole hostname. Session duration **4 hours**. HTTP-only cookie **on**.
   One-time PIN as the sign-in method.
8. **One** policy: Allow, by email, listing only the owner at first. No domain rule. No "everyone". **Do not attach the reusable policy
   "Public Demo Access"**: it bypasses Access for everyone.
9. Give the Worker the application's audience tag and the team domain as plain variables **(H-1)**. They are not secrets.

**Records**

10. Write down, outside the repository: the pilot host; the Access application's name; the pilot gateway's name; the version id of the
    pilot Worker with hosted generation off (**the anchor**).

## 2. Checks that cost nothing (before the first activation, and again before each session)

No request in this section reaches a model. Record each result.

| # | Check | Expected |
|---|---|---|
| 1 | The public Worker: `NODE_USE_ENV_PROXY=1 node apps/composer/scripts/verify-hosted-ai-off.mjs` (with read credentials for the account) | Exit 0: active version and newest upload `off`; `/api/models` `["scripted"]`; `/api/propose` 503 `unavailable` |
| 2 | The pilot Worker, the same check **(H-6)** | Active version and newest upload `off` |
| 3 | Anonymous, from a machine with no session: `curl -s -o /dev/null -w '%{http_code}\n' https://<pilot host>/` and the same for `/api/models` and `-X POST …/api/propose` | A redirect to the sign-in page or a refusal from Access each time. **Never an answer from the Worker** |
| 4 | Signed in as the owner, in a browser: `/api/models` | `["scripted"]` only, while the switch is off |
| 5 | The bypass rehearsal, on the pilot host only: attach a bypass policy limited to the owner's own network address, request `/api/models` and an empty `POST /api/propose` without signing in, then detach it | The Worker answers, **without** hosted generation, and refuses the POST for want of an identity **(H-1)**. This shows that a bypassed visitor carries no token |
| 6 | The revocation rehearsal: add a second address of the owner's to the policy; sign in with it; remove it and revoke its session; request `/api/models` in that browser | Sent back to sign-in at once, and the sign-in refused. Note the seconds it took |
| 7 | The expired window: set the switch `on` with an end time one minute ahead **(H-2)**; wait two minutes; signed in, request `/api/models` and an empty `POST /api/propose` | `["scripted"]`; refused as outside the window, `calls: []`. Then set the switch `off` |
| 8 | The rollback onto an expired window: roll the pilot Worker back to check 7's version, by id | Still off. Then roll forward to the anchor |
| 9 | The zero budget: set today's budget to nothing **(H-4)**, open a window of five minutes, signed in, send one real build | Refused as over budget, `calls: []`; the gateway's log shows no request. Close the window; restore the budget |
| 10 | The gateway: its settings read back | As section 1 set them |
| 11 | The credit balance and top-up setting, read | At least the pilot's total plus 5 USD; top-up not configured |

Checks 5 to 9 are done once, and again after any change to the Worker or to Access. Checks 1 to 4, 10 and 11 are done before every session.

## 3. Activating one session

Only for a scheduled, moderated session, by the owner, who is the facilitator.

1. Section 2, checks 1 to 4, 10 and 11. Stop on any failure.
2. Add the participant's address to the Access policy, if it is not there. Confirm the policy lists only people with a session this week.
3. Confirm the participant's allowance for today and the pilot's remaining total **(H-4)**.
4. Note the pilot Worker's active version id. **This is tonight's return point.**
5. In the pilot Worker's variables, set `HOSTED_AI` to `on` and the end time to the session's end, **at most 3 hours ahead (H-2)**. Save.
   This deploys a new version. Do it in the dashboard, never in a configuration file: every file declares `off`, and must.
6. Signed in as the owner: `/api/models` now lists hosted generation; an empty `POST /api/propose` is refused as an invalid request with
   `calls: []`. Anonymous: still stopped by Access (check 3).
7. Check 1 again: **the public Worker is still off.**
8. Before the participant starts: one tab; reload once; say what is sent to the provider.

## 4. During the session

The facilitator keeps open: the pilot gateway's totals (requests, cost, errors), and the Worker's ledger view **(H-4)**.

| Watch | Act |
|---|---|
| Any condition in the assessment's section 11.4, first list | **Section 7, at once.** Do not resume without the owner's decision |
| Two provider errors in a row that are not "busy" | Pause: switch `off`. Resume the same day only if the cause is understood |
| Busy or refused answers at 10% over at least 20 requests | Pause |
| The day's spend at 80% of its budget | Pause for the day |
| A second Composer tab, or a return through browser history | The one-tab protocol: close the extra tab, reload, then continue. Not a reason to stop generation |
| The participant's allowance is used | The page says so. The session continues without generation, or ends |

No deploy to the pilot Worker during a session.

## 5. Shutting down after a session

The end time closes the window by itself. **Do these anyway, and do not skip one because the window has closed.**

1. Set `HOSTED_AI` to `off`. Save.
2. Check 2 of section 2: the pilot Worker's active version **and** its newest upload are `off`.
3. Check 1: the public Worker is `off`.
4. Signed in: `/api/models` is `["scripted"]`.
5. Record: the session's spend from the ledger and from the gateway, and that they agree; the number of builds; any pause and its cause.
6. If this participant has no further session: section 6.

The order of the incident of 26 November was: roll back, check only the active version, remove Access. This section's order is: switch
off, check both versions on both Workers, and leave Access where it is.

## 6. Removing a participant

1. Remove their address from the Access policy.
2. Revoke their session (Access → Users → the person → revoke).
3. From a browser that was signed in as them, or by the Access log: confirm the next request was refused.
4. Record the date. Their ledger entry stays, under its hash; their address is nowhere else.

An address is checked when a person signs in, not at each request. Step 1 without step 2 leaves a live session for up to 4 hours, though
it can generate nothing once the window is closed.

## 7. The emergency stop

Three independent stops. Use the first that is reachable; then do the others.

| | Stop | Effect |
|---|---|---|
| 1 | Pilot Worker → Variables → `HOSTED_AI` = `off` → Save | Hosted generation refuses within seconds |
| 2 | Access → the pilot application → revoke all sessions, and empty the policy | Nobody reaches the Worker |
| 3 | AI Gateway → the pilot gateway → turn on "Require provider credentials" (or delete the gateway) | Every prepaid request through it fails before a model is called |

Then: check 2 and check 1 of section 2; note the time, the gateway's totals and the ledger's; do not resume. Write down what was seen
before anything else is changed.

**Do not roll back as a way of stopping.** A rollback restores the variables of the version it returns to. With the end time in place an
old `on` has expired, but stop 1 is faster and certain.

## 8. Rollback rules

- Roll back only by version id, to the anchor or to a version noted as a return point. Never to "the previous version".
- After any rollback: check 2 and check 1 of section 2, and `/api/models` signed in.
- A rollback does not change the ledger, Access or the gateway.
- The pilot Worker has a Durable Object from its first version. Cloudflare refuses a rollback across a change to it; a change to the
  ledger's class is therefore a forward change only.

## 9. Changing the model

Only by the owner's decision D-6, outside a session. The model's name is a variable, checked against the list in the Worker's code
**(H-3)**. After the change: section 2 in full, then one build by the owner, and the served model on its receipt is the one chosen.

## 10. Ending the pilot

At day 21, at the total budget, or by the owner's decision.

1. Section 5.
2. Empty the Access policy; revoke all sessions. Keep the application, with no one admitted, until the pilot's report is written; then delete it.
3. Set the pilot gateway's rate limit to its lowest, or delete the gateway.
4. Leave the pilot Worker deployed with `HOSTED_AI` `off`, or delete it by the owner's decision. Its configuration keeps `off` either way.
5. Record: total spend from the ledger, the gateway and the credit balance's change; sessions; participants admitted and removed, by
   count; every pause and stop.
6. Check 1 of section 2, one last time.

## 11. If the owner keeps the single host

- "The pilot Worker" and "the public Worker" are the same Worker; the public site is behind Access for the pilot's duration.
- Section 1, steps 5 to 9, become: remove the "Public Demo Access" policy from the existing application (this closes the public site), and
  deploy the experimental build by the existing dispatched workflow, which refuses unless anonymous requests meet the sign-in page.
- The check script runs with `--expect-access`.
- **The ledger's Durable Object would end rollbacks to every earlier version of the production Worker**, the recorded anchor among them.
  Decide that knowingly, or run this arrangement with advisory budgets and no ledger.
- At the end: redeploy the default build, restore public access by the owner's decision, and verify production as after any deploy.

## 12. What this runbook does not do

It does not recruit or invite anyone, publish anything, deploy an authority, enable any agent to act, change a governance rule, or turn
anything on for the public site. It begins nothing: each of those has its own decision.
