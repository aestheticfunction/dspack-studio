# Pilot A: how the operator runs it

**Prepared on 28 December 2026 with the hosted-readiness increment. Not executed, and not authorized.** Provisioning, deploying, activating,
paying and inviting people are each a separate decision of the owner. The increment itself: [A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md).

This gives the commands for the steps the accepted runbook left to the implementation
([../a7-model-access-assessment/RUNBOOK.md](../a7-model-access-assessment/RUNBOOK.md)). That runbook's preconditions (its section 0), its
rehearsals and its record-keeping still apply. Where the two differ, this one describes what was built.

## 1. What decides whether a person can generate

All of these at once. Any one missing, and the request is refused before a model is called.

| | Decided by | Survives a deploy or rollback |
|---|---|---|
| Cloudflare Access admits them, and the Worker verifies Access's token itself | Access's policy; `ACCESS_ISSUER`, `ACCESS_AUD` | The policy, yes |
| The switch is `on` and its end time is ahead, by at most 3 hours | `HOSTED_AI`, `HOSTED_AI_UNTIL` | No. A deploy sets it off; an old `on` has ended |
| **Their session is open** | The ledger, by the operator's `open` | Yes. Closed, expired and revoked are final |
| No call is unexplained | The ledger | Yes |
| The most the call can cost still fits every limit | The ledger | Yes |

## 2. One-time setup, in the owner's hands

Only after the owner authorizes provisioning. Hosted AI stays off throughout.

1. **The gateway** `composer-pilot-a`: log collection off, authentication on, caching off, retries off, 20 requests in 60 s with a fixed
   window, and a daily budget of 8 USD as a second line. The name is fixed in code; another name is refused.
2. **Access, before the Worker.** A self-hosted application for the whole of `pilot.aesthetic-function.com`: one-time PIN, session 4 hours,
   HTTP-only cookie, **one** Allow policy listing the owner's address. Do not attach the reusable "Public Demo Access" policy. It takes
   effect before there is a Worker, because the zone's wildcard record already sends every name to Cloudflare, and the deploy workflow refuses
   to run without it.
3. **GitHub:** an environment `composer-pilot` with the owner as required reviewer and `main` as its only branch; its secret
   `CLOUDFLARE_API_TOKEN_PILOT` (a new token: this Worker, and the zone's routes); its variable `CLOUDFLARE_ACCOUNT_ID`.
4. **The first deploy:** dispatch `deploy-composer-pilot` with `deploy-composer-pilot` and `first deploy`. It deploys with hosted AI off and
   checks that.
5. **The Worker's three settings,** in the dashboard: `ACCESS_ISSUER` (`https://<team>.cloudflareaccess.com`), `ACCESS_AUD` (the
   application's audience tag), and `PILOT_OPERATOR` (the owner's address; type Secret, so that reading a version does not show it). Until
   the first two are set the Worker answers nobody. They are kept by later deploys and are never put in this repository.
6. Do not connect Workers Builds. Record the version id: the anchor.

## 3. The operator's commands

On the owner's machine, with `cloudflared` installed: `cloudflared access login https://pilot.aesthetic-function.com`, once for each 4 hours.

```bash
node apps/composer/scripts/pilot-operator.mjs status
node apps/composer/scripts/pilot-operator.mjs open --email ADDRESS --code P1 --minutes 90
node apps/composer/scripts/pilot-operator.mjs close                  # every open session; or --code P1
node apps/composer/scripts/pilot-operator.mjs revoke --code P1       # that person, for the whole pilot; or --email ADDRESS
node apps/composer/scripts/pilot-operator.mjs reconcile              # needs CLOUDFLARE_API_TOKEN (AI Gateway: Read) and CLOUDFLARE_ACCOUNT_ID
node apps/composer/scripts/pilot-operator.mjs end --confirm "end the pilot"
```

A code is a letter and one or two digits. It stands for the person in every record; the ledger keeps a salted digest of their address and
never the address. `open --limit-usd 2` gives a session less than its 4 USD; nothing gives it more.

## 4. One session

**Before.** All of the runbook's section 2 that it asks for before every session. In commands:

```bash
node apps/composer/scripts/verify-hosted-ai-off.mjs                  # the public Composer is off
node apps/composer/scripts/check-pilot-deploy.mjs --access=after     # strangers meet the login
node apps/composer/scripts/check-pilot-deploy.mjs --off              # the pilot is off
node apps/composer/scripts/pilot-operator.mjs reconcile              # earlier calls agree; needed before a session opens
```

**Open.** In the dashboard, in one save: `HOSTED_AI` = `on`, and `HOSTED_AI_UNTIL` = the session's end in UTC, as `2027-01-20T15:30:00Z`, at
most 3 hours ahead. **Wait a minute**, until `status` says `on` is true twice in a row. Then `open`. Then `status`: one session is open and
`paused` is false. The person reloads Composer. (While the new version spreads, a request may still reach the old one, which is off, and that
closes every open session for good. It costs nothing, but the session must then be opened again.)

**During.** `status` shows each session's spending and whether generation is paused. No deploy during a session.

**Close, in this order.** The order matters: a session closed first cannot come back, whatever happens to the switch.

1. `close`.
2. In the dashboard: `HOSTED_AI` = `off`.
3. `check-pilot-deploy.mjs --off`, then `verify-hosted-ai-off.mjs`.
4. After five minutes: `reconcile`. Record the spending from `status`.

## 5. When generation pauses

**Any call whose cost is not proven stops everyone**: a timeout, a provider error, a busy gateway, an answer without complete usage, a Worker
that died in the middle. Its whole reservation stays counted. This is what the owner asked for, and it will happen in ordinary use. The page
says that generation is paused and that nothing the person did caused it.

`reconcile` reads the gateway's log and compares it, call by call:

| Result | What it means | Then |
|---|---|---|
| `paused: false` | Every unclear call was found in the log. A successful one now counts at its logged cost. A failed one keeps its whole reservation unless the log shows a cost | Go on |
| `waiting` above 0 | The gateway has not listed a call yet | Repeat after a few minutes |
| A finding | The ledger and the gateway disagree | **Stop. Find out why before anything else** |

| Finding | |
|---|---|
| `not-logged` | The gateway has no such call after five minutes |
| `cost-not-logged`, `cost-differs` | It has the call without a cost, or with another one |
| `logged-twice` | One reservation, two calls: the gateway retried |
| `other-model`, `over-bound`, `other-billing` | Another model served, more was used than the bound allows, or something was billed at another rate |
| `unrecorded` | A call that nobody reserved: something else is using this gateway |

A finding is cleared only by its full name, after its cause is written down: `reconcile --accept not-logged:<call id>`. A call with two
findings needs both named in one command. It is then counted at the most it can have cost; where another model or another rate was billed and
the log shows no cost, that is the dearest call any listed model can make, about 2.37 USD. There is no way to clear all of them at once, and a
later log does not clear one, except that a row or a cost that was missing may arrive.

**The first paid call is a check in itself.** Whether the AI binding passes the call's id to the gateway's log could not be tested without
paying. If it does not, the first `reconcile` reports `not-logged` and `unrecorded`, and generation stays stopped. That is the safe result,
and a correction in code is then needed; do not accept the findings to go on.

## 6. Removing a person, and stopping everything

**Remove a person:** `revoke` first; it refuses their next request at once. Then delete their address from Access's policy and revoke their
Access session. In the other order there is a gap: Cloudflare gives 20 to 60 seconds for a revocation to take effect, and a token already
issued stays valid as a signature until it expires.

**Stop everything.** Any one is enough; do the first you can reach, then the others:

1. `close` (or `end`, which is for good).
2. Dashboard: `HOSTED_AI` = `off`.
3. Access: empty the policy and revoke all sessions.
4. The gateway: require provider credentials, or delete it.

Do not use a rollback as a stop.

## 7. Deploys, rollbacks and what they cannot do

- A deploy sets the switch off. It ends open sessions once the ledger sees that, which is at the next request or within a minute.
- A rollback restores the switch and end time its version had. An end time in the past is off. **It cannot reopen a closed, expired or revoked
  session, and cannot give back spending.**
- One gap remains, and closing first avoids it: if the switch is turned off **without** `close`, and a version that is still `on` is
  restored within about a minute and before anyone makes a request, a session that nobody closed is still open. Its limits still hold.
- Roll back by version id only: `npx --yes wrangler@4.146.0 rollback <version id> --config wrangler.composer-pilot.jsonc`. Then
  `check-pilot-deploy.mjs --off`.
- Cloudflare refuses a rollback across a change to the ledger's class. Such a change goes forward only.

## 8. What the limits mean in use

- A call is reserved at the most it can cost. For the baseline with shadcn/ui's large schema that is up to about 0.26 USD, against a real
  cost of a few cents. So **about the last 0.26 USD of any limit cannot be used**, and several calls at once can meet a limit early.
- Days are UTC days. The 21 days run from the first session of anyone but the operator.
- The operator's own `pilot` sessions count in the day's and the pilot's totals.
- 18 calls are started in any minute, under the gateway's 20, so that a refusal by the gateway stays rare.

## 9. The benchmark, when the owner authorizes its cost

The same ledger holds it, under its own purposes with their own ceilings: `open --purpose benchmark-a` (10 USD) and `benchmark-b` (9 USD), for
the operator only, with `HOSTED_MODEL` set to the model under test. The harness and its commands: `packages/block-bench/live/README.md`.
