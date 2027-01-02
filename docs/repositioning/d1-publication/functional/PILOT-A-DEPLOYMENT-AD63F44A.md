# Pilot A: deploying `ad63f44a` (H1, H3, H4, SW-1), hosted AI off

Prepared 2 January 2027, and **carried out by the owner the same day** (section 7). The procedure is
[PILOT-A-OPERATIONS.md](PILOT-A-OPERATIONS.md), section 7; this applies it to one commit. Sections 1 to 6 are as prepared, before the deployment.

## 1. The candidate

| | |
|---|---|
| Commit | `ad63f44a36ee5e499bdef47014196a7cc200a18b` |
| `main`'s CI | Run 53262434820, success |
| On the pilot today, by the records | Version `f64d0099-8fd8-4aea-bc2a-28c7b6f64eb1`, code of `eb54539a`, hosted AI off |
| Brings | H1 (hostname read, never set), H3 (what is saved and sent), H4 (request count and pause), SW-1 (a tab does not overwrite another's save) |
| Does not bring | **F-1.** A busy second tab can still replace a saved change, and after about one second neither tab says so |

Acceptance records are on side branches, not on `main`, whose documents still say "not accepted": H1 `f223ae80`, H3 `5af0e7f1` and `081ba6aa`,
H4 `00edaae6` and `4eae5d3a`, SW-1 `4ac83f12` and `f6b86508`.

## 2. Checked on 2 January, on the preparer's machine

| Check | Result |
|---|---|
| Worker, deploy-check and hosted-AI safety tests, Node 22 (as the workflow) | 375 of 375 |
| The same on Node 25 | 374 of 375: "cannot be serialized" gets 200, not 502. The test depends on JSON nesting that Node 22 cannot write back |
| The deploy tool's rehearsal against a stand-in | 4 of 4 |
| Experimental build; configuration and artifact guard | Pass |
| `wrangler 4.146.0 deploy --dry-run` | Bindings as reviewed; `HOSTED_AI` "off", no end time |
| Anonymous requests to the pilot | Sent to the Access login |
| Public Composer | Hosted AI off |
| GitHub environment `composer-pilot` | Required reviewer, `main` only; **no secret** (as it should be between deployments) |

**Not checked:** which version is live (this machine's wrangler sign-in could not read it), the pilot's hostname record, the Access application,
the Worker's settings, and the ledger.

## 3. The one thing that can go wrong with the commit

The workflow deploys whatever `main` is **at the moment of dispatch**. It cannot be given a commit. **Merge nothing, F-1 included, until the run
is dispatched**, and before approving see that the run's commit is the one above. A merge after the dispatch does not change the run.

If F-1 has to go in first, this page does not apply: a new candidate needs its own checks.

## 4. Steps, all the owner's

**Before**

1. In the dashboard, the pilot's Worker: the live version is `f64d0099` at 100%. **If it is not, stop.** Note the hostname, the Access
   application, and the names of `ACCESS_ISSUER`, `ACCESS_AUD`, `PILOT_OPERATOR`.
2. Sign in, shut down, and keep the baseline:

```bash
cloudflared access login https://pilot.aesthetic-function.com
```

```bash
node apps/composer/scripts/pilot-operator.mjs close
```

```bash
node apps/composer/scripts/pilot-operator.mjs status
```

Keep `status`'s `shutdown` time, sessions and spending. By the records: three closed sessions, no calls, no cost.

3. Put the `composer-pilot-deploy` token in the environment. The command asks for it; do not paste it into a chat.

```bash
gh secret set CLOUDFLARE_API_TOKEN_PILOT --env composer-pilot --repo aestheticfunction/dspack-studio
```

**Deploy**

4. Dispatch:

```bash
gh workflow run deploy-composer-pilot.yml --repo aestheticfunction/dspack-studio --ref main -f confirm=deploy-composer-pilot
```

5. Before approving, the commit must be `ad63f44a…`. **Otherwise cancel the run.**

```bash
gh run list --repo aestheticfunction/dspack-studio --workflow deploy-composer-pilot.yml --limit 1 --json databaseId,headSha,status,url
```

6. Approve in GitHub. The run's summary line `before:` must name `f64d0099`. See every step green.

**After**

7. Delete the secret:

```bash
gh secret delete CLOUDFLARE_API_TOKEN_PILOT --env composer-pilot --repo aestheticfunction/dspack-studio
```

8. Close every pilot tab that was open before, on every machine. An old tab keeps the old code and can still overwrite.

## 5. Accept when

| | Shows |
|---|---|
| H1 | Run green; hostname, Access and the three settings as noted in step 1 |
| H4 | `status`: the same `shutdown`, sessions and spending, and now `requests` 0 for each session |
| H3 | The start page says "Your projects are saved in this browser. Nothing to install." |
| SW-1 | Open one project in two tabs, change a composition in one, then in the other: the second says "This change was not saved." |
| Off | `status`: `on` false, no session open. Dashboard: one new version, live, `HOSTED_AI` `off` |

Record the new version id. It replaces `f64d0099` as the version to return to only once accepted.

**H4 stays partly unproven:** counting a real request needs a session and a paid call. `watch` can be tried only against an open session, which
needs hosted AI on. Neither is part of this deployment.

## 6. If it fails

A failed step is a failed deployment: keep the run and stop. To go back, with hosted AI off throughout:

```bash
npx --yes wrangler@4.146.0 rollback f64d0099-8fd8-4aea-bc2a-28c7b6f64eb1 --config wrangler.composer-pilot.jsonc
```

Then `node apps/composer/scripts/check-pilot-deploy.mjs --off` (needs the token and account id), and delete the secret.

## 7. Result, 2 January 2027

| | |
|---|---|
| Run | 53307690783, attempt 1, on `ad63f44a`: every step green |
| Version before | `f64d0099-8fd8-4aea-bc2a-28c7b6f64eb1` |
| **Version now** | **`981df2c8-90e4-48e9-889f-9691845d586c`**, uploaded 14:06:19.844Z, 100%, hosted AI off |
| Shutdown | 13:57:43.355Z, made by `close` before the deployment; the same after it |
| Ledger | The same three closed sessions, 0 calls, 0 USD; `requests`, `refused`, `uncounted` 0 in each |
| Secret | Deleted after the run; the environment read as holding none |

From the run and `status`: the hostname, Access and hosted AI off. From the owner's own look: the dashboard's settings and the Access
application as before, old tabs closed, the start page's new words, and SW-1's two tabs, where the second was refused ("Not removed: … This
change was not saved.") and showed the first's change after a reload.

**Still unproven:** that a real request is counted, and `watch` against an open session. **F-1 is not on the pilot.**
