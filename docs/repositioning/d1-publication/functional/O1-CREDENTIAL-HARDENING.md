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
- `composer-experimental-deploy`, in its own GitHub environment, can change routes on the whole zone, the pilot's hostname among them. It was outside this work.
