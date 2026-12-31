# O1: deployment credentials and build paths, hardened

30 December 2026. **Kept apart from A7's closure: this is infrastructure, not A7's implementation.** Authorized by the owner within O1, the provisioning of Pilot A. The owner made every change by hand;
each was then read back from Cloudflare by GET. GitHub's settings cannot be read from the implementer's session, so for those the evidence is the owner's screenshots. No repository file, workflow or live
version was changed. Account ids, token values and addresses are left out.

## 1. What was found

- **`dspack-studio-token`** reached the whole Cloudflare account: 273 permissions, 134 of them able to change something, API tokens and billing among them. No expiry. Every change it made was one deployment of
  `dspack-studio`, 4 August 20:18:36 to 20:18:40 UTC, during the only `deploy-exhibit` run.
- **`af-site GitHub deploy`** could change every Worker. Every change it made was two deployments of `af-site`, 24 July and 12 August, during that repository's two successful `deploy` runs.
- **Which secret held which token is a strong inference, not a proof.** GitHub never shows a value. Each repository secret was saved about two minutes after its token was made, and before the deployment that used it.
- **Workers Builds** built every pushed branch with a user token named `af-site`, which has deployed three Workers. A branch's own configuration can run commands in that step. This follows from how the tool works; it was not tried.

## 2. What was changed

| | Before | Now |
|---|---|---|
| This repository's secret `CLOUDFLARE_API_TOKEN` | Almost certainly `dspack-studio-token` | `dspack-studio-deploy`: Editor on `dspack-studio` and `dspack-studio-composer`; Workers Scripts Read and Account Settings Read on the account |
| af-site's secret of the same name | Almost certainly `af-site GitHub deploy` | `af-site-deploy`: Editor on `af-site`; Workers Scripts Read on the account |
| The two old tokens | Active | **Deleted** |
| Workers Builds on `dspack-studio-composer` and `af-site` | Every branch | **`main` only.** This reverses decision 12 of 25 November. Production branch, commands, token and connection are as before |

**Workers Scripts Read is wider than hoped, and needed.** With a token limited to named Workers, the deploy tool cannot read routes and domains, and it asks for them whenever a Worker was last saved in the
dashboard. Tried in turn: zone Workers Routes Read did not help; account Workers Scripts Read did, alone. It lets a token read every Worker's code and settings, and change none.

## 3. Not proven, and accepted

- **That the two new tokens can deploy.** Their permissions were read back and their reads tested. The next run of `deploy-exhibit`, `deploy-composer` or af-site's `deploy` is the proof. The owner accepted this rather than deploy to production for a test.
- **`deploy-composer` very likely ends in an error with its new token.** The pilot's deployment showed, later the same day, that a token without a right to hostnames is refused the step that sets the hostname again ([O1-PROVISIONING.md](O1-PROVISIONING.md), section 2). The new version would be live and the run failed. Assessed separately; `deploy-exhibit` and af-site's `deploy` name no hostname.
- **That `main` still deploys through Workers Builds** is seen at the next merge. That a branch push starts no build was tested once, on 30 December: nothing started and nothing was uploaded in over four minutes.
- Turning branch builds back on would use Cloudflare's newer preview command, not the version uploads of before.

## 4. Exposure that remains

- **`regular-superhero` is excluded by the owner and was not changed.** Workers Builds deployed it in June with a token named `af-site build token`. Whether its branch builds are on, and with which token, is not known. If they are,
  someone who can push to that repository might change other Workers, the pilot among them. **Do not edit, roll or delete the user tokens `af-site` or `af-site build token`:** that site may depend on them.
- Code merged to `main` here and in af-site still runs in Workers Builds with the shared token `af-site`.
- `composer-experimental-deploy`, in its own GitHub environment, can change routes on the whole zone, the pilot's hostname among them. It was outside this work. *(Deleted on 31 December: section 5.)*
- **`dspack-studio-deploy` is a repository secret, not an environment's.** A workflow on any branch can still use it, without approval, to change public Composer or the exhibit. It is far narrower than what it replaced, and cannot reach the pilot. *(Added 31 December.)*

## 5. `composer-experimental-deploy`, investigated read-only (31 December 2026)

Not modified, replaced, revoked or used. `regular-superhero` was not part of this.

| | |
|---|---|
| **Purpose** | The invite-only beta of 17 and 18 October: the experimental interface on public Composer's own Worker and hostname, all behind Access |
| **Still relevant?** | **No.** Public Composer went back to the default interface on 25 November, and D-1 moved the restricted pilot to a Worker of its own. The public promotion needs another way: this workflow deploys only where Access stops everyone, and refuses while the site is public |
| **Permissions** | Editor on `dspack-studio-composer`, which is **public Composer**. Workers Routes Write and Read on the whole zone `aesthetic-function.com`. No expiry, no address limit |
| **Consumers, known** | One workflow, `deploy-composer-experimental`, on every branch that has it; no other file uses the secret. Its log entries are all one successful run, 39125289056, 18 October 12:03:50 to 12:04:01 UTC. An earlier run that day stopped because the secret was not there yet |
| **Consumers, inferred** | None. A copy elsewhere cannot be excluded; no use has been recorded since |
| **Last use** | 2026-10-18T12:04:01Z |
| **Environment** | `composer-experimental` holds the secret (the owner's screenshot of 30 December). The successful run waited for, and got, the owner's approval. **Its present protection has not been seen.** The first run started four seconds after its dispatch with no approval on record, so the environment had no reviewer then |

**What it could do, by its permissions; none of it was tried.**

- **Public Composer: anything.** Deploy other code, or turn hosted AI on. Public Composer uses the shared gateway, which is open, so this could spend the credit.
- **The pilot: its hostname, and nothing behind it.** It could point the hostname at another Worker, public Composer's among them. It cannot change the pilot's Worker, ledger, gateway or Access.
- **The zone's other hostnames,** af-site's and the exhibit's, in the same way. `regularsuperhero.com` is another zone.

**Recommended: retire it, without a replacement.** Its purpose is over, nothing uses it, and it is now the credential of this repository with the widest effect. The rollback of public Composer does not depend on it. Deleting the token leaves the
workflow unable to deploy. The workflow, its configuration and the environment can go later, in a reviewed change: `check-experimental-deploy.mjs` must stay, because the pilot's checks and CI use it.

**Deleted by the owner on 31 December 2026, without a replacement.** Read back: Cloudflare no longer lists it. Every Worker serves the same version as before, every hostname has the same Worker, and hosted AI is off on public Composer and the pilot.
The workflow `deploy-composer-experimental` can no longer deploy. **Left, for a reviewed change of its own:** that workflow, its configuration, the GitHub environment and the secret in it, which now holds a dead value. The environment's present protection was not seen; with the token gone it protects nothing.

## 6. Three settings of the owner's, decided on 31 December 2026 (P-3)

**All three made by the owner on 31 December 2026,** one at a time. *(Corrected at H1's closure: until then this said that none was made, because a commit would have started another CI run.)*

| | Made | How it is known |
|---|---|---|
| 1 | The environment `composer-pilot` holds no secret. The reviewer, no bypass for administrators, `main` only, and the variable are as before. The owner keeps the token | The owner's page. **Not readable from a session** |
| 2 | No repository secret, and no organization secret that this repository can use. `CLOUDFLARE_API_TOKEN_EXPERIMENTAL` is left, with a dead value, for increment 5. The token `dspack-studio-deploy` still exists at Cloudflare, and nothing in GitHub holds it | The same |
| 3 | The ruleset `main`, as described below. GitHub added one setting by itself, an extra approval for unattributed Copilot pull requests. It counts only where an approval is required, so not here | **Read back from GitHub.** Pull request 208 was merged under it |

What was planned:

| | Setting | Checked beforehand | Seen afterwards by |
|---|---|---|---|
| 1 | **The pilot's secret leaves GitHub between deployments** (`CLOUDFLARE_API_TOKEN_PILOT`, environment `composer-pilot`), once the owner confirms having the token's value elsewhere, safely | The workflow's first step refuses without it. The variable and the environment's protection stay | The owner's page. A session cannot read secrets |
| 2 | **The repository secret `CLOUDFLARE_API_TOKEN` is deleted** | Two workflows read it, and nothing else: `deploy-composer` (never run) and `deploy-exhibit` (once, 4 August). **For the exhibit it is the only way to deploy,** so that is suspended until increment 5. The site itself stays up. Public Composer deploys by Workers Builds, which does not use it. `regular-superhero` is in neither | The owner's page |
| 3 | **A ruleset on `main`** (below) | Nothing in the repository pushes to `main`. Every change since #207 and before came by pull request | Read by GET. **No push to `main` is tried** |

**The ruleset.** Active, on the default branch, **nobody on the bypass list.** A pull request before merging, **with 0 required approvals**; the check `test`, from GitHub Actions; no force push; no deletion. Everything else stays off.

- **0 approvals, or nothing could be merged.** Pull requests are opened by the owner's own account, GitHub lets nobody approve their own, and there is no second person. The independent review stays a step of the process, not of GitHub.
- **Only `test` is required.** `protocol-p0` never gates a merge by design. `Workers Builds` no longer reports on branches, so requiring it would block every pull request for ever.
- Branches need not be up to date first: that would start CI again on a new commit after the review accepted another. The process compares `main` with the reviewed baseline before a merge.
- **It does not stop an agent from merging as the owner.**
