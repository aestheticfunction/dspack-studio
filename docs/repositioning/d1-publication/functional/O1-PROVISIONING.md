# O1: Pilot A's infrastructure, provisioned with hosted AI off

30 and 31 December 2026 (UTC). **Complete, and stopped for the owner's checkpoint.** The owner made every change by hand in Cloudflare and GitHub, one at a time; each was read back before the next. Governing procedure:
[PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 2, at `57030273`. The credentials are a separate record: [O1-CREDENTIAL-HARDENING.md](O1-CREDENTIAL-HARDENING.md). Evidence: [o1-provisioning-evidence/](o1-provisioning-evidence/).

**Operational readiness is not accepted by this.** No rehearsal, no paid call, no participant.

## 1. What exists

| | |
|---|---|
| Gateway `composer-pilot-a` | **Closed to paid calls** (provider credentials required, none stored). Prompt and response logging off; zero data retention on; authentication on; no cache, no retry, one provider; 20 requests in 60 s, fixed; one policy, everyone and every model, 8 USD a day |
| Access `AF Composer Pilot A` | All of `pilot.aesthetic-function.com`: one-time PIN, 4 hours, HTTP-only cookie, one Allow policy with one address, the operator's |
| Worker `dspack-studio-composer-pilot` | The pilot's hostname only; no `workers.dev`, no preview, no log, no Workers Builds |
| The ledger | `PilotLedger`, its own storage |
| GitHub environment `composer-pilot` | The owner the only reviewer; administrators cannot bypass; `main` only, no tag; the secret and the account id there and nowhere else. **By the owner's screenshots, after a reload, and the owner's confirmation** |
| Token `composer-pilot-deploy` | Editor on that one Worker; Workers Scripts Read on the account; ends 30 March 2027. **No permission for hostnames, billing, Access, tokens or another Worker** |

## 2. The deployment, and what failed in it

Run **52855770672**, attempt 1, from `main` at `eb54539a`, dispatched and approved by the owner. **Its result is failure, and it stays that.** Nothing was run again.

| Part | Result |
|---|---|
| The application, version `e74e4a5f` | **Deployed**, hosted AI off |
| The ledger's storage | **Created** |
| **The hostname** | **Failed.** `PUT …/domains/records`: "No access to the specified resource" |
| The checks after it: off, Access, public Composer | Passed |

The deploy tool sets the hostname again on every deployment. The token has no right to, and **correctly was refused.** The hostname the owner had connected by hand matches the configuration: this Worker, no preview.
Cloudflare's documentation says that Editor is enough where the hostname does not change; that is not what happened.

**The owner accepted `e74e4a5f` as the first deployed version, for this case only.** A partly successful deployment is not acceptable in general, and no error is to be suppressed. **A separately reviewed correction of the deployment is required before the next pilot deployment.**
The public Composer's manual workflow, `deploy-composer`, very likely has the same fault with its new token. It is assessed separately.

## 3. Two versions to tell apart

| | Version | |
|---|---|---|
| **The deployed application** | `e74e4a5f-e197-4247-b697-b8ff448dbc8a` | From the run. It has no Access settings, so it answers nobody |
| **The operational anchor** | **`9198bd77-81c7-4cf2-94d9-726cc3fe7b2a`** | Live at 100%. The same code (the same script etag), with `ACCESS_ISSUER`, `ACCESS_AUD` and `PILOT_OPERATOR` (a secret), hosted AI off. **The one to return to** |

Between them: `ebca1a6b` and `0a103bcd`, one setting each. The placeholder `1c178b4b` came before the ledger.

**Learned, and it matters for turning hosted AI off:** the dashboard can save a version without deploying it. `ACCESS_AUD` was saved that way, and the old version stayed live until it was deployed. After any change of a setting, see which version is live.

## 4. Verified at the end

- **Signed in as the operator:** the experimental Composer opens. `/api/models` offers `scripted` only. A request straight to `/api/propose` is refused, `calls: []`. The ledger: no session, nothing spent, nothing unclear.
- **Signed out:** every request, by GET and by POST, goes to the sign-in page.
- **No model was called and nothing was paid:** the pilot gateway's log has 0 rows, the shared one the same 2,344, and the credit is unchanged at 42.75 USD.
- **No participant:** one address admitted, one person has ever signed in through Access.
- **Public Composer unchanged:** version `81e43325`, 29 of 29 files, hosted AI off. `af-site`, `dspack-studio` and `regular-superhero` serve the versions they did before O1.

## 5. Departures from the procedure

Accepted by the owner: an inert Worker made by hand first, so "first deploy" was left empty; the hostname connected by hand before the deployment; the failed hostname step. Added to the reviewed list: zero data retention (required by the owner), and multi-provider routing off, as on the existing gateways.
Cloudflare now calls "Require provider credentials" **Unified Billing for third-party providers, off**.

## 6. Risks accepted for now, and only for an operator-only pilot

This is not permanent acceptance, and does not extend to paid inference or participants.

1. **`regular-superhero`** is outside the scope and is not to be changed, nor anything it may depend on. Its branch builds, if on, may be a way to change other Workers.
2. **The shared Workers Builds credential.** Code merged to `main` runs with it. Narrowing it is to be considered separately.
3. ***(Closed on 31 December: investigated, and the token deleted. Section 8.)*** **`composer-experimental-deploy`** can change routes on the whole zone. **To be investigated before O2:** its purpose, dependencies, permissions and environment. Not to be changed or revoked without authorization.
4. **The approval is as strong as the owner's GitHub account.** A session connected to GitHub as the owner may be able to approve a run. Not tried.

## 7. Open, before what

| | Before |
|---|---|
| `composer-experimental-deploy` investigated | O2 |
| The owner's authorization of O2; then all ten rows of the rehearsal (section 9 of the procedure) and the 10% stop rule from the manual tally | Any paid call |
| The deployment correction, reviewed | The next pilot deployment |
| Whether the call's id reaches the gateway's log; whether the policy recognizes the pilot's requests, and whether its 8 USD is shared or for each person | Shown only by the separately authorized paid smoke test |
| That the replaced tokens can deploy, and that `main` still deploys Composer | The next run of each |
| The start page says "Everything stays in this browser. No account, nothing to install". With a sign-in and hosted AI that is not exact | Participants (for A8 or A9; not changed here) |

**O2, paid inference, the benchmark, participants and activation are not authorized.**

## 8. Accepted, and what stays owed (31 December 2026)

The owner accepted O1 as operationally complete: operational anchor `9198bd77`, documentation checkpoint `a5b731d8`. Run 52855770672 stays recorded as failed. Owed, each with its own authorization:

1. **The pilot's deployment workflow corrected and independently reviewed** before its next use, and then verified.
2. The replacement deployment credentials verified by their next authorized deployments.
3. That `main` alone still deploys to production, verified.
4. **The pilot's words on privacy and hosted generation corrected before any participant is onboarded.** The start page's "Everything stays in this browser. No account, nothing to install" is the known case.
5. The remaining shared-credential risks are **temporary exceptions, not a permanent acceptance**.

`composer-experimental-deploy` was then investigated, read-only: [O1-CREDENTIAL-HARDENING.md](O1-CREDENTIAL-HARDENING.md), section 5.
