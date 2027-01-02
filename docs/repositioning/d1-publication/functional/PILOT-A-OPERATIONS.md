# Pilot A: how the operator runs it

**Prepared on 28 December 2026 with the hosted-readiness increment. Not executed, and not authorized.** Provisioning, deploying, activating,
paying and inviting people are each a separate decision of the owner. The increment itself: [A7-HOSTED-READINESS.md](A7-HOSTED-READINESS.md).

This gives the commands for the steps the accepted runbook left to the implementation
([../a7-model-access-assessment/RUNBOOK.md](../a7-model-access-assessment/RUNBOOK.md)). That runbook's preconditions (its section 0), its
rehearsals and its record-keeping still apply. Where the two differ, this one describes what was built.

**Withdrawn from that runbook: the dashboard's switch as the way to pause or to stop.** Its sections 4, 5 and 7 use it (and 10, by way of 5), and section 7 calls
it certain. It is not: a rollback can undo it. **To pause, to end a session and in an emergency, use `close`, and see it verified** (sections 4 and 6 here).
To go on after a pause: `reconcile` until `status` shows `unchecked: 0` and `paused: false`. Until then `open` is refused as `unreconciled`, and the
gateway can take some minutes to list a call. Then begin again at "Open" in section 4.

**Corrected on 29 December 2026: how hosted AI is shut down** (sections 1, 3, 4, 6, 7 and the new section 9), on the owner's decision of that
day ([A6-DECISIONS.md](A6-DECISIONS.md), section 52).

**Changed on 31 December 2026, after the rehearsal: how the switch is turned on and off** (section 4). One variable at a time, `close` before the switch **and after it**, and the list of versions looked at each time. The words this replaces, which the rehearsal
followed, are kept unchanged in section 11. Section 9 is the rehearsal's own procedure and is left as it was carried out.

## 1. What decides whether a person can generate

All of these at once. Any one missing, and the request is refused before a model is called.

| | Decided by | Survives a deploy or rollback |
|---|---|---|
| Cloudflare Access admits them, and the Worker verifies Access's token itself | Access's policy; `ACCESS_ISSUER`, `ACCESS_AUD` | The policy, yes |
| The switch is `on` and its end time is ahead, by at most 3 hours | `HOSTED_AI`, `HOSTED_AI_UNTIL` | No. A deploy sets it off; a rollback brings back what the version had |
| **This version was uploaded after hosted AI was last shut down** | The ledger, by the operator's `close`; the upload time is Cloudflare's | Yes. A shutdown never moves back, and a rollback does not change when a version was uploaded (on Cloudflare itself: to be shown by section 9) |
| **Their session is open** | The ledger, by the operator's `open` | Yes. Closed, expired and revoked are final |
| No call is unexplained | The ledger | Yes |
| The most the call can cost still fits every limit | The ledger | Yes |

## 2. One-time setup, in the owner's hands

***Done on 30 and 31 December 2026, with departures: [O1-PROVISIONING.md](O1-PROVISIONING.md).** The operational anchor is `f64d0099` since the rehearsal of 31 December (before it, `9198bd77`). **The hostname step is corrected by increment 1 ([H1-DEPLOYMENT-RELIABILITY.md](H1-DEPLOYMENT-RELIABILITY.md)). It is accepted and merged, and not yet tried on Cloudflare. Do not deploy again until the owner authorizes a deployment, and then with the comparison of section 7.** In section 6, the gateway's "require provider credentials" is now the switch "Unified Billing for third-party providers", turned off. After any change in the dashboard, see that the new version is the live one: it can be saved without being deployed.*

Only after the owner authorizes provisioning. Hosted AI stays off throughout.

1. **The gateway** `composer-pilot-a`: log collection off, authentication on, caching off, retries off, 20 requests in 60 s with a fixed
   window, and a daily budget of 8 USD as a second line. The name is fixed in code; another name is refused.
2. **Access, before the Worker.** A self-hosted application for the whole of `pilot.aesthetic-function.com`: one-time PIN, session 4 hours,
   HTTP-only cookie, **one** Allow policy listing the owner's address. Do not attach the reusable "Public Demo Access" policy. It takes
   effect before there is a Worker, because the zone's wildcard record already sends every name to Cloudflare, and the deploy workflow refuses
   to run without it.
3. **GitHub:** an environment `composer-pilot` with the owner as required reviewer and `main` as its only branch; its secret
   `CLOUDFLARE_API_TOKEN_PILOT` (a new token: Editor on this Worker, and Workers Scripts Read; **no right to hostnames**); its variable `CLOUDFLARE_ACCOUNT_ID`.
   **Verify that protection before the workflow is dispatched for the first time** (the owner's condition, 30 December 2026): open the environment's page and see the reviewer and the one branch. Dispatching a workflow
   whose environment does not exist makes one with no protection. Nobody has been able to read this from a cloud session.
4. **The first deploy:** make the Worker by hand first, with nothing in it, and connect `pilot.aesthetic-function.com` to it, previews off. The configuration names no hostname, and the workflow refuses to deploy unless it finds this one there. Then dispatch `deploy-composer-pilot`, as for every later one. The empty Worker's version is the one to go back to. It deploys with hosted AI off and
   checks that. *(Until 31 December 2026 there was a second field, `first deploy`, for a Worker that did not exist yet. O1 did not use it.)*
5. **The Worker's three settings,** in the dashboard: `ACCESS_ISSUER` (`https://<team>.cloudflareaccess.com`), `ACCESS_AUD` (the
   application's audience tag), and `PILOT_OPERATOR` (the owner's address; type Secret, so that reading a version does not show it). Until
   the first two are set the Worker answers nobody. They are kept by later deploys and are never put in this repository.
6. Do not connect Workers Builds. Record the version id: the anchor.

## 3. The operator's commands

On the owner's machine, with `cloudflared` installed: `cloudflared access login https://pilot.aesthetic-function.com`, once for each 4 hours.

```bash
node apps/composer/scripts/pilot-operator.mjs status
node apps/composer/scripts/pilot-operator.mjs open --email ADDRESS --code P1 --minutes 90
node apps/composer/scripts/pilot-operator.mjs close                  # SHUTS HOSTED AI DOWN, and reads that back
node apps/composer/scripts/pilot-operator.mjs close --code P1        # one session only; nothing is shut down
node apps/composer/scripts/pilot-operator.mjs revoke --code P1       # that person, for the whole pilot; or --email ADDRESS
node apps/composer/scripts/pilot-operator.mjs reconcile              # needs CLOUDFLARE_API_TOKEN (AI Gateway: Read) and CLOUDFLARE_ACCOUNT_ID
node apps/composer/scripts/pilot-operator.mjs reconcile --accept stop-rule:P1   # clears that one finding (section 5)
node apps/composer/scripts/pilot-operator.mjs watch                  # reads `status` every 15 seconds, until you stop it
node apps/composer/scripts/pilot-operator.mjs end --confirm "end the pilot"
```

**`close` without a code is the shutdown.** It ends every open session and records the time in the ledger. No version uploaded up to then can
be on again, whatever its switch says. The script then asks for `status` and exits 0 only if the ledger holds the shutdown, no session is open
and the Worker's version no longer counts. If it says NOT SHUT DOWN, repeat it, or stop everyone at Access or the gateway (section 6).

**`watch` tells you when generation pauses.** *(Added 1 January 2027. It needs the count to be deployed: section 4.)* Leave it running in a window of its own during a session. It prints each open session's count when that changes. It rings the terminal's bell when
generation pauses, and every time `status` cannot be read, because then nobody knows; it goes on either way. If your sign-in has run out, sign in again and it goes on by itself. **Sign in before you start it:** without a sign-in it ends at once and says so. **It changes nothing and resumes nothing.**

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

**Open.** Two changes in the dashboard, each deployed by itself, and then the session. *Changed together they would make a version nobody asked for (section 11).*

1. **The end time, with the switch still `off`.** `HOSTED_AI_UNTIL` = the session's end in UTC, as `2027-01-20T15:30:00Z`, at most 3 hours ahead. Deploy. Hosted AI is still off.
2. **The switch.** `HOSTED_AI` = `on`. Deploy.
3. **Look at the list of versions** (below). Exactly these two are new, and the second is live.
4. **Wait a minute**, until `status` says `on` is true twice in a row. Then `open`. Then `status`: one session is open and `paused` is false. The person reloads Composer.

(While the new version spreads, a request may still reach the old one, which is off, and that closes every open session for good. It costs nothing, but the session must then be opened again.)

**After a shutdown, hosted AI needs a new version to be on.** Saving the switch in the dashboard is expected to make one (section 9 checks it), and
each session needs its own end time, so this is the ordinary step above. If `open` is refused as `shut-down`, the version is an older one: save
the switch again with a new end time. **Any other setting saved there makes a new version too, with the switch as it stands.** So while the switch
still says `on` (after `close` and before step 2 below, or after a rollback), turn it off before saving anything else.

**During.** `status` shows each session's spending and whether generation is paused. No deploy during a session.

**The stop rule counts by itself, once it is deployed** *(built 1 January 2027, [REQUEST-COUNT.md](REQUEST-COUNT.md); decided in [A6-DECISIONS.md](A6-DECISIONS.md), section 57, P-7)*. **Until then the tally sheet below stays in use.** It is deployed when `status` shows `requests` for each session; if it does not, tally by hand. (`watch` says so too.)
Once it is: start `watch` when the session opens. `status` shows for each session:

| | |
|---|---|
| `requests` | Requests answered. One build is several: a plan, a screen, and up to two repairs. A malformed request is not one, nor is one that met a used-up budget |
| `refused` | Those answered busy, over this minute's limit, or paused. A pause counts once, however often the person presses |
| `stopRule` | `true` once 1 in 10 was refused, over at least 20 requests. **In a `pilot` session generation is then paused for everyone, and only you can resume it** (section 5). A benchmark session only shows it |
| `uncounted` | Requests whose count was lost. In a `pilot` session that pauses generation too. In a benchmark session it is only shown, and stays shown; the exceptions are in section 5 |

**Tally the refusals by hand, until the count is deployed** *(decided 30 December 2026)*. The accepted runbook pauses the pilot when busy or refused answers reach **10% over at least 20 requests**. Without the count, nothing in the Worker counts them: `status` has no such figure. So the
facilitator keeps two counts for each session, as it runs: requests made, and requests answered busy or refused. The session's code goes with them, and nothing the person wrote. At 20 requests and more, 1 refused in 10 means: pause.
***Rehearsed on 31 December 2026:** without an aid the rule was missed. **Use the [tally sheet](o2-rehearsal-evidence/stop-rule/tally-sheet.html), and fill in the box before the next request.** Result: [O2-REHEARSAL.md](O2-REHEARSAL.md), section 3.*
**That the rule can be applied from such a tally is verified at the operational rehearsal,** before anyone is invited. The person's remaining budget is also worked out by hand, from `status`.

**Close, in this order.** The ledger's shutdown is the one that lasts. **It covers only what was uploaded before it, so it is made twice:** once to stop everything, and once more when the dashboard has finished making versions.

1. **`close`**, and see it say "Hosted AI has been shut down since …, and no session is open". Go on only when it does.
2. **The switch.** In the dashboard, `HOSTED_AI` = `off`, and nothing else. Deploy.
3. **`close` again**, and see the same words with a later time. (It ends by asking for the switch to be turned off. It is.)
4. **Look at the list of versions** (below). One is new, and live, and **nothing is newer than the second shutdown.**
5. `check-pilot-deploy.mjs --off`, then `verify-hosted-ai-off.mjs`.
6. After five minutes: `reconcile`. Record the spending from `status`.

**The list of versions.** In the dashboard, on the pilot's Worker, under Deployments. Look after every change there, whatever it was. Cloudflare says of each version which variable it changed.

| After | New versions, and no others |
|---|---|
| Opening | "Updated variable: HOSTED_AI_UNTIL", then "Updated variable: HOSTED_AI". The second is live, at 100% |
| Closing | "Updated variable: HOSTED_AI". It is live, at 100%, and older than the second shutdown |

**A version you did not expect.** Do not deploy it, and do not go back to it. It cannot be deleted, and need not be: **a `close` made after it ends it for good.**

| When | Do |
|---|---|
| Before `open` | Do not open. `close`, verified. The version that is live is then ended too, so begin again at "Open" |
| During a session | `close`, verified, and go on with step 2 of "Close". The session is over |
| After closing | `close` once more, verified |
| **You changed nothing at that time, or it says something else than a variable of yours** | Somebody or something else can write to this Worker. `close`, verified; then keep everyone out at Access and leave the gateway closed (section 6). **Nothing goes on until the owner decides** |

Until it is ended, such a version can do little: it needs to be deployed, its end time is at most 3 hours after the opening, and nobody can generate without a session that the operator opens. Write down its id and time.

## 5. When generation pauses

**Any call whose cost is not proven stops everyone**: a timeout, a provider error, a busy gateway, an answer without complete usage, a Worker
that died in the middle. Its whole reservation stays counted. This is what the owner asked for, and it will happen in ordinary use. The page
says that hosted AI is paused while earlier requests are checked, and to tell the facilitator.

**So does the stop rule, and so does a count that was lost** *(once deployed, section 4)*. Both are findings like the others, in the table below. `close` clears neither: until you have named it, no session opens.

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
| `stop-rule:P1` | In P1's session, 1 request in 10 or more was answered busy or refused, over at least 20. Nothing is wrong with the money |
| `uncounted:P1` | A request of P1 was answered, or cut off, and could not be counted. The person kept the answer they had. Or a request could not be written down first, and was not sent |
| `uncounted:A1` in a benchmark session | Only the second kind, or a press at a pause that could not be counted. **These two pause a benchmark as well.** Any other lost count there is shown and pauses nothing |

A finding is cleared only by its full name, after its cause is written down: `reconcile --accept not-logged:<call id>`. A call with two
findings needs both named in one command. It is then counted at the most it can have cost; where another model or another rate was billed and
the log shows no cost, that is the dearest call any listed model can make, about 2.37 USD. There is no way to clear all of them at once, and a
later log does not clear one, except that a row or a cost that was missing may arrive.

**To resume after the stop rule:** `status`, and write down the session's `requests` and `refused`. Find out why so many were refused: most likely several people at once, over 18 calls in a minute. Decide whether to go on or to `close`. To go on: `reconcile --accept stop-rule:P1`. **That session's count then starts again from zero.**

**To resume after a lost count:** *(Corrected 1 January 2027, at H4's closure.)* First write down what can be known, because nothing else records the cause: the time, the session's code and its counts in `status`, whether the person saw an error page, and whether a deployment or a change in the dashboard fell in that time. Then `reconcile --accept uncounted:P1`.
A lost answer is counted as one more request, refused; that can itself reach the stop rule, which is then another finding to name. A request that was never sent, and a press at a pause, add nothing. **If `reconcile` is refused with "500, and no answer from the pilot's Worker", if the finding comes back with the next request, or if `status` says `paused` and lists neither a finding nor an unclear call, this version cannot keep the count. `close`, and do not go on with it.** The money can still be reconciled there: `reconcile` without that name.
A person who leaves in the middle of an answer can cause both: after about a minute the call is unclear, and after two its request is `uncounted`. So wait the two minutes, **look at `status` until it lists `uncounted:P1`,** then reconcile once, naming it. Named before the ledger has looked, it is found and not cleared, and has to be named again.

**A lost count can go unseen for two minutes** *(accepted by the owner for the supervised Pilot A only)*. If one instance of the Worker cannot tell the ledger, others go on until the request's own time has passed. Their requests are counted, and every spending limit holds. **The two minutes belong to Claude Haiku 4.5** and grow with a model's time limit: [REQUEST-COUNT.md](REQUEST-COUNT.md), section 10.

**After a rollback to a version without the count:**

- **A finding that stands still stops generation there, and that version cannot clear it:** `reconcile --accept stop-rule:P1` leaves it standing. Go back to a version with the count to clear it.
- **That version counts nothing.** It cannot be on either, because hosted AI is shut down with `close` before every deployment, and a shutdown covers every version uploaded before it. If a version without the count is ever deployed anew and turned on, use the tally sheet.

**The first paid call is a check in itself.** Whether the AI binding passes the call's id to the gateway's log could not be tested without
paying. If it does not, the first `reconcile` reports `not-logged` and `unrecorded`, and generation stays stopped. That is the safe result,
and a correction in code is then needed; do not accept the findings to go on.

## 6. Removing a person, and stopping everything

**Remove a person:** `revoke` first; it refuses their next request at once. Then delete their address from Access's policy and revoke their
Access session. In the other order there is a gap: Cloudflare gives 20 to 60 seconds for a revocation to take effect, and a token already
issued stays valid as a signature until it expires.

**Stop everything.** `close`, and see it verified. It is the only shutdown that a rollback cannot undo. (`end` ends the whole pilot, for good.)

**If the script or the Worker cannot be reached, contain it from outside.** Each of these works by itself, without the Worker and its ledger:

- Access: empty the policy and revoke all sessions.
- The gateway: require provider credentials. Delete it only if that cannot be done. Its log goes with it, `reconcile` then has nothing to read,
  and every call not yet compared has to be accepted by name, at its whole reservation. Before step 4 below, make it again, still closed.

**Containment is not a shutdown.** The ledger knows nothing of it, so it holds only while it is in place. **Before anything is resumed, restored
or rolled back**, bring the ledger up to date, in this order:

1. In Access, admit the operator only. Leave the gateway closed.
2. `close`, and see it verified. If a new version has to be deployed for this, deploy it with the switch off, as every deploy is.
3. `status`: a `shutdown` time, `on` false, and no session open.
4. `reconcile`, until nothing is unclear.
5. Then open the gateway, then admit the others, then section 4 from its start.

**Two things that are not a shutdown, and must not be used as one:**

- **Turning the switch off in the dashboard, alone. Unsupported.** See the exception in section 7.
- **A rollback to a version that was off.** It ends the open sessions, and shuts down only what was uploaded before that version. A later
  version that was on can be restored and counts again, though it still has no session until the operator opens one.

## 7. Deploys, rollbacks and what they cannot do

- **A deployment, in order** *(decided 31 December 2026, P-3)*. Each needs the owner's authorization. `close`, verified. Put the token in the environment `composer-pilot` as `CLOUDFLARE_API_TOKEN_PILOT`. Dispatch, look at the commit, approve. See the run green to its last step. **Delete the secret again,** so that between deployments
  an approval deploys nothing, whoever gives it. Keep the token itself where only the owner can read it. Then look at the list of versions, and record the new one.
- **At the next deployment, the state before and after is compared by hand** *(the owner's condition, 31 December 2026; N-5)*. The workflow applies the same rules twice; it does not compare. The whole list, with what the run itself must show: [the review](../h1-deployment-reliability-review/REVIEW.md), section 6.

  | Note before, and compare after | Must be |
  |---|---|
  | The hostname's whole answer from Cloudflare, its identifier included; the zone's routes | The same; none |
  | The Access application, and that a stranger meets its login | The same |
  | `ACCESS_ISSUER`, `ACCESS_AUD`, `PILOT_OPERATOR` | Still there |
  | `status`: `shutdown`, the sessions, what was spent | The same |
  | `status`: each session's `requests`, `refused`, `uncounted` *(H4, at the first deployment that carries it)* | Not there before. **After it there, at 0.** Then `watch`, once, through the real sign-in. From then on the count replaces the tally sheet |
  | The active version | The new one. **The old one is written down first,** to go back to |
  | Public Composer and the other sites | The same |
  | Every Composer tab open at the pilot's address *(SW-1, added 2 January 2027)* | **Reloaded after the deployment.** A tab opened before it still runs the old build, which writes over newer work without a check. From then on [ONE-TAB.md](../pilot-a/ONE-TAB.md), section 7, applies |

  **If the pilot's token is refused at "The pilot's hostname belongs to its Worker", nothing is deployed.** Stop there: its rights are the owner's decision. A warning that the configuration differs from the dashboard's is expected.
- A deployment does not touch the hostname. It reads it before and after, and fails if it is not exactly the pilot's.
- A deploy sets the switch off. It ends open sessions once the ledger sees that, which is at the next request or within a minute.
- A rollback restores the switch and end time its version had. An end time in the past is off. **After `close`, a version uploaded before it is
  off, inside its original window too, and the operator cannot open a session on it.** No rollback reopens a closed, expired or revoked
  session, or gives back spending.
- A version that cannot show when it was uploaded, or shows a time that cannot be read, is off.
  A time still to come is off until it arrives. `close` then says NOT SHUT DOWN, and has to be repeated until it is verified.
- **The accepted exception, for the unsupported procedure only:** the switch is turned off in the dashboard without `close`, and a version still
  `on` is restored later, inside its window. Two cases:
  - *A session was open.* The ledger ends it and records a shutdown once it sees the switch off, by a request or by its own check once a minute.
    If the version is restored before that, the session is still open, inside its limits and until its end time.
  - *No session was open.* **The ledger records nothing, however long the switch stays off.** The restored version is on again. Nobody can
    generate, because no ended session comes back, but the operator could open a new session on it.
- The Worker holds no Cloudflare credential, so it cannot ask what other versions exist. Closing the exception would take one; the owner
  decided against it.
- Roll back by version id only: `npx --yes wrangler@4.146.0 rollback <version id> --config wrangler.composer-pilot.jsonc`. Then
  `check-pilot-deploy.mjs --off`.
- Cloudflare refuses a rollback across a change to the ledger's class. Such a change goes forward only.

## 8. What the limits mean in use

- A call is reserved at the most it can cost. For the baseline with shadcn/ui's large schema that is up to about 0.26 USD, against a real
  cost of a few cents. So **about the last 0.26 USD of any limit cannot be used**, and several calls at once can meet a limit early.
- Days are UTC days. The 21 days run from the first session of anyone but the operator.
- The operator's own `pilot` sessions count in the day's and the pilot's totals.
- 18 calls are started in any minute, under the gateway's 20, so that a refusal by the gateway stays rare.

## 9. Before any paid call: rehearse the shutdown on Cloudflare itself

***Done on 31 December 2026: all ten rows hold. [O2-REHEARSAL.md](O2-REHEARSAL.md).***

**Mandatory, and an acceptance check of the infrastructure. It costs nothing: no prompt is sent.** The shutdown rests on Cloudflare keeping a
version's upload time when that version is restored. That is what its documentation says; it was not tried, because nothing is deployed. **If any
line below does not hold, stop: no paid call, no participant, and the owner decides.**

After the first deploy and the settings of section 2. Admit only the operator in Access, and keep the gateway closed (section 6), so that
nothing can be paid by accident. Note each version's id and its "created" time as Cloudflare lists them (`npx --yes wrangler@4.146.0 versions
view <version id> --config wrangler.composer-pilot.jsonc`).

| | Do | It must show |
|---|---|---|
| 1 | `status` | `uploaded` and `worker.uploaded` are the live version's created time, to the second. Null means the format is not the one expected: stop |
| 2 | Save the switch `on` in the dashboard, with an end time 90 minutes ahead. Call this version A | A new version id and a new upload time. If saving a setting makes no new version, stop |
| 3 | `open` for the operator's own address, then `status` | One session open. **Do not generate** |
| 4 | `close`, then `status` | "Hosted AI has been shut down since …"; `on` false |
| 5 | Try `open` again, with A still live | Refused: `shut-down` |
| 6 | Save the switch `off`. This is version B | `status` shows B's upload time |
| 7 | **Roll back to A by its id**, inside A's 90 minutes | `uploaded` **and** `worker.uploaded` are A's *original* time, not the time of the rollback; `window` is open; `on` is false; the session is closed; `open` is refused as `shut-down`; the page offers no generation |
| 8 | Save the switch `on` again with a new end time. This is version D | `on` is true, and `open` works. Then `close` |
| 9 | The unsupported way, once: `on` with a new end time, `open`, then only the switch `off`. Wait two minutes with **no request and no `status`** (`status` looks at the switch itself, and would hide a check that never runs). Roll back to the version that was on. Wait a minute, still without a request. Then `status` | This first `status` already gives the restored version's upload time (if not, repeat the row). The session is closed, `on` is false, and `shutdown` is the `off` version's upload time |
| 10 | End: `close`, switch `off`, `check-pilot-deploy.mjs --off`, `reconcile` | Off; no call and no cost in the ledger or the gateway's log |

Keep the operator script's outputs with the pilot's records: they hold no address and no credential. From `versions view` note only the id and the created
time. It also prints the address of whoever made the version, and the Access settings.

## 10. The benchmark, when the owner authorizes its cost

The same ledger holds it, under its own purposes with their own ceilings: `open --purpose benchmark-a` (10 USD) and `benchmark-b` (9 USD), for
the operator only, with `HOSTED_MODEL` set to the model under test. The harness and its commands: `packages/block-bench/live/README.md`. How the
plan is read, the usefulness sheet and the cost interval: [A7-BENCHMARK-ADDENDUM.md](A7-BENCHMARK-ADDENDUM.md). Section 9 comes first.

**Not while a pilot session is open** *(added 1 January 2027)*. The stop rule never pauses a benchmark for its own count, but a pause is one for everyone: a pilot session's finding, or any unclear call, stops the benchmark halfway.

**When the pilot's model and its final limits are chosen (D-6, D-8), look again at how long a lost count may go unseen** *(the owner's condition, 1 January 2027)*. With Haiku 5.5 it would be 210 seconds and 72 calls, with Sonnet 5.6 270 seconds and 90.

## 11. Superseded on 31 December 2026

**Do not follow this. Section 4 replaces it.** These are the words of section 4 until then, which the rehearsal of that day followed ([O2-REHEARSAL.md](O2-REHEARSAL.md)). With both variables changed in one save, the dashboard made one version for each and deployed the last. The other held the new switch and the **old** end
time: once that was no end time, which is off, and once an end time that had not passed, which could have counted if deployed. Neither ever was.

> **Open.** In the dashboard, in one save: `HOSTED_AI` = `on`, and `HOSTED_AI_UNTIL` = the session's end in UTC, as `2027-01-20T15:30:00Z`, at
> most 3 hours ahead. **Wait a minute**, until `status` says `on` is true twice in a row. Then `open`. Then `status`: one session is open and
> `paused` is false. The person reloads Composer. (While the new version spreads, a request may still reach the old one, which is off, and that
> closes every open session for good. It costs nothing, but the session must then be opened again.)
>
> **Close, in this order.** The ledger's shutdown is the one that lasts. The dashboard's switch comes second, and only once the shutdown is verified.
>
> 1. `close`, and see it say "Hosted AI has been shut down since …, and no session is open".
> 2. In the dashboard: `HOSTED_AI` = `off`. *(The dashboard can save extra versions on the way, even one that is `on`. If the list shows one newer than the shutdown, `close` again.)*
> 3. `check-pilot-deploy.mjs --off`, then `verify-hosted-ai-off.mjs`.
> 4. After five minutes: `reconcile`. Record the spending from `status`.
