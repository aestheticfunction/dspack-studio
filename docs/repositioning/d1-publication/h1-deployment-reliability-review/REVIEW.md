# Independent acceptance review: H1, the pilot's deployment no longer touches its hostname (pull request 208)

31 December 2026 (UTC). A bounded review of deployment reliability, not an architecture audit. Governing record: [H1-DEPLOYMENT-RELIABILITY.md](../functional/H1-DEPLOYMENT-RELIABILITY.md), section 7.

## Verdict

**ACCEPT, for the implementation only.** No blocking finding. Eight nonblocking findings (section 4), none of which needs a change to the candidate before it is merged.

**Not accepted, because not yet demonstrated:** that the pilot's own token can make the new hostname reads, and that a real deployment leaves the real hostname, the Worker's settings and the ledger as they were. Both are seen only at the next deployment, which needs its own authorization (section 6).

Nothing was changed by this review: the candidate was not modified, CI was not rerun, nothing was merged or deployed, no credential was touched, hosted AI stayed off, no session was opened and no model was called. `regular-superhero` and what it depends on were not touched. One read listed the whole account's hostnames, to see that a filter is honoured; only their count was kept.

**The review stops here for the owner's authorization.**

## 1. What was reviewed

| | |
|---|---|
| Pull request | 208, open, **draft**, `claude/charming-euler-ccsvyi` into `main` |
| Head | `a9c5c57aef78e6a43b54e05d7fdfd703bbb4831e` |
| Tree | `c491951c9378636e2110f7f1709463f2562d2c6b` |
| Baseline | `eb54539abe716ba6c91cbd01fe244c863b5e160f` (`main`) |
| CI | Run 53001555643, attempt 1, the only run of this head |
| The change | 7 files outside `docs/`, 388 lines added and 29 removed. 368 files under `docs/` |

All of this was read back from GitHub and from git, not taken from the pull request's text (`outputs/github.txt`).

**The branch is not a descendant of `main`:** it is 11 commits ahead and 1 behind, with `fd2e5dc7` as their common ancestor. This does not matter for the result. The commit that CI tested, `779fc677`, is GitHub's merge of the head into `eb54539a`, and its tree is `c491951c`, the head's own tree. So whichever way the pull request is merged, `main` gets exactly the tree that was reviewed and tested, as long as `main` is still `eb54539a`.

## 2. What was reproduced

Everything here was run by this review, in a scratch copy of the head with dependencies from the frozen lockfile. The files are in `probes/` and `outputs/`.

| | Result | Where |
|---|---|---|
| **The original failure, with the pinned tool** | Reproduced. With the baseline's configuration, `wrangler@4.146.0 deploy` uploads, puts the version live, then sends `POST …/domains/changeset` and `PUT …/domains/records`, is refused with 403, and exits 1. The message matches run 52855770672's own log | `outputs/repro.txt` case A; `ci/run-52855770672-deploy-step-excerpt.txt` |
| **The fix** | With the candidate's configuration the same tool exits 0. It sends five writes and none of them is about a hostname or a route | case B |
| The cause | The baseline's configuration passes when the token may change hostnames, so the missing right is what failed it | case C |
| The tool does not remove what it does not name | With a second hostname and a route already on the Worker, the candidate's configuration still sends no hostname or route request | case D (this review's own) |
| The author's tests | 212 of 212 in the three unit files (72 of them the pilot's). 4 of 4 with the real tool | `outputs/candidate-tests.txt` |
| **Failing first** | With the baseline's configuration, check script and workflow put back, 31 of the 72 unit tests fail, and 1 of the 4 real-tool tests. The record says 28 of the 69 written at the time; three tests were added afterwards | `outputs/failing-first.txt` |
| The author's 30 negative controls | 30 caught, 0 missed, the same verdicts as the record. The tree was clean afterwards | `outputs/author-controls-rerun.txt` |
| This review's 39 adversarial answers to the check | 37 refused or passed as they should. **2 passed that should not** (finding N-1) | `outputs/challenge.txt` |
| This review's 16 further negative controls | 12 caught. **4 missed** (findings N-2 to N-4) | `outputs/my-controls.txt` |
| The evidence folders' checksums | All six manifests the pull request adds or changes verify, 350 entries | section 5 |

The reproduction in `probes/repro.mjs` uses the author's stand-in only to produce answers. It records the requests itself, on the socket, and takes both configurations from git objects.

**Whether the stand-in is fair to Cloudflare** was checked against the real account by GET (`outputs/live-read.txt`). The four answers the check reads have the shapes the stand-in gives. The real Worker was last saved in the dashboard, its migration is `v1`, and it holds `ACCESS_ISSUER`, `ACCESS_AUD` and `PILOT_OPERATOR`, as the stand-in assumes. The filters are honoured: an unknown hostname or Worker gives an empty list, and no filter gives the whole account. One difference: the stand-in's Worker has no settings, and the real one has eleven (finding N-7).

**Whether the test could reach Cloudflare.** The tool is run with a base address on 127.0.0.1, a placeholder token, and a closed port as its proxy. The credential that this session's network adds for Cloudflare was therefore out of reach as well.

## 3. The ten priorities

**1 and 2. The failure, the fix, and no hostname request.** Reproduced, above. The five writes of a corrected deployment are the asset session, the version, the deployment, the script's settings, and `subdomain`, which says `enabled: false, previews_enabled: false`.

**3. The checks before and after.** The check makes four reads, all GET. It refused every case of wrong ownership, a second hostname, previews in any form, a malformed or partial answer, and a refused or failed read that this review gave it, including a 403 with a perfectly right body. It prints no token and no account. Without a credential it stops. Before a deployment a refusal stops the run before anything is deployed; after one, it fails the run, also when the deployment itself failed. The one weakness found is N-1.

**4. What a deployment keeps.** Every upload, with either configuration, carries `HOSTED_AI: "off"` and an empty `HOSTED_AI_UNTIL`, asks to keep plain and secret settings it does not name, names the same ledger class, and sends no migration (`outputs/repro.txt`, "upload metadata"). Nothing is sent to Access or to the ledger's storage. Read live: hosted AI is off on the pilot, and anonymous requests go to the Access login. That Cloudflare then keeps them is section 6.

**5. No wider credential, no hidden error, no weaker guard.** The workflow still names one secret, `CLOUDFLARE_API_TOKEN_PILOT`, in the protected environment, with `contents: read`. Two more steps receive it. Both run only the repository's own script, which in this mode loads nothing from `node_modules`. The install and build steps still get no secret. There is no `continue-on-error` and no `|| true`. Each of these, weakened, is caught by a test (`outputs/my-controls.txt`). The configuration guard still compares every key, so a `routes`, `route` or `env` entry is refused.

**6. The first-deployment option.** Its removal is right. It was never used: at the real provisioning it was left empty, because the Worker was made by hand first. With the new check it could not succeed, since a Worker that does not exist has no hostname. Without it there is no way to deploy with no version to go back to, and a test holds that. The way to begin anew is in `PILOT-A-OPERATIONS.md`, section 2, step 4.

**7. The CI workflow.** One step is added to `ci.yml`. It has no secret and no new permission, and it adds no trigger and no deployment path. It does run the deploy tool, fetched from npm, inside the `test` job (risk R-5). No other workflow changed.

**8. CI against the exact candidate.** Run 53001555643 is the only workflow run of the head commit, attempt 1, on the pull request. `test` and `protocol-p0` succeeded; `production-hosted-ai-off` was skipped, as it is on every pull request. The new step ran the four real-tool tests and all passed. The experimental page tests took two hours: 2,318 passed and 5 were skipped. No page test file differs from the baseline. The tested tree is the candidate's (section 1).

**9. Public Composer.** No public configuration, page, Worker, package, lockfile or page test differs from the baseline. Read live: its latest deployment is of 30 December, before this candidate, and its models are `["scripted"]`. Its artifact was not rebuilt here; CI built it at the reviewed tree. See R-8 for what a merge may start.

**10. The owner's security settings.**

| | Verified by this review | Not verifiable from here |
|---|---|---|
| The ruleset on `main` | **Read back:** active, nobody on the bypass list, a pull request with 0 approvals, `test` from GitHub Actions required, no force push, no deletion. Branches need not be up to date | |
| The pilot's secret out of GitHub between deployments | | GitHub refused this session the environment's and the secrets' addresses. Known only from the owner's screenshots |
| The repository secret `CLOUDFLARE_API_TOKEN` deleted | | The same |
| The environment's protection (reviewer, no administrator bypass, `main` only) | | The same |

## 4. Findings

**Blocking: none.**

**Nonblocking.** None is present as a fault in what the candidate does today. N-1 is a real gap in the check; N-2 to N-4 are weakenings that no test would catch if someone made them later.

| | Finding | Recommended disposition |
|---|---|---|
| **N-1** | **The check believes an empty list of the Worker's hostnames, even when its first read said the Worker has one.** It never requires that list to contain the pilot's hostname. So if that one read came back empty and well formed while the Worker had a second hostname, the check would pass. It needs a contradictory answer from Cloudflare, not a mistake anyone can make by hand, and today the real answer is right. The record's claim that an incomplete answer is refused is not quite true for this case | Correct in a later increment: require the list to be exactly the one hostname, with a test. Not needed before the next deployment |
| **N-2** | **The deploy command's own line is not held by a test.** Adding `--domain pilot.aesthetic-function.com` or `--route …` to it would bring the original fault back, past the configuration guard, and every test still passes. The gap is older than H1, but H1 now relies on the configuration being the only place a hostname can be named | Add a test for the exact command, later |
| **N-3** | Asking for the Worker's hostnames in `production` only would hide one on another environment, and no test notices | With N-1 |
| **N-4** | **Nothing holds the new CI step in place.** The real-tool test is skipped unless a variable is set, so removing or emptying the step would leave it never run, silently. The deployment workflow does not run it either | Accept; or have a test read `ci.yml` for the step, later |
| **N-5** | "The pilot's hostname is as it was" is not a comparison with the reading before. The step applies the same rules again. A hostname removed and connected again in the same way would pass | Accept. Section 6 compares the two answers by hand |
| **N-6** | A refusal prints the other Worker's name or the other hostname, into the public log of a public repository | Accept. They are names, and only on a refusal |
| **N-7** | **The tool warns that the configuration differs from the one saved in the dashboard, and goes on.** It goes on because the run is not interactive and has no `--strict` (read in the tool's source, and seen in every reproduction). The stand-in's Worker has no settings, so the difference the real run will print is larger than the rehearsed one | Expect the warning at the next deployment. It is not a failure |
| **N-8** | Two records are stale at this commit: H1's own status line, and `O1-CREDENTIAL-HARDENING.md`, section 6, which says the three settings are not made | Correct both at closure (section 7) |

## 5. The recorded deviations

| Deviation | Assessment |
|---|---|
| The first-deployment option removed | **Agreed.** Priority 6 |
| `test` required for `main`, `protocol-p0` not | **Agreed.** Read back as described. `protocol-p0` is green on this candidate. It will never block a merge, so it has to be looked at by hand each time (R-7) |
| The records of O1, O2, the assessment and increment 0 in the same pull request | **Acceptable.** They are outside every workspace, and CI passed at this exact tree with them in it. All six checksum manifests verify. A search of the added text for credential patterns found none. **They were not read in full,** and the one archive among them (7 MB, 334 files) was only listed and searched. This review does not accept their content |
| The stale statement in `O1-CREDENTIAL-HARDENING.md`, deferred | **Agreed,** as a correction at closure. A commit now would have started a second CI run on another head |

## 6. Live verification required at the next deployment

The deployment needs its own authorization. Until it has been made and these hold, H1 is accepted as an implementation and no more.

**Before dispatching:**

1. `main` is the merged, reviewed tree, `c491951c`.
2. The owner confirms the environment's protection and puts the pilot's secret back. This review could not read either.
3. A note of the current state, to compare with afterwards: the hostname's answer; the Access application; the names of the Worker's three settings; the ledger's `shutdown`, sessions and spending in `status`; the active version.

**The run must show:**

4. **"The pilot's hostname belongs to its Worker" passes with the pilot's own token.** This is the first proof that the token can make the four reads. If it is refused, nothing is deployed, and the token's rights are the owner's decision; no workaround.
5. The deployment step exits 0, its log holds no "partially updated", and the run is green in every step.
6. "Hosted AI is off", "The pilot's hostname is as it was" and the Access step pass after the deployment.

**Afterwards, compared with the note:**

7. The hostname's answer is the same, the record's identifier included.
8. The Access application is unchanged, and an anonymous request still goes to its login.
9. `ACCESS_ISSUER`, `ACCESS_AUD` and `PILOT_OPERATOR` are still there. The ledger's `shutdown`, sessions and spending are unchanged.
10. Hosted AI is off. The version before is recorded in the run's summary, to go back to.
11. Public Composer and the account's other sites are as they were.

If any of 5 to 10 fails, the version may already be live. Hosted AI is off in every upload, and the recorded version is the way back.

## 7. Residual risks

| | Risk | Recommended disposition |
|---|---|---|
| **R-1** | The pilot's token has never made the new reads. One of them asks about the whole account's hostnames, by name | Verify at the next deployment (step 4). It fails safe |
| **R-2** | That Cloudflare keeps the hostname, the settings and the ledger through a deployment is shown only against a stand-in | Verify at the next deployment (steps 7 to 9) |
| **R-3** | A route of the zone could send the pilot's hostname elsewhere, and the pilot's token cannot see the zone's routes. Read today by this review: the zone has none | Accept. Read it again before the deployment |
| **R-4** | The hostname could change between the check and the deployment. Runs cannot overlap, and the check runs again afterwards | Accept |
| **R-5** | The deploy tool is fixed by version, not by content, and what it depends on is resolved anew at each run. It runs with the pilot's token in the deployment, and now also, without any credential, in CI's `test` job. Older than H1 | Accept for the pilot. Consider installing it from a lockfile in a later increment |
| **R-6** | The environment's protection and the absence of both secrets are known only from the owner's screenshots | The owner confirms before dispatching, as already decided |
| **R-7** | `main` needs 0 approvals and no up-to-date branch, and `protocol-p0` cannot block. The independent review is a step of the process and not of GitHub | Accept, as decided (P-3). Before merging, compare `main` with `eb54539a` and look at `protocol-p0` |
| **R-8** | The repository's records say public Composer is deployed by Workers Builds from `main`. If so, merging this pull request starts a deployment of it, from sources that do not differ. This review did not verify that connection | After the merge, check that public Composer is as it was |
| **R-9** | `deploy-composer` has the same fault. Its secret is deleted, so it cannot run | Accept, as decided (P-4) |
| **R-10** | Findings N-1 to N-4: one narrow gap in the check, and three weakenings that no test would catch | A later increment |

## 8. What this review did not do

- It did not run the page tests, the type checks or the builds. CI ran them at the reviewed tree, and no page, package or lockfile changed.
- It did not use the pilot's token, and did not see GitHub's environment or secrets.
- It did not read the 368 documents in full.
- It did not make, or rehearse against Cloudflare, any deployment. Every read at Cloudflare was a GET.

## 9. For the owner to decide

1. Whether to accept this review.
2. Whether pull request 208 is taken out of draft and merged. It then also needs the two stale records corrected at closure (N-8), in a way that does not move the reviewed tree before the merge.
3. Whether, and when, to authorize the next deployment of the pilot, with the verification of section 6.
4. The dispositions of N-1 to N-4 and of R-5.
