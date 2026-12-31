# H1: the pilot's deployment no longer touches its hostname

31 December 2026. Increment 1 of [PRE-ACTIVATION-ASSESSMENT.md](PRE-ACTIVATION-ASSESSMENT.md), authorized in [A6-DECISIONS.md](A6-DECISIONS.md), section 57. **Implemented and verified locally; not independently accepted, not merged, and no deployment made with it.** Evidence:
[h1-deployment-reliability-evidence/](h1-deployment-reliability-evidence/).

## 1. What was wrong

Run 52855770672 put its version live and then failed. The configuration named the pilot's hostname, and the deploy tool sets a hostname that it finds there in **every** deployment, also when nothing changed. The pilot's token has no right to hostnames, and was correctly refused.

## 2. What changed

| | |
|---|---|
| `wrangler.composer-pilot.jsonc` | **No `routes`.** The hostname is connected by hand, once, and stays connected |
| `check-pilot-deploy.mjs` | Refuses a configuration that names a hostname. **New: `--hostname=before` and `--hostname=after`,** which read Cloudflare by GET |
| `deploy-composer-pilot.yml` | Runs the first before anything is deployed, and the second after, also when the deployment failed. **Its second field, `first deploy`, is gone:** it was for a Worker that does not exist, and such a one has no hostname, so it could never succeed again |
| Tests | 30 more in `pilot-deploy.test.mjs`. New: `pilot-deploy-run.test.mjs`, which runs the pinned tool's real `deploy` against a stand-in on the same machine |
| `ci.yml` | One step, for that test. It fetches the tool from npm, so it is not part of `pnpm test` |

**Not changed:** the token and its rights; the Worker, its ledger and the page; every other deployment workflow and configuration. No error is suppressed, and nothing continues after one.

**The new check refuses** a hostname that is connected to nothing, to another Worker, or to another environment; that is switched off; or that has previews. It refuses a second hostname, a route, a `workers.dev` address or preview addresses on the Worker. It refuses an answer that cannot be read, is incomplete, or does not say.

## 3. What a deployment keeps

Shown by the real tool against the stand-in:

| | |
|---|---|
| The hostname | No request to change one is sent |
| Access | It is another product; nothing is sent to it. `ACCESS_ISSUER`, `ACCESS_AUD` and `PILOT_OPERATOR` are not named, and the upload asks to keep settings of their kinds |
| The ledger, and the shutdown it holds | The same class, and no migration. Nothing is sent to its storage |
| Hosted AI | `off`, with no end time, in every upload |

**That Cloudflare then does keep them is seen only at the next deployment** (section 6).

## 4. Verification

| | Result |
|---|---|
| **Failing first** | Before the correction 28 of the 69 tests then written fail, and the real tool's run fails on the hostname (`before-*.txt`) |
| After it | 72 of 72, and 4 of 4 |
| **Two controls inside the test** | With the hostname named again, the tool fails as the run did, word for word, **after** the version is live. With a right to hostnames, the same configuration passes. So the missing right is the cause |
| **Negative controls** | 30 rules taken out one at a time; **30 caught.** The first round caught 26 of 27. That an answer which says it failed is not believed, even if it lists the right hostname, was right in the code and in no test; it is now in two |
| Every workspace's unit tests; type checks | Pass |
| Both builds; the pilot's configuration and artifact check | Pass |
| **The new check on the real pilot, by GET** | Passes. No other Worker or site changed |

The page tests were left to CI: no file of any page, Worker or package changed.

## 5. Limits

- **A route of the zone** could send the pilot's hostname to another Worker, and the pilot's token cannot see the zone's routes. Read with this session's credential on 31 December: the zone has none. Access and the Worker's own refusals do not depend on this.
- **The new reads were not made with the pilot's own token,** which only the owner holds. They use the addresses that token was seen to read, and one of them with another filter. If it cannot, the deployment is refused before it begins.
- `deploy-composer` has the same fault. It is not changed here (P-4).

## 6. At the next deployment, which needs its own authorization

It is accepted if the run is green, and these are the same before and after: the hostname's answer, the Access application, the names of the three settings, and the ledger's `shutdown`, sessions and spending in `status`. Hosted AI is off. Public Composer and the other sites are as they were.

## 7. For the independent reviewer

The pull request also carries the records of O1, O2 and the assessment, documents only. The change itself:

```bash
git diff eb54539a -- . ':!docs'
pnpm install --frozen-lockfile
pnpm --filter composer exec vitest run lib/pilot-deploy.test.mjs lib/hosted-ai-safety.test.mjs lib/experimental-deploy.test.mjs
PILOT_DEPLOY_RUN=1 pnpm --filter composer exec vitest run lib/pilot-deploy-run.test.mjs
node docs/repositioning/d1-publication/functional/h1-deployment-reliability-evidence/controls.mjs   # from the root, on a clean tree
```

Worth attacking: whether the stand-in is fair to Cloudflare (`cloudflare.mjs`; its refusal is the run's own); whether anything the old configuration guaranteed is now unchecked; whether the test could ever reach Cloudflare; and whether the check could pass on an answer it did not understand.
